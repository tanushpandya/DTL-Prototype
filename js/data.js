/**
 * ToiletSure - Central Sample Data, Configuration & LocalStorage Persistence
 * Prototype demonstration data for outdoor workers in Bengaluru, India.
 * Note: All facilities, coordinates, and reports are fictional sample records.
 */

window.ToiletSure = window.ToiletSure || {};

(function (TS) {
  'use strict';

  const STORAGE_KEYS = {
    FACILITIES: 'toiletsure_facilities_v1',
    REPORTS: 'toiletsure_reports_v1',
    PARTNERS: 'toiletsure_partners_v1',
    PREFS: 'toiletsure_prefs_v1'
  };

  /**
   * Multilingual-ready string registry.
   * Structured so regional language packs (e.g. Kannada, Hindi) can be plugged in
   * cleanly without auto-translating text inaccurately.
   */
  const UI_STRINGS = {
    activeLocale: 'en',
    supportedPlannedLocales: ['en', 'kn (planned)', 'hi (planned)'],
    en: {
      brandName: 'ToiletSure',
      tagline: 'Reliable toilet access, wherever work takes you.',
      heroTitle: 'A clean toilet, when you need one.',
      heroSubtitle: 'Find nearby toilet facilities, check their reported condition and choose with confidence.',
      reportSuccess: 'Your report has been recorded in the ToiletSure prototype.',
      adminNotice: 'Demo Administration View: Actions update local browser demonstration data only. No real-world inspection or civic dispatch has occurred.',
      partnerNotice: 'Simulated Partner Workflow: Submitting this form records a sample partner application locally for prototype review. New entries start as Pending review.'
    }
  };

  const BENGALURU_AREAS = [
    { name: 'Jayanagar', lat: 12.9299, lng: 77.5824 },
    { name: 'BTM Layout', lat: 12.9166, lng: 77.6101 },
    { name: 'JP Nagar', lat: 12.9063, lng: 77.5857 },
    { name: 'Basavanagudi', lat: 12.9406, lng: 77.5738 },
    { name: 'Banashankari', lat: 12.9255, lng: 77.5468 },
    { name: 'Koramangala', lat: 12.9352, lng: 77.6245 },
    { name: 'Indiranagar', lat: 12.9784, lng: 77.6408 },
    { name: 'Malleshwaram', lat: 13.0031, lng: 77.5643 }
  ];

  const FACILITY_CATEGORIES = [
    'Public Toilet',
    'Petrol Pump Partner',
    'Restaurant Partner',
    'Commercial Establishment'
  ];

  const REPORT_CATEGORIES = [
    'Toilet is locked or closed',
    'No water available',
    'Poor cleanliness',
    'Damaged facility',
    'Incorrect opening hours',
    "Women's facility unavailable",
    'Accessibility problem',
    'Other'
  ];

  const STATUS_DEFINITIONS = {
    Verified: 'Information has been checked recently in the prototype dataset.',
    Unverified: 'Information has not been confirmed recently. Older dates do not guarantee current access.',
    Reported: 'A user has submitted a problem report that requires review.',
    Closed: 'The facility is currently marked closed in the sample dataset.'
  };

  const DEFAULT_FACILITIES = [
    {
      id: 'TS-F01',
      name: 'Jayanagar 4th Block Complex Public Toilet',
      category: 'Public Toilet',
      area: 'Jayanagar',
      address: 'Near BMTC Bus Stand, 11th Main Rd, 4th Block, Jayanagar (Sample Address)',
      lat: 12.9288,
      lng: 77.5835,
      distanceKm: 0.3,
      openingHours: '05:30 AM – 10:30 PM',
      availability: 'Open',
      verificationStatus: 'Verified',
      waterStatus: 'Available',
      cleanliness: 'Good',
      womensFacility: 'Available',
      womensNotes: 'Separate women-only entrance with attendant on duty until 9:00 PM.',
      accessibility: 'Accessible',
      accessibilityNotes: 'Step-free ramp at main gate and one wide cubicle with grab bars.',
      lastChecked: '2026-12-08',
      accessConditions: 'Free for outdoor workers and general public; drinking water tap outside.',
      partnerReviewStatus: null,
      feedback: [
        { author: 'Sample Delivery Worker Note', date: '2026-12-08', rating: 4, comment: 'Tap water was running and floor was clean around 2 PM.' }
      ]
    },
    {
      id: 'TS-F02',
      name: 'BTM 2nd Stage Highway Fuel Station Partner',
      category: 'Petrol Pump Partner',
      area: 'BTM Layout',
      address: '16th Main Rd, BTM 2nd Stage, Bengaluru (Sample Address)',
      lat: 12.9152,
      lng: 77.6092,
      distanceKm: 0.6,
      openingHours: '06:00 AM – 11:00 PM',
      availability: 'Open',
      verificationStatus: 'Verified',
      waterStatus: 'Available',
      cleanliness: 'Good',
      womensFacility: 'Available',
      womensNotes: 'Dedicated locked cubicle for women; key available at cashier cabin.',
      accessibility: 'Partial',
      accessibilityNotes: 'Single low kerb step at entrance; standard doorway width.',
      lastChecked: '2026-12-07',
      accessConditions: 'Free for auto/cab drivers, delivery riders, and fuel customers.',
      partnerReviewStatus: 'Verified',
      feedback: [
        { author: 'Sample Auto Driver Note', date: '2026-12-07', rating: 5, comment: 'Easy to park briefly on the side bay and staff are cooperative.' }
      ]
    },
    {
      id: 'TS-F03',
      name: 'JP Nagar 3rd Phase Metro Approach Facility',
      category: 'Public Toilet',
      area: 'JP Nagar',
      address: 'Outer Ring Rd Service Lane, JP Nagar 3rd Phase (Sample Address)',
      lat: 12.9078,
      lng: 77.5904,
      distanceKm: 0.9,
      openingHours: '06:00 AM – 09:30 PM',
      availability: 'Open',
      verificationStatus: 'Reported',
      waterStatus: 'Unavailable',
      cleanliness: 'Poor',
      womensFacility: 'Available',
      womensNotes: 'Women section exists, but water disruption reported on Dec 9.',
      accessibility: 'Accessible',
      accessibilityNotes: 'Ground-level entry with wide corridor.',
      lastChecked: '2026-12-09',
      accessConditions: 'Nominal Rs. 5 maintenance fee; currently flagged for water shortage.',
      partnerReviewStatus: null,
      feedback: [
        { author: 'Sample Street Vendor Note', date: '2026-12-09', rating: 2, comment: 'Overhead tank appeared empty this morning; needs cleaning.' }
      ]
    },
    {
      id: 'TS-F04',
      name: 'Gandhi Bazaar Market Commercial Arcade',
      category: 'Commercial Establishment',
      area: 'Basavanagudi',
      address: 'DVG Road Junction, Gandhi Bazaar, Basavanagudi (Sample Address)',
      lat: 12.9424,
      lng: 77.5719,
      distanceKm: 1.4,
      openingHours: '08:00 AM – 09:00 PM',
      availability: 'Open',
      verificationStatus: 'Unverified',
      waterStatus: 'Available',
      cleanliness: 'Average',
      womensFacility: 'Unavailable',
      womensNotes: 'Single shared men/unisex restroom at rear courtyard only.',
      accessibility: 'Not Accessible',
      accessibilityNotes: 'Located up 6 narrow concrete steps near loading bay.',
      lastChecked: '2026-10-28',
      accessConditions: 'Free for market vendors and delivery staff during shop hours.',
      partnerReviewStatus: null,
      feedback: [
        { author: 'Sample Loader Note', date: '2026-10-28', rating: 3, comment: 'Usable during daytime, gets crowded around 6 PM.' }
      ]
    },
    {
      id: 'TS-F05',
      name: 'Banashankari TTMC Side Public Toilet',
      category: 'Public Toilet',
      area: 'Banashankari',
      address: 'Kanakapura Rd, near BSK 2nd Stage Bus Terminus (Sample Address)',
      lat: 12.9248,
      lng: 77.5479,
      distanceKm: 1.8,
      openingHours: '05:30 AM – 10:00 PM (Currently Closed for Demo)',
      availability: 'Closed',
      verificationStatus: 'Unverified',
      waterStatus: 'Unknown',
      cleanliness: 'Unknown',
      womensFacility: 'Available',
      womensNotes: 'Facility includes women cubicles, currently marked closed for plumbing work.',
      accessibility: 'Accessible',
      accessibilityNotes: 'Ramp access at east approach.',
      lastChecked: '2026-11-18',
      accessConditions: 'Temporarily closed in sample dataset for maintenance.',
      partnerReviewStatus: null,
      feedback: []
    },
    {
      id: 'TS-F06',
      name: 'Koramangala 80 Feet Road Darshini Partner',
      category: 'Restaurant Partner',
      area: 'Koramangala',
      address: '4th Block, 80 Feet Rd, Koramangala (Sample Address)',
      lat: 12.9345,
      lng: 77.6261,
      distanceKm: 1.1,
      openingHours: '07:00 AM – 10:30 PM',
      availability: 'Open',
      verificationStatus: 'Verified',
      waterStatus: 'Available',
      cleanliness: 'Good',
      womensFacility: 'Available',
      womensNotes: 'Separate women washroom beside handwash counter.',
      accessibility: 'Not Accessible',
      accessibilityNotes: 'Three steps up from footpath; narrow corridor.',
      lastChecked: '2026-12-08',
      accessConditions: 'Open to delivery partners and outdoor workers without purchase required (ask counter staff).',
      partnerReviewStatus: 'Verified',
      feedback: [
        { author: 'Sample Courier Note', date: '2026-12-08', rating: 5, comment: 'Clean washbasin, drinking water refill available too.' }
      ]
    },
    {
      id: 'TS-F07',
      name: 'Indiranagar 100 Feet Road Fuel Partner',
      category: 'Petrol Pump Partner',
      area: 'Indiranagar',
      address: '100 Feet Rd near 12th Main, Indiranagar (Sample Address)',
      lat: 12.9765,
      lng: 77.6412,
      distanceKm: 2.6,
      openingHours: '06:00 AM – 11:30 PM',
      availability: 'Open',
      verificationStatus: 'Unverified',
      waterStatus: 'Unknown',
      cleanliness: 'Average',
      womensFacility: 'Available',
      womensNotes: 'Separate women cubicle near service office.',
      accessibility: 'Accessible',
      accessibilityNotes: 'Level forecourt, wide door.',
      lastChecked: '2026-11-12',
      accessConditions: 'Free access for workers; last verification is older than 2 weeks.',
      partnerReviewStatus: 'Pending review',
      feedback: []
    },
    {
      id: 'TS-F08',
      name: 'Malleshwaram 8th Cross Market Public Facility',
      category: 'Public Toilet',
      area: 'Malleshwaram',
      address: '8th Cross Market Lane, Malleshwaram (Sample Address)',
      lat: 13.0021,
      lng: 77.5656,
      distanceKm: 3.1,
      openingHours: '06:00 AM – 09:00 PM',
      availability: 'Open',
      verificationStatus: 'Reported',
      waterStatus: 'Available',
      cleanliness: 'Poor',
      womensFacility: 'Available',
      womensNotes: 'Women section open; broken latch reported on stall 2.',
      accessibility: 'Not Accessible',
      accessibilityNotes: 'Two high steps and wet tiles at doorway.',
      lastChecked: '2026-12-08',
      accessConditions: 'Free public access; flagged for cleaning and latch repair.',
      partnerReviewStatus: null,
      feedback: [
        { author: 'Sample Flower Vendor Note', date: '2026-12-08', rating: 2, comment: 'Water works fine, but floor needs mopping and door latch fixed.' }
      ]
    },
    {
      id: 'TS-F09',
      name: 'Jayanagar 9th Block East End Trade Hub',
      category: 'Commercial Establishment',
      area: 'Jayanagar',
      address: 'East End Main Rd, 9th Block, Jayanagar (Sample Address)',
      lat: 12.9195,
      lng: 77.5923,
      distanceKm: 0.8,
      openingHours: '09:00 AM – 08:30 PM',
      availability: 'Unknown',
      verificationStatus: 'Unverified',
      waterStatus: 'Unknown',
      cleanliness: 'Unknown',
      womensFacility: 'Unknown',
      womensNotes: 'Facility details have not been confirmed recently.',
      accessibility: 'Unknown',
      accessibilityNotes: 'Accessibility not yet surveyed in demo data.',
      lastChecked: '2026-10-15',
      accessConditions: 'Basement parking utility block; check with security desk.',
      partnerReviewStatus: null,
      feedback: []
    },
    {
      id: 'TS-F10',
      name: 'Koramangala Sony Signal Partner Station',
      category: 'Petrol Pump Partner',
      area: 'Koramangala',
      address: '100 Feet Rd, near Sony World Junction, Koramangala (Sample Address)',
      lat: 12.9369,
      lng: 77.6285,
      distanceKm: 1.3,
      openingHours: '24 Hours (Attendant 6 AM – 10 PM)',
      availability: 'Open',
      verificationStatus: 'Verified',
      waterStatus: 'Available',
      cleanliness: 'Average',
      womensFacility: 'Available',
      womensNotes: 'Separate women cubicle near air-fill station.',
      accessibility: 'Accessible',
      accessibilityNotes: 'Flat paved entry from main road.',
      lastChecked: '2026-12-06',
      accessConditions: 'Free for drivers, delivery riders, and sanitation workers.',
      partnerReviewStatus: 'Verified',
      feedback: [
        { author: 'Sample Cab Driver Note', date: '2026-12-06', rating: 4, comment: 'Reliable late evening option near Sony Signal.' }
      ]
    },
    {
      id: 'TS-F11',
      name: 'Udupi Garden Junction Public Restroom',
      category: 'Public Toilet',
      area: 'BTM Layout',
      address: 'Outer Ring Rd, Udupi Garden Signal, BTM Layout (Sample Address)',
      lat: 12.9169,
      lng: 77.6145,
      distanceKm: 0.7,
      openingHours: '06:00 AM – 09:30 PM',
      availability: 'Open',
      verificationStatus: 'Unverified',
      waterStatus: 'Unavailable',
      cleanliness: 'Average',
      womensFacility: 'Unavailable',
      womensNotes: 'Men/urinal block only at this roadside unit.',
      accessibility: 'Accessible',
      accessibilityNotes: 'Level concrete apron from footpath.',
      lastChecked: '2026-11-24',
      accessConditions: 'Free public unit; water tap marked unavailable in last check.',
      partnerReviewStatus: null,
      feedback: []
    },
    {
      id: 'TS-F12',
      name: 'CMH Road Tiffin & Partner Stop',
      category: 'Restaurant Partner',
      area: 'Indiranagar',
      address: 'CMH Road near Metro Station, Indiranagar (Sample Address)',
      lat: 12.9789,
      lng: 77.6382,
      distanceKm: 2.4,
      openingHours: '07:30 AM – 10:00 PM',
      availability: 'Open',
      verificationStatus: 'Verified',
      waterStatus: 'Available',
      cleanliness: 'Good',
      womensFacility: 'Available',
      womensNotes: 'Clean women washroom inside courtyard passage.',
      accessibility: 'Partial',
      accessibilityNotes: 'One low threshold step (approx 5 cm).',
      lastChecked: '2026-12-09',
      accessConditions: 'Free for outdoor workers displaying work ID or delivery bag; drinking water jug available.',
      partnerReviewStatus: 'Verified',
      feedback: [
        { author: 'Sample Delivery Rider Note', date: '2026-12-09', rating: 5, comment: 'Very welcoming staff and clean washbasin.' }
      ]
    }
  ];

  const DEFAULT_REPORTS = [
    {
      id: 'REP-2026-101',
      facilityId: 'TS-F03',
      facilityName: 'JP Nagar 3rd Phase Metro Approach Facility',
      category: 'No water available',
      description: 'Taps inside both cubicles had no running water at 9:15 AM.',
      rating: 2,
      source: 'Worker App',
      date: '2026-12-09',
      status: 'Pending'
    },
    {
      id: 'REP-2026-102',
      facilityId: 'TS-F08',
      facilityName: 'Malleshwaram 8th Cross Market Public Facility',
      category: 'Poor cleanliness',
      description: 'Floor was muddy near the entrance and stall 2 latch is loose.',
      rating: 2,
      source: 'QR Sticker',
      date: '2026-12-08',
      status: 'Reviewed'
    },
    {
      id: 'REP-2026-103',
      facilityId: 'TS-F05',
      facilityName: 'Banashankari TTMC Side Public Toilet',
      category: 'Toilet is locked or closed',
      description: 'Main gate locked with a maintenance notice board.',
      rating: null,
      source: 'Worker App',
      date: '2026-11-18',
      status: 'Resolved'
    }
  ];

  const DEFAULT_PARTNERS = [
    {
      id: 'PRT-2026-001',
      facilityId: 'TS-F02',
      businessName: 'BTM 2nd Stage Highway Fuel Station Partner',
      contactPerson: 'Ramesh Gowda (Manager)',
      category: 'Petrol Pump Partner',
      area: 'BTM Layout',
      address: '16th Main Rd, BTM 2nd Stage, Bengaluru (Sample Address)',
      openingHours: '06:00 AM – 11:00 PM',
      waterStatus: 'Available',
      cleanliness: 'Good',
      womensFacility: 'Available',
      accessibility: 'Partial',
      accessConditions: 'Free for auto/cab drivers, delivery riders, and fuel customers.',
      contactInfo: '+91 98000 11223 (Sample)',
      listingStatus: 'Verified',
      submittedDate: '2026-11-20'
    },
    {
      id: 'PRT-2026-002',
      facilityId: 'TS-F06',
      businessName: 'Koramangala 80 Feet Road Darshini Partner',
      contactPerson: 'Lakshmi Narayan',
      category: 'Restaurant Partner',
      area: 'Koramangala',
      address: '4th Block, 80 Feet Rd, Koramangala (Sample Address)',
      openingHours: '07:00 AM – 10:30 PM',
      waterStatus: 'Available',
      cleanliness: 'Good',
      womensFacility: 'Available',
      accessibility: 'Not Accessible',
      accessConditions: 'Open to delivery partners and outdoor workers without purchase required.',
      contactInfo: '+91 98000 33445 (Sample)',
      listingStatus: 'Verified',
      submittedDate: '2026-11-28'
    },
    {
      id: 'PRT-2026-003',
      facilityId: 'TS-F07',
      businessName: 'Indiranagar 100 Feet Road Fuel Partner',
      contactPerson: 'Karthik Rao',
      category: 'Petrol Pump Partner',
      area: 'Indiranagar',
      address: '100 Feet Rd near 12th Main, Indiranagar (Sample Address)',
      openingHours: '06:00 AM – 11:30 PM',
      waterStatus: 'Unknown',
      cleanliness: 'Average',
      womensFacility: 'Available',
      accessibility: 'Accessible',
      accessConditions: 'Free access for workers; awaiting demo verification check.',
      contactInfo: '+91 98000 55667 (Sample)',
      listingStatus: 'Pending review',
      submittedDate: '2026-12-05'
    }
  ];

  function clone(data) {
    return JSON.parse(JSON.stringify(data));
  }

  function safeRead(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return clone(fallback);
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return clone(fallback);
      }
      return parsed;
    } catch (err) {
      console.warn('ToiletSure: LocalStorage read fallback used for', key, err);
      return clone(fallback);
    }
  }

  function safeWrite(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.warn('ToiletSure: LocalStorage write failed for', key, err);
      return false;
    }
  }

  const StorageService = {
    init() {
      if (!window.localStorage.getItem(STORAGE_KEYS.FACILITIES)) {
        safeWrite(STORAGE_KEYS.FACILITIES, DEFAULT_FACILITIES);
      }
      if (!window.localStorage.getItem(STORAGE_KEYS.REPORTS)) {
        safeWrite(STORAGE_KEYS.REPORTS, DEFAULT_REPORTS);
      }
      if (!window.localStorage.getItem(STORAGE_KEYS.PARTNERS)) {
        safeWrite(STORAGE_KEYS.PARTNERS, DEFAULT_PARTNERS);
      }
    },

    getFacilities() {
      return safeRead(STORAGE_KEYS.FACILITIES, DEFAULT_FACILITIES);
    },

    saveFacilities(list) {
      return safeWrite(STORAGE_KEYS.FACILITIES, list);
    },

    getFacilityById(id) {
      return this.getFacilities().find(f => f.id === id) || null;
    },

    getReports() {
      return safeRead(STORAGE_KEYS.REPORTS, DEFAULT_REPORTS);
    },

    saveReports(list) {
      return safeWrite(STORAGE_KEYS.REPORTS, list);
    },

    getPartners() {
      return safeRead(STORAGE_KEYS.PARTNERS, DEFAULT_PARTNERS);
    },

    savePartners(list) {
      return safeWrite(STORAGE_KEYS.PARTNERS, list);
    },

    resetAll() {
      safeWrite(STORAGE_KEYS.FACILITIES, clone(DEFAULT_FACILITIES));
      safeWrite(STORAGE_KEYS.REPORTS, clone(DEFAULT_REPORTS));
      safeWrite(STORAGE_KEYS.PARTNERS, clone(DEFAULT_PARTNERS));
    }
  };

  /**
   * Utility helpers shared across modules
   */
  const Utils = {
    todayISO() {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    },

    daysSince(dateStr) {
      if (!dateStr) return 999;
      const target = new Date(dateStr + 'T00:00:00');
      if (isNaN(target.getTime())) return 999;
      const now = new Date();
      const diffMs = now.getTime() - target.getTime();
      return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
    },

    formatDate(dateStr) {
      if (!dateStr) return 'Not recorded';
      const dt = new Date(dateStr + 'T00:00:00');
      if (isNaN(dt.getTime())) return dateStr;
      return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    },

    escapeHTML(str) {
      if (str === null || str === undefined) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    haversineKm(lat1, lng1, lat2, lng2) {
      const toRad = deg => (deg * Math.PI) / 180;
      const R = 6371;
      const dLat = toRad(lat2 - lat1);
      const dLng = toRad(lng2 - lng1);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return Math.round(R * c * 10) / 10;
    },

    /**
     * Computes a transparent reliability indicator from sample facility status,
     * verification recency, and active unresolved complaints.
     * Never represents an old verification date as proof of current openness.
     */
    getReliability(facility, allReports) {
      const days = this.daysSince(facility.lastChecked);
      const activeReports = (allReports || []).filter(
        r => r.facilityId === facility.id && r.status !== 'Resolved'
      );

      if (facility.availability === 'Closed') {
        return {
          level: 'Closed',
          tone: 'error',
          summary: 'Marked closed in sample records — choose an alternative nearby.'
        };
      }
      if (facility.verificationStatus === 'Reported' || activeReports.length > 0) {
        return {
          level: 'Reported Issue',
          tone: 'error',
          summary: `${activeReports.length || 1} active issue report(s) awaiting review.`
        };
      }
      if (facility.verificationStatus === 'Verified' && days <= 7 && facility.availability === 'Open') {
        return {
          level: 'High Confidence',
          tone: 'success',
          summary: `Checked ${days === 0 ? 'today' : days + ' day(s) ago'} with no open complaints.`
        };
      }
      if (facility.verificationStatus === 'Verified' && days <= 21) {
        return {
          level: 'Moderate Confidence',
          tone: 'warning',
          summary: `Checked ${days} days ago; condition may vary by time of day.`
        };
      }
      return {
        level: 'Needs Confirmation',
        tone: 'warning',
        summary: `Last checked ${days > 365 ? 'long' : days + ' days'} ago — old data does not prove current access.`
      };
    }
  };

  /**
   * Minimal Lucide-inspired inline SVG icons (no emoji icons in main UI)
   */
  const Icons = {
    svg(path, size = 16, cls = '') {
      return `<svg class="ts-icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
    },
    mapPin: (s = 16) => Icons.svg('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>', s),
    search: (s = 16) => Icons.svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', s),
    droplet: (s = 16) => Icons.svg('<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>', s),
    shieldCheck: (s = 16) => Icons.svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/>', s),
    alertTriangle: (s = 16) => Icons.svg('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>', s),
    xCircle: (s = 16) => Icons.svg('<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>', s),
    clock: (s = 16) => Icons.svg('<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>', s),
    checkCircle: (s = 16) => Icons.svg('<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>', s),
    sparkles: (s = 16) => Icons.svg('<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>', s),
    accessibility: (s = 16) => Icons.svg('<circle cx="16" cy="4" r="1"/><path d="m18 19 1-7-6 1"/><path d="m5 8 3-3 5.5 3-2.36 3.5"/><path d="M4.24 14.5a5 5 0 0 0 6.88 6"/><path d="M13.76 17.5a5 5 0 0 0-6.88-6"/>', s),
    users: (s = 16) => Icons.svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>', s),
    list: (s = 16) => Icons.svg('<line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/>', s),
    map: (s = 16) => Icons.svg('<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" x2="9" y1="3" y2="18"/><line x1="15" x2="15" y1="6" y2="21"/>', s),
    navigation: (s = 16) => Icons.svg('<polygon points="3 11 22 2 13 21 11 13 3 11"/>', s),
    arrowLeft: (s = 16) => Icons.svg('<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', s),
    flag: (s = 16) => Icons.svg('<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>', s),
    building: (s = 16) => Icons.svg('<rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>', s),
    qrCode: (s = 16) => Icons.svg('<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/>', s),
    rotateCcw: (s = 16) => Icons.svg('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>', s),
    menu: (s = 20) => Icons.svg('<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>', s),
    close: (s = 20) => Icons.svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', s),
    helpCircle: (s = 16) => Icons.svg('<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>', s),
    edit: (s = 16) => Icons.svg('<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>', s),
    sliders: (s = 16) => Icons.svg('<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/>', s),
    locate: (s = 16) => Icons.svg('<line x1="2" x2="5" y1="12" y2="12"/><line x1="19" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="5"/><line x1="12" x2="12" y1="19" y2="22"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/>', s)
  };

  TS.STORAGE_KEYS = STORAGE_KEYS;
  TS.UI_STRINGS = UI_STRINGS;
  TS.BENGALURU_AREAS = BENGALURU_AREAS;
  TS.FACILITY_CATEGORIES = FACILITY_CATEGORIES;
  TS.REPORT_CATEGORIES = REPORT_CATEGORIES;
  TS.STATUS_DEFINITIONS = STATUS_DEFINITIONS;
  TS.DEFAULT_FACILITIES = DEFAULT_FACILITIES;
  TS.DEFAULT_REPORTS = DEFAULT_REPORTS;
  TS.DEFAULT_PARTNERS = DEFAULT_PARTNERS;
  TS.StorageService = StorageService;
  TS.Utils = Utils;
  TS.Icons = Icons;
})(window.ToiletSure);
