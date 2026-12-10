/**
 * ToiletSure 2.0 — Unified Data-Access Layer
 * Separates all Supabase PostgreSQL & LocalStorage Demo operations from UI modules.
 */

import { supabase, isSupabaseConfigured } from './supabaseClient.js';
import {
  SAMPLE_FACILITIES,
  SAMPLE_REVIEWS,
  SAMPLE_COMPLAINTS,
  SAMPLE_PARTNER_REGISTRATIONS,
  Utils
} from './sampleData.js';

const DEMO_KEYS = {
  FACILITIES: 'toiletsure_v2_facilities',
  REVIEWS: 'toiletsure_v2_reviews',
  COMPLAINTS: 'toiletsure_v2_complaints',
  PARTNERS: 'toiletsure_v2_partners',
  ADMIN_SESSION: 'toiletsure_v2_demo_admin'
};

let runtimeFallbackToDemo = false;
let lastConnectionError = null;

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function readDemoStore(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return clone(fallback);
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : clone(fallback);
  } catch {
    return clone(fallback);
  }
}

function writeDemoStore(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function ensureDemoSeeded() {
  readDemoStore(DEMO_KEYS.FACILITIES, SAMPLE_FACILITIES);
  readDemoStore(DEMO_KEYS.REVIEWS, SAMPLE_REVIEWS);
  readDemoStore(DEMO_KEYS.COMPLAINTS, SAMPLE_COMPLAINTS);
  readDemoStore(DEMO_KEYS.PARTNERS, SAMPLE_PARTNER_REGISTRATIONS);
}

function activeMode() {
  if (isSupabaseConfigured() && !runtimeFallbackToDemo) {
    return 'supabase';
  }
  return 'demo';
}

function attachRatingsToFacilities(facilities, approvedReviews) {
  const byFacility = new Map();
  (approvedReviews || []).forEach(r => {
    if (!byFacility.has(r.facility_id)) byFacility.set(r.facility_id, []);
    byFacility.get(r.facility_id).push(r);
  });

  return (facilities || []).map(f => {
    const facReviews = byFacility.get(f.id) || [];
    return {
      ...f,
      ratingStats: Utils.computeRatingStats(facReviews)
    };
  });
}

export const DataService = {
  getModeInfo() {
    const configured = isSupabaseConfigured();
    const mode = activeMode();
    return {
      configured,
      mode,
      isLiveDatabase: mode === 'supabase',
      fallbackActive: runtimeFallbackToDemo,
      lastError: lastConnectionError
    };
  },

  enableDemoFallback(reason = '') {
    runtimeFallbackToDemo = true;
    lastConnectionError = reason || null;
    ensureDemoSeeded();
  },

  retryLiveConnection() {
    runtimeFallbackToDemo = false;
    lastConnectionError = null;
  },

  // --------------------------------------------------------------------------
  // PUBLIC READ OPERATIONS
  // --------------------------------------------------------------------------
  async fetchFacilitiesWithRatings() {
    if (activeMode() === 'supabase') {
      const [facRes, revRes] = await Promise.all([
        supabase.from('facilities').select('*').order('name', { ascending: true }),
        supabase.from('reviews').select('id, facility_id, rating').eq('moderation_status', 'Approved')
      ]);

      if (facRes.error) throw new Error(facRes.error.message || 'Failed to load facilities from Supabase.');
      if (revRes.error) throw new Error(revRes.error.message || 'Failed to load ratings from Supabase.');

      return attachRatingsToFacilities(facRes.data || [], revRes.data || []);
    }

    ensureDemoSeeded();
    const facilities = readDemoStore(DEMO_KEYS.FACILITIES, SAMPLE_FACILITIES);
    const reviews = readDemoStore(DEMO_KEYS.REVIEWS, SAMPLE_REVIEWS).filter(
      r => r.moderation_status === 'Approved'
    );
    return attachRatingsToFacilities(facilities, reviews);
  },

  async fetchFacilityDetails(facilityId) {
    if (activeMode() === 'supabase') {
      const [facRes, revRes] = await Promise.all([
        supabase.from('facilities').select('*').eq('id', facilityId).maybeSingle(),
        supabase
          .from('reviews')
          .select('*')
          .eq('facility_id', facilityId)
          .eq('moderation_status', 'Approved')
          .order('created_at', { ascending: false })
      ]);

      if (facRes.error) throw new Error(facRes.error.message || 'Failed to fetch facility.');
      if (!facRes.data) return null;
      if (revRes.error) throw new Error(revRes.error.message || 'Failed to fetch reviews.');

      const approvedReviews = revRes.data || [];
      return {
        facility: facRes.data,
        approvedReviews,
        ratingStats: Utils.computeRatingStats(approvedReviews)
      };
    }

    ensureDemoSeeded();
    const facilities = readDemoStore(DEMO_KEYS.FACILITIES, SAMPLE_FACILITIES);
    const facility = facilities.find(f => f.id === facilityId) || null;
    if (!facility) return null;

    const allReviews = readDemoStore(DEMO_KEYS.REVIEWS, SAMPLE_REVIEWS);
    const approvedReviews = allReviews
      .filter(r => r.facility_id === facilityId && r.moderation_status === 'Approved')
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));

    return {
      facility,
      approvedReviews,
      ratingStats: Utils.computeRatingStats(approvedReviews)
    };
  },

  // --------------------------------------------------------------------------
  // PUBLIC WRITE OPERATIONS (Reviews -> Pending, Complaints -> Pending, Partner -> Pending)
  // --------------------------------------------------------------------------
  async submitReview({ facilityId, rating, reviewTitle, reviewText, displayName }) {
    const cleanRating = Number(rating);
    if (!facilityId) throw new Error('Facility is required.');
    if (!Number.isInteger(cleanRating) || cleanRating < 1 || cleanRating > 5) {
      throw new Error('Please select a star rating between 1 and 5.');
    }

    const payload = {
      facility_id: facilityId,
      rating: cleanRating,
      review_title: (reviewTitle || '').trim() || null,
      review_text: (reviewText || '').trim() || null,
      display_name: (displayName || '').trim() || 'Anonymous Worker',
      moderation_status: 'Pending'
    };

    if (activeMode() === 'supabase') {
      const { data, error } = await supabase.from('reviews').insert([payload]).select().single();
      if (error) throw new Error(error.message || 'Could not save review to database.');
      return data;
    }

    ensureDemoSeeded();
    const reviews = readDemoStore(DEMO_KEYS.REVIEWS, SAMPLE_REVIEWS);
    const created = {
      id: `REV-DEMO-${100 + reviews.length + 1}`,
      ...payload,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_sample: false
    };
    reviews.push(created);
    writeDemoStore(DEMO_KEYS.REVIEWS, reviews);
    return created;
  },

  async submitComplaint({ facilityId, issueCategory, description }) {
    if (!facilityId) throw new Error('Please choose a facility.');
    if (!issueCategory) throw new Error('Please select an issue category.');

    const payload = {
      facility_id: facilityId,
      issue_category: issueCategory,
      description: (description || '').trim() || null,
      complaint_status: 'Pending'
    };

    if (activeMode() === 'supabase') {
      const { data, error } = await supabase.from('complaints').insert([payload]).select().single();
      if (error) throw new Error(error.message || 'Could not submit complaint to database.');
      return data;
    }

    ensureDemoSeeded();
    const complaints = readDemoStore(DEMO_KEYS.COMPLAINTS, SAMPLE_COMPLAINTS);
    const facilities = readDemoStore(DEMO_KEYS.FACILITIES, SAMPLE_FACILITIES);
    const target = facilities.find(f => f.id === facilityId);

    const created = {
      id: `CMP-DEMO-${101 + complaints.length}`,
      facility_name: target ? target.name : 'Unknown Facility',
      ...payload,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_sample: false
    };
    complaints.push(created);
    writeDemoStore(DEMO_KEYS.COMPLAINTS, complaints);

    if (target) {
      target.verification_status = 'Reported';
      writeDemoStore(DEMO_KEYS.FACILITIES, facilities);
    }
    return created;
  },

  async submitPartnerRegistration(formData) {
    const required = [
      'business_name',
      'contact_person',
      'business_category',
      'area',
      'address',
      'opening_hours',
      'access_conditions',
      'contact_information'
    ];
    for (const key of required) {
      if (!formData[key] || !String(formData[key]).trim()) {
        throw new Error(`Missing required field: ${key.replace(/_/g, ' ')}.`);
      }
    }

    const payload = {
      business_name: formData.business_name.trim(),
      contact_person: formData.contact_person.trim(),
      business_category: formData.business_category,
      area: formData.area,
      address: formData.address.trim(),
      opening_hours: formData.opening_hours.trim(),
      water_available: formData.water_available || 'Unknown',
      cleanliness_status: formData.cleanliness_status || 'Average',
      womens_facility: formData.womens_facility || 'Unknown',
      accessibility_information: formData.accessibility_information || 'Unknown',
      access_conditions: formData.access_conditions.trim(),
      contact_information: formData.contact_information.trim(),
      registration_status: 'Pending',
      facility_id: null
    };

    if (activeMode() === 'supabase') {
      const { data, error } = await supabase
        .from('partner_registrations')
        .insert([payload])
        .select()
        .single();
      if (error) throw new Error(error.message || 'Could not submit partner registration.');
      return data;
    }

    ensureDemoSeeded();
    const partners = readDemoStore(DEMO_KEYS.PARTNERS, SAMPLE_PARTNER_REGISTRATIONS);
    const created = {
      id: `PRT-DEMO-${String(partners.length + 1).padStart(3, '0')}`,
      ...payload,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_sample: false
    };
    partners.push(created);
    writeDemoStore(DEMO_KEYS.PARTNERS, partners);
    return created;
  },

  // --------------------------------------------------------------------------
  // ADMIN AUTHENTICATION & ROLE CHECKS
  // --------------------------------------------------------------------------
  async getAdminSession() {
    if (activeMode() === 'supabase') {
      const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
      if (sessionErr || !sessionData.session) {
        return { authenticated: false, isAdmin: false, mode: 'supabase', email: null };
      }

      const user = sessionData.session.user;
      const { data: roleRow, error: roleErr } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .maybeSingle();

      if (roleErr || !roleRow || roleRow.role !== 'admin') {
        return {
          authenticated: true,
          isAdmin: false,
          mode: 'supabase',
          email: user.email,
          error: 'Signed-in account does not have an admin role in public.user_roles.'
        };
      }
      return { authenticated: true, isAdmin: true, mode: 'supabase', email: user.email };
    }

    const demoActive = window.sessionStorage.getItem(DEMO_KEYS.ADMIN_SESSION) === '1';
    return {
      authenticated: demoActive,
      isAdmin: demoActive,
      mode: 'demo',
      email: demoActive ? 'demo-reviewer@local-simulation' : null
    };
  },

  async signInAdmin(email, password) {
    if (activeMode() !== 'supabase') {
      throw new Error('Live Supabase Auth is unavailable in Sample Demo Mode.');
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message || 'Authentication failed.');

    const { data: roleRow, error: roleErr } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', data.user.id)
      .maybeSingle();

    if (roleErr || !roleRow || roleRow.role !== 'admin') {
      await supabase.auth.signOut();
      throw new Error('Access denied: this user is not assigned role = admin in public.user_roles.');
    }
    return data.user;
  },

  enterDemoAdmin() {
    if (activeMode() === 'supabase') {
      throw new Error('Demo admin bypass is disabled when connected to Supabase.');
    }
    window.sessionStorage.setItem(DEMO_KEYS.ADMIN_SESSION, '1');
  },

  async signOutAdmin() {
    if (activeMode() === 'supabase') {
      await supabase.auth.signOut();
    } else {
      window.sessionStorage.removeItem(DEMO_KEYS.ADMIN_SESSION);
    }
  },

  // --------------------------------------------------------------------------
  // ADMIN CRUD OPERATIONS (Protected by Supabase RLS in live mode)
  // --------------------------------------------------------------------------
  async fetchAdminDashboardData() {
    if (activeMode() === 'supabase') {
      const [facRes, revRes, cmpRes, prtRes] = await Promise.all([
        supabase.from('facilities').select('*').order('created_at', { ascending: false }),
        supabase.from('reviews').select('*').order('created_at', { ascending: false }),
        supabase.from('complaints').select('*').order('created_at', { ascending: false }),
        supabase.from('partner_registrations').select('*').order('created_at', { ascending: false })
      ]);

      const err = facRes.error || revRes.error || cmpRes.error || prtRes.error;
      if (err) throw new Error(err.message || 'Admin query denied or failed.');

      const facilities = facRes.data || [];
      const facMap = new Map(facilities.map(f => [f.id, f.name]));

      return {
        facilities,
        reviews: (revRes.data || []).map(r => ({ ...r, facility_name: facMap.get(r.facility_id) || 'Facility' })),
        complaints: (cmpRes.data || []).map(c => ({ ...c, facility_name: facMap.get(c.facility_id) || 'Facility' })),
        partners: prtRes.data || []
      };
    }

    ensureDemoSeeded();
    const facilities = readDemoStore(DEMO_KEYS.FACILITIES, SAMPLE_FACILITIES);
    const facMap = new Map(facilities.map(f => [f.id, f.name]));
    const reviews = readDemoStore(DEMO_KEYS.REVIEWS, SAMPLE_REVIEWS).map(r => ({
      ...r,
      facility_name: facMap.get(r.facility_id) || 'Facility'
    }));
    const complaints = readDemoStore(DEMO_KEYS.COMPLAINTS, SAMPLE_COMPLAINTS).map(c => ({
      ...c,
      facility_name: c.facility_name || facMap.get(c.facility_id) || 'Facility'
    }));
    const partners = readDemoStore(DEMO_KEYS.PARTNERS, SAMPLE_PARTNER_REGISTRATIONS);

    return {
      facilities,
      reviews: [...reviews].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')),
      complaints: [...complaints].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')),
      partners: [...partners].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    };
  },

  async updateFacility(facilityId, patch) {
    const updatePayload = {
      ...patch,
      last_verified_at:
        patch.verification_status === 'Verified'
          ? new Date().toISOString()
          : patch.last_verified_at
    };

    if (activeMode() === 'supabase') {
      const { data, error } = await supabase
        .from('facilities')
        .update(updatePayload)
        .eq('id', facilityId)
        .select()
        .single();
      if (error) throw new Error(error.message || 'Failed to update facility.');
      return data;
    }

    const facilities = readDemoStore(DEMO_KEYS.FACILITIES, SAMPLE_FACILITIES);
    const idx = facilities.findIndex(f => f.id === facilityId);
    if (idx === -1) throw new Error('Facility not found.');
    facilities[idx] = { ...facilities[idx], ...updatePayload };
    writeDemoStore(DEMO_KEYS.FACILITIES, facilities);
    return facilities[idx];
  },

  async updateComplaintStatus(complaintId, status) {
    if (activeMode() === 'supabase') {
      const { data, error } = await supabase
        .from('complaints')
        .update({ complaint_status: status })
        .eq('id', complaintId)
        .select()
        .single();
      if (error) throw new Error(error.message || 'Failed to update complaint status.');
      return data;
    }

    const complaints = readDemoStore(DEMO_KEYS.COMPLAINTS, SAMPLE_COMPLAINTS);
    const target = complaints.find(c => c.id === complaintId);
    if (!target) throw new Error('Complaint not found.');
    target.complaint_status = status;
    target.updated_at = new Date().toISOString();
    writeDemoStore(DEMO_KEYS.COMPLAINTS, complaints);
    return target;
  },

  async moderateReview(reviewId, status) {
    if (!['Approved', 'Rejected', 'Pending'].includes(status)) {
      throw new Error('Invalid moderation status.');
    }

    if (activeMode() === 'supabase') {
      const { data, error } = await supabase
        .from('reviews')
        .update({ moderation_status: status })
        .eq('id', reviewId)
        .select()
        .single();
      if (error) throw new Error(error.message || 'Failed to moderate review.');
      return data;
    }

    const reviews = readDemoStore(DEMO_KEYS.REVIEWS, SAMPLE_REVIEWS);
    const target = reviews.find(r => r.id === reviewId);
    if (!target) throw new Error('Review not found.');
    target.moderation_status = status;
    target.updated_at = new Date().toISOString();
    writeDemoStore(DEMO_KEYS.REVIEWS, reviews);
    return target;
  },

  async deleteReview(reviewId) {
    if (activeMode() === 'supabase') {
      const { error } = await supabase.from('reviews').delete().eq('id', reviewId);
      if (error) throw new Error(error.message || 'Failed to delete review.');
      return true;
    }

    const reviews = readDemoStore(DEMO_KEYS.REVIEWS, SAMPLE_REVIEWS);
    const filtered = reviews.filter(r => r.id !== reviewId);
    writeDemoStore(DEMO_KEYS.REVIEWS, filtered);
    return true;
  },

  async reviewPartnerRegistration(partnerId, decision) {
    if (!['Approved', 'Rejected'].includes(decision)) {
      throw new Error('Invalid partner decision.');
    }

    if (activeMode() === 'supabase') {
      const { data: reg, error: fetchErr } = await supabase
        .from('partner_registrations')
        .select('*')
        .eq('id', partnerId)
        .single();
      if (fetchErr || !reg) throw new Error(fetchErr?.message || 'Partner registration not found.');

      let createdFacilityId = reg.facility_id;
      if (decision === 'Approved' && !createdFacilityId) {
        const newFacPayload = {
          name: reg.business_name,
          category: reg.business_category,
          area: reg.area,
          address: reg.address,
          opening_hours: reg.opening_hours,
          availability_status: 'Open',
          verification_status: 'Verified',
          water_available: reg.water_available,
          cleanliness_status: reg.cleanliness_status,
          womens_facility: reg.womens_facility,
          accessibility_information: reg.accessibility_information,
          access_conditions: reg.access_conditions,
          last_verified_at: new Date().toISOString()
        };
        const { data: facData, error: facErr } = await supabase
          .from('facilities')
          .insert([newFacPayload])
          .select()
          .single();
        if (facErr) throw new Error(facErr.message || 'Could not create verified facility.');
        createdFacilityId = facData.id;
      }

      const { data: updatedReg, error: updErr } = await supabase
        .from('partner_registrations')
        .update({ registration_status: decision, facility_id: createdFacilityId })
        .eq('id', partnerId)
        .select()
        .single();
      if (updErr) throw new Error(updErr.message || 'Failed to update partner registration.');
      return updatedReg;
    }

    const partners = readDemoStore(DEMO_KEYS.PARTNERS, SAMPLE_PARTNER_REGISTRATIONS);
    const reg = partners.find(p => p.id === partnerId);
    if (!reg) throw new Error('Partner registration not found.');

    if (decision === 'Approved' && !reg.facility_id) {
      const facilities = readDemoStore(DEMO_KEYS.FACILITIES, SAMPLE_FACILITIES);
      const newFacId = `11111111-1111-4111-8111-${String(111111111101 + facilities.length).slice(-12)}`;
      facilities.push({
        id: newFacId,
        name: reg.business_name,
        category: reg.business_category,
        area: reg.area,
        address: reg.address,
        latitude: 12.935,
        longitude: 77.61,
        distanceKm: 1.5,
        opening_hours: reg.opening_hours,
        availability_status: 'Open',
        verification_status: 'Verified',
        water_available: reg.water_available,
        cleanliness_status: reg.cleanliness_status,
        womens_facility: reg.womens_facility,
        accessibility_information: reg.accessibility_information,
        access_conditions: reg.access_conditions,
        last_verified_at: new Date().toISOString(),
        is_sample: false
      });
      writeDemoStore(DEMO_KEYS.FACILITIES, facilities);
      reg.facility_id = newFacId;
    }

    reg.registration_status = decision;
    reg.updated_at = new Date().toISOString();
    writeDemoStore(DEMO_KEYS.PARTNERS, partners);
    return reg;
  },

  resetDemoData() {
    if (activeMode() === 'supabase') {
      throw new Error('Reset Demo Data cannot run while connected to a live Supabase database.');
    }
    writeDemoStore(DEMO_KEYS.FACILITIES, clone(SAMPLE_FACILITIES));
    writeDemoStore(DEMO_KEYS.REVIEWS, clone(SAMPLE_REVIEWS));
    writeDemoStore(DEMO_KEYS.COMPLAINTS, clone(SAMPLE_COMPLAINTS));
    writeDemoStore(DEMO_KEYS.PARTNERS, clone(SAMPLE_PARTNER_REGISTRATIONS));
  }
};
