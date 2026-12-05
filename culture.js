/* TripBridge — Cultural Intelligence module.
 * Germany vs Indonesia, side by side, with the consequence for the product underneath each row.
 * Scores: Hofstede 6-D country comparison (national averages). Context: Hall, Beyond Culture (1976).
 * These are hypotheses about national tendencies, never rules about an individual counterpart.
 * Content is local to this module so the three languages stay in one place.
 */
(function () {
  const SCORES = {
    // dimension: [Germany, Indonesia]
    pdi: [35, 78],
    idv: [67, 14],
    uai: [65, 48],
    lto: [83, 62]
  };

  const COPY = {
    en: {
      kicker: 'Germany ↔ Indonesia',
      lead: 'Six differences that change how a first partnership meeting goes — and what TripBridge does about each one.',
      model: 'Model: Hofstede 6-D (national averages, 0–100) and Hall’s high/low-context communication. Use these as hypotheses for preparation, not as rules about the person you meet.',
      de: 'Germany', id: 'Indonesia', so: 'What TripBridge does', score: 'Score', practice: 'Negotiation practice (no Hofstede score)', hall: 'Hall: low vs high context',
      dims: { pdi: 'Power distance', idv: 'Individualism', uai: 'Uncertainty avoidance', lto: 'Long-term orientation' },
      rows: [
        { dim: 'pdi', title: 'Hierarchy and who decides',
          de: 'Decisions are delegated to the responsible manager. Expertise counts more than title; first names come quickly in many firms.',
          id: 'Decisions sit with the director or owner. Seniors are addressed formally (Bapak / Ibu); junior staff rarely commit on their own.',
          so: 'Indonesian view: company profiles open with “Who to approach first” — role and seniority level, not a guessed name.' },
        { dim: 'idv', hall: true, title: 'Directness and criticism',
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
        { dim: null, title: 'Bargaining',
          de: 'First offer is close to final; long haggling reads as unprofessional.',
          id: 'Bargaining is expected and part of the relationship; the first price leaves room.',
          so: 'Negotiation terms are tracked one by one in Follow-up, so concessions stay visible on both sides.' }
      ],
      adaptTitle: 'How the design changes per country',
      adaptLead: 'Same facts and features in both views. What changes is order, density and guidance. The view follows the home country chosen in Company Setup and can be switched here.',
      adapt: [
        ['Journey', 'The current and the recommended step explained, with the recommended next action', 'One line per step; only the current step explained'],
        ['Company profile', 'Opens with who to approach: role and seniority', 'Opens with sources, verification status and legal basis'],
        ['Market, trade, readiness', 'Short interpretation and next step before the data', 'Data, tables and sources first; explanations collapsed']
      ],
      colArea: 'Area', colId: 'Indonesian view', colDe: 'German view',
      switchTo: 'Show this app in the {view}', current: 'Current view: {view}'
    },
    de: {
      kicker: 'Deutschland ↔ Indonesien',
      lead: 'Sechs Unterschiede, die ein erstes Partnerschaftsgespräch verändern — und was TripBridge jeweils daraus macht.',
      model: 'Modell: Hofstede 6-D (Landesdurchschnitte, 0–100) und Halls High-/Low-Context-Kommunikation. Als Hypothesen zur Vorbereitung nutzen, nicht als Regeln über die Person, die Sie treffen.',
      de: 'Deutschland', id: 'Indonesien', so: 'Was TripBridge daraus macht', score: 'Wert', practice: 'Verhandlungspraxis (kein Hofstede-Wert)', hall: 'Hall: Low- vs. High-Context',
      dims: { pdi: 'Machtdistanz', idv: 'Individualismus', uai: 'Unsicherheitsvermeidung', lto: 'Langzeitorientierung' },
      rows: [
        { dim: 'pdi', title: 'Hierarchie und wer entscheidet',
          de: 'Entscheidungen liegen bei der zuständigen Fachverantwortung. Expertise zählt mehr als der Titel.',
          id: 'Entscheidungen liegen bei Direktor oder Inhaber. Ältere werden förmlich angesprochen (Bapak / Ibu); Mitarbeitende sagen selten allein zu.',
          so: 'Indonesische Ansicht: Unternehmensprofile beginnen mit „Wen zuerst ansprechen“ — Rolle und Hierarchieebene, kein geratener Name.' },
        { dim: 'idv', hall: true, title: 'Direktheit und Kritik',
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
        { dim: null, title: 'Verhandeln',
          de: 'Das erste Angebot liegt nahe am Endpreis; langes Feilschen wirkt unprofessionell.',
          id: 'Verhandeln wird erwartet und gehört zur Beziehung; der erste Preis lässt Spielraum.',
          so: 'Verhandlungspunkte werden im Follow-up einzeln erfasst, damit Zugeständnisse auf beiden Seiten sichtbar bleiben.' }
      ],
      adaptTitle: 'Wie sich das Design je Land ändert',
      adaptLead: 'Gleiche Fakten und Funktionen in beiden Ansichten. Es ändern sich Reihenfolge, Dichte und Anleitung. Die Ansicht folgt dem Heimatland aus dem Unternehmens-Setup und lässt sich hier umschalten.',
      adapt: [
        ['Journey', 'Aktueller und empfohlener Schritt erklärt, mit empfohlener nächster Aktion', 'Eine Zeile pro Schritt; nur der aktuelle Schritt erklärt'],
        ['Unternehmensprofil', 'Beginnt mit wen ansprechen: Rolle und Hierarchieebene', 'Beginnt mit Quellen, Prüfstatus und Rechtsgrundlage'],
        ['Markt, Handel, Readiness', 'Kurze Einordnung und nächster Schritt vor den Daten', 'Daten, Tabellen und Quellen zuerst; Erklärungen eingeklappt']
      ],
      colArea: 'Bereich', colId: 'Indonesische Ansicht', colDe: 'Deutsche Ansicht',
      switchTo: 'App in der {view} zeigen', current: 'Aktuelle Ansicht: {view}'
    },
    id: {
      kicker: 'Jerman ↔ Indonesia',
      lead: 'Enam perbedaan yang mengubah jalannya pertemuan kemitraan pertama — dan apa yang dilakukan TripBridge untuk masing-masing.',
      model: 'Model: Hofstede 6-D (rata-rata nasional, 0–100) dan komunikasi konteks tinggi/rendah dari Hall. Gunakan sebagai hipotesis persiapan, bukan aturan tentang orang yang Anda temui.',
      de: 'Jerman', id: 'Indonesia', so: 'Yang dilakukan TripBridge', score: 'Skor', practice: 'Praktik negosiasi (tanpa skor Hofstede)', hall: 'Hall: konteks rendah vs tinggi',
      dims: { pdi: 'Jarak kekuasaan', idv: 'Individualisme', uai: 'Penghindaran ketidakpastian', lto: 'Orientasi jangka panjang' },
      rows: [
        { dim: 'pdi', title: 'Hierarki dan siapa yang memutuskan',
          de: 'Keputusan didelegasikan ke manajer yang bertanggung jawab. Keahlian lebih penting daripada jabatan.',
          id: 'Keputusan ada di direktur atau pemilik. Senior disapa secara formal (Bapak / Ibu); staf junior jarang berkomitmen sendiri.',
          so: 'Tampilan Indonesia: profil perusahaan dibuka dengan “Siapa yang dihubungi lebih dulu” — peran dan senioritas, bukan nama tebakan.' },
        { dim: 'idv', hall: true, title: 'Keterusterangan dan kritik',
          de: 'Konteks rendah: disampaikan secara eksplisit. “Tidak” yang jelas atau kritik produk tidak bersifat pribadi.',
          id: 'Konteks tinggi: harmoni dan menjaga muka (malu) penting. “Ya” bisa berarti “saya dengar”; ketidaksetujuan terbuka di depan kelompok dihindari.',
          so: 'Celah kesiapan menjadi pertanyaan sopan dalam permintaan dokumen; paket pertemuan diakhiri ringkasan tertulis untuk memastikan pemahaman.' },
        { dim: 'idv', title: 'Pengambilan keputusan',
          de: 'Berurutan dan terdokumentasi: spesifikasi, penawaran, kontrak. Satu orang bertanggung jawab menandatangani.',
          id: 'Konsensus (musyawarah untuk mufakat) setelah membangun hubungan; beberapa pertemuan sebelum komitmen itu wajar.',
          so: 'Tindak lanjut mencatat hasil dari beberapa pertemuan, bukan menganggap satu pertemuan langsung memutuskan.' },
        { dim: 'uai', title: 'Aturan, bukti, dan risiko',
          de: 'Kebutuhan tinggi akan bukti tertulis: sertifikat, dasar hukum, sumber. Bukti yang kurang menghentikan proses.',
          id: 'Lebih nyaman dengan pertanyaan terbuka; kepercayaan dalam hubungan dapat menggantikan dokumen di awal.',
          so: 'Tampilan Jerman: profil dibuka dengan sumber dan dasar hukum; setiap angka disertai sumber dan status verifikasi.' },
        { dim: 'lto', title: 'Waktu dan perencanaan',
          de: 'Agenda dikirim lebih dulu, mulai tepat waktu, rencana tetap berminggu-minggu sebelumnya.',
          id: 'Waktu fleksibel (jam karet) dan rencana menyesuaikan; konfirmasi ulang menjelang tanggal.',
          so: 'Usulan pertemuan menampilkan waktu Berlin dan Jakarta berdampingan (termasuk waktu musim panas Jerman); agenda perjalanan menyisakan jeda.' },
        { dim: null, title: 'Tawar-menawar',
          de: 'Penawaran pertama mendekati harga akhir; tawar-menawar panjang terkesan tidak profesional.',
          id: 'Tawar-menawar diharapkan dan bagian dari hubungan; harga pertama menyisakan ruang.',
          so: 'Poin negosiasi dicatat satu per satu di Tindak lanjut agar konsesi kedua pihak tetap terlihat.' }
      ],
      adaptTitle: 'Bagaimana desain berubah per negara',
      adaptLead: 'Fakta dan fitur yang sama di kedua tampilan. Yang berubah adalah urutan, kepadatan, dan panduan. Tampilan mengikuti negara asal di Pengaturan Perusahaan dan dapat diganti di sini.',
      adapt: [
        ['Perjalanan', 'Langkah saat ini dan langkah yang direkomendasikan dijelaskan, dengan tindakan berikutnya', 'Satu baris per langkah; hanya langkah saat ini yang dijelaskan'],
        ['Profil perusahaan', 'Dibuka dengan siapa yang dihubungi: peran dan senioritas', 'Dibuka dengan sumber, status verifikasi, dan dasar hukum'],
        ['Pasar, perdagangan, kesiapan', 'Interpretasi singkat dan langkah berikutnya sebelum data', 'Data, tabel, dan sumber lebih dulu; penjelasan dilipat']
      ],
      colArea: 'Area', colId: 'Tampilan Indonesia', colDe: 'Tampilan Jerman',
      switchTo: 'Tampilkan aplikasi dalam {view}', current: 'Tampilan saat ini: {view}'
    }
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fill(str, vars) {
    return String(str).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
  }

  function bar(value, cls) {
    return `<span class="cx-bar ${cls}" style="--v:${value}%"><i></i></span><b>${value}</b>`;
  }

  window.renderCulture = function () {
    const host = document.getElementById('cultureWorkspace');
    if (!host) return;
    const lang = (window.state && window.state.lang) || 'en';
    const L = COPY[lang] || COPY.en;
    const P = window.TBPresentation;
    const guided = !!(P && P.isGuided && P.isGuided());
    const currentView = guided ? L.colId : L.colDe;
    const otherView = guided ? L.colDe : L.colId;
    const otherId = guided ? 'de_compact' : 'id_guided';

    host.innerHTML = `
      <p class="cx-model">${esc(L.model)}</p>
      <div class="cx-table" role="table" aria-label="${esc(L.kicker)}">
        <div class="cx-row cx-headrow" role="row">
          <span role="columnheader"></span>
          <span role="columnheader"><em class="cx-code">DE</em>${esc(L.de)}</span>
          <span role="columnheader"><em class="cx-code">ID</em>${esc(L.id)}</span>
        </div>
        ${L.rows.map((r, i) => {
          const [sde, sid] = r.dim ? SCORES[r.dim] : [null, null];
          return `<div class="cx-row" role="row" style="--i:${i}">
            <div class="cx-topic" role="rowheader">
              <span class="cx-num">${String(i + 1).padStart(2, '0')}</span>
              <strong>${esc(r.title)}</strong>
              <small>${esc(r.dim ? L.dims[r.dim] : L.practice)}${r.hall ? ' · ' + esc(L.hall) : ''}</small>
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
          <tbody>${L.adapt.map(([a, idv, dev]) => `<tr><th scope="row">${esc(a)}</th><td class="${guided ? 'on' : ''}">${esc(idv)}</td><td class="${guided ? '' : 'on'}">${esc(dev)}</td></tr>`).join('')}</tbody>
        </table></div>
        <div class="cx-switch">
          <span class="mi-meta">${esc(fill(L.current, { view: currentView }))}</span>
          <button type="button" class="btn small outline" onclick="setViewOverride('${otherId}')">${esc(fill(L.switchTo, { view: otherView }))}</button>
        </div>
      </section>`;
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
