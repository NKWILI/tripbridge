/* PartPakt — Shared Workspace Task Board (Package 2).
 * Kanban / list / calendar views over partnerRun.boardTasks.
 * Assignments use workspace members only. Persistence is LocalStorage via the case.
 */
(function () {
  if (!window.TBCase) return;
  const TB = window.TBCase;

  let boardView = 'board';
  let detailTaskId = null;
  let createOpen = false;
  let createDefaults = null;
  let filters = { q: '', memberId: '', company: '', priority: '', status: '' };
  let calMode = 'month';
  /** Month shown in calendar mode: { y, m } with m 0–11. Null = current month. */
  let calCursor = null;
  let dragTaskId = null;

  function ac() {
    const c = typeof ensureCase === 'function' ? ensureCase() : null;
    if (c) TB.ensureCaseShape(c);
    return c;
  }

  function save(c) {
    if (c && typeof touchCase === 'function') touchCase(c);
    if (typeof persist === 'function') persist();
  }

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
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

  function fmtDay(iso) {
    if (!iso) return '';
    const loc = state.lang === 'de' ? 'de-DE' : state.lang === 'id' ? 'id-ID' : 'en-GB';
    const d = new Date(iso + 'T00:00:00');
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function memberById(run, id) {
    return (run.members || []).find(m => m.id === id) || null;
  }

  function companyLabel(c, partner, side) {
    if (side === 'partner') return partnerName(partner) || t('sw_board_company_partner');
    if (side === 'both') return t('sw_board_company_both');
    return c.companyName || t('mi_your_company');
  }

  function filteredTasks(c, partnerId) {
    const actor = TB.actingMember(c, partnerId);
    let list = TB.boardTasksVisible(c, partnerId, actor);
    const q = String(filters.q || '').trim().toLowerCase();
    if (q) {
      list = list.filter(task =>
        String(task.title).toLowerCase().includes(q)
        || String(task.description).toLowerCase().includes(q)
        || String(task.category).toLowerCase().includes(q)
      );
    }
    if (filters.memberId) list = list.filter(task => task.assigneeIds.includes(filters.memberId));
    if (filters.company === 'us' || filters.company === 'partner') {
      list = list.filter(task => task.companySide === filters.company || task.companySide === 'both');
    }
    if (filters.priority) list = list.filter(task => task.priority === filters.priority);
    if (filters.status) list = list.filter(task => task.status === filters.status);
    return list;
  }

  function checklistProgress(task) {
    const total = (task.subtasks || []).length;
    if (!total) return null;
    const done = task.subtasks.filter(s => s.done).length;
    return { done, total, pct: Math.round((done / total) * 100) };
  }

  function isOverdue(task, day) {
    return !!(task.deadline && task.deadline < day && task.status !== 'done');
  }

  function awaitingApproval(task) {
    return !!(task.approvalRequired && task.status === 'review' && !task.approved);
  }

  function avatarStack(run, ids) {
    const people = (ids || []).map(id => memberById(run, id)).filter(Boolean).slice(0, 3);
    if (!people.length) return `<span class="sw-board-unassigned">${safe(t('sw_board_unassigned'))}</span>`;
    return `<span class="sw-board-avatars">${people.map(m =>
      `<span class="sw-mono small" title="${safe(m.name)}">${safe(monogram(m.name))}</span>`
    ).join('')}</span>`;
  }

  function statsCardHtml(c, partnerId) {
    const stats = TB.boardTaskStats(c, partnerId, todayIso());
    return `<section class="card sw-board-stats-card" aria-labelledby="swBoardStatsTitle">
      <div class="prun-sec-head">
        <h2 id="swBoardStatsTitle">${safe(t('sw_board_progress'))}</h2>
        <button type="button" class="btn small outline" onclick="setRunTab('tasks')">${safe(t('sw_board_open'))}</button>
      </div>
      <ul class="sw-board-stats">${statsRow(stats)}</ul>
    </section>`;
  }

  function statsRow(stats) {
    const cells = [
      ['total', stats.total],
      ['completed', stats.completed],
      ['in_progress', stats.inProgress],
      ['review', stats.review],
      ['overdue', stats.overdue]
    ];
    return cells.map(([key, n]) =>
      `<li class="is-${key}"><strong>${n}</strong><span>${safe(t('sw_board_stat_' + key))}</span></li>`
    ).join('');
  }

  function headerHtml(c, partnerId, partner, stats, tipHtml) {
    const run = TB.partnerRunFor(c, partnerId);
    const actor = TB.actingMember(c, partnerId);
    const canInvite = TB.memberCanInvite(actor);
    const g = guided();
    return `<header class="sw-board-head">
      <div class="sw-board-titles">
        <p class="sw-kicker">${safe(c.companyName || t('mi_your_company'))} × ${safe(partnerName(partner))}</p>
        <h2>${safe(t('sw_board_name'))}</h2>
        ${g ? `<p class="muted">${safe(t('sw_board_lead_guided'))}</p>` : `<p class="muted">${safe(t('sw_board_lead'))}</p>`}
      </div>
      <div class="sw-board-people">
        <ul class="sw-avatar-row sw-board-team" aria-label="${safe(t('sw_nav_team'))}">${run.members.map(m =>
          `<li title="${safe(m.name)}"><span class="sw-mono">${safe(monogram(m.name))}</span></li>`
        ).join('')}</ul>
        <div class="sw-board-actions">
          ${canInvite ? `<button type="button" class="btn small outline" onclick="openInviteColleague()">${safe(t('sw_invite'))}</button>` : ''}
          <button type="button" class="btn small" onclick="openBoardCreate()">${safe(t('sw_board_create'))}</button>
        </div>
      </div>
      <ul class="sw-board-stats">${statsRow(stats)}</ul>
      <div class="sw-board-toolbar">
        <div class="sw-board-views" role="tablist" aria-label="${safe(t('sw_board_view'))}">
          ${['board', 'list', 'calendar'].map(v =>
            `<button type="button" class="sw-board-view${boardView === v ? ' is-on' : ''}" aria-pressed="${boardView === v}" onclick="setBoardView('${v}')">${safe(t('sw_board_view_' + v))}</button>`
          ).join('')}
        </div>
        <div class="sw-board-filters">
          <label class="sw-board-search"><span class="sr-only">${safe(t('sw_board_search'))}</span>
            <input type="search" class="field" value="${safe(filters.q)}" placeholder="${safe(t('sw_board_search'))}" oninput="setBoardFilter('q', this.value)"></label>
          <label><span class="sr-only">${safe(t('sw_board_filter_member'))}</span>
            <select class="field" onchange="setBoardFilter('memberId', this.value)">
              <option value="">${safe(t('sw_board_filter_member'))}</option>
              ${run.members.map(m => `<option value="${safe(m.id)}"${filters.memberId === m.id ? ' selected' : ''}>${safe(m.name)}</option>`).join('')}
            </select></label>
          <label><span class="sr-only">${safe(t('sw_board_filter_company'))}</span>
            <select class="field" onchange="setBoardFilter('company', this.value)">
              <option value="">${safe(t('sw_board_filter_company'))}</option>
              <option value="us"${filters.company === 'us' ? ' selected' : ''}>${safe(c.companyName || t('mi_your_company'))}</option>
              <option value="partner"${filters.company === 'partner' ? ' selected' : ''}>${safe(partnerName(partner))}</option>
            </select></label>
          <label><span class="sr-only">${safe(t('sw_board_filter_priority'))}</span>
            <select class="field" onchange="setBoardFilter('priority', this.value)">
              <option value="">${safe(t('sw_board_filter_priority'))}</option>
              ${TB.BOARD_PRIORITIES.map(p => `<option value="${p}"${filters.priority === p ? ' selected' : ''}>${safe(t('sw_board_prio_' + p))}</option>`).join('')}
            </select></label>
          <label><span class="sr-only">${safe(t('sw_board_filter_status'))}</span>
            <select class="field" onchange="setBoardFilter('status', this.value)">
              <option value="">${safe(t('sw_board_filter_status'))}</option>
              ${TB.BOARD_STATUSES.map(s => `<option value="${s}"${filters.status === s ? ' selected' : ''}>${safe(t('sw_board_status_' + s))}</option>`).join('')}
            </select></label>
        </div>
      </div>
      ${tipHtml || ''}
    </header>`;
  }

  function cardHtml(c, partner, run, task, day) {
    const prog = checklistProgress(task);
    const overdue = isOverdue(task, day);
    const wait = awaitingApproval(task);
    const approver = wait ? memberById(run, task.approverId) : null;
    return `<article class="sw-task-card${overdue ? ' is-overdue' : ''}${wait ? ' is-awaiting' : ''}" draggable="true"
      data-task-id="${safe(task.id)}"
      ondragstart="boardDragStart(event,'${task.id}')"
      ondragend="boardDragEnd(event)"
      onclick="openBoardTask('${task.id}')">
      <div class="sw-task-card-top">
        <span class="sw-task-cat">${safe(t('sw_board_cat_' + task.category))}</span>
        <span class="sw-task-prio is-${task.priority}">${safe(t('sw_board_prio_' + task.priority))}</span>
      </div>
      <h3 class="sw-task-title">${safe(task.title)}</h3>
      <p class="sw-task-co">${safe(companyLabel(c, partner, task.companySide))}</p>
      <div class="sw-task-meta">
        ${avatarStack(run, task.assigneeIds)}
        ${task.deadline ? `<span class="sw-task-due${overdue ? ' is-late' : ''}">${safe(fmtDay(task.deadline))}</span>` : ''}
      </div>
      ${prog ? `<div class="sw-task-check" aria-label="${prog.done}/${prog.total}"><span class="sw-task-bar"><span style="width:${prog.pct}%"></span></span><span>${prog.done}/${prog.total}</span></div>` : ''}
      <div class="sw-task-foot">
        ${(task.attachmentRefs || []).length ? `<span class="sw-task-chip" title="${safe(t('sw_board_attachments'))}">${(task.attachmentRefs || []).length} ${safe(t('sw_board_attachments'))}</span>` : ''}
        ${(task.comments || []).length ? `<span class="sw-task-chip" title="${safe(t('sw_board_comments'))}">${(task.comments || []).length} ${safe(t('sw_board_comments'))}</span>` : ''}
        ${task.approvalRequired ? `<span class="sw-task-chip is-approval">${safe(t('sw_board_approval'))}</span>` : ''}
      </div>
      ${wait && approver ? `<p class="sw-task-await">${safe(t('sw_board_awaiting', { name: approver.name }))}</p>` : ''}
    </article>`;
  }

  function kanbanHtml(c, partnerId, partner) {
    const run = TB.partnerRunFor(c, partnerId);
    const day = todayIso();
    const tasks = filteredTasks(c, partnerId);
    const g = guided();
    return `<div class="sw-kanban${g ? ' is-guided' : ' is-compact'}">
      ${TB.BOARD_STATUSES.map(status => {
        const col = tasks.filter(task => task.status === status);
        return `<section class="sw-kanban-col" data-status="${status}"
          ondragover="boardDragOver(event)" ondrop="boardDrop(event,'${status}')">
          <header class="sw-kanban-col-head">
            <h3>${safe(t('sw_board_status_' + status))} <span class="sw-kanban-count">${col.length}</span></h3>
            <button type="button" class="btn small outline" onclick="openBoardCreate('${status}')">+</button>
          </header>
          <div class="sw-kanban-cards">${col.map(task => cardHtml(c, partner, run, task, day)).join('') || `<p class="sw-kanban-empty">${safe(t('sw_board_col_empty'))}</p>`}</div>
        </section>`;
      }).join('')}
    </div>`;
  }

  function listHtml(c, partnerId, partner) {
    const run = TB.partnerRunFor(c, partnerId);
    const day = todayIso();
    const tasks = filteredTasks(c, partnerId).slice().sort((a, b) => String(a.deadline || '9999').localeCompare(String(b.deadline || '9999')));
    return `<div class="sw-board-list-wrap card">
      <table class="sw-board-table">
        <thead><tr>
          <th>${safe(t('sw_board_col_task'))}</th>
          <th>${safe(t('sw_board_col_assignee'))}</th>
          <th>${safe(t('sw_board_col_company'))}</th>
          <th>${safe(t('sw_board_col_priority'))}</th>
          <th>${safe(t('sw_board_col_deadline'))}</th>
          <th>${safe(t('sw_board_col_status'))}</th>
        </tr></thead>
        <tbody>${tasks.map(task => {
          const people = task.assigneeIds.map(id => memberById(run, id)).filter(Boolean).map(m => m.name).join(', ') || t('sw_board_unassigned');
          return `<tr class="${isOverdue(task, day) ? 'is-overdue' : ''}" onclick="openBoardTask('${task.id}')">
            <td><strong>${safe(task.title)}</strong><span class="muted"> · ${safe(t('sw_board_cat_' + task.category))}</span></td>
            <td>${safe(people)}</td>
            <td>${safe(companyLabel(c, partner, task.companySide))}</td>
            <td><span class="sw-task-prio is-${task.priority}">${safe(t('sw_board_prio_' + task.priority))}</span></td>
            <td>${task.deadline ? safe(fmtDay(task.deadline)) : '—'}</td>
            <td>${safe(t('sw_board_status_' + task.status))}</td>
          </tr>`;
        }).join('') || `<tr><td colspan="6" class="muted">${safe(t('sw_board_empty'))}</td></tr>`}</tbody>
      </table>
    </div>`;
  }

  function monthGrid(year, month) {
    const first = new Date(year, month, 1);
    const startPad = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startPad; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push(iso);
    }
    while (cells.length % 7) cells.push(null);
    return cells;
  }

  function holidayKind(e) {
    return e && (e.kind === 'holiday' || e.kind === 'religious' || e.kind === 'leave');
  }

  function allHolidayEvents() {
    const data = window.TBCalendarData;
    return ((data && data.EVENTS) || []).filter(holidayKind);
  }

  function holidaysOverlappingMonth(year, month) {
    const ym = `${year}-${String(month + 1).padStart(2, '0')}`;
    return allHolidayEvents().filter(e => e.start.slice(0, 7) <= ym && e.end.slice(0, 7) >= ym);
  }

  function holidaysOnIso(iso, events) {
    return (events || []).filter(e => e.start <= iso && e.end >= iso);
  }

  function calFocus() {
    const day = todayIso();
    if (calCursor) return { y: calCursor.y, m: calCursor.m, day };
    const d = new Date(day + 'T00:00:00');
    return { y: d.getFullYear(), m: d.getMonth(), day };
  }

  function holidayCellClass(dayHolidays) {
    if (!dayHolidays.length) return '';
    const official = dayHolidays.filter(e => e.kind === 'holiday' || e.kind === 'leave');
    const countries = [...new Set((official.length ? official : dayHolidays).map(e => e.country))];
    const bits = [' has-holiday'];
    if (!official.length) bits.push(' has-religious-only');
    else if (countries.includes('DE') && countries.includes('ID')) bits.push(' has-holiday-both');
    else if (countries.includes('DE')) bits.push(' has-holiday-DE');
    else if (countries.includes('ID')) bits.push(' has-holiday-ID');
    return bits.join('');
  }

  /** Compact in-cell mark: wash from CSS; official days get a short label, long religious spans only a tip. */
  function holidayDayHeadHtml(iso, dayHolidays, opts) {
    const showNum = !opts || opts.showNum !== false;
    if (!dayHolidays.length) {
      return showNum ? `<span class="sw-board-month-num">${Number(iso.slice(8))}</span>` : '';
    }
    const titles = dayHolidays.map(e => t('prun_cal_' + e.id)).join(' · ');
    const official = dayHolidays.filter(e => e.kind === 'holiday' || e.kind === 'leave');
    const labelEvents = official.length
      ? official
      : dayHolidays.filter(e => e.kind === 'religious' && e.start === iso);
    const countries = [...new Set(dayHolidays.map(e => e.country))];
    const primary = labelEvents[0];
    const dots = countries.map(c =>
      `<span class="sw-board-hol-dot is-${c}" title="${safe(t('prun_cal_country_' + c))}">${safe(c)}</span>`
    ).join('');
    const label = primary
      ? `<span class="sw-board-hol-label" title="${safe(titles)}">${safe(t('prun_cal_' + primary.id))}${labelEvents.length > 1 ? ` +${labelEvents.length - 1}` : ''}</span>`
      : '';
    return `<div class="sw-board-hol-head" title="${safe(titles)}">
      ${showNum ? `<span class="sw-board-month-num">${Number(iso.slice(8))}</span>` : ''}
      <span class="sw-board-hol-dots" aria-hidden="true">${dots}</span>
    </div>${label}`;
  }

  function holidayLegendHtml() {
    return `<p class="sw-board-hol-legend" aria-hidden="true">
      <span class="sw-board-hol-legend-item is-DE"><span class="sw-board-hol-dot is-DE">DE</span> ${safe(t('sw_board_cal_legend_de'))}</span>
      <span class="sw-board-hol-legend-item is-ID"><span class="sw-board-hol-dot is-ID">ID</span> ${safe(t('sw_board_cal_legend_id'))}</span>
    </p>`;
  }

  function monthNavHtml(year, month, monthLabel) {
    return `<div class="sw-board-cal-nav">
      <button type="button" class="btn small outline" onclick="setBoardCalMonth(-1)" aria-label="${safe(t('sw_board_cal_prev'))}">‹</button>
      <h3 class="sw-board-cal-month">${safe(monthLabel)}</h3>
      <button type="button" class="btn small outline" onclick="setBoardCalMonth(1)" aria-label="${safe(t('sw_board_cal_next'))}">›</button>
    </div>`;
  }

  function calendarViewHtml(c, partnerId, partner) {
    const actor = TB.actingMember(c, partnerId);
    const day = todayIso();
    const deadlines = TB.boardDeadlines(c, partnerId, actor, day);
    const focus = calFocus();
    const year = focus.y;
    const month = focus.m;
    const loc = state.lang === 'de' ? 'de-DE' : state.lang === 'id' ? 'id-ID' : 'en-GB';
    const monthDate = new Date(year, month, 1);
    const monthLabel = monthDate.toLocaleDateString(loc, { month: 'long', year: 'numeric' });
    const monthHolidays = holidaysOverlappingMonth(year, month);
    const upcomingHolidays = allHolidayEvents()
      .filter(e => e.end >= day)
      .slice(0, 16);

    if (calMode === 'list') {
      return `<div class="sw-board-cal card">
        ${calModeTabs()}
        <ul class="sw-board-cal-list">${deadlines.map(d => {
          const task = TB.findBoardTask(c, partnerId, d.id);
          return `<li class="${d.overdue ? 'is-overdue' : ''}">
            <button type="button" class="sw-board-cal-item" onclick="openBoardTask('${d.id}')">
              <span class="sw-board-cal-date">${safe(fmtDay(d.deadline))}</span>
              <strong>${safe(d.title)}</strong>
              <span class="muted">${safe(t('sw_board_status_' + d.status))} · ${safe(companyLabel(c, partner, task ? task.companySide : 'us'))}</span>
            </button>
          </li>`;
        }).join('') || `<li class="muted">${safe(t('sw_board_cal_empty'))}</li>`}</ul>
        ${holidayStrip(upcomingHolidays)}
      </div>`;
    }

    if (calMode === 'week') {
      const todayDate = new Date(day + 'T00:00:00');
      const onCurrentMonth = !calCursor || (calCursor.y === todayDate.getFullYear() && calCursor.m === todayDate.getMonth());
      const weekAnchor = onCurrentMonth
        ? todayDate
        : new Date(year, month, Math.min(15, new Date(year, month + 1, 0).getDate()));
      const start = new Date(weekAnchor);
      start.setDate(weekAnchor.getDate() - ((weekAnchor.getDay() + 6) % 7));
      const days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      });
      const weekHolidays = allHolidayEvents().filter(e => e.end >= days[0] && e.start <= days[6]);
      return `<div class="sw-board-cal card">
        ${calModeTabs()}
        ${monthNavHtml(year, month, monthLabel)}
        ${holidayLegendHtml()}
        <div class="sw-board-week">${days.map(iso => {
          const items = deadlines.filter(d => d.deadline === iso);
          const dayHolidays = holidaysOnIso(iso, weekHolidays);
          return `<section class="sw-board-week-day${iso === day ? ' is-today' : ''}${holidayCellClass(dayHolidays)}">
            <h3>${safe(fmtDay(iso))}</h3>
            ${holidayDayHeadHtml(iso, dayHolidays, { showNum: false })}
            ${items.map(d => `<button type="button" class="sw-board-cal-chip${d.overdue ? ' is-overdue' : ''}" onclick="openBoardTask('${d.id}')">${safe(d.title)}</button>`).join('') || (dayHolidays.length ? '' : `<p class="muted">—</p>`)}
          </section>`;
        }).join('')}</div>
        ${holidayStrip(weekHolidays.length ? weekHolidays : upcomingHolidays)}
      </div>`;
    }

    const cells = monthGrid(year, month);
    const byDay = {};
    deadlines.forEach(d => {
      if (!byDay[d.deadline]) byDay[d.deadline] = [];
      byDay[d.deadline].push(d);
    });
    return `<div class="sw-board-cal card">
      ${calModeTabs()}
      ${monthNavHtml(year, month, monthLabel)}
      ${holidayLegendHtml()}
      <div class="sw-board-month" role="grid">
        ${['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map(k =>
          `<div class="sw-board-month-head">${safe(t('sw_board_dow_' + k))}</div>`
        ).join('')}
        ${cells.map(iso => {
          if (!iso) return `<div class="sw-board-month-cell is-pad"></div>`;
          const items = byDay[iso] || [];
          const dayHolidays = holidaysOnIso(iso, monthHolidays);
          return `<div class="sw-board-month-cell${iso === day ? ' is-today' : ''}${holidayCellClass(dayHolidays)}">
            ${holidayDayHeadHtml(iso, dayHolidays)}
            ${items.slice(0, 3).map(d =>
              `<button type="button" class="sw-board-cal-chip${d.overdue ? ' is-overdue' : ''}" onclick="openBoardTask('${d.id}')">${safe(d.title)}</button>`
            ).join('')}
            ${items.length > 3 ? `<span class="muted">+${items.length - 3}</span>` : ''}
          </div>`;
        }).join('')}
      </div>
      ${holidayStrip(monthHolidays.length ? monthHolidays : upcomingHolidays)}
      <p class="sw-demo-note">${safe(t('sw_board_cal_tz'))}</p>
    </div>`;
  }

  function calModeTabs() {
    return `<div class="sw-board-views" role="tablist">
      ${['month', 'week', 'list'].map(m =>
        `<button type="button" class="sw-board-view${calMode === m ? ' is-on' : ''}" onclick="setBoardCalMode('${m}')">${safe(t('sw_board_cal_' + m))}</button>`
      ).join('')}
    </div>`;
  }

  function holidayStrip(events) {
    if (!events.length) return '';
    return `<div class="sw-board-holidays">
      <h4>${safe(t('sw_board_holidays'))}</h4>
      <ul>${events.map(e => {
        const range = e.start === e.end ? fmtDay(e.start) : `${fmtDay(e.start)} – ${fmtDay(e.end)}`;
        return `<li><span class="sw-board-hol-dot is-${e.country}">${safe(e.country)}</span> <strong>${safe(t('prun_cal_' + e.id))}</strong> <span class="muted">${safe(range)}</span></li>`;
      }).join('')}</ul>
    </div>`;
  }

  function calendarPanelHtml(c, partnerId, partner) {
    const actor = TB.actingMember(c, partnerId);
    const day = todayIso();
    const deadlines = TB.boardDeadlines(c, partnerId, actor, day).slice(0, 8);
    return `<section class="card sw-board-cal-panel" aria-labelledby="swBoardCalPanelTitle">
      <div class="prun-sec-head">
        <h2 id="swBoardCalPanelTitle">${safe(t('sw_board_cal_deadlines'))}</h2>
        <button type="button" class="btn small outline" onclick="setRunTab('tasks');setBoardView('calendar')">${safe(t('sw_board_view_calendar'))}</button>
      </div>
      <p class="muted">${safe(t(guided() ? 'sw_board_cal_panel_guided' : 'sw_board_cal_panel_lead'))}</p>
      <ul class="sw-board-cal-list">${deadlines.map(d =>
        `<li class="${d.overdue ? 'is-overdue' : ''}">
          <button type="button" class="sw-board-cal-item" onclick="setRunTab('tasks');openBoardTask('${d.id}')">
            <span class="sw-board-cal-date">${safe(fmtDay(d.deadline))}</span>
            <strong>${safe(d.title)}</strong>
            <span class="muted">${safe(t('sw_board_status_' + d.status))}${d.overdue ? ' · ' + safe(t('sw_board_stat_overdue')) : ''}</span>
          </button>
        </li>`
      ).join('') || `<li class="muted">${safe(t('sw_board_cal_empty'))}</li>`}</ul>
    </section>`;
  }

  function detailHtml(c, partnerId, partner) {
    if (!detailTaskId) return '';
    const run = TB.partnerRunFor(c, partnerId);
    const task = TB.findBoardTask(c, partnerId, detailTaskId);
    if (!task) return '';
    const actor = TB.actingMember(c, partnerId);
    const day = todayIso();
    const g = guided();
    const wait = awaitingApproval(task);
    const canApprove = wait && actor && task.approverId === actor.id;
    const prog = checklistProgress(task);
    return `<div class="sw-board-detail-back" onclick="if(event.target===this)closeBoardTask()">
      <aside class="sw-board-detail card" role="dialog" aria-modal="true" aria-labelledby="swBoardDetailTitle" onclick="event.stopPropagation()">
        <div class="sw-board-detail-head">
          <div>
            <p class="sw-kicker">${safe(t('sw_board_cat_' + task.category))}</p>
            <h2 id="swBoardDetailTitle">${safe(task.title)}</h2>
          </div>
          <button type="button" class="btn small outline" onclick="closeBoardTask()">${safe(t('sw_board_close'))}</button>
        </div>
        ${g ? `<p class="sw-board-guide">${safe(t('sw_board_detail_guided'))}</p>` : ''}
        <label class="prun-q-field"><span>${safe(t('sw_board_field_desc'))}</span>
          <textarea class="field" rows="3" maxlength="2000" onchange="updateBoardTaskField('${task.id}','description',this.value)">${safe(task.description)}</textarea></label>
        <div class="sw-board-detail-grid">
          <label><span>${safe(t('sw_board_field_status'))}</span>
            <select class="field" onchange="changeBoardStatus('${task.id}', this.value)">
              ${TB.BOARD_STATUSES.map(s => `<option value="${s}"${task.status === s ? ' selected' : ''}>${safe(t('sw_board_status_' + s))}</option>`).join('')}
            </select></label>
          <label><span>${safe(t('sw_board_field_priority'))}</span>
            <select class="field" onchange="updateBoardTaskField('${task.id}','priority',this.value)">
              ${TB.BOARD_PRIORITIES.map(p => `<option value="${p}"${task.priority === p ? ' selected' : ''}>${safe(t('sw_board_prio_' + p))}</option>`).join('')}
            </select></label>
          <label><span>${safe(t('sw_board_field_deadline'))}</span>
            <input type="date" class="field" value="${safe(task.deadline)}" onchange="updateBoardTaskField('${task.id}','deadline',this.value)"></label>
          <label><span>${safe(t('sw_board_field_visibility'))}</span>
            <select class="field" onchange="updateBoardTaskField('${task.id}','visibility',this.value)">
              <option value="shared"${task.visibility === 'shared' ? ' selected' : ''}>${safe(t('sw_vis_shared'))}</option>
              <option value="private"${task.visibility === 'private' ? ' selected' : ''}>${safe(t('sw_vis_private'))}</option>
            </select></label>
        </div>
        <fieldset class="sw-board-assignees">
          <legend>${safe(t('sw_board_field_assignees'))}</legend>
          ${g ? `<p class="muted">${safe(t('sw_board_assignees_help'))}</p>` : ''}
          <div class="sw-board-check-grid">${run.members.map(m =>
            `<label class="prun-check"><input type="checkbox" ${task.assigneeIds.includes(m.id) ? 'checked' : ''} onchange="toggleBoardAssignee('${task.id}','${m.id}', this.checked)"> ${safe(m.name)} <span class="muted">(${safe(companyLabel(c, partner, m.companySide))})</span></label>`
          ).join('')}</div>
        </fieldset>
        <div class="sw-board-detail-grid">
          <label><span>${safe(t('sw_board_field_company'))}</span>
            <select class="field" onchange="updateBoardTaskField('${task.id}','companySide',this.value)">
              <option value="us"${task.companySide === 'us' ? ' selected' : ''}>${safe(c.companyName || t('mi_your_company'))}</option>
              <option value="partner"${task.companySide === 'partner' ? ' selected' : ''}>${safe(partnerName(partner))}</option>
              <option value="both"${task.companySide === 'both' ? ' selected' : ''}>${safe(t('sw_board_company_both'))}</option>
            </select></label>
          <label class="prun-check sw-board-approve-toggle"><input type="checkbox" ${task.approvalRequired ? 'checked' : ''} onchange="updateBoardTaskField('${task.id}','approvalRequired', this.checked)"> ${safe(t('sw_board_field_approval'))}</label>
          ${task.approvalRequired ? `<label><span>${safe(t('sw_board_field_approver'))}</span>
            <select class="field" onchange="updateBoardTaskField('${task.id}','approverId',this.value)">
              <option value="">${safe(t('sw_board_pick_approver'))}</option>
              ${run.members.filter(m => m.role === 'manager').map(m =>
                `<option value="${safe(m.id)}"${task.approverId === m.id ? ' selected' : ''}>${safe(m.name)}</option>`
              ).join('')}
            </select></label>` : ''}
        </div>
        ${wait ? `<div class="sw-board-await-box">
          <p>${safe(t('sw_board_awaiting', { name: (memberById(run, task.approverId) || {}).name || t('sw_someone') }))}</p>
          ${canApprove ? `<button type="button" class="btn" onclick="approveBoardTaskUi('${task.id}')">${safe(t('sw_board_approve'))}</button>` : `<p class="muted">${safe(t('sw_board_approve_switch'))}</p>`}
        </div>` : ''}
        <section class="sw-board-subtasks">
          <h3>${safe(t('sw_board_subtasks'))}${prog ? ` <span class="muted">${prog.done}/${prog.total}</span>` : ''}</h3>
          ${task.subtasks.length
            ? `<ul>${task.subtasks.map(s =>
              `<li><label class="prun-check"><input type="checkbox" ${s.done ? 'checked' : ''} onchange="toggleBoardSubtaskUi('${task.id}','${s.id}')"> ${safe(s.text)}</label></li>`
            ).join('')}</ul>`
            : `<p class="muted">${safe(t('sw_board_subtasks_empty'))}</p>`}
        </section>
        <section class="sw-board-comments">
          <h3>${safe(t('sw_board_comments'))}</h3>
          <ul>${(task.comments || []).map(cm => {
            const who = memberById(run, cm.memberId);
            return `<li><strong>${safe(who ? who.name : t('sw_someone'))}</strong>
              <span class="muted">${safe(fmtDay(String(cm.at).slice(0, 10)))}</span>
              <p>${safe(cm.text)}</p></li>`;
          }).join('') || `<li class="muted">${safe(t('sw_board_comments_empty'))}</li>`}</ul>
          <label class="prun-q-field"><span>${safe(t('sw_board_add_comment'))}</span>
            <textarea id="boardCommentInput" class="field" rows="2" maxlength="500"></textarea></label>
          <button type="button" class="btn small" onclick="addBoardCommentUi('${task.id}')">${safe(t('sw_board_post_comment'))}</button>
        </section>
        <section class="sw-board-attach">
          <h3>${safe(t('sw_board_attachments'))}</h3>
          <ul>${(task.attachmentRefs || []).map(a =>
            `<li><strong>${safe(a.label)}</strong> <span class="muted">${safe(t('sw_board_att_' + a.status))}</span></li>`
          ).join('') || `<li class="muted">${safe(t('sw_board_attachments_empty'))}</li>`}</ul>
          <p class="sw-demo-note">${safe(t('sw_board_attachments_demo'))}</p>
        </section>
        <section class="sw-board-task-activity">
          <h3>${safe(t('sw_board_task_activity'))}</h3>
          <ul class="sw-activity-list">${TB.activityForMember(run, actor).filter(e =>
            String(e.targetName || '').includes(task.title) || (e.action || '').indexOf('task') === 0
          ).slice(0, 6).map(e => {
            const who = memberById(run, e.memberId);
            return `<li><span class="sw-mono small">${safe(monogram(who ? who.name : '?'))}</span>
              <div><strong>${safe(who ? who.name : t('sw_someone'))}</strong> ${safe(activityLine(e))}
              <span class="muted">${safe(fmtDay(String(e.at).slice(0, 10)))}</span></div></li>`;
          }).join('') || `<li class="muted">${safe(t('sw_activity_empty'))}</li>`}</ul>
        </section>
        ${isOverdue(task, day) ? `<p class="sw-task-await is-late">${safe(t('sw_board_overdue_note'))}</p>` : ''}
      </aside>
    </div>`;
  }

  function activityLine(entry) {
    const name = entry.targetName || '';
    if (entry.action === 'task_created') return t('sw_act_task_created', { name });
    if (entry.action === 'task_assigned') return t('sw_act_task_assigned', { name });
    if (entry.action === 'task_moved') return t('sw_act_task_moved', { name });
    if (entry.action === 'task_approved') return t('sw_act_task_approved', { name });
    if (entry.action === 'subtask_done') return t('sw_act_subtask_done', { name });
    return entry.action;
  }

  function createModalHtml(c, partnerId, partner) {
    if (!createOpen) return '';
    const run = TB.partnerRunFor(c, partnerId);
    const status = (createDefaults && createDefaults.status) || 'todo';
    return `<div class="sw-board-detail-back" onclick="if(event.target===this)closeBoardCreate()">
      <form class="sw-board-create card" role="dialog" aria-modal="true" aria-labelledby="swBoardCreateTitle" onsubmit="submitBoardCreate(event);return false;" onclick="event.stopPropagation()">
        <div class="sw-board-detail-head">
          <h2 id="swBoardCreateTitle">${safe(t('sw_board_create_title'))}</h2>
          <button type="button" class="btn small outline" onclick="closeBoardCreate()">${safe(t('sw_board_close'))}</button>
        </div>
        ${guided() ? `<p class="sw-board-guide">${safe(t('sw_board_create_guided'))}</p>` : ''}
        <label class="prun-q-field"><span>${safe(t('sw_board_field_title'))}</span>
          <input id="boardCreateTitle" class="field" required maxlength="160" placeholder="${safe(t('sw_board_title_ph'))}"></label>
        <label class="prun-q-field"><span>${safe(t('sw_board_field_desc'))}</span>
          <textarea id="boardCreateDesc" class="field" rows="3" maxlength="2000"></textarea></label>
        <div class="sw-board-detail-grid">
          <label><span>${safe(t('sw_board_field_category'))}</span>
            <select id="boardCreateCat" class="field">${TB.BOARD_CATEGORIES.map(cat =>
              `<option value="${cat}">${safe(t('sw_board_cat_' + cat))}</option>`
            ).join('')}</select></label>
          <label><span>${safe(t('sw_board_field_status'))}</span>
            <select id="boardCreateStatus" class="field">${TB.BOARD_STATUSES.map(s =>
              `<option value="${s}"${s === status ? ' selected' : ''}>${safe(t('sw_board_status_' + s))}</option>`
            ).join('')}</select></label>
          <label><span>${safe(t('sw_board_field_priority'))}</span>
            <select id="boardCreatePrio" class="field">${TB.BOARD_PRIORITIES.map(p =>
              `<option value="${p}"${p === 'medium' ? ' selected' : ''}>${safe(t('sw_board_prio_' + p))}</option>`
            ).join('')}</select></label>
          <label><span>${safe(t('sw_board_field_deadline'))}</span>
            <input id="boardCreateDeadline" type="date" class="field"></label>
          <label><span>${safe(t('sw_board_field_visibility'))}</span>
            <select id="boardCreateVis" class="field">
              <option value="shared">${safe(t('sw_vis_shared'))}</option>
              <option value="private">${safe(t('sw_vis_private'))}</option>
            </select></label>
          <label><span>${safe(t('sw_board_field_company'))}</span>
            <select id="boardCreateSide" class="field">
              <option value="us">${safe(c.companyName || t('mi_your_company'))}</option>
              <option value="partner">${safe(partnerName(partner))}</option>
              <option value="both">${safe(t('sw_board_company_both'))}</option>
            </select></label>
        </div>
        <fieldset class="sw-board-assignees">
          <legend>${safe(t('sw_board_field_assignees'))}</legend>
          <div class="sw-board-check-grid">${run.members.map(m =>
            `<label class="prun-check"><input type="checkbox" name="boardAssignee" value="${safe(m.id)}"> ${safe(m.name)}</label>`
          ).join('')}</div>
        </fieldset>
        <label class="prun-check"><input id="boardCreateApproval" type="checkbox" onchange="document.getElementById('boardCreateApproverWrap').hidden=!this.checked"> ${safe(t('sw_board_field_approval'))}</label>
        <div id="boardCreateApproverWrap" hidden>
          <label><span>${safe(t('sw_board_field_approver'))}</span>
            <select id="boardCreateApprover" class="field">
              <option value="">${safe(t('sw_board_pick_approver'))}</option>
              ${run.members.filter(m => m.role === 'manager').map(m =>
                `<option value="${safe(m.id)}">${safe(m.name)}</option>`
              ).join('')}
            </select></label>
        </div>
        <div class="sw-invite-actions">
          <button type="button" class="btn outline" onclick="closeBoardCreate()">${safe(t('sw_board_cancel'))}</button>
          <button type="submit" class="btn">${safe(t('sw_board_create_submit'))}</button>
        </div>
      </form>
    </div>`;
  }

  function render(c, partnerId, partner) {
    const stats = TB.boardTaskStats(c, partnerId, todayIso());
    let body = '';
    if (boardView === 'list') body = listHtml(c, partnerId, partner);
    else if (boardView === 'calendar') body = calendarViewHtml(c, partnerId, partner);
    else body = kanbanHtml(c, partnerId, partner);
    // Tip stays with the controls, compact, so the board itself comes next.
    const cultureTip = window.TBCultureTips && window.TBCultureTips.tipHtml
      ? window.TBCultureTips.tipHtml(c, partnerId, { limit: 1, titleKey: 'ci_tip_board', compact: true })
      : '';
    return `<div class="sw-board">
      ${headerHtml(c, partnerId, partner, stats, cultureTip)}
      ${body}
      ${detailHtml(c, partnerId, partner)}
      ${createModalHtml(c, partnerId, partner)}
    </div>`;
  }

  function withBoard(fn) {
    const c = ac();
    if (!c) return;
    const ids = TB.runPartnerIds(c);
    if (!ids.length) return;
    const partnerId = ids.includes(Number(window.__boardPartnerId)) ? Number(window.__boardPartnerId) : ids[0];
    /* partnership.js keeps runPartnerId private; re-read from strip or active case */
    const active = typeof window.getRunPartnerId === 'function' ? window.getRunPartnerId() : null;
    const pid = active != null ? active : partnerId;
    if (fn(c, pid) === false) return;
    save(c);
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  }

  /* Expose partner id helper used by board actions — partnership sets it on render path via getter */
  window.getRunPartnerId = window.getRunPartnerId || null;

  window.setBoardView = function (view) {
    if (!['board', 'list', 'calendar'].includes(view)) return;
    boardView = view;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };

  window.setBoardCalMode = function (mode) {
    if (!['month', 'week', 'list'].includes(mode)) return;
    calMode = mode;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };

  window.setBoardCalMonth = function (delta) {
    const n = Number(delta);
    if (!Number.isFinite(n) || !n) return;
    const focus = calFocus();
    const d = new Date(focus.y, focus.m + n, 1);
    calCursor = { y: d.getFullYear(), m: d.getMonth() };
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };

  window.setBoardFilter = function (key, value) {
    if (!(key in filters)) return;
    filters[key] = value;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };

  window.openBoardTask = function (id) {
    detailTaskId = id;
    createOpen = false;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };

  window.closeBoardTask = function () {
    detailTaskId = null;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };

  window.openBoardCreate = function (status) {
    createOpen = true;
    createDefaults = status ? { status } : null;
    detailTaskId = null;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };

  window.closeBoardCreate = function () {
    createOpen = false;
    createDefaults = null;
    if (typeof window.renderPartnership === 'function') window.renderPartnership();
  };

  window.boardDragStart = function (ev, id) {
    dragTaskId = id;
    if (ev.dataTransfer) {
      ev.dataTransfer.setData('text/plain', id);
      ev.dataTransfer.effectAllowed = 'move';
    }
    if (ev.currentTarget) ev.currentTarget.classList.add('is-dragging');
  };

  window.boardDragEnd = function (ev) {
    dragTaskId = null;
    if (ev.currentTarget) ev.currentTarget.classList.remove('is-dragging');
  };

  window.boardDragOver = function (ev) {
    ev.preventDefault();
    if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';
  };

  window.boardDrop = function (ev, status) {
    ev.preventDefault();
    const id = (ev.dataTransfer && ev.dataTransfer.getData('text/plain')) || dragTaskId;
    if (!id) return;
    window.changeBoardStatus(id, status);
  };

  window.changeBoardStatus = function (taskId, status) {
    withBoard((c, partnerId) => {
      const task = TB.findBoardTask(c, partnerId, taskId);
      if (!task || task.status === status) return false;
      const actor = TB.actingMember(c, partnerId);
      if (status === 'done' && task.approvalRequired && !task.approved) {
        if (!(actor && task.approverId === actor.id)) {
          status = 'review';
        }
      }
      TB.setBoardTaskStatus(c, partnerId, taskId, status);
      TB.appendRunActivity(c, partnerId, {
        memberId: actor ? actor.id : '',
        action: 'task_moved',
        targetName: task.title + ' → ' + status,
        visibility: 'shared'
      });
      if (typeof toast === 'function') toast(t('sw_board_toast_moved', { status: t('sw_board_status_' + status) }));
    });
  };

  window.updateBoardTaskField = function (taskId, field, value) {
    withBoard((c, partnerId) => {
      const patch = {};
      if (field === 'approvalRequired') patch.approvalRequired = !!value;
      else patch[field] = value;
      const task = TB.updateBoardTask(c, partnerId, taskId, patch);
      if (!task) return false;
    });
  };

  window.toggleBoardAssignee = function (taskId, memberId, on) {
    withBoard((c, partnerId) => {
      const task = TB.findBoardTask(c, partnerId, taskId);
      if (!task) return false;
      const set = new Set(task.assigneeIds);
      if (on) set.add(memberId); else set.delete(memberId);
      TB.updateBoardTask(c, partnerId, taskId, { assigneeIds: Array.from(set) });
      if (on) {
        const actor = TB.actingMember(c, partnerId);
        const who = TB.partnerRunFor(c, partnerId).members.find(m => m.id === memberId);
        TB.appendRunActivity(c, partnerId, {
          memberId: actor ? actor.id : '',
          action: 'task_assigned',
          targetName: who ? who.name : memberId,
          visibility: 'shared'
        });
      }
    });
  };

  window.toggleBoardSubtaskUi = function (taskId, subtaskId) {
    withBoard((c, partnerId) => {
      const task = TB.toggleBoardSubtask(c, partnerId, taskId, subtaskId);
      if (!task) return false;
      const actor = TB.actingMember(c, partnerId);
      const sub = task.subtasks.find(s => s.id === subtaskId);
      if (sub && sub.done) {
        TB.appendRunActivity(c, partnerId, {
          memberId: actor ? actor.id : '',
          action: 'subtask_done',
          targetName: sub.text,
          visibility: 'shared'
        });
      }
    });
  };

  window.approveBoardTaskUi = function (taskId) {
    withBoard((c, partnerId) => {
      const actor = TB.actingMember(c, partnerId);
      const task = TB.approveBoardTask(c, partnerId, taskId, actor ? actor.id : '');
      if (!task) return false;
      TB.appendRunActivity(c, partnerId, {
        memberId: actor ? actor.id : '',
        action: 'task_approved',
        targetName: task.title,
        visibility: 'shared'
      });
      if (typeof toast === 'function') toast(t('sw_board_toast_approved'));
    });
  };

  window.addBoardCommentUi = function (taskId) {
    const input = document.getElementById('boardCommentInput');
    const text = input ? input.value : '';
    withBoard((c, partnerId) => {
      const actor = TB.actingMember(c, partnerId);
      const comment = TB.addBoardComment(c, partnerId, taskId, actor ? actor.id : '', text);
      if (!comment) return false;
    });
  };

  window.submitBoardCreate = function (ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    const titleEl = document.getElementById('boardCreateTitle');
    const title = titleEl ? titleEl.value.trim() : '';
    if (!title) return;
    const assigneeNodes = document.querySelectorAll('input[name="boardAssignee"]:checked');
    const assigneeIds = Array.from(assigneeNodes).map(n => n.value);
    const approval = !!(document.getElementById('boardCreateApproval') || {}).checked;
    withBoard((c, partnerId) => {
      const actor = TB.actingMember(c, partnerId);
      const task = TB.addBoardTask(c, partnerId, {
        title,
        description: (document.getElementById('boardCreateDesc') || {}).value || '',
        category: (document.getElementById('boardCreateCat') || {}).value || 'general',
        status: (document.getElementById('boardCreateStatus') || {}).value || 'todo',
        priority: (document.getElementById('boardCreatePrio') || {}).value || 'medium',
        deadline: (document.getElementById('boardCreateDeadline') || {}).value || '',
        visibility: (document.getElementById('boardCreateVis') || {}).value || 'shared',
        companySide: (document.getElementById('boardCreateSide') || {}).value || 'us',
        assigneeIds,
        approvalRequired: approval,
        approverId: approval ? ((document.getElementById('boardCreateApprover') || {}).value || '') : '',
        createdBy: actor ? actor.id : ''
      });
      if (!task) return false;
      TB.appendRunActivity(c, partnerId, {
        memberId: actor ? actor.id : '',
        action: 'task_created',
        targetName: task.title,
        visibility: 'shared'
      });
      if (assigneeIds.length) {
        const run = TB.partnerRunFor(c, partnerId);
        assigneeIds.forEach(id => {
          const who = run.members.find(m => m.id === id);
          TB.appendRunActivity(c, partnerId, {
            memberId: actor ? actor.id : '',
            action: 'task_assigned',
            targetName: who ? who.name : id,
            visibility: 'shared'
          });
        });
      }
      createOpen = false;
      createDefaults = null;
      detailTaskId = task.id;
      if (typeof toast === 'function') toast(t('sw_board_toast_created'));
    });
  };

  window.TBBoard = {
    render,
    statsCardHtml,
    calendarPanelHtml,
    setPartnerId(id) { window.__boardPartnerId = id; }
  };
})();
