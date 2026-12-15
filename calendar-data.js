/* PartPakt — calendar for the Germany ↔ Indonesia partnership (Run the partnership, step 9).
 * Every date carries a status and a source. Status values:
 *   official   — published by the responsible authority or organiser
 *   expected   — announced as planned, not final
 *   estimated  — calculated; the official date is set later
 *   to_confirm — from trade-fair listings; confirm with the organiser
 * warnDays: how many days before the start the date appears in the alerts.
 * kind 'trade_rule' entries are rule changes (Trade Intelligence demo banner).
 * Germany: nationwide public holidays only (all 16 states). Indonesia: SKB 2027
 * national holidays and cuti bersama. Last checked: 2026-12-15.
 */
(function (global) {
  const SRC = {
    ecCepa: { name: 'European Commission — EU–Indonesia trade relations', url: 'https://policy.trade.ec.europa.eu/eu-trade-relationships-country-and-region/countries-and-regions/indonesia_en' },
    gspReg: { name: 'Commission Delegated Regulation (EU) 2025/1951', url: 'https://eur-lex.europa.eu/eli/reg_del/2025/1951/oj/eng' },
    skb2027: { name: 'SKB 3 Menteri — libur nasional dan cuti bersama 2027 (Setneg)', url: 'https://setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2027' },
    kemenag: { name: 'Kementerian Agama — start of Ramadan set by sidang isbat', url: 'https://kemenag.go.id' },
    deHolidays: { name: 'Deutsche Bundesbank — public holidays in Germany 2027 (nationwide)', url: 'https://www.bundesbank.de/resource/blob/749314/d727f4a4d67d280c9d80b52c0f275e9c/472B63F073F071307366337C94F8C870/feiertage-in-deutschland-1-data.pdf' },
    inapa: { name: 'INAPA Jakarta — trade-fair listing', url: 'https://www.tradefairdates.com/INAPA-amp-M11391/Jakarta.html' },
    automechanika: { name: 'Messe Frankfurt — Automechanika save the date', url: 'https://automechanika.messefrankfurt.com/frankfurt/en/planning-preparation/landing/save-the-date.html' }
  };

  const EVENTS = [
    /* ——— Trade rules ——— */
    { id: 'cepa_ep_vote', start: '2026-12-17', end: '2026-12-17', country: 'EU', kind: 'trade_rule', status: 'expected', warnDays: 30, source: SRC.ecCepa },
    { id: 'gsp_end', start: '2027-01-01', end: '2027-01-01', country: 'EU', kind: 'trade_rule', status: 'official', warnDays: 60, source: SRC.gspReg },
    { id: 'cepa_target', start: '2027-01-01', end: '2027-01-01', country: 'EU', kind: 'trade_rule', status: 'expected', warnDays: 60, source: SRC.ecCepa },

    /* ——— Germany 2026 (still ahead from Dec 2026) ——— */
    { id: 'christmas_de_26', start: '2026-12-25', end: '2026-12-26', country: 'DE', kind: 'holiday', status: 'official', warnDays: 21, source: SRC.deHolidays },

    /* ——— Germany 2027 — nationwide in all 16 states ——— */
    { id: 'new_year_de', start: '2027-01-01', end: '2027-01-01', country: 'DE', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.deHolidays },
    { id: 'easter_de', start: '2027-03-26', end: '2027-03-29', country: 'DE', kind: 'holiday', status: 'official', warnDays: 21, source: SRC.deHolidays },
    { id: 'labour_de', start: '2027-05-01', end: '2027-05-01', country: 'DE', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.deHolidays },
    { id: 'ascension_de', start: '2027-05-06', end: '2027-05-06', country: 'DE', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.deHolidays },
    { id: 'whit_monday_de', start: '2027-05-17', end: '2027-05-17', country: 'DE', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.deHolidays },
    { id: 'unity_day', start: '2027-10-03', end: '2027-10-03', country: 'DE', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.deHolidays },
    { id: 'christmas_de', start: '2027-12-25', end: '2027-12-26', country: 'DE', kind: 'holiday', status: 'official', warnDays: 21, source: SRC.deHolidays },

    /* ——— Indonesia 2027 — SKB 3 Menteri (libur nasional + cuti bersama) ——— */
    { id: 'new_year_id', start: '2027-01-01', end: '2027-01-01', country: 'ID', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.skb2027 },
    { id: 'isra_mikraj_jan', start: '2027-01-05', end: '2027-01-05', country: 'ID', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.skb2027 },
    { id: 'imlek', start: '2027-02-05', end: '2027-02-06', country: 'ID', kind: 'holiday', status: 'official', warnDays: 21, source: SRC.skb2027 },
    { id: 'ramadan', start: '2027-02-08', end: '2027-03-09', country: 'ID', kind: 'religious', status: 'estimated', warnDays: 42, source: SRC.kemenag },
    { id: 'nyepi', start: '2027-03-08', end: '2027-03-08', country: 'ID', kind: 'holiday', status: 'official', warnDays: 21, source: SRC.skb2027 },
    { id: 'idul_fitri', start: '2027-03-09', end: '2027-03-15', country: 'ID', kind: 'holiday', status: 'official', warnDays: 42, source: SRC.skb2027 },
    { id: 'good_friday_id', start: '2027-03-25', end: '2027-03-26', country: 'ID', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.skb2027 },
    { id: 'easter_id', start: '2027-03-28', end: '2027-03-28', country: 'ID', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.skb2027 },
    { id: 'labour_id', start: '2027-05-01', end: '2027-05-01', country: 'ID', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.skb2027 },
    { id: 'ascension_id', start: '2027-05-06', end: '2027-05-06', country: 'ID', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.skb2027 },
    { id: 'iduladha', start: '2027-05-17', end: '2027-05-18', country: 'ID', kind: 'holiday', status: 'official', warnDays: 21, source: SRC.skb2027 },
    { id: 'waisak', start: '2027-05-19', end: '2027-05-20', country: 'ID', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.skb2027 },
    { id: 'pancasila', start: '2027-06-01', end: '2027-06-01', country: 'ID', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.skb2027 },
    { id: 'islamic_new_year', start: '2027-06-06', end: '2027-06-06', country: 'ID', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.skb2027 },
    { id: 'maulid', start: '2027-08-15', end: '2027-08-15', country: 'ID', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.skb2027 },
    { id: 'independence_id', start: '2027-08-17', end: '2027-08-17', country: 'ID', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.skb2027 },
    { id: 'christmas_id', start: '2027-12-24', end: '2027-12-25', country: 'ID', kind: 'holiday', status: 'official', warnDays: 21, source: SRC.skb2027 },
    { id: 'isra_mikraj_dec', start: '2027-12-26', end: '2027-12-26', country: 'ID', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.skb2027 },

    /* ——— Trade fairs ——— */
    { id: 'inapa', start: '2027-05-26', end: '2027-05-28', country: 'ID', kind: 'fair', status: 'to_confirm', warnDays: 90, source: SRC.inapa },
    { id: 'automechanika', start: '2028-09-05', end: '2028-09-09', country: 'DE', kind: 'fair', status: 'official', warnDays: 120, source: SRC.automechanika }
  ];

  global.TBCalendarData = { EVENTS, lastChecked: '2026-12-15' };
})(typeof window !== 'undefined' ? window : globalThis);
