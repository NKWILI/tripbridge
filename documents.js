/* PartPakt — Protected documents inside "Run the partnership" (step 9).
 * Add a sample or an own file, encrypt it in the browser, share it with consent, withdraw it, log everything.
 * Nothing is sent anywhere: the server is simulated. File content, own file names and keys live only in
 * `vault` (memory) and are gone after a reload; the case stores facts about a file (rules in case-engine.js).
 */
(function () {
  if (!window.TBCase) return;
  const TB = window.TBCase;

  const GROUP_ICONS = { company: 'setup', quality: 'shield-check', shipment: 'trade', confidential: 'lock' };
  const STATUS_ICONS = { private: 'lock', shared: 'partners', withdrawn: 'x', expired: 'calendar' };
  const LOG_ICONS = { added: 'lock', requested: 'meetings', opened: 'resources', shared: 'partners', withdrawn: 'x', expired: 'calendar', deleted: 'minus', session_ended: 'minus' };
  const MIMES = { pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png' };
  /** Each step stays on screen this long, so it can be followed in a presentation. */
  const STEP_MS = 450;

  /** file id → { key, iv, cipher, mime, name, lang } */
  const vault = new Map();
  let ctx = { partnerId: null, partner: null };
  let addType = '';
  let job = null;
  let logFilter = 'all';
  let share = null;
  let viewerUrl = '';
  let openedFrom = '';

  const ic = (name, size) => (typeof window.tbIcon === 'function' ? window.tbIcon(name, size || 16) : '');
  const typeLabel = ty => t('dv_type_' + ty);
  const locale = () => (state.lang === 'de' ? 'de-DE' : state.lang === 'id' ? 'id-ID' : 'en-GB');
  const partnerLabel = () => String((ctx.partner && ctx.partner.name) || '').replace(' (FICTIONAL)', '');
  const isGuided = () => !!(window.TBPresentation && window.TBPresentation.isGuided && window.TBPresentation.isGuided());
  const pause = ms => new Promise(r => setTimeout(r, ms));

  function fmtDay(iso) {
    const d = new Date(iso + 'T00:00:00');
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function fmtMoment(iso) {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleString(locale(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function localIso(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + (offsetDays || 0));
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function activeRunCase() {
    return typeof ensureCase === 'function' ? ensureCase() : null;
  }

  function saveAndRender(c) {
    if (typeof touchCase === 'function') touchCase(c);
    if (typeof persist === 'function') persist();
    if (currentPage === 'partnership') window.renderPartnership();
  }

  /* ——— Encryption: AES-256-GCM, one key per document, key not extractable ——— */

  async function encryptInto(id, bytes, meta) {
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes));
    vault.set(id, { key, iv, cipher, ...meta });
  }

  async function decryptFrom(id) {
    const v = vault.get(id);
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: v.iv }, v.key, v.cipher));
  }

  /** Sample files are drawn again whenever they are needed (after a reload or in another language). */
  async function ensureContent(file, lang) {
    const v = vault.get(file.id);
    if (v && (!file.sample || v.lang === lang)) return;
    if (!file.sample) throw new Error('no content');
    await encryptInto(file.id, await drawSample(file.type, file.addedAt, lang), { mime: MIMES.png, name: '', lang });
  }

  /* ——— Sample file: a placeholder page that says it is one. No real company, number, price or logo. ——— */

  function drawSample(type, addedAt, lang) {
    const before = state.lang;
    state.lang = lang;
    const text = {
      title: typeLabel(type), mark: t('dv_smp_mark'), stamp: t('dv_smp_stamp'),
      rows: [
        [t('dv_smp_issuer'), t('dv_smp_company')],
        [t('dv_smp_number'), 'SAMPLE-0000'],
        [t('dv_smp_date'), fmtDay(String(addedAt).slice(0, 10))],
        [t('dv_smp_content'), t('dv_smp_placeholder')]
      ]
    };
    state.lang = before;
    const W = 840, H = 1120, M = 72;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const g = cv.getContext('2d');
    const font = (w, px) => { g.font = `${w} ${px}px Outfit, system-ui, sans-serif`; };
    const wrap = (str, x, y, max, lh) => {
      let line = '';
      String(str).split(' ').forEach(word => {
        const next = line ? line + ' ' + word : word;
        if (line && g.measureText(next).width > max) { g.fillText(line, x, y); y += lh; line = word; } else line = next;
      });
      g.fillText(line, x, y);
      return y + lh;
    };
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#122433'; g.fillRect(0, 0, W, 14);
    g.fillStyle = '#fff3dc'; g.fillRect(M, 60, W - 2 * M, 56);
    g.fillStyle = '#7a5200'; font(700, 24); g.fillText(text.mark, M + 18, 96);
    g.fillStyle = '#1a2b3a'; font(700, 40);
    let y = wrap(text.title, M, 190, W - 2 * M, 48) + 24;
    text.rows.forEach(([label, value]) => {
      g.strokeStyle = '#dde5ec'; g.beginPath(); g.moveTo(M, y - 34); g.lineTo(W - M, y - 34); g.stroke();
      font(500, 20); g.fillStyle = '#5a6f82'; g.fillText(label, M, y);
      font(600, 22); g.fillStyle = '#1a2b3a';
      y = wrap(value, M + 230, y, W - 2 * M - 230, 30) + 26;
    });
    g.fillStyle = '#e8eef2';
    [1, 0.94, 0.98, 0.6, 1, 0.9, 0.97, 0.88, 0.42].forEach((w, i) => g.fillRect(M, y + 10 + i * 40, (W - 2 * M) * w, 14));
    g.save();
    g.translate(W / 2, 780); g.rotate(-Math.PI / 7);
    g.globalAlpha = 0.14; g.fillStyle = '#b42318'; g.textAlign = 'center'; font(800, 130); g.fillText(text.stamp, 0, 40);
    g.restore();
    return new Promise((resolve, reject) => cv.toBlob(b => {
      if (!b) reject(new Error('canvas'));
      else b.arrayBuffer().then(a => resolve(new Uint8Array(a)), reject);
    }, 'image/png'));
  }

  /* ——— Adding a file ——— */

  /** Format from the first bytes, not from the file name. */
  function sniffFormat(b) {
    const starts = sig => sig.every((x, i) => b[i] === x);
    if (starts([0x25, 0x50, 0x44, 0x46, 0x2d])) return 'pdf';
    if (starts([0xff, 0xd8, 0xff])) return 'jpg';
    if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
    return '';
  }

  const busy = () => !!job && job.step < 2;

  function stepsHtml() {
    if (!job) return '';
    return `<ol class="dv-steps-list">${['check', 'encrypt', 'stored'].map((s, i) => {
      const done = job.step > i || job.step === 2;
      return `<li class="${done ? 'is-done' : job.step === i ? 'is-on' : ''}">${done ? ic('check', 14) : '<span class="dv-dot" aria-hidden="true"></span>'}${safe(t('dv_step_' + s))}</li>`;
    }).join('')}</ol>`;
  }

  function showStep(step) {
    job = step == null ? null : { step };
    const node = byId('dvSteps');
    if (node) node.innerHTML = stepsHtml();
    document.querySelectorAll('.dv-add-actions button').forEach(b => { b.disabled = busy(); });
  }

  function failAdd(key) {
    showStep(null);
    toast(t(key));
  }

  async function addDocument(type, blob) {
    const c = activeRunCase();
    const partnerId = ctx.partnerId;
    if (!c || partnerId == null || busy()) return;
    if (!window.crypto || !crypto.subtle) { toast(t('dv_err_crypto')); return; }
    const sample = !blob;
    const lang = state.lang;
    const id = 'df-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    try {
      showStep(0);
      const bytes = sample ? await drawSample(type, new Date().toISOString(), lang) : new Uint8Array(await blob.arrayBuffer());
      const format = sniffFormat(bytes);
      await pause(STEP_MS);
      if (!format) { failAdd('dv_err_format'); return; }
      showStep(1);
      await encryptInto(id, bytes, { mime: MIMES[format], name: sample ? '' : String(blob.name || '').slice(0, 120), lang });
      await pause(STEP_MS);
      if (!TB.addRunFile(c, partnerId, { id, type, sample, format, size: bytes.length })) {
        vault.delete(id);
        failAdd('dv_err_full');
        return;
      }
      job = { step: 2 };
      saveAndRender(c);
      toast(t('toast_dv_added', { doc: typeLabel(type) }));
      setTimeout(() => { if (job && job.step === 2) showStep(null); }, 4000);
    } catch (e) {
      vault.delete(id);
      failAdd('dv_err_read');
    }
  }

  function chosenType() {
    const sel = byId('dvType');
    if (sel && !sel.value) { toast(t('dv_err_type')); sel.focus(); }
    return sel ? sel.value : '';
  }

  window.setDocType = function (v) { addType = String(v || ''); };

  window.addSampleDocument = function () {
    const type = chosenType();
    if (type) addDocument(type);
  };

  window.pickOwnDocument = function () {
    if (chosenType()) byId('dvFile').click();
  };

  window.addOwnDocument = function (input) {
    const blob = input.files && input.files[0];
    const type = blob && chosenType();
    input.value = '';
    if (!type) return;
    if (!blob.size || blob.size > TB.RUN_FILE_MAX_BYTES) { toast(t('dv_err_size')); return; }
    addDocument(type, blob);
  };

  /* ——— Dialog: native <dialog> (focus stays inside, Escape closes) ——— */

  function dialogNode() {
    let d = byId('dvDialog');
    if (d) return d;
    d = document.createElement('dialog');
    d.id = 'dvDialog';
    d.className = 'dv-dialog';
    d.setAttribute('aria-labelledby', 'dvDialogTitle');
    d.addEventListener('close', () => {
      if (viewerUrl) URL.revokeObjectURL(viewerUrl);
      viewerUrl = '';
      share = null;
      d.innerHTML = '';
      // The page was drawn again meanwhile: find the button by its label.
      const back = Array.from(document.querySelectorAll('#partnershipWorkspace button[aria-label]')).find(b => b.getAttribute('aria-label') === openedFrom);
      if (back) back.focus();
    });
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    document.body.appendChild(d);
    return d;
  }

  function openDialog(html, wide) {
    const d = dialogNode();
    if (!d.open) openedFrom = (document.activeElement && document.activeElement.getAttribute('aria-label')) || '';
    d.classList.toggle('is-wide', !!wide);
    d.innerHTML = `<div class="dv-dialog-in">${html}</div>`;
    if (!d.open) d.showModal();
    d.scrollTop = 0;
    byId('dvDialogTitle').focus();
  }

  window.closeDocDialog = function () {
    const d = byId('dvDialog');
    if (d && d.open) d.close();
  };

  function dialogHead(title, sub) {
    return `<div class="dv-dialog-head"><div><h2 id="dvDialogTitle" tabindex="-1">${safe(title)}</h2>${sub ? `<p class="muted">${safe(sub)}</p>` : ''}</div>
      <button type="button" class="btn small outline" onclick="closeDocDialog()">${safe(t('plan_close'))}</button></div>`;
  }

  async function contentUrl(file, lang) {
    await ensureContent(file, lang || state.lang);
    const bytes = await decryptFrom(file.id);
    if (viewerUrl) URL.revokeObjectURL(viewerUrl);
    viewerUrl = URL.createObjectURL(new Blob([bytes], { type: vault.get(file.id).mime }));
    return viewerUrl;
  }

  function contentHtml(file, url) {
    const label = typeLabel(file.type);
    if (file.format !== 'pdf') return `<img class="dv-page" src="${url}" alt="${safe(file.sample ? t('dv_sample_alt', { doc: label }) : label)}">`;
    return `<iframe class="dv-pdf" src="${url}" title="${safe(label)}"></iframe>
      <p><a href="${url}" target="_blank" rel="noopener">${safe(t('dv_open_tab'))}</a></p>`;
  }

  function currentFile(id) {
    const c = activeRunCase();
    return { c, file: c && ctx.partnerId != null ? TB.findRunFile(c, ctx.partnerId, id) : null };
  }

  window.openDocument = async function (id) {
    const { c, file } = currentFile(id);
    if (!file) return;
    try {
      const url = await contentUrl(file);
      openDialog(dialogHead(typeLabel(file.type), t('dv_decrypted')) + contentHtml(file, url));
      TB.logRunFile(c, ctx.partnerId, file, 'opened');
      saveAndRender(c);
    } catch (e) { toast(t('dv_err_read')); }
  };

  /** Partner preview: opens only what sharedRunView hands out today, in the partner's language. */
  window.openSharedDocument = async function (id, lang) {
    const { c, file } = currentFile(id);
    const allowed = file && TB.sharedRunView(c, ctx.partnerId, localIso()).files.some(f => f.id === id);
    if (!allowed) { toast(t('dv_err_no_access')); return; }
    const pLang = lang === 'id' ? 'id' : 'de';
    try {
      const url = await contentUrl(file, pLang);
      const own = state.lang;
      state.lang = pLang;
      try { openDialog(dialogHead(typeLabel(file.type), t('dv_shared_until', { date: fmtDay(file.share.until) })) + contentHtml(file, url)); } finally { state.lang = own; }
      TB.logRunFile(c, ctx.partnerId, file, 'opened', { actor: 'partner' });
      saveAndRender(c);
    } catch (e) { toast(t('dv_err_read')); }
  };

  /* ——— How it is protected: the document next to its unreadable version ——— */

  function factsHtml(rows) {
    return `<dl class="dv-facts">${rows.map(([k, v]) => `<dt>${safe(t(k))}</dt><dd>${safe(v)}</dd>`).join('')}</dl>`;
  }

  window.showDocProtection = async function (id) {
    const { file } = currentFile(id);
    if (!file) return;
    try {
      const url = await contentUrl(file);
      const v = vault.get(id);
      const g = isGuided();
      const shared = TB.runFileStatus(file, localIso()) === 'shared';
      const facts = factsHtml([
        ['dv_fact_method', 'AES-256-GCM'],
        ['dv_fact_when', fmtMoment(file.addedAt)],
        ['dv_fact_key', t('dv_fact_key_v')],
        ['dv_fact_access', shared ? t('dv_access_shared', { partner: partnerLabel(), date: fmtDay(file.share.until) }) : t('dv_access_own')],
        ['dv_fact_where', t('dv_fact_where_v')]
      ]);
      const cipher = Array.from(v.cipher.slice(0, 400), b => b.toString(16).padStart(2, '0')).join(' ');
      openDialog(dialogHead(t('dv_prot_title'), typeLabel(file.type)) +
        (g ? lockHtml() : '') +
        `<div class="dv-compare">
          <figure><figcaption>${safe(t('dv_prot_you'))}</figcaption>${file.format === 'pdf'
            ? `<div class="dv-pdf-tile">${ic('resources', 40)}<strong>${safe(v.name || 'PDF')}</strong></div>`
            : `<img class="dv-page" src="${url}" alt="${safe(typeLabel(file.type))}">`}</figure>
          <figure><figcaption>${safe(t('dv_prot_others'))}</figcaption><code class="dv-cipher">${cipher} …</code></figure>
        </div>
        <p class="muted">${safe(t('dv_prot_note'))}</p>` +
        (g ? `<details class="dv-more"><summary>${safe(t('dv_prot_details'))}</summary>${facts}</details>` : facts), true);
    } catch (e) { toast(t('dv_err_read')); }
  };

  /* ——— Sharing: one form (compact view) or one question at a time (guided view) ——— */

  const SHARE_STEPS = ['who', 'purpose', 'until', 'confirm'];
  const SHARE_DAYS = [30, 90, 180];

  window.shareDocument = function (id) {
    if (!currentFile(id).file) return;
    share = { id, step: 0, purpose: '', until: '', consent: false, error: '' };
    renderShare();
  };

  function shareErrorHtml() {
    return share.error ? `<p class="dv-error" role="alert">${safe(t('dv_share_err_' + share.error))}</p>` : '';
  }

  function consentHtml() {
    return `<label class="dv-consent"><input type="checkbox" id="dvConsent" ${share.consent ? 'checked' : ''} onchange="setDocShare('consent',this.checked)"> <span>${safe(t('dv_share_consent', { partner: partnerLabel() }))}</span></label>`;
  }

  function dateHtml(labelKey) {
    return `<label class="prun-inline" for="dvUntil"><span>${safe(t(labelKey))}</span>
      <input type="date" class="field" id="dvUntil" min="${localIso()}" max="${localIso(TB.RUN_FILE_SHARE_MAX_DAYS)}" value="${safe(share.until)}" onchange="setDocShare('until',this.value)"></label>`;
  }

  function confidentialHtml(file) {
    const group = TB.RUN_FILE_GROUPS.find(x => x.types.includes(file.type));
    return group.id === 'confidential' ? `<p class="dv-warn">${ic('lock', 16)}<span>${safe(t('dv_share_confidential'))}</span></p>` : '';
  }

  function shareFormHtml(file) {
    return dialogHead(t('dv_share_title'), typeLabel(file.type)) + `<form class="dv-form" onsubmit="submitDocShare();return false" novalidate>
      <div class="prun-inline"><span>${safe(t('dv_share_partner'))}</span><strong class="dv-fixed">${safe(partnerLabel())}</strong></div>
      <label class="prun-inline" for="dvPurpose"><span>${safe(t('dv_share_purpose'))}</span>
        <select class="field" id="dvPurpose" onchange="setDocShare('purpose',this.value)">
          <option value="">${safe(t('dv_choose'))}</option>
          ${TB.RUN_FILE_PURPOSES.map(p => `<option value="${p}" ${share.purpose === p ? 'selected' : ''}>${safe(t('dv_purpose_' + p))}</option>`).join('')}
        </select></label>
      ${dateHtml('dv_share_until')}
      ${confidentialHtml(file)}
      ${consentHtml()}
      ${shareErrorHtml()}
      <div class="dv-form-actions"><button type="submit" class="btn">${safe(t('dv_share_now'))}</button></div>
    </form>`;
  }

  function choiceHtml(label, sub, on, call) {
    return `<button type="button" class="dv-choice${on ? ' is-on' : ''}" onclick="${call}"><strong>${safe(label)}</strong><span>${safe(sub)}</span></button>`;
  }

  function wizardStepHtml(step, file) {
    if (step === 'who') return choiceHtml(partnerLabel(), t('dv_wiz_who_sub'), false, 'nextDocShare()');
    if (step === 'purpose') {
      return TB.RUN_FILE_PURPOSES.map(p => choiceHtml(t('dv_purpose_' + p), t('dv_purpose_' + p + '_sub'), share.purpose === p, `setDocShare('purpose','${p}');nextDocShare()`)).join('');
    }
    if (step === 'until') {
      return SHARE_DAYS.map(n => choiceHtml(t('dv_wiz_days', { n }), t('dv_wiz_until_day', { date: fmtDay(localIso(n)) }), share.until === localIso(n), `setDocShare('until','${localIso(n)}');nextDocShare()`)).join('') + dateHtml('dv_wiz_other_date');
    }
    return factsHtml([['dv_share_partner', partnerLabel()], ['dv_share_purpose', t('dv_purpose_' + share.purpose)], ['dv_share_until', fmtDay(share.until)]]) + confidentialHtml(file) + consentHtml();
  }

  function shareWizardHtml(file) {
    const step = SHARE_STEPS[share.step];
    const next = step === 'confirm' ? `<button type="button" class="btn" onclick="submitDocShare()">${safe(t('dv_share_now'))}</button>`
      : step === 'until' ? `<button type="button" class="btn" onclick="nextDocShare()">${safe(t('dv_wiz_next'))}</button>` : '';
    return dialogHead(t('dv_wiz_q_' + step), t('dv_wiz_step', { n: share.step + 1, total: SHARE_STEPS.length, doc: typeLabel(file.type) })) +
      `<div class="dv-wizard">${wizardStepHtml(step, file)}${shareErrorHtml()}
      <div class="dv-form-actions">${share.step ? `<button type="button" class="btn outline" onclick="backDocShare()">${safe(t('dv_wiz_back'))}</button>` : ''}${next}</div></div>`;
  }

  function renderShare() {
    const { file } = currentFile(share.id);
    if (file) openDialog(isGuided() ? shareWizardHtml(file) : shareFormHtml(file));
  }

  window.setDocShare = function (field, value) {
    if (!share || !['purpose', 'until', 'consent'].includes(field)) return;
    share[field] = field === 'consent' ? value === true : String(value || '');
  };

  window.nextDocShare = function () {
    if (!share) return;
    const badDate = !share.until || share.until < localIso() || share.until > localIso(TB.RUN_FILE_SHARE_MAX_DAYS);
    share.error = SHARE_STEPS[share.step] === 'until' && badDate ? 'until' : '';
    if (!share.error && share.step < SHARE_STEPS.length - 1) share.step++;
    renderShare();
  };

  window.backDocShare = function () {
    if (!share || !share.step) return;
    share.step--;
    share.error = '';
    renderShare();
  };

  window.submitDocShare = function () {
    const { c, file } = share ? currentFile(share.id) : {};
    if (!file) return;
    const error = TB.shareRunFile(c, ctx.partnerId, share.id, share, localIso());
    if (error) {
      share.error = error;
      renderShare();
      const field = byId({ purpose: 'dvPurpose', until: 'dvUntil', consent: 'dvConsent' }[error]);
      if (field) field.focus();
      return;
    }
    saveAndRender(c);
    window.closeDocDialog();
    toast(t('toast_dv_shared', { partner: partnerLabel() }));
  };

  window.withdrawDocument = function (id) {
    const { c, file } = currentFile(id);
    if (!file || !TB.withdrawRunFile(c, ctx.partnerId, id, localIso())) return;
    saveAndRender(c);
    toast(t('toast_dv_withdrawn', { partner: partnerLabel() }));
  };

  window.deleteDocument = function (id) {
    const { c, file } = currentFile(id);
    if (!file || !confirm(t('dv_delete_confirm', { doc: typeLabel(file.type) }))) return;
    TB.removeRunFile(c, ctx.partnerId, id);
    vault.delete(id);
    saveAndRender(c);
    toast(t('toast_dv_deleted'));
  };

  /* ——— Documents tab ——— */

  function lockHtml() {
    return `<div class="dv-lock">${ic('lock', 40)}<p>${safe(t('dv_lock_line'))}</p></div>`;
  }

  function addHtml(c, g) {
    const groups = TB.runFileGroups(c, localIso());
    if (!groups.some(x => x.types.includes(addType))) addType = '';
    const off = busy() ? 'disabled' : '';
    return `<div class="dv-add">
      <p class="dv-notice" id="dvNotice"><strong>${safe(t('dv_notice_label'))}</strong> ${safe(t('dv_notice'))}</p>
      <div class="dv-add-row">
        <label class="prun-inline" for="dvType"><span>${safe(t(g ? 'dv_type_q' : 'dv_type_label'))}</span>
          <select class="field" id="dvType" onchange="setDocType(this.value)">
            <option value="">${safe(t('dv_choose'))}</option>
            ${groups.map(x => `<optgroup label="${safe(t('dv_group_' + x.id))}">${x.types.map(ty => `<option value="${ty}" ${ty === addType ? 'selected' : ''}>${safe(typeLabel(ty))}</option>`).join('')}</optgroup>`).join('')}
          </select></label>
        <div class="dv-add-actions">
          <button type="button" class="btn" ${off} onclick="addSampleDocument()">${safe(t('dv_use_sample'))}</button>
          <button type="button" class="btn outline" ${off} aria-describedby="dvNotice dvFormats" onclick="pickOwnDocument()">${safe(t('dv_use_own'))}</button>
          <input type="file" id="dvFile" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" hidden onchange="addOwnDocument(this)">
        </div>
      </div>
      <p class="muted dv-formats" id="dvFormats">${safe(t('dv_formats'))}</p>
      <div class="dv-steps" id="dvSteps" role="status" aria-live="polite">${stepsHtml()}</div>
    </div>`;
  }

  function fileNote(file) {
    if (file.sample) return t('dv_sample_note');
    const v = vault.get(file.id);
    const size = file.size >= 1048576 ? `${(file.size / 1048576).toLocaleString(locale(), { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    return [v && v.name, file.format.toUpperCase(), size].filter(Boolean).join(' · ');
  }

  function statusPill(status) {
    return `<span class="dv-status is-${status}">${ic(STATUS_ICONS[status], 14)}${safe(t('dv_status_' + status))}</span>`;
  }

  function requestedTag(file, status) {
    return file.requested && status === 'private' ? `<span class="dv-requested">${safe(t('dv_requested', { partner: partnerLabel() }))}</span>` : '';
  }

  function actionsHtml(file, status, g) {
    const b = (cls, fn, key) => `<button type="button" class="btn small ${cls}" aria-label="${safe(t(key))}: ${safe(typeLabel(file.type))}" onclick="${fn}('${file.id}')">${safe(t(key))}</button>`;
    return `<div class="dv-actions">${status === 'shared' ? b('outline', 'withdrawDocument', 'dv_withdraw') : b('', 'shareDocument', status === 'private' ? 'dv_share' : 'dv_share_again')}
      ${b('outline', 'openDocument', 'dv_open')}
      ${g ? b('outline', 'showDocProtection', 'dv_see_protection') : ''}
      ${b('outline dv-delete', 'deleteDocument', 'dv_delete')}</div>`;
  }

  const th = key => `<th scope="col">${safe(t(key))}</th>`;
  const td = (key, html) => `<td data-label="${safe(t(key))}"><div>${html}</div></td>`;

  function tableHtml(files) {
    return `<table class="dv-table"><thead><tr>${['dv_col_doc', 'dv_col_status', 'dv_col_until', 'dv_col_protection', 'dv_col_actions'].map(th).join('')}</tr></thead><tbody>${files.map(f => {
      const status = TB.runFileStatus(f, localIso());
      return `<tr><th scope="row"><strong>${safe(typeLabel(f.type))}</strong><span class="dv-file">${safe(fileNote(f))}</span>${requestedTag(f, status)}</th>
        ${td('dv_col_status', statusPill(status))}
        ${td('dv_col_until', f.share ? `${safe(fmtDay(f.share.until))}<span class="dv-file">${safe(t('dv_purpose_' + f.share.purpose))}</span>` : '—')}
        ${td('dv_col_protection', `<button type="button" class="dv-link" aria-label="${safe(t('dv_see_protection'))}: ${safe(typeLabel(f.type))}" onclick="showDocProtection('${f.id}')">${safe(t('dv_see_protection'))}</button><span class="dv-file">${safe(t('dv_encrypted_at', { time: fmtMoment(f.addedAt) }))}</span>`)}
        ${td('dv_col_actions', actionsHtml(f, status, false))}</tr>`;
    }).join('')}</tbody></table>`;
  }

  function cardsHtml(files) {
    return TB.RUN_FILE_GROUPS.map(grp => {
      const own = files.filter(f => grp.types.includes(f.type));
      if (!own.length) return '';
      return `<div class="dv-group is-${grp.id}"><h3><span class="dv-group-ic">${ic(GROUP_ICONS[grp.id], 20)}</span>${safe(t('dv_group_' + grp.id))}</h3>
        <ul class="dv-cards">${own.map(f => {
          const status = TB.runFileStatus(f, localIso());
          return `<li class="dv-card"><div class="dv-card-head"><strong>${safe(typeLabel(f.type))}</strong>${statusPill(status)}</div>
            <p>${safe(t('dv_line_' + status, { partner: partnerLabel(), date: f.share ? fmtDay(f.share.until) : '' }))}</p>
            <span class="dv-file">${safe(fileNote(f))}</span>${requestedTag(f, status)}
            ${actionsHtml(f, status, true)}</li>`;
        }).join('')}</ul></div>`;
    }).join('');
  }

  function demoPathHtml(c) {
    const demo = TB.isDemoRun(c, ctx.partnerId);
    return `<div class="dv-demo-path" id="dvDemoPath">
      <p class="dv-demo-path-lead"><strong>${safe(t('dv_demo_kicker'))}</strong> ${safe(t('dv_demo_lead'))}</p>
      <ol class="dv-demo-steps" aria-label="${safe(t('dv_demo_kicker'))}">
        <li><span class="dv-demo-n">1</span>${safe(t('dv_demo_step_encrypt'))}</li>
        <li><span class="dv-demo-n">2</span>${safe(t('dv_demo_step_share'))}</li>
        <li><span class="dv-demo-n">3</span>${safe(t('dv_demo_step_withdraw'))}</li>
        <li><span class="dv-demo-n">4</span>${safe(t('dv_demo_step_log'))}</li>
      </ol>
      ${demo ? `<button type="button" class="btn" id="dvDemoStart" onclick="startPrivacyDocDemo()">${safe(t('dv_demo_start'))}</button>` : ''}
    </div>`;
  }

  function storageHtml(c, partnerId, g) {
    const order = TB.RUN_FILE_GROUPS.flatMap(x => x.types);
    const files = TB.partnerRunFor(c, partnerId).files.slice().sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
    const list = !files.length ? `<p class="prun-sh-empty">${safe(t('dv_empty'))}</p>` : g ? cardsHtml(files) : tableHtml(files);
    return `<section class="card dv-vault is-primary" aria-labelledby="dvTitle">
      <div class="dv-vault-head">
        <div>
          <p class="dv-kicker">${safe(t('dv_kicker'))}</p>
          <h2 id="dvTitle">${safe(t('dv_title'))}</h2>
          ${g ? lockHtml() : `<p class="muted">${safe(t('dv_lead'))}</p>`}
        </div>
        <p class="dv-aes-badge" title="${safe(t('dv_lead'))}"><span aria-hidden="true">AES-256-GCM</span></p>
      </div>
      ${demoPathHtml(c)}
      ${addHtml(c, g)}
      ${list}
      <p class="muted dv-foot">${safe(t('dv_foot'))}</p>
    </section>`;
  }

  window.startPrivacyDocDemo = function () {
    if (busy()) return;
    addType = 'iatf';
    const sel = byId('dvType');
    if (sel) sel.value = 'iatf';
    const add = byId('dvDemoPath') || byId('dvType');
    if (add && add.scrollIntoView) add.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    addSampleDocument();
  };

  /* ——— Partner preview: only what sharedRunView returns ——— */

  function sharedHtml(files) {
    const lang = state.lang === 'id' ? 'id' : 'de';
    return `<section class="card"><h2>${safe(t('dv_pv_title'))}</h2>${files.length ? `<ul class="prun-pv-list">${files.map(f =>
      `<li class="dv-pv-file"><div><strong>${safe(typeLabel(f.type))}</strong><span class="dv-file">${safe(t('dv_purpose_' + f.purpose))} · ${safe(t('dv_shared_until', { date: fmtDay(f.until) }))}</span></div>
        <button type="button" class="btn small" aria-label="${safe(t('dv_open'))}: ${safe(typeLabel(f.type))}" onclick="openSharedDocument('${f.id}','${lang}')">${safe(t('dv_open'))}</button></li>`).join('')}</ul>`
      : `<p class="muted">${safe(t('dv_pv_none'))}</p>`}</section>`;
  }

  /* ——— Activity log ——— */

  const LOG_FILTERS = { all: null, files: ['added', 'deleted', 'session_ended'], access: ['shared', 'withdrawn', 'expired', 'requested'], opened: ['opened'] };

  function actorLabel(c, e) {
    return e.actor === 'us' ? (c.companyName || t('mi_your_company')) : e.actor === 'partner' ? partnerLabel() : t('dv_actor_system');
  }

  function actionLabel(e) {
    return t('dv_log_' + e.action, { purpose: e.purpose ? t('dv_purpose_' + e.purpose) : '', date: e.until ? fmtDay(e.until) : '' });
  }

  function logTableHtml(c, log) {
    return `<table class="dv-table dv-log"><thead><tr>${['dv_col_time', 'dv_col_who', 'dv_col_action', 'dv_col_doc'].map(th).join('')}</tr></thead><tbody>${log.map(e => `<tr>
      ${td('dv_col_time', `<time datetime="${safe(e.at)}">${safe(fmtMoment(e.at))}</time>`)}
      ${td('dv_col_who', safe(actorLabel(c, e)))}
      ${td('dv_col_action', safe(actionLabel(e)))}
      ${td('dv_col_doc', safe(typeLabel(e.type)))}</tr>`).join('')}</tbody></table>`;
  }

  function timelineHtml(c, log) {
    return `<ol class="dv-timeline">${log.map(e => `<li class="is-${e.action}"><span class="dv-tl-ic">${ic(LOG_ICONS[e.action], 16)}</span><div>
      <strong>${safe(typeLabel(e.type))}</strong><p>${safe(actorLabel(c, e))}: ${safe(actionLabel(e))}</p>
      <time datetime="${safe(e.at)}">${safe(fmtMoment(e.at))}</time></div></li>`).join('')}</ol>`;
  }

  function logHtml(c, partnerId, g, opts) {
    const compact = !!(opts && opts.compact);
    const all = TB.runFileLog(c, partnerId);
    const only = g || compact ? null : LOG_FILTERS[logFilter];
    const filtered = only ? all.filter(e => only.includes(e.action)) : all;
    const log = compact ? filtered.slice(0, 8) : filtered;
    const filter = g || compact || !all.length ? '' : `<label class="prun-inline dv-log-filter" for="dvLogFilter"><span>${safe(t('dv_log_filter'))}</span>
      <select class="field" id="dvLogFilter" onchange="setDocLogFilter(this.value)">${Object.keys(LOG_FILTERS).map(k => `<option value="${k}" ${k === logFilter ? 'selected' : ''}>${safe(t('dv_log_f_' + k))}</option>`).join('')}</select></label>`;
    const body = !log.length ? `<p class="prun-sh-empty">${safe(t('dv_log_empty'))}</p>` : g || compact ? timelineHtml(c, log) : logTableHtml(c, log);
    const more = compact
      ? `<p class="dv-log-more"><button type="button" class="btn small outline" onclick="openPartnerTab('team','log')">${safe(t('dv_log_open_full'))}</button></p>`
      : '';
    return `<section class="card dv-vault${compact ? ' is-compact-log' : ''}" aria-labelledby="dvLogTitle">
      <h2 id="dvLogTitle">${safe(t(compact ? 'dv_log_title_compact' : 'dv_log_title'))}</h2>
      <p class="muted">${safe(t(compact ? 'dv_log_lead_compact' : (g ? 'dv_log_lead_guided' : 'dv_log_lead')))}</p>
      ${filter}${body}${more}</section>`;
  }

  window.setDocLogFilter = function (v) {
    if (!Object.keys(LOG_FILTERS).includes(v)) return;
    logFilter = v;
    window.renderPartnership();
    byId('dvLogFilter').focus();
  };

  window.TBDocuments = {
    /** Called before every render of step 9. True when the case changed (access ended, own file gone after a reload). */
    sync(c, partnerId, partner) {
      ctx = { partnerId, partner };
      return TB.syncRunFiles(c, partnerId, id => vault.has(id), localIso());
    },
    storageHtml, sharedHtml, logHtml
  };
})();
