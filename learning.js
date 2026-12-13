/* PartPakt — Learn: short "slide videos" (chapters with auto-advance, subtitles in EN/DE/ID, transcript, sources).
 * Library with photo thumbnails, a watch page (#learn/<id>) with Up next and a description box,
 * chapter-1 previews with a plan card for locked videos, and video cards in each journey step.
 * Content, photos and the plan rule live in learning-data.js. Watching a video never changes readiness.
 * state.learned = { courseId: 'YYYY-MM-DD' }, state.watchProgress = { courseId: chapterIndex } (no personal data).
 */
(function () {
  if (!window.TBLearnData) return;
  const LD = window.TBLearnData;
  const TB = window.TBCase || null;
  const LANGS = ['en', 'de', 'id'];
  const SPEEDS = [1, 1.25, 1.5];
  const SERIES_KEYS = { free: 'learn_series_free', de_id: 'learn_series_de_id', id_de: 'learn_series_id_de', after: 'learn_series_after', both: 'learn_series_both' };
  const CTX_RE = /^[A-Za-z0-9_-]{1,40}$/;
  const STEP2_KINDS = ['doc', 'risk', 'case', 'briefing'];
  const HELP_PAGES = ['meetings', 'followup', 'itinerary', 'trade', 'readiness'];
  const ID_RE = /^[a-z][0-9]$/;

  const player = { courseId: null, idx: 0, playing: false, elapsed: 0, speed: 1, sub: 'en', subChosen: false, timer: null, last: 0, gate: false, returnPage: null, more: false, toLibrary: false, ctx: null, ctxAdded: false };

  /* ——— Helpers ——— */

  /** Read-only: Learn never creates a case. */
  function ac() {
    return typeof window.activeCase === 'function' ? window.activeCase() : null;
  }

  function guided() {
    return !!(window.TBPresentation && window.TBPresentation.isGuided && window.TBPresentation.isGuided());
  }

  function uiLang() {
    return LANGS.includes(state.lang) ? state.lang : 'en';
  }

  function txt(obj, lang) {
    return (obj && (obj[lang] || obj.en)) || '';
  }

  function currentPlan() {
    return TB && TB.normalizeDemoPlan ? TB.normalizeDemoPlan(state.demoPlan) : 'free';
  }

  function objMap(key) {
    if (!state[key] || typeof state[key] !== 'object' || Array.isArray(state[key])) state[key] = {};
    return state[key];
  }

  const learnedMap = () => objMap('learned');
  const progressMap = () => objMap('watchProgress');

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.round(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  /** The plan that includes a course when the current one does not. */
  function planNeeded(courseId) {
    const co = LD.course(courseId);
    if (co && co.kind === 'briefing') return 'intel';
    return co && co.series === 'after' ? 'annual' : 'pass';
  }

  function locked(courseId) {
    return LD.previewOnly(currentPlan(), courseId);
  }

  function caseSeries() {
    return LD.seriesForCase(ac());
  }

  /** Videos for the open readiness items of the case ("Not sure" / "No"). */
  function openReadinessLessons() {
    const c = ac();
    if (!c || !TB || !c.partnerReadiness) return [];
    const dest = TB.importDestinationForCase ? TB.importDestinationForCase(c) : null;
    const out = new Set();
    Object.values(c.partnerReadiness).forEach(pr => (pr && Array.isArray(pr.items) ? pr.items : []).forEach(i => {
      const r = TB.assessmentResponseFromItem(i);
      if (r !== 'missing' && r !== 'needs_verification') return;
      const id = LD.lessonForReadiness(i.id, dest, pr.side);
      if (id) out.add(id);
    }));
    return [...out];
  }

  function sourceHtml(key) {
    const off = window.TBTradeData && window.TBTradeData.OFFICIAL ? window.TBTradeData.OFFICIAL[key] : null;
    const src = off || LD.LOCAL_SOURCES[key];
    if (!src) return '';
    if (src.page) return `<li><button type="button" class="lx-linkbtn" onclick="go('${src.page}')">${safe(src.name)}</button></li>`;
    if (!src.url) return `<li>${safe(src.name)}</li>`;
    return `<li><a href="${safe(src.url)}" target="_blank" rel="noopener noreferrer">${safe(src.name)}</a></li>`;
  }

  function photoCredit(key) {
    const p = LD.PHOTOS[key];
    if (!p) return '';
    const lic = p.licenseUrl ? `<a href="${safe(p.licenseUrl)}" target="_blank" rel="noopener noreferrer">${safe(p.license)}</a>` : safe(p.license);
    const edit = /BY-SA/.test(p.license) ? t('learn_photo_edit_sa', { license: p.license }) : t('learn_photo_edit');
    return `<a href="${safe(p.page)}" target="_blank" rel="noopener noreferrer">${safe(p.title)}</a> — ${safe(p.author)}, ${lic}, ${safe(edit)}`;
  }

  /* ——— Thumbnails and cards ——— */

  /** size 'lg' (library, rows) or 'sm' (compact cards, Up next). */
  function thumbHtml(co, size) {
    const p = LD.PHOTOS[co.thumb];
    const isLocked = locked(co.id);
    const done = !!learnedMap()[co.id];
    const prog = progressMap()[co.id];
    const pct = done ? 100 : Number.isInteger(prog) ? Math.round(((prog + 1) / co.chapters.length) * 100) : 0;
    return `<span class="lx-th lx-th-${size} is-${co.kind}" aria-hidden="true">
      <span class="lx-th-fallback">${tbIcon(co.chapters[0].icon, size === 'lg' ? 32 : 20)}</span>
      ${p ? `<img src="${safe(p.file)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
      <span class="lx-th-shade"></span>
      <span class="lx-th-kind">${safe(t('learn_kind_' + co.kind))}</span>
      ${co.badge || co.eventId ? `<span class="lx-th-badge${co.eventId ? ' is-date' : ''}">${safe(co.badge || LD.eventDate(co.eventId, uiLang(), true))}</span>` : ''}
      ${isLocked ? `<span class="lx-th-lock">${tbIcon('lock', 12)}${size === 'lg' ? ' ' + safe(t('plan_' + planNeeded(co.id))) : ''}</span>` : done ? `<span class="lx-th-lock is-done">${tbIcon('check', 12)}</span>` : ''}
      ${size === 'lg' ? `<span class="lx-th-title">${safe(txt(co.title, uiLang()))}</span>` : ''}
      <span class="lx-th-time">${fmtTime(LD.totalSeconds(co))}</span>
      ${pct ? `<span class="lx-th-bar"><i style="width:${pct}%"></i></span>` : ''}
    </span>`;
  }

  function a11yMeta(co) {
    const bits = [t('learn_kind_' + co.kind), fmtTime(LD.totalSeconds(co))];
    if (learnedMap()[co.id]) bits.push(t('learn_learned'));
    if (locked(co.id)) bits.push(t('learn_needs_plan', { plan: t('plan_' + planNeeded(co.id)) }));
    return bits.join(', ');
  }

  function libraryCard(co) {
    const lang = uiLang();
    return `<li class="lx-card">
      <button type="button" class="lx-card-btn" data-course="${co.id}" onclick="openLesson('${co.id}')" aria-label="${safe(txt(co.title, lang))}. ${safe(a11yMeta(co))}">
        ${thumbHtml(co, 'lg')}
        <span class="lx-card-text">
          <strong>${safe(txt(co.title, lang))}</strong>
          <span class="lx-card-desc">${safe(txt(co.desc, lang))}</span>
          <span class="lx-card-meta">${safe(t(SERIES_KEYS[co.series]))} · ${safe(t('learn_chapters', { n: co.chapters.length }))}${learnedMap()[co.id] ? ` · ${safe(t('learn_learned'))}` : ''}</span>
        </span>
      </button>
    </li>`;
  }

  /** Compact card used in the journey steps. chapter: index the video opens at. */
  function miniCard(courseId, chapter, label, ctx) {
    const co = LD.course(courseId);
    if (!co) return '';
    const ch = Math.max(0, Math.min(co.chapters.length - 1, Number(chapter) || 0));
    const lang = uiLang();
    const withCtx = ctx && CTX_RE.test(String(ctx.partnerId)) && CTX_RE.test(String(ctx.itemId));
    const open = withCtx ? `openLesson('${co.id}',${ch},'${ctx.partnerId}','${ctx.itemId}')` : `openLesson('${co.id}',${ch})`;
    const from = ch > 0 ? `<span class="lx-mini-from">${safe(t('learn_from_chapter', { n: ch + 1 }))}: ${safe(txt({ en: co.chapters[ch].en.t, de: co.chapters[ch].de.t, id: co.chapters[ch].id.t }, lang))}</span>` : '';
    return `<button type="button" class="lx-mini" onclick="${open}" aria-label="${label ? safe(label) + ': ' : ''}${safe(txt(co.title, lang))}. ${safe(a11yMeta(co))}">
      ${thumbHtml(co, 'sm')}
      <span class="lx-mini-text">
        ${label ? `<span class="lx-mini-label">${safe(label)}</span>` : ''}
        <strong>${safe(txt(co.title, lang))}</strong>
        ${from}
      </span>
    </button>`;
  }

  window.tbLessonCard = miniCard;

  /** Kept for partnership.js: a card row for one video. */
  window.tbLessonChip = function (courseId, chapter) {
    return miniCard(courseId, chapter, t('learn_step_video'));
  };

  /** Open readiness item → its risk video; opened from here, the video can add the question to the request. */
  window.tbReadinessLessonChip = function (itemId, partnerId, side) {
    const c = ac();
    const dest = c && TB && TB.importDestinationForCase ? TB.importDestinationForCase(c) : null;
    const id = LD.lessonForReadiness(itemId, dest, typeof side === 'string' ? side : undefined);
    const ctx = partnerId != null && LD.course(id) && LD.course(id).kind === 'risk' ? { partnerId, itemId } : null;
    return id ? `<div class="lx-chip-row">${miniCard(id, 0, t('learn_risk_video'), ctx)}</div>` : '';
  };

  window.tbRequirementLessonCard = function (reqId) {
    const l = LD.requirementLesson(reqId);
    const brief = reqId === 'de_gsp_rex' ? miniCard('b2', 0, t('learn_brief_label')) : '';
    return l ? `<div class="lx-chip-row">${miniCard(l.id, l.chapter, t('learn_doc_video'))}${brief}</div>` : '';
  };

  function hostOf(u) {
    try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
  }

  window.tbResourceLessonLink = function (url) {
    const off = (window.TBTradeData && window.TBTradeData.OFFICIAL) || {};
    const h = hostOf(url);
    const key = Object.keys(LD.RESOURCE_LESSONS).find(k => off[k] && hostOf(off[k].url) === h);
    const l = key ? LD.resourceLesson(key) : null;
    const co = l ? LD.course(l.id) : null;
    if (!co) return '';
    return `<button type="button" class="lx-reslink" onclick="openLesson('${co.id}',${l.chapter})">${tbIcon(locked(co.id) ? 'lock' : 'video', 14)} ${safe(t('learn_chip', { title: txt(co.title, uiLang()) }))}</button>`;
  };

  /* ——— Library ——— */

  function renderLibrary(host) {
    const mine = caseSeries();
    const other = mine === 'de_id' ? 'id_de' : 'de_id';
    const order = ['free', mine, 'after', other];
    const route = co => !STEP2_KINDS.includes(co.kind);
    const docs = LD.COURSES.filter(co => co.kind === 'doc').sort((a, b) => (a.series === mine ? 0 : 1) - (b.series === mine ? 0 : 1));
    const risks = LD.COURSES.filter(co => co.kind === 'risk');
    const cases = LD.COURSES.filter(co => co.kind === 'case');
    const evStart = co => { const ev = LD.calEvent(co.eventId); return ev ? ev.start : ''; };
    const briefings = LD.COURSES.filter(co => co.kind === 'briefing').sort((a, b) => evStart(a).localeCompare(evStart(b)));
    const step2Section = (key, list, lead) => `<section class="lx-series" aria-labelledby="lxSeries_${key}">
          <div class="lx-series-head"><h2 id="lxSeries_${key}">${safe(t('learn_row_' + key))}</h2></div>
          <p class="lx-series-lead">${safe(t(lead))}</p>
          <ul class="lx-grid">${list.map(libraryCard).join('')}</ul>
        </section>`;
    const learned = learnedMap();
    const total = LD.COURSES.length;
    const done = LD.COURSES.filter(co => learned[co.id]).length;
    const used = [...new Set(LD.COURSES.map(co => co.thumb))];
    host.innerHTML = `
      <div class="lx-top">
        <p class="lx-demo" role="note">${tbIcon('shield-check', 15)} ${safe(t('learn_demo_note'))}</p>
        <div class="lx-top-end">
          <span class="lx-progress">${safe(t('learn_progress', { done, total }))}</span>
          <button type="button" class="btn small" onclick="go('trade')">${safe(t('learn_continue_trade'))} →</button>
        </div>
      </div>
      ${guided() ? `<p class="lx-guided-note">${tbIcon('lightbulb', 15)} ${safe(t('learn_kemendag_note'))} <a href="https://www.kemendag.go.id" target="_blank" rel="noopener noreferrer">kemendag.go.id</a></p>` : ''}
      ${order.map(series => `<section class="lx-series" aria-labelledby="lxSeries_${series}">
          <div class="lx-series-head">
            <h2 id="lxSeries_${series}">${safe(t(SERIES_KEYS[series]))}</h2>
            ${series === mine ? `<span class="lx-tag is-in">${safe(t('learn_for_you'))}</span>` : ''}
          </div>
          <ul class="lx-grid">${LD.COURSES.filter(co => co.series === series && route(co)).map(libraryCard).join('')}</ul>
        </section>${series === mine ? step2Section('docs', docs, 'learn_row_docs_lead') + step2Section('risks', risks, 'learn_row_risks_lead') + step2Section('cases', cases, 'learn_row_cases_lead') + step2Section('briefings', briefings, 'learn_row_briefings_lead') : ''}`).join('')}
      <details class="lx-credits">
        <summary>${safe(t('learn_photo_credits'))}</summary>
        <ul>${used.map(k => `<li>${photoCredit(k)}</li>`).join('')}</ul>
      </details>`;
  }

  /* ——— Watch page ——— */

  function chapterMs(co, idx) {
    return (LD.chapterSeconds(co, idx, player.sub) * 1000) / player.speed;
  }

  function stopTimer() {
    if (player.timer) clearInterval(player.timer);
    player.timer = null;
  }

  function startTimer() {
    stopTimer();
    player.last = Date.now();
    player.timer = setInterval(tick, 200);
  }

  function finished(co) {
    return player.idx === co.chapters.length - 1 && player.elapsed >= chapterMs(co, player.idx);
  }

  /** Learned only when the last chapter has played to its end. */
  function markLearned(co) {
    const map = learnedMap();
    if (map[co.id]) return;
    map[co.id] = todayIso();
    if (typeof persist === 'function') persist();
    toast(t('learn_marked'));
  }

  function noteProgress(co) {
    const p = progressMap();
    if (!Number.isInteger(p[co.id]) || p[co.id] < player.idx) {
      p[co.id] = player.idx;
      if (typeof persist === 'function') persist();
    }
  }

  function tick() {
    const co = LD.course(player.courseId);
    if (!co || !player.playing) return;
    const now = Date.now();
    player.elapsed += now - player.last;
    player.last = now;
    const dur = chapterMs(co, player.idx);
    if (player.elapsed < dur) { paintProgress(); return; }
    if (locked(co.id) && player.idx === 0) {
      player.elapsed = dur;
      player.playing = false;
      player.gate = true;
      stopTimer();
      updateChapter(true);
      return;
    }
    if (player.idx < co.chapters.length - 1) {
      player.idx += 1;
      player.elapsed = 0;
      updateChapter(true);
      return;
    }
    player.elapsed = dur;
    player.playing = false;
    stopTimer();
    markLearned(co);
    updateChapter(false);
  }

  function paintProgress() {
    const co = LD.course(player.courseId);
    if (!co) return;
    const dur = chapterMs(co, player.idx);
    co.chapters.forEach((_, i) => {
      const fill = byId('lxSegFill' + i);
      if (!fill) return;
      const pct = i < player.idx ? 100 : i > player.idx ? 0 : Math.min(100, (player.elapsed / dur) * 100);
      fill.style.width = pct + '%';
    });
  }

  function priceLines(plan) {
    const eur = t(`learn_price_${plan}_eur`);
    const idr = t(`learn_price_${plan}_idr`);
    return guided() ? [idr, eur] : [eur, idr];
  }

  function paywallHtml(co) {
    const plan = planNeeded(co.id);
    const [main, second] = priceLines(plan);
    return `<div class="lx-pw" role="group" aria-labelledby="lxPwTitle">
      <span class="lx-pw-ic" aria-hidden="true">${tbIcon('lock', 28)}</span>
      <h3 id="lxPwTitle">${safe(t('learn_pw_title', { plan: t('plan_' + plan) }))}</h3>
      <p class="lx-pw-price"><strong>${safe(main)}</strong> <span>${safe(second)}</span></p>
      <p class="lx-pw-extra">${safe(t('learn_pw_extra_' + plan))}</p>
      <div class="lx-pw-actions">
        <button type="button" class="btn small" onclick="${typeof window.openPlans === 'function' ? `openPlans('${plan}')` : 'openPlanSwitcher()'}">${safe(t('learn_pw_see_plans'))}</button>
        <button type="button" class="btn small outline lx-pw-again" onclick="lessonAgain()">${safe(t('learn_pw_again'))}</button>
      </div>
      <p class="lx-pw-demo">${safe(t('learn_pw_demo'))}</p>
    </div>`;
  }

  /** Chapter change: only the stage, segments and buttons change; focus and the description box stay. */
  function updateChapter(announce) {
    const co = LD.course(player.courseId);
    const stage = byId('lxStage');
    if (!co || !stage) return;
    const sub = player.sub;
    const isLocked = locked(co.id);
    if (!isLocked) player.gate = false;
    else if (player.idx > 0) {
      // Plan was downgraded while watching: back to the preview end and the plan card.
      player.gate = true;
      player.idx = 0;
      player.elapsed = chapterMs(co, 0);
      player.playing = false;
      stopTimer();
    }
    const focusInStage = stage.contains(document.activeElement);
    const ch = co.chapters[player.idx];
    const cur = ch[sub] || ch.en;
    const last = player.idx === co.chapters.length - 1;
    stage.className = 'lx-stage' + (reducedMotion() ? '' : ' is-anim') + (player.gate ? ' is-gate' : '');
    void stage.offsetWidth;
    stage.innerHTML = player.gate ? paywallHtml(co) : `
      <span class="lx-stage-ic" aria-hidden="true">${tbIcon(ch.icon, 44)}</span>
      <span class="lx-stage-num">${safe(t('learn_chapter_of', { n: player.idx + 1, total: co.chapters.length }))}${isLocked ? ` · ${safe(t('learn_preview'))}` : ''}</span>
      <h3 class="lx-stage-title" lang="${sub}">${safe(cur.t)}</h3>
      <p class="lx-sub" lang="${sub}">${safe(cur.b)}</p>`;
    if (!player.gate) noteProgress(co);
    co.chapters.forEach((_, i) => {
      const seg = byId('lxSeg' + i);
      if (!seg) return;
      seg.classList.toggle('is-on', i === player.idx && !player.gate);
      if (i === player.idx && !player.gate) seg.setAttribute('aria-current', 'step');
      else seg.removeAttribute('aria-current');
    });
    const prev = byId('lxPrev');
    const next = byId('lxNext');
    const play = byId('lxPlayBtn');
    const lost = document.activeElement;
    if (prev) prev.disabled = player.idx === 0 && !player.gate;
    if (next) next.disabled = last || player.gate;
    if (play) {
      play.disabled = player.gate;
      play.textContent = t(player.playing ? 'learn_pause' : finished(co) ? 'learn_replay' : 'learn_play');
      play.setAttribute('aria-pressed', String(player.playing));
    }
    paintCtx();
    if (focusInStage || (lost && (lost.disabled || !document.body.contains(lost)))) {
      const target = player.gate ? stage.querySelector('.lx-pw .btn') : play;
      if (target) target.focus();
    }
    const live = byId('lxLive');
    if (live && announce) {
      live.textContent = player.gate
        ? t('learn_pw_title', { plan: t('plan_' + planNeeded(co.id)) })
        : `${t('learn_chapter_of', { n: player.idx + 1, total: co.chapters.length })}. ${cur.t}. ${cur.b}`;
    }
    paintProgress();
  }

  function descriptionHtml(co) {
    const sub = player.sub;
    const ui = uiLang();
    const isLocked = locked(co.id);
    const starts = LD.chapterStarts(co);
    const reqs = LD.requirementsForCourse(co.id);
    const REQ = (window.TBTradeData && window.TBTradeData.REQUIREMENTS) || [];
    const reqName = id => {
      const r = REQ.find(x => x.id === id);
      return r ? (r.abbreviation || r.shortLabel || r.name || id) : id;
    };
    const visible = isLocked ? co.chapters.slice(0, 1) : co.chapters;
    return `<div class="lx-desc">
      <p class="lx-desc-meta">${safe(t(SERIES_KEYS[co.series]))} · ${fmtTime(LD.totalSeconds(co))} · ${safe(t('learn_chapters', { n: co.chapters.length }))}</p>
      <p class="lx-desc-sum">${safe(txt(co.desc, ui))}</p>
      <button type="button" class="lx-linkbtn lx-desc-toggle" id="lxMore" aria-expanded="${player.more}" aria-controls="lxDescMore" onclick="lessonMore()">${safe(t(player.more ? 'learn_show_less' : 'learn_show_more'))}</button>
      <div id="lxDescMore"${player.more ? '' : ' hidden'}>
        ${reqs.length ? `<h3>${safe(t('learn_docs_covered'))}</h3>
          <div class="lx-doc-chips">${reqs.map(id => {
            const ex = LD.requirementLesson(id);
            if (ex && ex.id !== co.id && LD.course(ex.id) && LD.course(ex.id).kind === 'doc') {
              return `<button type="button" class="lx-doc-chip" onclick="openLesson('${ex.id}')">${tbIcon(locked(ex.id) ? 'lock' : 'video', 12)} ${safe(reqName(id))}<span class="sr-only"> — ${safe(t('learn_doc_explainer'))}</span></button>`;
            }
            return `<button type="button" class="lx-doc-chip" onclick="openTradeRequirement('${id}')">${tbIcon('trade', 12)} ${safe(co.kind === 'doc' ? t('learn_doc_open') : reqName(id))}</button>`;
          }).join('')}</div>` : ''}
        <h3>${safe(t('learn_chapters_title'))}</h3>
        <ol class="lx-chapters">${co.chapters.map((c2, i) => {
          const lk = isLocked && i > 0;
          return `<li><button type="button" class="lx-chap${lk ? ' is-locked' : ''}" onclick="lessonGoTo(${i})"><span class="lx-chap-time">${fmtTime(starts[i])}</span> <span lang="${sub}">${safe((c2[sub] || c2.en).t)}</span>${lk ? ` ${tbIcon('lock', 12)}<span class="sr-only"> ${safe(t('learn_locked'))}</span>` : ''}</button></li>`;
        }).join('')}</ol>
        <h3>${safe(t('learn_transcript'))}</h3>
        <ol class="lx-transcript" lang="${sub}">${visible.map(c2 => `<li><strong>${safe((c2[sub] || c2.en).t)}</strong> ${safe((c2[sub] || c2.en).b)}</li>`).join('')}</ol>
        ${isLocked ? `<p class="lx-muted">${tbIcon('lock', 12)} ${safe(t('learn_transcript_locked', { plan: t('plan_' + planNeeded(co.id)) }))}</p>` : ''}
        <h3>${safe(t('learn_sources'))}</h3>
        <ul class="lx-sources">${co.sources.map(sourceHtml).join('')}</ul>
        <p class="lx-photo">${safe(t('learn_photo'))}: ${photoCredit(co.thumb)}</p>
      </div>
    </div>`;
  }

  function upNextHtml(co) {
    const ids = LD.recommend({
      series: caseSeries(),
      openLessons: openReadinessLessons(),
      step: player.returnPage || 'dashboard',
      learned: learnedMap(),
      exclude: [co.id],
      limit: 4
    });
    return `<aside class="lx-next" aria-labelledby="lxNextTitle">
      <h2 id="lxNextTitle">${safe(t('learn_up_next'))}</h2>
      <div class="lx-next-list">${ids.map(id => miniCard(id, 0)).join('')}</div>
    </aside>`;
  }

  function ctxPartner() {
    const ctx = player.ctx;
    if (!ctx || typeof companies === 'undefined' || !Array.isArray(companies)) return null;
    return companies.find(x => String(x.id) === String(ctx.partnerId)) || null;
  }

  /** Opened from a partner's open readiness item: after the last chapter, add the question to the request. */
  function ctxHtml(co) {
    const partner = ctxPartner();
    if (co.kind !== 'risk' || !partner || typeof window.tbReadyRequestAdd !== 'function') return '';
    const added = typeof window.tbReadyRequestHas === 'function' && window.tbReadyRequestHas(player.ctx.partnerId, player.ctx.itemId);
    const name = partner.name || '';
    return `<div class="lx-ctx" id="lxCtx" hidden>
      <p>${tbIcon('readiness', 15)} ${safe(t('learn_ctx_from', { partner: name }))}</p>
      ${added
        ? `<p class="lx-ctx-done" role="status">${tbIcon('check', 14)} ${safe(t(player.ctxAdded ? 'learn_ctx_added' : 'learn_ctx_already', { partner: name }))}</p>
           <button type="button" class="btn small outline" onclick="lessonCtxOpen()">${safe(t('learn_ctx_open'))}</button>`
        : `<button type="button" class="btn small" id="lxCtxAdd" onclick="lessonCtxAdd()">${safe(t('learn_ctx_add', { partner: name }))}</button>`}
    </div>`;
  }

  /** Rule briefing: date and status read from calendar-data.js, plus the date the data was last checked. */
  function briefHtml(co) {
    const ev = co.kind === 'briefing' ? LD.calEvent(co.eventId) : null;
    if (!ev) return '';
    const checked = window.TBCalendarData && window.TBCalendarData.lastChecked;
    return `<p class="lx-brief">${tbIcon('calendar', 14)} <strong>${safe(LD.eventDate(co.eventId, uiLang()))}</strong>
      <span class="lx-brief-status is-${safe(ev.status)}">${safe(t('prun_cal_status_' + ev.status))}</span>
      ${checked ? `<span class="lx-muted">${safe(t('learn_brief_checked', { date: checked }))}</span>` : ''}</p>`;
  }

  /** Case story: after the last chapter, the part of PartPakt that helped. */
  function helpHtml(co) {
    const h = co.kind === 'case' ? co.help : null;
    if (!h) return '';
    let btn = '';
    if (h.lesson && LD.course(h.lesson)) btn = `<button type="button" class="btn small" onclick="openLesson('${h.lesson}')">${safe(t('learn_help_watch', { title: txt(LD.course(h.lesson).title, uiLang()) }))}</button>`;
    else if (HELP_PAGES.includes(h.page)) btn = `<button type="button" class="btn small" onclick="lessonHelpOpen('${h.page}')">${safe(t('learn_help_open', { page: t('nav_' + h.page) }))}</button>`;
    if (!btn) return '';
    return `<div class="lx-ctx" id="lxHelp" hidden><p>${tbIcon('lightbulb', 15)} ${safe(t('learn_help_title'))}</p>${btn}</div>`;
  }

  function paintCtx() {
    const co = LD.course(player.courseId);
    if (!co) return;
    const atEnd = !player.gate && player.idx === co.chapters.length - 1;
    ['lxCtx', 'lxHelp'].forEach(id => { const box = byId(id); if (box) box.hidden = !atEnd; });
  }

  /** The whole watch page; rebuilt on open, language, plan or subtitle change. Keeps focus. */
  function renderWatch(host) {
    const co = LD.course(player.courseId);
    if (!co) return;
    const focusId = document.activeElement && host.contains(document.activeElement) ? document.activeElement.id : '';
    const sub = player.sub;
    const shareUrl = `https://wa.me/?text=${encodeURIComponent(`${txt(co.title, uiLang())} — ${location.origin}${location.pathname}`)}`;
    const isLocked = locked(co.id);
    host.innerHTML = `
      <button type="button" class="lx-linkbtn lx-back" id="lxBack" onclick="closeLesson()">← ${safe(t('learn_all_videos'))}</button>
      <div class="lx-watch">
        <div class="lx-main">
          <div class="lx-player" role="region" aria-label="${safe(t('learn_player'))}">
            <div class="lx-stage" id="lxStage"></div>
            <p class="sr-only" id="lxLive" aria-live="polite"></p>
            <div class="lx-segs" role="group" aria-label="${safe(t('learn_chapters', { n: co.chapters.length }))}">
              ${co.chapters.map((c2, i) => {
                const lk = isLocked && i > 0;
                return `<button type="button" class="lx-seg${lk ? ' is-locked' : ''}" id="lxSeg${i}" onclick="lessonGoTo(${i})" aria-label="${safe(t('learn_chapter_of', { n: i + 1, total: co.chapters.length }))}: ${safe((c2[sub] || c2.en).t)}${lk ? ', ' + safe(t('learn_locked')) : ''}"><span class="lx-seg-fill" id="lxSegFill${i}"></span></button>`;
              }).join('')}
            </div>
            <div class="lx-controls">
              <button type="button" class="btn small outline" id="lxPrev" onclick="lessonStep(-1)">${safe(t('learn_prev'))}</button>
              <button type="button" class="btn small lx-playbtn" id="lxPlayBtn" onclick="lessonToggle()"></button>
              <button type="button" class="btn small outline" id="lxNext" onclick="lessonStep(1)">${safe(t('learn_next'))}</button>
              <label class="lx-ctl"><span>${safe(t('learn_speed'))}</span>
                <select class="field" id="lxSpeed" onchange="lessonSpeed(this.value)">${SPEEDS.map(s => `<option value="${s}"${s === player.speed ? ' selected' : ''}>${s}×</option>`).join('')}</select></label>
              <label class="lx-ctl"><span>${safe(t('learn_subtitles'))}</span>
                <select class="field" id="lxSub" onchange="lessonSub(this.value)">${LANGS.map(l => `<option value="${l}"${l === sub ? ' selected' : ''}>${l.toUpperCase()}</option>`).join('')}</select></label>
            </div>
          </div>
          <h1 class="lx-watch-title" id="learnTitle" lang="${sub}">${safe(txt(co.title, sub))}</h1>
          <p class="lx-demo">${tbIcon('shield-check', 14)} ${safe(t('learn_demo_note'))}${co.kind === 'risk' || co.kind === 'case' ? ` ${safe(t('learn_fictional_note'))}` : ''}</p>
          ${briefHtml(co)}
          ${ctxHtml(co)}
          ${helpHtml(co)}
          ${guided() ? `<a class="btn small outline lx-share" href="${safe(shareUrl)}" target="_blank" rel="noopener noreferrer">${safe(t('learn_share_wa'))}</a>` : ''}
          ${descriptionHtml(co)}
          ${typeof window.tbWorkshopCard === 'function' ? window.tbWorkshopCard(co.id) : ''}
        </div>
        ${upNextHtml(co)}
      </div>`;
    updateChapter(false);
    if (focusId && byId(focusId)) byId(focusId).focus();
  }

  window.renderLearn = function () {
    const host = byId('learnWorkspace');
    if (!host) return;
    const head = byId('learn') && byId('learn').querySelector('.pagehead');
    if (byId('learnPageTitle')) byId('learnPageTitle').textContent = t('title_learn');
    if (byId('learnPageLead')) byId('learnPageLead').textContent = t('learn_lead');
    if (head) head.hidden = !!player.courseId;
    if (player.courseId) renderWatch(host);
    else renderLibrary(host);
  };

  /* ——— Navigation ——— */

  function setHash(id) {
    try {
      const url = location.pathname + location.search + (id ? '#learn/' + id : '');
      if (id) history.pushState({ tbLearn: id }, '', url);
      else history.replaceState(null, '', url);
    } catch (e) { /* file:// or sandbox */ }
  }

  function showLesson(id, chapter, push, ctx) {
    const co = LD.course(id);
    if (!co) return;
    player.ctx = ctx && co.kind === 'risk' ? ctx : null;
    player.ctxAdded = false;
    if (currentPage !== 'learn') player.returnPage = currentPage;
    const ch = Math.max(0, Math.min(co.chapters.length - 1, Number(chapter) || 0));
    stopTimer();
    player.courseId = co.id;
    if (!player.subChosen) player.sub = uiLang();
    player.more = false;
    player.gate = locked(co.id) && ch > 0;
    player.idx = player.gate ? 0 : ch;
    player.elapsed = player.gate ? chapterMs(co, 0) : 0;
    const modalOpen = !!document.querySelector('.modalback.show');
    player.playing = !player.gate && !reducedMotion() && !modalOpen;
    if (push) setHash(co.id);
    if (currentPage !== 'learn') go('learn');
    else window.renderLearn();
    if (player.playing) startTimer();
    const focus = player.gate ? document.querySelector('#lxStage .lx-pw .btn') : byId('lxPlayBtn');
    if (focus && !modalOpen) focus.focus();
  }

  window.openLesson = function (id, chapter, partnerId, itemId) {
    if (!ID_RE.test(String(id))) return;
    const ctx = CTX_RE.test(String(partnerId)) && CTX_RE.test(String(itemId)) ? { partnerId: String(partnerId), itemId: String(itemId) } : null;
    showLesson(id, chapter, true, ctx);
  };

  window.lessonCtxAdd = function () {
    const ctx = player.ctx;
    if (!ctx || typeof window.tbReadyRequestAdd !== 'function') return;
    if (!window.tbReadyRequestAdd(ctx.partnerId, ctx.itemId)) return;
    player.ctxAdded = true;
    window.renderLearn();
    const live = byId('lxLive');
    const partner = ctxPartner();
    if (live) live.textContent = t('learn_ctx_added', { partner: partner ? partner.name || '' : '' });
    const next = document.querySelector('#lxCtx .btn');
    if (next) next.focus();
  };

  window.lessonHelpOpen = function (page) {
    if (!HELP_PAGES.includes(page)) return;
    leaveWatch();
    setHash(null);
    go(page);
  };

  /** Run the partnership: a Trade Intelligence alert links to its briefing. */
  window.tbBriefingButton = function (eventId) {
    const id = LD.EVENT_BRIEFINGS[eventId];
    const co = id && LD.course(id);
    if (!co) return '';
    return `<button type="button" class="lx-reslink" onclick="openLesson('${co.id}')">${tbIcon(locked(co.id) ? 'lock' : 'video', 14)} ${safe(t('learn_brief_watch'))}</button>`;
  };

  window.lessonCtxOpen = function () {
    const ctx = player.ctx;
    leaveWatch();
    setHash(null);
    go('readiness');
    if (!ctx) return;
    const c = ac();
    const sel = c && Array.isArray(c.selectedPartners) ? c.selectedPartners[0] : null;
    if (String(sel) !== String(ctx.partnerId) && typeof window.readySwitchPartner === 'function') window.readySwitchPartner(ctx.partnerId);
    setTimeout(() => {
      const el = document.querySelector(`[data-open="${ctx.itemId}"]`);
      if (el) el.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
    }, 60);
  };

  function leaveWatch() {
    stopTimer();
    player.playing = false;
    player.gate = false;
    const was = player.courseId;
    player.courseId = null;
    return was;
  }

  /** "All videos": back to the library. */
  function focusCard(id) {
    const card = id && document.querySelector(`#learnWorkspace [data-course="${id}"]`);
    if (card) card.focus();
  }

  window.closeLesson = function () {
    let pushed = false;
    try { pushed = !!(history.state && history.state.tbLearn); } catch (e) { /* ignore */ }
    if (pushed) {
      player.toLibrary = true;
      history.back();
      return;
    }
    const was = leaveWatch();
    setHash(null);
    window.renderLearn();
    focusCard(was);
  };

  window.addEventListener('popstate', e => {
    if (player.toLibrary) {
      player.toLibrary = false;
      const was = leaveWatch();
      try { history.replaceState(null, '', location.pathname + location.search); } catch (err) { /* ignore */ }
      if (currentPage !== 'learn') go('learn');
      else window.renderLearn();
      focusCard(was);
      return;
    }
    const id = e.state && e.state.tbLearn;
    if (id && LD.course(id)) { showLesson(id, 0, false); return; }
    if (!player.courseId) return;
    leaveWatch();
    const back = player.returnPage;
    if (back && back !== 'learn' && back !== currentPage) go(back);
    else window.renderLearn();
  });

  window.openTradeRequirement = function (reqId) {
    if (!LD.REQUIREMENT_LESSONS[reqId]) return;
    leaveWatch();
    setHash(null);
    go('trade');
    if (typeof window.setTradeTab === 'function') window.setTradeTab('tp-requirements');
    setTimeout(() => {
      const el = document.querySelector(`.tp-task[data-task="${reqId}"]`);
      if (!el) return;
      if (!el.classList.contains('is-open') && typeof window.toggleTpTask === 'function') window.toggleTpTask(reqId);
      el.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
      const btn = el.querySelector('.tp-task-main');
      if (btn) btn.focus({ preventScroll: true });
    }, 60);
  };

  /* ——— Player actions ——— */

  window.lessonToggle = function () {
    const co = LD.course(player.courseId);
    if (!co || player.gate) return;
    if (player.playing) {
      player.playing = false;
      stopTimer();
    } else {
      if (finished(co)) { player.idx = 0; player.elapsed = 0; }
      player.playing = true;
      startTimer();
    }
    updateChapter(false);
  };

  window.lessonGoTo = function (i) {
    const co = LD.course(player.courseId);
    if (!co) return;
    const target = Math.max(0, Math.min(co.chapters.length - 1, Number(i) || 0));
    if (locked(co.id) && target > 0) {
      player.gate = true;
      player.playing = false;
      stopTimer();
      updateChapter(true);
      return;
    }
    player.gate = false;
    player.idx = target;
    player.elapsed = 0;
    if (player.playing) startTimer();
    updateChapter(true);
  };

  window.lessonStep = function (d) {
    if (player.gate && d < 0) { window.lessonAgain(); return; }
    window.lessonGoTo(player.idx + d);
  };

  window.lessonAgain = function () {
    player.gate = false;
    player.idx = 0;
    player.elapsed = 0;
    player.playing = true;
    startTimer();
    updateChapter(true);
    const play = byId('lxPlayBtn');
    if (play) play.focus();
  };

  window.lessonSpeed = function (v) {
    const s = Number(v);
    if (!SPEEDS.includes(s)) return;
    const co = LD.course(player.courseId);
    const ratio = co ? player.elapsed / chapterMs(co, player.idx) : 0;
    player.speed = s;
    if (co) player.elapsed = ratio * chapterMs(co, player.idx);
    paintProgress();
  };

  window.lessonSub = function (l) {
    if (!LANGS.includes(l)) return;
    const co = LD.course(player.courseId);
    const ratio = co ? player.elapsed / chapterMs(co, player.idx) : 0;
    player.sub = l;
    player.subChosen = true;
    if (co) player.elapsed = ratio * chapterMs(co, player.idx);
    window.renderLearn();
  };

  window.lessonMore = function () {
    player.more = !player.more;
    const box = byId('lxDescMore');
    const btn = byId('lxMore');
    if (box) box.hidden = !player.more;
    if (btn) {
      btn.setAttribute('aria-expanded', String(player.more));
      btn.textContent = t(player.more ? 'learn_show_less' : 'learn_show_more');
    }
  };

  document.addEventListener('keydown', e => {
    if (currentPage !== 'learn' || !player.courseId || document.querySelector('.modalback.show')) return;
    const tag = (e.target && e.target.tagName) || '';
    if (['SELECT', 'INPUT', 'TEXTAREA'].includes(tag) || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); window.lessonStep(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); window.lessonStep(-1); }
    else if (e.key === 'k' || (e.key === ' ' && !['BUTTON', 'A', 'SUMMARY'].includes(tag))) { e.preventDefault(); window.lessonToggle(); }
  });

  /* ——— Video cards in the journey steps ——— */

  function targetCountry() {
    const c = ac();
    if (!c) return 'Indonesia';
    return c.targetCountry || (c.originCountry === 'Indonesia' ? 'Germany' : 'Indonesia');
  }

  function placeAfterHead(pageId, html) {
    const page = byId(pageId);
    const head = page && page.querySelector(':scope > .pagehead');
    if (!head) return;
    const old = page.querySelector(':scope > .lx-chip-row[data-lx-auto]');
    const row = `<div class="lx-chip-row" data-lx-auto="1">${html}</div>`;
    if (old) old.outerHTML = row;
    else head.insertAdjacentHTML('afterend', row);
  }

  function rowHtml(id, title, ids, chapters) {
    if (!ids.length) return '';
    return `<section class="lx-row" aria-labelledby="${id}">
      <h2 id="${id}">${safe(title)}</h2>
      <div class="lx-row-list">${ids.map((cid, i) => miniCard(cid, chapters ? chapters[i] : 0)).join('')}</div>
    </section>`;
  }

  function renderOverviewRows() {
    const dash = byId('dashboard');
    const stats = dash && dash.querySelector(':scope > .stats');
    if (!stats) return;
    let box = byId('learnRows');
    if (!box) {
      stats.insertAdjacentHTML('afterend', '<div id="learnRows" class="lx-rows"></div>');
      box = byId('learnRows');
    }
    const learned = learnedMap();
    const progress = progressMap();
    const cont = LD.continueWatching(progress, learned).slice(0, 4);
    let step = 'dashboard';
    try {
      const c = ac();
      const jp = c && TB && TB.journeyProgressForCase ? TB.journeyProgressForCase(c, state.meetings || []) : null;
      if (jp && jp.nextPage) step = jp.nextPage;
      if (step === 'partnership' && jp.workspace && jp.workspace.stage !== 'run') step = jp.workspace.tab === 'chat' ? 'meetings' : 'followup';
    } catch (e) { /* journey not ready */ }
    let rec = LD.recommend({ series: caseSeries(), openLessons: openReadinessLessons(), step, learned, exclude: cont, limit: 4 });
    if (!learned.l0 && !cont.includes('l0')) rec = ['l0', ...rec.filter(x => x !== 'l0')].slice(0, 4);
    box.innerHTML = rowHtml('lxRowCont', t('learn_row_continue'), cont, cont.map(id => progress[id] || 0))
      + rowHtml('lxRowRec', t('learn_row_recommended'), rec);
  }

  function injectCards() {
    const series = caseSeries();
    const target = targetCountry();
    const toId = target !== 'Germany';
    placeAfterHead('trade', miniCard(series === 'id_de' ? 'i1' : 'd1', 0, t('learn_step_video')));
    const caseLabel = t('learn_case_label');
    placeAfterHead('culture', miniCard(series === 'id_de' ? 'i3' : 'd3', 0, t('learn_step_video')) + ['c1', 'c2', 'c3', 'c4'].map(id => miniCard(id, 0, caseLabel)).join(''));
    placeAfterHead('itinerary', miniCard(series === 'id_de' ? 'i4' : 'd4', 0, t('learn_step_video')) + miniCard('c3', 0, caseLabel));
    placeAfterHead('meetings', miniCard(toId ? 'd3' : 'i3', 0, t('learn_before_meeting')) + miniCard('c2', 0, caseLabel));
    placeAfterHead('followup', miniCard(toId ? 'd3' : 'i3', 3, t('learn_before_negotiation')) + miniCard('c4', 0, caseLabel));
    renderOverviewRows();
  }

  function injectProfileCard() {
    const host = byId('companyProfile');
    if (!host || !host.firstElementChild) return;
    const list = typeof companies !== 'undefined' ? companies : (window.companies || []);
    const openId = typeof activeCompanyId !== 'undefined' ? activeCompanyId : null;
    const co = list.find(x => Number(x.id) === Number(openId));
    const id = co && co.country === 'Germany' ? 'i2' : 'd2';
    const old = host.querySelector(':scope > .lx-chip-row[data-lx-auto]');
    const row = `<div class="lx-chip-row" data-lx-auto="1">${miniCard(id, 0, t('learn_profile_video'))}</div>`;
    if (old) old.outerHTML = row;
    else host.insertAdjacentHTML('afterbegin', row);
  }

  /* ——— Wiring ——— */

  const prevRender = window.render;
  window.render = function () {
    if (typeof prevRender === 'function') prevRender();
    if (currentPage !== 'learn' && player.courseId) { leaveWatch(); setHash(null); }
    if (currentPage === 'learn') window.renderLearn();
    injectCards();
  };

  const prevProfile = window.renderCompanyProfile;
  if (typeof prevProfile === 'function') {
    window.renderCompanyProfile = function () {
      const out = prevProfile.apply(this, arguments);
      injectProfileCard();
      return out;
    };
  }

  const prevSetPlan = window.setDemoPlan;
  if (typeof prevSetPlan === 'function') {
    window.setDemoPlan = function () {
      const out = prevSetPlan.apply(this, arguments);
      if (currentPage === 'learn') window.renderLearn();
      injectCards();
      return out;
    };
  }

  window.renderLearn();
  injectCards();

  // Deep link: #learn/<id>
  const m = /^#learn\/([a-z][0-9])$/.exec(location.hash || '');
  if (m && LD.course(m[1])) {
    try { history.replaceState({ tbLearn: m[1] }, '', location.href); } catch (e) { /* ignore */ }
    setTimeout(() => showLesson(m[1], 0, false), 0);
  }
})();
