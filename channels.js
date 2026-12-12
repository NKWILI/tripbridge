/* PartPakt — Shared Workspace Communication (Package 4).
 * Slack-style channels and DMs over partnerRun.channelMessages.
 * Simulated translation, cultural adapt, message→task, meeting prep / AI summary.
 */
(function () {
  if (!window.TBCase) return;
  const TB = window.TBCase;

  let activeChannel = 'technical';
  let showTranslated = {};
  let replyToId = '';
  let adaptPreview = null;
  let viewMode = 'channel'; // channel | meetings | summary
  let summarySelected = {};
  let callExtras = null;
  let transcriptIdx = 0;
  let transcriptTimer = null;

  function ac() {
    const c = typeof ensureCase === 'function' ? ensureCase() : null;
    if (c) TB.ensureCaseShape(c);
    return c;
  }

  function save(c) {
    if (c && typeof touchCase === 'function') touchCase(c);
    if (typeof persist === 'function') persist();
  }

  function guided() {
    return !!(window.TBPresentation && window.TBPresentation.isGuided && window.TBPresentation.isGuided());
  }

  function monogram(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function partnerName(co) {
    return co ? String(co.name || '').replace(' (FICTIONAL)', '') : '';
  }

  function memberById(run, id) {
    return (run.members || []).find(m => m.id === id) || null;
  }

  function uiLang() {
    return (window.state && window.state.lang) || 'en';
  }

  function channelLabel(id) {
    if (TB.CHANNEL_IDS.includes(id)) return t('ch_channel_' + id);
    if (String(id).startsWith('dm-')) {
      const mid = String(id).slice(3);
      return t('ch_dm_with', { name: mid });
    }
    return id;
  }

  function dmLabel(run, id) {
    const mid = String(id).slice(3);
    const m = memberById(run, mid);
    return m ? m.name : channelLabel(id);
  }

  function fmtTime(iso) {
    if (!iso) return '';
    const loc = uiLang() === 'de' ? 'de-DE' : uiLang() === 'id' ? 'id-ID' : 'en-GB';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleString(loc, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  function berlinJakartaNow() {
    const now = new Date();
    const opts = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
    const berlin = new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'Europe/Berlin' }).format(now);
    const jakarta = new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'Asia/Jakarta' }).format(now);
    return { berlin, jakarta };
  }

  function sidebarHtml(c, partnerId, partner) {
    const run = TB.partnerRunFor(c, partnerId);
    const actor = TB.actingMember(c, partnerId);
    const actorId = actor ? actor.id : '';
    return `<aside class="ch-rail" aria-label="${safe(t('ch_rail_label'))}">
      <p class="ch-rail-kicker">${safe(t('ch_channels'))}</p>
      <ul class="ch-rail-list">${TB.CHANNEL_IDS.map(id => {
        const n = TB.channelUnreadCount(c, partnerId, id, actorId);
        return `<li><button type="button" class="ch-rail-btn${activeChannel === id && viewMode === 'channel' ? ' is-on' : ''}" onclick="openChannel('${id}')">
          <span># ${safe(t('ch_channel_' + id))}</span>${n ? `<span class="ch-unread">${n}</span>` : ''}
        </button></li>`;
      }).join('')}</ul>
      <p class="ch-rail-kicker">${safe(t('ch_dms'))}</p>
      <ul class="ch-rail-list">${run.members.filter(m => !actor || m.id !== actor.id).map(m => {
        const id = 'dm-' + m.id;
        const n = TB.channelUnreadCount(c, partnerId, id, actorId);
        return `<li><button type="button" class="ch-rail-btn${activeChannel === id && viewMode === 'channel' ? ' is-on' : ''}" onclick="openChannel('${id}')">
          <span class="sw-mono small">${safe(monogram(m.name))}</span>
          <span>${safe(m.name)}</span>${n ? `<span class="ch-unread">${n}</span>` : ''}
        </button></li>`;
      }).join('')}</ul>
      <p class="ch-rail-kicker">${safe(t('ch_meetings'))}</p>
      <button type="button" class="ch-rail-btn${viewMode === 'meetings' ? ' is-on' : ''}" onclick="openChannelMeetings()">${safe(t('ch_meeting_prep'))}</button>
    </aside>`;
  }

  function messageBody(msg) {
    const show = !!showTranslated[msg.id];
    const lang = uiLang();
    let text = msg.text;
    let note = '';
    if (show) {
      if (msg.translation && msg.translation[lang]) text = msg.translation[lang];
      else if (msg.lang !== lang) text = TB.simulateChannelTranslation(msg.text, msg.lang, lang);
      note = t('ch_translation_sim');
    }
    return { text, note, show };
  }

  function threadHtml(c, partnerId, partner) {
    const run = TB.partnerRunFor(c, partnerId);
    const actor = TB.actingMember(c, partnerId);
    const msgs = TB.channelMessagesFor(c, partnerId, activeChannel);
    const title = activeChannel.startsWith('dm-') ? dmLabel(run, activeChannel) : ('# ' + t('ch_channel_' + activeChannel));
    const g = guided();
    return `<section class="ch-main">
      <header class="ch-head">
        <div>
          <h2>${safe(title)}</h2>
          <p class="muted">${safe(t(g ? 'ch_head_guided' : 'ch_head_lead'))}</p>
        </div>
        <div class="ch-head-actions">
          <button type="button" class="btn small outline" onclick="openChannelMeetings()">${safe(t('ch_prepare_meeting'))}</button>
          <button type="button" class="btn small" onclick="startWorkspaceCall()">${safe(t('ch_start_meeting'))}</button>
        </div>
      </header>
      <p class="sw-demo-note">${safe(t('ch_demo_banner'))}</p>
      <div class="ch-thread" id="chThread">${msgs.map(msg => {
        const who = memberById(run, msg.memberId);
        const body = messageBody(msg);
        const canTranslate = msg.lang !== uiLang() || (msg.translation && Object.keys(msg.translation).length);
        return `<article class="ch-msg${actor && msg.memberId === actor.id ? ' is-me' : ''}" id="ch-msg-${safe(msg.id)}">
          <span class="sw-mono small">${safe(monogram(who ? who.name : '?'))}</span>
          <div class="ch-msg-body">
            <div class="ch-msg-meta"><strong>${safe(who ? who.name : t('sw_someone'))}</strong>
              <span class="ch-lang">${safe((msg.lang || 'en').toUpperCase())}</span>
              <span class="muted">${safe(fmtTime(msg.at))}</span></div>
            <p class="ch-msg-text">${safe(body.text)}</p>
            ${body.note && body.show ? `<p class="ch-sim">${safe(body.note)}</p>` : ''}
            ${msg.docRef ? `<span class="ch-doc">${safe(msg.docRef)}</span>` : ''}
            ${msg.taskId ? `<button type="button" class="btn small outline" onclick="setRunTab('tasks')">${safe(t('ch_task_linked'))}</button>` : ''}
            <div class="ch-msg-actions">
              ${canTranslate ? `<button type="button" class="btn small outline" onclick="toggleChannelTranslate('${msg.id}')">${safe(body.show ? t('ch_show_original') : t('ch_translate'))}</button>` : ''}
              <button type="button" class="btn small outline" onclick="replyChannelMessage('${msg.id}')">${safe(t('ch_reply'))}</button>
              ${!msg.taskId ? `<button type="button" class="btn small outline" onclick="createTaskFromMessage('${msg.id}')">${safe(t('ch_create_task'))}</button>` : ''}
            </div>
          </div>
        </article>`;
      }).join('') || `<p class="muted">${safe(t('ch_empty'))}</p>`}</div>
      ${composeHtml(c, partnerId, partner)}
    </section>`;
  }

  function composeHtml(c, partnerId, partner) {
    const run = TB.partnerRunFor(c, partnerId);
    const actor = TB.actingMember(c, partnerId);
    const other = TB.cultureComparePartner(c, partnerId, actor);
    const reply = replyToId ? TB.findChannelMessage(c, partnerId, replyToId) : null;
    const docs = [];
    try {
      const view = TB.sharedRunView(c, partnerId, new Date().toISOString().slice(0, 10));
      (view.files || []).slice(0, 6).forEach(f => { if (f && f.type) docs.push(f.type); });
    } catch (e) { /* ignore */ }
    TB.runDocumentCatalog(c).slice(0, 4).forEach(d => docs.push(d.id));
    return `<footer class="ch-compose">
      ${reply ? `<p class="ch-reply-bar">${safe(t('ch_replying'))}: ${safe(String(reply.text).slice(0, 80))}
        <button type="button" class="btn small outline" onclick="clearChannelReply()">${safe(t('ch_cancel'))}</button></p>` : ''}
      ${adaptPreview ? `<div class="ch-adapt">
        <p class="sw-demo-note">${safe(t('ch_adapt_demo'))}</p>
        ${adaptPreview.reasonKeys.map(k => `<p class="ci-hint">${safe(t(k))}</p>`).join('')}
        <textarea id="chAdaptText" class="field" rows="3">${safe(adaptPreview.text)}</textarea>
        <div class="ci-actions">
          <button type="button" class="btn small" onclick="acceptChannelAdapt()">${safe(t('ch_adapt_accept'))}</button>
          <button type="button" class="btn small outline" onclick="rejectChannelAdapt()">${safe(t('ch_adapt_reject'))}</button>
        </div>
      </div>` : ''}
      ${guided() ? `<p class="ci-hint">${safe(t('ch_compose_guided', { name: other ? other.name : t('sw_someone') }))}</p>` : ''}
      <label class="prun-q-field"><span class="sr-only">${safe(t('ch_compose'))}</span>
        <textarea id="chInput" class="field" rows="2" maxlength="1000" placeholder="${safe(t('ch_compose_ph'))}"></textarea></label>
      <div class="ch-compose-bar">
        <label class="ch-doc-pick"><span>${safe(t('ch_attach'))}</span>
          <select id="chDocRef" class="field">
            <option value="">${safe(t('ch_attach_none'))}</option>
            ${[...new Set(docs)].slice(0, 10).map(d => `<option value="${safe(d)}">${safe(d)}</option>`).join('')}
            <option value="Brake-pad specifications.pdf">Brake-pad specifications.pdf</option>
            <option value="Product certificate.pdf">Product certificate.pdf</option>
          </select></label>
        <button type="button" class="btn outline" onclick="adaptChannelDraft()">${safe(t('ch_adapt'))}</button>
        <button type="button" class="btn" onclick="sendChannelMessage()">${safe(t('ch_send'))}</button>
      </div>
    </footer>`;
  }

  function meetingsHtml(c, partnerId, partner) {
    const run = TB.partnerRunFor(c, partnerId);
    const tip = window.TBCultureTips && window.TBCultureTips.tipHtml
      ? window.TBCultureTips.tipHtml(c, partnerId, { limit: 2, titleKey: 'ci_tip_meetings' })
      : '';
    const times = berlinJakartaNow();
    const openTasks = TB.boardDeadlines(c, partnerId, TB.actingMember(c, partnerId), new Date().toISOString().slice(0, 10)).slice(0, 5);
    const summary = TB.demoMeetingSummary();
    return `<section class="ch-main ch-meetings">
      <header class="ch-head">
        <div>
          <h2>${safe(t('ch_meeting_prep'))}</h2>
          <p class="muted">${safe(t('ch_meeting_obj'))}</p>
        </div>
        <button type="button" class="btn" onclick="startWorkspaceCall()">${safe(t('ch_start_meeting'))}</button>
      </header>
      <p class="sw-demo-note">${safe(t('ch_meeting_demo'))}</p>
      <div class="ch-meet-grid">
        <section class="card">
          <h3>${safe(t('ch_participants'))}</h3>
          <ul class="sw-avatar-row">${summary.participants.map(id => {
            const m = memberById(run, id);
            return m ? `<li><span class="sw-mono">${safe(monogram(m.name))}</span><span class="sw-avatar-name">${safe(m.name.split(' ')[0])}</span></li>` : '';
          }).join('')}</ul>
        </section>
        <section class="card">
          <h3>${safe(t('ch_agenda'))}</h3>
          <ol>${summary.agenda.map(a => `<li>${safe(a)}</li>`).join('')}</ol>
          <p class="muted">${safe(t('ch_local_times', { berlin: times.berlin, jakarta: times.jakarta }))}</p>
        </section>
        <section class="card">
          <h3>${safe(t('ch_related_docs'))}</h3>
          <ul class="ci-rec-list compact">
            <li>Brake-pad specifications.pdf</li>
            <li>Product certificate.pdf</li>
            <li>Import checklist.pdf</li>
          </ul>
        </section>
        <section class="card">
          <h3>${safe(t('ch_open_tasks'))}</h3>
          ${openTasks.length
            ? `<ul class="ci-rec-list compact">${openTasks.map(d => `<li><button type="button" class="ch-linkish" onclick="setRunTab('tasks');openBoardTask('${d.id}')">${safe(d.title)}</button></li>`).join('')}</ul>`
            : `<p class="muted">${safe(t('ch_no_open_tasks'))}</p>`}
        </section>
      </div>
      ${tip}
      <button type="button" class="btn outline" onclick="openChannel('technical')">${safe(t('ch_back_channels'))}</button>
    </section>`;
  }

  function summaryHtml(c, partnerId, partner) {
    const run = TB.partnerRunFor(c, partnerId);
    const report = TB.demoMeetingSummary();
    if (!Object.keys(summarySelected).length) {
      report.actions.forEach(a => { summarySelected[a.id] = true; });
    }
    return `<section class="ch-main ch-summary card">
      <p class="sw-demo-note">${safe(t('ch_ai_demo'))}</p>
      <h2>${safe(t('ch_ai_title'))}</h2>
      <p class="ch-ai-meet"><strong>${safe(report.title)}</strong></p>
      <p>${safe(t('ch_ai_participants'))}: ${safe(report.participants.map(id => (memberById(run, id) || {}).name || id).join(', '))}</p>
      <h3>${safe(t('ch_ai_summary'))}</h3>
      <p>${safe(report.summary)}</p>
      <h3>${safe(t('ch_ai_decisions'))}</h3>
      <ul class="ci-rec-list compact">${report.decisions.map(d =>
        `<li><strong>${safe(d.label)}</strong> — ${safe(d.result)}</li>`
      ).join('')}</ul>
      <h3>${safe(t('ch_ai_actions'))}</h3>
      <ul class="ch-ai-actions">${report.actions.map(a => {
        const who = memberById(run, a.assigneeId);
        return `<li><label class="prun-check"><input type="checkbox" ${summarySelected[a.id] ? 'checked' : ''} onchange="toggleSummaryAction('${a.id}', this.checked)">
          <strong>${safe(a.title)}</strong> · ${safe(who ? who.name : a.assigneeId)} · ${safe(t('sw_board_prio_' + a.priority))}</label></li>`;
      }).join('')}</ul>
      <div class="ci-actions">
        <button type="button" class="btn" onclick="applyMeetingSummaryTasks()">${safe(t('ch_ai_add_tasks'))}</button>
        <button type="button" class="btn outline" onclick="saveMeetingSummaryNote()">${safe(t('ch_ai_save_note'))}</button>
        <button type="button" class="btn outline" onclick="shareMeetingSummary()">${safe(t('ch_ai_share'))}</button>
        <button type="button" class="btn outline" onclick="downloadMeetingSummary()">${safe(t('ch_ai_download'))}</button>
        <button type="button" class="btn outline" onclick="scheduleSummaryFollowup()">${safe(t('ch_ai_followup'))}</button>
      </div>
      <button type="button" class="btn small outline" onclick="openChannel('technical')">${safe(t('ch_back_channels'))}</button>
    </section>`;
  }

  function render(c, partnerId, partner) {
    TB.ensureDemoChannels(c, partnerId);
    if (!TB.isChannelId(activeChannel) && viewMode === 'channel') activeChannel = 'technical';
    let main = '';
    if (viewMode === 'summary') main = summaryHtml(c, partnerId, partner);
    else if (viewMode === 'meetings') main = meetingsHtml(c, partnerId, partner);
    else main = threadHtml(c, partnerId, partner);
    return `<div class="ch-layout">
      ${sidebarHtml(c, partnerId, partner)}
      ${main}
    </div>`;
  }

  function withChannels(fn) {
    const c = ac();
    if (!c) return;
    const pid = typeof window.getRunPartnerId === 'function' ? window.getRunPartnerId() : null;
    const ids = TB.runPartnerIds(c);
    if (!ids.length) return;
    const partnerId = pid != null && ids.includes(Number(pid)) ? Number(pid) : ids[0];
    if (fn(c, partnerId) === false) return;
    save(c);
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  }

  window.openChannel = function (id) {
    if (!TB.isChannelId(id)) return;
    activeChannel = id;
    viewMode = 'channel';
    adaptPreview = null;
    withChannels((c, partnerId) => {
      TB.markChannelRead(c, partnerId, id);
    });
  };

  window.openChannelMeetings = function () {
    viewMode = 'meetings';
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };

  window.toggleChannelTranslate = function (id) {
    showTranslated[id] = !showTranslated[id];
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };

  window.replyChannelMessage = function (id) {
    replyToId = id;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
    const input = document.getElementById('chInput');
    if (input) input.focus();
  };

  window.clearChannelReply = function () {
    replyToId = '';
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };

  window.adaptChannelDraft = function () {
    withChannels((c, partnerId) => {
      const input = document.getElementById('chInput');
      const text = input ? input.value : '';
      const actor = TB.actingMember(c, partnerId);
      let recipient = null;
      if (activeChannel.startsWith('dm-')) recipient = memberById(TB.partnerRunFor(c, partnerId), activeChannel.slice(3));
      if (!recipient) recipient = TB.cultureComparePartner(c, partnerId, actor);
      const profile = recipient ? TB.getMemberCulturalProfile(c, partnerId, recipient.id) : TB.emptyCulturalProfile();
      adaptPreview = TB.adaptMessageForProfile(text || t('ch_adapt_sample'), profile);
      return false; // re-render without double save
    });
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };

  window.acceptChannelAdapt = function () {
    const el = document.getElementById('chAdaptText');
    const input = document.getElementById('chInput');
    if (el && input) input.value = el.value;
    adaptPreview = null;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };

  window.rejectChannelAdapt = function () {
    adaptPreview = null;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };

  window.sendChannelMessage = function () {
    withChannels((c, partnerId) => {
      const input = document.getElementById('chInput');
      const docEl = document.getElementById('chDocRef');
      const text = input ? String(input.value || '').trim() : '';
      if (!text) return false;
      const actor = TB.actingMember(c, partnerId);
      const lang = actor && TB.CHANNEL_LANGS.includes(actor.lang) ? actor.lang : uiLang();
      const translation = {};
      TB.CHANNEL_LANGS.forEach(l => {
        if (l !== lang) translation[l] = TB.simulateChannelTranslation(text, lang, l);
      });
      const msg = TB.addChannelMessage(c, partnerId, {
        channelId: activeChannel,
        memberId: actor ? actor.id : '',
        text,
        lang,
        translation,
        docRef: docEl ? docEl.value : '',
        replyTo: replyToId || '',
        at: new Date().toISOString()
      });
      if (!msg) return false;
      TB.appendRunActivity(c, partnerId, {
        memberId: actor ? actor.id : '',
        action: 'channel_message',
        targetName: TB.CHANNEL_IDS.includes(activeChannel) ? activeChannel : 'dm',
        visibility: 'shared'
      });
      TB.markChannelRead(c, partnerId, activeChannel);
      replyToId = '';
      adaptPreview = null;
      // Simulated partner reply on technical for demo feel
      if (activeChannel === 'technical' && actor && actor.companySide === 'us') {
        TB.addChannelMessage(c, partnerId, {
          channelId: 'technical',
          memberId: 'tm-siti',
          text: 'Kami sedang memeriksa dokumen impor.',
          lang: 'id',
          translation: {
            en: 'We are currently reviewing the import documents.',
            de: 'Wir prüfen gerade die Importdokumente.'
          },
          at: new Date().toISOString()
        });
      }
      if (typeof toast === 'function') toast(t('ch_sent_toast'));
    });
  };

  window.createTaskFromMessage = function (messageId) {
    withChannels((c, partnerId) => {
      const msg = TB.findChannelMessage(c, partnerId, messageId);
      if (!msg || msg.taskId) return false;
      const actor = TB.actingMember(c, partnerId);
      const run = TB.partnerRunFor(c, partnerId);
      const cat = TB.channelCategory(msg.channelId.startsWith('dm-') ? 'general' : msg.channelId);
      let assigneeIds = [];
      if (cat === 'technical') assigneeIds = ['tm-anna'];
      else if (cat === 'compliance') assigneeIds = ['tm-siti'];
      else if (cat === 'logistics') assigneeIds = ['tm-thomas'];
      else if (cat === 'commercial') assigneeIds = ['tm-budi'];
      else assigneeIds = actor ? [actor.id] : [];
      assigneeIds = assigneeIds.filter(id => run.members.some(m => m.id === id));
      const enText = (msg.translation && msg.translation.en) || (msg.lang === 'en' ? msg.text : TB.simulateChannelTranslation(msg.text, msg.lang, 'en'));
      const friday = /friday|jumat|freitag/i.test(msg.text + ' ' + enText);
      const title = String(enText).replace(/^please\s+/i, '').slice(0, 120) || t('ch_task_fallback');
      const task = TB.addBoardTask(c, partnerId, {
        title: title.charAt(0).toUpperCase() + title.slice(1),
        description: msg.text,
        category: cat,
        status: 'todo',
        priority: 'high',
        assigneeIds,
        companySide: cat === 'compliance' ? 'partner' : 'us',
        deadline: friday ? TB.nextFridayIso() : '',
        visibility: 'shared',
        createdBy: actor ? actor.id : '',
        attachmentRefs: msg.docRef ? [{ label: msg.docRef, status: 'available' }] : []
      });
      if (!task) return false;
      TB.linkChannelMessageTask(c, partnerId, messageId, task.id);
      TB.appendRunActivity(c, partnerId, {
        memberId: actor ? actor.id : '',
        action: 'message_task',
        targetName: task.title,
        visibility: 'shared'
      });
      TB.appendRunActivity(c, partnerId, {
        memberId: actor ? actor.id : '',
        action: 'task_created',
        targetName: task.title,
        visibility: 'shared'
      });
      if (typeof toast === 'function') toast(t('ch_task_created'));
    });
  };

  window.startWorkspaceCall = function () {
    withChannels((c, partnerId) => {
      const actor = TB.actingMember(c, partnerId);
      callExtras = {
        partnerId,
        fromWorkspace: true,
        agenda: TB.demoMeetingSummary().agenda.slice(),
        transcript: TB.demoMeetingSummary().transcript.slice(),
        chat: [
          { who: 'tm-markus', text: 'Sharing the agenda now.' },
          { who: 'tm-siti', text: 'Documents folder linked.' }
        ]
      };
      transcriptIdx = 0;
      if (transcriptTimer) clearInterval(transcriptTimer);
      // Reuse journey call UI when available
      if (typeof window.startCommsCall === 'function') {
        window.__swCallExtras = callExtras;
        window.startCommsCall(partnerId, 'video', null);
        // After call UI paints, inject extras via hook
        setTimeout(() => {
          if (typeof window.enhanceWorkspaceCall === 'function') window.enhanceWorkspaceCall();
        }, 100);
      } else {
        viewMode = 'summary';
      }
      return false;
    });
    // Still open partnership meetings view if call page not visible — summary path after end
  };

  window.toggleSummaryAction = function (id, on) {
    summarySelected[id] = !!on;
  };

  window.applyMeetingSummaryTasks = function () {
    withChannels((c, partnerId) => {
      const report = TB.demoMeetingSummary();
      const actor = TB.actingMember(c, partnerId);
      const day = new Date().toISOString().slice(0, 10);
      const at = n => {
        const d = new Date(Date.parse(day + 'T00:00:00Z') + n * 86400000);
        return d.toISOString().slice(0, 10);
      };
      let n = 0;
      report.actions.forEach(a => {
        if (!summarySelected[a.id]) return;
        const task = TB.addBoardTask(c, partnerId, {
          title: a.title,
          category: a.category,
          status: 'todo',
          priority: a.priority,
          assigneeIds: [a.assigneeId],
          deadline: at(a.deadlineOffset),
          createdBy: actor ? actor.id : '',
          visibility: 'shared'
        });
        if (task) {
          n += 1;
          TB.appendRunActivity(c, partnerId, {
            memberId: actor ? actor.id : '',
            action: 'task_created',
            targetName: task.title,
            visibility: 'shared'
          });
        }
      });
      if (typeof toast === 'function') toast(t('ch_ai_tasks_toast', { n }));
    });
  };

  window.saveMeetingSummaryNote = function () {
    withChannels((c, partnerId) => {
      const report = TB.demoMeetingSummary();
      const day = new Date().toISOString().slice(0, 10);
      TB.addMeetingNote(c, partnerId, {
        date: day,
        agreed: report.summary,
        next: report.actions.map(a => a.title).join('; '),
        owner: 'us',
        due: TB.nextFridayIso(day),
        visibility: 'shared'
      });
      if (typeof toast === 'function') toast(t('ch_ai_note_toast'));
    });
  };

  window.shareMeetingSummary = function () {
    withChannels((c, partnerId) => {
      const actor = TB.actingMember(c, partnerId);
      const report = TB.demoMeetingSummary();
      TB.addChannelMessage(c, partnerId, {
        channelId: 'technical',
        memberId: actor ? actor.id : 'tm-markus',
        text: t('ch_ai_share_body', { title: report.title }),
        lang: 'en',
        at: new Date().toISOString()
      });
      activeChannel = 'technical';
      viewMode = 'channel';
      if (typeof toast === 'function') toast(t('ch_ai_share_toast'));
    });
  };

  window.downloadMeetingSummary = function () {
    const report = TB.demoMeetingSummary();
    const lines = [
      report.title,
      '',
      report.summary,
      '',
      'Decisions:',
      ...report.decisions.map(d => '- ' + d.label + ': ' + d.result),
      '',
      'Actions:',
      ...report.actions.map(a => '- ' + a.title)
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'meeting-summary-demo.txt';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  window.scheduleSummaryFollowup = function () {
    withChannels((c, partnerId) => {
      const day = TB.nextFridayIso();
      TB.addMeetingNote(c, partnerId, {
        date: new Date().toISOString().slice(0, 10),
        agreed: t('ch_ai_followup_agreed'),
        next: t('ch_ai_followup_next'),
        owner: 'both',
        due: day,
        visibility: 'shared'
      });
      if (typeof toast === 'function') toast(t('ch_ai_followup_toast'));
    });
  };

  window.openMeetingSummary = function () {
    viewMode = 'summary';
    summarySelected = {};
    if (typeof go === 'function') {
      /* stay in partnership */
    }
    if (typeof setRunTab === 'function') setRunTab('comms');
    else if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };

  window.TBChannels = {
    render,
    openSummary() { viewMode = 'summary'; }
  };
})();
