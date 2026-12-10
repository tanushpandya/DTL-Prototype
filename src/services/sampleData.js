/**
 * ToiletSure 2.0 — Sample Demonstration Data, Constants & Shared Helpers
 * Used strictly in Sample Demo Mode (or fallback when Supabase is unreachable).
 * Never pretends to be live production database records.
 */

export const BENGALURU_AREAS = [
  { name: 'Jayanagar', lat: 12.9299, lng: 77.5824 },
  { name: 'BTM Layout', lat: 12.9166, lng: 77.6101 },
  { name: 'JP Nagar', lat: 12.9063, lng: 77.5857 },
  { name: 'Basavanagudi', lat: 12.9406, lng: 77.5738 },
  { name: 'Banashankari', lat: 12.9255, lng: 77.5468 },
  { name: 'Koramangala', lat: 12.9352, lng: 77.6245 },
  { name: 'Indiranagar', lat: 12.9784, lng: 77.6408 },
  { name: 'Malleshwaram', lat: 13.0031, lng: 77.5643 }
];

export const FACILITY_CATEGORIES = [
  'Public Toilet',
  'Petrol Pump Partner',
  'Restaurant Partner',
  'Commercial Establishment'
];

export const REPORT_CATEGORIES = [
  'Toilet is locked or closed',
  'No water available',
  'Poor cleanliness',
  'Damaged facility',
  'Incorrect opening hours',
  "Women's facility unavailable",
  'Accessibility problem',
  'Other'
];

export const STATUS_DEFINITIONS = {
  Verified: 'Facility details were recently confirmed during a local check.',
  Unverified: 'Details have not been confirmed recently. Older check dates do not guarantee current access.',
  Reported: 'A user has reported a recent issue that is under review.',
  Closed: 'Currently marked closed.'
};

function isoDaysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

export const SAMPLE_FACILITIES = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Jayanagar 4th Block Complex Public Toilet',
    category: 'Public Toilet',
    area: 'Jayanagar',
    address: 'Near BMTC Bus Stand, 11th Main Rd, 4th Block, Jayanagar',
    latitude: 12.9288,
    longitude: 77.5835,
    opening_hours: '05:30 AM – 10:30 PM',
    availability_status: 'Open',
    verification_status: 'Verified',
    water_available: 'Available',
    cleanliness_status: 'Good',
    womens_facility: 'Available',
    accessibility_information: 'Accessible',
    access_conditions: 'Free for outdoor workers and general public; drinking water tap outside.',
    last_verified_at: isoDaysAgo(1),
    is_sample: true
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'BTM 2nd Stage Highway Fuel Station Partner',
    category: 'Petrol Pump Partner',
    area: 'BTM Layout',
    address: '16th Main Rd, BTM 2nd Stage, Bengaluru',
    latitude: 12.9152,
    longitude: 77.6092,
    opening_hours: '06:00 AM – 11:00 PM',
    availability_status: 'Open',
    verification_status: 'Verified',
    water_available: 'Available',
    cleanliness_status: 'Good',
    womens_facility: 'Available',
    accessibility_information: 'Partial',
    access_conditions: 'Free for auto/cab drivers, delivery riders, and fuel customers.',
    last_verified_at: isoDaysAgo(2),
    is_sample: true
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    name: 'JP Nagar 3rd Phase Metro Approach Facility',
    category: 'Public Toilet',
    area: 'JP Nagar',
    address: 'Outer Ring Rd Service Lane, JP Nagar 3rd Phase',
    latitude: 12.9078,
    longitude: 77.5904,
    opening_hours: '06:00 AM – 09:30 PM',
    availability_status: 'Open',
    verification_status: 'Reported',
    water_available: 'Unavailable',
    cleanliness_status: 'Poor',
    womens_facility: 'Available',
    accessibility_information: 'Accessible',
    access_conditions: 'Nominal Rs. 5 maintenance fee; currently flagged for water shortage.',
    last_verified_at: isoDaysAgo(1),
    is_sample: true
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    name: 'Gandhi Bazaar Market Commercial Arcade',
    category: 'Commercial Establishment',
    area: 'Basavanagudi',
    address: 'DVG Road Junction, Gandhi Bazaar, Basavanagudi',
    latitude: 12.9424,
    longitude: 77.5719,
    opening_hours: '08:00 AM – 09:00 PM',
    availability_status: 'Open',
    verification_status: 'Unverified',
    water_available: 'Available',
    cleanliness_status: 'Average',
    womens_facility: 'Unavailable',
    accessibility_information: 'Not Accessible',
    access_conditions: 'Free for market vendors and delivery staff during shop hours.',
    last_verified_at: isoDaysAgo(42),
    is_sample: true
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    name: 'Banashankari TTMC Side Public Toilet',
    category: 'Public Toilet',
    area: 'Banashankari',
    address: 'Kanakapura Rd, near BSK 2nd Stage Bus Terminus',
    latitude: 12.9248,
    longitude: 77.5479,
    opening_hours: '05:30 AM – 10:00 PM (Temporarily Closed)',
    availability_status: 'Closed',
    verification_status: 'Unverified',
    water_available: 'Unknown',
    cleanliness_status: 'Unknown',
    womens_facility: 'Available',
    accessibility_information: 'Accessible',
    access_conditions: 'Temporarily closed for plumbing maintenance.',
    last_verified_at: isoDaysAgo(21),
    is_sample: true
  },
  {
    id: '11111111-1111-4111-8111-111111111106',
    name: 'Koramangala 80 Feet Road Darshini Partner',
    category: 'Restaurant Partner',
    area: 'Koramangala',
    address: '4th Block, 80 Feet Rd, Koramangala',
    latitude: 12.9345,
    longitude: 77.6261,
    opening_hours: '07:00 AM – 10:30 PM',
    availability_status: 'Open',
    verification_status: 'Verified',
    water_available: 'Available',
    cleanliness_status: 'Good',
    womens_facility: 'Available',
    accessibility_information: 'Not Accessible',
    access_conditions: 'Open to delivery riders and outdoor workers without purchase required.',
    last_verified_at: isoDaysAgo(2),
    is_sample: true
  },
  {
    id: '11111111-1111-4111-8111-111111111107',
    name: 'Indiranagar 100 Feet Road Fuel Partner',
    category: 'Petrol Pump Partner',
    area: 'Indiranagar',
    address: '100 Feet Rd near 12th Main, Indiranagar',
    latitude: 12.9765,
    longitude: 77.6412,
    opening_hours: '06:00 AM – 11:30 PM',
    availability_status: 'Open',
    verification_status: 'Unverified',
    water_available: 'Unknown',
    cleanliness_status: 'Average',
    womens_facility: 'Available',
    accessibility_information: 'Accessible',
    access_conditions: 'Free access for workers; last verification is older than two weeks.',
    last_verified_at: isoDaysAgo(28),
    is_sample: true
  },
  {
    id: '11111111-1111-4111-8111-111111111108',
    name: 'Malleshwaram 8th Cross Market Public Facility',
    category: 'Public Toilet',
    area: 'Malleshwaram',
    address: '8th Cross Market Lane, Malleshwaram',
    latitude: 13.0021,
    longitude: 77.5656,
    opening_hours: '06:00 AM – 09:00 PM',
    availability_status: 'Open',
    verification_status: 'Reported',
    water_available: 'Available',
    cleanliness_status: 'Poor',
    womens_facility: 'Available',
    accessibility_information: 'Not Accessible',
    access_conditions: 'Free public access; flagged for cleaning and latch repair.',
    last_verified_at: isoDaysAgo(2),
    is_sample: true
  },
  {
    id: '11111111-1111-4111-8111-111111111109',
    name: 'Jayanagar 9th Block East End Trade Hub',
    category: 'Commercial Establishment',
    area: 'Jayanagar',
    address: 'East End Main Rd, 9th Block, Jayanagar',
    latitude: 12.9195,
    longitude: 77.5923,
    opening_hours: '09:00 AM – 08:30 PM',
    availability_status: 'Unknown',
    verification_status: 'Unverified',
    water_available: 'Unknown',
    cleanliness_status: 'Unknown',
    womens_facility: 'Unknown',
    accessibility_information: 'Unknown',
    access_conditions: 'Basement parking utility block; check with security desk.',
    last_verified_at: isoDaysAgo(55),
    is_sample: true
  },
  {
    id: '11111111-1111-4111-8111-111111111110',
    name: 'Koramangala Sony Signal Partner Station',
    category: 'Petrol Pump Partner',
    area: 'Koramangala',
    address: '100 Feet Rd, near Sony World Junction, Koramangala',
    latitude: 12.9369,
    longitude: 77.6285,
    opening_hours: '24 Hours (Attendant 6 AM – 10 PM)',
    availability_status: 'Open',
    verification_status: 'Verified',
    water_available: 'Available',
    cleanliness_status: 'Average',
    womens_facility: 'Available',
    accessibility_information: 'Accessible',
    access_conditions: 'Free for drivers, delivery riders, and sanitation workers.',
    last_verified_at: isoDaysAgo(4),
    is_sample: true
  }
];

export const SAMPLE_COMPLAINTS = [
  {
    id: 'CMP-101',
    facility_id: '11111111-1111-4111-8111-111111111103',
    facility_name: 'JP Nagar 3rd Phase Metro Approach Facility',
    issue_category: 'No water available',
    description: 'Taps inside both cubicles had no running water during morning shift.',
    complaint_status: 'Pending',
    created_at: isoDaysAgo(1),
    is_sample: true
  },
  {
    id: 'CMP-102',
    facility_id: '11111111-1111-4111-8111-111111111108',
    facility_name: 'Malleshwaram 8th Cross Market Public Facility',
    issue_category: 'Poor cleanliness',
    description: 'Floor muddy near entrance and stall 2 latch loose.',
    complaint_status: 'Reviewed',
    created_at: isoDaysAgo(2),
    is_sample: true
  }
];

export const SAMPLE_PARTNER_REGISTRATIONS = [
  {
    id: 'PRT-001',
    business_name: 'Indiranagar 100 Feet Road Fuel Partner',
    contact_person: 'Karthik Rao',
    business_category: 'Petrol Pump Partner',
    area: 'Indiranagar',
    address: '100 Feet Rd near 12th Main, Indiranagar',
    opening_hours: '06:00 AM – 11:30 PM',
    water_available: 'Unknown',
    cleanliness_status: 'Average',
    womens_facility: 'Available',
    accessibility_information: 'Accessible',
    access_conditions: 'Free access for workers; awaiting verification check.',
    contact_information: '+91 98000 55667',
    registration_status: 'Pending',
    facility_id: null,
    created_at: isoDaysAgo(3),
    is_sample: true
  }
];

// No fictional approved ratings are pre-populated so real user ratings stay uncontaminated.
export const SAMPLE_REVIEWS = [];

export const Utils = {
  escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  daysSince(isoStr) {
    if (!isoStr) return 999;
    const dt = new Date(isoStr);
    if (isNaN(dt.getTime())) return 999;
    return Math.max(0, Math.floor((Date.now() - dt.getTime()) / (1000 * 60 * 60 * 24)));
  },

  formatDate(isoStr) {
    if (!isoStr) return 'Not recorded';
    const dt = new Date(isoStr);
    if (isNaN(dt.getTime())) return String(isoStr);
    return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  },

  haversineKm(lat1, lng1, lat2, lng2) {
    if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) return null;
    const toRad = deg => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
  },

  formatRelativeTime(isoStr) {
    if (!isoStr) return '';
    const dt = new Date(isoStr);
    if (isNaN(dt.getTime())) return '';
    const diffMins = Math.max(0, Math.floor((Date.now() - dt.getTime()) / 60000));
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min(s) ago`;
    const diffHrs = Math.floor(diffMins / 60);
    if (diffHrs < 24) return `${diffHrs} hr(s) ago`;
    const diffDays = Math.floor(diffHrs / 24);
    return `${diffDays} day(s) ago`;
  },

  async getClientTokenHash() {
    const key = 'toiletsure_client_token_v1';
    let token = '';
    try {
      token = window.localStorage.getItem(key) || '';
      if (!token) {
        const bytes = new Uint8Array(16);
        window.crypto.getRandomValues(bytes);
        token = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
        window.localStorage.setItem(key, token);
      }
    } catch {
      token = 'ephemeral-session-token-123456';
    }
    try {
      if (window.crypto?.subtle) {
        const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
        return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch {}
    return token.padEnd(32, '0');
  },

  computeRatingStats(approvedReviews) {
    const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    if (!approvedReviews || !approvedReviews.length) {
      return { average: null, count: 0, breakdown };
    }
    let sum = 0;
    approvedReviews.forEach(r => {
      const val = Math.min(5, Math.max(1, Number(r.rating) || 0));
      breakdown[val]++;
      sum += val;
    });
    return {
      average: Math.round((sum / approvedReviews.length) * 10) / 10,
      count: approvedReviews.length,
      breakdown
    };
  },

  renderStarsText(avg) {
    if (avg == null) return '';
    const rounded = Math.round(avg);
    return '★'.repeat(rounded) + '☆'.repeat(5 - rounded);
  },

  getReliability(facility) {
    const days = this.daysSince(facility.last_verified_at);
    if (facility.availability_status === 'Closed') {
      return { level: 'Closed', tone: 'error', summary: 'Marked closed — pick a nearby open option.' };
    }
    if (facility.verification_status === 'Reported') {
      return { level: 'Reported Issue', tone: 'error', summary: 'An issue report is pending review.' };
    }
    if (facility.verification_status === 'Verified' && days <= 7 && facility.availability_status === 'Open') {
      return {
        level: 'High Confidence',
        tone: 'success',
        summary: `Verified ${days === 0 ? 'today' : `${days} day(s) ago`}.`
      };
    }
    return {
      level: 'Needs Confirmation',
      tone: 'warning',
      summary: days > 365
        ? 'Not verified recently — status may have changed.'
        : `Last checked ${days} day(s) ago — older dates do not confirm current access.`
    };
  }
};

export const Icons = {
  svg(path, size = 16, cls = '') {
    return `<svg class="ts-icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  },
  mapPin: (s = 16) => Icons.svg('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>', s),
  search: (s = 16) => Icons.svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', s),
  droplet: (s = 16) => Icons.svg('<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>', s),
  shieldCheck: (s = 16) => Icons.svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/>', s),
  alertTriangle: (s = 16) => Icons.svg('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>', s),
  checkCircle: (s = 16) => Icons.svg('<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>', s),
  xCircle: (s = 16) => Icons.svg('<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>', s),
  clock: (s = 16) => Icons.svg('<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>', s),
  arrowLeft: (s = 16) => Icons.svg('<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', s),
  flag: (s = 16) => Icons.svg('<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>', s),
  building: (s = 16) => Icons.svg('<rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>', s),
  list: (s = 16) => Icons.svg('<line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/>', s),
  map: (s = 16) => Icons.svg('<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" x2="9" y1="3" y2="18"/><line x1="15" x2="15" y1="6" y2="21"/>', s),
  locate: (s = 16) => Icons.svg('<line x1="2" x2="5" y1="12" y2="12"/><line x1="19" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="5"/><line x1="12" x2="12" y1="19" y2="22"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/>', s),
  qrCode: (s = 16) => Icons.svg('<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/>', s),
  lock: (s = 16) => Icons.svg('<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>', s),
  rotateCcw: (s = 16) => Icons.svg('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>', s),
  menu: (s = 20) => Icons.svg('<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>', s),
  close: (s = 20) => Icons.svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', s),
  sun: (s = 18) => Icons.svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>', s),
  moon: (s = 18) => Icons.svg('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>', s),
  download: (s = 15) => Icons.svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>', s),
  printer: (s = 15) => Icons.svg('<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>', s),
  wifiOff: (s = 16) => Icons.svg('<line x1="2" x2="22" y1="2" y2="22"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 4.17-2.65"/><path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76"/><path d="M16.85 11.25a10 10 0 0 1 2.22 1.68"/><path d="M5 13a10 10 0 0 1 5.24-2.76"/><line x1="12" x2="12.01" y1="20" y2="20"/>', s),
  messageSquare: (s = 15) => Icons.svg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>', s),
  thumbsUp: (s = 15) => Icons.svg('<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>', s),
  star: (s = 16, filled = false) =>
    `<svg class="ts-icon" width="${s}" height="${s}" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`
};
