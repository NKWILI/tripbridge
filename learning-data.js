/* TripBridge — Learn: short "slide videos" for the Germany ↔ Indonesia automotive-parts route.
 * Content is local to this module (like culture.js) so the three languages of a chapter stay together.
 * Facts come only from trade-data.js, calendar-data.js and culture.js; every video lists its sources.
 * Demo content: not yet reviewed by an expert (shown on every video). Last checked: 2026-12-12.
 *
 * series: 'free' | 'de_id' (German company, goods to Indonesia) | 'id_de' (Indonesian company, goods to Germany) | 'after'
 *         | 'both' (partner risk videos, either direction)
 * kind 'doc': a document explainer for one trade-data.js requirement (`req`); kind 'risk': a partner-readiness risk;
 * kind 'case': a fictional case told from both sides (`help`: where the app helps); kind 'briefing': a dated rule
 * briefing for Trade Intelligence (`eventId`: calendar-data.js event that gives its date and status).
 * sources: keys of TBTradeData.OFFICIAL, or of LOCAL_SOURCES below.
 */
(function (global) {
  /** Dated sources are read from calendar-data.js, not copied. */
  const calSource = id => {
    const ev = global.TBCalendarData && global.TBCalendarData.EVENTS.find(e => e.id === id);
    return ev ? ev.source : null;
  };
  /** Official source of one trade-data.js requirement (name and URL read, not copied). */
  const reqSource = id => {
    const r = global.TBTradeData && global.TBTradeData.REQUIREMENTS.find(x => x.id === id);
    return r ? { name: r.verificationSource, url: r.sourceUrl } : null;
  };
  const LOCAL_SOURCES = {
    culture: { name: 'TripBridge Cultural intelligence (Hofstede, Trompenaars & Hampden-Turner)', page: 'culture' },
    skb2027: calSource('idul_fitri'),
    automechanika: calSource('automechanika'),
    bafa: { name: 'BAFA — German Federal Office for Economic Affairs and Export Control (Supply Chain Act)', url: 'https://www.bafa.de' },
    kemendag: { name: 'Kementerian Perdagangan RI', url: 'https://www.kemendag.go.id' },
    runPage: { name: 'TripBridge — Run the partnership', page: 'partnership' },
    readiness: { name: 'TripBridge — Partnership readiness (questions to the partner)', page: 'readiness' },
    eoriEu: reqSource('de_eori'),
    gspExit: reqSource('de_gsp_rex')
  };

  const ch = (icon, en, de, id) => ({ icon, en: { t: en[0], b: en[1] }, de: { t: de[0], b: de[1] }, id: { t: id[0], b: id[1] } });

  const COURSES = [
    {
      id: 'l0', thumb: 'port_id', kind: 'start', series: 'free', minutes: 3, sources: ['gsp', 'ecCepa', 'a2m'],
      title: { en: '1 January 2027: what changes for automotive parts between the EU and Indonesia', de: '1. Januar 2027: Was sich für Kfz-Teile zwischen der EU und Indonesien ändert', id: '1 Januari 2027: apa yang berubah untuk suku cadang otomotif antara UE dan Indonesia' },
      desc: { en: 'GSP ends for goods cleared from 1 January 2027, and CEPA was signed on 21 November 2026. What it means for your next shipment.', de: 'Das APS endet für Ware, die ab dem 1. Januar 2027 abgefertigt wird, und CEPA wurde am 21. November 2026 unterzeichnet. Was das für Ihre nächste Sendung bedeutet.', id: 'GSP berakhir untuk barang yang diurus mulai 1 Januari 2027, dan CEPA ditandatangani pada 21 November 2026. Artinya bagi pengiriman Anda berikutnya.' },
      chapters: [
        ch('calendar',
          ['GSP ends for Indonesia', 'From 1 January 2027 Indonesia is no longer in the EU GSP (Regulation (EU) 2025/1951). Goods clearing EU customs from that day no longer get GSP preferences.'],
          ['Das APS endet für Indonesien', 'Ab dem 1. Januar 2027 ist Indonesien nicht mehr im EU-APS (Verordnung (EU) 2025/1951). Ware, die ab diesem Tag in der EU abgefertigt wird, erhält keine APS-Präferenzen mehr.'],
          ['GSP berakhir untuk Indonesia', 'Mulai 1 Januari 2027 Indonesia tidak lagi termasuk GSP UE (Peraturan (UE) 2025/1951). Barang yang diurus bea cukai UE mulai hari itu tidak lagi mendapat preferensi GSP.']),
        ch('trade',
          ['CEPA: signed, check when it applies', 'IEU–CEPA was signed on 21 November 2026. Provisional application was targeted for 1 January 2027, and it starts only once both sides have completed their procedures. Check the official EU and Indonesian notices for your clearance date.'],
          ['CEPA: unterzeichnet, prüfen, ab wann es gilt', 'IEU–CEPA wurde am 21. November 2026 unterzeichnet. Die vorläufige Anwendung war für den 1. Januar 2027 angestrebt und beginnt erst, wenn beide Seiten ihre Verfahren abgeschlossen haben. Prüfen Sie die offiziellen Mitteilungen der EU und Indonesiens für Ihr Abfertigungsdatum.'],
          ['CEPA: sudah ditandatangani, cek kapan berlaku', 'IEU–CEPA ditandatangani pada 21 November 2026. Penerapan sementara ditargetkan mulai 1 Januari 2027, dan baru dimulai setelah kedua pihak menyelesaikan prosedurnya. Cek pengumuman resmi UE dan Indonesia untuk tanggal pengurusan Anda.']),
        ch('check',
          ['REX does not carry over', 'A REX registration used for GSP does not automatically count for CEPA. CEPA has its own product-specific origin rules in the legal text.'],
          ['REX gilt nicht automatisch weiter', 'Eine REX-Registrierung für das APS gilt nicht automatisch für CEPA. CEPA hat eigene produktspezifische Ursprungsregeln im Abkommenstext.'],
          ['REX tidak otomatis berlaku', 'Registrasi REX untuk GSP tidak otomatis berlaku untuk CEPA. CEPA punya aturan asal barang khusus produk di teks perjanjian.']),
        ch('lightbulb',
          ['What to do now', 'For goods into the EU, plan shipments that clear after 31 December 2026 with the normal EU duty (MFN) until CEPA is in force. Look up your 8-digit code on Access2Markets; TripBridge does not calculate duties.'],
          ['Was jetzt zu tun ist', 'Planen Sie bei Ware in die EU Sendungen, die nach dem 31. Dezember 2026 abgefertigt werden, mit dem normalen EU-Zoll (Meistbegünstigung), bis CEPA in Kraft ist. Ihren 8-stelligen Code in Access2Markets nachschlagen; TripBridge berechnet keine Zölle.'],
          ['Yang perlu dilakukan sekarang', 'Untuk barang ke UE, rencanakan pengiriman yang diurus setelah 31 Desember 2026 dengan bea masuk UE normal (MFN) sampai CEPA berlaku. Cari kode 8 digit Anda di Access2Markets; TripBridge tidak menghitung bea masuk.'])
      ]
    },
    {
      id: 'd1', thumb: 'port_id', kind: 'explainer', series: 'de_id', minutes: 3, sources: ['oss', 'insw', 'beacukai'],
      title: { en: 'Indonesian import rules: NIB, Lartas, SNI, BTKI', de: 'Indonesische Einfuhrregeln: NIB, Lartas, SNI, BTKI', id: 'Aturan impor Indonesia: NIB, Lartas, SNI, BTKI' },
      desc: { en: 'What your Indonesian importer must have before your parts can enter.', de: 'Was Ihr indonesischer Importeur braucht, bevor Ihre Teile einreisen können.', id: 'Apa yang harus dimiliki importir Indonesia sebelum suku cadang Anda bisa masuk.' },
      chapters: [
        ch('setup',
          ['The importer needs an NIB', 'The Indonesian importer needs a business ID (NIB) from the OSS system, and its KBLI activities must cover importing these parts. The importer ID (API) must match resale or production use.'],
          ['Der Importeur braucht eine NIB', 'Der indonesische Importeur braucht eine Unternehmenskennung (NIB) aus dem OSS-System, deren KBLI-Tätigkeiten die Einfuhr dieser Teile abdecken. Die Importeurkennung (API) muss zu Weiterverkauf oder Produktion passen.'],
          ['Importir perlu NIB', 'Importir Indonesia memerlukan NIB dari sistem OSS, dan kegiatan KBLI-nya harus mencakup impor suku cadang ini. Angka Pengenal Importir (API) harus sesuai dengan penjualan kembali atau produksi.']),
        ch('trade',
          ['Six digits are not enough', 'Import restrictions, SNI and duties depend on the verified 8-digit BTKI code. Confirm it with your importer before you quote.'],
          ['Sechs Stellen reichen nicht', 'Einfuhrbeschränkungen, SNI und Zölle hängen vom geprüften 8-stelligen BTKI-Code ab. Bestätigen Sie ihn mit dem Importeur, bevor Sie anbieten.'],
          ['Enam digit tidak cukup', 'Larangan dan pembatasan, SNI, dan bea masuk bergantung pada kode BTKI 8 digit yang sudah diverifikasi. Konfirmasikan dengan importir sebelum memberi penawaran.']),
        ch('readiness',
          ['Check Lartas in INSW', 'Look up the BTKI code in INSW/INTR. Some codes need an import approval (PI) or a surveyor report (LS); many do not. Never assume either for every part.'],
          ['Lartas in INSW prüfen', 'Schlagen Sie den BTKI-Code in INSW/INTR nach. Manche Codes brauchen eine Einfuhrgenehmigung (PI) oder einen Surveyor-Bericht (LS), viele nicht. Nie für jedes Teil annehmen.'],
          ['Cek Lartas di INSW', 'Cari kode BTKI di INSW/INTR. Sebagian kode memerlukan Persetujuan Impor (PI) atau Laporan Surveyor (LS); banyak yang tidak. Jangan anggap berlaku untuk semua suku cadang.']),
        ch('check',
          ['SNI only where mandatory', 'Only some products need mandatory SNI certification. Confirm it for the exact product and use, for example brake pads, before you plan the shipment.'],
          ['SNI nur, wo verpflichtend', 'Nur bestimmte Produkte brauchen eine verpflichtende SNI-Zertifizierung. Für genau das Produkt und den Einsatz bestätigen, zum Beispiel Bremsbeläge, bevor Sie die Sendung planen.'],
          ['SNI hanya jika wajib', 'Hanya produk tertentu yang wajib bersertifikat SNI. Pastikan untuk produk dan penggunaan yang tepat, misalnya kampas rem, sebelum merencanakan pengiriman.'])
      ]
    },
    {
      id: 'd2', thumb: 'warehouse', kind: 'explainer', series: 'de_id', minutes: 3, sources: ['culture', 'oss'],
      title: { en: 'Finding and checking an Indonesian distributor', de: 'Einen indonesischen Händler finden und prüfen', id: 'Mencari dan memeriksa distributor Indonesia' },
      desc: { en: 'Coverage, licences and who decides: what to check before the first meeting.', de: 'Abdeckung, Lizenzen und wer entscheidet: was Sie vor dem ersten Treffen prüfen.', id: 'Cakupan, izin, dan siapa yang memutuskan: apa yang dicek sebelum pertemuan pertama.' },
      chapters: [
        ch('partners',
          ['Coverage first', 'Ask which regions and customer groups the distributor serves: workshops, fleets, retailers, or OEM plants. Coverage matters more than size.'],
          ['Zuerst die Abdeckung', 'Fragen Sie, welche Regionen und Kundengruppen der Händler bedient: Werkstätten, Flotten, Handel oder OEM-Werke. Abdeckung zählt mehr als Größe.'],
          ['Cakupan lebih dulu', 'Tanyakan wilayah dan kelompok pelanggan yang dilayani distributor: bengkel, armada, toko, atau pabrik OEM. Cakupan lebih penting daripada ukuran.']),
        ch('setup',
          ['Licences that fit', 'Check that the NIB and KBLI cover importing and trading these parts. A distributor without the right registration normally cannot act as importer of record.'],
          ['Passende Lizenzen', 'Prüfen Sie, ob NIB und KBLI Einfuhr und Handel dieser Teile abdecken. Ohne passende Registrierung kann der Händler in der Regel nicht als Importeur auftreten.'],
          ['Izin yang sesuai', 'Pastikan NIB dan KBLI mencakup impor dan perdagangan suku cadang ini. Tanpa registrasi yang tepat, distributor biasanya tidak bisa menjadi importir.']),
        ch('culture',
          ['Who decides', 'In Indonesia decisions usually sit with the director or owner. Address seniors as Bapak or Ibu and expect several meetings before a commitment.'],
          ['Wer entscheidet', 'In Indonesien entscheidet meist der Direktor oder Inhaber. Ältere Gesprächspartner mit Bapak oder Ibu ansprechen und mehrere Treffen vor einer Zusage einplanen.'],
          ['Siapa yang memutuskan', 'Di Indonesia keputusan biasanya ada di direktur atau pemilik. Sapa senior dengan Bapak atau Ibu dan perkirakan beberapa pertemuan sebelum ada komitmen.']),
        ch('readiness',
          ['Use the readiness check', 'Partnership readiness turns open points into polite questions for a document request. Record what is confirmed and what still needs evidence.'],
          ['Die Bereitschaftsprüfung nutzen', 'Die Partnerschaftsbereitschaft macht aus offenen Punkten höfliche Fragen für eine Dokumentenanfrage. Halten Sie fest, was bestätigt ist und was noch Nachweise braucht.'],
          ['Gunakan cek kesiapan', 'Kesiapan kemitraan mengubah poin terbuka menjadi pertanyaan sopan untuk permintaan dokumen. Catat apa yang sudah dikonfirmasi dan apa yang masih perlu bukti.'])
      ]
    },
    {
      id: 'd3', thumb: 'ketupat', kind: 'culture', series: 'de_id', minutes: 3, sources: ['culture', 'skb2027'],
      title: { en: 'Doing business in Indonesia: hierarchy, harmony, Ramadan', de: 'Geschäfte in Indonesien: Hierarchie, Harmonie, Ramadan', id: 'Berbisnis di Indonesia: hierarki, harmoni, Ramadan' },
      desc: { en: 'How meetings, feedback and timing work with Indonesian partners.', de: 'Wie Meetings, Rückmeldungen und Zeitplanung mit indonesischen Partnern funktionieren.', id: 'Cara rapat, umpan balik, dan waktu bekerja dengan mitra Indonesia.' },
      chapters: [
        ch('culture',
          ['Harmony and face', 'Open disagreement in a group is avoided, and “yes” can mean “I heard you”. Raise problems in private and confirm decisions in writing.'],
          ['Harmonie und Gesicht', 'Offener Widerspruch in der Gruppe wird vermieden, und „ja“ kann „ich habe Sie gehört“ bedeuten. Probleme unter vier Augen ansprechen und Entscheidungen schriftlich bestätigen.'],
          ['Harmoni dan menjaga muka', 'Ketidaksetujuan terbuka di depan kelompok dihindari, dan “ya” bisa berarti “saya mendengar Anda”. Sampaikan masalah secara pribadi dan konfirmasi keputusan secara tertulis.']),
        ch('partners',
          ['Relationship before contract', 'Decisions by deliberation and consensus (musyawarah untuk mufakat) follow relationship building. Plan time for small talk, a shared meal and repeat visits.'],
          ['Beziehung vor Vertrag', 'Entscheidungen durch Beratung und Konsens (musyawarah untuk mufakat) folgen dem Beziehungsaufbau. Planen Sie Zeit für Small Talk, ein gemeinsames Essen und wiederholte Besuche ein.'],
          ['Hubungan sebelum kontrak', 'Musyawarah untuk mufakat datang setelah hubungan terbangun. Sediakan waktu untuk obrolan ringan, makan bersama, dan kunjungan berulang.']),
        ch('calendar',
          ['Ramadan and Lebaran', 'During Ramadan many companies work shorter hours. Around Lebaran 2027, with Nyepi on 8 March and the weekends, many companies stop from 6 to 15 March (SKB 2027): place orders and plan visits well before.'],
          ['Ramadan und Lebaran', 'Im Ramadan arbeiten viele Unternehmen kürzer. Rund um Lebaran 2027 pausieren viele Unternehmen mit Nyepi am 8. März und den Wochenenden vom 6. bis 15. März (SKB 2027): Aufträge und Besuche deutlich vorher planen.'],
          ['Ramadan dan Lebaran', 'Selama Ramadan banyak perusahaan bekerja lebih singkat. Sekitar Lebaran 2027, dengan Nyepi pada 8 Maret dan akhir pekan, banyak perusahaan libur dari 6 sampai 15 Maret (SKB 2027): rencanakan pesanan dan kunjungan jauh sebelumnya.']),
        ch('lightbulb',
          ['Bargaining is normal', 'The first price usually leaves room. Track each term separately so concessions stay visible on both sides.'],
          ['Verhandeln ist normal', 'Der erste Preis lässt meist Spielraum. Halten Sie jede Bedingung einzeln fest, damit Zugeständnisse auf beiden Seiten sichtbar bleiben.'],
          ['Tawar-menawar itu biasa', 'Harga pertama biasanya masih bisa turun. Catat setiap syarat secara terpisah agar konsesi kedua pihak tetap terlihat.'])
      ]
    },
    {
      id: 'd4', thumb: 'jakarta', kind: 'culture', series: 'de_id', minutes: 3, sources: ['culture'],
      title: { en: 'Your first trip to Jakarta, Cikarang or Surabaya', de: 'Ihre erste Reise nach Jakarta, Cikarang oder Surabaya', id: 'Perjalanan pertama ke Jakarta, Cikarang, atau Surabaya' },
      desc: { en: 'Plan visits, buffers and the follow-up of a first business trip.', de: 'Besuche, Puffer und Nachbereitung einer ersten Geschäftsreise planen.', id: 'Rencanakan kunjungan, waktu cadangan, dan tindak lanjut perjalanan bisnis pertama.' },
      chapters: [
        ch('itinerary',
          ['Plan with buffers', 'Traffic between Jakarta and the industrial areas in Bekasi and Cikarang can take long. Plan one or two visits a day and confirm each one again close to the date.'],
          ['Mit Puffern planen', 'Der Verkehr zwischen Jakarta und den Industriegebieten in Bekasi und Cikarang kann lange dauern. Ein bis zwei Besuche pro Tag planen und jeden kurz vorher erneut bestätigen.'],
          ['Rencanakan dengan waktu cadangan', 'Perjalanan antara Jakarta dan kawasan industri di Bekasi dan Cikarang bisa lama. Rencanakan satu atau dua kunjungan per hari dan konfirmasi lagi menjelang tanggalnya.']),
        ch('meetings',
          ['Who to meet', 'Ask who will attend and bring material for the decision maker. Business cards are exchanged with both hands.'],
          ['Wen Sie treffen', 'Fragen Sie, wer teilnimmt, und bringen Sie Unterlagen für den Entscheider mit. Visitenkarten werden mit beiden Händen übergeben.'],
          ['Siapa yang ditemui', 'Tanyakan siapa yang hadir dan bawa materi untuk pengambil keputusan. Kartu nama diberikan dengan dua tangan.']),
        ch('setup',
          ['Travel documents', 'Check passport validity and the visa rules for your purpose of travel on the official Indonesian sources; TripBridge does not issue visas.'],
          ['Reisedokumente', 'Prüfen Sie Passgültigkeit und Visaregeln für Ihren Reisezweck bei den offiziellen indonesischen Stellen; TripBridge stellt keine Visa aus.'],
          ['Dokumen perjalanan', 'Cek masa berlaku paspor dan aturan visa untuk tujuan perjalanan Anda di sumber resmi Indonesia; TripBridge tidak menerbitkan visa.']),
        ch('followup',
          ['Follow up in writing', 'Send a short written summary after each visit to confirm what was agreed. Record outcomes in Follow-up.'],
          ['Schriftlich nachfassen', 'Schicken Sie nach jedem Besuch eine kurze schriftliche Zusammenfassung, um Vereinbarungen zu bestätigen. Ergebnisse in der Nachverfolgung festhalten.'],
          ['Tindak lanjut tertulis', 'Kirim ringkasan tertulis singkat setelah setiap kunjungan untuk mengonfirmasi kesepakatan. Catat hasilnya di Tindak lanjut.'])
      ]
    },
    {
      id: 'i1', thumb: 'port_de', kind: 'explainer', series: 'id_de', minutes: 3, sources: ['a2m', 'zoll', 'gsp', 'ecCepa'],
      title: { en: 'Into the EU: CN code and origin after GSP', de: 'In die EU: KN-Code und Ursprung nach dem APS', id: 'Masuk ke UE: kode CN dan asal barang setelah GSP' },
      desc: { en: 'What a German importer needs from you for each shipment.', de: 'Was ein deutscher Importeur für jede Sendung von Ihnen braucht.', id: 'Apa yang dibutuhkan importir Jerman dari Anda untuk setiap pengiriman.' },
      chapters: [
        ch('trade',
          ['The 8-digit CN code', 'EU duty and rules depend on the 8-digit CN code. Look it up on Access2Markets and agree it with your German importer.'],
          ['Der 8-stellige KN-Code', 'EU-Zoll und Regeln hängen vom 8-stelligen KN-Code ab. In Access2Markets nachschlagen und mit dem deutschen Importeur abstimmen.'],
          ['Kode CN 8 digit', 'Bea masuk dan aturan UE bergantung pada kode CN 8 digit. Cari di Access2Markets dan sepakati dengan importir Jerman Anda.']),
        ch('setup',
          ['EORI and the declaration', 'The importer of record in the EU needs an EORI number and files the import declaration. Agree early who does what.'],
          ['EORI und Zollanmeldung', 'Der Einführer in der EU braucht eine EORI-Nummer und gibt die Einfuhranmeldung ab. Früh vereinbaren, wer was macht.'],
          ['EORI dan deklarasi', 'Importir di UE memerlukan nomor EORI dan menyampaikan deklarasi impor. Sepakati sejak awal siapa mengerjakan apa.']),
        ch('calendar',
          ['Origin depends on the date', 'Goods clearing EU customs by 31 December 2026 can use GSP with a REX statement if the product meets the GSP origin rules. From 1 January 2027 plan the normal EU duty unless CEPA is in force.'],
          ['Ursprung hängt vom Datum ab', 'Ware, die bis zum 31. Dezember 2026 in der EU abgefertigt wird, kann das APS mit einer REX-Erklärung nutzen, wenn das Produkt die APS-Ursprungsregeln erfüllt. Ab dem 1. Januar 2027 den normalen EU-Zoll einplanen, außer CEPA ist in Kraft.'],
          ['Asal barang bergantung pada tanggal', 'Barang yang diurus bea cukai UE paling lambat 31 Desember 2026 bisa memakai GSP dengan pernyataan REX jika produk memenuhi aturan asal barang GSP. Mulai 1 Januari 2027 rencanakan bea masuk UE normal kecuali CEPA sudah berlaku.']),
        ch('check',
          ['Do not promise a preference', 'Do not quote a zero duty to your buyer. Check the CEPA status in Trade preparation and the product-specific origin rule in the legal text first.'],
          ['Keine Präferenz versprechen', 'Nennen Sie dem Kunden keinen Nullzoll. Erst den CEPA-Stand in der Handelsvorbereitung und die produktspezifische Ursprungsregel im Abkommenstext prüfen.'],
          ['Jangan menjanjikan preferensi', 'Jangan menawarkan bea nol kepada pembeli. Cek dulu status CEPA di Persiapan perdagangan dan aturan asal barang khusus produk di teks perjanjian.'])
      ]
    },
    {
      id: 'i2', thumb: 'brake', kind: 'explainer', series: 'id_de', minutes: 3, sources: ['bafa'],
      title: { en: 'What German automotive buyers expect', de: 'Was deutsche Automobilkunden erwarten', id: 'Yang diharapkan pembeli otomotif Jerman' },
      desc: { en: 'Quality certificates, sample approval and supply-chain questionnaires.', de: 'Qualitätszertifikate, Musterfreigabe und Fragebögen zur Lieferkette.', id: 'Sertifikat mutu, persetujuan sampel, dan kuesioner rantai pasok.' },
      chapters: [
        ch('readiness',
          ['Quality certificates', 'Many buyers ask for IATF 16949 or ISO 9001. It is a contract requirement, not a customs rule: ask what your buyer needs.'],
          ['Qualitätszertifikate', 'Viele Kunden verlangen IATF 16949 oder ISO 9001. Das ist eine Vertragsanforderung, keine Zollregel: Fragen Sie, was Ihr Kunde braucht.'],
          ['Sertifikat mutu', 'Banyak pembeli meminta IATF 16949 atau ISO 9001. Ini syarat kontrak, bukan aturan bea cukai: tanyakan apa yang dibutuhkan pembeli Anda.']),
        ch('check',
          ['Sample approval', 'Before series supply, German buyers often approve samples first (PPAP or initial sample inspection). Expect measurements, material data and test reports.'],
          ['Musterfreigabe', 'Vor der Serienlieferung geben deutsche Kunden oft zuerst Muster frei (PPAP oder Erstmusterprüfung). Rechnen Sie mit Messprotokollen, Materialdaten und Prüfberichten.'],
          ['Persetujuan sampel', 'Sebelum pasokan rutin, pembeli Jerman sering menyetujui sampel lebih dulu (PPAP atau pemeriksaan sampel awal). Siapkan hasil pengukuran, data material, dan laporan uji.']),
        ch('partners',
          ['Supply-chain questionnaires', 'Large German buyers may send questions on human rights and environment in the supply chain under the German Supply Chain Act. Answer truthfully and keep evidence.'],
          ['Fragebögen zur Lieferkette', 'Große deutsche Kunden schicken unter Umständen Fragen zu Menschenrechten und Umwelt in der Lieferkette nach dem Lieferkettengesetz. Wahrheitsgemäß antworten und Nachweise aufbewahren.'],
          ['Kuesioner rantai pasok', 'Pembeli besar Jerman bisa mengirim pertanyaan tentang hak asasi manusia dan lingkungan dalam rantai pasok berdasarkan Undang-Undang Rantai Pasok Jerman. Jawab dengan jujur dan simpan buktinya.']),
        ch('lightbulb',
          ['Plan for a long start', 'Qualification can take months before the first serial order. Keep every document and test result ready to share.'],
          ['Mit langem Anlauf planen', 'Die Qualifizierung kann Monate dauern, bevor der erste Serienauftrag kommt. Halten Sie alle Dokumente und Prüfergebnisse bereit.'],
          ['Siapkan waktu awal yang panjang', 'Kualifikasi bisa memakan waktu berbulan-bulan sebelum pesanan rutin pertama. Siapkan semua dokumen dan hasil uji untuk dibagikan.'])
      ]
    },
    {
      id: 'i3', thumb: 'frankfurt', kind: 'culture', series: 'id_de', minutes: 3, sources: ['culture'],
      title: { en: 'German business culture: time, contracts, feedback', de: 'Deutsche Geschäftskultur: Zeit, Verträge, Rückmeldung', id: 'Budaya bisnis Jerman: waktu, kontrak, umpan balik' },
      desc: { en: 'How German partners plan, decide and give feedback.', de: 'Wie deutsche Partner planen, entscheiden und Rückmeldung geben.', id: 'Cara mitra Jerman merencanakan, memutuskan, dan memberi umpan balik.' },
      chapters: [
        ch('calendar',
          ['Punctual and planned', 'Agendas are sent ahead, meetings start on time and plans are fixed weeks in advance. Confirm times in writing, with both time zones.'],
          ['Pünktlich und geplant', 'Agenden werden vorab verschickt, Meetings beginnen pünktlich, Pläne stehen Wochen vorher. Zeiten schriftlich bestätigen, mit beiden Zeitzonen.'],
          ['Tepat waktu dan terencana', 'Agenda dikirim sebelumnya, rapat dimulai tepat waktu, dan rencana ditetapkan berminggu-minggu sebelumnya. Konfirmasi waktu secara tertulis, dengan kedua zona waktu.']),
        ch('culture',
          ['Direct feedback', 'A clear “no” or a critical remark about the product is not meant personally. It is a signal of what to improve.'],
          ['Direkte Rückmeldung', 'Ein klares „Nein“ oder Kritik am Produkt ist nicht persönlich gemeint. Es zeigt, was zu verbessern ist.'],
          ['Umpan balik langsung', '“Tidak” yang jelas atau kritik terhadap produk tidak dimaksudkan secara pribadi. Itu tanda apa yang perlu diperbaiki.']),
        ch('readiness',
          ['Evidence counts', 'German partners expect written evidence: certificates, data sheets, sources. Missing proof can stop the process.'],
          ['Nachweise zählen', 'Deutsche Partner erwarten schriftliche Nachweise: Zertifikate, Datenblätter, Quellen. Fehlende Belege können den Prozess stoppen.'],
          ['Bukti itu penting', 'Mitra Jerman mengharapkan bukti tertulis: sertifikat, lembar data, sumber. Bukti yang kurang bisa menghentikan proses.']),
        ch('lightbulb',
          ['First offer close to final', 'The first offer is usually close to the final price. Long bargaining can look unprofessional; explain your price with facts.'],
          ['Erstes Angebot nah am Endpreis', 'Das erste Angebot liegt meist nah am Endpreis. Langes Feilschen kann unprofessionell wirken; begründen Sie Ihren Preis mit Fakten.'],
          ['Penawaran pertama mendekati final', 'Penawaran pertama biasanya mendekati harga akhir. Tawar-menawar yang lama bisa terlihat tidak profesional; jelaskan harga Anda dengan fakta.'])
      ]
    },
    {
      id: 'i4', thumb: 'frankfurt', kind: 'explainer', series: 'id_de', minutes: 3, sources: ['automechanika', 'kemendag'],
      title: { en: 'Automechanika Frankfurt and the follow-up', de: 'Automechanika Frankfurt und die Nachbereitung', id: 'Automechanika Frankfurt dan tindak lanjutnya' },
      desc: { en: 'Prepare a German trade fair visit and turn contacts into meetings.', de: 'Einen Messebesuch in Deutschland vorbereiten und Kontakte in Termine verwandeln.', id: 'Siapkan kunjungan pameran di Jerman dan ubah kontak menjadi pertemuan.' },
      chapters: [
        ch('calendar',
          ['Next edition', 'Automechanika Frankfurt takes place from 5 to 9 September 2028 (Messe Frankfurt). Plan the trip, visa and meetings many months ahead.'],
          ['Nächste Ausgabe', 'Die Automechanika Frankfurt findet vom 5. bis 9. September 2028 statt (Messe Frankfurt). Reise, Visum und Termine viele Monate vorher planen.'],
          ['Edisi berikutnya', 'Automechanika Frankfurt berlangsung 5–9 September 2028 (Messe Frankfurt). Rencanakan perjalanan, visa, dan pertemuan berbulan-bulan sebelumnya.']),
        ch('meetings',
          ['Book meetings before you fly', 'Write to buyers weeks before the fair with a short product sheet and ask for a fixed time slot at their stand.'],
          ['Termine vor dem Abflug buchen', 'Schreiben Sie Kunden Wochen vor der Messe mit einem kurzen Produktblatt an und bitten Sie um einen festen Termin am Stand.'],
          ['Pesan pertemuan sebelum berangkat', 'Hubungi pembeli beberapa minggu sebelum pameran dengan lembar produk singkat dan minta jadwal tetap di stan mereka.']),
        ch('readiness',
          ['Bring evidence', 'Bring certificates, test reports and a price list in English. German buyers will ask for documents, not only samples.'],
          ['Nachweise mitbringen', 'Bringen Sie Zertifikate, Prüfberichte und eine Preisliste auf Englisch mit. Deutsche Kunden fragen nach Dokumenten, nicht nur nach Mustern.'],
          ['Bawa bukti', 'Bawa sertifikat, laporan uji, dan daftar harga dalam bahasa Inggris. Pembeli Jerman akan meminta dokumen, bukan hanya sampel.']),
        ch('followup',
          ['Follow up within a week', 'Send each contact a written summary and the agreed next step within a week. For Indonesian export programmes, check kemendag.go.id.'],
          ['Innerhalb einer Woche nachfassen', 'Schicken Sie jedem Kontakt innerhalb einer Woche eine schriftliche Zusammenfassung und den vereinbarten nächsten Schritt. Zu indonesischen Exportprogrammen siehe kemendag.go.id.'],
          ['Tindak lanjut dalam seminggu', 'Kirim ringkasan tertulis dan langkah berikutnya kepada setiap kontak dalam seminggu. Untuk program ekspor pemerintah, cek kemendag.go.id.'])
      ]
    },
    {
      id: 'p1', thumb: 'port_de', kind: 'partnership', series: 'after', minutes: 3, sources: ['runPage', 'beacukai', 'zoll'],
      title: { en: 'Your first shipment, step by step', de: 'Ihre erste Sendung, Schritt für Schritt', id: 'Pengiriman pertama, langkah demi langkah' },
      desc: { en: 'From the trial order to customs clearance, with one checklist per shipment.', de: 'Vom Probeauftrag bis zur Zollabfertigung, mit einer Checkliste pro Sendung.', id: 'Dari pesanan percobaan sampai pengurusan bea cukai, dengan satu daftar periksa per pengiriman.' },
      chapters: [
        ch('partnership',
          ['Start from the trial order', 'Agree quantity, price, payment and delivery terms in writing before you ship. Record the trial order as a milestone.'],
          ['Mit dem Probeauftrag beginnen', 'Menge, Preis, Zahlungs- und Lieferbedingungen vor dem Versand schriftlich vereinbaren. Den Probeauftrag als Meilenstein festhalten.'],
          ['Mulai dari pesanan percobaan', 'Sepakati jumlah, harga, pembayaran, dan syarat pengiriman secara tertulis sebelum mengirim. Catat pesanan percobaan sebagai tahapan.']),
        ch('check',
          ['One checklist per shipment', 'Invoice, packing list, transport document and the 8-digit code are needed every time. Add each shipment in Run the partnership to get its checklist.'],
          ['Eine Checkliste pro Sendung', 'Rechnung, Packliste, Transportdokument und der 8-stellige Code werden jedes Mal gebraucht. Legen Sie jede Sendung in „Partnerschaft führen“ an, um ihre Checkliste zu erhalten.'],
          ['Satu daftar periksa per pengiriman', 'Faktur, daftar kemasan, dokumen pengangkutan, dan kode 8 digit diperlukan setiap kali. Tambahkan setiap pengiriman di Jalankan kemitraan untuk mendapat daftar periksanya.']),
        ch('calendar',
          ['Mind the clearance date', 'For goods into the EU, the clearance date decides the origin rule after 31 December 2026. Enter it for every shipment.'],
          ['Auf das Abfertigungsdatum achten', 'Bei Ware in die EU entscheidet nach dem 31. Dezember 2026 das Abfertigungsdatum über die Ursprungsregel. Für jede Sendung eintragen.'],
          ['Perhatikan tanggal pengurusan', 'Untuk barang ke UE, tanggal pengurusan bea cukai menentukan aturan asal barang setelah 31 Desember 2026. Isi untuk setiap pengiriman.']),
        ch('lightbulb',
          ['Ask your customs broker', 'The checklist prepares you; your customs broker or forwarder files the declaration. TripBridge does not calculate duties.'],
          ['Den Zollagenten fragen', 'Die Checkliste bereitet Sie vor; Ihr Zollagent oder Spediteur gibt die Anmeldung ab. TripBridge berechnet keine Zölle.'],
          ['Tanyakan PPJK Anda', 'Daftar periksa membantu persiapan; PPJK atau forwarder Anda yang menyampaikan deklarasi. TripBridge tidak menghitung bea masuk.'])
      ]
    },
    {
      id: 'p2', thumb: 'brake', kind: 'partnership', series: 'after', minutes: 3, sources: ['runPage'],
      title: { en: 'Handling a quality complaint (8D)', de: 'Eine Reklamation bearbeiten (8D)', id: 'Menangani keluhan kualitas (8D)' },
      desc: { en: 'Problem, cause, fix, prevention: the order German buyers expect.', de: 'Problem, Ursache, Abhilfe, Vorbeugung: die Reihenfolge, die deutsche Kunden erwarten.', id: 'Masalah, penyebab, perbaikan, pencegahan: urutan yang diharapkan pembeli Jerman.' },
      chapters: [
        ch('readiness',
          ['Describe with facts', 'Part, quantity, where it was found. Example: 40 brake pads with noise at the incoming inspection.'],
          ['Mit Fakten beschreiben', 'Teil, Menge, Fundort. Beispiel: 40 Bremsbeläge mit Geräusch bei der Eingangsprüfung.'],
          ['Jelaskan dengan fakta', 'Suku cadang, jumlah, tempat ditemukan. Contoh: 40 kampas rem berbunyi saat pemeriksaan penerimaan.']),
        ch('lightbulb',
          ['Find the cause', 'Ask why until you reach the real cause, for example a wrong curing time in one batch. Share it openly; hiding it costs trust.'],
          ['Die Ursache finden', 'Fragen Sie nach dem Warum, bis Sie die echte Ursache finden, zum Beispiel eine falsche Aushärtezeit in einer Charge. Offen teilen; Verschweigen kostet Vertrauen.'],
          ['Temukan penyebabnya', 'Tanyakan “mengapa” sampai menemukan penyebab sebenarnya, misalnya waktu curing yang salah di satu batch. Sampaikan secara terbuka; menutupi akan merusak kepercayaan.']),
        ch('check',
          ['Fix and prevent', 'First fix the affected parts, then change the process so it does not happen again, for example an extra test before packing.'],
          ['Abhelfen und vorbeugen', 'Zuerst die betroffenen Teile in Ordnung bringen, dann den Prozess ändern, damit es nicht wieder passiert, zum Beispiel ein zusätzlicher Test vor dem Verpacken.'],
          ['Perbaiki dan cegah', 'Perbaiki dulu suku cadang yang terdampak, lalu ubah prosesnya agar tidak terulang, misalnya tes tambahan sebelum pengemasan.']),
        ch('partnership',
          ['Close it together', 'Close the complaint only when both sides agree on the fix and the prevention. Record it in the Quality tab.'],
          ['Gemeinsam abschließen', 'Die Reklamation erst schließen, wenn beide Seiten Abhilfe und Vorbeugung vereinbart haben. Im Tab Qualität festhalten.'],
          ['Tutup bersama', 'Tutup keluhan hanya jika kedua pihak sepakat tentang perbaikan dan pencegahan. Catat di tab Kualitas.'])
      ]
    },
    {
      id: 'p3', thumb: 'warehouse', kind: 'partnership', series: 'after', minutes: 3, sources: ['runPage'],
      title: { en: 'The yearly partner review', de: 'Das Jahresgespräch mit dem Partner', id: 'Tinjauan tahunan bersama mitra' },
      desc: { en: 'Volumes, quality and terms: keep the partnership healthy every year.', de: 'Mengen, Qualität und Konditionen: die Partnerschaft jedes Jahr gesund halten.', id: 'Volume, kualitas, dan syarat: jaga kemitraan tetap sehat setiap tahun.' },
      chapters: [
        ch('market',
          ['Look back at volumes', 'Compare ordered and delivered quantities, lead times and missed dates over the year.'],
          ['Mengen zurückblicken', 'Bestellte und gelieferte Mengen, Lieferzeiten und verpasste Termine über das Jahr vergleichen.'],
          ['Tinjau volume', 'Bandingkan jumlah yang dipesan dan dikirim, waktu tunggu, dan tanggal yang terlewat selama setahun.']),
        ch('readiness',
          ['Quality and documents', 'Review closed and open complaints, and renew certificates before they expire.'],
          ['Qualität und Dokumente', 'Geschlossene und offene Reklamationen durchgehen und Zertifikate vor Ablauf erneuern.'],
          ['Kualitas dan dokumen', 'Tinjau keluhan yang sudah ditutup dan yang masih terbuka, dan perbarui sertifikat sebelum berakhir.']),
        ch('followup',
          ['Terms for next year', 'Agree prices, quantities and any changes in writing. Record each term in Follow-up.'],
          ['Konditionen fürs nächste Jahr', 'Preise, Mengen und Änderungen schriftlich vereinbaren. Jede Bedingung in der Nachverfolgung festhalten.'],
          ['Syarat untuk tahun depan', 'Sepakati harga, jumlah, dan perubahan secara tertulis. Catat setiap syarat di Tindak lanjut.']),
        ch('partners',
          ['Meet in person', 'A yearly visit keeps the relationship strong, which matters especially to Indonesian partners. Plan it around holidays and fairs.'],
          ['Persönlich treffen', 'Ein jährlicher Besuch stärkt die Beziehung, was gerade indonesischen Partnern wichtig ist. Rund um Feiertage und Messen planen.'],
          ['Bertemu langsung', 'Kunjungan tahunan menjaga hubungan tetap kuat, yang sangat penting bagi mitra Indonesia. Rencanakan dengan memperhatikan hari libur dan pameran.'])
      ]
    },
    {
      id: 'p4', thumb: 'ketupat', kind: 'partnership', series: 'after', minutes: 3, sources: ['skb2027', 'runPage'],
      title: { en: 'Planning orders around Lebaran and German holidays', de: 'Aufträge rund um Lebaran und deutsche Feiertage planen', id: 'Merencanakan pesanan seputar Lebaran dan libur Jerman' },
      desc: { en: 'Use the calendar of both countries to avoid late deliveries.', de: 'Den Kalender beider Länder nutzen, um Verspätungen zu vermeiden.', id: 'Gunakan kalender kedua negara untuk menghindari keterlambatan.' },
      chapters: [
        ch('calendar',
          ['Lebaran 2027', 'National holidays on 10–11 March and collective leave on 9, 12 and 15 March 2027 (SKB 2027). With Nyepi on 8 March and the weekends, many companies stop from 6 to 15 March.'],
          ['Lebaran 2027', 'Nationale Feiertage am 10. und 11. März, kollektive Urlaubstage am 9., 12. und 15. März 2027 (SKB 2027). Mit Nyepi am 8. März und den Wochenenden pausieren viele Unternehmen vom 6. bis 15. März.'],
          ['Lebaran 2027', 'Libur nasional 10–11 Maret dan cuti bersama 9, 12, dan 15 Maret 2027 (SKB 2027). Dengan Nyepi pada 8 Maret dan akhir pekan, banyak perusahaan libur dari 6 sampai 15 Maret.']),
        ch('itinerary',
          ['German holidays', 'Easter (Good Friday and Easter Monday) and the days around Christmas are quiet in German companies. Avoid deadlines there.'],
          ['Deutsche Feiertage', 'Ostern (Karfreitag und Ostermontag) und die Tage um Weihnachten sind in deutschen Unternehmen ruhig. Dort keine Fristen setzen.'],
          ['Libur Jerman', 'Paskah (Jumat Agung dan Senin Paskah) dan hari-hari sekitar Natal biasanya sepi di perusahaan Jerman. Hindari tenggat pada waktu itu.']),
        ch('check',
          ['Order earlier', 'Place orders for the weeks around Lebaran well before Ramadan starts, and agree buffer stock if needed.'],
          ['Früher bestellen', 'Aufträge für die Wochen um Lebaran deutlich vor Beginn des Ramadan platzieren und bei Bedarf einen Sicherheitsbestand vereinbaren.'],
          ['Pesan lebih awal', 'Lakukan pemesanan untuk minggu-minggu sekitar Lebaran jauh sebelum Ramadan dimulai, dan sepakati stok cadangan bila perlu.']),
        ch('partnership',
          ['Use the alerts', 'Run the partnership warns you six weeks before Lebaran and lists both countries’ dates in the Calendar tab.'],
          ['Die Warnungen nutzen', '„Partnerschaft führen“ warnt sechs Wochen vor Lebaran und zeigt die Termine beider Länder im Tab Kalender.'],
          ['Gunakan peringatan', 'Jalankan kemitraan memberi peringatan enam minggu sebelum Lebaran dan menampilkan tanggal kedua negara di tab Kalender.'])
      ]
    }
  ];

  /* ——— Step 2: document explainers (3 chapters; facts only from the trade-data.js record named in `req`) ——— */
  const docDesc = (en, de, id) => ({ en: en + ' In 3 chapters.', de: de + ' In 3 Kapiteln.', id: id + ' Dalam 3 bab.' });
  const DOC_COURSES = [
    {
      id: 'e1', req: 'id_nib_api', badge: 'NIB', thumb: 'port_id', kind: 'doc', series: 'de_id', minutes: 2, sources: ['oss', 'beacukai'],
      title: { en: 'NIB and KBLI: can your partner import at all?', de: 'NIB und KBLI: Darf Ihr Partner überhaupt einführen?', id: 'NIB dan KBLI: bisakah mitra Anda mengimpor?' },
      desc: docDesc('The Indonesian business ID and its activity codes.', 'Die indonesische Unternehmenskennung und ihre Tätigkeitscodes.', 'Nomor induk berusaha dan kode kegiatannya.'),
      chapters: [
        ch('clipboard-list',
          ['What it is', 'NIB is Indonesia’s single business ID, issued through the OSS system. The KBLI activities registered with it show which business the company may carry out.'],
          ['Was es ist', 'Die NIB ist die einheitliche indonesische Unternehmenskennung aus dem OSS-System. Die dazu registrierten KBLI-Tätigkeiten zeigen, welches Geschäft das Unternehmen betreiben darf.'],
          ['Apa itu', 'NIB adalah nomor induk berusaha tunggal di Indonesia yang diterbitkan lewat sistem OSS. Kegiatan KBLI yang terdaftar menunjukkan usaha apa yang boleh dijalankan perusahaan.']),
        ch('partners',
          ['Who needs it', 'The Indonesian importer of record, before the first commercial import. The German exporter does not apply for it, but should see it.'],
          ['Wer sie braucht', 'Der indonesische Importeur (importer of record), vor der ersten kommerziellen Einfuhr. Der deutsche Exporteur beantragt sie nicht, sollte sie aber sehen.'],
          ['Siapa yang memerlukannya', 'Importir Indonesia yang tercatat (importer of record), sebelum impor komersial pertama. Eksportir Jerman tidak mengurusnya, tetapi sebaiknya melihat buktinya.']),
        ch('lightbulb',
          ['If it is missing', 'Without a valid NIB and matching KBLI activities, the partner cannot normally act as importer of record. Still to check: does the NIB/KBLI cover importing these parts for resale or own use?'],
          ['Wenn sie fehlt', 'Ohne gültige NIB und passende KBLI-Tätigkeiten kann der Partner in der Regel nicht als Importeur auftreten. Noch zu prüfen: Deckt die NIB/KBLI die Einfuhr dieser Teile zum Weiterverkauf oder Eigenbedarf ab?'],
          ['Jika tidak ada', 'Tanpa NIB yang sah dan kegiatan KBLI yang sesuai, mitra biasanya tidak dapat bertindak sebagai importir tercatat. Masih perlu dicek: apakah NIB/KBLI mencakup impor suku cadang ini untuk dijual kembali atau dipakai sendiri?'])
      ]
    },
    {
      id: 'e2', req: 'id_api', badge: 'API', thumb: 'jakarta', kind: 'doc', series: 'de_id', minutes: 2, sources: ['oss', 'beacukai'],
      title: { en: 'API-U or API-P: the importer ID', de: 'API-U oder API-P: die Importeurkennung', id: 'API-U atau API-P: angka pengenal importir' },
      desc: docDesc('Which importer ID fits resale or production.', 'Welche Importeurkennung zu Weiterverkauf oder Produktion passt.', 'Angka pengenal importir mana yang cocok untuk dijual kembali atau produksi.'),
      chapters: [
        ch('clipboard-list',
          ['What it is', 'API identifies the Indonesian party allowed to import. API-U typically covers general trading and resale; API-P is tied to imports for own production.'],
          ['Was es ist', 'Die API kennzeichnet die indonesische Partei, die einführen darf. API-U deckt in der Regel Handel und Weiterverkauf ab, API-P die Einfuhr für die eigene Produktion.'],
          ['Apa itu', 'API menandai pihak Indonesia yang berwenang mengimpor. API-U biasanya untuk perdagangan umum dan dijual kembali; API-P untuk impor bagi produksi sendiri.']),
        ch('partners',
          ['Who needs it', 'The Indonesian importer of record. The type must match the business model: a distributor reselling the parts, or a factory using them. TripBridge does not choose the type for you.'],
          ['Wer sie braucht', 'Der indonesische Importeur. Die Art muss zum Geschäftsmodell passen: ein Händler, der die Teile weiterverkauft, oder ein Werk, das sie verbaut. TripBridge wählt die Art nicht für Sie aus.'],
          ['Siapa yang memerlukannya', 'Importir Indonesia yang tercatat. Jenisnya harus sesuai model bisnis: distributor yang menjual kembali suku cadang, atau pabrik yang memakainya. TripBridge tidak memilihkan jenisnya.']),
        ch('lightbulb',
          ['If it is wrong or missing', 'A wrong or missing importer ID blocks clearance, even when the goods themselves are not restricted. Still to check: is API-U or API-P needed for this flow, and is it active?'],
          ['Wenn sie falsch ist oder fehlt', 'Eine falsche oder fehlende Importeurkennung blockiert die Abfertigung, auch wenn die Ware selbst nicht beschränkt ist. Noch zu prüfen: Wird API-U oder API-P gebraucht, und ist sie aktiv?'],
          ['Jika salah atau tidak ada', 'API yang salah atau tidak ada menghambat pengurusan bea cukai, meskipun barangnya sendiri tidak dibatasi. Masih perlu dicek: perlu API-U atau API-P untuk alur ini, dan apakah masih aktif?'])
      ]
    },
    {
      id: 'e3', req: 'id_btki', badge: 'BTKI', thumb: 'port_id', kind: 'doc', series: 'de_id', minutes: 2, sources: ['insw', 'beacukai'],
      title: { en: 'BTKI: the 8-digit code that decides the rest', de: 'BTKI: der 8-stellige Code, der den Rest bestimmt', id: 'BTKI: kode 8 digit yang menentukan semuanya' },
      desc: docDesc('Why six digits are not enough for Indonesia.', 'Warum sechs Stellen für Indonesien nicht reichen.', 'Mengapa enam digit tidak cukup untuk Indonesia.'),
      chapters: [
        ch('clipboard-list',
          ['What it is', 'BTKI is Indonesia’s goods classification. It is used to look up duties, Lartas (import restrictions) and other import measures for a product.'],
          ['Was es ist', 'BTKI ist die indonesische Warenklassifikation. Mit ihr werden Zölle, Lartas (Einfuhrbeschränkungen) und andere Einfuhrmaßnahmen für ein Produkt ermittelt.'],
          ['Apa itu', 'BTKI adalah klasifikasi barang Indonesia. Dipakai untuk mencari bea masuk, Lartas (larangan dan pembatasan), dan ketentuan impor lain untuk suatu produk.']),
        ch('partners',
          ['Who sets it', 'The Indonesian importer and their customs broker, during classification research and before anyone quotes a landed cost or books the shipment.'],
          ['Wer ihn festlegt', 'Der indonesische Importeur mit seinem Zollagenten, bei der Klassifizierung und bevor jemand Einstandskosten nennt oder die Sendung bucht.'],
          ['Siapa yang menentukannya', 'Importir Indonesia bersama PPJK-nya, saat riset klasifikasi dan sebelum ada yang memberi harga sampai tujuan atau memesan pengiriman.']),
        ch('lightbulb',
          ['If you only have 6 digits', 'A 6-digit HS code from research is not enough: PI, LS, SNI and duty depend on the verified 8-digit BTKI line. Still to check: which 8-digit line will the broker use for this exact part? Look it up in INSW/INTR.'],
          ['Wenn Sie nur 6 Stellen haben', 'Ein 6-stelliger HS-Code aus der Recherche reicht nicht: PI, LS, SNI und Zoll hängen von der geprüften 8-stelligen BTKI-Position ab. Noch zu prüfen: Welche 8-stellige Position nutzt der Zollagent für genau dieses Teil? Nachschlagen in INSW/INTR.'],
          ['Jika baru punya 6 digit', 'Kode HS 6 digit dari riset tidak cukup: PI, LS, SNI, dan bea masuk bergantung pada pos BTKI 8 digit yang sudah diverifikasi. Masih perlu dicek: pos 8 digit mana yang dipakai PPJK untuk suku cadang ini? Cari di INSW/INTR.'])
      ]
    },
    {
      id: 'e4', req: 'id_pi', badge: 'PI', thumb: 'port_id', kind: 'doc', series: 'de_id', minutes: 2, sources: ['insw'],
      title: { en: 'PI import approval: only for some codes', de: 'PI-Einfuhrgenehmigung: nur für manche Codes', id: 'Persetujuan Impor (PI): hanya untuk kode tertentu' },
      desc: docDesc('When an import approval is needed, and when not.', 'Wann eine Einfuhrgenehmigung nötig ist und wann nicht.', 'Kapan persetujuan impor diperlukan dan kapan tidak.'),
      chapters: [
        ch('clipboard-list',
          ['What it is', 'PI (Persetujuan Impor) is an import approval for certain regulated products entering Indonesia, when their BTKI line is restricted. It is not needed for every automotive part.'],
          ['Was es ist', 'PI (Persetujuan Impor) ist eine Einfuhrgenehmigung für bestimmte regulierte Produkte, wenn ihre BTKI-Position beschränkt ist. Sie wird nicht für jedes Kfz-Teil gebraucht.'],
          ['Apa itu', 'PI (Persetujuan Impor) adalah izin impor untuk produk tertentu yang diatur, jika pos BTKI-nya dibatasi. Tidak diperlukan untuk semua suku cadang otomotif.']),
        ch('partners',
          ['Who gets it', 'The Indonesian importer, and only when the verified BTKI is listed as needing PI under the current Lartas rules.'],
          ['Wer sie beantragt', 'Der indonesische Importeur, und nur wenn die geprüfte BTKI-Position nach den aktuellen Lartas-Regeln eine PI verlangt.'],
          ['Siapa yang mengurusnya', 'Importir Indonesia, dan hanya jika pos BTKI yang diverifikasi tercantum wajib PI menurut aturan Lartas yang berlaku.']),
        ch('lightbulb',
          ['If it is needed and missing', 'Goods can be held or refused at the border. Still to check: does the verified BTKI for this part currently require PI? Check the code in INSW before you ship.'],
          ['Wenn sie nötig ist und fehlt', 'Die Ware kann an der Grenze festgehalten oder zurückgewiesen werden. Noch zu prüfen: Verlangt die geprüfte BTKI-Position für dieses Teil derzeit eine PI? Den Code vor dem Versand in INSW prüfen.'],
          ['Jika diperlukan tetapi tidak ada', 'Barang bisa ditahan atau ditolak di perbatasan. Masih perlu dicek: apakah pos BTKI untuk suku cadang ini saat ini wajib PI? Cek kodenya di INSW sebelum pengiriman.'])
      ]
    },
    {
      id: 'e5', req: 'id_ls', badge: 'LS', thumb: 'warehouse', kind: 'doc', series: 'de_id', minutes: 2, sources: ['insw'],
      title: { en: 'LS surveyor report: when it applies', de: 'LS-Surveyor-Bericht: wann er gilt', id: 'Laporan Surveyor (LS): kapan berlaku' },
      desc: docDesc('The inspection report some restricted goods need.', 'Der Prüfbericht, den manche beschränkte Waren brauchen.', 'Laporan pemeriksaan yang diperlukan sebagian barang yang dibatasi.'),
      chapters: [
        ch('clipboard-list',
          ['What it is', 'LS (Laporan Surveyor) is a surveyor report that may be required before or for the clearance of restricted goods into Indonesia.'],
          ['Was es ist', 'LS (Laporan Surveyor) ist ein Surveyor-Bericht, der vor oder für die Abfertigung beschränkter Waren in Indonesien verlangt werden kann.'],
          ['Apa itu', 'LS (Laporan Surveyor) adalah laporan surveyor yang dapat diwajibkan sebelum atau untuk pengurusan barang yang dibatasi masuk ke Indonesia.']),
        ch('partners',
          ['Who arranges it', 'The Indonesian importer with an appointed surveyor, only when the Lartas rules for the verified BTKI demand it. It is never universal for filters, brakes or shock absorbers.'],
          ['Wer ihn veranlasst', 'Der indonesische Importeur mit einem beauftragten Surveyor, und nur wenn die Lartas-Regeln für die geprüfte BTKI-Position es verlangen. Er gilt nie pauschal für Filter, Bremsen oder Stoßdämpfer.'],
          ['Siapa yang mengurusnya', 'Importir Indonesia bersama surveyor yang ditunjuk, hanya jika aturan Lartas untuk pos BTKI yang diverifikasi mewajibkannya. Tidak pernah berlaku umum untuk filter, rem, atau peredam kejut.']),
        ch('lightbulb',
          ['If it is needed and missing', 'Where LS is required, shipping without it creates a clearance risk. Still to check: is LS required for this exact BTKI before dispatch?'],
          ['Wenn er nötig ist und fehlt', 'Wo LS verlangt wird, ist ein Versand ohne ihn ein Abfertigungsrisiko. Noch zu prüfen: Ist LS für genau diese BTKI-Position vor dem Versand nötig?'],
          ['Jika diperlukan tetapi tidak ada', 'Jika LS diwajibkan, mengirim tanpa LS berisiko saat pengurusan bea cukai. Masih perlu dicek: apakah LS wajib untuk pos BTKI ini sebelum pengiriman?'])
      ]
    },
    {
      id: 'e6', req: 'id_sni', badge: 'SNI', thumb: 'brake', kind: 'doc', series: 'de_id', minutes: 2, sources: ['insw'],
      title: { en: 'SNI: never automatic', de: 'SNI: nie automatisch', id: 'SNI: tidak pernah otomatis' },
      desc: docDesc('Indonesia’s national standard and when certification is mandatory.', 'Die indonesische Norm und wann eine Zertifizierung Pflicht ist.', 'Standar Nasional Indonesia dan kapan sertifikasi wajib.'),
      chapters: [
        ch('clipboard-list',
          ['What it is', 'SNI is Indonesia’s national standards system. Some products need mandatory certification (SNI Wajib); many do not.'],
          ['Was es ist', 'SNI ist das indonesische Normensystem. Manche Produkte brauchen eine verpflichtende Zertifizierung (SNI Wajib), viele nicht.'],
          ['Apa itu', 'SNI adalah sistem standar nasional Indonesia. Sebagian produk wajib bersertifikat (SNI Wajib); banyak yang tidak.']),
        ch('partners',
          ['Who is responsible', 'The manufacturer or the importer, as applicable, and only when the product or its BTKI is listed under mandatory SNI. SNI is not automatic: do not assume it for brake pads or filters.'],
          ['Wer verantwortlich ist', 'Hersteller oder Importeur, je nach Fall, und nur wenn das Produkt oder seine BTKI-Position unter verpflichtender SNI gelistet ist. SNI ist nicht automatisch: nicht pauschal für Bremsbeläge oder Filter annehmen.'],
          ['Siapa yang bertanggung jawab', 'Produsen atau importir, sesuai kasusnya, dan hanya jika produk atau pos BTKI-nya tercantum dalam SNI wajib. SNI tidak otomatis: jangan anggap berlaku untuk kampas rem atau filter.']),
        ch('lightbulb',
          ['If it applies and is missing', 'If mandatory SNI applies, uncertified goods face market or clearance barriers. Still to check: is this part under mandatory SNI for its intended use in Indonesia?'],
          ['Wenn sie gilt und fehlt', 'Gilt eine SNI-Pflicht, stoßen unzertifizierte Waren auf Markt- oder Abfertigungshürden. Noch zu prüfen: Fällt dieses Teil für den geplanten Einsatz in Indonesien unter die SNI-Pflicht?'],
          ['Jika berlaku tetapi tidak ada', 'Jika SNI wajib berlaku, barang tanpa sertifikat menghadapi hambatan pasar atau bea cukai. Masih perlu dicek: apakah suku cadang ini termasuk SNI wajib untuk penggunaannya di Indonesia?'])
      ]
    },
    {
      id: 'u1', req: 'de_cn_taric', badge: 'CN', thumb: 'port_de', kind: 'doc', series: 'id_de', minutes: 2, sources: ['a2m', 'zoll'],
      title: { en: 'CN and TARIC: the EU goods code', de: 'KN und TARIC: der EU-Warencode', id: 'CN dan TARIC: kode barang UE' },
      desc: docDesc('Why the 6-digit heading is not enough for the EU.', 'Warum die 6-stellige Position für die EU nicht reicht.', 'Mengapa pos 6 digit tidak cukup untuk UE.'),
      chapters: [
        ch('clipboard-list',
          ['What it is', 'CN is the EU’s goods code. TARIC adds the EU measures for that code, which can add duties, restrictions or document codes. In Germany the full 11-digit customs tariff number (Zolltarifnummer) is verified before clearance.'],
          ['Was es ist', 'Die KN ist der Warencode der EU. TARIC ergänzt die EU-Maßnahmen zu diesem Code, die Zölle, Beschränkungen oder Unterlagencodes hinzufügen können. In Deutschland wird vor der Abfertigung die vollständige 11-stellige Zolltarifnummer geprüft.'],
          ['Apa itu', 'CN adalah kode barang UE. TARIC menambahkan ketentuan UE untuk kode itu, yang bisa menambah bea masuk, pembatasan, atau kode dokumen. Di Jerman, nomor tarif bea cukai lengkap 11 digit (Zolltarifnummer) diverifikasi sebelum pengurusan.']),
        ch('partners',
          ['Who sets it', 'The EU importer and their customs broker, during classification research and before anyone quotes a duty.'],
          ['Wer ihn festlegt', 'Der EU-Importeur mit seinem Zollagenten, bei der Klassifizierung und bevor jemand einen Zollsatz nennt.'],
          ['Siapa yang menentukannya', 'Importir UE bersama agen bea cukainya, saat riset klasifikasi dan sebelum ada yang menyebut bea masuk.']),
        ch('lightbulb',
          ['If you only have 6 digits', 'Duty, VAT treatment and product measures depend on the verified CN/TARIC line, not on the 6-digit research heading. Still to check: what is the verified code for this exact part? Look it up on Access2Markets.'],
          ['Wenn Sie nur 6 Stellen haben', 'Zoll, Umsatzsteuerbehandlung und Produktmaßnahmen hängen von der geprüften KN/TARIC-Position ab, nicht von der 6-stelligen Rechercheposition. Noch zu prüfen: Wie lautet der geprüfte Code für genau dieses Teil? Nachschlagen in Access2Markets.'],
          ['Jika baru punya 6 digit', 'Bea masuk, perlakuan PPN, dan ketentuan produk bergantung pada pos CN/TARIC yang diverifikasi, bukan pos riset 6 digit. Masih perlu dicek: apa kode terverifikasi untuk suku cadang ini? Cari di Access2Markets.'])
      ]
    },
    {
      id: 'u2', req: 'de_eori', badge: 'EORI', thumb: 'port_de', kind: 'doc', series: 'id_de', minutes: 2, sources: ['zoll', 'eoriEu'],
      title: { en: 'EORI: the EU customs number', de: 'EORI: die EU-Zollnummer', id: 'EORI: nomor bea cukai UE' },
      desc: docDesc('Which EU party needs it for your shipment.', 'Welche EU-Partei sie für Ihre Sendung braucht.', 'Pihak UE mana yang memerlukannya untuk pengiriman Anda.'),
      chapters: [
        ch('clipboard-list',
          ['What it is', 'EORI is a unique EU identification number for economic operators that deal with customs.'],
          ['Was es ist', 'Die EORI-Nummer ist eine eindeutige EU-Kennung für Wirtschaftsbeteiligte, die mit dem Zoll zu tun haben.'],
          ['Apa itu', 'EORI adalah nomor identitas unik UE untuk pelaku usaha yang berurusan dengan bea cukai.']),
        ch('partners',
          ['Who needs it', 'The EU party acting in customs, before it acts as importer or exporter of record. Ask your partner which EU party holds it.'],
          ['Wer sie braucht', 'Die EU-Partei, die gegenüber dem Zoll handelt, bevor sie als Importeur oder Exporteur auftritt. Fragen Sie Ihren Partner, welche EU-Partei sie hat.'],
          ['Siapa yang memerlukannya', 'Pihak UE yang berurusan dengan bea cukai, sebelum bertindak sebagai importir atau eksportir tercatat. Tanyakan kepada mitra pihak UE mana yang memegangnya.']),
        ch('lightbulb',
          ['If it is missing', 'EU import and export filings generally need an EORI for the responsible operator. Still to check: which EU party holds the EORI for this import?'],
          ['Wenn sie fehlt', 'EU-Zollanmeldungen für Ein- und Ausfuhr brauchen in der Regel eine EORI des verantwortlichen Beteiligten. Noch zu prüfen: Welche EU-Partei hat die EORI für diese Einfuhr?'],
          ['Jika tidak ada', 'Pemberitahuan impor dan ekspor di UE umumnya memerlukan EORI pihak yang bertanggung jawab. Masih perlu dicek: pihak UE mana yang memegang EORI untuk impor ini?'])
      ]
    },
    {
      id: 'u3', req: 'de_customs_declaration', badge: 'ATLAS', thumb: 'port_de', kind: 'doc', series: 'id_de', minutes: 2, sources: ['zoll'],
      title: { en: 'The EU import declaration: who files it', de: 'Die EU-Einfuhranmeldung: wer sie abgibt', id: 'Pemberitahuan impor UE: siapa yang mengajukan' },
      desc: docDesc('How goods are released into the EU.', 'Wie Ware in der EU freigegeben wird.', 'Bagaimana barang dilepas masuk ke UE.'),
      chapters: [
        ch('clipboard-list',
          ['What it is', 'The electronic import declaration clears goods into the EU and Germany. In Germany this is done through the customs system ATLAS.'],
          ['Was es ist', 'Die elektronische Einfuhranmeldung fertigt Ware in die EU und nach Deutschland ab. In Deutschland läuft sie über das Zollsystem ATLAS.'],
          ['Apa itu', 'Pemberitahuan impor elektronik mengurus masuknya barang ke UE dan Jerman. Di Jerman, ini dilakukan lewat sistem bea cukai ATLAS.']),
        ch('partners',
          ['Who files it', 'The EU importer of record or their customs representative, when the shipment is cleared. It is not “missing” while the shipment is still being planned.'],
          ['Wer sie abgibt', 'Der EU-Importeur oder sein Zollvertreter, bei der Abfertigung der Sendung. Solange die Sendung noch geplant wird, „fehlt“ sie nicht.'],
          ['Siapa yang mengajukannya', 'Importir UE atau perwakilan bea cukainya, saat pengiriman diurus. Selama pengiriman masih direncanakan, dokumen ini belum dianggap kurang.']),
        ch('lightbulb',
          ['If it is not filed', 'Without a valid import declaration, goods are not released into free circulation. Still to check: who files the declaration, and under which procedure?'],
          ['Wenn sie nicht abgegeben wird', 'Ohne gültige Einfuhranmeldung wird die Ware nicht in den freien Verkehr überführt. Noch zu prüfen: Wer gibt die Anmeldung ab, und in welchem Verfahren?'],
          ['Jika tidak diajukan', 'Tanpa pemberitahuan impor yang sah, barang tidak dilepas ke peredaran bebas. Masih perlu dicek: siapa yang mengajukan, dan dengan prosedur apa?'])
      ]
    },
    {
      id: 'u4', req: 'de_gsp_rex', badge: 'GSP', thumb: 'frankfurt', kind: 'doc', series: 'id_de', minutes: 2, sources: ['gsp', 'gspExit', 'ecCepa'],
      title: { en: 'GSP and REX: until 31 December 2026', de: 'APS und REX: bis 31. Dezember 2026', id: 'GSP dan REX: sampai 31 Desember 2026' },
      desc: docDesc('Preferential origin for Indonesian goods, and what changes on 1 January 2027.', 'Präferenzursprung für indonesische Ware und was sich am 1. Januar 2027 ändert.', 'Asal barang preferensial untuk barang Indonesia dan apa yang berubah pada 1 Januari 2027.'),
      chapters: [
        ch('clipboard-list',
          ['What it is', 'Under the EU GSP, eligible Indonesian goods can claim preferential origin with a statement made through the REX system. It only works if the product qualifies under the origin rules.'],
          ['Was es ist', 'Im EU-APS können berechtigte indonesische Waren Präferenzursprung beanspruchen, mit einer Erklärung über das REX-System. Das gilt nur, wenn das Produkt die Ursprungsregeln erfüllt.'],
          ['Apa itu', 'Dalam GSP UE, barang Indonesia yang memenuhi syarat dapat mengklaim asal preferensial dengan pernyataan melalui sistem REX. Hanya berlaku jika produk memenuhi aturan asal barang.']),
        ch('calendar',
          ['Who is involved, and until when', 'The Indonesian exporter and the EU importer. Only for goods clearing EU customs up to 31 December 2026: from 1 January 2027 Indonesia is no longer in the EU GSP (Regulation (EU) 2025/1951).'],
          ['Wer beteiligt ist und bis wann', 'Der indonesische Exporteur und der EU-Importeur. Nur für Ware, die bis zum 31. Dezember 2026 in der EU abgefertigt wird: Ab dem 1. Januar 2027 ist Indonesien nicht mehr im EU-APS (Verordnung (EU) 2025/1951).'],
          ['Siapa yang terlibat dan sampai kapan', 'Eksportir Indonesia dan importir UE. Hanya untuk barang yang diurus bea cukai UE sampai 31 Desember 2026: mulai 1 Januari 2027 Indonesia tidak lagi termasuk GSP UE (Peraturan (UE) 2025/1951).']),
        ch('lightbulb',
          ['After 31 December 2026', 'A wrong preference claim creates a duty risk, and after the GSP exit no GSP claim is possible. CEPA was signed on 21 November 2026 and applies only once both sides have completed their procedures, and a REX registration does not carry over to CEPA automatically. Still to check: does the product qualify, and on which date will the goods clear EU customs?'],
          ['Nach dem 31. Dezember 2026', 'Ein falscher Präferenzantrag ist ein Zollrisiko, und nach dem APS-Austritt ist kein APS-Antrag mehr möglich. CEPA wurde am 21. November 2026 unterzeichnet und gilt erst, wenn beide Seiten ihre Verfahren abgeschlossen haben, und eine REX-Registrierung gilt nicht automatisch für CEPA weiter. Noch zu prüfen: Erfüllt das Produkt die Regeln, und an welchem Datum wird die Ware in der EU abgefertigt?'],
          ['Setelah 31 Desember 2026', 'Klaim preferensi yang salah berisiko bea masuk, dan setelah keluar dari GSP tidak ada lagi klaim GSP. CEPA ditandatangani pada 21 November 2026 dan baru berlaku setelah kedua pihak menyelesaikan prosedurnya, dan registrasi REX tidak otomatis berlaku untuk CEPA. Masih perlu dicek: apakah produk memenuhi syarat, dan pada tanggal berapa barang diurus bea cukai UE?'])
      ]
    }
  ];

  /* ——— Step 2: partner risk videos (4 chapters; the example in chapter 2 is fictional) ——— */
  const RISK_DESC = {
    en: 'What can go wrong, how it shows up and what to ask your partner. With a fictional example case.',
    de: 'Was schiefgehen kann, wie es sich zeigt und was Sie den Partner fragen. Mit einem fiktiven Beispielfall.',
    id: 'Apa yang bisa salah, bagaimana tandanya, dan apa yang perlu ditanyakan ke mitra. Dengan contoh kasus fiktif.'
  };
  const RISK_COURSES = [
    {
      id: 'r1', thumb: 'port_id', kind: 'risk', series: 'both', minutes: 2, sources: ['readiness', 'oss', 'culture'],
      title: { en: 'Risk: the partner is not registered for this business', de: 'Risiko: Der Partner ist für dieses Geschäft nicht registriert', id: 'Risiko: mitra tidak terdaftar untuk bisnis ini' },
      desc: RISK_DESC,
      chapters: [
        ch('shield-check',
          ['The risk', 'A partner can be a real, friendly company and still not be registered for this business. If its registration does not cover importing or distributing the parts, it cannot normally act as importer of record for them.'],
          ['Das Risiko', 'Ein Partner kann ein echtes, freundliches Unternehmen sein und trotzdem nicht für dieses Geschäft registriert sein. Deckt seine Registrierung die Einfuhr oder den Vertrieb der Teile nicht ab, kann er in der Regel nicht als Importeur der Ware auftreten.'],
          ['Risikonya', 'Mitra bisa saja perusahaan nyata yang ramah, tetapi tidak terdaftar untuk bisnis ini. Jika registrasinya tidak mencakup impor atau distribusi suku cadang, mitra biasanya tidak dapat bertindak sebagai importir tercatat untuk barang tersebut.']),
        ch('partners',
          ['Example case (fictional)', 'The first pallet of brake parts reaches Tanjung Priok. Only then does the broker see that the distributor’s KBLI covers retail, not importing parts for resale. The goods wait while the importer of record is changed.'],
          ['Beispielfall (fiktiv)', 'Die erste Palette Bremsteile erreicht Tanjung Priok. Erst jetzt sieht der Zollagent, dass die KBLI des Händlers den Einzelhandel abdeckt, nicht die Einfuhr von Teilen zum Weiterverkauf. Die Ware wartet, während der Importeur gewechselt wird.'],
          ['Contoh kasus (fiktif)', 'Palet pertama suku cadang rem tiba di Tanjung Priok. Baru saat itu PPJK melihat bahwa KBLI distributor mencakup ritel, bukan impor suku cadang untuk dijual kembali. Barang menunggu sementara importir tercatat diganti.']),
        ch('readiness',
          ['What to ask your partner', 'Ask for the NIB and the KBLI activities that cover this business, and who will be importer of record. If they will import for resale, ask for evidence of the importer status (API-U).'],
          ['Was Sie den Partner fragen', 'Bitten Sie um die NIB und die KBLI-Tätigkeiten für dieses Geschäft und klären Sie, wer Importeur wird. Führt der Partner zum Weiterverkauf ein, bitten Sie um den Nachweis des Importeurstatus (API-U).'],
          ['Yang perlu ditanyakan ke mitra', 'Minta NIB dan kegiatan KBLI yang mencakup bisnis ini, serta siapa yang akan menjadi importir tercatat. Jika mitra mengimpor untuk dijual kembali, minta bukti status importir (API-U).']),
        ch('lightbulb',
          ['If the answer is weak', 'Do not ship yet. Agree in writing who is importer of record, or work with a registered importer. A friendly “yes, no problem” is not evidence; it can also mean “I heard you”. Ask for the document politely and in private.'],
          ['Wenn die Antwort schwach ist', 'Noch nicht versenden. Schriftlich vereinbaren, wer Importeur ist, oder mit einem registrierten Importeur arbeiten. Ein freundliches „Ja, kein Problem“ ist kein Nachweis; es kann auch „Ich habe Sie gehört“ bedeuten. Bitten Sie höflich und unter vier Augen um das Dokument.'],
          ['Jika jawabannya lemah', 'Jangan kirim dulu. Sepakati secara tertulis siapa importir tercatat, atau bekerja dengan importir yang terdaftar. Jawaban ramah "ya, tidak masalah" bukan bukti; bisa juga berarti "saya dengar". Mintalah dokumennya dengan sopan dan secara pribadi.'])
      ]
    },
    {
      id: 'r2', thumb: 'brake', kind: 'risk', series: 'both', minutes: 2, sources: ['readiness'],
      title: { en: 'Risk: the certificate is only on paper', de: 'Risiko: Das Zertifikat gibt es nur auf Papier', id: 'Risiko: sertifikat hanya di atas kertas' },
      desc: RISK_DESC,
      chapters: [
        ch('shield-check',
          ['The risk', 'A certificate on a website is not proof for your product. It can be expired, issued for another site, or cover a different product scope than the parts in question.'],
          ['Das Risiko', 'Ein Zertifikat auf einer Website ist kein Nachweis für Ihr Produkt. Es kann abgelaufen sein, für einen anderen Standort gelten oder einen anderen Produktumfang abdecken als die Teile, um die es geht.'],
          ['Risikonya', 'Sertifikat di situs web bukan bukti untuk produk Anda. Bisa saja sudah kedaluwarsa, untuk lokasi lain, atau mencakup lingkup produk yang berbeda dari suku cadang yang dibahas.']),
        ch('partners',
          ['Example case (fictional)', 'A German buyer asks for IATF 16949. The supplier sends an ISO 9001 certificate that expired last year and says the renewal is “in process”. The buyer’s quality team stops the approval.'],
          ['Beispielfall (fiktiv)', 'Ein deutscher Einkäufer fragt nach IATF 16949. Der Lieferant schickt ein ISO-9001-Zertifikat, das letztes Jahr abgelaufen ist, und sagt, die Verlängerung sei „in Bearbeitung“. Das Qualitätsteam des Einkäufers stoppt die Freigabe.'],
          ['Contoh kasus (fiktif)', 'Pembeli Jerman meminta IATF 16949. Pemasok mengirim sertifikat ISO 9001 yang sudah kedaluwarsa tahun lalu dan mengatakan perpanjangan "sedang diproses". Tim mutu pembeli menghentikan persetujuan.']),
        ch('readiness',
          ['What to ask your partner', 'Ask for the current certificate with its number, scope, site and expiry date, and for test or inspection reports for the exact product. Check the certificate with the body that issued it.'],
          ['Was Sie den Partner fragen', 'Bitten Sie um das aktuelle Zertifikat mit Nummer, Geltungsbereich, Standort und Ablaufdatum sowie um Prüf- oder Inspektionsberichte für genau das Produkt. Das Zertifikat bei der ausstellenden Stelle prüfen.'],
          ['Yang perlu ditanyakan ke mitra', 'Minta sertifikat yang berlaku beserta nomor, lingkup, lokasi, dan tanggal kedaluwarsanya, serta laporan uji atau inspeksi untuk produk yang dimaksud. Cek sertifikat ke lembaga yang menerbitkannya.']),
        ch('lightbulb',
          ['If the answer is weak', 'Treat it as open, not as a no. Agree a date for the renewed certificate, or start with a small trial order and your own incoming inspection. Keep the item open until you have the document.'],
          ['Wenn die Antwort schwach ist', 'Als offen behandeln, nicht als Absage. Einen Termin für das erneuerte Zertifikat vereinbaren oder mit einem kleinen Probeauftrag und eigener Wareneingangsprüfung beginnen. Den Punkt offen lassen, bis das Dokument vorliegt.'],
          ['Jika jawabannya lemah', 'Anggap masih terbuka, bukan penolakan. Sepakati tanggal sertifikat baru, atau mulai dengan pesanan percobaan kecil dan pemeriksaan barang masuk sendiri. Biarkan poin ini terbuka sampai dokumennya ada.'])
      ]
    },
    {
      id: 'r3', thumb: 'warehouse', kind: 'risk', series: 'both', minutes: 2, sources: ['readiness', 'culture'],
      title: { en: 'Risk: the reach is smaller than promised', de: 'Risiko: Die Reichweite ist kleiner als versprochen', id: 'Risiko: jangkauan lebih kecil dari yang dijanjikan' },
      desc: RISK_DESC,
      chapters: [
        ch('shield-check',
          ['The risk', 'A distributor’s network decides how many workshops and dealers your parts reach. Big promises in the first meeting are common; what matters is who actually buys from them today.'],
          ['Das Risiko', 'Das Netz eines Händlers entscheidet, wie viele Werkstätten und Händler Ihre Teile erreichen. Große Versprechen im ersten Gespräch sind üblich; entscheidend ist, wer heute tatsächlich bei ihm kauft.'],
          ['Risikonya', 'Jaringan distributor menentukan berapa banyak bengkel dan dealer yang dijangkau suku cadang Anda. Janji besar di pertemuan pertama itu biasa; yang penting adalah siapa yang benar-benar membeli dari mereka saat ini.']),
        ch('partners',
          ['Example case (fictional)', '“We cover all of Java,” the distributor says. After six months, the sales report shows two workshops in Bekasi and one warehouse that also stores other brands.'],
          ['Beispielfall (fiktiv)', '„Wir decken ganz Java ab“, sagt der Händler. Nach sechs Monaten zeigt der Verkaufsbericht zwei Werkstätten in Bekasi und ein Lager, in dem auch andere Marken liegen.'],
          ['Contoh kasus (fiktif)', '"Kami menjangkau seluruh Jawa," kata distributor. Setelah enam bulan, laporan penjualan hanya menunjukkan dua bengkel di Bekasi dan satu gudang yang juga menyimpan merek lain.']),
        ch('readiness',
          ['What to ask your partner', 'Ask for the regions and customer types they serve today, their warehouse locations, and which automotive brands they already distribute. Ask for one or two customer references you may contact.'],
          ['Was Sie den Partner fragen', 'Fragen Sie nach den Regionen und Kundengruppen, die er heute beliefert, nach Lagerstandorten und den Kfz-Marken, die er schon vertreibt. Bitten Sie um ein bis zwei Kundenreferenzen, die Sie kontaktieren dürfen.'],
          ['Yang perlu ditanyakan ke mitra', 'Tanyakan wilayah dan jenis pelanggan yang dilayani saat ini, lokasi gudang, dan merek otomotif yang sudah didistribusikan. Minta satu atau dua referensi pelanggan yang boleh Anda hubungi.']),
        ch('lightbulb',
          ['If the answer is weak', 'Start with one region instead of exclusivity for the whole country, and agree a review after the first year. Ask open questions in the meeting: a “yes” to “can you cover Java?” says little.'],
          ['Wenn die Antwort schwach ist', 'Mit einer Region beginnen statt mit Exklusivität für das ganze Land, und eine Überprüfung nach dem ersten Jahr vereinbaren. Im Gespräch offene Fragen stellen: Ein „Ja“ auf „Schaffen Sie ganz Java?“ sagt wenig.'],
          ['Jika jawabannya lemah', 'Mulai dengan satu wilayah, bukan eksklusivitas untuk seluruh negeri, dan sepakati peninjauan setelah tahun pertama. Gunakan pertanyaan terbuka dalam pertemuan: jawaban "ya" atas "bisa menjangkau seluruh Jawa?" tidak banyak artinya.'])
      ]
    },
    {
      id: 'r4', thumb: 'ketupat', kind: 'risk', series: 'both', minutes: 2, sources: ['readiness', 'skb2027', 'runPage'],
      title: { en: 'Risk: the supplier cannot deliver on time', de: 'Risiko: Der Lieferant liefert nicht pünktlich', id: 'Risiko: pemasok tidak dapat mengirim tepat waktu' },
      desc: RISK_DESC,
      chapters: [
        ch('shield-check',
          ['The risk', 'A good sample does not prove steady supply. Capacity, lead times, minimum order quantities and export experience decide whether the second and third orders also arrive on time.'],
          ['Das Risiko', 'Ein gutes Muster beweist keine stabile Lieferung. Kapazität, Lieferzeiten, Mindestmengen und Exporterfahrung entscheiden, ob auch der zweite und dritte Auftrag pünktlich ankommen.'],
          ['Risikonya', 'Sampel yang bagus tidak membuktikan pasokan yang stabil. Kapasitas, waktu tunggu, jumlah pesanan minimum, dan pengalaman ekspor menentukan apakah pesanan kedua dan ketiga juga tiba tepat waktu.']),
        ch('partners',
          ['Example case (fictional)', 'The first order arrives on time. The second is planned for March and arrives three weeks late: the factory was closed for the Lebaran holidays, which nobody had put into the plan.'],
          ['Beispielfall (fiktiv)', 'Der erste Auftrag kommt pünktlich. Der zweite ist für März geplant und kommt drei Wochen zu spät: Das Werk war über die Lebaran-Feiertage geschlossen, und niemand hatte das eingeplant.'],
          ['Contoh kasus (fiktif)', 'Pesanan pertama tiba tepat waktu. Pesanan kedua dijadwalkan bulan Maret dan terlambat tiga minggu: pabrik tutup selama libur Lebaran, dan tidak ada yang memasukkannya ke rencana.']),
        ch('readiness',
          ['What to ask your partner', 'Ask for the monthly capacity for this part, the normal lead time from order to shipment, the minimum order quantity, and which customers abroad they already supply. Ask how holidays such as Lebaran affect production.'],
          ['Was Sie den Partner fragen', 'Fragen Sie nach der Monatskapazität für dieses Teil, der üblichen Lieferzeit von Bestellung bis Versand, der Mindestbestellmenge und den Auslandskunden, die schon beliefert werden. Fragen Sie, wie Feiertage wie Lebaran die Produktion beeinflussen.'],
          ['Yang perlu ditanyakan ke mitra', 'Tanyakan kapasitas bulanan untuk suku cadang ini, waktu tunggu normal dari pesanan sampai pengiriman, jumlah pesanan minimum, dan pelanggan luar negeri yang sudah dilayani. Tanyakan bagaimana libur seperti Lebaran memengaruhi produksi.']),
        ch('lightbulb',
          ['If the answer is weak', 'Plan a buffer: order earlier before Lebaran and other holidays, keep a small safety stock, and write the agreed lead times into the purchase order. The calendar in Run the partnership shows the holiday dates.'],
          ['Wenn die Antwort schwach ist', 'Puffer einplanen: vor Lebaran und anderen Feiertagen früher bestellen, einen kleinen Sicherheitsbestand halten und vereinbarte Lieferzeiten in die Bestellung schreiben. Der Kalender unter „Partnerschaft führen“ zeigt die Feiertage.'],
          ['Jika jawabannya lemah', 'Siapkan cadangan: pesan lebih awal sebelum Lebaran dan libur lain, simpan sedikit stok pengaman, dan tulis waktu tunggu yang disepakati di pesanan pembelian. Kalender di "Jalankan kemitraan" menunjukkan tanggal libur.'])
      ]
    },
    {
      id: 'r5', thumb: 'frankfurt', kind: 'risk', series: 'both', minutes: 2, sources: ['readiness', 'culture'],
      title: { en: 'Risk: payment and delivery terms nobody wrote down', de: 'Risiko: Zahlungs- und Lieferbedingungen, die niemand aufgeschrieben hat', id: 'Risiko: syarat pembayaran dan pengiriman yang tidak tertulis' },
      desc: RISK_DESC,
      chapters: [
        ch('shield-check',
          ['The risk', 'Price, payment and delivery terms are often agreed in a friendly talk and never written down. Afterwards each side remembers a different deal: who pays the freight, when payment is due, where the risk passes.'],
          ['Das Risiko', 'Preis-, Zahlungs- und Lieferbedingungen werden oft im freundlichen Gespräch vereinbart und nie aufgeschrieben. Danach erinnert sich jede Seite an etwas anderes: wer die Fracht zahlt, wann gezahlt wird, wo das Risiko übergeht.'],
          ['Risikonya', 'Harga, syarat pembayaran, dan pengiriman sering disepakati dalam obrolan ramah dan tidak pernah ditulis. Lalu setiap pihak mengingat kesepakatan yang berbeda: siapa yang membayar ongkos kirim, kapan pembayaran jatuh tempo, di mana risiko berpindah.']),
        ch('partners',
          ['Example case (fictional)', 'The German side thought the first offer was final. The Indonesian side saw it as the start of a negotiation and expected a discount on the second order. Neither had written down the payment date.'],
          ['Beispielfall (fiktiv)', 'Die deutsche Seite hielt das erste Angebot für endgültig. Die indonesische Seite sah es als Beginn einer Verhandlung und erwartete beim zweiten Auftrag einen Nachlass. Den Zahlungstermin hatte keiner aufgeschrieben.'],
          ['Contoh kasus (fiktif)', 'Pihak Jerman mengira penawaran pertama sudah final. Pihak Indonesia melihatnya sebagai awal negosiasi dan mengharapkan potongan harga untuk pesanan kedua. Tidak ada yang mencatat tanggal pembayaran.']),
        ch('readiness',
          ['What to ask your partner', 'Ask which payment terms and currency they expect, which delivery term (Incoterm) they work with, and who pays for freight, insurance and customs. Agree each point separately.'],
          ['Was Sie den Partner fragen', 'Fragen Sie, welche Zahlungsbedingungen und Währung er erwartet, mit welcher Lieferbedingung (Incoterm) er arbeitet und wer Fracht, Versicherung und Zoll bezahlt. Jeden Punkt einzeln vereinbaren.'],
          ['Yang perlu ditanyakan ke mitra', 'Tanyakan syarat pembayaran dan mata uang yang diharapkan, syarat pengiriman (Incoterm) yang biasa dipakai, dan siapa yang membayar ongkos kirim, asuransi, dan bea masuk. Sepakati setiap poin secara terpisah.']),
        ch('lightbulb',
          ['If the answer is weak', 'Write a one-page summary after the meeting and ask the partner to confirm it. Track each term on its own in Follow-up. Expect more than one meeting: negotiating is part of building the relationship.'],
          ['Wenn die Antwort schwach ist', 'Nach dem Gespräch eine einseitige Zusammenfassung schreiben und vom Partner bestätigen lassen. Jede Bedingung einzeln in der Nachverfolgung festhalten. Rechnen Sie mit mehr als einem Gespräch: Verhandeln gehört zum Beziehungsaufbau.'],
          ['Jika jawabannya lemah', 'Tulis ringkasan satu halaman setelah pertemuan dan minta mitra mengonfirmasinya. Pantau setiap syarat secara terpisah di Tindak lanjut. Siapkan lebih dari satu pertemuan: negosiasi adalah bagian dari membangun hubungan.'])
      ]
    },
    {
      id: 'r6', thumb: 'brake', kind: 'risk', series: 'both', minutes: 2, sources: ['readiness', 'culture'],
      title: { en: 'Risk: no plan for defects and returns', de: 'Risiko: kein Plan für Mängel und Rücksendungen', id: 'Risiko: tidak ada rencana untuk cacat dan retur' },
      desc: RISK_DESC,
      chapters: [
        ch('shield-check',
          ['The risk', 'Sooner or later a batch has a problem. Without agreed warranty, returns and batch traceability, a small defect becomes a long argument about who pays and which parts are affected.'],
          ['Das Risiko', 'Früher oder später hat eine Charge ein Problem. Ohne vereinbarte Gewährleistung, Rücksendungen und Chargenrückverfolgung wird aus einem kleinen Mangel ein langer Streit darüber, wer zahlt und welche Teile betroffen sind.'],
          ['Risikonya', 'Cepat atau lambat ada batch yang bermasalah. Tanpa kesepakatan garansi, retur, dan ketertelusuran batch, cacat kecil menjadi perdebatan panjang tentang siapa yang membayar dan suku cadang mana yang terdampak.']),
        ch('partners',
          ['Example case (fictional)', 'A workshop reports noisy brake pads. The parts carry no batch numbers, so no one can say which shipment is affected. The German side sends a formal complaint to the whole team; the Indonesian manager feels publicly blamed, and the reply takes weeks.'],
          ['Beispielfall (fiktiv)', 'Eine Werkstatt meldet quietschende Bremsbeläge. Die Teile haben keine Chargennummern, also kann niemand sagen, welche Sendung betroffen ist. Die deutsche Seite schickt eine formelle Reklamation an das ganze Team; der indonesische Manager fühlt sich öffentlich bloßgestellt, und die Antwort dauert Wochen.'],
          ['Contoh kasus (fiktif)', 'Sebuah bengkel melaporkan kampas rem yang berbunyi. Suku cadang tidak punya nomor batch, jadi tidak ada yang tahu pengiriman mana yang terdampak. Pihak Jerman mengirim keluhan resmi ke seluruh tim; manajer Indonesia merasa dipermalukan di depan umum, dan balasannya butuh berminggu-minggu.']),
        ch('readiness',
          ['What to ask your partner', 'Ask how they handle warranty claims and returns, how fast they replace defective parts, and whether each part or box carries a batch or lot number you can trace.'],
          ['Was Sie den Partner fragen', 'Fragen Sie, wie er Gewährleistungsfälle und Rücksendungen bearbeitet, wie schnell defekte Teile ersetzt werden und ob jedes Teil oder jeder Karton eine Chargen- oder Losnummer trägt, die sich zurückverfolgen lässt.'],
          ['Yang perlu ditanyakan ke mitra', 'Tanyakan cara mereka menangani klaim garansi dan retur, seberapa cepat suku cadang cacat diganti, dan apakah setiap suku cadang atau kardus punya nomor batch atau lot yang dapat ditelusuri.']),
        ch('lightbulb',
          ['If the answer is weak', 'Write a short defect process into the agreement before the first order. When a problem comes, raise it in private with the responsible person first, then send the written report (for example an 8D report).'],
          ['Wenn die Antwort schwach ist', 'Vor dem ersten Auftrag einen kurzen Mängelprozess in die Vereinbarung schreiben. Tritt ein Problem auf, es zuerst unter vier Augen mit der verantwortlichen Person ansprechen, dann den schriftlichen Bericht schicken (zum Beispiel einen 8D-Report).'],
          ['Jika jawabannya lemah', 'Tulis proses penanganan cacat singkat dalam perjanjian sebelum pesanan pertama. Jika ada masalah, sampaikan dulu secara pribadi kepada orang yang bertanggung jawab, lalu kirim laporan tertulis (misalnya laporan 8D).'])
      ]
    }
  ];

  COURSES.push(...DOC_COURSES, ...RISK_COURSES);

  /* ——— Step 3: case stories, "Two sides of one story" (4 chapters; fictional; culture points only from culture.js) ——— */
  const CASE_DESC = {
    en: 'One situation, seen from the German and the Indonesian side, and what helped. A fictional example case.',
    de: 'Eine Situation aus deutscher und aus indonesischer Sicht, und was geholfen hat. Ein fiktiver Beispielfall.',
    id: 'Satu situasi dari sisi Jerman dan sisi Indonesia, serta apa yang membantu. Contoh kasus fiktif.'
  };
  const CASE_COURSES = [
    {
      id: 'c1', thumb: 'brake', kind: 'case', series: 'both', minutes: 3, sources: ['culture', 'insw'], help: { lesson: 'e6' },
      title: { en: 'The question nobody asked', de: 'Die Frage, die niemand gestellt hat', id: 'Pertanyaan yang tidak pernah diajukan' },
      desc: CASE_DESC,
      chapters: [
        ch('readiness',
          ['What happened', 'A German brake-parts maker and a Jakarta distributor agree on a first order. In the meeting the German side asks: “You will check SNI, right?” The answer is a friendly “yes”. Weeks later the broker asks whether mandatory SNI applies to this 8-digit BTKI line. Nobody has checked.'],
          ['Was passiert ist', 'Ein deutscher Bremsteilehersteller und ein Händler in Jakarta vereinbaren einen ersten Auftrag. Im Gespräch fragt die deutsche Seite: „Sie prüfen SNI, oder?“ Die Antwort ist ein freundliches „Ja“. Wochen später fragt der Zollagent, ob für diese 8-stellige BTKI-Position eine SNI-Pflicht gilt. Niemand hat es geprüft.'],
          ['Apa yang terjadi', 'Produsen suku cadang rem dari Jerman dan distributor di Jakarta menyepakati pesanan pertama. Dalam pertemuan, pihak Jerman bertanya: "Anda akan cek SNI, kan?" Jawabannya "ya" yang ramah. Beberapa minggu kemudian PPJK bertanya apakah SNI wajib berlaku untuk pos BTKI 8 digit ini. Ternyata belum ada yang mengecek.']),
        ch('culture',
          ['How the German side saw it', '“We asked, they said yes, so it was handled.” For the German side, a yes in a meeting is a commitment, and an open problem is raised at once. If there were a problem, they expected to hear it directly.'],
          ['Wie die deutsche Seite es sah', '„Wir haben gefragt, sie haben Ja gesagt, also war es erledigt.“ Für die deutsche Seite ist ein Ja im Gespräch eine Zusage, und ein offenes Problem wird sofort angesprochen. Bei einem Problem erwartete sie, es direkt zu hören.'],
          ['Bagaimana pihak Jerman melihatnya', '"Kami sudah bertanya, mereka bilang ya, jadi sudah beres." Bagi pihak Jerman, "ya" dalam pertemuan adalah komitmen, dan masalah yang ada langsung disampaikan. Kalau ada masalah, mereka berharap mendengarnya langsung.']),
        ch('culture',
          ['How the Indonesian side saw it', '“We said we would look into it.” The yes meant “we heard you”. When the check turned out to be complicated, raising it felt like bringing bad news to a new partner, so the team waited for a better moment.'],
          ['Wie die indonesische Seite es sah', '„Wir haben gesagt, dass wir uns darum kümmern.“ Das Ja hieß „Wir haben Sie gehört“. Als die Prüfung kompliziert wurde, fühlte es sich an, als bringe man einem neuen Partner schlechte Nachrichten, also wartete das Team auf einen besseren Moment.'],
          ['Bagaimana pihak Indonesia melihatnya', '"Kami bilang akan kami pelajari." "Ya" itu berarti "kami mendengar Anda". Ketika pengecekannya ternyata rumit, menyampaikannya terasa seperti membawa kabar buruk kepada mitra baru, jadi tim menunggu saat yang lebih tepat.']),
        ch('lightbulb',
          ['What helped', 'They turned the question into a written request with a name and a date: which 8-digit BTKI line, and does mandatory SNI apply to it? A short call in private made it easy to say “not checked yet”. SNI is never automatic, so the check is worth asking for.'],
          ['Was geholfen hat', 'Sie machten aus der Frage eine schriftliche Anfrage mit Name und Termin: Welche 8-stellige BTKI-Position, und gilt dafür eine SNI-Pflicht? Ein kurzes Telefonat unter vier Augen machte es leicht, „noch nicht geprüft“ zu sagen. SNI ist nie automatisch, darum lohnt sich die Nachfrage.'],
          ['Apa yang membantu', 'Mereka mengubah pertanyaan itu menjadi permintaan tertulis dengan nama dan tanggal: pos BTKI 8 digit yang mana, dan apakah SNI wajib berlaku? Telepon singkat secara pribadi membuat mudah untuk mengatakan "belum dicek". SNI tidak pernah otomatis, jadi pengecekan ini layak diminta.'])
      ]
    },
    {
      id: 'c2', thumb: 'jakarta', kind: 'case', series: 'both', minutes: 3, sources: ['culture'], help: { page: 'meetings' },
      title: { en: 'The wrong person in the room', de: 'Die falsche Person im Raum', id: 'Orang yang salah di ruangan' },
      desc: CASE_DESC,
      chapters: [
        ch('meetings',
          ['What happened', 'A German supplier sends its best application engineer to Jakarta for the first meeting. The owner of the Indonesian distributor joins briefly, is polite, and leaves after ten minutes. The rest of the meeting is friendly, but no one on the Indonesian side will commit to anything.'],
          ['Was passiert ist', 'Ein deutscher Zulieferer schickt seinen besten Anwendungsingenieur zum ersten Gespräch nach Jakarta. Der Inhaber des indonesischen Händlers kommt kurz dazu, ist höflich und geht nach zehn Minuten. Der Rest des Gesprächs ist freundlich, aber niemand auf indonesischer Seite sagt etwas zu.'],
          ['Apa yang terjadi', 'Pemasok Jerman mengirim insinyur aplikasi terbaiknya ke Jakarta untuk pertemuan pertama. Pemilik distributor Indonesia hadir sebentar, bersikap sopan, lalu pergi setelah sepuluh menit. Sisa pertemuan berjalan ramah, tetapi tidak ada pihak Indonesia yang mau memberi komitmen.']),
        ch('culture',
          ['How the German side saw it', '“We sent our expert, not a salesperson. Expertise counts more than a title.” On the German side, decisions are delegated to the responsible manager, and the engineer is trusted to agree on the technical points.'],
          ['Wie die deutsche Seite es sah', '„Wir haben unseren Experten geschickt, keinen Verkäufer. Fachwissen zählt mehr als ein Titel.“ Auf deutscher Seite werden Entscheidungen an die verantwortliche Führungskraft delegiert, und dem Ingenieur wird zugetraut, die technischen Punkte zu vereinbaren.'],
          ['Bagaimana pihak Jerman melihatnya', '"Kami mengirim ahli kami, bukan tenaga penjual. Keahlian lebih penting daripada jabatan." Di pihak Jerman, keputusan didelegasikan kepada manajer yang bertanggung jawab, dan insinyur dipercaya untuk menyepakati hal teknis.']),
        ch('culture',
          ['How the Indonesian side saw it', '“The owner expected to meet someone at the same level.” Decisions sit with the director or owner. Without a counterpart of similar seniority, the owner stepped out politely, and junior staff could not commit on their own.'],
          ['Wie die indonesische Seite es sah', '„Der Inhaber erwartete jemanden auf derselben Ebene.“ Entscheidungen liegen beim Direktor oder Inhaber. Ohne Gegenüber auf ähnlicher Ebene zog sich der Inhaber höflich zurück, und die Mitarbeitenden konnten nichts allein zusagen.'],
          ['Bagaimana pihak Indonesia melihatnya', '"Pemilik berharap bertemu seseorang yang setingkat." Keputusan ada di tangan direktur atau pemilik. Tanpa lawan bicara yang setara, pemilik mundur dengan sopan, dan staf junior tidak dapat memberi komitmen sendiri.']),
        ch('lightbulb',
          ['What helped', 'For the second visit, the managing director came along with the engineer. The meeting opened with introductions by role and seniority, and seniors were addressed as Bapak / Ibu. The distributor, in turn, said beforehand who would attend and who decides. Now both sides agree on this before each trip and prepare the meeting in TripBridge.'],
          ['Was geholfen hat', 'Zum zweiten Besuch kam die Geschäftsführung mit dem Ingenieur. Das Gespräch begann mit einer Vorstellung nach Rolle und Ebene, und Ältere wurden mit Bapak / Ibu angesprochen. Der Händler sagte seinerseits vorab, wer teilnimmt und wer entscheidet. Jetzt klären beide Seiten das vor jeder Reise und bereiten das Gespräch in TripBridge vor.'],
          ['Apa yang membantu', 'Pada kunjungan kedua, direktur pelaksana ikut bersama insinyur. Pertemuan dibuka dengan perkenalan menurut peran dan jabatan, dan yang senior disapa Bapak / Ibu. Distributor, sebaliknya, memberi tahu sebelumnya siapa yang hadir dan siapa yang memutuskan. Kini kedua pihak menyepakatinya sebelum setiap perjalanan dan menyiapkan pertemuan di TripBridge.'])
      ]
    },
    {
      id: 'c3', thumb: 'frankfurt', kind: 'case', series: 'both', minutes: 3, sources: ['culture'], help: { page: 'meetings' },
      title: { en: 'The direct “no” in Frankfurt', de: 'Das direkte „Nein“ in Frankfurt', id: '"Tidak" yang lugas di Frankfurt' },
      desc: CASE_DESC,
      chapters: [
        ch('meetings',
          ['What happened', 'An Indonesian manufacturer visits a German buyer in Frankfurt. In front of six people, the buyer’s quality engineer says: “This sample does not meet our specification.” The Indonesian team goes quiet, and the meeting ends early.'],
          ['Was passiert ist', 'Ein indonesischer Hersteller besucht einen deutschen Einkäufer in Frankfurt. Vor sechs Personen sagt der Qualitätsingenieur des Einkäufers: „Dieses Muster erfüllt unsere Spezifikation nicht.“ Das indonesische Team wird still, und das Gespräch endet früh.'],
          ['Apa yang terjadi', 'Produsen Indonesia mengunjungi pembeli Jerman di Frankfurt. Di depan enam orang, insinyur mutu pembeli berkata: "Sampel ini tidak memenuhi spesifikasi kami." Tim Indonesia terdiam, dan pertemuan berakhir lebih cepat.']),
        ch('culture',
          ['How the German side saw it', '“A clear, factual answer saves everyone time.” In low-context communication, a direct “no” about the product is not meant personally. The engineer expected a technical discussion about how to fix it.'],
          ['Wie die deutsche Seite es sah', '„Eine klare, sachliche Antwort spart allen Zeit.“ In der Low-Context-Kommunikation ist ein direktes „Nein“ zum Produkt nicht persönlich gemeint. Der Ingenieur erwartete eine technische Diskussion darüber, wie es sich beheben lässt.'],
          ['Bagaimana pihak Jerman melihatnya', '"Jawaban yang jelas dan faktual menghemat waktu semua orang." Dalam komunikasi low-context, "tidak" yang lugas tentang produk tidak dimaksudkan secara pribadi. Insinyur itu mengharapkan diskusi teknis tentang cara memperbaikinya.']),
        ch('culture',
          ['How the Indonesian side saw it', '“Criticism in front of the whole group felt like a loss of face (malu).” Open disagreement in a group is usually avoided. The team needed time to discuss it among themselves before they could answer.'],
          ['Wie die indonesische Seite es sah', '„Kritik vor der ganzen Gruppe fühlte sich wie ein Gesichtsverlust an (malu).“ Offener Widerspruch in der Gruppe wird meist vermieden. Das Team brauchte Zeit, um es intern zu besprechen, bevor es antworten konnte.'],
          ['Bagaimana pihak Indonesia melihatnya', '"Kritik di depan seluruh kelompok terasa memalukan (malu)." Ketidaksetujuan terbuka dalam kelompok biasanya dihindari. Tim perlu waktu untuk membahasnya secara internal sebelum bisa menjawab.']),
        ch('lightbulb',
          ['What helped', 'Before the next visit, the buyer sent the specification questions in writing, and the technical gaps were first discussed in a small group. The Indonesian team, in turn, named one contact for technical questions and answered in writing within a week. A written summary confirmed what each side would change.'],
          ['Was geholfen hat', 'Vor dem nächsten Besuch schickte der Einkäufer die Fragen zur Spezifikation schriftlich, und die technischen Lücken wurden zuerst in kleiner Runde besprochen. Das indonesische Team nannte seinerseits eine Ansprechperson für technische Fragen und antwortete innerhalb einer Woche schriftlich. Eine schriftliche Zusammenfassung bestätigte, was jede Seite ändert.'],
          ['Apa yang membantu', 'Sebelum kunjungan berikutnya, pembeli mengirim pertanyaan spesifikasi secara tertulis, dan kekurangan teknis dibahas dulu dalam kelompok kecil. Tim Indonesia, sebaliknya, menunjuk satu kontak untuk pertanyaan teknis dan menjawab secara tertulis dalam seminggu. Ringkasan tertulis mengonfirmasi apa yang akan diubah setiap pihak.'])
      ]
    },
    {
      id: 'c4', thumb: 'port_de', kind: 'case', series: 'both', minutes: 3, sources: ['culture'], help: { page: 'followup' },
      title: { en: 'The silent month', de: 'Der stille Monat', id: 'Sebulan tanpa kabar' },
      desc: CASE_DESC,
      chapters: [
        ch('followup',
          ['What happened', 'After a good first meeting, a German exporter sends an offer to an Indonesian distributor. Four weeks pass without a reply. The German side starts looking for another partner.'],
          ['Was passiert ist', 'Nach einem guten ersten Gespräch schickt ein deutscher Exporteur ein Angebot an einen indonesischen Händler. Vier Wochen vergehen ohne Antwort. Die deutsche Seite sucht schon nach einem anderen Partner.'],
          ['Apa yang terjadi', 'Setelah pertemuan pertama yang baik, eksportir Jerman mengirim penawaran kepada distributor Indonesia. Empat minggu berlalu tanpa balasan. Pihak Jerman mulai mencari mitra lain.']),
        ch('culture',
          ['How the German side saw it', '“We heard nothing, so we assumed the answer was no.” Decisions are sequential and documented, and one accountable person signs. The German side expected an explicit answer, even a “not yet”.'],
          ['Wie die deutsche Seite es sah', '„Wir haben nichts gehört, also sind wir von einem Nein ausgegangen.“ Entscheidungen laufen nacheinander und schriftlich, und eine verantwortliche Person unterschreibt. Die deutsche Seite erwartete eine ausdrückliche Antwort, auch ein „noch nicht“.'],
          ['Bagaimana pihak Jerman melihatnya', '"Kami tidak mendengar apa-apa, jadi kami kira jawabannya tidak." Keputusan berjalan bertahap dan tertulis, dan satu orang yang bertanggung jawab menandatangani. Pihak Jerman mengharapkan jawaban yang jelas, meskipun hanya "belum".']),
        ch('culture',
          ['How the Indonesian side saw it', '“We were still deciding together.” Consensus (musyawarah untuk mufakat) takes several meetings inside the company. Saying “not yet” felt impolite, and a final answer could only come once everyone agreed.'],
          ['Wie die indonesische Seite es sah', '„Wir haben noch gemeinsam entschieden.“ Konsens (musyawarah untuk mufakat) braucht im Unternehmen mehrere Besprechungen. „Noch nicht“ zu sagen wirkte unhöflich, und eine endgültige Antwort konnte erst kommen, als alle zustimmten.'],
          ['Bagaimana pihak Indonesia melihatnya', '"Kami masih memutuskan bersama." Konsensus (musyawarah untuk mufakat) memerlukan beberapa rapat di dalam perusahaan. Mengatakan "belum" terasa kurang sopan, dan jawaban akhir baru bisa datang setelah semua setuju.']),
        ch('lightbulb',
          ['What helped', 'A short written summary after the meeting, with a question the partner could answer in one line, kept the contact alive. The distributor replied: “Still deciding, answer by the end of the month.” Each open point was then tracked on its own.'],
          ['Was geholfen hat', 'Eine kurze schriftliche Zusammenfassung nach dem Gespräch, mit einer Frage, die der Partner in einer Zeile beantworten konnte, hielt den Kontakt lebendig. Der Händler antwortete: „Wir entscheiden noch, Antwort bis Monatsende.“ Danach wurde jeder offene Punkt einzeln verfolgt.'],
          ['Apa yang membantu', 'Ringkasan tertulis singkat setelah pertemuan, dengan pertanyaan yang bisa dijawab mitra dalam satu baris, menjaga kontak tetap hidup. Distributor membalas: "Kami masih memutuskan, jawaban paling lambat akhir bulan." Setelah itu setiap poin terbuka dipantau sendiri-sendiri.'])
      ]
    }
  ];

  /* ——— Step 3: rule briefings for Trade Intelligence (3 chapters). Dates and status are read from
   * calendar-data.js ({d:event}, {s:event}, {last:event}) and trade-data.js ({signed}), never typed into the text. ——— */
  const BRIEF_DESC = {
    en: 'A dated rule briefing: what changes and when, who it affects, and what to do now.',
    de: 'Ein datiertes Regel-Briefing: was sich wann ändert, wen es betrifft und was jetzt zu tun ist.',
    id: 'Briefing aturan bertanggal: apa yang berubah dan kapan, siapa yang terdampak, dan apa yang perlu dilakukan sekarang.'
  };
  const BRIEF_COURSES = [
    {
      id: 'b1', eventId: 'cepa_ep_vote', thumb: 'frankfurt', kind: 'briefing', series: 'both', minutes: 2, sources: ['ecCepa'],
      title: { en: 'CEPA: the European Parliament’s consent vote', de: 'CEPA: die Zustimmung des Europäischen Parlaments', id: 'CEPA: persetujuan Parlemen Eropa' },
      desc: BRIEF_DESC,
      chapters: [
        ch('calendar',
          ['What happens and when', 'The European Parliament’s consent vote on IEU–CEPA is planned for {d:cepa_ep_vote} (status: {s:cepa_ep_vote}). CEPA was signed on {signed}. It is not in force until the EU and Indonesia complete their procedures and notify each other.'],
          ['Was passiert und wann', 'Die Abstimmung des Europäischen Parlaments über die Zustimmung zu IEU–CEPA ist für den {d:cepa_ep_vote} geplant (Status: {s:cepa_ep_vote}). CEPA wurde am {signed} unterzeichnet. In Kraft ist es erst, wenn die EU und Indonesien ihre Verfahren abgeschlossen und sich gegenseitig notifiziert haben.'],
          ['Apa yang terjadi dan kapan', 'Pemungutan suara persetujuan Parlemen Eropa atas IEU–CEPA direncanakan pada {d:cepa_ep_vote} (status: {s:cepa_ep_vote}). CEPA ditandatangani pada {signed}. CEPA belum berlaku sampai UE dan Indonesia menyelesaikan prosedurnya dan saling memberi notifikasi.']),
        ch('partners',
          ['Who it affects', 'Mainly Indonesian exporters and their EU importers: GSP ends for goods clearing EU customs from {d:gsp_end}, and the vote is one step towards CEPA applying from that day. Indonesia aims to finish its own ratification by the end of December.'],
          ['Wen es betrifft', 'Vor allem indonesische Exporteure und ihre EU-Importeure: Das APS endet für Ware, die ab dem {d:gsp_end} in der EU abgefertigt wird, und die Abstimmung ist ein Schritt dazu, dass CEPA ab diesem Tag angewendet werden kann. Indonesien will seine eigene Ratifizierung bis Ende Dezember abschließen.'],
          ['Siapa yang terdampak', 'Terutama eksportir Indonesia dan importir UE mereka: GSP berakhir untuk barang yang diurus bea cukai UE mulai {d:gsp_end}, dan pemungutan suara ini salah satu langkah agar CEPA dapat berlaku sejak hari itu. Indonesia menargetkan ratifikasinya selesai akhir Desember.']),
        ch('lightbulb',
          ['What to do now, and what we are watching', 'Plan shipments into the EU that clear after {last:gsp_end} for both cases: CEPA applies (if the product qualifies), or the normal EU duty (MFN) applies in a gap. Do not quote CEPA savings yet. We are watching the result of the vote and the official notices on entry into force.'],
          ['Was jetzt zu tun ist und was wir beobachten', 'Sendungen in die EU, die nach dem {last:gsp_end} abgefertigt werden, für beide Fälle planen: CEPA gilt (wenn das Produkt die Voraussetzungen erfüllt), oder in einer Lücke gilt der normale EU-Zoll (Meistbegünstigung). Noch keine CEPA-Ersparnis nennen. Wir beobachten das Abstimmungsergebnis und die offiziellen Mitteilungen zum Inkrafttreten.'],
          ['Yang perlu dilakukan dan yang kami pantau', 'Rencanakan pengiriman ke UE yang diurus setelah {last:gsp_end} untuk dua kemungkinan: CEPA berlaku (jika produk memenuhi syarat), atau bea masuk UE normal (MFN) berlaku pada masa jeda. Jangan dulu menyebut penghematan CEPA. Kami memantau hasil pemungutan suara dan pengumuman resmi tentang mulai berlakunya.'])
      ]
    },
    {
      id: 'b2', eventId: 'gsp_end', thumb: 'port_de', kind: 'briefing', series: 'both', minutes: 2, sources: ['gspExit', 'gsp', 'ecCepa'],
      title: { en: 'GSP ends for Indonesia; the CEPA target date', de: 'Das APS endet für Indonesien; das CEPA-Zieldatum', id: 'GSP berakhir untuk Indonesia; target tanggal CEPA' },
      desc: BRIEF_DESC,
      chapters: [
        ch('calendar',
          ['What changes and when', 'From {d:gsp_end} Indonesia is no longer in the EU GSP (Regulation (EU) 2025/1951; status: {s:gsp_end}). Provisional application of CEPA is targeted for {d:cepa_target} (status: {s:cepa_target}), but it is not final until both sides notify.'],
          ['Was sich ändert und wann', 'Ab dem {d:gsp_end} ist Indonesien nicht mehr im EU-APS (Verordnung (EU) 2025/1951; Status: {s:gsp_end}). Die vorläufige Anwendung von CEPA ist für den {d:cepa_target} angestrebt (Status: {s:cepa_target}); endgültig ist sie aber erst nach der Notifizierung beider Seiten.'],
          ['Apa yang berubah dan kapan', 'Mulai {d:gsp_end} Indonesia tidak lagi termasuk GSP UE (Peraturan (UE) 2025/1951; status: {s:gsp_end}). Penerapan sementara CEPA ditargetkan pada {d:cepa_target} (status: {s:cepa_target}), tetapi belum final sampai kedua pihak memberi notifikasi.']),
        ch('partners',
          ['Who it affects', 'Indonesian exporters and EU importers of Indonesian parts. GSP preferences only apply to consignments clearing EU customs up to {last:gsp_end}, and only if the product qualified. A REX registration under GSP does not carry over to CEPA automatically.'],
          ['Wen es betrifft', 'Indonesische Exporteure und EU-Importeure indonesischer Teile. APS-Präferenzen gelten nur für Sendungen, die bis zum {last:gsp_end} in der EU abgefertigt werden, und nur, wenn das Produkt die Voraussetzungen erfüllte. Eine REX-Registrierung für das APS gilt nicht automatisch für CEPA weiter.'],
          ['Siapa yang terdampak', 'Eksportir Indonesia dan importir UE untuk suku cadang Indonesia. Preferensi GSP hanya berlaku untuk kiriman yang diurus bea cukai UE sampai {last:gsp_end}, dan hanya jika produknya memenuhi syarat. Registrasi REX untuk GSP tidak otomatis berlaku untuk CEPA.']),
        ch('lightbulb',
          ['What to do now, and what we are watching', 'If CEPA does not apply on {d:cepa_target}, the normal EU duty (MFN) applies in the gap: plan for both. After entry into force, a CEPA preference needs the product-specific origin rules in the legal text. We are watching the official notices from the EU and Indonesia.'],
          ['Was jetzt zu tun ist und was wir beobachten', 'Gilt CEPA am {d:cepa_target} noch nicht, gilt in der Lücke der normale EU-Zoll (Meistbegünstigung): für beide Fälle planen. Nach dem Inkrafttreten braucht eine CEPA-Präferenz die produktspezifischen Ursprungsregeln im Abkommenstext. Wir beobachten die offiziellen Mitteilungen der EU und Indonesiens.'],
          ['Yang perlu dilakukan dan yang kami pantau', 'Jika CEPA belum berlaku pada {d:cepa_target}, bea masuk UE normal (MFN) berlaku pada masa jeda: rencanakan untuk keduanya. Setelah berlaku, preferensi CEPA memerlukan aturan asal barang khusus produk dalam teks perjanjian. Kami memantau pengumuman resmi dari UE dan Indonesia.'])
      ]
    },
    {
      id: 'b3', eventId: 'gsp_end', thumb: 'port_id', kind: 'briefing', series: 'both', minutes: 2, sources: ['a2m', 'insw', 'ecCepa'],
      title: { en: 'Before the change: check your product codes', de: 'Vor der Änderung: Warencodes prüfen', id: 'Sebelum perubahan: cek kode barang Anda' },
      desc: BRIEF_DESC,
      chapters: [
        ch('clipboard-list',
          ['Why now', 'Whether CEPA or the normal EU duty (MFN) applies from {d:gsp_end}, it is decided per product code. A 6-digit research code is not enough: the EU uses the verified CN/TARIC line, Indonesia the verified 8-digit BTKI line.'],
          ['Warum jetzt', 'Ob ab dem {d:gsp_end} CEPA oder der normale EU-Zoll (Meistbegünstigung) gilt, entscheidet sich je Warencode. Ein 6-stelliger Recherchecode reicht nicht: Die EU nutzt die geprüfte KN/TARIC-Position, Indonesien die geprüfte 8-stellige BTKI-Position.'],
          ['Mengapa sekarang', 'Apakah CEPA atau bea masuk UE normal (MFN) yang berlaku mulai {d:gsp_end}, ditentukan per kode barang. Kode riset 6 digit tidak cukup: UE memakai pos CN/TARIC yang diverifikasi, Indonesia memakai pos BTKI 8 digit yang diverifikasi.']),
        ch('partners',
          ['Who does it', 'On each side, the importer and their customs broker confirm the code. You can help by sending the exact product description and technical data, so both sides classify the same part.'],
          ['Wer es macht', 'Auf jeder Seite bestätigen der Importeur und sein Zollagent den Code. Sie können helfen, indem Sie die genaue Produktbeschreibung und technische Daten schicken, damit beide Seiten dasselbe Teil einreihen.'],
          ['Siapa yang mengerjakan', 'Di tiap pihak, importir bersama agen bea cukainya mengonfirmasi kode. Anda bisa membantu dengan mengirim deskripsi produk yang tepat dan data teknisnya, agar kedua pihak mengklasifikasikan suku cadang yang sama.']),
        ch('lightbulb',
          ['What to do now', 'Look up the CN code on Access2Markets and the BTKI code in INSW/INTR, then record the classification in Trade preparation. CEPA tariff staging per product is set out in the schedules annexed to the agreement: check your own code there before quoting any saving.'],
          ['Was jetzt zu tun ist', 'Den KN-Code in Access2Markets und den BTKI-Code in INSW/INTR nachschlagen und die Einreihung in der Handelsvorbereitung festhalten. Den CEPA-Zollabbau je Produkt regeln die Listen im Anhang des Abkommens: dort den eigenen Code prüfen, bevor Sie eine Ersparnis nennen.'],
          ['Yang perlu dilakukan sekarang', 'Cari kode CN di Access2Markets dan kode BTKI di INSW/INTR, lalu catat klasifikasinya di Persiapan perdagangan. Jadwal penurunan tarif CEPA per produk ada di lampiran perjanjian: cek kode Anda di sana sebelum menyebut penghematan.'])
      ]
    }
  ];

  /** {d:event} → the event date, {s:event} → its status, from calendar-data.js in the chapter language. */
  const calEvent = id => (global.TBCalendarData && global.TBCalendarData.EVENTS.find(e => e.id === id)) || null;
  const LOCALES = { en: 'en-GB', de: 'de-DE', id: 'id-ID' };
  const STATUS_WORDS = {
    en: { official: 'official', expected: 'expected', estimated: 'estimated', to_confirm: 'to be confirmed' },
    de: { official: 'offiziell', expected: 'erwartet', estimated: 'geschätzt', to_confirm: 'zu bestätigen' },
    id: { official: 'resmi', expected: 'diperkirakan', estimated: 'perkiraan', to_confirm: 'perlu dikonfirmasi' }
  };
  function fmtIso(iso, lang, short, shiftDays) {
    const d = new Date(Date.parse(iso + 'T00:00:00Z') + (shiftDays || 0) * 86400000);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString(LOCALES[lang] || 'en-GB', { day: 'numeric', month: short ? 'short' : 'long', year: 'numeric', timeZone: 'UTC' });
  }
  function eventDate(id, lang, short) {
    const ev = calEvent(id);
    return ev ? fmtIso(ev.start, lang, short) : '—';
  }
  /** {signed}: CEPA signature date (trade-data.js); {last:event}: the day before the event (last day under the old rule). */
  const cepaSigned = () => (global.TBTradeData && global.TBTradeData.CEPA && global.TBTradeData.CEPA.signatureDate) || '';
  function fillEvents(text, lang) {
    return String(text)
      .replace(/\{d:([a-z_]+)\}/g, (_, id) => eventDate(id, lang))
      .replace(/\{last:([a-z_]+)\}/g, (_, id) => { const ev = calEvent(id); return ev ? fmtIso(ev.start, lang, false, -1) : '—'; })
      .replace(/\{signed\}/g, () => (cepaSigned() ? fmtIso(cepaSigned(), lang) : '—'))
      .replace(/\{s:([a-z_]+)\}/g, (_, id) => { const ev = calEvent(id); return ev ? (STATUS_WORDS[lang] || STATUS_WORDS.en)[ev.status] || ev.status : '—'; });
  }
  BRIEF_COURSES.forEach(co => co.chapters.forEach(c2 => ['en', 'de', 'id'].forEach(l => {
    c2[l].t = fillEvents(c2[l].t, l);
    c2[l].b = fillEvents(c2[l].b, l);
  })));

  COURSES.push(...CASE_COURSES, ...BRIEF_COURSES);

  const SERIES_ORDER = ['free', 'de_id', 'id_de', 'after'];
  const KINDS = ['start', 'explainer', 'culture', 'partnership', 'doc', 'risk', 'case', 'briefing'];
  /** Document explainers that are free in full; the other explainers and the risk videos need the Pass. */
  const FREE_DOCS = ['e1', 'u1'];
  /** Case story that is free in full; the others need the Pass. */
  const FREE_CASES = ['c2'];
  /** Calendar event (trade rule alert) → the briefing that explains it. */
  const EVENT_BRIEFINGS = { cepa_ep_vote: 'b1', gsp_end: 'b2', cepa_target: 'b2' };

  /**
   * Thumbnails: photos from Wikimedia Commons (free licences), stored in assets/learn/.
   * Places and objects only, no faces and no company logos. Credits are shown under the player.
   * All photos were cropped to 16:9 and resized (stated in the credit line).
   */
  const PHOTOS = {
    port_id: { file: 'assets/learn/port-id.webp', title: 'Tanjung Priok container terminal 2006', author: 'Niels Johannes', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', page: 'https://commons.wikimedia.org/wiki/File:Tanjung_Priok_container_terminal_2006.jpg' },
    port_de: { file: 'assets/learn/port-de.webp', title: 'Hamburg, Hafen -- 2016 -- 3090', author: 'Dietmar Rabich', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', page: 'https://commons.wikimedia.org/wiki/File:Hamburg,_Hafen_--_2016_--_3090.jpg' },
    jakarta: { file: 'assets/learn/jakarta.webp', title: 'View of Jakarta skyline seen from Gambir Station', author: 'Sam Hidayat', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', page: 'https://commons.wikimedia.org/wiki/File:View_of_Jakarta_skyline_seen_from_Gambir_Station.jpg' },
    frankfurt: { file: 'assets/learn/frankfurt.webp', title: 'Skyline Frankfurt am Main', author: 'Nicolas Scheuer', license: 'CC BY-SA 2.5', licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.5', page: 'https://commons.wikimedia.org/wiki/File:Skyline_Frankfurt_am_Main.jpg' },
    brake: { file: 'assets/learn/brake.webp', title: 'Hamulec tarczowy (disc brake in a car)', author: 'Julo', license: 'Public domain', licenseUrl: '', page: 'https://commons.wikimedia.org/wiki/File:Hamulec_tarczowy.jpg' },
    warehouse: { file: 'assets/learn/warehouse.webp', title: 'Automatisches Hochregallager mit Regalbediengeräten', author: 'Gilgen Logistics AG', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0', page: 'https://commons.wikimedia.org/wiki/File:Automatisches_Hochregallager_mit_Regalbedienger%C3%A4ten.jpg' },
    ketupat: { file: 'assets/learn/ketupat.webp', title: 'Ketupat dengan sayur pepaya dan opor ayam', author: 'Midori', license: 'CC BY 3.0', licenseUrl: 'https://creativecommons.org/licenses/by/3.0', page: 'https://commons.wikimedia.org/wiki/File:Ketupat_dengan_sayur_pepaya_dan_opor_ayam.JPG' }
  };

  /** Trade-data requirement id → [video, chapter index] that explains it (Trade preparation cards). */
  const REQUIREMENT_LESSONS = {
    id_nib_api: ['e1', 0], id_api: ['e2', 0], id_btki: ['e3', 0], id_pi: ['e4', 0], id_ls: ['e5', 0], id_sni: ['e6', 0],
    de_cn_taric: ['u1', 0], de_eori: ['u2', 0], de_customs_declaration: ['u3', 0], de_gsp_rex: ['u4', 0],
    de_iatf_iso: ['i2', 0]
  };

  /** The long route videos list the documents they cover; each opens its explainer. */
  const OVERVIEW_DOCS = {
    d1: ['id_nib_api', 'id_api', 'id_btki', 'id_pi', 'id_ls', 'id_sni'],
    i1: ['de_cn_taric', 'de_eori', 'de_customs_declaration', 'de_gsp_rex']
  };

  /** Official portal (TBTradeData.OFFICIAL key) → [video, chapter index] (Resource library). */
  const RESOURCE_LESSONS = {
    oss: ['d1', 0], beacukai: ['d1', 1], insw: ['d1', 2],
    a2m: ['i1', 0], zoll: ['i1', 1]
  };

  /** Journey step → videos for that step, by series of the case. */
  const STEP_LESSONS = {
    dashboard: { de_id: ['l0'], id_de: ['l0'] },
    setup: { de_id: ['l0'], id_de: ['l0'] },
    market: { de_id: ['l0'], id_de: ['l0'] },
    trade: { de_id: ['d1'], id_de: ['i1'] },
    partners: { de_id: ['d2'], id_de: ['i2'] },
    readiness: { de_id: ['d2'], id_de: ['i2'] },
    meetings: { de_id: ['d3'], id_de: ['i3'] },
    itinerary: { de_id: ['d4'], id_de: ['i4'] },
    followup: { de_id: ['d3'], id_de: ['i3'] },
    partnership: { de_id: ['p1', 'p2', 'p4', 'p3'], id_de: ['p1', 'p2', 'p4', 'p3'] }
  };

  /**
   * Readiness item id → the video for that risk (shown on open items). Chosen by the partner side
   * (pr.side: 'indonesian_distributor' | 'indonesian_supplier' | 'german_partner' | 'german_supplier');
   * without a side, the import destination decides.
   * 'legal': R1 (registration / importer of record) only for an Indonesian distributor.
   * 'customs': R1 for an Indonesian distributor, the EU route video (I1) when goods go into Germany.
   * 'supply': R4 only for a supplier.
   */
  const READINESS_LESSONS = {
    company_identity: 'legal', nib_kbli: 'legal', api_u: 'legal', import_customs: 'customs',
    product_certs: 'r2', iso_iatf: 'r2', inspection_reports: 'r2', product_specs: 'r2',
    dist_network: 'r3', coverage: 'r3', warehouse: 'r3', dist_experience: 'r3',
    mfg_experience: 'supply', lead_times: 'supply', export_experience: 'supply', order_quantities: 'supply',
    pricing_terms: 'r5', payment_delivery: 'r5',
    aftersales: 'r6', returns: 'r6', defect_handling: 'r6', traceability: 'r6',
    eori: 'u2', buyer_specs: 'i2', quality_expectation: 'i2'
  };

  function course(id) {
    return COURSES.find(c => c.id === id) || null;
  }

  /** Series that fits a case: German company → 'de_id', Indonesian company → 'id_de'. */
  function seriesForCase(c) {
    if (!c) return 'de_id';
    const home = c.originCountry || (c.role === 'indonesian' ? 'Indonesia' : 'Germany');
    return home === 'Indonesia' ? 'id_de' : 'de_id';
  }

  /**
   * Demo access (soft paywall, never blocks):
   * Free and Trade Intelligence: the free video and the first video of each series.
   * Partnership Pass: every video of both route series. Partnership Annual: everything.
   * Document explainers: NIB/KBLI and CN/TARIC are free, the rest from the Pass. Risk videos: from the Pass.
   * Case stories: c2 free, the rest from the Pass. Rule briefings: Trade Intelligence (and Annual).
   */
  function planIncludesCourse(plan, courseId) {
    const co = course(courseId);
    if (!co) return false;
    if (co.series === 'free' || plan === 'annual') return true;
    if (co.kind === 'doc') return FREE_DOCS.includes(co.id) || plan === 'pass';
    if (co.kind === 'risk') return plan === 'pass';
    if (co.kind === 'case') return FREE_CASES.includes(co.id) || plan === 'pass';
    if (co.kind === 'briefing') return plan === 'intel';
    const first = COURSES.find(x => x.series === co.series);
    if (first && first.id === co.id) return true;
    return plan === 'pass' && co.series !== 'after';
  }

  /** Locked videos play chapter 1 as a preview, then show the plan card. */
  function previewOnly(plan, courseId) {
    return !!course(courseId) && !planIncludesCourse(plan, courseId);
  }

  /** Seconds a chapter plays at speed 1 (reading pace of the subtitle). */
  function chapterSeconds(co, idx, lang) {
    const ch = co && co.chapters[idx];
    if (!ch) return 0;
    const c2 = ch[lang] || ch.en;
    const words = String(c2.t).split(/\s+/).length + String(c2.b).split(/\s+/).length;
    return Math.max(7, Math.round(words * 0.38));
  }

  /** Start time of each chapter in seconds (English pace, for the chapter list). */
  function chapterStarts(co) {
    let acc = 0;
    return co.chapters.map((_, i) => { const at = acc; acc += chapterSeconds(co, i, 'en'); return at; });
  }

  function totalSeconds(co) {
    return co.chapters.reduce((sum, _, i) => sum + chapterSeconds(co, i, 'en'), 0);
  }

  function requirementLesson(reqId) {
    const v = REQUIREMENT_LESSONS[reqId];
    return v ? { id: v[0], chapter: v[1] } : null;
  }

  /** Requirement ids a video covers (Documents covered): its own document, or the list of a route video. */
  function requirementsForCourse(courseId) {
    if (OVERVIEW_DOCS[courseId]) return OVERVIEW_DOCS[courseId].slice();
    return Object.keys(REQUIREMENT_LESSONS).filter(k => REQUIREMENT_LESSONS[k][0] === courseId);
  }

  function resourceLesson(officialKey) {
    const v = RESOURCE_LESSONS[officialKey];
    return v ? { id: v[0], chapter: v[1] } : null;
  }

  function stepLessons(step, series) {
    const row = STEP_LESSONS[step];
    return row ? (row[series] || []).slice() : [];
  }

  /**
   * "Up next" / "Recommended": open readiness topics first, then the current step,
   * then the series of the case; videos already learned go last.
   * opts: { series, openLessons, step, learned, exclude, limit }
   */
  function recommend(opts) {
    const o = opts || {};
    const series = o.series || 'de_id';
    const open = new Set(o.openLessons || []);
    const step = new Set(stepLessons(o.step, series));
    const learned = o.learned || {};
    const exclude = new Set(o.exclude || []);
    const score = co => (open.has(co.id) ? 8 : 0) + (step.has(co.id) ? 4 : 0)
      + (co.series === series || co.series === 'free' || co.series === 'both' ? 2 : co.series === 'after' ? 1 : 0)
      - (learned[co.id] ? 20 : 0);
    return COURSES.filter(co => !exclude.has(co.id))
      .map((co, i) => ({ id: co.id, s: score(co), i }))
      .sort((a, b) => b.s - a.s || a.i - b.i)
      .slice(0, o.limit || 4)
      .map(x => x.id);
  }

  /** Started but not finished, most advanced first. progress: { courseId: highest chapter index reached }. */
  function continueWatching(progress, learned) {
    const p = progress || {};
    const l = learned || {};
    return COURSES.filter(co => Number.isInteger(p[co.id]) && !l[co.id]).map(co => co.id);
  }

  /**
   * importDestination: 'Indonesia' | 'Germany' (from TBCase.importDestinationForCase).
   * side: the partner side of the readiness record (pr.side), when known.
   */
  function lessonForReadiness(itemId, importDestination, side) {
    const v = READINESS_LESSONS[itemId];
    const idDistributor = side ? side === 'indonesian_distributor' : importDestination === 'Indonesia';
    const supplier = side ? /_supplier$/.test(side) : importDestination === 'Germany';
    if (v === 'legal') return idDistributor ? 'r1' : null;
    if (v === 'customs') return idDistributor ? 'r1' : importDestination === 'Germany' ? 'i1' : null;
    if (v === 'supply') return supplier ? 'r4' : null;
    return v || null;
  }

  global.TBLearnData = {
    COURSES, SERIES_ORDER, KINDS, FREE_DOCS, FREE_CASES, EVENT_BRIEFINGS, OVERVIEW_DOCS, PHOTOS, STATUS_WORDS, calEvent, eventDate, LOCAL_SOURCES, READINESS_LESSONS, REQUIREMENT_LESSONS, RESOURCE_LESSONS, STEP_LESSONS,
    course, seriesForCase, planIncludesCourse, previewOnly, lessonForReadiness, requirementLesson, requirementsForCourse,
    resourceLesson, stepLessons, recommend, continueWatching, chapterSeconds, chapterStarts, totalSeconds
  };
})(typeof window !== 'undefined' ? window : globalThis);
