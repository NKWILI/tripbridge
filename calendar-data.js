/* TripBridge — calendar for the Germany ↔ Indonesia partnership (Run the partnership, step 9).
 * Every date carries a status and a source. Status values:
 *   official   — published by the responsible authority or organiser
 *   expected   — announced as planned, not final
 *   estimated  — calculated; the official date is set later
 *   to_confirm — from trade-fair listings; confirm with the organiser
 * warnDays: how many days before the start the date appears in the alerts.
 * kind 'trade_rule' entries are rule changes (Trade Intelligence demo banner).
 * Last checked: 2026-12-11.
 */
(function (global) {
  const SRC = {
    ecCepa: { name: 'European Commission — EU–Indonesia trade relations', url: 'https://policy.trade.ec.europa.eu/eu-trade-relationships-country-and-region/countries-and-regions/indonesia_en' },
    gspReg: { name: 'Commission Delegated Regulation (EU) 2025/1951', url: 'https://eur-lex.europa.eu/eli/reg_del/2025/1951/oj/eng' },
    skb2027: { name: 'SKB 3 Menteri — libur nasional dan cuti bersama 2027 (Setneg)', url: 'https://setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2027' },
    kemenag: { name: 'Kementerian Agama — start of Ramadan set by sidang isbat', url: 'https://kemenag.go.id' },
    deHolidays: { name: 'Public holiday laws of the German states (holiday in all 16 states)', url: '' },
    inapa: { name: 'INAPA Jakarta — trade-fair listing', url: 'https://www.tradefairdates.com/INAPA-amp-M11391/Jakarta.html' },
    automechanika: { name: 'Messe Frankfurt — Automechanika save the date', url: 'https://automechanika.messefrankfurt.com/frankfurt/en/planning-preparation/landing/save-the-date.html' }
  };

  const EVENTS = [
    { id: 'cepa_ep_vote', start: '2026-12-17', end: '2026-12-17', country: 'EU', kind: 'trade_rule', status: 'expected', warnDays: 30, source: SRC.ecCepa },
    { id: 'gsp_end', start: '2027-01-01', end: '2027-01-01', country: 'EU', kind: 'trade_rule', status: 'official', warnDays: 60, source: SRC.gspReg },
    { id: 'cepa_target', start: '2027-01-01', end: '2027-01-01', country: 'EU', kind: 'trade_rule', status: 'expected', warnDays: 60, source: SRC.ecCepa },
    { id: 'ramadan', start: '2027-02-08', end: '2027-03-09', country: 'ID', kind: 'religious', status: 'estimated', warnDays: 42, source: SRC.kemenag },
    { id: 'idul_fitri', start: '2027-03-09', end: '2027-03-15', country: 'ID', kind: 'holiday', status: 'official', warnDays: 42, source: SRC.skb2027 },
    { id: 'easter_de', start: '2027-03-26', end: '2027-03-29', country: 'DE', kind: 'holiday', status: 'official', warnDays: 21, source: SRC.deHolidays },
    { id: 'inapa', start: '2027-05-26', end: '2027-05-28', country: 'ID', kind: 'fair', status: 'to_confirm', warnDays: 90, source: SRC.inapa },
    { id: 'unity_day', start: '2027-10-03', end: '2027-10-03', country: 'DE', kind: 'holiday', status: 'official', warnDays: 14, source: SRC.deHolidays },
    { id: 'christmas_id', start: '2027-12-25', end: '2027-12-25', country: 'ID', kind: 'holiday', status: 'official', warnDays: 21, source: SRC.skb2027 },
    { id: 'christmas_de', start: '2027-12-25', end: '2027-12-26', country: 'DE', kind: 'holiday', status: 'official', warnDays: 21, source: SRC.deHolidays },
    { id: 'automechanika', start: '2028-09-05', end: '2028-09-09', country: 'DE', kind: 'fair', status: 'official', warnDays: 120, source: SRC.automechanika }
  ];

  global.TBCalendarData = { EVENTS, lastChecked: '2026-12-11' };
})(typeof window !== 'undefined' ? window : globalThis);
