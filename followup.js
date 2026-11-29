/* TripBridge — Partnership Follow-up (outcomes, actions, negotiation, status) */
(function () {
  if (!window.TBCase) return;
  const TB = window.TBCase;
  let openFuSections = { outcomes: true, actions: true, negotiation: false, status: false };
  let fuPartnerId = null;

  function ac() {
    const c = typeof ensureCase === 'function' ? ensureCase() : null;
    if (c) TB.ensureCaseShape(c);
    return c;
  }

  function partnerCountry(companyId) {
    const co = companies.find(x => x.id === companyId || x.id === Number(companyId));
    if (co?.country) return co.country;
    const c = ac();
    return c?.originCountry === 'Indonesia' ? 'Germany' : 'Indonesia';
  }

  function partnerOpts(companyId) {
    const co = companies.find(x => x.id === companyId || x.id === Number(companyId));
    return { partnerType: co?.type || '' };
  }

  function resolveCompany(id) {
    return companies.find(x => x.id === id || x.id === Number(id) || String(x.id) === String(id)) || null;
  }

  function productLabel(c) {
    const primary = TB.primaryCaseProduct(c);
    return primary ? (primary.customLabel || primary.label) : (c.productDescription || '');
  }

  function partnershipLabel(c) {
    if (c.objective === 'find_manufacturer') return t('cm_label_mfr');
    if (c.objective === 'find_supplier') return t('cm_label_supplier');
    if (c.objective === 'find_buyers') return t('cm_label_buyer');
    return t('cm_label_distributor');
  }

  function caseMeetings(c) {
    return (window.state.meetings || []).filter(m => !m.caseId || m.caseId === c.id);
  }

  function completedMeetings(c, partnerId) {
    return caseMeetings(c).filter(m =>
      m.status === 'Completed' &&
      (partnerId == null || Number(m.companyId) === Number(partnerId))
    );
  }

  function eligiblePartners(c) {
    const ids = Array.from(new Set([
      ...(c.selectedPartners || []),
      ...(c.shortlistedPartners || []),
      ...caseMeetings(c).map(m => Number(m.companyId))
    ].filter(id => id != null && !Number.isNaN(Number(id))).map(Number)));
    return ids.map(resolveCompany).filter(Boolean);
  }

  function statusLabelKey(st) {
    return 'fu_pipe_' + st;
  }

  window.toggleFuSection = function (id) {
    openFuSections[id] = !openFuSections[id];
    renderFollowUp();
  };

  window.setFollowUpPartner = function (id) {
    fuPartnerId = Number(id);
    const c = ac();
    if (c && !c.selectedPartners.includes(fuPartnerId)) {
      c.selectedPartners = [fuPartnerId, ...c.selectedPartners];
      touchCase(c); persist();
    }
    renderFollowUp();
  };

  window.renderFollowUp = function () {
    const node = byId('followupWorkspace');
    if (!node) return;
    const c = ac();
    const partners = eligiblePartners(c);
    if (!fuPartnerId || !partners.some(p => Number(p.id) === Number(fuPartnerId))) {
      fuPartnerId = c.selectedPartners[0] != null
        ? Number(c.selectedPartners[0])
        : (partners[0]?.id ?? null);
    }
    const partner = fuPartnerId != null ? resolveCompany(fuPartnerId) : null;

    if (byId('fuPageTitle')) byId('fuPageTitle').textContent = t('title_followup');
    if (byId('fuPageLead')) {
      byId('fuPageLead').textContent = partner
        ? `${safe(c.companyName || t('mi_your_company'))} → ${safe(partner.name.replace(' (FICTIONAL)', ''))}`
        : t('fu_empty_lead');
    }

    const strip = byId('fuCaseStrip');
    if (strip) {
      if (!partner) strip.innerHTML = '';
      else {
        const pf = TB.partnerFollowUpFor(c, partner.id);
        strip.innerHTML = `<div class="case-strip"><div>
          <strong>${safe(c.companyName || t('mi_your_company'))} → ${safe(partner.name.replace(' (FICTIONAL)', ''))}</strong>
          <div class="muted">${safe(productLabel(c))} · ${safe(partner.country)} · ${safe(partnershipLabel(c))} · ${t('fu_status')}: ${t(statusLabelKey(pf.partnershipStatus))}</div>
        </div>
        <button class="btn small outline" onclick="go('meetings')">${t('fu_open_comms')}</button></div>`;
      }
    }

    if (!partner) {
      node.innerHTML = `<div class="empty pr-empty">
        <strong style="display:block;color:var(--ink);font-size:16px;margin-bottom:6px">${t('fu_empty_partner_title')}</strong>
        ${t('fu_empty_partner_body')}<br>
        <button class="btn" style="margin-top:14px" onclick="go('partners')">${t('pr_find_partners')}</button>
      </div>`;
      return;
    }

    const completed = completedMeetings(c, partner.id);
    const allForPartner = caseMeetings(c).filter(m => Number(m.companyId) === Number(partner.id));
    const pf = TB.partnerFollowUpFor(c, partner.id);

    // Seed negotiation products from case if empty
    const negProducts = pf.negotiation.fields.products;
    if (!negProducts.value && productLabel(c)) {
      negProducts.value = productLabel(c);
    }

    const openActions = (c.followUpTasks || []).filter(t =>
      Number(t.partnerId) === Number(partner.id) &&
      !['completed', 'cancelled'].includes(TB.normalizeFollowActionStatus(t.status))
    ).length;
    // Also count tasks without partnerId that belong to this case context (legacy)
    const legacyOpen = (c.followUpTasks || []).filter(t =>
      t.partnerId == null &&
      !['completed', 'cancelled'].includes(TB.normalizeFollowActionStatus(t.status))
    ).length;
    const openCount = openActions + legacyOpen;

    const lastMeeting = completed.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)))[0]
      || pf.outcomes.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
    const nextAction = (c.followUpTasks || [])
      .filter(t => (t.partnerId == null || Number(t.partnerId) === Number(partner.id)) && TB.normalizeFollowActionStatus(t.status) === 'open')
      .sort((a, b) => String(a.deadline || '9999').localeCompare(String(b.deadline || '9999')))[0];

    const sec = (id, title, body) => `<div class="card trip-section">
      <button type="button" class="trip-sec-head" onclick="toggleFuSection('${id}')">
        <strong>${title}</strong><span class="muted">${openFuSections[id] ? '▾' : '▸'}</span>
      </button>
      <div class="trip-sec-body" style="display:${openFuSections[id] ? '' : 'none'}">${body}</div>
    </div>`;

    node.innerHTML = `
      ${partners.length > 1 ? `<div class="formgroup"><label>${t('fu_partner_switch')}</label>
        <select onchange="setFollowUpPartner(this.value)">
          ${partners.map(p => `<option value="${p.id}" ${Number(p.id) === Number(partner.id) ? 'selected' : ''}>${safe(p.name.replace(' (FICTIONAL)', ''))} · ${safe(p.city)}</option>`).join('')}
        </select></div>` : ''}
      <div class="insight" style="margin-bottom:12px">
        <strong>${safe(c.companyName || t('mi_your_company'))} → ${safe(partner.name.replace(' (FICTIONAL)', ''))}</strong>
        <div class="mi-meta" style="margin-top:6px">${t('fu_sum_product')}: ${safe(productLabel(c) || '—')}</div>
        <div class="mi-meta">${t('fu_status')}: ${t(statusLabelKey(pf.partnershipStatus))} · ${t('fu_sum_open')}: ${openCount}</div>
        <div class="mi-meta">${t('fu_sum_last')}: ${safe(lastMeeting?.date || t('fu_none'))} · ${t('fu_sum_next')}: ${safe(nextAction?.title || nextAction?.text || t('fu_none'))}</div>
        <p class="mi-meta" style="margin:8px 0 0">${t('fu_demo_note')}</p>
      </div>
      ${!completed.length && !pf.outcomes.length ? `<div class="notice" style="margin-bottom:12px">${t('fu_need_completed')}
        <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:8px">
          <button class="btn small" onclick="go('meetings')">${t('fu_open_comms')}</button>
          ${allForPartner.filter(m => m.status === 'Confirmed' || m.status === 'Proposed').map(m =>
            `<button class="btn small outline" onclick="recordMeetingOccurred(${m.id})">${t('fu_mark_occurred')}: ${safe(m.date || m.title || m.id)}</button>`
          ).join('')}
        </div>
      </div>` : ''}
      ${sec('outcomes', t('fu_sec_outcomes'), renderOutcomesHtml(c, partner, completed, pf))}
      ${sec('actions', t('fu_sec_actions'), renderActionsHtml(c, partner))}
      ${sec('negotiation', t('fu_sec_negotiation'), renderNegotiationHtml(c, partner, pf))}
      ${sec('status', t('fu_sec_status'), renderStatusHtml(c, partner, pf))}
    `;
  };

  function renderOutcomesHtml(c, partner, completed, pf) {
    const outcomes = (pf.outcomes || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const unlinkedCompleted = completed.filter(m => !outcomes.some(o => String(o.meetingId) === String(m.id)));
    return `<p class="muted" style="font-size:12px;margin:0 0 12px">${t('fu_outcomes_lead')}</p>
      ${outcomes.length ? outcomes.map(o => {
        const m = (window.state.meetings || []).find(x => String(x.id) === String(o.meetingId));
        const format = o.format || m?.format || '';
        return `<div class="listrow"><div style="flex:1">
          <strong>${safe(o.date || m?.date || '—')} · ${format === 'online' ? t('cm_meet_online') : format === 'in_person' ? t('cm_meet_in_person') : t('cm_meet_format_unknown')}</strong>
          <span class="badge" style="margin-left:8px">${t('fu_interest_' + o.interest)}</span>
          <div class="mi-meta">${safe(partner.name.replace(' (FICTIONAL)', ''))} · ${t('pd_fictional')}</div>
          <div class="formgroup" style="margin-top:8px"><label>${t('fu_summary')}</label>
            <textarea rows="2" onchange="updateMeetingOutcome('${o.id}','summary',this.value)">${safe(o.summary)}</textarea></div>
          <div class="formgroup"><label>${t('fu_topics')}</label>
            <textarea rows="2" onchange="updateMeetingOutcome('${o.id}','topics',this.value)">${safe(o.topics)}</textarea></div>
          <div class="formgroup"><label>${t('fu_decisions')}</label>
            <textarea rows="2" onchange="updateMeetingOutcome('${o.id}','decisions',this.value)">${safe(o.decisions || m?.decisions || '')}</textarea></div>
          <div class="formrow">
            <div class="formgroup"><label>${t('fu_interest')}</label>
              <select onchange="updateMeetingOutcome('${o.id}','interest',this.value)">
                ${TB.PARTNER_INTEREST.map(i => `<option value="${i}" ${o.interest === i ? 'selected' : ''}>${t('fu_interest_' + i)}</option>`).join('')}
              </select></div>
            <div class="formgroup"><label>${t('fu_next_steps')}</label>
              <input value="${safe(o.nextSteps)}" onchange="updateMeetingOutcome('${o.id}','nextSteps',this.value)"></div>
          </div>
          ${o.nextSteps ? `<button class="btn small outline" onclick="addOutcomeAction('${o.id}')">${t('fu_next_to_action')}</button>` : ''}
        </div></div>`;
      }).join('') : `<div class="empty">${t('fu_outcomes_empty')}</div>`}
      ${unlinkedCompleted.length ? `<h4 style="margin:16px 0 8px">${t('fu_completed_meetings')}</h4>
        ${unlinkedCompleted.map(m => `<div class="listrow"><div>
          <strong>${safe(m.date)} · ${m.format === 'online' ? t('cm_meet_online') : m.format === 'in_person' ? t('cm_meet_in_person') : t('cm_meet_format_unknown')}</strong>
          <div class="mi-meta">${safe(m.title || m.agenda || m.objective || '')}</div>
        </div>
        <button class="btn small" onclick="createOutcomeFromMeeting(${m.id})">${t('fu_record_outcome')}</button></div>`).join('')}` : ''}
      <div class="card" style="margin-top:12px;background:#f7faf9;box-shadow:none">
        <h4 style="margin:0 0 8px">${t('fu_new_outcome')}</h4>
        <p class="mi-meta" style="margin:0 0 8px">${t('fu_new_outcome_lead')}</p>
        <div class="formrow">
          <div class="formgroup"><label>${t('fu_outcome_meeting')}</label>
            <select id="fuOutcomeMeeting">
              <option value="">${t('fu_outcome_manual')}</option>
              ${completedMeetings(c, partner.id).map(m => `<option value="${m.id}">${safe(m.date)} · ${safe(m.title || m.objective || m.id)}</option>`).join('')}
            </select></div>
          <div class="formgroup"><label>${t('cm_meet_format')}</label>
            <select id="fuOutcomeFormat"><option value="online">${t('cm_meet_online')}</option><option value="in_person">${t('cm_meet_in_person')}</option></select></div>
        </div>
        <div class="formgroup"><label>${t('fu_meeting_date')}</label><input type="date" id="fuOutcomeDate"></div>
        <div class="formgroup"><label>${t('fu_summary')}</label><textarea id="fuOutcomeSummary" rows="2"></textarea></div>
        <button class="btn small" onclick="createManualOutcome()">${t('fu_save_outcome')}</button>
      </div>`;
  }

  function renderActionsHtml(c, partner) {
    TB.syncFollowUpActionsFromSources(c, partner.id, partnerCountry(partner.id), partnerOpts(partner.id));
    const tasks = (c.followUpTasks || []).filter(t =>
      t.partnerId == null || Number(t.partnerId) === Number(partner.id)
    );
    // Preserve completed — show all, open first
    const sorted = tasks.slice().sort((a, b) => {
      const order = { open: 0, in_progress: 1, completed: 2, cancelled: 3 };
      return (order[TB.normalizeFollowActionStatus(a.status)] ?? 9) - (order[TB.normalizeFollowActionStatus(b.status)] ?? 9);
    });
    return `<p class="muted" style="font-size:12px;margin:0 0 12px">${t('fu_actions_lead')}</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">
        <button class="btn small outline" onclick="refreshFollowActions()">${t('fu_refresh_actions')}</button>
      </div>
      ${sorted.length ? sorted.map(task => {
        const st = TB.normalizeFollowActionStatus(task.status);
        return `<div class="ready-action">
          <div class="split" style="gap:10px;align-items:flex-start">
            <div style="flex:1;min-width:0">
              <strong>${safe(task.title || task.text)}</strong>
              ${task.description ? `<p class="muted" style="margin:4px 0 0;font-size:12px">${safe(task.description)}</p>` : ''}
              <div class="mi-meta">${t('fu_source')}: ${safe(task.source)} ${task.itemId ? '· ' + safe(task.itemId) : ''}</div>
              <div class="formrow" style="margin-top:8px">
                <div class="formgroup"><label>${t('fu_owner')}</label>
                  <input value="${safe(task.owner || '')}" onchange="updateFollowTask('${task.id}','owner',this.value)"></div>
                <div class="formgroup"><label>${t('fu_due')}</label>
                  <input type="date" value="${safe(task.deadline || '')}" onchange="updateFollowTask('${task.id}','deadline',this.value)"></div>
                <div class="formgroup"><label>${t('fu_priority')}</label>
                  <select onchange="updateFollowTask('${task.id}','priority',this.value)">
                    ${['high', 'medium', 'low'].map(p => `<option value="${p}" ${task.priority === p ? 'selected' : ''}>${t('fu_prio_' + p)}</option>`).join('')}
                  </select></div>
                <div class="formgroup"><label>${t('fu_action_status')}</label>
                  <select onchange="updateFollowTask('${task.id}','status',this.value)">
                    ${TB.FOLLOWUP_ACTION_STATUSES.map(s => `<option value="${s}" ${st === s ? 'selected' : ''}>${t('fu_act_' + s)}</option>`).join('')}
                  </select></div>
              </div>
              <div class="formgroup"><label>${t('fu_action_notes')}</label>
                <input value="${safe(task.notes || '')}" onchange="updateFollowTask('${task.id}','notes',this.value)"></div>
            </div>
            <span class="badge">${t('fu_act_' + st)}</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">
            <button class="btn small outline" onclick="draftFollowUpMessage('${task.id}')">${t('fu_draft_message')}</button>
            ${task.docRequestId || task.itemId ? `<button class="btn small outline" onclick="openFollowDoc('${task.id}')">${t('fu_open_docs')}</button>` : ''}
          </div>
          <p class="mi-meta" style="margin:8px 0 0">${t('fu_action_no_auto_gap')}</p>
        </div>`;
      }).join('') : `<div class="empty">${t('fu_actions_empty')}</div>`}
      <div class="card" style="margin-top:12px;background:#f7faf9;box-shadow:none">
        <h4 style="margin:0 0 8px">${t('fu_add_action')}</h4>
        <div class="formgroup"><label>${t('fu_action_title')}</label><input id="fuNewTitle" placeholder="${t('fu_action_title_ph')}"></div>
        <div class="formgroup"><label>${t('fu_action_desc')}</label><textarea id="fuNewDesc" rows="2"></textarea></div>
        <div class="formrow">
          <div class="formgroup"><label>${t('fu_owner')}</label><input id="fuNewOwner" value="${safe(c.companyName || '')}"></div>
          <div class="formgroup"><label>${t('fu_due')}</label><input type="date" id="fuNewDeadline"></div>
        </div>
        <button class="btn small" onclick="addFollowTask()">${t('fu_add_action_btn')}</button>
      </div>`;
  }

  function renderNegotiationHtml(c, partner, pf) {
    const fields = pf.negotiation.fields;
    const labels = {
      products: t('fu_neg_products'), quantities: t('fu_neg_qty'), moq: t('fu_neg_moq'),
      quotationRef: t('fu_neg_quote'), price: t('fu_neg_price'), currency: t('fu_neg_currency'),
      paymentTerms: t('fu_neg_payment'), deliveryTerms: t('fu_neg_delivery'),
      leadTime: t('fu_neg_leadtime'), warranty: t('fu_neg_warranty'),
      exclusivity: t('fu_neg_excl'), notes: t('fu_neg_notes')
    };
    return `<p class="muted" style="font-size:12px;margin:0 0 8px">${t('fu_neg_lead')}</p>
      <p class="mi-meta" style="margin:0 0 12px">${t('fu_neg_legal')}</p>
      ${TB.NEGOTIATION_FIELDS.map(key => {
        const term = fields[key] || { value: '', status: 'not_discussed', history: [] };
        return `<div class="listrow" style="align-items:flex-start">
          <div style="flex:1;min-width:0">
            <label style="font-weight:700;font-size:13px">${labels[key] || key}</label>
            <input style="margin-top:6px;width:100%" value="${safe(term.value)}" onchange="updateNegotiationField('${key}',this.value)">
            ${term.history?.length ? `<div class="mi-meta" style="margin-top:4px">${t('fu_neg_prev')}: ${safe(term.history[term.history.length - 1].value || '—')} (${t('fu_neg_' + (term.history[term.history.length - 1].status || 'not_discussed'))})</div>` : ''}
          </div>
          <select style="min-width:140px" onchange="updateNegotiationStatus('${key}',this.value)">
            ${TB.NEGOTIATION_TERM_STATUSES.map(s => `<option value="${s}" ${term.status === s ? 'selected' : ''}>${t('fu_neg_' + s)}</option>`).join('')}
          </select>
        </div>`;
      }).join('')}`;
  }

  function renderStatusHtml(c, partner, pf) {
    return `<p class="muted" style="font-size:12px;margin:0 0 12px">${t('fu_pipe_lead')}</p>
      <div class="formgroup"><label>${t('fu_status')}</label>
        <select id="fuPipeStatus" onchange="changePartnershipStatus(this.value)">
          ${TB.PARTNERSHIP_PIPELINE.map(s => `<option value="${s}" ${pf.partnershipStatus === s ? 'selected' : ''}>${t(statusLabelKey(s))}</option>`).join('')}
        </select></div>
      <div class="formgroup"><label>${t('fu_status_note')}</label>
        <textarea rows="2" onchange="updatePartnershipStatusNote(this.value)">${safe(pf.statusNote || '')}</textarea></div>
      <p class="mi-meta">${t('fu_status_changed')}: ${safe(pf.statusChangedAt ? new Date(pf.statusChangedAt).toLocaleString() : t('fu_none'))}</p>
      <p class="notice" style="margin-top:10px">${t('fu_pipe_notice')}</p>
      ${pf.statusHistory?.length ? `<h4 style="margin:14px 0 8px">${t('fu_status_history')}</h4>
        <ul style="margin:0;padding-left:18px;font-size:12px">${pf.statusHistory.slice().reverse().slice(0, 8).map(h =>
          `<li>${t(statusLabelKey(h.status))} · ${safe(h.at ? new Date(h.at).toLocaleDateString() : '')}${h.note ? ' — ' + safe(h.note) : ''}</li>`
        ).join('')}</ul>` : ''}`;
  }

  window.recordMeetingOccurred = function (meetingId) {
    const m = (window.state.meetings || []).find(x => x.id === meetingId || String(x.id) === String(meetingId));
    if (!m) return;
    if (m.status === 'Proposed' || m.status === 'Confirmed' || m.status === 'Requested' || m.status === 'Draft') {
      m.status = 'Completed';
      persist();
    }
    createOutcomeFromMeeting(m.id);
  };

  window.createOutcomeFromMeeting = function (meetingId) {
    const c = ac();
    const m = (window.state.meetings || []).find(x => x.id === meetingId || String(x.id) === String(meetingId));
    if (!m) return;
    if (m.status !== 'Completed') {
      toast(t('toast_fu_need_completed'));
      return;
    }
    const partnerId = Number(m.companyId);
    const pf = TB.partnerFollowUpFor(c, partnerId);
    if (pf.outcomes.some(o => String(o.meetingId) === String(m.id))) {
      toast(t('toast_fu_outcome_exists'));
      renderFollowUp();
      return;
    }
    pf.outcomes.push(TB.emptyMeetingOutcome({
      meetingId: m.id,
      partnerId,
      date: m.date || '',
      format: m.format || '',
      summary: m.notes || m.agenda || m.objective || '',
      decisions: m.decisions || '',
      interest: 'unknown',
      nextSteps: ''
    }));
    fuPartnerId = partnerId;
    touchCase(c); persist();
    toast(t('toast_fu_outcome_saved'));
    openFuSections.outcomes = true;
    renderFollowUp();
  };

  window.createManualOutcome = function () {
    const c = ac();
    const partner = resolveCompany(fuPartnerId);
    if (!partner) return;
    const meetingId = byId('fuOutcomeMeeting')?.value || '';
    if (meetingId) {
      createOutcomeFromMeeting(Number(meetingId) || meetingId);
      return;
    }
    // Explicit record that a meeting occurred without inventing a Proposed→Completed silent path
    const date = byId('fuOutcomeDate')?.value;
    const summary = (byId('fuOutcomeSummary')?.value || '').trim();
    if (!date || !summary) { toast(t('toast_fu_outcome_fields')); return; }
    const format = byId('fuOutcomeFormat')?.value || 'online';
    const meeting = {
      id: Date.now(),
      caseId: c.id,
      companyId: partner.id,
      title: t('fu_recorded_meeting'),
      date,
      time: '',
      format,
      status: 'Completed',
      objective: summary.slice(0, 200),
      agenda: summary.slice(0, 500),
      notes: summary,
      decisions: ''
    };
    window.state.meetings = window.state.meetings || [];
    window.state.meetings.push(meeting);
    const pf = TB.partnerFollowUpFor(c, partner.id);
    pf.outcomes.push(TB.emptyMeetingOutcome({
      meetingId: meeting.id,
      partnerId: partner.id,
      date,
      format,
      summary,
      interest: 'unknown'
    }));
    touchCase(c); persist();
    toast(t('toast_fu_outcome_saved'));
    renderFollowUp();
  };

  window.updateMeetingOutcome = function (outcomeId, field, value) {
    const c = ac();
    const pf = TB.partnerFollowUpFor(c, fuPartnerId);
    const o = pf.outcomes.find(x => x.id === outcomeId);
    if (!o) return;
    if (field === 'interest' && TB.PARTNER_INTEREST.includes(value)) o.interest = value;
    else if (['summary', 'topics', 'decisions', 'nextSteps', 'date'].includes(field)) {
      o[field] = String(value || '').slice(0, field === 'nextSteps' ? 1000 : 2000);
    }
    o.updatedAt = new Date().toISOString();
    // Mirror decisions onto meeting record without duplicating meetings
    if (field === 'decisions' && o.meetingId != null) {
      const m = (window.state.meetings || []).find(x => String(x.id) === String(o.meetingId));
      if (m) m.decisions = o.decisions;
    }
    if (field === 'summary' && o.meetingId != null) {
      const m = (window.state.meetings || []).find(x => String(x.id) === String(o.meetingId));
      if (m && !m.notes) m.notes = o.summary.slice(0, 4000);
    }
    touchCase(c); persist();
  };

  window.addOutcomeAction = function (outcomeId) {
    const c = ac();
    const pf = TB.partnerFollowUpFor(c, fuPartnerId);
    const o = pf.outcomes.find(x => x.id === outcomeId);
    if (!o || !o.nextSteps) return;
    const exists = (c.followUpTasks || []).some(t =>
      t.outcomeId === outcomeId || (t.text === o.nextSteps && t.source === 'meeting_outcome')
    );
    if (exists) { toast(t('toast_fu_action_exists')); return; }
    c.followUpTasks.push(TB.makeFollowUpTask({
      title: o.nextSteps,
      text: o.nextSteps,
      partnerId: fuPartnerId,
      meetingId: o.meetingId,
      outcomeId: o.id,
      owner: c.companyName || '',
      source: 'meeting_outcome',
      status: 'open',
      priority: 'high'
    }));
    touchCase(c); persist();
    toast(t('toast_fu_action_added'));
    openFuSections.actions = true;
    renderFollowUp();
  };

  window.refreshFollowActions = function () {
    const c = ac();
    if (fuPartnerId == null) return;
    const res = TB.syncFollowUpActionsFromSources(c, fuPartnerId, partnerCountry(fuPartnerId), partnerOpts(fuPartnerId));
    touchCase(c); persist();
    toast(res.added ? t('toast_fu_actions_synced', { n: res.added }) : t('toast_fu_actions_none'));
    renderFollowUp();
  };

  window.addFollowTask = function () {
    const title = (byId('fuNewTitle')?.value || byId('fuTask')?.value || '').trim();
    if (!title) { toast(t('toast_fu_action_title')); return; }
    const c = ac();
    const exists = (c.followUpTasks || []).some(t =>
      (t.title === title || t.text === title) && TB.normalizeFollowActionStatus(t.status) !== 'cancelled'
    );
    if (exists) { toast(t('toast_fu_action_exists')); return; }
    c.followUpTasks.push(TB.makeFollowUpTask({
      title,
      text: title,
      description: (byId('fuNewDesc')?.value || '').trim(),
      owner: (byId('fuNewOwner')?.value || byId('fuOwner')?.value || c.companyName || '').trim(),
      deadline: byId('fuNewDeadline')?.value || byId('fuDeadline')?.value || '',
      partnerId: fuPartnerId,
      source: 'manual',
      status: 'open'
    }));
    touchCase(c); persist();
    renderFollowUp();
  };

  window.updateFollowTask = function (id, field, value) {
    const c = ac();
    const task = (c.followUpTasks || []).find(x => String(x.id) === String(id));
    if (!task) return;
    if (field === 'owner') task.owner = String(value || '').slice(0, 120);
    if (field === 'deadline') task.deadline = String(value || '');
    if (field === 'priority' && ['high', 'medium', 'low'].includes(value)) task.priority = value;
    if (field === 'status') task.status = TB.normalizeFollowActionStatus(value);
    if (field === 'notes') task.notes = String(value || '').slice(0, 1000);
    if (field === 'text' || field === 'title') {
      task.title = String(value || '').slice(0, 400);
      task.text = task.title;
    }
    task.updatedAt = new Date().toISOString();
    // Completing a follow-up task does NOT close readiness gaps / action-plan items
    touchCase(c); persist();
    if (field === 'status') renderFollowUp();
  };

  window.toggleFollowTask = function (id, done) {
    updateFollowTask(id, 'status', done ? 'completed' : 'open');
  };

  window.draftFollowUpMessage = function (taskId) {
    const c = ac();
    const task = (c.followUpTasks || []).find(x => String(x.id) === String(taskId));
    if (!task) return;
    const partnerId = task.partnerId || fuPartnerId;
    if (partnerId != null) {
      c.selectedPartners = [Number(partnerId)];
      touchCase(c); persist();
    }
    const draft = task.description || task.title || task.text || '';
    go('meetings');
    setTimeout(() => {
      if (typeof showCommsTab === 'function') showCommsTab('chat');
      if (typeof openChatThread === 'function' && partnerId != null) openChatThread(Number(partnerId));
      const input = byId('chatInput');
      if (input) {
        input.value = draft + (draft ? ' ' : '') + '(' + t('cm_simulated') + ')';
        input.focus();
      }
      toast(t('toast_fu_draft_ready'));
    }, 50);
  };

  window.openFollowDoc = function (taskId) {
    const c = ac();
    const task = (c.followUpTasks || []).find(x => String(x.id) === String(taskId));
    if (!task) return;
    const partnerId = task.partnerId || fuPartnerId;
    if (partnerId != null) {
      c.selectedPartners = [Number(partnerId)];
      touchCase(c); persist();
    }
    go('meetings');
    setTimeout(() => {
      if (typeof showCommsTab === 'function') showCommsTab('docs');
    }, 40);
  };

  window.updateNegotiationField = function (field, value) {
    const c = ac();
    if (fuPartnerId == null) return;
    const pf = TB.partnerFollowUpFor(c, fuPartnerId);
    const current = pf.negotiation.fields[field]?.status || 'not_discussed';
    const nextStatus = current === 'not_discussed' && value ? 'proposed' : current;
    TB.setNegotiationField(c, fuPartnerId, field, value, nextStatus);
    touchCase(c); persist();
  };

  window.updateNegotiationStatus = function (field, status) {
    const c = ac();
    if (fuPartnerId == null) return;
    const pf = TB.partnerFollowUpFor(c, fuPartnerId);
    const value = pf.negotiation.fields[field]?.value || '';
    TB.setNegotiationField(c, fuPartnerId, field, value, status);
    touchCase(c); persist();
    // Agreed terms never auto-sign the partnership
    renderFollowUp();
  };

  window.changePartnershipStatus = function (status) {
    const c = ac();
    if (fuPartnerId == null) return;
    if (status === 'agreement_signed' || status === 'partnership_active') {
      // Require explicit confirmation — still user-driven, not automatic from negotiation
      if (!confirm(t('fu_sign_confirm'))) {
        renderFollowUp();
        return;
      }
    }
    TB.setPartnershipStatus(c, fuPartnerId, status);
    touchCase(c); persist();
    toast(t('toast_fu_status', { status: t(statusLabelKey(status)) }));
    renderFollowUp();
  };

  window.updatePartnershipStatusNote = function (note) {
    const c = ac();
    if (fuPartnerId == null) return;
    const pf = TB.partnerFollowUpFor(c, fuPartnerId);
    pf.statusNote = String(note || '').slice(0, 500);
    touchCase(c); persist();
  };

  window.saveFollowMilestone = function (v) {
    const c = ac();
    c.followUpMilestone = String(v || '').slice(0, 300);
    touchCase(c); persist();
  };

  // Keep legacy meeting-note helpers working
  window.updateMeetingFollow = function (id, field, value) {
    const m = (window.state.meetings || []).find(x => x.id === id);
    if (!m) return;
    m[field] = String(value || '').slice(0, 4000);
    const c = ac();
    touchCase(c); persist();
  };

  window.promoteOpenQuestions = function (meetingId) {
    const c = ac();
    const m = (window.state.meetings || []).find(x => x.id === meetingId);
    const companyId = m?.companyId || c.selectedPartners[0];
    if (!companyId) { toast(t('toast_fu_no_partner')); return; }
    TB.syncFollowUpActionsFromSources(c, companyId, partnerCountry(companyId), partnerOpts(companyId));
    const qs = TB.openDiligenceQuestions(c, companyId, partnerCountry(companyId));
    let added = 0;
    qs.forEach(q => {
      if ((c.followUpTasks || []).some(t => (t.text === q || t.title === q) && TB.normalizeFollowActionStatus(t.status) === 'open')) return;
      c.followUpTasks.push(TB.makeFollowUpTask({
        title: q,
        text: q,
        partnerId: companyId,
        meetingId,
        owner: c.companyName || '',
        source: 'open_question',
        status: 'open'
      }));
      added++;
    });
    touchCase(c); persist();
    toast(added ? t('toast_fu_actions_synced', { n: added }) : t('toast_fu_actions_none'));
    if (typeof renderFollowUp === 'function') renderFollowUp();
  };
})();
