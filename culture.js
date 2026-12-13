/* PartPakt — Cultural Intelligence.
 * Country Insights (national DE↔ID hypotheses) plus personal profiles, compatibility,
 * collaboration guide, simulated conflict help and intercultural expert booking.
 */
(function () {
  const TB = () => window.TBCase;
  const SCORES = {
    pdi: [35, 78],
    idv: [67, 14],
    uai: [65, 48],
    lto: [83, 62]
  };

  const COPY = {
    en: {
      kicker: 'Germany ↔ Indonesia',
      lead: 'Differences that change how a first partnership meeting goes — and what PartPakt does about each one.',
      model: 'Model: four of Hofstede\'s six dimensions (national averages, 0–100), chosen because Germany and Indonesia differ most on them, plus one dimension from Trompenaars & Hampden-Turner. Indulgence is left out because the two countries are nearly equal on that dimension (Hofstede Insights). Use these as hypotheses for preparation, not as rules about the person you meet.',
      levels: 'These are national averages. Company culture, professional background and the individual person can outweigh them in any single meeting.',
      de: 'Germany', id: 'Indonesia', so: 'What PartPakt does', score: 'Score',
      practice: 'Negotiation practice (no Hofstede score)',
      comm: 'Communication practice (no Hofstede score)',
      ctx: 'Context-specific culture (sector practice, no score)',
      tromp: 'Trompenaars: universalism vs particularism (no score)',
      dims: { pdi: 'Power distance', idv: 'Individualism', uai: 'Uncertainty avoidance', lto: 'Long-term orientation' },
      rows: [
        { dim: 'pdi', title: 'Hierarchy and who decides',
          de: 'Decisions are delegated to the responsible manager. Expertise counts more than title; first names come quickly in many firms.',
          id: 'Decisions sit with the director or owner. Seniors are addressed formally (Bapak / Ibu); junior staff rarely commit on their own.',
          so: 'Indonesian view: company profiles open with “Who to approach first” — role and seniority level, not a guessed name.' },
        { dim: null, noteKey: 'comm', title: 'Directness and criticism',
          de: 'Low-context: say it explicitly. A clear “no” or a critical remark about the product is not meant personally.',
          id: 'High-context: harmony and face (malu) matter. “Yes” can mean “I heard you”; open disagreement in a group is avoided.',
          so: 'Readiness gaps become polite questions in document requests, and meeting packs end with a written summary to confirm understanding.' },
        { dim: 'idv', title: 'Decision making',
          de: 'Sequential and documented: specification, offer, contract. One accountable person signs.',
          id: 'Consensus (musyawarah untuk mufakat) after relationship building; expect several meetings before a commitment.',
          so: 'Follow-up tracks outcomes across several meetings instead of assuming one meeting decides.' },
        { dim: 'uai', title: 'Rules, evidence and risk',
          de: 'High need for written evidence: certificates, legal basis, sources. Missing proof stops the process.',
          id: 'More comfort with open questions; trust in the relationship can stand in for paperwork early on.',
          so: 'German view: profiles open with sources and legal basis, and every figure carries its source and verification status.' },
        { dim: 'lto', title: 'Time and planning',
          de: 'Agenda sent ahead, punctual start, plans fixed weeks in advance.',
          id: 'Flexible time (jam karet) and plans that adapt; confirm again close to the date.',
          so: 'Meeting proposals show Berlin and Jakarta time side by side (incl. German summer time); trip agendas keep buffers.' },
        { dim: null, noteKey: 'ctx', title: 'Bargaining',
          de: 'First offer is close to final; long haggling reads as unprofessional.',
          id: 'Bargaining is expected and part of the relationship; the first price leaves room.',
          so: 'Negotiation terms are tracked one by one in Follow-up, so concessions stay visible on both sides.' },
        { dim: null, noteKey: 'tromp', title: 'Rules or relationship',
          de: 'Universalist: the same rules apply to everyone. A specification, a contract or a certificate holds regardless of who is on the other side.',
          id: 'More particularist: what applies can depend on the relationship. An exception made for a trusted partner is not read as breaking the rule.',
          so: 'Readiness separates what a document proves from what a relationship suggests: every item records the evidence and who confirmed it, and "Confirmed — self-reported" is a different answer from "Needs verification".' }
      ],
      adaptTitle: 'Culturalization: how the design changes per country',
      adaptLead: 'Same facts and features in both views. What changes is order, density and guidance. The view follows the home country chosen in Company Setup and can be switched here.',
      adapt: [
        ['Journey', 'Steps with icons and a short explanation of the current step', 'Numbered steps, one line each'],
        ['Company profile', 'Opens with who to approach: role and seniority', 'Opens with sources, verification status and legal basis'],
        ['Market, trade, readiness', 'Short interpretation and next step before the data', 'Data, tables and sources first; explanations collapsed']
      ],
      colArea: 'Area', colId: 'Indonesian view', colDe: 'German view',
      switchTo: 'Show this app in the {view}', current: 'Current view: {view}'
    },
    de: {
      kicker: 'Deutschland ↔ Indonesien',
      lead: 'Unterschiede, die ein erstes Partnerschaftsgespräch verändern — und was PartPakt jeweils daraus macht.',
      model: 'Modell: vier der sechs Hofstede-Dimensionen (Landesdurchschnitte, 0–100), ausgewählt nach dem größten Unterschied zwischen Deutschland und Indonesien, dazu eine Dimension von Trompenaars & Hampden-Turner. Indulgence bleibt weg, weil beide Länder auf dieser Dimension nahezu gleich liegen (Hofstede Insights). Als Hypothesen zur Vorbereitung nutzen, nicht als Regeln über die Person, die Sie treffen.',
      levels: 'Dies sind Landesdurchschnitte. Unternehmenskultur, beruflicher Hintergrund und die einzelne Person können im konkreten Gespräch stärker wirken.',
      de: 'Deutschland', id: 'Indonesien', so: 'Was PartPakt daraus macht', score: 'Wert',
      practice: 'Verhandlungspraxis (kein Hofstede-Wert)',
      comm: 'Kommunikationspraxis (kein Hofstede-Wert)',
      ctx: 'Kontextspezifische Kultur (Branchenpraxis, kein Wert)',
      tromp: 'Trompenaars: Universalismus vs. Partikularismus (kein Wert)',
      dims: { pdi: 'Machtdistanz', idv: 'Individualismus', uai: 'Unsicherheitsvermeidung', lto: 'Langzeitorientierung' },
      rows: [
        { dim: 'pdi', title: 'Hierarchie und wer entscheidet',
          de: 'Entscheidungen liegen bei der zuständigen Fachverantwortung. Expertise zählt mehr als der Titel.',
          id: 'Entscheidungen liegen bei Direktor oder Inhaber. Ältere werden förmlich angesprochen (Bapak / Ibu); Mitarbeitende sagen selten allein zu.',
          so: 'Indonesische Ansicht: Unternehmensprofile beginnen mit „Wen zuerst ansprechen“ — Rolle und Hierarchieebene, kein geratener Name.' },
        { dim: null, noteKey: 'comm', title: 'Direktheit und Kritik',
          de: 'Low-Context: Dinge werden ausgesprochen. Ein klares „Nein“ oder Kritik am Produkt ist nicht persönlich gemeint.',
          id: 'High-Context: Harmonie und Gesichtswahrung (malu) zählen. „Ja“ kann „Ich habe Sie gehört“ bedeuten; offener Widerspruch in der Gruppe wird vermieden.',
          so: 'Readiness-Lücken werden in Dokumentanfragen zu höflichen Fragen; Meeting-Packs enden mit einer schriftlichen Zusammenfassung.' },
        { dim: 'idv', title: 'Entscheidungsfindung',
          de: 'Sequenziell und dokumentiert: Spezifikation, Angebot, Vertrag. Eine verantwortliche Person unterschreibt.',
          id: 'Konsens (musyawarah untuk mufakat) nach Beziehungsaufbau; mehrere Treffen vor einer Zusage sind normal.',
          so: 'Das Follow-up erfasst Ergebnisse über mehrere Treffen, statt anzunehmen, dass ein Treffen entscheidet.' },
        { dim: 'uai', title: 'Regeln, Nachweise und Risiko',
          de: 'Hoher Bedarf an schriftlichen Nachweisen: Zertifikate, Rechtsgrundlage, Quellen. Fehlende Belege stoppen den Prozess.',
          id: 'Mehr Toleranz für offene Fragen; Vertrauen in die Beziehung ersetzt anfangs oft Papiere.',
          so: 'Deutsche Ansicht: Profile beginnen mit Quellen und Rechtsgrundlage; jede Zahl trägt Quelle und Prüfstatus.' },
        { dim: 'lto', title: 'Zeit und Planung',
          de: 'Agenda vorab, pünktlicher Beginn, Pläne Wochen im Voraus fix.',
          id: 'Flexible Zeit (jam karet), Pläne passen sich an; kurz vor dem Termin erneut bestätigen.',
          so: 'Terminvorschläge zeigen Berliner und Jakarta-Zeit nebeneinander (inkl. Sommerzeit); Reiseagenden behalten Puffer.' },
        { dim: null, noteKey: 'ctx', title: 'Verhandeln',
          de: 'Erstangebot nahe am Endpreis; langes Feilschen wirkt unprofessionell.',
          id: 'Feilschen gehört zur Beziehung; der Erstpreis lässt Spielraum.',
          so: 'Verhandlungsbedingungen werden einzeln im Follow-up geführt, damit Zugeständnisse auf beiden Seiten sichtbar bleiben.' },
        { dim: null, noteKey: 'tromp', title: 'Regel oder Beziehung',
          de: 'Universalistisch: dieselben Regeln für alle. Spezifikation, Vertrag oder Zertifikat gelten unabhängig vom Gegenüber.',
          id: 'Eher partikularistisch: was gilt, kann von der Beziehung abhängen. Eine Ausnahme für einen vertrauten Partner gilt nicht als Regelbruch.',
          so: 'Readiness trennt Beleg von Beziehung: jeder Punkt speichert den Nachweis und wer bestätigt hat; „Bestätigt — selbst angegeben“ ist nicht „Noch prüfen“.' }
      ],
      adaptTitle: 'Kulturalisierung: wie sich das Design je Land ändert',
      adaptLead: 'Dieselben Fakten und Funktionen in beiden Ansichten. Was sich ändert, sind Reihenfolge, Dichte und Führung. Die Ansicht folgt dem Heimatland im Unternehmens-Setup und lässt sich hier umschalten.',
      adapt: [
        ['Reise', 'Schritte mit Symbolen und kurzer Erklärung des aktuellen Schritts', 'Nummerierte Schritte, je eine Zeile'],
        ['Unternehmensprofil', 'Beginnt mit Wen ansprechen: Rolle und Hierarchie', 'Beginnt mit Quellen, Prüfstatus und Rechtsgrundlage'],
        ['Markt, Handel, Bereitschaft', 'Kurze Deutung und nächster Schritt vor den Daten', 'Daten, Tabellen und Quellen zuerst; Erklärungen eingeklappt']
      ],
      colArea: 'Bereich', colId: 'Indonesische Ansicht', colDe: 'Deutsche Ansicht',
      switchTo: 'App in der {view} zeigen', current: 'Aktuelle Ansicht: {view}'
    },
    id: {
      kicker: 'Jerman ↔ Indonesia',
      lead: 'Perbedaan yang mengubah pertemuan kemitraan pertama — dan apa yang PartPakt lakukan untuk masing-masing.',
      model: 'Model: empat dari enam dimensi Hofstede (rata-rata nasional, 0–100), dipilih karena Jerman dan Indonesia paling berbeda di sini, plus satu dimensi Trompenaars & Hampden-Turner. Indulgence tidak dipakai karena kedua negara hampir sama (Hofstede Insights). Pakai sebagai hipotesis persiapan, bukan aturan tentang individu yang Anda temui.',
      levels: 'Ini rata-rata nasional. Budaya perusahaan, latar belakang profesional, dan individu dapat lebih menentukan dalam satu pertemuan.',
      de: 'Jerman', id: 'Indonesia', so: 'Yang dilakukan PartPakt', score: 'Skor',
      practice: 'Praktik negosiasi (tanpa skor Hofstede)',
      comm: 'Praktik komunikasi (tanpa skor Hofstede)',
      ctx: 'Budaya spesifik konteks (praktik sektor, tanpa skor)',
      tromp: 'Trompenaars: universalisme vs particularisme (tanpa skor)',
      dims: { pdi: 'Jarak kekuasaan', idv: 'Individualisme', uai: 'Penghindaran ketidakpastian', lto: 'Orientasi jangka panjang' },
      rows: [
        { dim: 'pdi', title: 'Hierarki dan siapa yang memutuskan',
          de: 'Keputusan dilimpahkan ke manajer yang bertanggung jawab. Keahlian lebih dihitung daripada gelar.',
          id: 'Keputusan ada pada direktur atau pemilik. Senior disapa formal (Bapak / Ibu); staf junior jarang berkomitmen sendiri.',
          so: 'Tampilan Indonesia: profil perusahaan dibuka dengan “Siapa yang didekati dulu” — peran dan tingkat senioritas, bukan nama tebakan.' },
        { dim: null, noteKey: 'comm', title: 'Kelugasan dan kritik',
          de: 'Konteks rendah: katakan secara eksplisit. “Tidak” atau kritik produk tidak dimaksudkan pribadi.',
          id: 'Konteks tinggi: harmoni dan malu penting. “Ya” bisa berarti “Saya mendengar”; ketidaksetujuan terbuka di grup dihindari.',
          so: 'Celan kesiapan menjadi pertanyaan sopan dalam permintaan dokumen; paket rapat diakhiri ringkasan tertulis.' },
        { dim: 'idv', title: 'Pengambilan keputusan',
          de: 'Berurutan dan terdokumentasi: spesifikasi, penawaran, kontrak. Satu orang menandatangani.',
          id: 'Konsensus (musyawarah untuk mufakat) setelah membangun hubungan; beberapa pertemuan sebelum komitmen.',
          so: 'Tindak lanjut mencatat hasil lintas beberapa pertemuan, bukan mengasumsikan satu pertemuan memutuskan.' },
        { dim: 'uai', title: 'Aturan, bukti, dan risiko',
          de: 'Kebutuhan tinggi akan bukti tertulis: sertifikat, dasar hukum, sumber. Bukti hilang menghentikan proses.',
          id: 'Lebih nyaman dengan pertanyaan terbuka; kepercayaan hubungan dapat mengganti dokumen di awal.',
          so: 'Tampilan Jerman: profil dibuka dengan sumber dan dasar hukum; setiap angka membawa sumber dan status verifikasi.' },
        { dim: 'lto', title: 'Waktu dan perencanaan',
          de: 'Agenda dikirim lebih dulu, mulai tepat waktu, rencana tetap berminggu-minggu sebelumnya.',
          id: 'Waktu fleksibel (jam karet) dan rencana yang menyesuaikan; konfirmasi lagi mendekati tanggal.',
          so: 'Usulan pertemuan menampilkan waktu Berlin dan Jakarta berdampingan; agenda perjalanan menyisakan buffer.' },
        { dim: null, noteKey: 'ctx', title: 'Tawar-menawar',
          de: 'Penawaran pertama mendekati final; tawar lama terasa tidak profesional.',
          id: 'Tawar-menawar diharapkan dan bagian dari hubungan; harga pertama menyisakan ruang.',
          so: 'Syarat negosiasi dilacak satu per satu di Tindak lanjut agar konsesi terlihat di kedua sisi.' },
        { dim: null, noteKey: 'tromp', title: 'Aturan atau hubungan',
          de: 'Universalis: aturan yang sama untuk semua. Spesifikasi, kontrak, atau sertifikat berlaku terlepas dari lawan bicara.',
          id: 'Lebih particularis: yang berlaku dapat bergantung pada hubungan. Pengecualian untuk mitra terpercaya tidak dibaca sebagai melanggar aturan.',
          so: 'Kesiapan memisahkan bukti dokumen dari saran hubungan: setiap butir mencatat bukti dan siapa yang mengonfirmasi.' }
      ],
      adaptTitle: 'Kulturalisasi: bagaimana desain berubah per negara',
      adaptLead: 'Fakta dan fitur yang sama di kedua tampilan. Yang berubah adalah urutan, kepadatan, dan panduan. Tampilan mengikuti negara asal di Pengaturan Perusahaan dan dapat diganti di sini.',
      adapt: [
        ['Perjalanan', 'Langkah dengan ikon dan penjelasan singkat untuk langkah saat ini', 'Langkah bernomor, masing-masing satu baris'],
        ['Profil perusahaan', 'Dibuka dengan siapa didekati: peran dan senioritas', 'Dibuka dengan sumber, status verifikasi, dan dasar hukum'],
        ['Pasar, perdagangan, kesiapan', 'Interpretasi singkat dan langkah berikutnya sebelum data', 'Data, tabel, dan sumber dulu; penjelasan dilipat']
      ],
      colArea: 'Area', colId: 'Tampilan Indonesia', colDe: 'Tampilan Jerman',
      switchTo: 'Tampilkan aplikasi dalam {view}', current: 'Tampilan saat ini: {view}'
    }
  };

  const TABS = ['country', 'profile', 'compat', 'guide', 'conflict', 'expert'];
  let cultureTab = 'country';
  let compatOtherId = '';
  let conflictTemplate = 'deadline';
  let lastGuidance = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fill(str, vars) {
    return String(str).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
  }

  function bar(value, cls) {
    return `<span class="cx-bar ${cls}" style="--v:${value}%"><i></i></span><b>${value}</b>`;
  }

  function guided() {
    return !!(window.TBPresentation && window.TBPresentation.isGuided && window.TBPresentation.isGuided());
  }

  function activeCase() {
    return typeof ensureCase === 'function' ? ensureCase() : null;
  }

  function runContext() {
    const engine = TB();
    const c = activeCase();
    if (!engine || !c) return null;
    const ids = engine.runPartnerIds(c);
    if (!ids.length) return null;
    const partnerId = typeof window.getRunPartnerId === 'function' && window.getRunPartnerId() != null
      ? window.getRunPartnerId()
      : ids[0];
    if (!ids.includes(Number(partnerId))) return null;
    engine.ensureDemoCulturalProfiles(c, partnerId);
    const actor = engine.actingMember(c, partnerId);
    const partner = (window.companies || []).find(x => Number(x.id) === Number(partnerId)) || null;
    return { c, partnerId, actor, partner, run: engine.partnerRunFor(c, partnerId) };
  }

  function saveCase(c) {
    if (c && typeof touchCase === 'function') touchCase(c);
    if (typeof persist === 'function') persist();
  }

  function tabNavHtml() {
    return `<nav class="cx-tabs" role="tablist" aria-label="${esc(t('ci_tabs_label'))}">${TABS.map(id =>
      `<button type="button" role="tab" class="cx-tab${cultureTab === id ? ' is-on' : ''}" aria-selected="${cultureTab === id}" onclick="setCultureTab('${id}')">${esc(t('ci_tab_' + id))}</button>`
    ).join('')}</nav>`;
  }

  function countryHtml(L) {
    const P = window.TBPresentation;
    const isGuided = !!(P && P.isGuided && P.isGuided());
    const currentView = isGuided ? L.colId : L.colDe;
    const otherView = isGuided ? L.colDe : L.colId;
    const otherId = isGuided ? 'de_compact' : 'id_guided';
    return `
      <p class="cx-model">${esc(L.model)}</p>
      <p class="cx-model">${esc(L.levels)}</p>
      <div class="cx-table" role="table" aria-label="${esc(L.kicker)}">
        <div class="cx-row cx-headrow" role="row">
          <span role="columnheader"></span>
          <span role="columnheader"><em class="cx-code">DE</em>${esc(L.de)}</span>
          <span role="columnheader"><em class="cx-code">ID</em>${esc(L.id)}</span>
        </div>
        ${L.rows.map((r, i) => {
          const [sde, sid] = r.dim ? SCORES[r.dim] : [null, null];
          const note = r.dim ? L.dims[r.dim] : (L[r.noteKey] || L.practice);
          return `<div class="cx-row" role="row" style="--i:${i}">
            <div class="cx-topic" role="rowheader">
              <span class="cx-num">${String(i + 1).padStart(2, '0')}</span>
              <strong>${esc(r.title)}</strong>
              <small>${esc(note)}</small>
            </div>
            <div class="cx-cell" role="cell">${r.dim ? `<div class="cx-score">${bar(sde, 'de')}</div>` : ''}<p>${esc(r.de)}</p></div>
            <div class="cx-cell" role="cell">${r.dim ? `<div class="cx-score">${bar(sid, 'id')}</div>` : ''}<p>${esc(r.id)}</p></div>
            <p class="cx-so" role="cell"><span>${esc(L.so)}</span>${esc(r.so)}</p>
          </div>`;
        }).join('')}
      </div>
      <section class="cx-adapt" aria-labelledby="cxAdaptTitle">
        <h2 id="cxAdaptTitle">${esc(L.adaptTitle)}</h2>
        <p class="mi-meta">${esc(L.adaptLead)}</p>
        <div class="table-scroll"><table class="cx-adapt-table">
          <thead><tr><th scope="col">${esc(L.colArea)}</th><th scope="col">${esc(L.colId)}</th><th scope="col">${esc(L.colDe)}</th></tr></thead>
          <tbody>${L.adapt.map(([a, idv, dev]) => `<tr><th scope="row">${esc(a)}</th><td class="${isGuided ? 'on' : ''}">${esc(idv)}</td><td class="${isGuided ? '' : 'on'}">${esc(dev)}</td></tr>`).join('')}</tbody>
        </table></div>
        <div class="cx-switch">
          <span class="mi-meta">${esc(fill(L.current, { view: currentView }))}</span>
          <button type="button" class="btn small outline" onclick="setViewOverride('${otherId}')">${esc(fill(L.switchTo, { view: otherView }))}</button>
        </div>
      </section>`;
  }

  function profileBars(profile) {
    const engine = TB();
    return `<ul class="ci-bars">${engine.CULTURE_DIMS.map(dim => {
      const val = profile[dim];
      const opts = engine.CULTURE_OPTIONS[dim] || [];
      const idx = Math.max(0, opts.indexOf(val));
      const pct = opts.length > 1 ? Math.round((idx / (opts.length - 1)) * 100) : 50;
      return `<li>
        <div class="ci-bar-label"><strong>${esc(t('ci_dim_' + dim))}</strong>
          <span>${val ? esc(t('ci_opt_' + dim + '_' + val)) : esc(t('ci_opt_unset'))}</span></div>
        <span class="cx-bar" style="--v:${val ? pct : 0}%"><i></i></span>
        ${guided() && val ? `<p class="ci-hint">${esc(t('ci_imp_' + dim + '_' + val))}</p>` : ''}
      </li>`;
    }).join('')}</ul>`;
  }

  function profileHtml(ctx) {
    const engine = TB();
    if (!ctx || !ctx.actor) {
      return `<section class="card ci-panel"><h2>${esc(t('ci_tab_profile'))}</h2>
        <p class="muted">${esc(t('ci_profile_need_run'))}</p>
        <button type="button" class="btn outline" onclick="go('partnership')">${esc(t('ci_open_workspace'))}</button></section>`;
    }
    const profile = engine.getMemberCulturalProfile(ctx.c, ctx.partnerId, ctx.actor.id);
    return `<section class="card ci-panel" aria-labelledby="ciProfileTitle">
      <h2 id="ciProfileTitle">${esc(t('ci_tab_profile'))}</h2>
      <p class="muted">${esc(t(guided() ? 'ci_profile_lead_guided' : 'ci_profile_lead'))}</p>
      <p class="ci-actor"><strong>${esc(ctx.actor.name)}</strong> · ${esc(t('sw_role_' + ctx.actor.role))}</p>
      <p class="sw-demo-note">${esc(t('ci_profile_demo'))}</p>
      <div class="ci-profile-grid">
        <div class="ci-questionnaire">${engine.CULTURE_DIMS.map(dim => {
          const opts = engine.CULTURE_OPTIONS[dim] || [];
          return `<fieldset class="ci-dim">
            <legend>${esc(t('ci_dim_' + dim))}</legend>
            ${guided() ? `<p class="ci-hint">${esc(t('ci_dim_help_' + dim))}</p>` : ''}
            <div class="ci-opts">${opts.map(opt =>
              `<label class="ci-opt${profile[dim] === opt ? ' is-on' : ''}">
                <input type="radio" name="ci-${dim}" value="${opt}" ${profile[dim] === opt ? 'checked' : ''}
                  onchange="setCultureDim('${esc(ctx.actor.id)}','${dim}','${opt}')">
                ${esc(t('ci_opt_' + dim + '_' + opt))}
              </label>`
            ).join('')}</div>
          </fieldset>`;
        }).join('')}</div>
        <div class="ci-viz">
          <h3>${esc(t('ci_profile_viz'))}</h3>
          ${profileBars(profile)}
        </div>
      </div>
    </section>`;
  }

  function comparisonRows(ctx, other) {
    const engine = TB();
    const left = engine.getMemberCulturalProfile(ctx.c, ctx.partnerId, ctx.actor.id);
    const right = engine.getMemberCulturalProfile(ctx.c, ctx.partnerId, other.id);
    return engine.compareCulturalProfiles(left, right);
  }

  function compatHtml(ctx) {
    const engine = TB();
    if (!ctx || !ctx.actor) {
      return `<section class="card ci-panel"><h2>${esc(t('ci_tab_compat'))}</h2>
        <p class="muted">${esc(t('ci_profile_need_run'))}</p></section>`;
    }
    const others = ctx.run.members.filter(m => m.companySide !== ctx.actor.companySide);
    if (!others.length) {
      return `<section class="card ci-panel"><h2>${esc(t('ci_tab_compat'))}</h2>
        <p class="muted">${esc(t('ci_compat_empty'))}</p></section>`;
    }
    const preferred = engine.cultureComparePartner(ctx.c, ctx.partnerId, ctx.actor);
    if (!compatOtherId || !others.some(m => m.id === compatOtherId)) {
      compatOtherId = preferred ? preferred.id : others[0].id;
    }
    const other = others.find(m => m.id === compatOtherId) || others[0];
    const rows = comparisonRows(ctx, other);
    const diffs = rows.filter(r => r.same === false).length;
    return `<section class="card ci-panel" aria-labelledby="ciCompatTitle">
      <h2 id="ciCompatTitle">${esc(t('ci_tab_compat'))}</h2>
      <p class="muted">${esc(t(guided() ? 'ci_compat_lead_guided' : 'ci_compat_lead'))}</p>
      <label class="ci-select"><span>${esc(t('ci_compat_compare_with'))}</span>
        <select class="field" onchange="setCultureCompatOther(this.value)">
          ${others.map(m => `<option value="${esc(m.id)}"${m.id === other.id ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}
        </select></label>
      <p class="ci-compat-sum">${esc(t('ci_compat_summary', { diffs, total: rows.length }))}</p>
      <div class="table-scroll"><table class="ci-compare-table">
        <thead><tr>
          <th>${esc(t('ci_compat_dim'))}</th>
          <th>${esc(ctx.actor.name)}</th>
          <th>${esc(other.name)}</th>
          <th>${esc(t('ci_compat_result'))}</th>
        </tr></thead>
        <tbody>${rows.map(r => {
          const left = r.left ? t('ci_opt_' + r.dim + '_' + r.left) : t('ci_opt_unset');
          const right = r.right ? t('ci_opt_' + r.dim + '_' + r.right) : t('ci_opt_unset');
          const result = r.same === null ? t('ci_compat_incomplete') : (r.same ? t('ci_compat_same') : t('ci_compat_differ'));
          return `<tr class="${r.same === false ? 'is-diff' : ''}">
            <th scope="row">${esc(t('ci_dim_' + r.dim))}</th>
            <td>${esc(left)}</td><td>${esc(right)}</td>
            <td>${esc(result)}</td></tr>`;
        }).join('')}</tbody>
      </table></div>
      <button type="button" class="btn small outline" onclick="setCultureTab('guide')">${esc(t('ci_open_guide'))}</button>
    </section>`;
  }

  function guideHtml(ctx) {
    const engine = TB();
    if (!ctx || !ctx.actor) {
      return `<section class="card ci-panel"><h2>${esc(t('ci_tab_guide'))}</h2>
        <p class="muted">${esc(t('ci_profile_need_run'))}</p></section>`;
    }
    const other = engine.cultureComparePartner(ctx.c, ctx.partnerId, ctx.actor)
      || ctx.run.members.find(m => m.companySide !== ctx.actor.companySide);
    if (!other) {
      return `<section class="card ci-panel"><h2>${esc(t('ci_tab_guide'))}</h2>
        <p class="muted">${esc(t('ci_compat_empty'))}</p></section>`;
    }
    const rows = comparisonRows(ctx, other);
    const diffs = rows.filter(r => r.same === false);
    const sames = rows.filter(r => r.same === true);
    return `<section class="card ci-panel" aria-labelledby="ciGuideTitle">
      <h2 id="ciGuideTitle">${esc(t('ci_tab_guide'))}</h2>
      <p class="muted">${esc(t('ci_guide_lead', { a: ctx.actor.name, b: other.name }))}</p>
      <h3>${esc(t('ci_guide_diffs'))}</h3>
      ${diffs.length
        ? `<ul class="ci-rec-list">${diffs.map(r =>
          `<li><strong>${esc(t('ci_dim_' + r.dim))}</strong><p>${esc(t(r.recKey))}</p></li>`
        ).join('')}</ul>`
        : `<p class="muted">${esc(t('ci_guide_no_diff'))}</p>`}
      ${sames.length ? `<h3>${esc(t('ci_guide_sames'))}</h3>
        <ul class="ci-rec-list is-same">${sames.map(r =>
          `<li><strong>${esc(t('ci_dim_' + r.dim))}</strong><p>${esc(t('ci_rec_same_' + r.dim))}</p></li>`
        ).join('')}</ul>` : ''}
    </section>`;
  }

  function conflictHtml(ctx) {
    const engine = TB();
    const guidance = lastGuidance;
    const history = ctx ? engine.cultureConflictsFor(ctx.c, ctx.partnerId).slice().reverse().slice(0, 5) : [];
    return `<section class="card ci-panel" aria-labelledby="ciConflictTitle">
      <h2 id="ciConflictTitle">${esc(t('ci_tab_conflict'))}</h2>
      <p class="muted">${esc(t(guided() ? 'ci_conflict_lead_guided' : 'ci_conflict_lead'))}</p>
      <p class="sw-demo-note">${esc(t('ci_conflict_demo'))}</p>
      <label class="ci-select"><span>${esc(t('ci_conflict_template'))}</span>
        <select id="ciConflictTemplate" class="field" onchange="setCultureConflictTemplate(this.value)">
          ${engine.CULTURE_CONFLICT_TEMPLATES.map(tpl =>
            `<option value="${tpl}"${tpl === conflictTemplate ? ' selected' : ''}>${esc(t('ci_conflict_tpl_' + tpl))}</option>`
          ).join('')}
        </select></label>
      <label class="prun-q-field"><span>${esc(t('ci_conflict_note'))}</span>
        <textarea id="ciConflictNote" class="field" rows="3" maxlength="800" placeholder="${esc(t('ci_conflict_note_ph'))}"></textarea></label>
      <div class="ci-actions">
        <button type="button" class="btn" onclick="analyseCultureConflict()">${esc(t('ci_conflict_analyse'))}</button>
        ${ctx && ctx.actor
          ? `<button type="button" class="btn outline" onclick="requestCultureMediation()">${esc(t('ci_conflict_mediate'))}</button>`
          : ''}
      </div>
      ${guidance ? `<div class="ci-guidance">
        <h3>${esc(t('ci_conflict_result'))}</h3>
        <p>${esc(t(guidance.summaryKey))}</p>
        <ol>${guidance.steps.map(k => `<li>${esc(t(k))}</li>`).join('')}</ol>
      </div>` : ''}
      ${history.length ? `<h3>${esc(t('ci_conflict_history'))}</h3>
        <ul class="ci-history">${history.map(h =>
          `<li><strong>${esc(t('ci_conflict_tpl_' + h.template))}</strong>
            <span class="muted">${esc(t('ci_conflict_status_' + h.status))}</span>
            ${h.note ? `<p>${esc(h.note)}</p>` : ''}</li>`
        ).join('')}</ul>` : ''}
    </section>`;
  }

  function expertHtml() {
    const line = typeof window.tbExpertLine === 'function'
      ? window.tbExpertLine('intercultural', 'ci_expert_line')
      : '';
    return `<section class="card ci-panel" aria-labelledby="ciExpertTitle">
      <h2 id="ciExpertTitle">${esc(t('ci_tab_expert'))}</h2>
      <p class="muted">${esc(t('ci_expert_lead'))}</p>
      <p class="sw-demo-note">${esc(t('ci_expert_demo'))}</p>
      ${line || `<button type="button" class="btn" onclick="openExpertFlow({need:'intercultural',expertId:'da'})">${esc(t('ci_expert_book'))}</button>`}
      <button type="button" class="btn outline" onclick="openExpertFlow({need:'intercultural',expertId:'da'})">${esc(t('ci_expert_book_da'))}</button>
    </section>`;
  }

  function bodyForTab(L, ctx) {
    if (cultureTab === 'profile') return profileHtml(ctx);
    if (cultureTab === 'compat') return compatHtml(ctx);
    if (cultureTab === 'guide') return guideHtml(ctx);
    if (cultureTab === 'conflict') return conflictHtml(ctx);
    if (cultureTab === 'expert') return expertHtml();
    return countryHtml(L);
  }

  window.setCultureTab = function (id) {
    if (!TABS.includes(id)) return;
    cultureTab = id;
    window.renderCulture();
  };

  window.setCultureCompatOther = function (id) {
    compatOtherId = String(id || '');
    window.renderCulture();
  };

  window.setCultureConflictTemplate = function (id) {
    if ((TB() && TB().CULTURE_CONFLICT_TEMPLATES || []).includes(id)) conflictTemplate = id;
  };

  window.setCultureDim = function (memberId, dim, value) {
    const ctx = runContext();
    const engine = TB();
    if (!ctx || !engine) return;
    engine.setMemberCulturalDim(ctx.c, ctx.partnerId, memberId, dim, value);
    engine.appendRunActivity(ctx.c, ctx.partnerId, {
      memberId: ctx.actor ? ctx.actor.id : '',
      action: 'profile_updated',
      targetName: t('ci_dim_' + dim),
      visibility: 'shared'
    });
    saveCase(ctx.c);
    window.renderCulture();
  };

  window.analyseCultureConflict = function () {
    const engine = TB();
    if (!engine) return;
    const sel = document.getElementById('ciConflictTemplate');
    const noteEl = document.getElementById('ciConflictNote');
    conflictTemplate = (sel && sel.value) || conflictTemplate;
    const note = noteEl ? noteEl.value : '';
    lastGuidance = engine.cultureConflictGuidance(conflictTemplate);
    const ctx = runContext();
    if (ctx && ctx.actor) {
      engine.addCultureConflict(ctx.c, ctx.partnerId, {
        template: conflictTemplate,
        note,
        status: 'guided',
        createdBy: ctx.actor.id
      });
      engine.appendRunActivity(ctx.c, ctx.partnerId, {
        memberId: ctx.actor.id,
        action: 'conflict_logged',
        targetName: t('ci_conflict_tpl_' + conflictTemplate),
        visibility: 'shared'
      });
      saveCase(ctx.c);
    }
    window.renderCulture();
  };

  window.requestCultureMediation = function () {
    const engine = TB();
    const ctx = runContext();
    if (ctx && ctx.actor && engine) {
      const sel = document.getElementById('ciConflictTemplate');
      const noteEl = document.getElementById('ciConflictNote');
      conflictTemplate = (sel && sel.value) || conflictTemplate;
      engine.addCultureConflict(ctx.c, ctx.partnerId, {
        template: conflictTemplate,
        note: noteEl ? noteEl.value : '',
        status: 'mediated',
        createdBy: ctx.actor.id
      });
      saveCase(ctx.c);
    }
    if (typeof window.openExpertFlow === 'function') {
      window.openExpertFlow({ need: 'intercultural', expertId: 'da' });
    }
  };

  /** Tip chips for other modules — i18n keys only. */
  function tipKeysForRun(c, partnerId, limit) {
    const engine = TB();
    if (!engine || !c) return [];
    engine.ensureDemoCulturalProfiles(c, partnerId);
    const actor = engine.actingMember(c, partnerId);
    const other = engine.cultureComparePartner(c, partnerId, actor);
    if (!actor || !other) return [];
    return engine.cultureTipKeys(
      engine.getMemberCulturalProfile(c, partnerId, actor.id),
      engine.getMemberCulturalProfile(c, partnerId, other.id),
      limit
    );
  }

  function tipHtml(c, partnerId, opts) {
    const keys = tipKeysForRun(c, partnerId, (opts && opts.limit) || 2);
    if (!keys.length) return '';
    const title = (opts && opts.titleKey) ? t(opts.titleKey) : t('ci_tip_title');
    if (opts && opts.compact) {
      return `<aside class="ci-tip is-compact" role="note">
        <p><strong>${esc(title)}</strong> ${esc(t(keys[0]))}</p>
        <button type="button" class="linklike" onclick="go('culture');setCultureTab('guide')">${esc(t('ci_tip_open'))}</button>
      </aside>`;
    }
    return `<aside class="ci-tip" role="note">
      <strong>${esc(title)}</strong>
      <ul>${keys.map(k => `<li>${esc(t(k))}</li>`).join('')}</ul>
      <button type="button" class="btn small outline" onclick="go('culture');setCultureTab('guide')">${esc(t('ci_tip_open'))}</button>
    </aside>`;
  }

  function workspacePanelHtml(c, partnerId, partner) {
    const engine = TB();
    if (!engine) return '';
    engine.ensureDemoCulturalProfiles(c, partnerId);
    const actor = engine.actingMember(c, partnerId);
    const other = engine.cultureComparePartner(c, partnerId, actor);
    const profile = actor ? engine.getMemberCulturalProfile(c, partnerId, actor.id) : engine.emptyCulturalProfile();
    const tips = tipKeysForRun(c, partnerId, 2);
    return `<section class="card ci-sw-panel" aria-labelledby="ciSwTitle">
      <div class="prun-sec-head">
        <h2 id="ciSwTitle">${esc(t('sw_nav_culture'))}</h2>
        <button type="button" class="btn small" onclick="go('culture')">${esc(t('sw_open_culture'))}</button>
      </div>
      <p class="muted">${esc(t('ci_sw_lead'))}</p>
      ${actor ? `<p class="ci-actor"><strong>${esc(actor.name)}</strong>
        ${other ? ` ↔ <strong>${esc(other.name)}</strong>` : ''}</p>` : ''}
      <ul class="ci-sw-chips">${engine.CULTURE_DIMS.slice(0, 4).map(dim =>
        `<li><span>${esc(t('ci_dim_' + dim))}</span>
          <strong>${profile[dim] ? esc(t('ci_opt_' + dim + '_' + profile[dim])) : esc(t('ci_opt_unset'))}</strong></li>`
      ).join('')}</ul>
      ${tips.length
        ? `<ul class="ci-rec-list compact">${tips.map(k => `<li>${esc(t(k))}</li>`).join('')}</ul>`
        : `<p class="muted">${esc(t('ci_sw_aligned'))}</p>`}
      <div class="ci-actions">
        <button type="button" class="btn small outline" onclick="go('culture');setCultureTab('compat')">${esc(t('ci_tab_compat'))}</button>
        <button type="button" class="btn small outline" onclick="go('culture');setCultureTab('conflict')">${esc(t('ci_tab_conflict'))}</button>
      </div>
    </section>`;
  }

  window.renderCulture = function () {
    const host = document.getElementById('cultureWorkspace');
    if (!host) return;
    const lang = (window.state && window.state.lang) || 'en';
    const L = COPY[lang] || COPY.en;
    const ctx = runContext();
    host.innerHTML = `<div class="ci-page">
      <p class="cx-kicker">${esc(L.kicker)}</p>
      <p class="mi-meta">${esc(t('ci_page_lead'))}</p>
      ${tabNavHtml()}
      <div class="ci-tab-body" role="tabpanel">${bodyForTab(L, ctx)}</div>
    </div>`;
  };

  window.TBCultureTips = {
    tipKeysForRun,
    tipHtml,
    workspacePanelHtml,
    setTab: window.setCultureTab
  };

  const prevGo = window.go;
  if (typeof prevGo === 'function') {
    window.go = function (p) {
      const out = prevGo.apply(this, arguments);
      if (p === 'culture') window.renderCulture();
      return out;
    };
  }
  window.renderCulture();
})();
