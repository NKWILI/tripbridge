/* TripBridge — Learn: short "slide videos" (chapters with auto-advance, subtitles in EN/DE/ID, transcript, sources).
 * Content and the plan rule live in learning-data.js. Watching a video never changes readiness.
 * state.learned = { courseId: 'YYYY-MM-DD' } (no personal data).
 */
(function () {
  if (!window.TBLearnData) return;
  const LD = window.TBLearnData;
  const TB = window.TBCase || null;
  const LANGS = ['en', 'de', 'id'];
  const SPEEDS = [1, 1.25, 1.5];
  const SERIES_KEYS = { free: 'learn_series_free', de_id: 'learn_series_de_id', id_de: 'learn_series_id_de', after: 'learn_series_after' };

  const player = { courseId: null, idx: 0, playing: false, elapsed: 0, speed: 1, sub: 'en', timer: null, last: 0, returnFocus: null, returnCourse: null };

  /** Read-only: the Learn page never creates a case. */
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

  function learnedMap() {
    if (!state.learned || typeof state.learned !== 'object' || Array.isArray(state.learned)) state.learned = {};
    return state.learned;
  }

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /** The plan that includes a course when the current one does not. */
  function planNeeded(courseId) {
    const co = LD.course(courseId);
    return co && co.series === 'after' ? 'annual' : 'pass';
  }

  function sourceHtml(key) {
    const off = window.TBTradeData && window.TBTradeData.OFFICIAL ? window.TBTradeData.OFFICIAL[key] : null;
    const src = off || LD.LOCAL_SOURCES[key];
    if (!src) return '';
    if (src.page) return `<li><button type="button" class="lx-src-page" onclick="closeLesson();go('${src.page}')">${safe(src.name)}</button></li>`;
    if (!src.url) return `<li>${safe(src.name)}</li>`;
    return `<li><a href="${safe(src.url)}" target="_blank" rel="noopener noreferrer">${safe(src.name)}</a></li>`;
  }

  /* ——— Chips: a short link to a video from other screens ——— */

  window.tbLessonChip = function (courseId) {
    const co = LD.course(courseId);
    if (!co) return '';
    const done = !!learnedMap()[co.id];
    return `<button type="button" class="lx-chip${done ? ' is-done' : ''}" onclick="openLesson('${co.id}')">
      <span class="lx-chip-ic" aria-hidden="true">${tbIcon(done ? 'check' : 'video', 14)}</span>
      <span>${safe(t('learn_chip', { title: txt(co.title, uiLang()) }))}</span>
      <span class="lx-chip-min">${safe(t('learn_min', { n: co.minutes }))}</span>
    </button>`;
  };

  window.tbReadinessLessonChip = function (itemId) {
    const c = ac();
    const dest = c && TB && TB.importDestinationForCase ? TB.importDestinationForCase(c) : null;
    const id = LD.lessonForReadiness(itemId, dest);
    return id ? `<div class="lx-chip-row">${window.tbLessonChip(id)}</div>` : '';
  };

  /* ——— Learn page ——— */

  function cardHtml(co, plan) {
    const lang = uiLang();
    const done = learnedMap()[co.id];
    const included = LD.planIncludesCourse(plan, co.id);
    const planTag = included
      ? `<span class="lx-tag is-in">${safe(t('learn_in_plan'))}</span>`
      : `<span class="lx-tag">${tbIcon('lock', 12)} ${safe(t('learn_needs_plan', { plan: t('plan_' + planNeeded(co.id)) }))}</span>`;
    return `<li class="lx-card${done ? ' is-done' : ''}">
      <button type="button" class="lx-card-btn" data-course="${co.id}" onclick="openLesson('${co.id}')">
        <span class="lx-thumb" aria-hidden="true">${tbIcon(co.chapters[0].icon, 26)}<span class="lx-play">${tbIcon('arrow-right', 14)}</span></span>
        <span class="lx-card-text">
          <strong>${safe(txt(co.title, lang))}</strong>
          <span class="lx-card-desc">${safe(txt(co.desc, lang))}</span>
          <span class="lx-card-meta">
            <span>${safe(t('learn_min', { n: co.minutes }))} · ${safe(t('learn_chapters', { n: co.chapters.length }))}</span>
            ${done ? `<span class="lx-tag is-done">${tbIcon('check', 12)} ${safe(t('learn_learned'))}</span>` : ''}
            ${planTag}
          </span>
        </span>
      </button>
    </li>`;
  }

  window.renderLearn = function () {
    const host = byId('learnWorkspace');
    if (!host) return;
    if (byId('learnPageTitle')) byId('learnPageTitle').textContent = t('title_learn');
    if (byId('learnPageLead')) byId('learnPageLead').textContent = t('learn_lead');
    const c = ac();
    const mine = LD.seriesForCase(c);
    const other = mine === 'de_id' ? 'id_de' : 'de_id';
    const order = ['free', mine, 'after', other];
    const plan = currentPlan();
    const learned = learnedMap();
    const total = LD.COURSES.length;
    const done = LD.COURSES.filter(co => learned[co.id]).length;
    const g = guided();
    host.innerHTML = `
      <div class="lx-top">
        <p class="lx-demo" role="note">${tbIcon('shield-check', 15)} ${safe(t('learn_demo_note'))}</p>
        <span class="lx-progress">${safe(t('learn_progress', { done, total }))}</span>
      </div>
      ${g ? `<p class="lx-guided-note">${tbIcon('lightbulb', 15)} ${safe(t('learn_kemendag_note'))} <a href="https://www.kemendag.go.id" target="_blank" rel="noopener noreferrer">kemendag.go.id</a></p>` : ''}
      ${order.map(series => {
        const list = LD.COURSES.filter(co => co.series === series);
        return `<section class="lx-series" aria-labelledby="lxSeries_${series}">
          <div class="lx-series-head">
            <h2 id="lxSeries_${series}">${safe(t(SERIES_KEYS[series]))}</h2>
            ${series === mine ? `<span class="lx-tag is-in">${safe(t('learn_for_you'))}</span>` : ''}
          </div>
          <ul class="lx-grid">${list.map(co => cardHtml(co, plan)).join('')}</ul>
        </section>`;
      }).join('')}`;
  };

  /* ——— Player ——— */

  function chapterMs(co, idx) {
    const ch = co.chapters[idx][player.sub] || co.chapters[idx].en;
    const words = String(ch.b).split(/\s+/).length + String(ch.t).split(/\s+/).length;
    return Math.max(7000, words * 380) / player.speed;
  }

  function stopTimer() {
    if (player.timer) clearInterval(player.timer);
    player.timer = null;
  }

  function tick() {
    const co = LD.course(player.courseId);
    if (!co || !player.playing) return;
    const now = Date.now();
    player.elapsed += now - player.last;
    player.last = now;
    const dur = chapterMs(co, player.idx);
    if (player.elapsed >= dur) {
      if (player.idx < co.chapters.length - 1) {
        player.idx += 1;
        player.elapsed = 0;
        updateChapter(true);
      } else {
        player.elapsed = dur;
        player.playing = false;
        stopTimer();
        markLearned(co);
        updateChapter(false);
      }
      return;
    }
    paintProgress();
  }

  function startTimer() {
    stopTimer();
    player.last = Date.now();
    player.timer = setInterval(tick, 200);
  }

  /** Learned only when the last chapter has played to its end. */
  function markLearned(co) {
    const map = learnedMap();
    if (map[co.id]) return;
    map[co.id] = todayIso();
    if (typeof persist === 'function') persist();
    toast(t('learn_marked'));
  }

  function finished(co) {
    return player.idx === co.chapters.length - 1 && player.elapsed >= chapterMs(co, player.idx);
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

  /** Chapter change: only the stage, segments and buttons change; focus and open sections stay. */
  function updateChapter(announce) {
    const co = LD.course(player.courseId);
    const stage = byId('lxStage');
    if (!co || !stage) return;
    const sub = player.sub;
    const ch = co.chapters[player.idx];
    const cur = ch[sub] || ch.en;
    const last = player.idx === co.chapters.length - 1;
    stage.className = 'lx-stage' + (reducedMotion() ? '' : ' is-anim');
    void stage.offsetWidth;
    stage.innerHTML = `
      <span class="lx-stage-ic" aria-hidden="true">${tbIcon(ch.icon, 44)}</span>
      <span class="lx-stage-num">${safe(t('learn_chapter_of', { n: player.idx + 1, total: co.chapters.length }))}</span>
      <h3 class="lx-stage-title" lang="${sub}">${safe(cur.t)}</h3>
      <p class="lx-sub" lang="${sub}">${safe(cur.b)}</p>`;
    co.chapters.forEach((_, i) => {
      const seg = byId('lxSeg' + i);
      if (!seg) return;
      seg.classList.toggle('is-on', i === player.idx);
      if (i === player.idx) seg.setAttribute('aria-current', 'step');
      else seg.removeAttribute('aria-current');
    });
    const prev = byId('lxPrev');
    const next = byId('lxNext');
    const play = byId('lxPlayBtn');
    const lost = document.activeElement;
    if (prev) prev.disabled = player.idx === 0;
    if (next) next.disabled = last;
    if (play) {
      play.textContent = t(player.playing ? 'learn_pause' : finished(co) ? 'learn_replay' : 'learn_play');
      play.setAttribute('aria-pressed', String(player.playing));
    }
    if (lost && lost.disabled && play) play.focus();
    const live = byId('lxLive');
    if (live && announce) live.textContent = `${t('learn_chapter_of', { n: player.idx + 1, total: co.chapters.length })}. ${cur.t}. ${cur.b}`;
    paintProgress();
  }

  /** The whole player; rebuilt only on open and subtitle change. Keeps focus and open sections. */
  function paintPlayer() {
    const co = LD.course(player.courseId);
    const box = byId('learnPlayer');
    if (!co || !box) return;
    const focusId = document.activeElement && box.contains(document.activeElement) ? document.activeElement.id : '';
    const open = { lxTr: !!(byId('lxTr') && byId('lxTr').open), lxSrc: !!(byId('lxSrc') && byId('lxSrc').open) };
    const ui = uiLang();
    const sub = player.sub;
    const included = LD.planIncludesCourse(currentPlan(), co.id);
    const shareUrl = `https://wa.me/?text=${encodeURIComponent(`${txt(co.title, ui)} — ${location.origin}${location.pathname}`)}`;
    box.innerHTML = `
      <div class="lx-player-head">
        <div>
          <span class="lx-eyebrow">${safe(t(SERIES_KEYS[co.series]))}</span>
          <h2 id="learnTitle" lang="${sub}">${safe(txt(co.title, sub))}</h2>
        </div>
        <button type="button" class="lx-x" id="lxClose" onclick="closeLesson()" aria-label="${safe(t('learn_close'))}">${tbIcon('x', 18)}</button>
      </div>
      <p class="lx-demo">${tbIcon('shield-check', 14)} ${safe(t('learn_demo_note'))}</p>
      ${included ? '' : `<p class="lx-paywall" role="note">${tbIcon('lock', 14)} ${safe(t('learn_paywall_note', { plan: t('plan_' + planNeeded(co.id)) }))}</p>`}
      <div class="lx-stage" id="lxStage"></div>
      <p class="sr-only" id="lxLive" aria-live="polite"></p>
      <div class="lx-segs" role="group" aria-label="${safe(t('learn_chapters', { n: co.chapters.length }))}">
        ${co.chapters.map((c2, i) => `<button type="button" class="lx-seg" id="lxSeg${i}" onclick="lessonGoTo(${i})" aria-label="${safe(t('learn_chapter_of', { n: i + 1, total: co.chapters.length }))}: ${safe((c2[sub] || c2.en).t)}"><span class="lx-seg-fill" id="lxSegFill${i}"></span></button>`).join('')}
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
      <details class="lx-more" id="lxTr"${open.lxTr ? ' open' : ''}>
        <summary>${safe(t('learn_transcript'))}</summary>
        <ol class="lx-transcript" lang="${sub}">${co.chapters.map(c2 => `<li><strong>${safe((c2[sub] || c2.en).t)}</strong> ${safe((c2[sub] || c2.en).b)}</li>`).join('')}</ol>
      </details>
      <details class="lx-more" id="lxSrc"${open.lxSrc ? ' open' : ''}>
        <summary>${safe(t('learn_sources'))}</summary>
        <ul class="lx-sources">${co.sources.map(sourceHtml).join('')}</ul>
      </details>
      ${guided() ? `<a class="btn small outline lx-share" href="${safe(shareUrl)}" target="_blank" rel="noopener noreferrer">${safe(t('learn_share_wa'))}</a>` : ''}`;
    updateChapter(false);
    if (focusId && byId(focusId)) byId(focusId).focus();
  }

  window.openLesson = function (courseId) {
    const co = LD.course(courseId);
    const back = byId('learnback');
    if (!co || !back) return;
    player.returnFocus = document.activeElement;
    player.returnCourse = co.id;
    player.courseId = co.id;
    player.idx = 0;
    player.elapsed = 0;
    player.sub = uiLang();
    player.playing = !reducedMotion();
    back.classList.add('show');
    back.setAttribute('aria-hidden', 'false');
    paintPlayer();
    if (player.playing) startTimer();
    const btn = byId('lxPlayBtn');
    if (btn) btn.focus();
  };

  window.closeLesson = function () {
    const back = byId('learnback');
    stopTimer();
    player.playing = false;
    if (back) {
      back.classList.remove('show');
      back.setAttribute('aria-hidden', 'true');
    }
    player.courseId = null;
    if (currentPage === 'learn') window.renderLearn();
    let target = player.returnFocus && document.body.contains(player.returnFocus) ? player.returnFocus : null;
    if (!target && player.returnCourse) target = document.querySelector(`#learnWorkspace [data-course="${player.returnCourse}"]`);
    if (target) target.focus();
  };

  window.lessonToggle = function () {
    const co = LD.course(player.courseId);
    if (!co) return;
    if (player.playing) {
      player.playing = false;
      stopTimer();
    } else {
      if (finished(co)) {
        player.idx = 0;
        player.elapsed = 0;
      }
      player.playing = true;
      startTimer();
    }
    updateChapter(false);
  };

  window.lessonGoTo = function (i) {
    const co = LD.course(player.courseId);
    if (!co) return;
    player.idx = Math.max(0, Math.min(co.chapters.length - 1, Number(i) || 0));
    player.elapsed = 0;
    if (player.playing) startTimer();
    updateChapter(true);
  };

  window.lessonStep = function (d) {
    window.lessonGoTo(player.idx + d);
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
    if (co) player.elapsed = ratio * chapterMs(co, player.idx);
    paintPlayer();
  };

  document.addEventListener('keydown', e => {
    const back = byId('learnback');
    if (!back || !back.classList.contains('show')) return;
    if (e.key === 'Escape') { e.preventDefault(); window.closeLesson(); return; }
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'ArrowRight') { e.preventDefault(); window.lessonStep(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); window.lessonStep(-1); }
    else if (e.key === 'k' || (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A' && tag !== 'SUMMARY')) { e.preventDefault(); window.lessonToggle(); }
    else if (e.key === 'Tab') {
      const f = [...back.querySelectorAll('button:not([disabled]),select,a[href],summary')].filter(x => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0];
      const lastEl = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
    }
  });

  /* ——— Chips on other screens ——— */

  function injectChips() {
    const c = ac();
    const series = LD.seriesForCase(c);
    const spots = [
      ['trade', series === 'id_de' ? 'i1' : 'd1'],
      ['culture', series === 'id_de' ? 'i3' : 'd3'],
      ['itinerary', series === 'id_de' ? 'i4' : 'd4']
    ];
    spots.forEach(([pageId, courseId]) => {
      const page = byId(pageId);
      const head = page && page.querySelector(':scope > .pagehead');
      if (!head) return;
      const html = `<div class="lx-chip-row" data-lx-auto="1">${window.tbLessonChip(courseId)}</div>`;
      const old = page.querySelector(':scope > .lx-chip-row[data-lx-auto]');
      if (old) old.outerHTML = html;
      else head.insertAdjacentHTML('afterend', html);
    });
  }

  const prevRender = window.render;
  window.render = function () {
    if (typeof prevRender === 'function') prevRender();
    if (currentPage === 'learn') window.renderLearn();
    injectChips();
  };


  window.renderLearn();
  injectChips();
})();
