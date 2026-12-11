/* TripBridge — Learn: short "slide videos" for the Germany ↔ Indonesia automotive-parts route.
 * Content is local to this module (like culture.js) so the three languages of a chapter stay together.
 * Facts come only from trade-data.js, calendar-data.js and culture.js; every video lists its sources.
 * Demo content: not yet reviewed by an expert (shown on every video). Last checked: 2026-12-12.
 *
 * series: 'free' | 'de_id' (German company, goods to Indonesia) | 'id_de' (Indonesian company, goods to Germany) | 'after'
 * sources: keys of TBTradeData.OFFICIAL, or of LOCAL_SOURCES below.
 */
(function (global) {
  /** Dated sources are read from calendar-data.js, not copied. */
  const calSource = id => {
    const ev = global.TBCalendarData && global.TBCalendarData.EVENTS.find(e => e.id === id);
    return ev ? ev.source : null;
  };
  const LOCAL_SOURCES = {
    culture: { name: 'TripBridge Cultural intelligence (Hofstede, Trompenaars & Hampden-Turner)', page: 'culture' },
    skb2027: calSource('idul_fitri'),
    automechanika: calSource('automechanika'),
    bafa: { name: 'BAFA — German Federal Office for Economic Affairs and Export Control (Supply Chain Act)', url: 'https://www.bafa.de' },
    kemendag: { name: 'Kementerian Perdagangan RI', url: 'https://www.kemendag.go.id' },
    runPage: { name: 'TripBridge — Run the partnership', page: 'partnership' }
  };

  const ch = (icon, en, de, id) => ({ icon, en: { t: en[0], b: en[1] }, de: { t: de[0], b: de[1] }, id: { t: id[0], b: id[1] } });

  const COURSES = [
    {
      id: 'l0', thumb: 'port_id', kind: 'start', series: 'free', minutes: 3, sources: ['gsp', 'ecCepa', 'a2m'],
      title: { en: '1 January 2027: what changes for automotive parts between the EU and Indonesia', de: '1. Januar 2027: Was sich für Kfz-Teile zwischen der EU und Indonesien ändert', id: '1 Januari 2027: apa yang berubah untuk suku cadang otomotif antara UE dan Indonesia' },
      desc: { en: 'GSP ends, CEPA is signed but not yet in force. What it means for your next shipment.', de: 'Das APS endet, CEPA ist unterzeichnet, aber noch nicht in Kraft. Was das für Ihre nächste Sendung bedeutet.', id: 'GSP berakhir, CEPA sudah ditandatangani tetapi belum berlaku. Artinya bagi pengiriman Anda berikutnya.' },
      chapters: [
        ch('calendar',
          ['GSP ends for Indonesia', 'From 1 January 2027 Indonesia is no longer in the EU GSP (Regulation (EU) 2025/1951). Goods clearing EU customs from that day no longer get GSP preferences.'],
          ['Das APS endet für Indonesien', 'Ab dem 1. Januar 2027 ist Indonesien nicht mehr im EU-APS (Verordnung (EU) 2025/1951). Ware, die ab diesem Tag in der EU abgefertigt wird, erhält keine APS-Präferenzen mehr.'],
          ['GSP berakhir untuk Indonesia', 'Mulai 1 Januari 2027 Indonesia tidak lagi termasuk GSP UE (Regulasi (UE) 2025/1951). Barang yang diurus bea cukai UE mulai hari itu tidak lagi mendapat preferensi GSP.']),
        ch('trade',
          ['CEPA: signed, not yet in force', 'IEU–CEPA was signed on 21 November 2026. Provisional application is targeted for 1 January 2027, but it is not final until both sides complete their procedures.'],
          ['CEPA: unterzeichnet, noch nicht in Kraft', 'IEU–CEPA wurde am 21. November 2026 unterzeichnet. Die vorläufige Anwendung ist für den 1. Januar 2027 angestrebt. Endgültig ist das erst, wenn beide Seiten ihre Verfahren abgeschlossen haben.'],
          ['CEPA: sudah ditandatangani, belum berlaku', 'IEU–CEPA ditandatangani pada 21 November 2026. Penerapan sementara ditargetkan mulai 1 Januari 2027, tetapi belum final sampai kedua pihak menyelesaikan prosedurnya.']),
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

  const SERIES_ORDER = ['free', 'de_id', 'id_de', 'after'];
  const KINDS = ['start', 'explainer', 'culture', 'partnership'];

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
    id_nib_api: ['d1', 0], id_api: ['d1', 0],
    id_btki: ['d1', 1], id_pi: ['d1', 2], id_ls: ['d1', 2], id_sni: ['d1', 3],
    de_cn_taric: ['i1', 0], de_eori: ['i1', 1], de_customs_declaration: ['i1', 1], de_gsp_rex: ['i1', 2],
    de_iatf_iso: ['i2', 0]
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
   * Readiness item id → the video that explains it (shown on open items).
   * 'customs' means: D1 when goods go into Indonesia, I1 when they go into Germany.
   */
  const READINESS_LESSONS = {
    import_customs: 'customs', api_u: 'd1',
    dist_network: 'd2', dist_experience: 'd2',
    eori: 'i1',
    iso_iatf: 'i2', buyer_specs: 'i2', quality_expectation: 'i2',
    defect_handling: 'p2'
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
   */
  function planIncludesCourse(plan, courseId) {
    const co = course(courseId);
    if (!co) return false;
    if (co.series === 'free' || plan === 'annual') return true;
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

  /** Requirement ids a video explains (Documents covered). */
  function requirementsForCourse(courseId) {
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
      + (co.series === series || co.series === 'free' ? 2 : co.series === 'after' ? 1 : 0)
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

  /** importDestination: 'Indonesia' | 'Germany' (from TBCase.importDestinationForCase). */
  function lessonForReadiness(itemId, importDestination) {
    const v = READINESS_LESSONS[itemId];
    if (v === 'customs') return importDestination === 'Indonesia' ? 'd1' : importDestination === 'Germany' ? 'i1' : null;
    return v || null;
  }

  global.TBLearnData = {
    COURSES, SERIES_ORDER, KINDS, PHOTOS, LOCAL_SOURCES, READINESS_LESSONS, REQUIREMENT_LESSONS, RESOURCE_LESSONS, STEP_LESSONS,
    course, seriesForCase, planIncludesCourse, previewOnly, lessonForReadiness, requirementLesson, requirementsForCourse,
    resourceLesson, stepLessons, recommend, continueWatching, chapterSeconds, chapterStarts, totalSeconds
  };
})(typeof window !== 'undefined' ? window : globalThis);
