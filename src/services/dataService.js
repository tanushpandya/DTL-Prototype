/**
 * ToiletSure — Unified Data-Access Layer
 * Handles Supabase PostgreSQL operations, public offline caching (never private/admin data),
 * crowd check-in summaries, repeated-complaint flags, and in-app feedback.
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
  CHECKINS: 'toiletsure_v2_checkins',
  FEEDBACK: 'toiletsure_v2_app_feedback',
  ADMIN_SESSION: 'toiletsure_v2_demo_admin'
};

const PUBLIC_CACHE_KEY = 'toiletsure_public_facilities_cache_v1';

let runtimeFallbackToDemo = false;
let lastConnectionError = null;
let lastCacheState = { fromCache: false, cachedAt: null };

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
  readDemoStore(DEMO_KEYS.CHECKINS, []);
  readDemoStore(DEMO_KEYS.FEEDBACK, []);
}

function activeMode() {
  if (isSupabaseConfigured() && !runtimeFallbackToDemo) {
    return 'supabase';
  }
  return 'demo';
}

function savePublicFacilityCache(enrichedFacilities) {
  try {
    // Store ONLY public non-sensitive facility summaries
    const sanitized = enrichedFacilities.map(f => ({
      id: f.id,
      name: f.name,
      category: f.category,
      area: f.area,
      address: f.address,
      latitude: f.latitude,
      longitude: f.longitude,
      opening_hours: f.opening_hours,
      availability_status: f.availability_status,
      verification_status: f.verification_status,
      water_available: f.water_available,
      cleanliness_status: f.cleanliness_status,
      womens_facility: f.womens_facility,
      accessibility_information: f.accessibility_information,
      access_conditions: f.access_conditions,
      last_verified_at: f.last_verified_at,
      repeated_complaint_warning: Boolean(f.repeated_complaint_warning),
      recent_complaint_count: Number(f.recent_complaint_count || 0),
      ratingStats: f.ratingStats,
      checkinSummary: f.checkinSummary
    }));
    window.localStorage.setItem(
      PUBLIC_CACHE_KEY,
      JSON.stringify({ cachedAt: new Date().toISOString(), facilities: sanitized })
    );
  } catch {}
}

function readPublicFacilityCache() {
  try {
    const raw = window.localStorage.getItem(PUBLIC_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.facilities)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function computeCheckinSummaryFromRows(rows) {
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const byFac = new Map();

  (rows || [])
    .filter(r => {
      const ts = new Date(r.created_at).getTime();
      return !isNaN(ts) && ts >= sevenDaysAgo;
    })
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    .forEach(r => {
      if (!byFac.has(r.facility_id)) {
        byFac.set(r.facility_id, {
          facility_id: r.facility_id,
          latest_usable_at: null,
          recent_usable_count: 0,
          recent_issue_count: 0,
          latest_checkin_at: r.created_at,
          latest_checkin_status: r.status
        });
      }
      const entry = byFac.get(r.facility_id);
      if (r.status === 'Usable') {
        entry.recent_usable_count++;
        if (!entry.latest_usable_at || r.created_at > entry.latest_usable_at) {
          entry.latest_usable_at = r.created_at;
        }
      } else {
        entry.recent_issue_count++;
      }
    });

  return byFac;
}

function attachMetadataToFacilities(facilities, approvedReviews, checkinSummaryMap) {
  const revByFac = new Map();
  (approvedReviews || []).forEach(r => {
    if (!revByFac.has(r.facility_id)) revByFac.set(r.facility_id, []);
    revByFac.get(r.facility_id).push(r);
  });

  return (facilities || []).map(f => {
    const facReviews = revByFac.get(f.id) || [];
    const checkinSummary = checkinSummaryMap?.get(f.id) || {
      facility_id: f.id,
      latest_usable_at: null,
      recent_usable_count: 0,
      recent_issue_count: 0,
      latest_checkin_at: null,
      latest_checkin_status: null
    };
    return {
      ...f,
      repeated_complaint_warning: Boolean(f.repeated_complaint_warning),
      recent_complaint_count: Number(f.recent_complaint_count || 0),
      ratingStats: Utils.computeRatingStats(facReviews),
      checkinSummary
    };
  });
}

function recalcDemoComplaintWarning(facilityId) {
  const complaints = readDemoStore(DEMO_KEYS.COMPLAINTS, SAMPLE_COMPLAINTS);
  const facilities = readDemoStore(DEMO_KEYS.FACILITIES, SAMPLE_FACILITIES);
  const target = facilities.find(f => f.id === facilityId);
  if (!target) return;

  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  const active24h = complaints.filter(c => {
    const ts = new Date(c.created_at).getTime();
    return (
      c.facility_id === facilityId &&
      (c.complaint_status === 'Pending' || c.complaint_status === 'Reviewed') &&
      !isNaN(ts) &&
      ts >= cutoff
    );
  });

  target.recent_complaint_count = active24h.length;
  target.repeated_complaint_warning = active24h.length >= 2;
  if (active24h.length >= 2) {
    target.verification_status = 'Reported';
  }
  writeDemoStore(DEMO_KEYS.FACILITIES, facilities);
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

  getCacheState() {
    return { ...lastCacheState };
  },

  enableDemoFallback(reason = '') {
    runtimeFallbackToDemo = true;
    lastConnectionError = reason || null;
    ensureDemoSeeded();
  },

  // --------------------------------------------------------------------------
  // PUBLIC READ OPERATIONS (With Offline Cache Support)
  // --------------------------------------------------------------------------
  async fetchCheckinSummariesMap() {
    if (activeMode() === 'supabase') {
      try {
        const { data, error } = await supabase.rpc('get_facility_checkin_summaries');
        if (error) {
          // Graceful fallback if migration 004 has not been applied yet
          console.warn('ToiletSure check-in summary RPC unavailable:', error.message);
          return new Map();
        }
        const map = new Map();
        (data || []).forEach(row => map.set(row.facility_id, row));
        return map;
      } catch {
        return new Map();
      }
    }

    ensureDemoSeeded();
    return computeCheckinSummaryFromRows(readDemoStore(DEMO_KEYS.CHECKINS, []));
  },

  async fetchFacilitiesWithRatings() {
    if (activeMode() === 'supabase') {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        const cached = readPublicFacilityCache();
        if (cached) {
          lastCacheState = { fromCache: true, cachedAt: cached.cachedAt };
          return cached.facilities;
        }
        throw new Error('You are offline and no saved directory snapshot is available yet.');
      }

      try {
        const [facRes, revRes, checkinMap] = await Promise.all([
          supabase.from('facilities').select('*').order('name', { ascending: true }),
          supabase.from('reviews').select('id, facility_id, rating').eq('moderation_status', 'Approved'),
          this.fetchCheckinSummariesMap()
        ]);

        if (facRes.error) throw new Error(facRes.error.message || 'Failed to load facilities.');
        if (revRes.error) throw new Error(revRes.error.message || 'Failed to load ratings.');

        const enriched = attachMetadataToFacilities(facRes.data || [], revRes.data || [], checkinMap);
        lastCacheState = { fromCache: false, cachedAt: null };
        savePublicFacilityCache(enriched);
        return enriched;
      } catch (err) {
        const cached = readPublicFacilityCache();
        if (cached) {
          lastCacheState = { fromCache: true, cachedAt: cached.cachedAt };
          return cached.facilities;
        }
        throw err;
      }
    }

    ensureDemoSeeded();
    lastCacheState = { fromCache: false, cachedAt: null };
    const facilities = readDemoStore(DEMO_KEYS.FACILITIES, SAMPLE_FACILITIES);
    const reviews = readDemoStore(DEMO_KEYS.REVIEWS, SAMPLE_REVIEWS).filter(
      r => r.moderation_status === 'Approved'
    );
    const checkinMap = computeCheckinSummaryFromRows(readDemoStore(DEMO_KEYS.CHECKINS, []));
    const enriched = attachMetadataToFacilities(facilities, reviews, checkinMap);
    savePublicFacilityCache(enriched);
    return enriched;
  },

  async fetchFacilityDetails(facilityId) {
    if (activeMode() === 'supabase') {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        const cached = readPublicFacilityCache();
        const found = cached?.facilities.find(f => f.id === facilityId);
        if (found) {
          lastCacheState = { fromCache: true, cachedAt: cached.cachedAt };
          return {
            facility: found,
            approvedReviews: [],
            ratingStats: found.ratingStats || Utils.computeRatingStats([]),
            checkinSummary: found.checkinSummary,
            fromCache: true
          };
        }
        throw new Error('You are offline and details for this facility are not cached.');
      }

      try {
        const [facRes, revRes, checkinMap] = await Promise.all([
          supabase.from('facilities').select('*').eq('id', facilityId).maybeSingle(),
          supabase
            .from('reviews')
            .select('*')
            .eq('facility_id', facilityId)
            .eq('moderation_status', 'Approved')
            .order('created_at', { ascending: false }),
          this.fetchCheckinSummariesMap()
        ]);

        if (facRes.error) throw new Error(facRes.error.message || 'Failed to fetch facility.');
        if (!facRes.data) return null;
        if (revRes.error) throw new Error(revRes.error.message || 'Failed to fetch reviews.');

        lastCacheState = { fromCache: false, cachedAt: null };
        const approvedReviews = revRes.data || [];
        return {
          facility: facRes.data,
          approvedReviews,
          ratingStats: Utils.computeRatingStats(approvedReviews),
          checkinSummary: checkinMap.get(facilityId) || {
            facility_id: facilityId,
            latest_usable_at: null,
            recent_usable_count: 0,
            recent_issue_count: 0,
            latest_checkin_at: null,
            latest_checkin_status: null
          },
          fromCache: false
        };
      } catch (err) {
        const cached = readPublicFacilityCache();
        const found = cached?.facilities.find(f => f.id === facilityId);
        if (found) {
          lastCacheState = { fromCache: true, cachedAt: cached.cachedAt };
          return {
            facility: found,
            approvedReviews: [],
            ratingStats: found.ratingStats || Utils.computeRatingStats([]),
            checkinSummary: found.checkinSummary,
            fromCache: true
          };
        }
        throw err;
      }
    }

    ensureDemoSeeded();
    lastCacheState = { fromCache: false, cachedAt: null };
    const facilities = readDemoStore(DEMO_KEYS.FACILITIES, SAMPLE_FACILITIES);
    const facility = facilities.find(f => f.id === facilityId) || null;
    if (!facility) return null;

    const allReviews = readDemoStore(DEMO_KEYS.REVIEWS, SAMPLE_REVIEWS);
    const approvedReviews = allReviews
      .filter(r => r.facility_id === facilityId && r.moderation_status === 'Approved')
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    const checkinMap = computeCheckinSummaryFromRows(readDemoStore(DEMO_KEYS.CHECKINS, []));

    return {
      facility,
      approvedReviews,
      ratingStats: Utils.computeRatingStats(approvedReviews),
      checkinSummary: checkinMap.get(facilityId) || {
        facility_id: facilityId,
        latest_usable_at: null,
        recent_usable_count: 0,
        recent_issue_count: 0,
        latest_checkin_at: null,
        latest_checkin_status: null
      },
      fromCache: false
    };
  },

  // --------------------------------------------------------------------------
  // PUBLIC WRITE OPERATIONS
  // --------------------------------------------------------------------------
  async submitCheckin({ facilityId, status }) {
    const allowed = ['Usable', 'Locked or closed', 'No water', 'Unclean'];
    if (!facilityId) throw new Error('Facility is required.');
    if (!allowed.includes(status)) throw new Error('Invalid status confirmation.');
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new Error('You appear to be offline. Please reconnect to submit a confirmation.');
    }

    const clientTokenHash = await Utils.getClientTokenHash();

    if (activeMode() === 'supabase') {
      const { error } = await supabase.from('facility_checkins').insert([
        {
          facility_id: facilityId,
          status,
          client_token_hash: clientTokenHash
        }
      ]);
      if (error) {
        if (error.message && error.message.toLowerCase().includes('30 minutes')) {
          throw new Error(error.message);
        }
        throw new Error(error.message || 'Could not save confirmation.');
      }
      return { facility_id: facilityId, status, created_at: new Date().toISOString() };
    }

    ensureDemoSeeded();
    const checkins = readDemoStore(DEMO_KEYS.CHECKINS, []);
    const thirtyMinsAgo = Date.now() - 30 * 60 * 1000;
    const recent = checkins.find(
      c =>
        c.facility_id === facilityId &&
        c.client_token_hash === clientTokenHash &&
        new Date(c.created_at).getTime() >= thirtyMinsAgo
    );
    if (recent) {
      throw new Error('Please wait 30 minutes before submitting another status confirmation for this facility.');
    }
    const created = {
      id: `CHK-${Date.now()}`,
      facility_id: facilityId,
      status,
      client_token_hash: clientTokenHash,
      created_at: new Date().toISOString()
    };
    checkins.push(created);
    writeDemoStore(DEMO_KEYS.CHECKINS, checkins);
    return created;
  },

  async submitReview({ facilityId, rating, reviewTitle, reviewText, displayName }) {
    const cleanRating = Number(rating);
    if (!facilityId) throw new Error('Facility is required.');
    if (!Number.isInteger(cleanRating) || cleanRating < 1 || cleanRating > 5) {
      throw new Error('Please select a star rating between 1 and 5.');
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new Error('You appear to be offline. Please reconnect to submit a review.');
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
      if (error) throw new Error(error.message || 'Could not save review.');
      return data;
    }

    ensureDemoSeeded();
    const reviews = readDemoStore(DEMO_KEYS.REVIEWS, SAMPLE_REVIEWS);
    const created = {
      id: `TS-REV-${100 + reviews.length + 1}`,
      ...payload,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    reviews.push(created);
    writeDemoStore(DEMO_KEYS.REVIEWS, reviews);
    return created;
  },

  async submitComplaint({ facilityId, issueCategory, description }) {
    if (!facilityId) throw new Error('Please choose a facility.');
    if (!issueCategory) throw new Error('Please select an issue category.');
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new Error('You appear to be offline. Please reconnect to submit an issue report.');
    }

    const payload = {
      facility_id: facilityId,
      issue_category: issueCategory,
      description: (description || '').trim() || null,
      complaint_status: 'Pending'
    };

    if (activeMode() === 'supabase') {
      const { data, error } = await supabase.from('complaints').insert([payload]).select().single();
      if (error) throw new Error(error.message || 'Could not submit complaint.');
      return data;
    }

    ensureDemoSeeded();
    const complaints = readDemoStore(DEMO_KEYS.COMPLAINTS, SAMPLE_COMPLAINTS);
    const facilities = readDemoStore(DEMO_KEYS.FACILITIES, SAMPLE_FACILITIES);
    const target = facilities.find(f => f.id === facilityId);

    const created = {
      id: `TS-CMP-${101 + complaints.length}`,
      facility_name: target ? target.name : 'Facility',
      ...payload,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    complaints.push(created);
    writeDemoStore(DEMO_KEYS.COMPLAINTS, complaints);
    recalcDemoComplaintWarning(facilityId);
    return created;
  },

  async submitPartnerRegistration(formData) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new Error('You appear to be offline. Please reconnect to submit your application.');
    }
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
      id: `TS-PRT-${String(partners.length + 1).padStart(3, '0')}`,
      ...payload,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    partners.push(created);
    writeDemoStore(DEMO_KEYS.PARTNERS, partners);
    return created;
  },

  async submitAppFeedback({ rating, comment, pageContext }) {
    const cleanRating = Number(rating);
    if (!Number.isInteger(cleanRating) || cleanRating < 1 || cleanRating > 5) {
      throw new Error('Please choose a rating between 1 and 5.');
    }
    const cleanComment = (comment || '').trim();
    if (cleanComment.length > 500) {
      throw new Error('Comment must be 500 characters or less.');
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new Error('You appear to be offline. Please reconnect to send feedback.');
    }

    const clientTokenHash = await Utils.getClientTokenHash();
    const payload = {
      rating: cleanRating,
      comment: cleanComment || null,
      page_context: (pageContext || 'home').slice(0, 80),
      client_token_hash: clientTokenHash
    };

    if (activeMode() === 'supabase') {
      const { error } = await supabase.from('app_feedback').insert([payload]);
      if (error) throw new Error(error.message || 'Could not submit feedback.');
      return true;
    }

    ensureDemoSeeded();
    const list = readDemoStore(DEMO_KEYS.FEEDBACK, []);
    const tenMinsAgo = Date.now() - 10 * 60 * 1000;
    const recent = list.find(
      f => f.client_token_hash === clientTokenHash && new Date(f.created_at).getTime() >= tenMinsAgo
    );
    if (recent) {
      throw new Error('Feedback already received recently. Please wait 10 minutes before submitting again.');
    }
    list.push({
      id: `FB-${Date.now()}`,
      ...payload,
      created_at: new Date().toISOString()
    });
    writeDemoStore(DEMO_KEYS.FEEDBACK, list);
    return true;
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
          error: 'This account does not have administrator permissions.'
        };
      }
      return { authenticated: true, isAdmin: true, mode: 'supabase', email: user.email };
    }

    const demoActive = window.sessionStorage.getItem(DEMO_KEYS.ADMIN_SESSION) === '1';
    return {
      authenticated: demoActive,
      isAdmin: demoActive,
      mode: 'demo',
      email: demoActive ? 'Local Administrator' : null
    };
  },

  async signInAdmin(email, password) {
    if (activeMode() !== 'supabase') {
      throw new Error('Live authentication is unavailable offline.');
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
      throw new Error('Access denied: this account does not have administrator permissions.');
    }
    return data.user;
  },

  enterDemoAdmin() {
    if (activeMode() === 'supabase') {
      throw new Error('Local admin mode is disabled when connected to Supabase.');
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
  // ADMIN CRUD OPERATIONS (Protected by Supabase RLS)
  // --------------------------------------------------------------------------
  async fetchAdminDashboardData() {
    if (activeMode() === 'supabase') {
      const [facRes, revRes, cmpRes, prtRes, fbRes] = await Promise.all([
        supabase.from('facilities').select('*').order('created_at', { ascending: false }),
        supabase.from('reviews').select('*').order('created_at', { ascending: false }),
        supabase.from('complaints').select('*').order('created_at', { ascending: false }),
        supabase.from('partner_registrations').select('*').order('created_at', { ascending: false }),
        supabase.from('app_feedback').select('id, rating, comment, page_context, created_at').order('created_at', { ascending: false })
      ]);

      const err = facRes.error || revRes.error || cmpRes.error || prtRes.error;
      if (err) throw new Error(err.message || 'Admin query denied or failed.');

      const facilities = facRes.data || [];
      const facMap = new Map(facilities.map(f => [f.id, f.name]));

      return {
        facilities,
        reviews: (revRes.data || []).map(r => ({ ...r, facility_name: facMap.get(r.facility_id) || 'Facility' })),
        complaints: (cmpRes.data || []).map(c => ({ ...c, facility_name: facMap.get(c.facility_id) || 'Facility' })),
        partners: prtRes.data || [],
        feedback: fbRes.error ? [] : fbRes.data || []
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
    const feedback = readDemoStore(DEMO_KEYS.FEEDBACK, []);

    return {
      facilities,
      reviews: [...reviews].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')),
      complaints: [...complaints].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')),
      partners: [...partners].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')),
      feedback: [...feedback].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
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

  async clearRepeatedComplaintWarning(facilityId) {
    return this.updateFacility(facilityId, {
      repeated_complaint_warning: false,
      recent_complaint_count: 0,
      verification_status: 'Verified'
    });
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
    recalcDemoComplaintWarning(target.facility_id);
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
    writeDemoStore(DEMO_KEYS.REVIEWS, reviews.filter(r => r.id !== reviewId));
    return true;
  },

  async deleteAppFeedback(feedbackId) {
    if (activeMode() === 'supabase') {
      const { error } = await supabase.from('app_feedback').delete().eq('id', feedbackId);
      if (error) throw new Error(error.message || 'Failed to delete feedback.');
      return true;
    }

    const list = readDemoStore(DEMO_KEYS.FEEDBACK, []);
    writeDemoStore(DEMO_KEYS.FEEDBACK, list.filter(f => f.id !== feedbackId));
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
        opening_hours: reg.opening_hours,
        availability_status: 'Open',
        verification_status: 'Verified',
        water_available: reg.water_available,
        cleanliness_status: reg.cleanliness_status,
        womens_facility: reg.womens_facility,
        accessibility_information: reg.accessibility_information,
        access_conditions: reg.access_conditions,
        last_verified_at: new Date().toISOString()
      });
      writeDemoStore(DEMO_KEYS.FACILITIES, facilities);
      reg.facility_id = newFacId;
    }

    reg.registration_status = decision;
    reg.updated_at = new Date().toISOString();
    writeDemoStore(DEMO_KEYS.PARTNERS, partners);
    return reg;
  }
};
