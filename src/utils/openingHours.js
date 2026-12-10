/**
 * ToiletSure — Automatic Bengaluru Opening-Hours Calculator
 * Computes Open now / Closed now using Asia/Kolkata local time.
 * Supports 12h/24h ranges, overnight schedules crossing midnight, and 24-hour facilities.
 */

export function getBengaluruMinutesOfDay(referenceDate = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(referenceDate);
    const hourPart = Number(parts.find(p => p.type === 'hour')?.value || 0) % 24;
    const minPart = Number(parts.find(p => p.type === 'minute')?.value || 0);
    return hourPart * 60 + minPart;
  } catch {
    // Fallback to UTC+5:30 calculation if Intl timeZone is unavailable
    const utcMins = referenceDate.getUTCHours() * 60 + referenceDate.getUTCMinutes();
    return (utcMins + 330) % 1440;
  }
}

function parseTimeTokenToMinutes(token) {
  const m = token
    .trim()
    .toUpperCase()
    .match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/);
  if (!m) return null;

  let hour = Number(m[1]);
  const minute = m[2] !== undefined ? Number(m[2]) : 0;
  const period = m[3] || null;

  if (minute < 0 || minute > 59) return null;

  if (period) {
    if (hour < 1 || hour > 12) return null;
    if (period === 'AM') {
      hour = hour === 12 ? 0 : hour;
    } else {
      hour = hour === 12 ? 12 : hour + 12;
    }
  } else {
    if (hour < 0 || hour > 24) return null;
    if (hour === 24 && minute !== 0) return null;
    if (hour === 24) hour = 0;
  }

  return hour * 60 + minute;
}

export function formatMinutes12h(totalMins) {
  const mins = ((totalMins % 1440) + 1440) % 1440;
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Computes opening status purely from opening_hours text and Bengaluru local time.
 * Never confuses manual availability_status with calculated schedule status.
 */
export function calculateOpeningStatus(openingHoursStr, referenceDate = new Date()) {
  const raw = (openingHoursStr || '').trim();
  if (!raw) {
    return { reliable: false, isOpen: null, state: 'unconfirmed', nextTime: null };
  }

  const lower = raw.toLowerCase();

  // Explicit temporary closure notes inside opening hours cannot be reliably treated as open
  if (
    lower.includes('closed') ||
    lower.includes('closure') ||
    lower.includes('maintenance') ||
    lower.includes('unavailable')
  ) {
    return { reliable: false, isOpen: null, state: 'unconfirmed', nextTime: null };
  }

  // 24-hour facilities (e.g., "24 Hours", "24x7", "24 Hours (Attendant 6 AM - 10 PM)")
  if (/^\s*(open\s+)?24\s*(hours|hrs|x\s*7|\/\s*7)/i.test(raw)) {
    return { reliable: true, isOpen: true, state: 'open_24h', nextTime: null };
  }

  // Strip trailing parenthetical notes like "(Standard hours)"
  const cleaned = raw.replace(/\([^)]*\)/g, '').trim();

  // Match time range separated by -, –, —, or "to"
  const rangeMatch = cleaned.match(
    /(\d{1,2}(?::\d{2})?\s*(?:AM|PM)?)\s*(?:-|–|—|to)\s*(\d{1,2}(?::\d{2})?\s*(?:AM|PM)?)/i
  );
  if (!rangeMatch) {
    return { reliable: false, isOpen: null, state: 'unconfirmed', nextTime: null };
  }

  const startMins = parseTimeTokenToMinutes(rangeMatch[1]);
  const endMins = parseTimeTokenToMinutes(rangeMatch[2]);

  if (startMins === null || endMins === null) {
    return { reliable: false, isOpen: null, state: 'unconfirmed', nextTime: null };
  }

  if (startMins === endMins) {
    return { reliable: true, isOpen: true, state: 'open_24h', nextTime: null };
  }

  const nowMins = getBengaluruMinutesOfDay(referenceDate);

  let isOpen;
  if (startMins < endMins) {
    // Standard daytime range (e.g., 05:30 AM – 10:30 PM)
    isOpen = nowMins >= startMins && nowMins < endMins;
  } else {
    // Crosses midnight (e.g., 08:00 PM – 04:00 AM)
    isOpen = nowMins >= startMins || nowMins < endMins;
  }

  return {
    reliable: true,
    isOpen,
    state: isOpen ? 'open' : 'closed',
    nextTime: isOpen ? formatMinutes12h(endMins) : formatMinutes12h(startMins)
  };
}
