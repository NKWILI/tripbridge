/* PartPakt — Expert Support: the fictional expert team, needs, agenda topics and booking rules.
 * DEMO ONLY: every expert is invented ("Fictional expert (demo)"), shown with initials, never a photo,
 * never a real employer. Ratings and years are demo values. Agenda bullets are topics, never answers:
 * no duty rates, no "you need X". Prices come from billing-data.js (EXPERT_PACKAGES = the formats).
 * Pure functions only; texts live in i18n.js (ex_*). Last checked: 2026-12-12.
 */
(function (global) {
  /** Formats are the Expert Support packages in billing-data.js. Written answer = doc_check (no slot). */
  const FORMAT_MINUTES = { doc_check: 0, partner_call: 60, customs_session: 90, contract_review: 0 };
  const WRITTEN_DAYS = 3;

  /** What a company can ask for; formats in order of preference (the first is preselected). */
  const NEEDS = [
    { id: 'customs_code', formats: ['customs_session', 'doc_check'] },
    { id: 'import_rules', formats: ['partner_call', 'doc_check'] },
    { id: 'doc_list', formats: ['doc_check'] },
    { id: 'partner_check', formats: ['partner_call'] },
    { id: 'meetings', formats: ['partner_call'] },
    { id: 'intercultural', formats: ['partner_call', 'doc_check'] },
    { id: 'first_shipment', formats: ['partner_call', 'doc_check'] },
    { id: 'quality', formats: ['partner_call', 'doc_check'] },
    { id: 'sales_route', formats: ['partner_call', 'doc_check'] },
    { id: 'contract_review', formats: ['contract_review', 'doc_check', 'partner_call'] }
  ];
  const SITUATIONS = ['first_meeting', 'partner_docs', 'shipment_soon', 'exploring'];
  const LANGS = ['en', 'de', 'id'];
  const DIRECTIONS = ['de_id', 'id_de'];

  /** Fictional team. dirs: the export directions an expert covers (de_id = German company selling into Indonesia).
   * lead: the needs that are the expert's specialism; they rank first for those needs, before language. */
  const EXPERTS = [
    { id: 'kv', name: 'Katrin Vogel', initials: 'KV', tone: 1, langs: ['de', 'en'], needs: ['customs_code', 'import_rules', 'first_shipment'], lead: ['customs_code', 'import_rules'], dirs: ['id_de'], years: 14, rating: 4.9 },
    { id: 'rp', name: 'Rizky Pratama', initials: 'RP', tone: 2, langs: ['id', 'en'], needs: ['customs_code', 'import_rules', 'first_shipment'], lead: ['customs_code', 'import_rules'], dirs: ['de_id'], years: 12, rating: 4.8 },
    { id: 'sw', name: 'Sari Wulandari', initials: 'SW', tone: 3, langs: ['id', 'en', 'de'], needs: ['import_rules', 'doc_list'], lead: ['doc_list'], dirs: ['de_id', 'id_de'], years: 10, rating: 4.7 },
    { id: 'tb', name: 'Thomas Berger', initials: 'TB', tone: 4, langs: ['de', 'en'], needs: ['partner_check', 'doc_list', 'quality', 'sales_route', 'contract_review'], lead: ['partner_check', 'contract_review'], dirs: ['de_id', 'id_de'], years: 18, rating: 4.8 },
    { id: 'da', name: 'Dewi Anggraini', initials: 'DA', tone: 5, langs: ['id', 'en'], needs: ['meetings', 'intercultural', 'partner_check', 'sales_route', 'contract_review'], lead: ['meetings', 'sales_route', 'intercultural'], dirs: ['de_id', 'id_de'], years: 15, rating: 4.9 },
    { id: 'jw', name: 'Jonas Weber', initials: 'JW', tone: 6, langs: ['de', 'en', 'id'], needs: ['first_shipment', 'meetings', 'intercultural', 'customs_code'], lead: ['first_shipment'], dirs: ['de_id', 'id_de'], years: 11, rating: 4.6 },
    { id: 'ah', name: 'Andreas Hartono', initials: 'AH', tone: 1, langs: ['id', 'en', 'de'], needs: ['quality', 'partner_check', 'contract_review'], lead: ['quality'], dirs: ['de_id', 'id_de'], years: 16, rating: 4.8 }
  ];

  /** Agenda bullets per need: count per direction ('both' when the same for both). Keys: ex_ag_<need>_<dir>_<n>. */
  const AGENDA = {
    customs_code: { de_id: 4, id_de: 4 },
    import_rules: { de_id: 4, id_de: 4 },
    doc_list: { de_id: 3, id_de: 3 },
    partner_check: { both: 4 },
    meetings: { de_id: 3, id_de: 3 },
    intercultural: { both: 4 },
    first_shipment: { both: 4 },
    quality: { both: 4 },
    sales_route: { both: 4 },
    contract_review: { both: 4 }
  };

  /**
   * Session start times in UTC. 07:00–08:30 UTC is 08:00–09:30 in Berlin and 14:00–15:30 in Jakarta in winter,
   * 09:00–10:30 Berlin and 14:00–15:30 Jakarta in summer: inside working hours in both countries all year,
   * and a 90-minute session still ends by 17:00 in Jakarta.
   */
  const SLOT_TIMES_UTC = ['07:00', '07:30', '08:00', '08:30'];
  const SLOT_DAYS = 10;
  const SLOT_FIRST_OFFSET = 2;

  /* ——— Dates (UTC, so results do not depend on the visitor's time zone) ——— */

  function utcDay(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
  }

  function dayStr(d) {
    return d.toISOString().slice(0, 10);
  }

  function addWorkingDays(today, n) {
    const d = utcDay(today);
    if (!d) return '';
    let left = n;
    while (left > 0) {
      d.setUTCDate(d.getUTCDate() + 1);
      const wd = d.getUTCDay();
      if (wd !== 0 && wd !== 6) left -= 1;
    }
    return dayStr(d);
  }

  /* ——— Lookups ——— */

  function need(id) {
    return NEEDS.find(n => n.id === id) || null;
  }

  function expert(id) {
    return EXPERTS.find(e => e.id === id) || null;
  }

  function directionFor(originCountry) {
    return originCountry === 'Indonesia' ? 'id_de' : 'de_id';
  }

  /**
   * Experts for a need and direction, best first: specialist for the need, then speaks the chosen language,
   * then rating, then name. The first is the match; the next two are "other experts".
   */
  function matchExperts(needId, dir, lang) {
    if (!need(needId) || !DIRECTIONS.includes(dir)) return [];
    return EXPERTS.filter(e => e.needs.includes(needId) && e.dirs.includes(dir))
      .sort((a, b) => (b.lead.includes(needId) - a.lead.includes(needId)) || (b.langs.includes(lang) - a.langs.includes(lang))
        || (b.rating - a.rating) || a.name.localeCompare(b.name));
  }

  function agendaKeys(needId, dir) {
    const a = AGENDA[needId];
    if (!a) return [];
    const key = a.both ? 'both' : dir;
    const n = a[key] || 0;
    return Array.from({ length: n }, (_, i) => `ex_ag_${needId}_${key}_${i + 1}`);
  }

  function isWritten(format) {
    return format === 'doc_check' || format === 'contract_review';
  }

  /**
   * Free times for an expert: working days from today+2 for 10 working days, 1–2 times a day in a
   * fixed pattern per expert (the real product shows the expert's calendar). ISO strings in UTC.
   */
  function slotsFor(expertId, today) {
    const idx = EXPERTS.findIndex(e => e.id === expertId);
    if (idx < 0 || !utcDay(today)) return [];
    const out = [];
    for (let i = 0; i < SLOT_DAYS; i++) {
      if ((i + idx) % 3 === 2) continue;
      const day = addWorkingDays(today, SLOT_FIRST_OFFSET + i);
      const a = (i * 3 + idx) % SLOT_TIMES_UTC.length;
      const times = (i + idx) % 2 ? [a] : [a, (a + 2) % SLOT_TIMES_UTC.length];
      times.sort().forEach(k => out.push(`${day}T${SLOT_TIMES_UTC[k]}:00Z`));
    }
    return out;
  }

  /** Due date of a written answer: 3 working days after booking. */
  function writtenDue(today) {
    return addWorkingDays(today, WRITTEN_DAYS);
  }

  /* ——— Bookings (stored in state.purchases, kind 'expert') ——— */

  const ID_RE = /^[a-z_]{2,20}$/;
  const SLOT_RE = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:00Z)?$/;

  /** Expert fields of a booking, whitelisted. No free text, nothing about the user. */
  function normalizeBooking(b) {
    if (!b || typeof b !== 'object' || !expert(b.expertId) || !need(b.need)) return null;
    const rating = Number(b.rating);
    return {
      expertId: b.expertId,
      need: b.need,
      dir: DIRECTIONS.includes(b.dir) ? b.dir : 'de_id',
      productId: ID_RE.test(String(b.productId)) ? b.productId : '',
      situation: SITUATIONS.includes(b.situation) ? b.situation : 'exploring',
      lang: LANGS.includes(b.lang) ? b.lang : 'en',
      slot: SLOT_RE.test(String(b.slot)) ? b.slot : '',
      rating: rating >= 1 && rating <= 5 ? Math.round(rating) : 0,
      demoDone: !!b.demoDone
    };
  }

  /** The stored purchase: receipt fields win over booking fields, so a booking can never change kind, price or receipt. */
  function toPurchase(base, booking) {
    const b = normalizeBooking(booking);
    return b ? Object.assign(b, base) : null;
  }

  /** Session end (calls) or due date end (written), as a timestamp. */
  function bookingEnd(format, slot) {
    if (!slot) return NaN;
    if (isWritten(format) || slot.length === 10) return Date.parse(slot.slice(0, 10) + 'T23:59:59Z');
    return Date.parse(slot) + (FORMAT_MINUTES[format] || 60) * 60000;
  }

  /**
   * Steps: booked → expert confirmed → session (or written answer) → summary ready.
   * Returns how many are done: 2 until the session has ended, then 4. The demo can skip ahead (demoDone).
   */
  function bookingProgress(format, slot, nowMs, demoDone) {
    if (demoDone) return 4;
    const end = bookingEnd(format, slot);
    return Number.isFinite(end) && nowMs >= end ? 4 : 2;
  }

  global.TBExperts = {
    FORMAT_MINUTES, WRITTEN_DAYS, NEEDS, SITUATIONS, LANGS, DIRECTIONS, EXPERTS, AGENDA, SLOT_TIMES_UTC,
    addWorkingDays, need, expert, directionFor, matchExperts, agendaKeys, isWritten, slotsFor, writtenDue,
    normalizeBooking, toPurchase, bookingEnd, bookingProgress
  };
})(typeof window !== 'undefined' ? window : globalThis);
