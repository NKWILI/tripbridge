/* PartPakt — simulated chat, video calls, shared Meeting Pack */
(function () {
  if (!window.TBCase) return;
  const TB = window.TBCase;
  let activeChatPartner = null;
  let factoryMeetingId = null;
  /** Simulated Meet-style call (no real WebRTC room). */
  let activeCall = null;
  let callTimerHandle = null;

  function ac() {
    const c = typeof ensureCase === 'function' ? ensureCase() : null;
    if (c) TB.ensureCaseShape(c);
    return c;
  }

  function partnerCountry(companyId) {
    const co = companies.find(x => x.id === companyId);
    if (co?.country) return co.country;
    const c = ac();
    return c?.originCountry === 'Indonesia' ? 'Germany' : 'Indonesia';
  }

  function partnerOpts(companyId) {
    const co = companies.find(x => x.id === companyId);
    return TB.readinessOptsFor ? TB.readinessOptsFor(co, ac()) : { partnerType: (co && co.type) || '' };
  }

  function ensureReady(c, companyId) {
    const country = partnerCountry(companyId);
    const opts = partnerOpts(companyId);
    if (!c.partnerReadiness[companyId]) c.partnerReadiness[companyId] = TB.defaultPartnerReadiness(country, opts);
    else c.partnerReadiness[companyId] = TB.migratePartnerReadiness(c.partnerReadiness[companyId], country, opts);
    return c.partnerReadiness[companyId];
  }

  let readyOpenSections = { product: true, legal: false, logistics: false, commercial: false, aftersales: false };
  let readyAssessmentStage = 'screening'; // 'screening' | 'diligence'
  let readyShowAllActions = false;
  let readyShowNotAssessed = false;
  let pendingDocRequest = null; // { companyId, itemId } while draft sits in chat input

  function meetStatusLabel(status) {
    const key = ({
      Draft: 'cm_meet_status_draft',
      Proposed: 'cm_meet_status_proposed',
      Requested: 'cm_meet_status_requested',
      Confirmed: 'cm_meet_status_confirmed',
      Completed: 'cm_meet_status_completed',
      Cancelled: 'cm_meet_status_cancelled'
    })[status];
    return key ? t(key) : String(status || '');
  }

  function packStatusLabel(status) {
    const key = ({
      Draft: 'cm_pack_status_draft',
      Confirmed: 'cm_pack_status_confirmed',
      Requested: 'cm_pack_status_draft'
    })[status];
    return key ? t(key) : meetStatusLabel(status);
  }

  /** Interpret datetime-local wall clock in an IANA zone (handles DE DST via Intl). */
  function wallTimeInZone(localValue, timeZone) {
    if (!localValue) return null;
    const m = String(localValue).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (!m) {
      const fallback = new Date(localValue);
      return Number.isNaN(fallback.getTime()) ? null : fallback;
    }
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]), h = Number(m[4]), mi = Number(m[5]);
    const target = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}`;
    let lo = Date.UTC(y, mo - 1, d, h, mi) - 14 * 3600000;
    let hi = Date.UTC(y, mo - 1, d, h, mi) + 14 * 3600000;
    const wallOf = (ms) => {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: timeZone || 'Europe/Berlin',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date(ms));
      const get = (type) => parts.find(p => p.type === type)?.value || '00';
      return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
    };
    for (let i = 0; i < 48; i++) {
      const mid = Math.floor((lo + hi) / 2);
      const wall = wallOf(mid);
      if (wall === target) return new Date(mid);
      if (wall < target) lo = mid + 60000;
      else hi = mid - 60000;
      if (lo > hi) break;
    }
    return new Date(Date.UTC(y, mo - 1, d, h, mi));
  }

  function formatDualZones(localValue, timeZone) {
    if (!localValue) return '';
    const d = wallTimeInZone(localValue, timeZone || 'Europe/Berlin') || new Date(localValue);
    if (Number.isNaN(d.getTime())) return safe(localValue);
    const fmt = (tz, label) => {
      try {
        return `${label}: ${new Intl.DateTimeFormat('en-GB', { timeZone: tz, dateStyle: 'medium', timeStyle: 'short' }).format(d)}`;
      } catch (_) {
        return `${label}: ${d.toISOString()}`;
      }
    };
    return `${fmt('Europe/Berlin', 'Berlin')} · ${fmt('Asia/Jakarta', 'Jakarta')}`;
  }

  function ensureConversation(c, companyId) {
    if (!c.conversations[companyId]) {
      const co = companies.find(x => x.id === companyId);
      c.conversations[companyId] = {
        messages: [{
          id: 'seed-' + companyId,
          from: 'them',
          text: `Thank you for your interest (SIMULATED reply from ${co?.name || 'partner'}). We can discuss distribution coverage, warehouse capacity and after-sales support. This message is not from a real company.`,
          ts: new Date().toISOString(),
          kind: 'text'
        }],
        unanswered: []
      };
    }
    return c.conversations[companyId];
  }

  function companyById(id) {
    if (id == null) return null;
    return companies.find(x => x.id === id || x.id === Number(id) || String(x.id) === String(id)) || null;
  }

  function resolvePartner(c) {
    const raw = c?.selectedPartners?.[0];
    if (raw == null) return null;
    return companyById(raw);
  }

  function shortlistedCompanies(c) {
    if (!c) return [];
    const ids = Array.from(new Set([...(c.shortlistedPartners || [])].map(Number).filter(Number.isFinite)));
    return ids.map(companyById).filter(Boolean);
  }

  /** Partners of this case in the current direction (shortlist + selected), for the switcher. */
  function commsPartnerList(c, partner) {
    if (!c) return [];
    const target = TB.resolveCaseTradeContext ? TB.resolveCaseTradeContext(c).targetPartnerCountry : c.targetCountry;
    const list = shortlistedCompanies(c).filter(co => !target || co.country === target);
    if (partner && !list.some(co => Number(co.id) === Number(partner.id))) list.unshift(partner);
    return list;
  }

  /** Prefer existing selection; auto-pick only when exactly one shortlisted partner and none selected. */
  function ensureCommsPartnerContext(c) {
    if (!c) return null;
    const existing = resolvePartner(c);
    if (existing) return existing;
    const target = TB.resolveCaseTradeContext ? TB.resolveCaseTradeContext(c).targetPartnerCountry : c.targetCountry;
    const list = shortlistedCompanies(c).filter(co => !target || co.country === target);
    if (list.length === 1) {
      const id = list[0].id;
      c.selectedPartners = [id];
      if (typeof TB.shortlistPartner === 'function') TB.shortlistPartner(c, id);
      touchCase(c);
      persist();
      return list[0];
    }
    return null;
  }

  window.selectCommsPartner = function (companyId) {
    const c = ac();
    if (!c) return;
    const co = companyById(companyId);
    if (!co) return;
    const numId = co.id;
    // Preserve conversation history; only change active partner context
    c.selectedPartners = [numId, ...(c.selectedPartners || []).filter(x => Number(x) !== Number(numId))];
    if (typeof TB.shortlistPartner === 'function') TB.shortlistPartner(c, numId);
    activeChatPartner = numId;
    touchCase(c);
    persist();
    renderComms();
    const btn = document.querySelector('#commsCaseStrip .rx-switch-btn.on');
    if (btn) btn.focus();
  };

  function partnershipLabel(c) {
    if (!c) return '';
    if (c.objective === 'find_manufacturer') return t('cm_label_mfr');
    if (c.objective === 'find_supplier') return t('cm_label_supplier');
    if (c.objective === 'find_buyers') return t('cm_label_buyer');
    return t('cm_label_distributor');
  }

  function selectedProductLabel(c) {
    const primary = TB.primaryCaseProduct(c);
    return primary ? (primary.customLabel || primary.label) : (c.productDescription || '');
  }

  /** All case products in the UI language — display only (selectedProductLabel feeds saved pitch text). */
  function caseProductsLabelL(c) {
    const entries = TB.caseProductEntries ? TB.caseProductEntries(c).filter(p => p && (p.id || p.customLabel)) : [];
    if (!entries.length) return selectedProductLabel(c);
    return entries.map(p => (p.custom || typeof productLabelL !== 'function') ? (p.customLabel || p.label || '') : productLabelL(p.id, p.label)).filter(Boolean).join(', ');
  }

  window.showCommsTab = function (tab) {
    const allowed = ['chat', 'docs', 'call', 'meetings', 'prep'];
    const key = allowed.includes(tab) ? tab : 'chat';
    // After the agreement the chat is in the team channels.
    if (key === 'chat' && window.currentPage === 'meetings' && window.TBPartnerSpace && window.TBPartnerSpace.isSigned(ac())) {
      window.openPartnerTab('chat');
      window.openChannel('general');
      return;
    }
    const map = { chat: 'commsChat', docs: 'commsDocs', call: 'commsCall', meetings: 'commsMeetings', prep: 'commsPrep' };
    Object.keys(map).forEach(k => {
      const el = byId(map[k]);
      if (el) el.style.display = k === key ? '' : 'none';
    });
    document.querySelectorAll('#commsTabs .tab').forEach(b => {
      const on = b.dataset.comms === key;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (key === 'chat') renderCommsChat();
    if (key === 'docs') renderCommsDocs();
    if (key === 'call') renderCommsCall();
    if (key === 'meetings') { renderMeetingScheduler(); if (typeof renderMeetings === 'function') renderMeetings(); }
    if (key === 'prep') renderMeetingPrep();
  };

  window.renderComms = function () {
    const c = ac();
    const partner = ensureCommsPartnerContext(c);
    const product = selectedProductLabel(c);
    if (byId('commsPageTitle')) byId('commsPageTitle').textContent = t('meetings_h1');
    if (byId('commsPageLead')) {
      byId('commsPageLead').textContent = partner
        ? `${safe(c.companyName || t('mi_your_company'))} → ${safe(partner.name.replace(' (FICTIONAL)', ''))}`
        : t('cm_empty_lead');
    }
    const tabs = document.querySelectorAll('#commsTabs .tab');
    const tabNodes = [...document.querySelectorAll('#commsTabs .tab')];
    const tabIcon = { chat: 'meetings', docs: 'clipboard-list', call: 'video', meetings: 'calendar', prep: 'lightbulb' };
    tabNodes.forEach(btn => {
      const k = btn.dataset.comms;
      const label = t('cm_tab_' + k);
      btn.innerHTML = `${typeof tbIcon === 'function' ? tbIcon(tabIcon[k], 18) : ''}<span>${safe(label)}</span>`;
    });

    const strip = byId('commsCaseStrip');
    if (strip) {
      const list = commsPartnerList(c, partner);
      strip.innerHTML = partner && list.length > 1
        ? `<div class="rx-switch cm-switch" role="group" aria-label="${safe(t('rx_switch_label'))}">
            <span class="rx-switch-label">${safe(t('rx_switch_label'))}</span>
            ${list.map(co => {
              const on = Number(co.id) === Number(partner.id);
              return `<button type="button" class="rx-switch-btn${on ? ' on' : ''}" aria-pressed="${on}" onclick="selectCommsPartner(${co.id})"><span class="rx-switch-name">${safe(co.name.replace(' (FICTIONAL)', ''))}</span></button>`;
            }).join('')}
          </div>`
        : '';
    }
    if (byId('commsPageLead') && partner) {
      byId('commsPageLead').innerHTML = `<span class="cm-lead-pair">${safe(c.companyName || t('mi_your_company'))} → ${safe(partner.name.replace(' (FICTIONAL)', ''))}</span>
        <span class="cm-lead-meta">${safe(caseProductsLabelL(c))} · ${safe(countryLabel(partner.country))}</span>
        <button type="button" class="linklike cm-lead-link" onclick="go('readiness')">${safe(t('cm_open_readiness'))}</button>`;
    }

    const tabsEl = byId('commsTabs');
    const layoutEl = tabsEl && tabsEl.closest('.cm-layout');
    if (layoutEl) layoutEl.classList.toggle('no-nav', !partner);
    if (!partner) {
      if (tabsEl) tabsEl.style.display = 'none';
      ['commsChat', 'commsDocs', 'commsCall', 'commsMeetings', 'commsPrep'].forEach(id => {
        const el = byId(id); if (el) el.style.display = id === 'commsChat' ? '' : 'none';
      });
      if (byId('commsChat')) {
        const shortlisted = shortlistedCompanies(c);
        if (shortlisted.length) {
          byId('commsChat').innerHTML = `<div class="empty pr-empty">
            <strong style="display:block;color:var(--ink);font-size:16px;margin-bottom:6px">${t('cm_select_shortlist_title')}</strong>
            <p style="margin:0 0 12px;color:var(--muted)">${t('cm_select_shortlist_body')}</p>
            <div class="comms-shortlist-pick" role="list">
              ${shortlisted.map(p => `
                <div class="comms-shortlist-row" role="listitem">
                  <div>
                    <strong>${safe(p.name.replace(' (FICTIONAL)', ''))}</strong>
                    <div class="muted">${safe(p.city)}, ${safe(p.country)} · ${safe(p.type)}</div>
                  </div>
                  <button type="button" class="btn small" onclick="selectCommsPartner(${p.id})">${t('cm_prepare_communication')}</button>
                </div>`).join('')}
            </div>
            <button class="btn outline" style="margin-top:14px" onclick="go('partners')">${t('pr_find_partners')}</button>
          </div>`;
        } else {
          byId('commsChat').innerHTML = `<div class="empty pr-empty">
            <strong style="display:block;color:var(--ink);font-size:16px;margin-bottom:6px">${t('cm_empty_title')}</strong>
            ${t('cm_empty_body_shortlist')}<br>
            <button class="btn" style="margin-top:14px" onclick="go('partners')">${t('pr_find_partners')}</button>
          </div>`;
        }
      }
      return;
    }

    if (tabsEl) tabsEl.style.display = '';
    if (!activeChatPartner || Number(activeChatPartner) !== Number(partner.id)) activeChatPartner = partner.id;
    const active = document.querySelector('#commsTabs .tab.active');
    const wanted = active?.dataset.comms || 'chat';
    showCommsTab(wanted === 'chat' && TB.isRunUnlocked(c, partner.id) ? 'meetings' : wanted);
  };

  function ensurePitchState() {
    if (!window.state.pitch) window.state.pitch = { name: '', offer: '', ask: '', outline: '', valueProp: '' };
    const p = window.state.profile || {};
    const c = ac();
    if (!window.state.pitch.name && (c?.companyName || p.companyName)) {
      window.state.pitch.name = c?.companyName || p.companyName;
    }
    if (!window.state.pitch.offer && selectedProductLabel(c)) {
      window.state.pitch.offer = selectedProductLabel(c);
    }
    if (!window.state.pitch.ask && c?.objective) {
      window.state.pitch.ask = partnershipLabel(c);
    }
    return window.state.pitch;
  }

  window.renderPitchBuilder = function () {
    renderMeetingPrep();
  };

  window.savePitchFields = function () {
    const pitch = ensurePitchState();
    pitch.name = byId('prepPitchName')?.value || byId('pitchName')?.value || '';
    pitch.offer = byId('prepPitchOffer')?.value || byId('pitchOffer')?.value || '';
    pitch.ask = byId('prepPitchAsk')?.value || byId('pitchAsk')?.value || '';
    pitch.valueProp = byId('prepPitchValue')?.value || pitch.valueProp || '';
    if (byId('pitchName')) byId('pitchName').value = pitch.name;
    if (byId('pitchOffer')) byId('pitchOffer').value = pitch.offer;
    if (byId('pitchAsk')) byId('pitchAsk').value = pitch.ask;
    persist();
  };

  window.renderCommsChat = function () {
    const node = byId('commsChat');
    if (!node) return;
    const c = ac();
    const partner = resolvePartner(c);
    if (!partner) {
      renderComms();
      return;
    }
    // Shortlisted partners on this case can open separate threads without mixing cases
    const ids = Array.from(new Set([...(c.shortlistedPartners || []), ...(c.selectedPartners || [])].map(Number)));
    const partners = ids.map(id => companies.find(x => x.id === id)).filter(Boolean);
    if (!partners.length) partners.push(partner);
    if (!activeChatPartner || !partners.some(p => Number(p.id) === Number(activeChatPartner))) activeChatPartner = partner.id;
    const conv = ensureConversation(c, activeChatPartner);
    touchCase(c);
    const activeCo = companies.find(x => Number(x.id) === Number(activeChatPartner));

    node.innerHTML = `<div class="comms-shell cm-chat">
      <div class="comms-pane">
        <div class="comms-banner">${t('cm_chat_banner')}</div>
        <div class="comms-callbar" role="toolbar" aria-label="${t('cm_call_toolbar')}">
          <button type="button" class="btn small" onclick="startCommsCall(${activeChatPartner},'video')">${t('cm_start_video')}</button>
          <button type="button" class="btn small outline" onclick="startCommsCall(${activeChatPartner},'audio')">${t('cm_start_audio')}</button>
          <span class="mi-meta">${t('cm_call_demo_note')}</span>
        </div>
        <div class="comms-msgs" id="commsMsgs">${conv.messages.map(m => `<div class="msg ${m.from === 'me' ? 'me' : 'them'}">${safe(m.text)}<span class="meta">${m.from === 'me' ? t('cm_you') : t('cm_sim_partner')}${m.kind === 'doc_request' ? ` · ${t('cm_doc_msg')}` : ''} · ${new Date(m.ts).toLocaleString(typeof window.uiLocale === 'function' ? window.uiLocale() : undefined)}</span></div>`).join('')}</div>
        ${pendingDocRequest && Number(pendingDocRequest.companyId) === Number(activeChatPartner) ? `<div class="notice" style="margin:0;border-radius:0">${t('cm_draft_ready')}</div>` : ''}
        <div class="comms-compose">
          <input id="chatInput" maxlength="700" placeholder="${t('cm_chat_ph')}" onkeydown="if(event.key==='Enter')sendChatMessage()">
          <button class="btn" onclick="sendChatMessage()">${t('cm_send')}</button>
        </div>
      </div>
    </div>`;
    const box = byId('commsMsgs');
    if (box) box.scrollTop = box.scrollHeight;
  };

  window.openChatThread = function (id) {
    activeChatPartner = id;
    const c = ac();
    if (c && !c.selectedPartners.includes(id)) {
      c.selectedPartners = [id, ...c.selectedPartners];
      touchCase(c); persist();
    }
    renderCommsChat();
  };

  window.sendChatMessage = function () {
    const input = byId('chatInput');
    const text = (input?.value || '').trim();
    if (!text || !activeChatPartner) return;
    const c = ac();
    const conv = ensureConversation(c, activeChatPartner);
    const linkedItemId = pendingDocRequest?.companyId === activeChatPartner
      ? pendingDocRequest.itemId
      : (input?.dataset?.readyItemId || null);
    conv.messages.push({
      id: 'm-' + Date.now(),
      from: 'me',
      text,
      ts: new Date().toISOString(),
      kind: linkedItemId ? 'doc_request' : 'text',
      readyItemId: linkedItemId || null
    });
    if (linkedItemId) {
      const pr = ensureReady(c, activeChatPartner);
      const item = pr.items.find(i => i.id === linkedItemId);
      if (item) {
        item.status = 'requested';
        item.requestedAt = new Date().toISOString();
      }
      const docs = TB.documentRequestsForPartner(c, activeChatPartner);
      const dr = docs.find(x => x.itemId === linkedItemId && x.status !== 'closed')
        || (pendingDocRequest?.docRequestId ? docs.find(x => x.id === pendingDocRequest.docRequestId) : null);
      if (dr) {
        dr.status = 'requested';
        dr.messageId = conv.messages[conv.messages.length - 1]?.id || null;
        dr.updatedAt = new Date().toISOString();
      }
      TB.syncActionPlan(c, activeChatPartner, partnerCountry(activeChatPartner), partnerOpts(activeChatPartner));
      pendingDocRequest = null;
      if (input) delete input.dataset.readyItemId;
      toast(t('toast_cm_docs_sent'));
    }
    // Simulated auto-reply for diligence keywords
    let reply = 'Thanks — we noted your question (SIMULATED). Our team can share high-level capability notes in a follow-up call. Not a real company response.';
    if (/nib|kbli|registr/i.test(text)) reply = 'SIMULATED: We can share NIB/KBLI excerpts under NDA for diligence. This is not legal verification.';
    else if (/api-?u|import/i.test(text)) reply = 'SIMULATED: Importer identification (API-U) depends on the product HS — we can discuss who acts as importer of record.';
    else if (/warehouse|logistic/i.test(text)) reply = 'SIMULATED: We operate a warehouse in Greater Jakarta / West Java — not verified; ask for the address and capacity.';
    else if (/after-?sales|service|technician|warranty/i.test(text)) reply = 'SIMULATED: After-sales coverage is a key topic — we can outline technician coverage before any appointment.';
    else if (/eori|handelsregister|vat/i.test(text)) reply = 'SIMULATED: We can share register / VAT / EORI references for diligence. This is not legal verification.';
    setTimeout(() => {
      const c2 = ac();
      const conv2 = ensureConversation(c2, activeChatPartner);
      conv2.messages.push({ id: 'm-' + Date.now(), from: 'them', text: reply, ts: new Date().toISOString(), kind: 'text' });
      touchCase(c2); persist();
      if (currentPage === 'meetings') renderCommsChat();
    }, 600);
    input.value = '';
    touchCase(c); persist();
    renderCommsChat();
  };

  window.askInChat = function (companyId, question) {
    activeChatPartner = companyId;
    go('meetings');
    setTimeout(() => {
      const c = ac();
      if (!c.selectedPartners.includes(companyId)) {
        c.selectedPartners = [companyId, ...c.selectedPartners];
      }
      const conv = ensureConversation(c, companyId);
      conv.messages.push({ id: 'm-' + Date.now(), from: 'me', text: question, ts: new Date().toISOString(), kind: 'request' });
      conv.unanswered = conv.unanswered || [];
      conv.unanswered.push(question);
      touchCase(c); persist();
      showCommsTab('chat');
      toast(t('toast_cm_question_added'));
    }, 50);
  };

  window.renderCommsVideo = function () { showCommsTab('call'); };

  function stopLocalMedia() {
    if (activeCall?.localStream) {
      activeCall.localStream.getTracks().forEach(tr => tr.stop());
      activeCall.localStream = null;
    }
  }

  function clearCallTimer() {
    if (callTimerHandle) {
      clearInterval(callTimerHandle);
      callTimerHandle = null;
    }
  }

  function callElapsedLabel() {
    if (!activeCall?.startedAt) return '00:00';
    const sec = Math.max(0, Math.floor((Date.now() - activeCall.startedAt) / 1000));
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function partnerInitials(partner) {
    if (partner?.initials) return partner.initials;
    const name = (partner?.name || 'P').replace(' (FICTIONAL)', '');
    return name.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'P';
  }

  async function attachSelfPreview() {
    if (!activeCall || activeCall.mode !== 'video' || !activeCall.camOn) return;
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      stopLocalMedia();
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (!activeCall || !activeCall.camOn) {
        stream.getTracks().forEach(tr => tr.stop());
        return;
      }
      activeCall.localStream = stream;
      const v = byId('callSelfVideo');
      if (v) {
        v.srcObject = stream;
        v.style.display = 'block';
        v.play?.().catch(() => {});
      }
    } catch (e) {
      /* Camera optional — avatar fallback stays visible */
    }
  }

  window.startCommsCall = function (partnerId, mode, meetingId) {
    const c = ac();
    const id = Number(partnerId || activeChatPartner || c?.selectedPartners?.[0]);
    const partner = companies.find(x => Number(x.id) === id);
    if (!partner) {
      toast(t('cm_call_need_partner'));
      return;
    }
    if (!c.selectedPartners.includes(id)) {
      c.selectedPartners = [id, ...c.selectedPartners];
    }
    TB.shortlistPartner(c, id);
    activeChatPartner = id;
    stopLocalMedia();
    clearCallTimer();
    activeCall = {
      partnerId: id,
      mode: mode === 'audio' ? 'audio' : 'video',
      micOn: true,
      camOn: mode !== 'audio',
      sharing: false,
      startedAt: Date.now(),
      meetingId: meetingId || null,
      localStream: null
    };
    // Log a simulated system line in chat
    const conv = ensureConversation(c, id);
    conv.messages.push({
      id: 'm-' + Date.now(),
      from: 'me',
      text: mode === 'audio' ? t('cm_call_started_audio') : t('cm_call_started_video'),
      ts: new Date().toISOString(),
      kind: 'call_event'
    });
    c.videoCalls = c.videoCalls || [];
    c.videoCalls.push({
      id: 'live-' + Date.now().toString(36),
      partnerId: id,
      proposedAt: new Date().toISOString(),
      purpose: mode === 'audio' ? 'Voice call (demo)' : 'Video call (demo)',
      status: 'In progress',
      meetingId: meetingId || null,
      mode: activeCall.mode
    });
    touchCase(c); persist();
    if (window.__swCallExtras && window.__swCallExtras.fromWorkspace && typeof go === 'function') {
      go('meetings');
    }
    showCommsTab('call');
    callTimerHandle = setInterval(() => {
      const el = byId('callTimer');
      if (el) el.textContent = callElapsedLabel();
    }, 1000);
    if (activeCall.mode === 'video' && activeCall.camOn) attachSelfPreview();
    toast(t('cm_call_joined_toast'));
  };

  window.joinMeetingCall = function (meetingId) {
    const m = (window.state.meetings || []).find(x => x.id === meetingId || String(x.id) === String(meetingId));
    if (!m) return;
    startCommsCall(m.companyId, m.format === 'in_person' ? 'audio' : 'video', m.id);
  };

  window.toggleCallMic = function () {
    if (!activeCall) return;
    activeCall.micOn = !activeCall.micOn;
    renderCommsCall();
  };

  window.toggleCallCam = function () {
    if (!activeCall) return;
    if (activeCall.mode === 'audio') {
      activeCall.mode = 'video';
      activeCall.camOn = true;
      renderCommsCall();
      attachSelfPreview();
      return;
    }
    activeCall.camOn = !activeCall.camOn;
    if (!activeCall.camOn) stopLocalMedia();
    renderCommsCall();
    if (activeCall.camOn) attachSelfPreview();
  };

  window.toggleCallShare = function () {
    if (!activeCall) return;
    activeCall.sharing = !activeCall.sharing;
    renderCommsCall();
    toast(activeCall.sharing ? t('cm_call_share_on') : t('cm_call_share_off'));
  };

  window.endCommsCall = function () {
    if (!activeCall) {
      showCommsTab('chat');
      return;
    }
    const c = ac();
    const pid = activeCall.partnerId;
    const duration = callElapsedLabel();
    const fromWorkspace = !!(window.__swCallExtras && window.__swCallExtras.fromWorkspace);
    stopLocalMedia();
    clearCallTimer();
    const live = (c.videoCalls || []).filter(v => v.partnerId === pid && v.status === 'In progress');
    live.forEach(v => { v.status = 'Completed'; v.endedAt = new Date().toISOString(); });
    if (activeCall.meetingId) {
      const m = (window.state.meetings || []).find(x => x.id === activeCall.meetingId);
      if (m && m.status === 'Confirmed') m.status = 'Completed';
    }
    const conv = ensureConversation(c, pid);
    conv.messages.push({
      id: 'm-' + Date.now(),
      from: 'them',
      text: t('cm_call_ended_msg', { duration }),
      ts: new Date().toISOString(),
      kind: 'call_event'
    });
    activeCall = null;
    touchCase(c); persist();
    if (fromWorkspace) {
      window.__swCallExtras = null;
      toast(t('cm_call_ended_toast'));
      if (typeof window.openMeetingSummary === 'function') {
        if (typeof go === 'function') go('partnership');
        setTimeout(() => {
          if (typeof setRunTab === 'function') setRunTab('comms');
          window.openMeetingSummary();
        }, 50);
      } else {
        renderCommsCall();
      }
      return;
    }
    renderCommsCall();
    toast(t('cm_call_ended_toast'));
  };

  window.renderCommsCall = function () {
    const node = byId('commsCall');
    if (!node) return;
    const c = ac();
    const partnerId = activeCall?.partnerId || activeChatPartner || c?.selectedPartners?.[0];
    const partner = companies.find(x => Number(x.id) === Number(partnerId));
    if (!partner) {
      node.innerHTML = `<div class="empty">${t('cm_call_need_partner')}</div>`;
      return;
    }
    const displayName = partner.name.replace(' (FICTIONAL)', '');
    const youLabel = c.companyName || t('cm_you');

    if (!activeCall) {
      node.innerHTML = `<div class="meet-room meet-idle">
        <span class="meet-status-chip">${t('cm_call_sim_badge')}</span>
        <h3 style="margin:16px 0 8px;color:#fff">${t('cm_call_idle_title')}</h3>
        <p class="muted" style="max-width:420px;margin:0 auto 18px;color:#a9b4c4">${t('cm_call_idle_body', { partner: displayName })}</p>
        <div>
          <button class="btn" onclick="startCommsCall(${partner.id},'video')">${t('cm_start_video')}</button>
          <button class="btn outline" onclick="startCommsCall(${partner.id},'audio')">${t('cm_start_audio')}</button>
        </div>
      </div>`;
      return;
    }

    const partnerMute = false;
    const camClass = activeCall.camOn ? '' : 'cam-off';
    const micClass = activeCall.micOn ? '' : 'muted-mic';
    node.innerHTML = `<div class="meet-room" role="region" aria-label="${t('cm_tab_call')}">
      <div class="meet-room-top">
        <div>
          <strong>${safe(displayName)}</strong>
          <span class="muted" style="font-size:12px">${safe(partner.city)} · ${activeCall.mode === 'audio' ? t('cm_call_mode_audio') : t('cm_call_mode_video')}${activeCall.sharing ? ` · ${t('cm_call_sharing')}` : ''}</span>
        </div>
        <div style="text-align:right">
          <span class="meet-status-chip" id="callTimer">${callElapsedLabel()}</span>
          <div class="muted" style="font-size:12px;margin-top:6px">${t('cm_call_sim_badge')}</div>
        </div>
      </div>
      <div class="meet-stage">
        <div class="meet-tile ${partnerMute ? 'muted-mic' : ''}" aria-label="${safe(displayName)}">
          ${typeof companyLogoHtml === 'function'
            ? companyLogoHtml(partner, { className: 'meet-avatar' })
            : `<div class="meet-avatar" aria-hidden="true">${safe(partnerInitials(partner))}</div>`}
          <span class="meet-tile-label">${safe(displayName)}</span>
        </div>
        <div class="meet-side">
          <div class="meet-tile self ${camClass} ${micClass}" aria-label="${safe(youLabel)}">
            <video id="callSelfVideo" playsinline muted autoplay></video>
            <div class="meet-avatar" id="callSelfAvatar" aria-hidden="true">${safe((youLabel || 'Y').slice(0, 2).toUpperCase())}</div>
            <span class="meet-tile-label">${safe(youLabel)}${activeCall.micOn ? '' : ` · ${t('cm_call_muted')}`}</span>
          </div>
          <p class="muted" style="font-size:12px;color:#a9b4c4;margin:0">${t('cm_call_controls_hint')}</p>
        </div>
      </div>
      <div class="meet-controls" role="toolbar" aria-label="${t('cm_call_toolbar')}">
        <button type="button" class="meet-ctrl ${activeCall.micOn ? '' : 'off'}" onclick="toggleCallMic()" title="${t('cm_call_mic')}" aria-pressed="${!activeCall.micOn}">${activeCall.micOn ? '🎤' : '🔇'}</button>
        <button type="button" class="meet-ctrl ${activeCall.camOn ? '' : 'off'}" onclick="toggleCallCam()" title="${t('cm_call_cam')}" aria-pressed="${!activeCall.camOn}">${activeCall.camOn ? '📷' : '🚫'}</button>
        <button type="button" class="meet-ctrl ${activeCall.sharing ? '' : 'off'}" onclick="toggleCallShare()" title="${t('cm_call_share')}" aria-pressed="${!!activeCall.sharing}">🖥️</button>
        <button type="button" class="meet-ctrl end" onclick="endCommsCall()">${t('cm_call_leave')}</button>
      </div>
      <div id="swCallExtras" class="sw-call-extras" hidden></div>
    </div>`;
    if (activeCall.camOn && activeCall.mode === 'video') {
      if (activeCall.localStream) {
        const v = byId('callSelfVideo');
        if (v) {
          v.srcObject = activeCall.localStream;
          v.style.display = 'block';
        }
      } else {
        attachSelfPreview();
      }
    }
    if (typeof window.enhanceWorkspaceCall === 'function') window.enhanceWorkspaceCall();
  };

  /** Package 4: agenda, transcript and culture tip for Shared Workspace calls. */
  window.enhanceWorkspaceCall = function () {
    const extras = window.__swCallExtras;
    const host = byId('swCallExtras');
    if (!extras || !extras.fromWorkspace || !host || !activeCall) {
      if (host) host.hidden = true;
      return;
    }
    host.hidden = false;
    const lines = (extras.transcript || []).slice(0, Math.max(1, extras._shown || 1));
    extras._shown = Math.min((extras.transcript || []).length, (extras._shown || 1));
    const tip = (typeof window.TBCultureTips !== 'undefined' && window.TBCultureTips.tipHtml && ac())
      ? window.TBCultureTips.tipHtml(ac(), extras.partnerId, { limit: 1, titleKey: 'ci_tip_meetings' })
      : '';
    host.innerHTML = `
      <div class="sw-call-panel">
        <strong>${t('ch_agenda')}</strong>
        <ol>${(extras.agenda || []).map(a => `<li>${safe(a)}</li>`).join('')}</ol>
        <strong>${t('ch_live_transcript')}</strong>
        <ul class="sw-call-transcript">${lines.map(l =>
          `<li><span class="ch-lang">${safe((l.lang || 'en').toUpperCase())}</span> ${safe(l.text)}
            ${l.lang && l.lang !== ((window.state && state.lang) || 'en')
              ? `<span class="ch-sim">${safe(typeof TBCase !== 'undefined' && TBCase.simulateChannelTranslation
                ? TBCase.simulateChannelTranslation(l.text, l.lang, (state && state.lang) || 'en')
                : l.text)}</span>` : ''}</li>`
        ).join('')}</ul>
        <p class="sw-demo-note">${t('ch_transcript_demo')}</p>
        ${tip || ''}
        <button type="button" class="btn small outline" onclick="advanceCallTranscript()">${t('ch_transcript_next')}</button>
      </div>`;
  };

  window.advanceCallTranscript = function () {
    const extras = window.__swCallExtras;
    if (!extras || !extras.transcript) return;
    extras._shown = Math.min(extras.transcript.length, (extras._shown || 1) + 1);
    if (typeof window.enhanceWorkspaceCall === 'function') window.enhanceWorkspaceCall();
  };

  /* —— Document requests (from readiness gaps / actions) —— */
  window.renderCommsDocs = function () {
    const node = byId('commsDocs');
    if (!node) return;
    const c = ac();
    const partner = resolvePartner(c);
    if (!partner) { node.innerHTML = ''; return; }
    const country = partnerCountry(partner.id);
    const opts = partnerOpts(partner.id);
    ensureReady(c, partner.id);
    const list = TB.syncDocumentRequestsFromGaps(c, partner.id, country, opts);
    touchCase(c); persist();
    const open = list.filter(dr => dr.status !== 'closed');
    const focusId = pendingDocRequest
      && Number(pendingDocRequest.companyId) === Number(partner.id)
      ? pendingDocRequest.docRequestId : null;
    const ordered = focusId
      ? [...open].sort((a, b) => (b.id === focusId) - (a.id === focusId))
      : open;
    const RESP_KEY = {
      confirmed: 'pr_resp_confirmed',
      missing: 'pr_resp_missing',
      needs_verification: 'pr_resp_needs',
      not_applicable: 'pr_resp_na'
    };
    node.innerHTML = `<div class="card">
      <div class="split"><div>
        <h3 style="margin:0">${t('cm_docs_title')}</h3>
        <p class="muted" style="margin:4px 0 0;font-size:12px">${t('cm_docs_lead')}</p>
      </div>
        <button class="btn small outline" onclick="refreshDocRequests()">${t('cm_docs_refresh')}</button></div>
      ${ordered.length ? ordered.map(dr => {
        const item = ensureReady(c, partner.id).items.find(i => i.id === dr.itemId);
        const readyStatus = item ? TB.assessmentResponseFromItem(item) : '';
        return `<div class="ready-action${dr.id === focusId ? ' is-focus' : ''}" data-dr="${safe(dr.id)}">
          <div class="split" style="gap:10px;align-items:flex-start">
            <div style="flex:1;min-width:0">
              <h4 class="ready-action-title">${safe(readyItemText(dr.itemId, 'title', dr.title, c.partnerReadiness[partner.id]))}</h4>
              ${item ? `<p class="muted" style="margin:4px 0 0;font-size:12px">${t('cm_docs_ready')}: ${safe(t(RESP_KEY[readyStatus] || 'pr_resp_needs'))}</p>` : ''}
              <div class="formgroup" style="margin-top:8px"><label>${t('cm_docs_draft')}</label>
                <textarea rows="3" onchange="updateDocRequest('${dr.id}','draftMessage',this.value)">${safe(dr.draftMessage)}</textarea>
              </div>
              <div class="formgroup"><label>${t('cm_docs_evidence')}</label>
                <input value="${safe(dr.evidenceNote || '')}" onchange="updateDocRequest('${dr.id}','evidenceNote',this.value)" placeholder="${t('cm_docs_evidence_ph')}">
              </div>
            </div>
            <span class="badge">${safe(t('cm_docs_status_' + dr.status) || dr.status)}</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">
            ${dr.status === 'draft' ? `<button class="btn small" onclick="sendDocRequestToChat('${dr.id}')">${t('cm_docs_send')}</button>` : ''}
            ${dr.status === 'requested' ? `<button class="btn small" onclick="setDocRequestStatus('${dr.id}','received')">${t('cm_docs_received')}</button>` : ''}
            ${dr.status === 'received' ? `<button class="btn small outline" onclick="openPartnerTab('documents','list')">${t('cm_docs_assess')}</button>` : ''}
            ${dr.status !== 'closed' ? `<button class="btn small outline" onclick="setDocRequestStatus('${dr.id}','closed')">${t('cm_docs_close')}</button>` : ''}
          </div>
          ${dr.status === 'received' ? `<p class="mi-meta" style="margin:8px 0 0">${t('cm_docs_received_note')}</p>` : ''}
        </div>`;
      }).join('') : `<div class="empty">${t('cm_docs_empty')}</div>`}
    </div>`;
    if (focusId) {
      pendingDocRequest = null;
      const focused = node.querySelector('.ready-action.is-focus');
      if (focused && typeof focused.scrollIntoView === 'function') {
        focused.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  };

  window.refreshDocRequests = function () {
    const c = ac();
    const partner = resolvePartner(c);
    if (!partner) return;
    TB.syncDocumentRequestsFromGaps(c, partner.id, partnerCountry(partner.id), partnerOpts(partner.id));
    touchCase(c); persist();
    toast(t('toast_cm_docs_refresh'));
    renderCommsDocs();
  };

  window.updateDocRequest = function (drId, field, value) {
    const c = ac();
    const partner = resolvePartner(c);
    if (!partner) return;
    const list = TB.documentRequestsForPartner(c, partner.id);
    const dr = list.find(x => x.id === drId);
    if (!dr) return;
    if (field === 'draftMessage') dr.draftMessage = String(value || '').slice(0, 2000);
    if (field === 'evidenceNote') dr.evidenceNote = String(value || '').slice(0, 500);
    dr.updatedAt = new Date().toISOString();
    touchCase(c); persist();
  };

  window.sendDocRequestToChat = function (drId) {
    const c = ac();
    const partner = resolvePartner(c);
    if (!partner) return;
    const list = TB.documentRequestsForPartner(c, partner.id);
    const dr = list.find(x => x.id === drId);
    if (!dr) return;
    const text = (dr.draftMessage || '').trim();
    if (!text) { toast(t('toast_cm_docs_empty')); return; }
    activeChatPartner = partner.id;
    const conv = ensureConversation(c, partner.id);
    const msgId = 'm-' + Date.now();
    conv.messages.push({
      id: msgId,
      from: 'me',
      text: text + ' (' + t('cm_simulated') + ')',
      ts: new Date().toISOString(),
      kind: 'doc_request',
      readyItemId: dr.itemId || null,
      docRequestId: dr.id
    });
    dr.status = 'requested';
    dr.messageId = msgId;
    dr.updatedAt = new Date().toISOString();
    if (dr.itemId) {
      const pr = ensureReady(c, partner.id);
      const item = pr.items.find(i => i.id === dr.itemId);
      if (item && TB.normalizeReadyStatus(item.status) === 'unknown') {
        item.status = 'requested';
        item.requestedAt = new Date().toISOString();
      }
      TB.syncActionPlan(c, partner.id, partnerCountry(partner.id), partnerOpts(partner.id));
    }
    touchCase(c); persist();
    toast(t('toast_cm_docs_sent'));
    showCommsTab('chat');
  };

  window.setDocRequestStatus = function (drId, status) {
    const c = ac();
    const partner = resolvePartner(c);
    if (!partner) return;
    const list = TB.documentRequestsForPartner(c, partner.id);
    const dr = list.find(x => x.id === drId);
    if (!dr) return;
    if (!(TB.DOC_REQUEST_STATUSES || []).includes(status)) return;
    dr.status = status;
    dr.updatedAt = new Date().toISOString();
    // touchCase copies "received" to the document list and to Readiness ("yes", never "verified").
    if (status === 'received' && dr.itemId) {
      const pr = ensureReady(c, partner.id);
      const item = pr.items.find(i => i.id === dr.itemId);
      if (item && !dr.evidenceNote) {
        // keep readiness status; only store a pointer note if empty
      }
      if (item && dr.evidenceNote && !item.evidenceNote) {
        item.evidenceNote = dr.evidenceNote + ' (' + t('cm_docs_from_comms') + ')';
      }
    }
    touchCase(c); persist();
    toast(t('toast_cm_docs_status', { status: t('cm_docs_status_' + status) || status }));
    renderCommsDocs();
  };

  /* —— Meeting scheduling —— */
  window.previewVideoZones = function () {
    const el = byId('meetZonePreview') || byId('videoZonePreview');
    if (!el) return;
    const v = byId('meetWhen')?.value || byId('videoWhen')?.value;
    const tz = byId('meetTz')?.value || 'Europe/Berlin';
    el.textContent = v ? formatDualZones(v, tz) : t('cm_meet_zones_hint');
  };

  window.renderMeetingScheduler = function () {
    const node = byId('meetingScheduler');
    if (!node) return;
    const c = ac();
    const partner = resolvePartner(c);
    if (!partner) { node.innerHTML = ''; return; }
    if (byId('meetingsListTitle')) byId('meetingsListTitle').textContent = t('cm_meetings_list');
    node.innerHTML = `<div class="card">
      <h3 style="margin:0 0 8px">${t('cm_meet_propose')}</h3>
      <p class="muted" style="margin:0 0 12px;font-size:12px">${t('cm_meet_lead')}</p>
      <div class="formrow">
        <div class="formgroup"><label>${t('cm_meet_title')}</label><input id="meetTitle" placeholder="${t('cm_meet_title_ph')}"></div>
      </div>
      <fieldset class="cm-fmt">
        <legend>${t('cm_meet_format')}</legend>
        <input type="hidden" id="meetFormat" value="online">
        ${[['online', 'video', 'cm_fmt_online_d'], ['in_person', 'map-pin', 'cm_fmt_in_person_d']].map(([v, ic, d]) => `
        <label class="cm-fmt-card">
          <input type="radio" name="meetFormatChoice" value="${v}" ${v === 'online' ? 'checked' : ''} onchange="setMeetFormat('${v}')">
          <span class="cm-fmt-body">${typeof tbIcon === 'function' ? tbIcon(ic, 20) : ''}<strong>${t(v === 'online' ? 'cm_meet_online' : 'cm_meet_in_person')}</strong><small>${t(d)}</small></span>
        </label>`).join('')}
      </fieldset>
      <div class="formrow">
        <div class="formgroup"><label for="meetWhen">${t('cm_meet_when')}</label><input type="datetime-local" id="meetWhen" required aria-describedby="meetWhenErr" oninput="previewVideoZones();this.removeAttribute('aria-invalid');byId('meetWhenErr').hidden=true">
          <p class="field-error" id="meetWhenErr" role="alert" hidden>${t('cm_meet_when_required')}</p></div>
        <div class="formgroup"><label>${t('cm_meet_tz')}</label>
          <select id="meetTz" onchange="previewVideoZones()">
            <option value="Europe/Berlin">${t('cm_tz_germany')}</option>
            <option value="Asia/Jakarta">${t('cm_tz_wib')}</option>
          </select>
        </div>
      </div>
      <p class="muted" id="meetZonePreview" style="font-size:12px;margin:0 0 10px">${t('cm_meet_zones_hint')}</p>
      <div class="formgroup" id="meetLinkGroup"><label>${t('cm_meet_link')}</label><input id="meetLink" placeholder="https://meet.google.com/…"></div>
      <div class="formgroup" id="meetLocGroup" style="display:none"><label>${t('cm_meet_location')}</label><input id="meetLocation" placeholder="${t('cm_meet_location_ph')}"></div>
      <div class="formgroup"><label>${t('cm_meet_agenda')}</label><textarea id="meetAgenda" rows="3" placeholder="${t('cm_meet_agenda_ph')}" oninput="syncStrategyTopic()"></textarea>${strategyTopicHtml(c, 'meetAgenda')}</div>
      <button class="btn" onclick="proposeBusinessMeeting()">${t('cm_meet_save')}</button>
    </div>`;
  };

  window.setMeetFormat = function (fmt) {
    const v = fmt === 'in_person' ? 'in_person' : 'online';
    if (byId('meetFormat')) byId('meetFormat').value = v;
    document.querySelectorAll('input[name="meetFormatChoice"]').forEach(r => { r.checked = r.value === v; });
    toggleMeetFormatFields();
  };

  /** Open Communication › Meetings, optionally with a format preset (used by Business Trip Planning). */
  window.openMeetingsTab = function (fmt) {
    go('meetings');
    showCommsTab('meetings');
    if (fmt) {
      setMeetFormat(fmt);
      const title = byId('meetTitle');
      if (title) { title.scrollIntoView({ block: 'center' }); title.focus({ preventScroll: true }); }
    } else {
      const list = byId('meetingList');
      if (list) list.scrollIntoView({ block: 'start' });
    }
  };

  window.toggleMeetFormatFields = function () {
    const fmt = byId('meetFormat')?.value || 'online';
    if (byId('meetLinkGroup')) byId('meetLinkGroup').style.display = fmt === 'online' ? '' : 'none';
    if (byId('meetLocGroup')) byId('meetLocGroup').style.display = fmt === 'in_person' ? '' : 'none';
    // In-person visits: default timezone to partner destination so wall times match the visit city
    if (fmt === 'in_person' && byId('meetTz')) {
      const c = ac();
      const partner = resolvePartner(c);
      const destCountry = partner?.country || c?.targetCountry || '';
      byId('meetTz').value = destCountry === 'Germany' ? 'Europe/Berlin' : 'Asia/Jakarta';
      if (typeof previewVideoZones === 'function') previewVideoZones();
    }
  };

  window.proposeBusinessMeeting = function () {
    const c = ac();
    const partner = resolvePartner(c);
    if (!partner) return;
    const title = (byId('meetTitle')?.value || '').trim() || t('cm_meet_default_title');
    const when = byId('meetWhen')?.value;
    const format = byId('meetFormat')?.value || 'online';
    const agenda = (byId('meetAgenda')?.value || '').trim();
    const link = (byId('meetLink')?.value || '').trim();
    const location = (byId('meetLocation')?.value || '').trim();
    const whenInvalid = () => {
      const input = byId('meetWhen'), err = byId('meetWhenErr');
      if (input) { input.setAttribute('aria-invalid', 'true'); input.focus(); }
      if (err) err.hidden = false;
      toast(t('toast_cm_meet_when'));
    };
    if (!when) { whenInvalid(); return; }
    const d = new Date(when);
    if (Number.isNaN(d.getTime())) { whenInvalid(); return; }
    let tz = byId('meetTz')?.value || 'Europe/Berlin';
    // In-person: store appointment in destination zone so Agenda shows business-local hours
    if (format === 'in_person') {
      tz = partner.country === 'Germany' ? 'Europe/Berlin' : 'Asia/Jakarta';
    }
    const instant = wallTimeInZone(when, tz);
    const date = when.slice(0, 10);
    const time = when.slice(11, 16) || '09:00';
    const meeting = {
      id: Date.now(),
      companyId: partner.id,
      caseId: c.id,
      title,
      date,
      time,
      proposedAt: when,
      proposedUtc: instant ? instant.toISOString() : '',
      timezone: tz,
      format,
      location: format === 'in_person' ? location : '',
      link: format === 'online' ? link : '',
      agenda,
      objective: agenda || title,
      zonesLabel: formatDualZones(when, tz),
      status: 'Proposed',
      notes: '',
      pack: null
    };
    window.state.meetings = window.state.meetings || [];
    // Prevent exact duplicates for same partner/case/slot
    const dup = window.state.meetings.find(m =>
      m.caseId === c.id && TB.meetingBelongsToCase(m, c.id) && Number(m.companyId) === Number(partner.id) &&
      m.date === date && m.time === time && m.format === format &&
      (m.status === 'Proposed' || m.status === 'Requested')
    );
    if (dup) { toast(t('toast_cm_meet_dup')); return; }
    window.state.meetings.push(meeting);
    c.meetings = c.meetings || [];
    if (!c.meetings.includes(meeting.id)) c.meetings.push(meeting.id);
    // Legacy videoCalls mirror for online proposals
    if (format === 'online') {
      c.videoCalls = c.videoCalls || [];
      c.videoCalls.push({
        id: 'vc-' + meeting.id,
        partnerId: partner.id,
        proposedAt: when,
        zonesLabel: meeting.zonesLabel,
        purpose: title,
        link,
        status: 'Proposed',
        meetingId: meeting.id
      });
    }
    touchCase(c); persist();
    toast(t('toast_cm_meet_saved'));
    renderMeetingScheduler();
    if (typeof renderMeetings === 'function') renderMeetings();
  };

  window.proposeVideoCall = function () { proposeBusinessMeeting(); };

  window.setVideoStatus = function (id, status) {
    const c = ac();
    const v = (c.videoCalls || []).find(x => x.id === id);
    if (!v) return;
    v.status = status;
    if (v.meetingId && window.state.meetings) {
      const m = window.state.meetings.find(x => x.id === v.meetingId);
      if (m) m.status = status === 'Requested' ? 'Proposed' : status;
    }
    touchCase(c); persist();
    showCommsTab('meetings');
    toast(t('toast_cm_meet_status', { status: meetStatusLabel(status) }));
  };

  /* —— The chosen strategy as a meeting topic —— */

  /** One agenda line from Market Intelligence: the chosen strategy and what to clarify about it. */
  function strategyTopic(c) {
    if (!c || !c.entryStrategy) return '';
    const s = (TB.entryStrategiesForObjective(c.objective, c.targetCountry) || []).find(x => x.id === c.entryStrategy);
    const check = !TB.isInvestmentPath(c) && s ? lt(`mi_strat_${s.id}_check`, (s.investigate || []).join(', ')) : '';
    const name = strategyLabel(c.entryStrategy, c);
    return check ? t('cm_topic_line', { strategy: name, check }) : t('cm_topic_line_short', { strategy: name });
  }

  function strategyTopicHtml(c, targetId) {
    const topic = strategyTopic(c);
    if (!topic) return `<p class="cm-topic">${t('cm_topic_none')} <button type="button" class="linklike" onclick="go('market')">${t('cm_topic_choose')}</button></p>`;
    return `<div class="cm-topic"><div><strong>${t('cm_topic_title')}</strong><p>${safe(topic)}</p></div>
      <button type="button" class="btn small outline" data-topic-for="${targetId}" data-topic="${safe(topic)}" onclick="addStrategyTopic('${targetId}')">${t('cm_topic_add')}</button></div>`;
  }

  /** The button says whether the topic is already in the text above it. */
  window.syncStrategyTopic = function () {
    document.querySelectorAll('[data-topic-for]').forEach(btn => {
      const there = (byId(btn.dataset.topicFor)?.value || '').includes(btn.dataset.topic);
      btn.disabled = there;
      btn.textContent = t(there ? 'cm_topic_added' : 'cm_topic_add');
    });
  };

  window.addStrategyTopic = function (targetId) {
    const box = byId(targetId);
    const btn = document.querySelector(`[data-topic-for="${targetId}"]`);
    if (!box || !btn || box.value.includes(btn.dataset.topic)) return;
    const text = box.value.trimEnd();
    const last = text.split('\n').pop().match(/^(\d+)\)/); // a numbered agenda keeps its numbers
    box.value = (text ? text + '\n' : '') + (last ? `${Number(last[1]) + 1}) ` : '') + btn.dataset.topic;
    syncStrategyTopic();
    box.focus();
  };

  /* —— Meeting preparation (pitch + agenda + open Qs + pack) —— */
  function defaultAgendaLines(c) {
    const guided = !!(window.TBPresentation && window.TBPresentation.isGuided && window.TBPresentation.isGuided());
    const lines = guided
      ? [t('cm_ag_guided_1'), t('cm_ag_guided_2'), t('cm_ag_1'), t('cm_ag_2'), t('cm_ag_3'), t('cm_ag_4')]
      : [t('cm_ag_1'), t('cm_ag_2'), t('cm_ag_3'), t('cm_ag_4'), t('cm_ag_5'), t('cm_ag_6')];
    return lines;
  }

  function guidedDraftPrefix(base) {
    // Only shapes new empty drafts — never rewrites saved conversation history
    const guided = !!(window.TBPresentation && window.TBPresentation.isGuided && window.TBPresentation.isGuided());
    if (!guided) return base || '';
    const intro = t('cm_guided_intro');
    const body = (base || '').trim();
    if (!body) return intro;
    if (body.indexOf(intro) === 0) return body;
    return `${intro}\n\n${body}`;
  }

  window.renderMeetingPrep = function () {
    const node = byId('commsPrepWorkspace');
    if (!node) return;
    const c = ac();
    const partner = resolvePartner(c);
    if (!partner) { node.innerHTML = ''; return; }
    const pitch = ensurePitchState();
    const country = partnerCountry(partner.id);
    const opts = partnerOpts(partner.id);
    ensureReady(c, partner.id);
    const gap = TB.buildGapAnalysis(c, partner.id, country, opts);
    const pack = c.meetingPack || TB.emptyMeetingPack();
    const catalog = TB.partnerReadinessCatalog(country, opts);
    const diligenceQs = [...new Set([
      ...TB.readinessGaps(c, partner.id, country, opts).map(i => {
        const meta = catalog.find(x => x.id === i.id) || {};
        return readyItemText(i.id, 'ask', meta.evidenceAsk || meta.question || meta.title, c.partnerReadiness[partner.id]);
      }),
      ...(c.tradePreparation?.unresolvedQuestions || [])
    ].filter(Boolean))];
    const openQs = (pack.openTradeQuestions && pack.openTradeQuestions.length)
      ? pack.openTradeQuestions
      : diligenceQs;
    const missingLines = (pack.missingDocs && pack.missingDocs.length)
      ? pack.missingDocs
      : gap.rows.filter(r => r.response === 'missing' || r.response === 'needs_verification' || r.status === 'requested')
        .map(r => r.title);
    const agenda = pack.agenda || defaultAgendaLines(c).map((line, i) => `${i + 1}) ${line}`).join('\n');
    const partnerMeetings = (window.state.meetings || []).filter(m =>
      Number(m.companyId) === Number(partner.id)
      && (!m.caseId || m.caseId === c.id)
      && m.status !== 'Cancelled'
    );
    const packMeeting = partnerMeetings.find(m => m.status === 'Confirmed')
      || partnerMeetings.find(m => m.status === 'Proposed' || m.status === 'Requested' || m.status === 'Draft')
      || null;
    const meetingBlock = packMeeting
      ? `<div class="pack-meeting">
          <span class="pack-meeting-label">${t('cm_pack_for_meeting')}</span>
          <p>${safe(packMeeting.date || '')} ${safe(packMeeting.time || '')}${packMeeting.zonesLabel ? ` · ${safe(packMeeting.zonesLabel)}` : ''} · ${safe(meetStatusLabel(packMeeting.status))}</p>
          <button type="button" class="btn small outline" onclick="showCommsTab('meetings')">${t('cm_pack_edit_in_meetings')}</button>
        </div>`
      : `<div class="notice" style="margin-bottom:12px">${t('cm_pack_no_meeting')}
          <div style="margin-top:8px"><button type="button" class="btn small" onclick="showCommsTab('meetings')">${t('cm_pack_go_meetings')}</button></div>
        </div>`;

    node.innerHTML = `
      <div class="card">
        <h3 style="margin:0 0 8px">${t('pitch_builder')}</h3>
        <p class="muted" style="margin:0 0 12px;font-size:12px">${t('pr_pitch_lead')}</p>
        <div class="formgroup"><label>${t('company_name')}</label><input id="prepPitchName" value="${safe(pitch.name || '')}" onchange="savePitchFields()"></div>
        <div class="formgroup"><label>${t('offer_label')}</label><textarea id="prepPitchOffer" rows="2" onchange="savePitchFields()">${safe(pitch.offer || '')}</textarea></div>
        <div class="formgroup"><label>${t('ask_label')}</label><textarea id="prepPitchAsk" rows="2" onchange="savePitchFields()">${safe(pitch.ask || '')}</textarea></div>
        <div class="formgroup"><label>${t('cm_value_prop')}</label><textarea id="prepPitchValue" rows="2" onchange="savePitchFields()">${safe(pitch.valueProp || '')}</textarea></div>
        <button class="btn small outline" onclick="makePitchFromPrep()">${t('gen_pitch')}</button>
        <div id="prepPitchOutput" style="margin-top:10px"></div>
      </div>
      <div class="card" style="margin-top:12px">
        <h3 style="margin:0 0 8px">${t('cm_open_qs_title')}</h3>
        <p class="muted" style="margin:0 0 8px;font-size:12px">${t('cm_open_qs_lead')}</p>
        <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.5">${(openQs.length ? openQs.slice(0, 10) : [t('pr_no_open_qs')]).map(q => `<li>${safe(q)}</li>`).join('')}</ul>
      </div>
      <div class="card" style="margin-top:12px">
        <div class="split"><h3 style="margin:0">${t('cm_pack_title')}</h3><span class="tag">${packStatusLabel(pack.status)}</span></div>
        <p class="muted" style="font-size:12px;margin:6px 0 12px">${t('cm_pack_lead')}</p>
        ${meetingBlock}
        <h4 class="mi-subhead">${t('cm_pack_sec_context')}</h4>
        <div class="formgroup"><label>${t('cm_pack_objective')}</label><textarea id="packObjective">${safe(pack.objective || `${t('cm_pack_obj_default')} ${partner.name.replace(' (FICTIONAL)', '')}`)}</textarea></div>
        <div class="formgroup"><label>${t('cm_pack_partner')}</label><textarea id="packPartner">${safe(pack.partnerSnapshot || `${partner.name} · ${partner.city}, ${partner.country} · ${partner.type} · FICTIONAL`)}</textarea></div>
        <div class="formgroup"><label>${t('cm_pack_product')}</label><textarea id="packProduct">${safe(pack.productSpecs || selectedProductLabel(c))}</textarea></div>
        <h4 class="mi-subhead">${t('cm_pack_sec_clarify')}</h4>
        <div class="formgroup"><label>${t('cm_pack_gaps')}</label><textarea id="packMissing">${safe(missingLines.join('\n'))}</textarea></div>
        <div class="formgroup"><label>${t('cm_pack_questions')}</label><textarea id="packTradeQs">${safe(openQs.join('\n'))}</textarea></div>
        <h4 class="mi-subhead">${t('cm_pack_sec_meeting')}</h4>
        <div class="formgroup"><label>${t('cm_pack_agenda')}</label><textarea id="packAgenda" rows="6" oninput="syncStrategyTopic()">${safe(agenda)}</textarea>${strategyTopicHtml(c, 'packAgenda')}</div>
        <div class="formgroup"><label>${t('cm_pack_decisions')}</label><textarea id="packDecisions">${safe(pack.expectedDecisions || t('cm_pack_decisions_default'))}</textarea></div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          <button class="btn" onclick="saveMeetingPack('Draft')">${t('cm_pack_save')}</button>
          <button class="btn outline" onclick="go('itinerary')">${t('cm_pack_trip')}</button>
        </div>
        <p class="mi-meta" style="margin:10px 0 0">${t('cm_pack_trip_note')}</p>
      </div>`;
    syncStrategyTopic();
    if (pitch.outline) {
      const out = byId('prepPitchOutput');
      if (out) out.innerHTML = `<div class="insight"><strong>${t('pitch_outline')}</strong><pre style="white-space:pre-wrap;font:inherit">${safe(pitch.outline)}</pre></div>`;
    }
  };

  window.makePitchFromPrep = function () {
    savePitchFields();
    const pitch = ensurePitchState();
    if (!pitch.name || !pitch.offer || !pitch.ask) { toast(t('toast_pitch')); return; }
    const outline = `${pitch.name}\n\n${t('pitch_offer')}\n${pitch.offer}\n\n${t('pitch_seek')}\n${pitch.ask}\n\n${t('cm_value_prop')}:\n${pitch.valueProp || '—'}\n\n${t('pitch_attach')}\n${t('pitch_a')}\n${t('pitch_b')}\n${t('pitch_c')}\n${t('pitch_d')}`;
    pitch.outline = outline;
    persist();
    const out = byId('prepPitchOutput');
    if (out) out.innerHTML = `<div class="insight"><strong>${t('pitch_outline')}</strong><pre style="white-space:pre-wrap;font:inherit">${safe(outline)}</pre></div>`;
    toast(t('toast_copied').replace('copied', 'saved') === t('toast_copied') ? t('toast_pr_saved') : t('toast_pr_saved'));
  };

  window.renderMeetingPackPanel = function () {
    showCommsTab('prep');
  };

  window.saveMeetingPack = function (status) {
    const c = ac();
    const lines = id => (byId(id)?.value || '').split(/\n/).map(s => s.trim()).filter(Boolean);
    c.meetingPack = {
      ...(c.meetingPack || TB.emptyMeetingPack()),
      objective: byId('packObjective')?.value || '',
      partnerSnapshot: byId('packPartner')?.value || '',
      productSpecs: byId('packProduct')?.value || '',
      marketFindings: c.meetingPack?.marketFindings || (c.marketResearch?.findings || []).slice(0, 8),
      missingDocs: lines('packMissing'),
      openTradeQuestions: lines('packTradeQs'),
      techCommercialQuestions: c.meetingPack?.techCommercialQuestions || [],
      agenda: byId('packAgenda')?.value || '',
      expectedDecisions: byId('packDecisions')?.value || '',
      status: status || c.meetingPack?.status || 'Draft',
      updatedAt: new Date().toISOString()
    };
    touchCase(c); persist();
    toast(t('toast_cm_pack', { status: packStatusLabel(c.meetingPack.status) }));
    renderMeetingPrep();
  };

  /* —— Partnership readiness UI —— */
  window.toggleReadySection = function (sectionId) {
    readyOpenSections[sectionId] = !readyOpenSections[sectionId];
    // Keep other open sections stable; re-render for accessible expanded state
    renderPartnerReadiness();
  };

  function profileRoleLabel(pr, partner) {
    if (pr.profile === 'supplier' || pr.profile === 'german_supplier') return t('pr_role_supplier');
    if (pr.profile === 'distributor' || pr.profile === 'german_distributor') return t('pr_role_distributor');
    if (pr.profile === 'buyer') return t('pr_role_buyer');
    return partner?.type || t('pr_role_partner');
  }

  function logisticsSectionTitle(pr) {
    if (pr.profile === 'supplier' || pr.profile === 'german_supplier') return t('pr_sec_logistics_mfr');
    return t('pr_sec_logistics');
  }

  function partnerSourceLabel(partner) {
    if (!partner) return '';
    if (partner.directory === 'research' || partner.fictional === false) return t('pr_source_research');
    return t('pr_source_demo');
  }

  function responsibilityLabel(code) {
    const map = {
      our_company: t('pr_resp_our'),
      potential_partner: t('pr_resp_partner'),
      joint: t('pr_resp_joint'),
      third_party: t('pr_resp_third'),
      unassigned: t('pr_resp_unassigned')
    };
    return map[code] || code || t('pr_resp_unassigned');
  }

  window.setReadyAssessmentStage = function (stage) {
    readyAssessmentStage = stage === 'diligence' ? 'diligence' : 'screening';
    renderPartnerReadiness();
  };

  window.toggleReadyShowAllActions = function () {
    readyShowAllActions = !readyShowAllActions;
    renderPartnerReadiness();
  };

  window.toggleReadyNotAssessed = function () {
    readyShowNotAssessed = !readyShowNotAssessed;
    renderPartnerReadiness();
  };

  window.renderPartnerReadiness = function () {
    const node = byId('partnerReadyWorkspace');
    if (!node) return;
    const c = ac();
    const strip = byId('readyCaseStrip');
    const partnerId = c.selectedPartners[0];
    const partner = partnerId != null
      ? companies.find(x => x.id === partnerId || x.id === Number(partnerId) || String(x.id) === String(partnerId))
      : null;
    const primary = TB.primaryCaseProduct(c);
    const productRaw = primary ? (primary.customLabel || primary.label) : (c.productDescription || '');
    const product = primary && typeof productLabelL === 'function'
      ? productLabelL(primary, productRaw)
      : productRaw;
    const countryTxt = partner && typeof countryLabel === 'function'
      ? countryLabel(partner.country)
      : (partner ? partner.country : '');

    if (byId('readinessTitle')) byId('readinessTitle').textContent = t('title_readiness');
    if (byId('readinessDesc')) {
      byId('readinessDesc').textContent = partner
        ? `${safe(c.companyName || t('mi_your_company'))} → ${safe(partner.name.replace(' (FICTIONAL)', ''))}`
        : t('pr_empty_lead');
    }

    if (strip) {
      strip.innerHTML = partner
        ? `<div class="case-strip"><div>
          <div class="muted">${safe(product)} · ${safe(profileRoleLabel(ensureReady(c, partner.id), partner))} · ${safe(countryTxt)} · ${safe(partnerSourceLabel(partner))}</div></div>
          <button class="btn small outline" onclick="go('partners')">${t('pr_find_partners')}</button></div>`
        : '';
    }

    if (!partner) {
      node.innerHTML = `<div class="empty pr-empty">
        <strong style="display:block;color:var(--ink);font-size:16px;margin-bottom:6px">${t('pr_empty_title')}</strong>
        ${t('pr_empty_body')}<br>
        <button class="btn" style="margin-top:14px" onclick="go('partners')">${t('pr_find_partners')}</button>
      </div>`;
      return;
    }

    const country = partnerCountry(partner.id);
    const opts = partnerOpts(partner.id);
    const pr = ensureReady(c, partner.id);
    const catalog = TB.partnerReadinessCatalog(country, opts);
    TB.syncActionPlan(c, partner.id, country, opts);
    const gap = TB.buildGapAnalysis(c, partner.id, country, opts);
    const progress = gap.progress || TB.assessmentProgress(pr);
    const roleLabel = profileRoleLabel(pr, partner);
    const guided = !!(window.TBPresentation && window.TBPresentation.isGuided && window.TBPresentation.isGuided());
    const displayName = partner.name.replace(' (FICTIONAL)', '');

    const guidedIntro = guided
      ? `<div class="pres-guided-banner notice mi-status-banner" role="note">${t('pr_guided_intro')}</div>`
      : '';

    const overview = `<div class="pr-overview card" id="prOverview">
      <div class="pr-overview-main">
        <h3 class="pr-pair">${safe(c.companyName || t('mi_your_company'))} → ${safe(displayName)}</h3>
        <p class="muted pr-meta-line">${safe(product || '—')} · ${safe(roleLabel)} · ${safe(countryTxt)} · ${safe(partnerSourceLabel(partner))}</p>
      </div>
      <div class="pr-stat-grid pr-stat-grid-two" role="group" aria-label="${t('pr_progress_aria')}">
        <div class="pr-stat"><span class="pr-stat-val">${progress.assessed} of ${progress.applicable}</span><span class="pr-stat-lbl">${t('pr_stat_assessed')}</span></div>
        <div class="pr-stat"><span class="pr-stat-val">${progress.gapsIdentified || 0} · ${progress.needsVerification || 0}</span><span class="pr-stat-lbl">${t('rx_gaps_verify', { g: progress.gapsIdentified || 0, v: progress.needsVerification || 0 })}</span></div>
      </div>
      <p class="mi-meta pr-progress-note">${guided ? t('pr_progress_note_guided') : t('pr_progress_note')}</p>
      <p class="mi-meta">${t('pr_not_assessed_counter')}</p>
      <p class="mi-meta">${t('pr_legal_caveat')}</p>
    </div>`;

    const diligenceCount = pr.items.filter(i => i.category !== 'post_appointment' && TB.assessmentStageForItem(i.id) !== 'screening').length;
    const stageBar = `<p class="muted pr-stage-lead">${t('pr_stage_screening_lead')}</p>`;
    const diligenceLink = diligenceCount
      ? `<button type="button" class="linklike pr-diligence-toggle" aria-expanded="${readyAssessmentStage === 'diligence'}"
          onclick="setReadyAssessmentStage('${readyAssessmentStage === 'diligence' ? 'screening' : 'diligence'}')">${readyAssessmentStage === 'diligence'
            ? t('pr_hide_diligence')
            : t('pr_show_diligence', { n: diligenceCount })}</button>`
      : '';

    const primaryItems = (items) => items.filter(i => {
      const meta = catalog.find(x => x.id === i.id);
      return (meta?.category || i.category) !== 'post_appointment';
    });
    const countable = (items) => primaryItems(items).filter(i => !TB.itemApplicable || TB.itemApplicable(i));

    const sections = (TB.READY_SECTIONS || []).map(sec => {
      const title = sec.id === 'logistics' ? logisticsSectionTitle(pr) : t('pr_sec_' + sec.id);
      const items = pr.items.filter(i => {
        const meta = catalog.find(x => x.id === i.id);
        const sectionOk = (meta?.section || i.section) === sec.id;
        if (!sectionOk) return false;
        const stage = TB.assessmentStageForItem(i.id);
        return readyAssessmentStage === 'screening' ? stage === 'screening' : true;
      });
      if (!items.length) return '';
      const open = !!readyOpenSections[sec.id];
      const counted = countable(items);
      const done = counted.filter(i => TB.assessmentResponseFromItem(i)).length;
      const gapsInSec = counted.filter(i => TB.assessmentResponseFromItem(i) === 'missing').length;
      const expl = guided ? `<p class="pr-sec-expl">${t('pr_sec_why_' + sec.id)}</p>` : '';
      const body = open
        ? `${expl}${items.map(item => renderReadyItem(partner, item, catalog.find(x => x.id === item.id) || item, pr)).join('')}`
        : '';
      return `<div class="pr-section ${open ? 'open' : ''}">
        <button type="button" class="pr-section-head" onclick="toggleReadySection('${sec.id}')"
          aria-expanded="${open}" aria-controls="pr-sec-${sec.id}">
          <span><strong>${safe(title)}</strong>
            <span class="muted">${done}/${counted.length}</span>
            ${gapsInSec ? `<span class="pr-sec-gap">${t('pr_stat_gaps')}: ${gapsInSec}</span>` : ''}
          </span>
          <span class="pr-caret" aria-hidden="true">${open ? '−' : '+'}</span>
        </button>
        <div class="pr-section-body" id="pr-sec-${sec.id}" ${open ? '' : 'hidden'}>${body}</div>
      </div>`;
    }).join('');

    node.innerHTML = guidedIntro + overview + stageBar +
      `<div class="pr-sections" aria-label="${t('pr_areas_aria')}">${sections}</div>` + diligenceLink +
      renderReadyFindings(gap, progress) +
      renderReadyActions(c, partner, pr, gap) +
      `<div class="pr-footer-actions">
        <button class="btn outline" onclick="savePartnerAssessment(${partner.id})">${t('pr_save')}</button>
        <button class="btn" onclick="continueToCommunication(${partner.id})">${t('pr_continue_comms')} →</button>
      </div>`;
  };

  function responseButtons(partnerId, item) {
    const cur = TB.assessmentResponseFromItem(item);
    const opts = [
      ['confirmed', t('pr_resp_confirmed')],
      ['missing', t('pr_resp_missing')],
      ['needs_verification', t('pr_resp_needs')],
      ['not_applicable', t('pr_resp_na')]
    ];
    return `<div class="ready-answers" role="group" aria-label="${t('pr_response')}">
      ${opts.map(([v, label]) =>
        `<button type="button" class="ready-ans ${cur === v ? 'selected' : ''}" onclick="setAssessmentResponse(${partnerId},'${item.id}','${v}')">${label}</button>`
      ).join('')}
    </div>`;
  }

  function readyItemText(itemId, field, fallback, pr) {
    const side = (TB.readinessSideKey && TB.readinessSideKey(pr)) || '';
    if (side) {
      const sideKey = `pr_item_${itemId}_${side}_${field}`;
      const sideTr = t(sideKey);
      if (sideTr !== sideKey) return sideTr;
    }
    const key = `pr_item_${itemId}_${field}`;
    const translated = t(key);
    return translated === key ? (fallback || '') : translated;
  }

  window.readyItemText = readyItemText;

  function renderReadyItem(partner, item, meta, pr) {
    const resp = TB.assessmentResponseFromItem(item);
    const isLater = item.category === 'post_appointment' || (meta && meta.category === 'post_appointment');
    const title = readyItemText(item.id, 'title', meta.title || item.id, pr);
    const question = readyItemText(item.id, 'q', meta.question || meta.hint || '', pr);
    const hint = readyItemText(item.id, 'hint', meta.hint || '', pr);
    const statusLbl = !resp ? t('pr_status_not_assessed')
      : resp === 'confirmed' ? t('pr_status_confirmed')
        : resp === 'missing' ? t('pr_status_gap')
          : resp === 'needs_verification' ? t('pr_status_needs')
            : t('pr_resp_na');
    const guided = !!(window.TBPresentation && window.TBPresentation.isGuided && window.TBPresentation.isGuided());
    const noteVal = (item.notes && String(item.notes).trim()) || item.evidenceNote || '';
    const ask = (resp === 'missing' || resp === 'needs_verification')
      ? (readyItemText(item.id, 'ask', meta.evidenceAsk || '', pr) || meta.evidenceAsk || '')
      : '';
    if (isLater) {
      return `<div class="pr-item later-stage">
        <div class="split" style="gap:8px;align-items:flex-start">
          <div style="flex:1;min-width:0">
            <strong>${safe(title)}</strong>
            <p style="margin:4px 0 0;font-size:13px;line-height:1.4">${safe(question)}</p>
            <p class="mi-meta" style="margin:8px 0 0">${t('pr_group_later')}</p>
          </div>
        </div>
      </div>`;
    }
    return `<div class="pr-item ${resp || 'not-assessed'}">
      <div class="split" style="gap:8px;align-items:flex-start">
        <div style="flex:1;min-width:0">
          <strong>${safe(title)}</strong>
          <p style="margin:4px 0 0;font-size:13px;line-height:1.4">${safe(question)}</p>
          ${guided && hint && hint !== question ? `<p class="pres-contact-note">${t('pr_why_matters')}: ${safe(hint)}</p>` : ''}
        </div>
        <span class="status-pill ${resp === 'missing' ? 'challenging' : resp === 'confirmed' ? 'sourced' : 'hypothesis'}">${safe(statusLbl)}</span>
      </div>
      ${responseButtons(partner.id, item)}
      ${resp === 'confirmed' ? `<p class="mi-meta" style="margin:8px 0 0">${t('pr_self_reported')}</p>` : ''}
      <div class="formgroup" style="margin-top:10px"><label>${t('pr_evidence_or_note')}</label>
        <textarea rows="2" onchange="setPartnerReadyItemNotes(${partner.id},'${item.id}',this.value)" placeholder="${t('pr_evidence_or_note_ph')}">${safe(noteVal)}</textarea>
      </div>
      ${ask ? `<p style="margin:8px 0 0;font-size:12px"><b>${t('pr_recommended')}:</b> ${safe(ask)}</p>
        <button class="btn small" style="margin-top:8px" onclick="requestPartnerDoc(${partner.id},'${item.id}')">${t('pr_prepare_request')}</button>` : ''}
    </div>`;
  }

  function renderFindingRow(r, partnerId) {
    return `<div class="pr-finding">
      <div class="split" style="gap:8px;align-items:flex-start">
        <div style="flex:1;min-width:0">
          <strong>${safe(r.title)}</strong>
          <p class="muted" style="margin:4px 0 0;font-size:12px">${safe(r.notes || r.evidenceNote || r.question || '')}</p>
          ${r.nextAction ? `<p style="margin:6px 0 0;font-size:12px"><b>${t('pr_recommended')}:</b> ${safe(r.nextAction)}</p>` : ''}
        </div>
        <span class="status-pill ${r.response === 'missing' ? 'challenging' : 'hypothesis'}">${safe(r.reportLabel)}</span>
      </div>
      ${(r.response === 'missing' || r.response === 'needs_verification')
        ? `<button class="btn small outline" style="margin-top:8px" onclick="requestPartnerDoc(${partnerId},'${r.id}')">${t('pr_prepare_request')}</button>`
        : ''}
    </div>`;
  }

  function renderReadyFindings(gap, progress) {
    const partnerId = ac()?.selectedPartners?.[0];
    const gaps = gap.missing || [];
    const verify = (gap.inReview || []).filter(r => r.response === 'needs_verification');
    const notAssessed = gap.unanswered || [];
    const emptyFindings = !gaps.length && !verify.length;

    let body = '';
    if (emptyFindings && notAssessed.length === (progress.applicable || notAssessed.length)) {
      body = `<p class="pr-findings-empty">${t('pr_findings_empty')}</p>`;
    } else {
      if (gaps.length) {
        body += `<h4 class="pr-findings-h">${t('pr_findings_gaps')} (${gaps.length})</h4>
          ${gaps.map(r => renderFindingRow(r, partnerId)).join('')}`;
      }
      if (verify.length) {
        body += `<h4 class="pr-findings-h">${t('pr_findings_verify')} (${verify.length})</h4>
          ${verify.map(r => renderFindingRow(r, partnerId)).join('')}`;
      }
      if (!gaps.length && !verify.length) {
        body += `<p class="muted" style="font-size:13px">${t('pr_findings_none_yet')}</p>`;
      }
      body += `<div class="pr-not-assessed">
        <button type="button" class="btn small outline" onclick="toggleReadyNotAssessed()" aria-expanded="${readyShowNotAssessed}">
          ${t('pr_findings_not_assessed')}: ${notAssessed.length} ${readyShowNotAssessed ? '▴' : '▾'}
        </button>
        ${readyShowNotAssessed && notAssessed.length
          ? `<ul class="pr-not-assessed-list">${notAssessed.slice(0, 20).map(r =>
              `<li>${safe(r.title)} <span class="muted">— ${t('pr_status_not_assessed')}</span></li>`).join('')}</ul>`
          : ''}
      </div>`;
    }

    return `<div class="card pr-findings" id="gapAnalysisCard">
      <h3 style="margin:0">${t('pr_findings_title')}</h3>
      <p class="muted" style="margin:4px 0 12px;font-size:12px">${t('pr_findings_lead')}</p>
      ${body}
    </div>`;
  }

  function renderReadyActions(c, partner, pr, gap) {
    if (!(pr.actionPlan || []).length) TB.syncActionPlan(c, partner.id, partnerCountry(partner.id), partnerOpts(partner.id));
    const active = (pr.actionPlan || []).filter(a => !a.archived && a.source !== 'legacy_unanswered' && a.status !== 'completed');
    const visible = readyShowAllActions ? active : active.slice(0, 5);
    const hiddenCount = Math.max(0, active.length - 5);
    return `<div class="card pr-actions-card">
      <div class="split"><div><h3 style="margin:0">${t('pr_next_actions_title')}</h3>
        <p class="muted" style="margin:4px 0 0;font-size:12px">${t('pr_next_actions_lead')}</p>
      </div>
        <button class="btn small outline" onclick="refreshReadyActions(${partner.id})">${t('pr_refresh_actions')}</button></div>
      ${visible.length ? visible.map(a => {
        const related = gap.rows.find(r => r.id === a.itemId);
        const prio = a.priority === 1 ? t('pr_prio_high') : a.priority === 2 ? t('pr_prio_med') : t('pr_prio_low');
        return `<div class="ready-action">
          <div class="split" style="gap:10px;align-items:flex-start">
            <div style="flex:1">
              <strong>${safe(a.title)}</strong>
              <p class="muted" style="margin:4px 0 0;font-size:12px">${safe(a.description || '')}</p>
              <p style="margin:6px 0 0;font-size:12px">
                <b>${t('pr_action_owner')}:</b> ${safe(a.owner || responsibilityLabel(a.actionOwner))}
                ${a.evidenceProvider && a.evidenceProvider !== 'unassigned' ? ` · <b>${t('pr_evidence_provider')}:</b> ${safe(responsibilityLabel(a.evidenceProvider))}` : ''}
                ${related ? ` · <b>${t('pr_related')}:</b> ${safe(related.title)}` : ''}
              </p>
              <p class="mi-meta" style="margin:4px 0 0">${t('pr_task_no_legal')}</p>
            </div>
            <span class="badge">${prio}</span>
          </div>
          <div class="ready-action-edit">
            <label>${t('pr_responsible')} <input value="${safe(a.owner || '')}" onchange="updateReadyAction(${partner.id},'${a.id}','owner',this.value)"></label>
            <label>${t('pr_status')} <select onchange="updateReadyAction(${partner.id},'${a.id}','status',this.value)">
              <option value="todo" ${a.status === 'todo' ? 'selected' : ''}>${t('pr_status_todo')}</option>
              <option value="in_progress" ${a.status === 'in_progress' ? 'selected' : ''}>${t('pr_status_progress')}</option>
              <option value="completed" ${a.status === 'completed' ? 'selected' : ''}>${t('pr_status_done')}</option>
            </select></label>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
            ${a.itemId && a.kind === 'request' ? `<button class="btn small" onclick="requestPartnerDoc(${partner.id},'${a.itemId}')">${t('pr_prepare_request')}</button>` : ''}
            ${a.kind === 'meeting' ? `<button class="btn small secondary" onclick="prepareQualificationMeeting(${partner.id})">${t('pr_prep_meeting')}</button>` : ''}
            ${a.status !== 'in_progress' ? `<button class="btn small outline" onclick="updateReadyAction(${partner.id},'${a.id}','status','in_progress')">${t('pr_mark_progress')}</button>` : ''}
            ${a.status !== 'completed' ? `<button class="btn small outline" onclick="updateReadyAction(${partner.id},'${a.id}','status','completed')">${t('pr_mark_done')}</button>` : ''}
          </div>
        </div>`;
      }).join('') : `<div class="empty">${t('pr_no_actions')}</div>`}
      ${hiddenCount > 0 ? `<button type="button" class="btn small outline" style="margin-top:10px" onclick="toggleReadyShowAllActions()">
        ${readyShowAllActions ? t('pr_show_fewer') : t('pr_show_all', { n: active.length })}
      </button>` : ''}
    </div>`;
  }

  window.refreshReadyActions = function (companyId) {
    const c = ac();
    TB.syncActionPlan(c, companyId, partnerCountry(companyId), partnerOpts(companyId));
    touchCase(c); persist();
    toast(t('toast_pr_actions'));
    renderPartnerReadiness();
  };

  window.savePartnerAssessment = function (companyId) {
    const c = ac();
    ensureReady(c, companyId);
    TB.syncActionPlan(c, companyId, partnerCountry(companyId), partnerOpts(companyId));
    touchCase(c); persist();
    toast(t('toast_pr_saved'));
  };

  window.continueToCommunication = function (companyId) {
    savePartnerAssessment(companyId);
    const c = ac();
    if (companyId != null) {
      const numId = Number(companyId);
      c.selectedPartners = [numId];
      TB.shortlistPartner(c, numId);
      TB.syncDocumentRequestsFromGaps(c, numId, partnerCountry(numId), partnerOpts(numId));
      touchCase(c); persist();
    }
    go('meetings');
    setTimeout(() => showCommsTab('docs'), 40);
  };

  window.setAssessmentResponse = function (companyId, itemId, response) {
    const c = ac();
    const pr = ensureReady(c, companyId);
    const item = pr.items.find(i => i.id === itemId);
    if (!item) return;
    TB.applyAssessmentResponse(item, response);
    TB.syncActionPlan(c, companyId, partnerCountry(companyId), partnerOpts(companyId));
    touchCase(c); persist();
    renderPartnerReadiness();
  };

  window.setPartnerAskQuestion = function (companyId, itemId, text) {
    const c = ac();
    const item = ensureReady(c, companyId).items.find(i => i.id === itemId);
    if (item) item.askPartner = String(text || '').slice(0, 500);
    touchCase(c); persist();
  };

  window.setReadyAnswer = function (companyId, itemId, answer) {
    const map = { yes: 'confirmed', no: 'missing', not_sure: 'needs_verification', not_applicable: 'not_applicable' };
    setAssessmentResponse(companyId, itemId, map[answer] || '');
  };

  window.syncAndShowActions = function (companyId) {
    refreshReadyActions(companyId);
  };

  window.finishReadyScan = function (companyId) {
    const c = ac();
    const pr = ensureReady(c, companyId);
    pr.scanComplete = true;
    TB.syncActionPlan(c, companyId, partnerCountry(companyId), partnerOpts(companyId));
    touchCase(c); persist();
    toast(t('toast_pr_saved'));
    renderPartnerReadiness();
  };

  window.readyScanStep = function () {
    renderPartnerReadiness();
  };

  window.setPartnerReadyItemNotes = function (companyId, itemId, notes) {
    const c = ac();
    const item = ensureReady(c, companyId).items.find(i => i.id === itemId);
    if (item) {
      const val = String(notes || '').slice(0, 1000);
      item.notes = val;
      item.evidenceNote = val;
    }
    touchCase(c); persist();
  };

  window.updateReadyAction = function (companyId, actionId, field, value) {
    const c = ac();
    const pr = ensureReady(c, companyId);
    const a = (pr.actionPlan || []).find(x => x.id === actionId);
    if (!a) return;
    if (field === 'status') a.status = ['todo', 'in_progress', 'completed'].includes(value) ? value : a.status;
    else if (field === 'owner') a.owner = String(value || '').slice(0, 120);
    else if (field === 'deadline') a.deadline = value || '';
    touchCase(c); persist();
    renderPartnerReadiness();
  };

  window.pushGapActionsToFollowUp = function (companyId) {
    const c = ac();
    const pr = ensureReady(c, companyId);
    TB.syncActionPlan(c, companyId, partnerCountry(companyId), partnerOpts(companyId));
    c.followUpTasks = c.followUpTasks || [];
    let added = 0;
    (pr.actionPlan || []).filter(a => a.status !== 'completed').forEach(a => {
      if (c.followUpTasks.some(t => t.text === a.title && t.status === 'open')) return;
      c.followUpTasks.push(TB.makeFollowUpTask({
        text: a.title,
        owner: a.owner || (companies.find(x => x.id === companyId)?.name || 'Partner'),
        deadline: a.deadline || '',
        source: 'gap_analysis'
      }));
      added++;
    });
    touchCase(c); persist();
    toast(added ? `${added} actions → follow-up` : 'Actions already tracked');
    window.setFollowUpView('actions');
    go('followup');
  };

  /** custom: { title, ask } for a paper that is not a Readiness question. */
  window.requestPartnerDoc = function (companyId, itemId, custom) {
    const c = ac();
    const numId = Number(companyId);
    ensureReady(c, numId);
    c.selectedPartners = [numId];
    TB.shortlistPartner(c, numId);
    const list = TB.syncDocumentRequestsFromGaps(c, numId, partnerCountry(numId), partnerOpts(numId));
    let dr = list.find(x => x.itemId === itemId && x.status !== 'closed');
    if (!dr) {
      const meta = TB.partnerReadinessCatalog(partnerCountry(numId), partnerOpts(numId)).find(x => x.id === itemId);
      dr = TB.normalizeDocRequest({
        partnerId: numId,
        itemId,
        title: meta?.title || custom?.title || itemId,
        draftMessage: guidedDraftPrefix(meta?.evidenceAsk || custom?.ask || ''),
        status: 'draft'
      });
      list.push(dr);
      c.documentRequests[numId] = list;
    }
    pendingDocRequest = { companyId: numId, itemId, docRequestId: dr.id };
    activeChatPartner = numId;
    touchCase(c); persist();
    const request = pendingDocRequest;
    go('meetings');
    setTimeout(() => {
      pendingDocRequest = request; // go() may already have drawn the requests once and used it up
      showCommsTab('docs');
      toast(t('toast_cm_docs_ready'));
    }, 40);
  };

  window.prepareQualificationMeeting = function (companyId) {
    const c = ac();
    const partner = companies.find(x => x.id === companyId || x.id === Number(companyId));
    if (!partner) return;
    ensureReady(c, partner.id);
    c.selectedPartners = [partner.id];
    const pack = TB.buildQualificationMeetingPack(c, partner, partnerOpts(partner.id));
    c.meetingPack = { ...c.meetingPack, ...pack, status: c.meetingPack?.status === 'Confirmed' ? c.meetingPack.status : 'Draft' };
    const gap = TB.buildGapAnalysis(c, partner.id, partnerCountry(partner.id), partnerOpts(partner.id));
    const importerQ = gap.questions.find(q => /import|API-U|EORI/i.test(q));
    if (importerQ && !(c.meetingPack.openTradeQuestions || []).some(q => q === importerQ)) {
      c.meetingPack.openTradeQuestions = [importerQ, ...(c.meetingPack.openTradeQuestions || [])];
    }
    touchCase(c); persist();
    go('meetings');
    setTimeout(() => {
      showCommsTab('prep');
      toast(t('toast_cm_pack', { status: packStatusLabel('Draft') }));
    }, 40);
  };

  window.setPartnerReadyStatus = function (companyId, itemId, status) {
    const c = ac();
    const pr = ensureReady(c, companyId);
    const item = pr.items.find(i => i.id === itemId);
    if (item) {
      item.status = TB.normalizeReadyStatus(status);
      if (item.status === 'not_applicable') item.answer = 'not_applicable';
      if (item.status === 'supplied' && !item.suppliedAt) item.suppliedAt = new Date().toISOString();
      if (item.status === 'under_review' || item.status === 'reviewed') {
        item.reviewedAt = new Date().toISOString();
        item.reviewedBy = item.reviewedBy || (c.companyName || 'Case owner');
      }
    }
    TB.syncActionPlan(c, companyId, partnerCountry(companyId), partnerOpts(companyId));
    touchCase(c); persist();
    renderPartnerReadiness();
    if (typeof renderMeetingPackPanel === 'function' && currentPage === 'meetings') renderMeetingPackPanel();
  };

  window.setPartnerReadyNote = function (companyId, itemId, note) {
    const c = ac();
    const pr = ensureReady(c, companyId);
    const item = pr.items.find(i => i.id === itemId);
    if (item) {
      const val = String(note || '').slice(0, 1000);
      item.evidenceNote = val;
      item.notes = val;
      // Notes alone must not mark an unanswered item as confirmed / supplied.
    }
    TB.syncActionPlan(c, companyId, partnerCountry(companyId), partnerOpts(companyId));
    touchCase(c); persist();
  };

  window.setPartnerReadyReviewer = function (companyId, itemId, reviewer) {
    const c = ac();
    const item = ensureReady(c, companyId).items.find(i => i.id === itemId);
    if (item) item.reviewedBy = String(reviewer || '').slice(0, 120);
    touchCase(c); persist();
  };

  window.setPartnerQualNotes = function (companyId, notes) {
    const c = ac();
    ensureReady(c, companyId).qualificationNotes = String(notes || '').slice(0, 2000);
    touchCase(c); persist();
  };

  window.simulatePartnerSupply = function (companyId, itemId) {
    const c = ac();
    const pr = ensureReady(c, companyId);
    const item = pr.items.find(i => i.id === itemId);
    const meta = TB.partnerReadinessCatalog(partnerCountry(companyId), partnerOpts(companyId)).find(x => x.id === itemId);
    if (item) {
      item.status = 'supplied';
      item.answer = item.answer || 'yes';
      item.suppliedAt = new Date().toISOString();
      item.evidenceNote = item.evidenceNote || `SIMULATED document reference · ${meta?.title || itemId} · demo-ref-${Date.now().toString(36)}`;
    }
    const conv = ensureConversation(c, companyId);
    conv.messages.push({
      id: 'doc-' + Date.now(),
      from: 'them',
      text: `SIMULATED: We uploaded a document reference for “${meta?.title || itemId}”. This is a simulated reference only — not a real file and not legal verification.`,
      ts: new Date().toISOString(),
      kind: 'document',
      readyItemId: itemId
    });
    TB.syncActionPlan(c, companyId, partnerCountry(companyId), partnerOpts(companyId));
    touchCase(c); persist();
    toast(t('toast_cm_supplied'));
    renderPartnerReadiness();
    if (typeof renderCommsChat === 'function' && currentPage === 'meetings') renderCommsChat();
  };

  window.setMeetingStatus = function (id, status) {
    const m = state.meetings.find(x => x.id === id);
    if (!m) return;
    m.status = status;
    if (status === 'Completed' && typeof promoteOpenQuestions === 'function') promoteOpenQuestions(id);
    persist();
    if (typeof renderMeetings === 'function') renderMeetings();
    if (typeof renderTripPlanning === 'function' && currentPage === 'itinerary') renderTripPlanning();
    if (typeof renderFollowUp === 'function') renderFollowUp();
    toast(t('toast_cm_meet_status', { status: meetStatusLabel(status) }));
  };

  window.closeFactoryModal = function () {
    byId('factoryback')?.classList.remove('show');
    factoryMeetingId = null;
  };

  window.openFactoryPrep = function (meetingId) {
    if (meetingId == null || meetingId === 'null') { toast(t('toast_trip_no_meeting')); return; }
    factoryMeetingId = meetingId;
    const c = ac();
    const m = state.meetings.find(x => x.id === meetingId || String(x.id) === String(meetingId));
    const co = companies.find(x => x.id === m?.companyId || x.id === Number(m?.companyId));
    const catalog = TB.visitChecklistCatalog(co?.type || '');
    if (!c.factoryVisits[meetingId]) {
      c.factoryVisits[meetingId] = {
        address: (m?.location || '').trim() || co?.address || '',
        contactPerson: co?.contactPerson || '',
        emergencyContact: co?.contactPerson || '',
        notes: '',
        checks: {}
      };
    }
    const fv = c.factoryVisits[meetingId];
    const typedLocation = (m?.location || '').trim();
    if (typedLocation && (!fv.address || fv.address === co?.address)) fv.address = typedLocation;
    fv.checks = fv.checks || {};
    ['visitorRegistration', 'securityInstructions', 'identification', 'safetyEquipment', 'nda', 'docsSamples', 'objectivesReviewed'].forEach(k => {
      if (fv[k] && fv.checks[k] == null) fv.checks[k] = true;
    });
    const openQs = m?.companyId ? TB.openDiligenceQuestions(c, m.companyId, partnerCountry(m.companyId)) : [];
    const packQs = (c.meetingPack?.openTradeQuestions || []).filter(Boolean);
    const prepQs = [...new Set(openQs.concat(packQs))];
    const isMfr = /manufactur|supplier|technology/i.test(co?.type || '');
    const factoryTitle = byId('factoryback')?.querySelector('h2');
    if (factoryTitle) factoryTitle.textContent = t('factory_prep_title');
    const factoryFooter = byId('factoryback')?.querySelectorAll('.modalfooter .btn');
    if (factoryFooter?.[0]) factoryFooter[0].textContent = t('close');
    if (factoryFooter?.[1]) factoryFooter[1].textContent = t('factory_save_checklist');
    byId('factoryLead').textContent = `${(co?.name || t('trip_visit_generic')).replace(' (FICTIONAL)', '')} · ${isMfr ? t('trip_visit_mfr') : t('trip_visit_dist')} · FICTIONAL`;
    byId('factoryChecklist').innerHTML = `
      <div class="formgroup"><label>${t('trip_visit_confirm_address')}</label><input id="fvAddress" value="${safe(fv.address)}"></div>
      <div class="formgroup"><label>${t('trip_visit_confirm_host')}</label><input id="fvContact" value="${safe(fv.contactPerson)}"></div>
      <div class="formgroup"><label>${t('trip_contact')}</label><input id="fvEmergency" value="${safe(fv.emergencyContact)}"></div>
      ${catalog.map(item => `<label class="check"><input type="checkbox" id="fv_${item.id}" ${fv.checks[item.id] ? 'checked' : ''}> ${safe(t('trip_visit_' + item.id) !== 'trip_visit_' + item.id ? t('trip_visit_' + item.id) : item.label)}</label>`).join('')}
      ${prepQs.length ? `<div class="insight" style="margin-top:12px"><strong>${t('trip_bring_qs')}</strong><ul style="margin:8px 0 0;padding-left:18px">${prepQs.slice(0, 8).map(q => `<li>${safe(q)}</li>`).join('')}</ul><p class="muted" style="margin:8px 0 0;font-size:12px">${t('trip_bring_qs_note')}</p></div>` : ''}
      <div class="formgroup"><label>${t('trip_visit_notes')}</label><textarea id="fvNotes">${safe(fv.notes || prepQs.slice(0, 3).join(String.fromCharCode(10)))}</textarea></div>
      <div class="notice">${t('trip_visit_notice')}</div>`;
    byId('factoryback').classList.add('show');
  };

  window.saveFactoryChecklist = function () {
    if (!factoryMeetingId) return;
    const c = ac();
    const m = state.meetings.find(x => x.id === factoryMeetingId || String(x.id) === String(factoryMeetingId));
    const co = companies.find(x => x.id === m?.companyId || x.id === Number(m?.companyId));
    const catalog = TB.visitChecklistCatalog(co?.type || '');
    const fv = c.factoryVisits[factoryMeetingId] || { checks: {} };
    fv.address = byId('fvAddress')?.value || '';
    fv.contactPerson = byId('fvContact')?.value || '';
    fv.emergencyContact = byId('fvEmergency')?.value || '';
    fv.notes = byId('fvNotes')?.value || '';
    fv.checks = fv.checks || {};
    catalog.forEach(item => {
      fv.checks[item.id] = !!byId('fv_' + item.id)?.checked;
    });
    c.factoryVisits[factoryMeetingId] = fv;
    touchCase(c); persist();
    closeFactoryModal();
    toast(t('toast_trip_visit_saved'));
    if (typeof renderTripPlanning === 'function' && currentPage === 'itinerary') renderTripPlanning();
    else if (typeof renderTripMap === 'function') renderTripMap();
  };
})();
