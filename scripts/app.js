import {
  MODULES,
  ROUTE_TITLES,
  ACCENTS,
  LISTENING_SCENARIOS,
  DRILLS,
  PHRASES,
  STARTER_ISSUES,
  FAQS,
  DAILY_WARMUPS
} from './data.js';
import {
  loadState,
  saveState,
  isStorageAvailable,
  exportBackup,
  parseAndMergeBackup,
  computeStats,
  localDateKey
} from './storage.js';
import { improveEnglish, SAMPLE_COACH_SENTENCE } from './coach.js';
import { speakText, speakSequence, stopSpeaking, pickVoice } from './speech.js';

const numFmt = new Intl.NumberFormat('zh-CN');
const dateTimeFmt = new Intl.DateTimeFormat('zh-CN', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
});
const topbarDateFmt = new Intl.DateTimeFormat('zh-CN', {
  month: 'long',
  day: 'numeric',
  weekday: 'short'
});

let state = loadState();
let currentCleanup = null;

// Ephemeral UI state
const ui = {
  warmupIdx: 0,
  coachInput: '',
  coachContext: 'discussion',
  coachResult: null,
  listeningScenario: 'next-steps',
  listeningRate: 1,
  listeningTranscriptOpen: false,
  listeningQuizChoice: '',
  listeningSentenceIdx: -1,
  listeningPlaying: false,
  phraseCat: '全部',
  phraseSearch: '',
  presentationScenario: 'presentation-1',
  presentationTimerLeft: state.draft.duration || 60,
  presentationTimerRunning: false,
  presentationChecklist: [false, false, false, false],
  isRecording: false,
  recordingUrl: null,
  recordingExt: 'webm',
  pendingDeleteId: null,
  activeDrillId: null,
  recordFormDirty: false
};

// DOM References
const mainEl = document.getElementById('main-content');
const railEl = document.getElementById('studio-rail');
const backdropEl = document.getElementById('nav-backdrop');
const openNavBtn = document.getElementById('open-nav-btn');
const closeNavBtn = document.getElementById('close-nav-btn');
const topbarViewName = document.getElementById('topbar-view-name');
const topbarDate = document.getElementById('topbar-date');
const storageStatusEl = document.getElementById('storage-status');
const toastRegion = document.getElementById('toast-region');

// Dialogs
const drillDialog = document.getElementById('drill-dialog');
const recordDialog = document.getElementById('record-dialog');
const goalDialog = document.getElementById('goal-dialog');
const confirmDialog = document.getElementById('confirm-dialog');
const copyDialog = document.getElementById('copy-dialog');

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message) {
  const item = document.createElement('div');
  item.className = 'toast';
  item.textContent = message;
  toastRegion.appendChild(item);
  window.setTimeout(() => {
    item.remove();
  }, 3200);
}

function persist() {
  const ok = saveState(state);
  updateStoragePill(ok);
  if (!ok) {
    showToast('浏览器限制了本地存储，本次修改仅在当前页面有效。');
  }
}

function updateStoragePill(ok = isStorageAvailable()) {
  const dot = storageStatusEl.querySelector('.status-dot');
  const label = storageStatusEl.querySelector('span:last-child');
  if (ok) {
    dot.classList.remove('is-warn');
    label.textContent = '免登录，仅保存在本机浏览器';
  } else {
    dot.classList.add('is-warn');
    label.textContent = '无痕模式，建议随时导出备份';
  }
}

async function copyText(text, successMsg = '已复制到剪贴板') {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
      return;
    }
  } catch {
    // Fall through to dialog fallback
  }
  const ta = document.getElementById('copy-fallback-text');
  ta.value = text;
  copyDialog.showModal();
  ta.select();
}

function parseRoute() {
  const rawHash = window.location.hash.replace(/^#/, '') || 'home';
  const [pathPart, queryPart = ''] = rawHash.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const route = segments[0] || 'home';
  const sub = segments[1] || '';
  const params = new URLSearchParams(queryPart);
  return { route, sub, params };
}

function setHash(nextHash) {
  if (window.location.hash === nextHash) {
    renderCurrentRoute();
  } else {
    window.location.hash = nextHash;
  }
}

function closeMobileNav() {
  railEl.classList.remove('is-open');
  backdropEl.hidden = true;
  openNavBtn.setAttribute('aria-expanded', 'false');
}

function openMobileNav() {
  railEl.classList.add('is-open');
  backdropEl.hidden = false;
  openNavBtn.setAttribute('aria-expanded', 'true');
  closeNavBtn.focus();
}

function cleanupRouteResources() {
  stopSpeaking();
  ui.listeningPlaying = false;
  ui.listeningSentenceIdx = -1;
  if (typeof currentCleanup === 'function') {
    currentCleanup();
    currentCleanup = null;
  }
}

function renderCurrentRoute() {
  cleanupRouteResources();
  closeMobileNav();

  const { route, sub, params } = parseRoute();
  const validRoute = ROUTE_TITLES[route] ? route : 'home';

  topbarViewName.textContent = ROUTE_TITLES[validRoute];
  document.title = `${ROUTE_TITLES[validRoute]} · Speakwell 英语表达练习室`;

  document.querySelectorAll('#main-nav .nav-link').forEach((link) => {
    if (link.dataset.route === validRoute) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });

  switch (validRoute) {
    case 'home':
      renderHome();
      break;
    case 'listening':
      renderListening(params);
      break;
    case 'confidence':
      renderModuleView('confidence');
      break;
    case 'clarity':
      renderModuleView('clarity');
      break;
    case 'discussion':
      renderDiscussion(params);
      break;
    case 'presentation':
      renderPresentation(params);
      break;
    case 'coach':
      renderCoachPage();
      break;
    case 'records':
      renderRecords(sub || 'history');
      break;
    default:
      renderHome();
  }

  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

/* =========================================================
   HOME VIEW
   ========================================================= */
function renderHome() {
  const stats = computeStats(state);
  const warmup = DAILY_WARMUPS[ui.warmupIdx % DAILY_WARMUPS.length];
  const dailyPhrase = PHRASES[0];
  const goalPct = Math.min(100, Math.round((stats.weekDoneCount / state.goal) * 100));

  mainEl.innerHTML = `
    <section class="hero-stage" aria-labelledby="home-hero-title">
      <div class="hero-editorial">
        <div>
          <h1 id="home-hero-title" class="hero-headline">今天，先开口说一句。</h1>
          <p class="hero-lead">从听懂陌生口音的会议安排，到用 30 秒说清一个观点，再完成第一次 1 分钟英文发言。无需注册，打开就能练。</p>
          <div class="hero-cta-row">
            <a href="#listening?s=next-steps&accent=${escapeHtml(state.accent)}" class="btn btn-primary">进入今日听力练习</a>
            <button type="button" id="home-quick-drill" class="btn btn-secondary">30 秒观点热身</button>
            <span class="hero-cta-note">今日 3 个练习，约 12 分钟</span>
          </div>
        </div>

        <dl class="studio-ledger" aria-label="你的练习累计数据">
          <div class="ledger-cell">
            <dt class="ledger-label">累计练习</dt>
            <dd class="ledger-value">${numFmt.format(stats.totalMinutes)}<span class="ledger-unit">分钟</span></dd>
          </div>
          <div class="ledger-cell">
            <dt class="ledger-label">连续练习</dt>
            <dd class="ledger-value">${numFmt.format(stats.streak)}<span class="ledger-unit">天</span></dd>
          </div>
          <div class="ledger-cell">
            <dt class="ledger-label">完成练习</dt>
            <dd class="ledger-value">${numFmt.format(stats.totalCount)}<span class="ledger-unit">次</span></dd>
          </div>
        </dl>
      </div>

      <div class="acoustic-console" aria-label="每日开声台">
        <div class="console-head">
          <div class="console-status">
            <span id="warmup-lamp" class="console-lamp" aria-hidden="true"></span>
            <span id="warmup-status-text">今日开声台（${escapeHtml(warmup.tag)}）</span>
          </div>
          <div class="accent-switch" role="group" aria-label="切换口音">
            ${Object.values(ACCENTS).map((acc) => `
              <button
                type="button"
                class="accent-btn"
                data-warmup-accent="${acc.id}"
                aria-pressed="${state.accent === acc.id ? 'true' : 'false'}"
              >${acc.shortLabel}</button>
            `).join('')}
          </div>
        </div>

        <div>
          <p class="console-quote">“${escapeHtml(warmup.en)}”</p>
          <p class="console-zh">${escapeHtml(warmup.zh)}</p>
        </div>

        <div class="console-controls">
          <div class="wave-meter" id="warmup-meter" aria-hidden="true">
            ${Array.from({ length: 14 }, () => '<span class="wave-bar"></span>').join('')}
          </div>
          <div class="console-btn-group">
            <button type="button" id="warmup-play-btn" class="btn btn-console btn-sm">播放示范</button>
            <button type="button" id="warmup-next-btn" class="btn btn-console-ghost btn-sm">换一句</button>
            <button type="button" id="warmup-log-btn" class="btn btn-console-ghost btn-sm">跟读打卡</button>
          </div>
        </div>
      </div>
    </section>

    <div class="home-split">
      <section aria-labelledby="today-path-title">
        <div class="section-bar">
          <div>
            <h2 id="today-path-title" class="section-title">今天练什么</h2>
            <p class="section-sub">按顺序完成这 3 步，先听懂，再开口，最后试着讲完一分钟。</p>
          </div>
          <a href="#records/progress" class="text-action">查看进度</a>
        </div>

        <ol class="cue-list">
          <li class="cue-item">
            <span class="cue-num" aria-hidden="true">01</span>
            <div class="cue-main">
              <div class="cue-meta">
                <span class="badge badge-listening">听力训练</span>
                <span class="cue-duration">约 3 分钟</span>
              </div>
              <h3 class="cue-title">听懂会议里的下一步</h3>
              <p class="cue-desc">用印度、英国与美国口音熟悉真实会议收尾安排，抓住关键时间词。</p>
            </div>
            <a href="#listening?s=next-steps&accent=${escapeHtml(state.accent)}" class="btn btn-secondary btn-sm cue-action">开始听力</a>
          </li>

          <li class="cue-item">
            <span class="cue-num" aria-hidden="true">02</span>
            <div class="cue-main">
              <div class="cue-meta">
                <span class="badge badge-clarity">清晰陈述观点</span>
                <span class="cue-duration">约 4 分钟</span>
              </div>
              <h3 class="cue-title">30 秒，说清一个观点</h3>
              <p class="cue-desc">用 <span translate="no">PREP</span> 四句话结构把想法讲明白，减少临场紧张感。</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm cue-action" data-open-drill="clarity-1">打开练习</button>
          </li>

          <li class="cue-item">
            <span class="cue-num" aria-hidden="true">03</span>
            <div class="cue-main">
              <div class="cue-meta">
                <span class="badge badge-presentation">Presentation 模拟</span>
                <span class="cue-duration">约 5 分钟</span>
              </div>
              <h3 class="cue-title">试一次 1 分钟开场</h3>
              <p class="cue-desc">选一个真实话题，配合倒计时和本地录音完成你的第一次从容开场。</p>
            </div>
            <a href="#presentation?p=presentation-1" class="btn btn-secondary btn-sm cue-action">进入演练</a>
          </li>
        </ol>
      </section>

      <aside class="rail-stack" aria-label="本周节奏与每日提醒">
        <section class="panel" aria-labelledby="weekly-goal-title">
          <div class="section-bar">
            <h2 id="weekly-goal-title" class="section-title">本周节奏</h2>
            <button type="button" id="home-edit-goal-btn" class="text-action">调整目标</button>
          </div>
          <div class="week-strip" role="list" aria-label="本周每日打卡状态">
            ${stats.weekDays.map((d) => `
              <div class="week-day" role="listitem">
                <span>${d.label}</span>
                <span class="week-dot ${d.done ? 'is-done' : ''} ${d.isToday ? 'is-today' : ''}" aria-label="周${d.label} ${d.done ? '已练习' : '未练习'}">
                  ${d.done ? '✓' : d.dayNum}
                </span>
              </div>
            `).join('')}
          </div>
          <div class="progress-meta">
            <span>每周练习 ${numFmt.format(state.goal)} 天</span>
            <span>${numFmt.format(stats.weekDoneCount)} / ${numFmt.format(state.goal)} 天</span>
          </div>
          <div class="progress-track" role="progressbar" aria-valuenow="${stats.weekDoneCount}" aria-valuemin="0" aria-valuemax="${state.goal}" aria-label="本周练习目标完成进度">
            <div class="progress-fill" style="transform: scaleX(${goalPct / 100})"></div>
          </div>
        </section>

        <section class="panel panel-quiet" aria-labelledby="daily-note-title">
          <h2 id="daily-note-title" class="sr-only">给自己的提醒与今日讨论句型</h2>
          <blockquote class="note-quote">“You don’t have to be perfect to be heard.”</blockquote>
          <p class="note-quote-zh">不必完美，你的想法也值得被听见。</p>

          <div class="daily-line-box">
            <p class="field-label">今日讨论句型</p>
            <p class="spoken-line mt-3">“${escapeHtml(dailyPhrase.en)}”</p>
            <p class="spoken-zh">${escapeHtml(dailyPhrase.zh)}</p>
            <div class="inline-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-speak-text="${escapeHtml(dailyPhrase.en)}">听示范读音</button>
              <button type="button" class="btn btn-ghost btn-sm" data-copy-text="${escapeHtml(dailyPhrase.en)}">复制句型</button>
            </div>
          </div>
        </section>
      </aside>
    </div>

    <section class="studio-section" aria-labelledby="home-coach-title">
      <div class="section-bar">
        <div>
          <h2 id="home-coach-title" class="section-title">表达教练</h2>
          <p class="section-sub">把你准备在会上说的一句英文写下来，立刻获得更自然的改写与结构建议。</p>
        </div>
        <a href="#coach" class="text-action">全屏打开</a>
      </div>
      <div id="home-coach-mount"></div>
    </section>
  `;

  // Wire Home interactions
  document.getElementById('home-quick-drill').addEventListener('click', () => openDrillModal('clarity-1'));
  document.getElementById('home-edit-goal-btn').addEventListener('click', openGoalModal);
  mainEl.querySelectorAll('[data-open-drill]').forEach((btn) => {
    btn.addEventListener('click', () => openDrillModal(btn.dataset.openDrill));
  });

  // Warmup Acoustic Console
  const playBtn = document.getElementById('warmup-play-btn');
  const meter = document.getElementById('warmup-meter');
  const lamp = document.getElementById('warmup-lamp');
  let warmupPlaying = false;

  const stopWarmupUI = () => {
    warmupPlaying = false;
    playBtn.textContent = '播放示范';
    meter.classList.remove('is-playing');
    lamp.classList.remove('is-active');
  };

  playBtn.addEventListener('click', () => {
    if (warmupPlaying) {
      stopSpeaking();
      stopWarmupUI();
      return;
    }
    warmupPlaying = true;
    playBtn.textContent = '停止播放';
    meter.classList.add('is-playing');
    lamp.classList.add('is-active');
    speakText(warmup.en, {
      accentId: state.accent,
      rate: 0.95,
      onEnd: stopWarmupUI
    });
  });

  document.getElementById('warmup-next-btn').addEventListener('click', () => {
    stopSpeaking();
    ui.warmupIdx = (ui.warmupIdx + 1) % DAILY_WARMUPS.length;
    renderHome();
  });

  document.getElementById('warmup-log-btn').addEventListener('click', () => {
    openRecordModal({
      title: `开声跟读：${warmup.tag}`,
      cat: 'confidence',
      minutes: 2,
      notes: `跟读句子：${warmup.en}`
    });
  });

  mainEl.querySelectorAll('[data-warmup-accent]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopSpeaking();
      state.accent = btn.dataset.warmupAccent;
      persist();
      renderHome();
    });
  });

  wireGlobalInlineButtons(mainEl);
  mountCoachWidget(document.getElementById('home-coach-mount'));
}

/* =========================================================
   LISTENING LAB VIEW
   ========================================================= */
function renderListening(params) {
  const paramScenario = params.get('s');
  const paramAccent = params.get('accent');
  if (paramScenario && LISTENING_SCENARIOS.some((s) => s.id === paramScenario)) {
    ui.listeningScenario = paramScenario;
    ui.listeningQuizChoice = '';
  }
  if (paramAccent && ACCENTS[paramAccent]) {
    state.accent = paramAccent;
    persist();
  }

  const scenario = LISTENING_SCENARIOS.find((s) => s.id === ui.listeningScenario) || LISTENING_SCENARIOS[0];
  const accent = ACCENTS[state.accent] || ACCENTS.india;
  const pickedVoice = pickVoice(state.accent);
  const stats = computeStats(state);

  mainEl.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">听力训练</h1>
        <p class="page-desc">通过印度、英国与美国三种常见职场口音反复听同一段真实会议片段，降低听不懂时的紧张感。</p>
      </div>
      <div class="badge badge-listening">已适应 ${numFmt.format(stats.completedAccents.size)} / 3 种口音</div>
    </div>

    <div class="scenario-tabs" role="tablist" aria-label="选择会议听力场景">
      ${LISTENING_SCENARIOS.map((sc) => `
        <button
          type="button"
          role="tab"
          class="tab-btn"
          aria-selected="${sc.id === scenario.id ? 'true' : 'false'}"
          data-scenario="${sc.id}"
        >${escapeHtml(sc.enTitle)}（${escapeHtml(sc.level)}）</button>
      `).join('')}
    </div>

    <div class="split-layout">
      <div>
        <section class="acoustic-console" aria-labelledby="listening-scenario-title">
          <div class="console-head">
            <div class="console-status">
              <span id="listen-lamp" class="console-lamp" aria-hidden="true"></span>
              <span>${escapeHtml(scenario.level)}难度，约 ${numFmt.format(scenario.minutes)} 分钟</span>
            </div>
            <div class="accent-switch" role="group" aria-label="选择英语口音">
              ${Object.values(ACCENTS).map((acc) => `
                <button
                  type="button"
                  class="accent-btn"
                  data-listen-accent="${acc.id}"
                  aria-pressed="${state.accent === acc.id ? 'true' : 'false'}"
                >${acc.label}</button>
              `).join('')}
            </div>
          </div>

          <div>
            <h2 id="listening-scenario-title" class="console-quote">${escapeHtml(scenario.title)}</h2>
            <p class="console-zh">${escapeHtml(accent.desc)}</p>
          </div>

          <div class="player-scrubber">
            <div class="sentence-track" role="group" aria-label="按句跳转播放">
              ${scenario.sentences.map((_, idx) => `
                <button
                  type="button"
                  class="sentence-seg"
                  data-seek-sentence="${idx}"
                  aria-label="从第 ${idx + 1} 句开始播放"
                ></button>
              `).join('')}
            </div>
            <div class="player-meta-row">
              <span id="listen-voice-label">当前语音：${escapeHtml(pickedVoice.label)}</span>
              <span id="listen-progress-label">共 ${numFmt.format(scenario.sentences.length)} 句</span>
            </div>
          </div>

          <div class="console-controls">
            <div class="console-btn-group">
              <button type="button" id="listen-play-btn" class="btn btn-console btn-sm">开始播放</button>
              <button type="button" id="listen-restart-btn" class="btn btn-console-ghost btn-sm">从头播放</button>
              <label for="listen-rate" class="sr-only">播放倍速</label>
              <select id="listen-rate" name="rate" class="select select-console" aria-label="播放倍速">
                <option value="0.75" ${ui.listeningRate === 0.75 ? 'selected' : ''}>0.75×</option>
                <option value="1" ${ui.listeningRate === 1 ? 'selected' : ''}>1×</option>
                <option value="1.25" ${ui.listeningRate === 1.25 ? 'selected' : ''}>1.25×</option>
              </select>
            </div>
            <button
              type="button"
              id="toggle-transcript-btn"
              class="btn btn-console-ghost btn-sm"
              aria-expanded="${ui.listeningTranscriptOpen ? 'true' : 'false'}"
            >${ui.listeningTranscriptOpen ? '隐藏中英原文' : '显示中英原文'}</button>
          </div>
        </section>

        <section id="transcript-panel" class="transcript-box" ${ui.listeningTranscriptOpen ? '' : 'hidden'} aria-label="中英双语原文与关键意群">
          <p class="field-label">英文逐句原文（播放时自动高亮当前句）</p>
          <p class="spoken-line mt-3" id="transcript-en">
            ${scenario.sentences.map((s, idx) => `<span class="transcript-sentence" data-sent-idx="${idx}">${escapeHtml(s.en)}</span>`).join(' ')}
          </p>
          <p class="spoken-zh mt-3">
            ${scenario.sentences.map((s) => escapeHtml(s.zh)).join('')}
          </p>
          <div class="mt-4">
            <p class="field-label">点击关键意群单独跟读</p>
            <div class="chunk-row">
              ${scenario.chunks.map((chunk) => `
                <button type="button" class="chunk-btn" data-speak-chunk="${escapeHtml(chunk)}">${escapeHtml(chunk)}</button>
              `).join('')}
            </div>
          </div>
        </section>

        <section class="panel mt-6" aria-labelledby="listen-quiz-title">
          <h2 id="listen-quiz-title" class="section-title">快速理解检查</h2>
          <p class="spoken-line mt-3">${escapeHtml(scenario.question)}</p>
          <p class="spoken-zh">${escapeHtml(scenario.questionZh)}</p>

          <div class="quiz-options" role="radiogroup" aria-label="选择你的答案">
            ${scenario.options.map((opt) => `
              <label class="quiz-option">
                <input
                  type="radio"
                  name="listen-quiz"
                  value="${opt.value}"
                  ${ui.listeningQuizChoice === opt.value ? 'checked' : ''}
                >
                <span>${escapeHtml(opt.label)}</span>
              </label>
            `).join('')}
          </div>

          <div id="quiz-feedback" class="quiz-feedback" aria-live="polite" hidden></div>

          <div class="inline-actions">
            <button type="button" id="listen-complete-btn" class="btn btn-primary">完成并记录这次练习</button>
          </div>
        </section>
      </div>

      <aside class="rail-stack" aria-label="听力练习方法与口音进度">
        <section class="panel">
          <h2 class="section-title">一次听力，练三遍</h2>
          <ol class="dialog-steps mt-3">
            <li class="dialog-step"><span class="dialog-step-num">1</span><span>不看原文盲听一遍，只抓时间、任务与关键动词。</span></li>
            <li class="dialog-step"><span class="dialog-step-num">2</span><span>打开中英原文，用 0.75× 听清漏掉的连读和意群。</span></li>
            <li class="dialog-step"><span class="dialog-step-num">3</span><span>切换另一种口音用 1× 重听并完成理解题。</span></li>
          </ol>
          <div class="daily-line-box">
            <p class="field-label">没听清时可以直接这样问</p>
            <p class="spoken-line mt-3">“Did you say Thursday or Friday?”</p>
            <div class="inline-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-open-drill="discussion-1">练习复述与确认</button>
            </div>
          </div>
        </section>

        <section class="panel">
          <h2 class="section-title">口音适应进度</h2>
          <div class="module-bars">
            ${Object.values(ACCENTS).map((acc) => {
              const done = stats.completedAccents.has(acc.id);
              return `
                <div>
                  <div class="progress-meta">
                    <span>${acc.label}（${acc.lang}）</span>
                    <span>${done ? '已练习' : '待尝试'}</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" style="transform: scaleX(${done ? 1 : 0})"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      </aside>
    </div>
  `;

  const playBtn = document.getElementById('listen-play-btn');
  const lamp = document.getElementById('listen-lamp');
  const voiceLabel = document.getElementById('listen-voice-label');
  const progressLabel = document.getElementById('listen-progress-label');
  const segBtns = mainEl.querySelectorAll('.sentence-seg');
  const sentSpans = mainEl.querySelectorAll('.transcript-sentence');

  const syncSentenceHighlight = (activeIdx) => {
    ui.listeningSentenceIdx = activeIdx;
    segBtns.forEach((b, i) => {
      b.classList.toggle('is-current', i === activeIdx);
      b.classList.toggle('is-past', activeIdx >= 0 && i < activeIdx);
    });
    sentSpans.forEach((sp, i) => {
      sp.classList.toggle('is-speaking', i === activeIdx);
    });
    if (activeIdx >= 0) {
      progressLabel.textContent = `正在播放第 ${activeIdx + 1} / ${scenario.sentences.length} 句`;
    } else {
      progressLabel.textContent = `共 ${scenario.sentences.length} 句`;
    }
  };

  const stopPlayerUI = () => {
    ui.listeningPlaying = false;
    playBtn.textContent = '开始播放';
    lamp.classList.remove('is-active');
    syncSentenceHighlight(-1);
  };

  const startFrom = (startIndex = 0) => {
    ui.listeningPlaying = true;
    playBtn.textContent = '停止播放';
    lamp.classList.add('is-active');
    speakSequence(scenario.sentences, {
      accentId: state.accent,
      rate: ui.listeningRate,
      startIndex,
      onSentence: (idx, picked) => {
        if (picked?.label) voiceLabel.textContent = `当前语音：${picked.label}`;
        syncSentenceHighlight(idx);
      },
      onEnd: stopPlayerUI
    });
  };

  playBtn.addEventListener('click', () => {
    if (ui.listeningPlaying) {
      stopSpeaking();
      stopPlayerUI();
    } else {
      startFrom(0);
    }
  });

  document.getElementById('listen-restart-btn').addEventListener('click', () => startFrom(0));

  document.getElementById('listen-rate').addEventListener('change', (e) => {
    ui.listeningRate = Number(e.target.value) || 1;
    if (ui.listeningPlaying) {
      startFrom(Math.max(0, ui.listeningSentenceIdx));
    }
  });

  segBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      startFrom(Number(btn.dataset.seekSentence) || 0);
    });
  });

  document.getElementById('toggle-transcript-btn').addEventListener('click', (e) => {
    ui.listeningTranscriptOpen = !ui.listeningTranscriptOpen;
    document.getElementById('transcript-panel').hidden = !ui.listeningTranscriptOpen;
    e.currentTarget.setAttribute('aria-expanded', String(ui.listeningTranscriptOpen));
    e.currentTarget.textContent = ui.listeningTranscriptOpen ? '隐藏中英原文' : '显示中英原文';
  });

  mainEl.querySelectorAll('[data-speak-chunk]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopPlayerUI();
      speakText(btn.dataset.speakChunk, { accentId: state.accent, rate: ui.listeningRate });
    });
  });

  const scenarioTabs = [...mainEl.querySelectorAll('[data-scenario]')];
  scenarioTabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      setHash(`#listening?s=${btn.dataset.scenario}&accent=${state.accent}`);
    });
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const nextBtn = scenarioTabs[(idx + dir + scenarioTabs.length) % scenarioTabs.length];
        nextBtn.focus();
        setHash(`#listening?s=${nextBtn.dataset.scenario}&accent=${state.accent}`);
      }
    });
  });

  mainEl.querySelectorAll('[data-listen-accent]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.accent = btn.dataset.listenAccent;
      persist();
      setHash(`#listening?s=${scenario.id}&accent=${state.accent}`);
    });
  });

  // Quiz feedback
  const feedbackEl = document.getElementById('quiz-feedback');
  const updateQuizFeedback = (val) => {
    ui.listeningQuizChoice = val;
    if (!val) {
      feedbackEl.hidden = true;
      return;
    }
    feedbackEl.hidden = false;
    if (val === scenario.answer) {
      feedbackEl.className = 'quiz-feedback is-ok';
      feedbackEl.textContent = `答对了！${scenario.explanation}`;
    } else {
      feedbackEl.className = 'quiz-feedback is-retry';
      feedbackEl.textContent = '差一点点，试着切到 0.75× 再听一遍关键时间或条件词。';
    }
  };
  if (ui.listeningQuizChoice) updateQuizFeedback(ui.listeningQuizChoice);

  mainEl.querySelectorAll('input[name="listen-quiz"]').forEach((radio) => {
    radio.addEventListener('change', (e) => updateQuizFeedback(e.target.value));
  });

  document.getElementById('listen-complete-btn').addEventListener('click', () => {
    openRecordModal({
      title: `听力训练：${scenario.enTitle}（${accent.label}）`,
      cat: 'listening',
      minutes: scenario.minutes,
      taskId: `listening-${scenario.id}-${state.accent}`,
      notes: `练习口音：${accent.label}，语速 ${ui.listeningRate}×`
    });
  });

  mainEl.querySelectorAll('[data-open-drill]').forEach((btn) => {
    btn.addEventListener('click', () => openDrillModal(btn.dataset.openDrill));
  });
}

/* =========================================================
   CONFIDENCE & CLARITY MODULE VIEWS
   ========================================================= */
function renderModuleView(cat) {
  const mod = MODULES[cat];
  const drills = DRILLS.filter((d) => d.cat === cat);
  const intro =
    cat === 'confidence'
      ? {
          title: '自信表达',
          desc: '先开口，自信会慢慢跟上。今天的目标：在讨论里主动贡献一个小观点。'
        }
      : {
          title: '清晰陈述观点',
          desc: '不必追求华丽长句，用简单清晰的结构把想法拆给听众听。'
        };

  mainEl.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">${intro.title}</h1>
        <p class="page-desc">${intro.desc}</p>
      </div>
      <span class="badge ${mod.badgeClass}">共 ${numFmt.format(drills.length)} 个场景练习</span>
    </div>

    ${cat === 'clarity' ? `
      <section class="prep-strip" aria-label="PREP 表达结构">
        <div class="prep-step">
          <div class="prep-letter" translate="no">P</div>
          <div class="prep-name">Point 先抛结论</div>
          <p class="prep-hint">一句话说出你的核心建议或看法。</p>
        </div>
        <div class="prep-step">
          <div class="prep-letter" translate="no">R</div>
          <div class="prep-name">Reason 给出理由</div>
          <p class="prep-hint">用 because 说明为什么这件事重要。</p>
        </div>
        <div class="prep-step">
          <div class="prep-letter" translate="no">E</div>
          <div class="prep-name">Example 补一个例子</div>
          <p class="prep-hint">用 For example 让抽象想法落地。</p>
        </div>
        <div class="prep-step">
          <div class="prep-letter" translate="no">P</div>
          <div class="prep-name">Point 简短收束</div>
          <p class="prep-hint">用 That way / So 轻轻重申收益。</p>
        </div>
      </section>
    ` : ''}

    <section aria-label="${intro.title}练习卡片">
      <div class="drill-grid">
        ${drills.map(renderDrillCard).join('')}
      </div>
    </section>

    <section class="studio-section" aria-labelledby="mod-coach-title">
      <div class="section-bar">
        <div>
          <h2 id="mod-coach-title" class="section-title">用表达教练打磨你自己的句子</h2>
          <p class="section-sub">点击上方任意练习卡的“送入教练”，或者直接写下你准备说的一句话。</p>
        </div>
      </div>
      <div id="module-coach-mount"></div>
    </section>
  `;

  wireDrillCards(mainEl);
  wireGlobalInlineButtons(mainEl);
  ui.coachContext = cat === 'clarity' ? 'clarity' : 'discussion';
  mountCoachWidget(document.getElementById('module-coach-mount'));
}

function renderDrillCard(drill) {
  const mod = MODULES[drill.cat];
  return `
    <article class="drill-card">
      <div>
        <div class="drill-card-head">
          <span class="badge ${mod.badgeClass}">${mod.name}</span>
          <span class="cue-duration">约 ${numFmt.format(drill.minutes)} 分钟</span>
        </div>
        <h2 class="drill-card-title">${escapeHtml(drill.title)}</h2>
        <p class="drill-card-goal">${escapeHtml(drill.goal)}</p>
        <p class="drill-sample mt-4">“${escapeHtml(drill.sample)}”</p>
      </div>
      <div class="inline-actions">
        <button type="button" class="btn btn-primary btn-sm" data-open-drill="${drill.id}">3 步练习</button>
        <button type="button" class="btn btn-secondary btn-sm" data-speak-text="${escapeHtml(drill.sample)}">听读音</button>
        <button type="button" class="btn btn-ghost btn-sm" data-send-coach="${drill.id}">送入教练</button>
      </div>
    </article>
  `;
}

function wireDrillCards(container) {
  container.querySelectorAll('[data-open-drill]').forEach((btn) => {
    btn.addEventListener('click', () => openDrillModal(btn.dataset.openDrill));
  });
  container.querySelectorAll('[data-send-coach]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const drill = DRILLS.find((d) => d.id === btn.dataset.sendCoach);
      if (!drill) return;
      ui.coachInput = drill.sample;
      ui.coachContext = drill.coachContext || 'discussion';
      ui.coachResult = improveEnglish(ui.coachInput, ui.coachContext);
      setHash('#coach');
    });
  });
}

/* =========================================================
   DISCUSSION VIEW (Drills + Searchable Bilingual Phrase Book)
   ========================================================= */
function renderDiscussion(params) {
  const drills = DRILLS.filter((d) => d.cat === 'discussion');
  if (params.has('cat')) ui.phraseCat = params.get('cat') || '全部';
  if (params.has('q')) ui.phraseSearch = params.get('q') || '';

  const categories = ['全部', '已收藏', '澄清确认', '加入讨论', '表达观点', '礼貌回应', '总结推进'];

  mainEl.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">小组讨论</h1>
        <p class="page-desc">练习自然插话、礼貌提出不同意见、邀请沉默成员发言，并随手收藏高频会议句型。</p>
      </div>
      <span id="discussion-fav-badge" class="badge badge-discussion">已收藏 ${numFmt.format(state.favorites.length)} 条句型</span>
    </div>

    <section aria-label="小组讨论场景练习">
      <div class="drill-grid">
        ${drills.map(renderDrillCard).join('')}
      </div>
    </section>

    <section class="studio-section" aria-labelledby="phrasebook-title">
      <div class="section-bar">
        <div>
          <h2 id="phrasebook-title" class="section-title">常用讨论句型库</h2>
          <p class="section-sub">支持按场景筛选、关键词检索、一键听示范读音与收藏备用。</p>
        </div>
      </div>

      <div class="phrase-controls">
        <div class="filter-pills" role="group" aria-label="按讨论场景筛选句型">
          ${categories.map((cat) => `
            <button
              type="button"
              class="tab-btn"
              data-phrase-cat="${cat}"
              aria-pressed="${ui.phraseCat === cat ? 'true' : 'false'}"
            >${cat}</button>
          `).join('')}
        </div>
        <div class="field field-search-wrap">
          <label for="phrase-search" class="sr-only">搜索英文或中文句型</label>
          <input
            id="phrase-search"
            name="phraseSearch"
            type="search"
            class="input"
            autocomplete="off"
            value="${escapeHtml(ui.phraseSearch)}"
            placeholder="搜索关键词，例如 deadline / outline…"
          >
        </div>
      </div>

      <div id="phrase-list-mount"></div>
    </section>
  `;

  wireDrillCards(mainEl);
  wireGlobalInlineButtons(mainEl);

  const renderPhraseList = () => {
    const favBadge = document.getElementById('discussion-fav-badge');
    if (favBadge) favBadge.textContent = `已收藏 ${numFmt.format(state.favorites.length)} 条句型`;
    const mount = document.getElementById('phrase-list-mount');
    const q = ui.phraseSearch.trim().toLowerCase();
    const filtered = PHRASES.filter((p) => {
      if (ui.phraseCat === '已收藏' && !state.favorites.includes(p.id)) return false;
      if (ui.phraseCat !== '全部' && ui.phraseCat !== '已收藏' && p.cat !== ui.phraseCat) return false;
      if (q && !p.en.toLowerCase().includes(q) && !p.zh.toLowerCase().includes(q)) return false;
      return true;
    });

    if (!filtered.length) {
      mount.innerHTML = `
        <div class="empty-state">
          <p class="empty-state-title">没有找到匹配的句型</p>
          <p class="empty-state-desc">试试清空搜索词，或者点击“全部”浏览所有讨论句型。</p>
          <button type="button" id="reset-phrase-filter" class="btn btn-secondary btn-sm">显示全部句型</button>
        </div>
      `;
      document.getElementById('reset-phrase-filter').addEventListener('click', () => {
        ui.phraseCat = '全部';
        ui.phraseSearch = '';
        setHash('#discussion');
      });
      return;
    }

    mount.innerHTML = `
      <div class="phrase-list">
        ${filtered.map((p) => {
          const fav = state.favorites.includes(p.id);
          return `
            <article class="phrase-row">
              <div>
                <div class="phrase-top">
                  <span class="badge badge-discussion">${escapeHtml(p.cat)}</span>
                  <button
                    type="button"
                    class="star-btn"
                    data-fav-id="${p.id}"
                    aria-pressed="${fav ? 'true' : 'false'}"
                    aria-label="${fav ? '取消收藏这句表达' : '收藏这句表达'}"
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="${fav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                      <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9Z"/>
                    </svg>
                  </button>
                </div>
                <p class="spoken-line mt-3">“${escapeHtml(p.en)}”</p>
                <p class="spoken-zh">${escapeHtml(p.zh)}</p>
              </div>
              <div class="inline-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-speak-text="${escapeHtml(p.en)}">听读音</button>
                <button type="button" class="btn btn-ghost btn-sm" data-copy-text="${escapeHtml(p.en)}">复制英文</button>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;

    wireGlobalInlineButtons(mount);
    mount.querySelectorAll('[data-fav-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.favId;
        if (state.favorites.includes(id)) {
          state.favorites = state.favorites.filter((x) => x !== id);
          showToast('已取消收藏');
        } else {
          state.favorites = [...state.favorites, id];
          showToast('已加入收藏句型');
        }
        persist();
        renderPhraseList();
      });
    });
  };

  renderPhraseList();

  const syncDiscussionUrl = () => {
    const sp = new URLSearchParams();
    if (ui.phraseCat && ui.phraseCat !== '全部') sp.set('cat', ui.phraseCat);
    if (ui.phraseSearch.trim()) sp.set('q', ui.phraseSearch.trim());
    const qs = sp.toString();
    const nextHash = qs ? `#discussion?${qs}` : '#discussion';
    window.history.replaceState(null, '', nextHash);
  };

  mainEl.querySelectorAll('[data-phrase-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.phraseCat = btn.dataset.phraseCat;
      mainEl.querySelectorAll('[data-phrase-cat]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      syncDiscussionUrl();
      renderPhraseList();
    });
  });

  document.getElementById('phrase-search').addEventListener('input', (e) => {
    ui.phraseSearch = e.target.value;
    syncDiscussionUrl();
    renderPhraseList();
  });
}

/* =========================================================
   PRESENTATION STUDIO VIEW
   ========================================================= */
function renderPresentation(params) {
  const drills = DRILLS.filter((d) => d.cat === 'presentation');
  const paramP = params.get('p');
  if (paramP && drills.some((d) => d.id === paramP)) {
    ui.presentationScenario = paramP;
  }
  const activeScenario = drills.find((d) => d.id === ui.presentationScenario) || drills[0];
  ui.presentationTimerLeft = state.draft.duration || 60;
  ui.presentationTimerRunning = false;

  const countWords = (txt) => (txt.trim() ? txt.trim().split(/\s+/).length : 0);
  const initWords = countWords(state.draft.text);
  const initEstSec = initWords ? Math.max(5, Math.round((initWords / 130) * 60)) : 0;

  mainEl.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Presentation 模拟</h1>
        <p class="page-desc">用 1 到 3 分钟完成一次轻量演讲演练：写草稿、开倒计时、可选本机试录回听，再对照 4 条清单复盘。</p>
      </div>
      <span class="badge badge-presentation">录音仅留在当前浏览器内存</span>
    </div>

    <div class="split-layout">
      <section class="panel" aria-labelledby="pres-studio-title">
        <div class="section-bar">
          <h2 id="pres-studio-title" class="section-title">准备你的这一次演讲</h2>
          <span id="pres-word-stats" class="muted tabular-num">${numFmt.format(initWords)} 词，预计 ${numFmt.format(initEstSec)} 秒</span>
        </div>

        <div class="field">
          <label for="pres-topic" class="field-label">演讲主题</label>
          <input id="pres-topic" name="topic" type="text" class="input" autocomplete="off" value="${escapeHtml(state.draft.topic)}" placeholder="例如：我从第一次小组会议中学到的事…">
        </div>

        <div class="outline-bar" aria-label="三段轻量大纲">
          <div class="outline-step">
            <strong>Opening</strong>
            <span>15 秒定主题与意义</span>
          </div>
          <div class="outline-step">
            <strong>Main point</strong>
            <span>1 个核心观点 + 1 个例子</span>
          </div>
          <div class="outline-step">
            <strong>Takeaway</strong>
            <span>1 句收尾与致谢</span>
          </div>
        </div>

        <div class="field">
          <label for="pres-draft" class="field-label">我的演讲草稿（自动保存在本地）</label>
          <textarea id="pres-draft" name="draft" rows="7" class="textarea" autocomplete="off" placeholder="写下你想说的英文草稿，不用追求完美，短句最容易脱口而出…">${escapeHtml(state.draft.text)}</textarea>
        </div>

        <div class="inline-actions">
          <button type="button" id="pres-insert-ref" class="btn btn-secondary btn-sm">插入当前场景参考</button>
          <button type="button" id="pres-send-coach" class="btn btn-secondary btn-sm">送入表达教练润色</button>
          <button type="button" id="pres-speak-draft" class="btn btn-ghost btn-sm">听草稿读音</button>
        </div>

        <div class="daily-line-box">
          <div class="section-bar">
            <p class="field-label">参考示范：${escapeHtml(activeScenario.title)}</p>
            <button type="button" class="text-action" data-speak-text="${escapeHtml(activeScenario.sample)}">听示范读音</button>
          </div>
          <p class="spoken-line">“${escapeHtml(activeScenario.sample)}”</p>
          <p class="spoken-zh">${escapeHtml(activeScenario.sampleZh)}</p>
        </div>
      </section>

      <aside class="rail-stack" aria-label="倒计时、录音与复盘清单">
        <section class="acoustic-console" aria-labelledby="pres-timer-title">
          <div class="console-head">
            <h2 id="pres-timer-title" class="console-status">演讲倒计时</h2>
            <div class="accent-switch" role="group" aria-label="选择演讲时长">
              ${[
                { sec: 60, label: '1 分钟' },
                { sec: 120, label: '2 分钟' },
                { sec: 180, label: '3 分钟' }
              ].map((opt) => `
                <button
                  type="button"
                  class="accent-btn"
                  data-pres-dur="${opt.sec}"
                  aria-pressed="${state.draft.duration === opt.sec ? 'true' : 'false'}"
                >${opt.label}</button>
              `).join('')}
            </div>
          </div>

          <div>
            <div id="pres-timer-display" class="timer-readout" aria-live="off">${formatSeconds(ui.presentationTimerLeft)}</div>
            <p id="pres-timer-hint" class="console-zh">按自己的呼吸节奏开口，说完前不用盯秒表。</p>
          </div>

          <div class="console-btn-group">
            <button type="button" id="pres-timer-toggle" class="btn btn-console btn-sm">开始计时</button>
            <button type="button" id="pres-timer-reset" class="btn btn-console-ghost btn-sm">重置计时</button>
          </div>
        </section>

        <section class="panel" aria-labelledby="pres-rec-title">
          <h2 id="pres-rec-title" class="section-title">本机试录回听（可选）</h2>
          <p class="section-sub">仅调用浏览器麦克风本地录音，不上传任何服务器，离开页面后自动释放。</p>
          <canvas id="rec-meter-canvas" class="meter-canvas mt-3" width="320" height="44" aria-hidden="true"></canvas>
          <div class="inline-actions">
            <button type="button" id="pres-rec-btn" class="btn btn-secondary btn-sm">开始录音</button>
            <a id="pres-rec-download" class="btn btn-ghost btn-sm" hidden>下载音频</a>
          </div>
          <div id="pres-rec-playback" class="mt-3" hidden>
            <audio id="pres-rec-audio" class="audio-player-native" controls></audio>
          </div>
          <p id="pres-rec-status" class="muted mt-3" aria-live="polite"></p>
        </section>

        <section class="panel" aria-labelledby="pres-check-title">
          <h2 id="pres-check-title" class="section-title">演练后自我复盘</h2>
          <div class="checklist">
            ${[
              '开头让听众知道我要讲什么',
              '只聚焦了一个核心观点',
              '用了具体例子说明想法',
              '结束时自然重申了重点'
            ].map((label, idx) => `
              <label class="checklist-item">
                <input type="checkbox" data-pres-check="${idx}" ${ui.presentationChecklist[idx] ? 'checked' : ''}>
                <span>${label}</span>
              </label>
            `).join('')}
          </div>
          <button type="button" id="pres-log-btn" class="btn btn-primary btn-block">记录这次演练</button>
        </section>
      </aside>
    </div>

    <section class="studio-section" aria-labelledby="pres-scenarios-title">
      <div class="section-bar">
        <div>
          <h2 id="pres-scenarios-title" class="section-title">下一次，可以试试这些演练</h2>
          <p class="section-sub">点击“选为当前参考”即可把示范切入上方工作台。</p>
        </div>
      </div>
      <div class="drill-grid">
        ${drills.map((d) => `
          <article class="drill-card">
            <div>
              <div class="drill-card-head">
                <span class="badge badge-presentation">${d.id === activeScenario.id ? '当前参考' : 'Presentation 模拟'}</span>
                <span class="cue-duration">约 ${numFmt.format(d.minutes)} 分钟</span>
              </div>
              <h3 class="drill-card-title">${escapeHtml(d.title)}</h3>
              <p class="drill-card-goal">${escapeHtml(d.goal)}</p>
              <p class="drill-sample mt-4">“${escapeHtml(d.sample)}”</p>
            </div>
            <div class="inline-actions">
              <button type="button" class="btn btn-primary btn-sm" data-select-pres="${d.id}">选为当前参考</button>
              <button type="button" class="btn btn-secondary btn-sm" data-open-drill="${d.id}">3 步指南</button>
            </div>
          </article>
        `).join('')}
      </div>
    </section>
  `;

  wireGlobalInlineButtons(mainEl);
  mainEl.querySelectorAll('[data-open-drill]').forEach((b) => {
    b.addEventListener('click', () => openDrillModal(b.dataset.openDrill));
  });
  mainEl.querySelectorAll('[data-select-pres]').forEach((b) => {
    b.addEventListener('click', () => setHash(`#presentation?p=${b.dataset.selectPres}`));
  });

  // Topic & Draft autosave
  const topicInput = document.getElementById('pres-topic');
  const draftInput = document.getElementById('pres-draft');
  const wordStatsEl = document.getElementById('pres-word-stats');

  const syncWordStats = () => {
    const w = countWords(draftInput.value);
    const estSec = w ? Math.max(5, Math.round((w / 130) * 60)) : 0;
    wordStatsEl.textContent = `${numFmt.format(w)} 词，预计 ${numFmt.format(estSec)} 秒`;
  };

  topicInput.addEventListener('input', () => {
    state.draft.topic = topicInput.value;
    persist();
  });

  draftInput.addEventListener('input', () => {
    state.draft.text = draftInput.value;
    syncWordStats();
    persist();
  });

  document.getElementById('pres-insert-ref').addEventListener('click', () => {
    const existing = draftInput.value.trim();
    draftInput.value = existing ? `${existing}\n\n${activeScenario.sample}` : activeScenario.sample;
    state.draft.text = draftInput.value;
    syncWordStats();
    persist();
    showToast('已插入参考开场句');
  });

  document.getElementById('pres-send-coach').addEventListener('click', () => {
    const text = draftInput.value.trim() || activeScenario.sample;
    ui.coachInput = text;
    ui.coachContext = 'presentation';
    ui.coachResult = improveEnglish(text, 'presentation');
    setHash('#coach');
  });

  document.getElementById('pres-speak-draft').addEventListener('click', () => {
    const text = draftInput.value.trim() || activeScenario.sample;
    speakText(text, { accentId: state.accent, rate: 0.95 });
  });

  // Countdown timer
  let timerInterval = null;
  const timerDisplay = document.getElementById('pres-timer-display');
  const timerHint = document.getElementById('pres-timer-hint');
  const timerToggleBtn = document.getElementById('pres-timer-toggle');

  const stopTimer = () => {
    if (timerInterval) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
    ui.presentationTimerRunning = false;
    timerToggleBtn.textContent = '开始计时';
  };

  timerToggleBtn.addEventListener('click', () => {
    if (ui.presentationTimerRunning) {
      stopTimer();
      timerHint.textContent = '已暂停。调整一下呼吸，随时可以继续。';
      return;
    }
    if (ui.presentationTimerLeft <= 0) {
      ui.presentationTimerLeft = state.draft.duration || 60;
      timerDisplay.textContent = formatSeconds(ui.presentationTimerLeft);
    }
    ui.presentationTimerRunning = true;
    timerToggleBtn.textContent = '暂停计时';
    timerHint.textContent = '正在计时——保持自然语速，不用赶。';
    timerInterval = window.setInterval(() => {
      ui.presentationTimerLeft -= 1;
      timerDisplay.textContent = formatSeconds(Math.max(0, ui.presentationTimerLeft));
      if (ui.presentationTimerLeft <= 0) {
        stopTimer();
        timerHint.textContent = '时间到！你刚刚完成了一次完整演练，干得漂亮。';
        showToast('演讲倒计时结束！');
      }
    }, 1000);
  });

  document.getElementById('pres-timer-reset').addEventListener('click', () => {
    stopTimer();
    ui.presentationTimerLeft = state.draft.duration || 60;
    timerDisplay.textContent = formatSeconds(ui.presentationTimerLeft);
    timerHint.textContent = '已重置计时，准备好就点击开始。';
  });

  mainEl.querySelectorAll('[data-pres-dur]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopTimer();
      state.draft.duration = Number(btn.dataset.presDur) || 60;
      ui.presentationTimerLeft = state.draft.duration;
      persist();
      timerDisplay.textContent = formatSeconds(ui.presentationTimerLeft);
      mainEl.querySelectorAll('[data-pres-dur]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
    });
  });

  // MediaRecorder + Web Audio level meter
  let mediaRecorder = null;
  let mediaStream = null;
  let audioCtx = null;
  let meterRaf = null;
  const chunks = [];
  const recBtn = document.getElementById('pres-rec-btn');
  const recDownload = document.getElementById('pres-rec-download');
  const recPlayback = document.getElementById('pres-rec-playback');
  const recAudio = document.getElementById('pres-rec-audio');
  const recStatus = document.getElementById('pres-rec-status');
  const meterCanvas = document.getElementById('rec-meter-canvas');
  const meterCtx = meterCanvas.getContext('2d');

  const clearMeter = () => {
    if (meterRaf) {
      window.cancelAnimationFrame(meterRaf);
      meterRaf = null;
    }
    meterCtx.clearRect(0, 0, meterCanvas.width, meterCanvas.height);
    meterCtx.fillStyle = '#d7dfda';
    const bars = 28;
    const gap = 4;
    const bw = (meterCanvas.width - gap * (bars + 1)) / bars;
    for (let i = 0; i < bars; i += 1) {
      meterCtx.fillRect(gap + i * (bw + gap), 19, bw, 6);
    }
  };
  clearMeter();

  const stopRecordingTracks = () => {
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
    clearMeter();
  };

  const revokeOldRecording = () => {
    if (ui.recordingUrl) {
      URL.revokeObjectURL(ui.recordingUrl);
      ui.recordingUrl = null;
    }
  };

  recBtn.addEventListener('click', async () => {
    if (ui.isRecording && mediaRecorder) {
      mediaRecorder.stop();
      ui.isRecording = false;
      recBtn.textContent = '重新录音';
      recStatus.textContent = '正在生成本机试听音频…';
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof window.MediaRecorder === 'undefined') {
      recStatus.textContent = '当前浏览器不支持录音接口，建议使用最新版 Chrome、Edge 或 Safari。';
      return;
    }

    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      ui.recordingExt = mimeType.includes('mp4') ? 'm4a' : 'webm';
      chunks.length = 0;
      mediaRecorder = mimeType ? new MediaRecorder(mediaStream, { mimeType }) : new MediaRecorder(mediaStream);

      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      mediaRecorder.onstop = () => {
        stopRecordingTracks();
        revokeOldRecording();
        const blob = new Blob(chunks, { type: mimeType || 'audio/webm' });
        ui.recordingUrl = URL.createObjectURL(blob);
        recAudio.src = ui.recordingUrl;
        recPlayback.hidden = false;
        recDownload.href = ui.recordingUrl;
        recDownload.download = `speakwell-${localDateKey(new Date())}.${ui.recordingExt}`;
        recDownload.hidden = false;
        recStatus.textContent = '录音已完成，可以点击回听或下载保存。';
      };

      // Live audio level meter (honors reduced motion)
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reducedMotion && (window.AudioContext || window.webkitAudioContext)) {
        const AC = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AC();
        const source = audioCtx.createMediaStreamSource(mediaStream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        const draw = () => {
          analyser.getByteFrequencyData(data);
          meterCtx.clearRect(0, 0, meterCanvas.width, meterCanvas.height);
          const bars = 28;
          const gap = 4;
          const bw = (meterCanvas.width - gap * (bars + 1)) / bars;
          for (let i = 0; i < bars; i += 1) {
            const val = data[i % data.length] / 255;
            const h = Math.max(4, val * (meterCanvas.height - 8));
            const y = (meterCanvas.height - h) / 2;
            meterCtx.fillStyle = val > 0.55 ? '#d4872c' : '#144b3e';
            meterCtx.fillRect(gap + i * (bw + gap), y, bw, h);
          }
          meterRaf = window.requestAnimationFrame(draw);
        };
        draw();
      }

      mediaRecorder.start();
      ui.isRecording = true;
      recBtn.textContent = '停止录音';
      recStatus.textContent = '正在本机录音… 说完后点击“停止录音”。';
    } catch {
      stopRecordingTracks();
      recStatus.textContent = '未能获取麦克风权限。请在浏览器地址栏允许麦克风访问后重试。';
    }
  });

  // Checklist & Log
  mainEl.querySelectorAll('[data-pres-check]').forEach((cb) => {
    cb.addEventListener('change', () => {
      ui.presentationChecklist[Number(cb.dataset.presCheck)] = cb.checked;
    });
  });

  document.getElementById('pres-log-btn').addEventListener('click', () => {
    const checkedCount = ui.presentationChecklist.filter(Boolean).length;
    openRecordModal({
      title: `Presentation 模拟：${state.draft.topic.trim() || activeScenario.title}`,
      cat: 'presentation',
      minutes: Math.max(2, Math.round((state.draft.duration || 60) / 60) + 2),
      taskId: activeScenario.id,
      notes: `完成 ${checkedCount}/4 项自查清单。`
    });
  });

  currentCleanup = () => {
    stopTimer();
    if (ui.isRecording && mediaRecorder && mediaRecorder.state !== 'inactive') {
      try { mediaRecorder.stop(); } catch { /* noop */ }
    }
    ui.isRecording = false;
    stopRecordingTracks();
    revokeOldRecording();
  };
}

function formatSeconds(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

/* =========================================================
   EXPRESSION COACH VIEW & REUSABLE WIDGET
   ========================================================= */
function renderCoachPage() {
  mainEl.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">表达教练</h1>
        <p class="page-desc">内置 30+ 条常见表达优化规则与结构诊断，纯本地即时运行，帮你把略显犹豫的中式句式改成干脆自然的会议英语。</p>
      </div>
      <span class="badge badge-clarity">零账号本地即时润色</span>
    </div>
    <div id="coach-page-mount"></div>
  `;
  mountCoachWidget(document.getElementById('coach-page-mount'));
}

function mountCoachWidget(container) {
  if (!container) return;

  container.innerHTML = `
    <div class="panel">
      <div class="coach-grid">
        <div>
          <div class="coach-toolbar">
            <div class="field coach-select-wrap">
              <label for="coach-context" class="field-label">使用场景</label>
              <select id="coach-context" name="coachContext" class="select">
                <option value="discussion" ${ui.coachContext === 'discussion' ? 'selected' : ''}>小组讨论</option>
                <option value="clarity" ${ui.coachContext === 'clarity' ? 'selected' : ''}>陈述观点</option>
                <option value="presentation" ${ui.coachContext === 'presentation' ? 'selected' : ''}>演讲表达</option>
              </select>
            </div>
            <div class="coach-sample-wrap">
              <button type="button" id="coach-sample-btn" class="btn btn-secondary btn-sm">填入例句试试</button>
            </div>
          </div>

          <div class="field">
            <label for="coach-input" class="field-label">写下你打算说的一句英文</label>
            <textarea
              id="coach-input"
              name="coachInput"
              rows="5"
              class="textarea"
              autocomplete="off"
              placeholder="例如：I think maybe we can make a plan first because it can help us to work more better together…"
            >${escapeHtml(ui.coachInput)}</textarea>
          </div>

          <div class="inline-actions">
            <button type="button" id="coach-run-btn" class="btn btn-primary">润色我的表达</button>
            <button type="button" id="coach-clear-btn" class="btn btn-ghost btn-sm">清空</button>
          </div>
        </div>

        <div class="coach-result-box" id="coach-result-area" aria-live="polite"></div>
      </div>
    </div>
  `;

  const inputEl = container.querySelector('#coach-input');
  const contextEl = container.querySelector('#coach-context');
  const resultArea = container.querySelector('#coach-result-area');

  const renderResult = () => {
    const res = ui.coachResult;
    if (!res) {
      resultArea.innerHTML = `
        <p class="field-label">润色结果会显示在这里</p>
        <p class="muted mt-3">在左侧输入你的英文草稿，或点击“填入例句试试”，即可看到更自然的说法、逐词改动对照与可直接套用的句式骨架。</p>
      `;
      return;
    }

    const diffHtml = res.diff
      .map((part) => {
        if (part.type === 'del') return `<del class="diff-del">${escapeHtml(part.text)}</del>`;
        if (part.type === 'add') return `<ins class="diff-add">${escapeHtml(part.text)}</ins>`;
        return escapeHtml(part.text);
      })
      .join(' ');

    resultArea.innerHTML = `
      <p class="field-label">更自然的版本（${numFmt.format(res.wordCount)} 词）</p>
      <p class="coach-polished mt-3">${escapeHtml(res.polished)}</p>

      ${res.changed ? `
        <div class="diff-strip" aria-label="逐词修改对比">
          ${diffHtml}
        </div>
      ` : ''}

      <ul class="coach-tips">
        ${res.tips.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}
      </ul>

      <div class="frame-box">
        <div class="frame-label">${escapeHtml(res.frame.label)}</div>
        <div class="frame-text">${escapeHtml(res.frame.template)}</div>
      </div>

      <div class="inline-actions">
        <button type="button" class="btn btn-secondary btn-sm" data-speak-text="${escapeHtml(res.polished)}">听润色后读音</button>
        <button type="button" class="btn btn-secondary btn-sm" data-copy-text="${escapeHtml(res.polished)}">复制英文</button>
        <button type="button" id="coach-log-btn" class="btn btn-ghost btn-sm">记录这次练习</button>
      </div>
    `;

    wireGlobalInlineButtons(resultArea);
    resultArea.querySelector('#coach-log-btn')?.addEventListener('click', () => {
      openRecordModal({
        title: '表达教练：打磨自己的会议英文',
        cat: ui.coachContext === 'presentation' ? 'presentation' : ui.coachContext === 'clarity' ? 'clarity' : 'discussion',
        minutes: 3,
        notes: `优化后：${res.polished}`
      });
    });
  };

  renderResult();

  const runCoach = () => {
    ui.coachInput = inputEl.value;
    ui.coachContext = contextEl.value;
    if (!ui.coachInput.trim()) {
      ui.coachResult = null;
      renderResult();
      inputEl.focus();
      showToast('先写一句英文，或者点“填入例句试试”。');
      return;
    }
    ui.coachResult = improveEnglish(ui.coachInput, ui.coachContext);
    renderResult();
  };

  container.querySelector('#coach-run-btn').addEventListener('click', runCoach);
  container.querySelector('#coach-sample-btn').addEventListener('click', () => {
    inputEl.value = SAMPLE_COACH_SENTENCE;
    runCoach();
  });
  container.querySelector('#coach-clear-btn').addEventListener('click', () => {
    inputEl.value = '';
    ui.coachInput = '';
    ui.coachResult = null;
    renderResult();
    inputEl.focus();
  });
  contextEl.addEventListener('change', () => {
    ui.coachContext = contextEl.value;
    if (inputEl.value.trim()) runCoach();
  });
}

/* =========================================================
   RECORDS & PROGRESS VIEW (4 Sub-tabs)
   ========================================================= */
function renderRecords(activeTab) {
  const validTabs = ['history', 'progress', 'issues', 'faq'];
  const tab = validTabs.includes(activeTab) ? activeTab : 'history';
  const stats = computeStats(state);

  mainEl.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">进度与记录</h1>
        <p class="page-desc">回顾你的每一次开口积累、模块进度与待加强重点，并可随时导出或导入本地 JSON 备份。</p>
      </div>
      <div class="inline-actions actions-flush">
        <button type="button" id="export-backup-btn" class="btn btn-secondary btn-sm">导出备份</button>
        <label class="btn btn-secondary btn-sm" for="import-backup-input">
          导入备份
          <input id="import-backup-input" type="file" accept="application/json,.json" class="sr-only">
        </label>
      </div>
    </div>

    <nav class="scenario-tabs" aria-label="记录视图切换">
      <a href="#records/history" class="tab-btn"${tab === 'history' ? ' aria-current="page"' : ''}>练习记录（${numFmt.format(state.records.length)}）</a>
      <a href="#records/progress" class="tab-btn"${tab === 'progress' ? ' aria-current="page"' : ''}>完成进度</a>
      <a href="#records/issues" class="tab-btn"${tab === 'issues' ? ' aria-current="page"' : ''}>待加强内容</a>
      <a href="#records/faq" class="tab-btn"${tab === 'faq' ? ' aria-current="page"' : ''}>常见问题</a>
    </nav>

    <div id="records-tab-body"></div>
  `;

  document.getElementById('export-backup-btn').addEventListener('click', () => {
    exportBackup(state);
    showToast('已导出本地 JSON 备份');
  });

  document.getElementById('import-backup-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { nextState, added } = await parseAndMergeBackup(file, state);
      state = nextState;
      persist();
      showToast(`导入成功，新增合并 ${numFmt.format(added)} 条记录`);
      renderRecords(tab);
    } catch (err) {
      showToast(err.message || '导入失败，请确认文件格式');
    } finally {
      e.target.value = '';
    }
  });

  const body = document.getElementById('records-tab-body');

  if (tab === 'history') {
    if (!state.records.length) {
      body.innerHTML = `
        <div class="empty-state">
          <h2 class="empty-state-title">还没有练习记录</h2>
          <p class="empty-state-desc">完成一次听力跟读、观点练习或 1 分钟演讲后记下一笔，慢慢就能看见自己的变化。</p>
          <button type="button" id="empty-add-record" class="btn btn-primary">记录第一次练习</button>
        </div>
      `;
      document.getElementById('empty-add-record').addEventListener('click', () => openRecordModal());
      return;
    }

    body.innerHTML = `
      <div class="panel">
        <div class="records-list">
          ${state.records.map((rec) => {
            const mod = MODULES[rec.cat] || MODULES.confidence;
            return `
              <article class="record-item">
                <div>
                  <div class="record-meta">
                    <span class="badge ${mod.badgeClass}">${mod.name}</span>
                    <time datetime="${escapeHtml(rec.at)}">${escapeHtml(dateTimeFmt.format(new Date(rec.at)))}</time>
                    <span class="tabular-num">${numFmt.format(rec.minutes)} 分钟</span>
                    <span class="tabular-num">自信度 ${numFmt.format(rec.confidence)} / 5</span>
                  </div>
                  <h2 class="record-title">${escapeHtml(rec.title)}</h2>
                  ${rec.notes ? `<p class="record-notes">${escapeHtml(rec.notes)}</p>` : ''}
                  ${rec.issues.length ? `
                    <div class="inline-actions actions-tight">
                      ${rec.issues.map((iss) => `<span class="badge">${escapeHtml(iss)}</span>`).join('')}
                    </div>
                  ` : ''}
                </div>
                <button type="button" class="btn btn-ghost btn-sm" data-delete-record="${escapeHtml(rec.id)}">删除</button>
              </article>
            `;
          }).join('')}
        </div>
      </div>
    `;

    body.querySelectorAll('[data-delete-record]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.pendingDeleteId = btn.dataset.deleteRecord;
        confirmDialog.showModal();
      });
    });
  } else if (tab === 'progress') {
    const maxMin = Math.max(15, ...stats.last7.map((d) => d.minutes));
    const lowestMod = Object.values(MODULES).reduce((min, m) => {
      const c = stats.moduleCounts[m.id].size;
      return c < stats.moduleCounts[min.id].size ? m : min;
    }, MODULES.listening);

    body.innerHTML = `
      <div class="split-layout">
        <div class="rail-stack">
          <section class="panel" aria-labelledby="chart-7d-title">
            <h2 id="chart-7d-title" class="section-title">最近 7 天练习时长</h2>
            <p class="section-sub">单位：分钟</p>
            <div class="chart-bars" role="list" aria-label="最近 7 天每日练习分钟数">
              ${stats.last7.map((d) => {
                const hPct = d.minutes ? Math.max(8, Math.round((d.minutes / maxMin) * 100)) : 2;
                return `
                  <div class="chart-col" role="listitem" title="${d.fullLabel}：${d.minutes} 分钟">
                    <span class="chart-val">${numFmt.format(d.minutes)}</span>
                    <div class="chart-bar-wrap">
                      <div class="chart-bar-fill" style="height: ${hPct}%"></div>
                    </div>
                    <span class="chart-day">${d.label}</span>
                  </div>
                `;
              }).join('')}
            </div>
          </section>

          <section class="panel" aria-labelledby="mod-progress-title">
            <h2 id="mod-progress-title" class="section-title">五大模块完成进度</h2>
            <div class="module-bars">
              ${Object.values(MODULES).map((m) => {
                const done = Math.min(m.target, stats.moduleCounts[m.id].size);
                const pct = Math.round((done / m.target) * 100);
                return `
                  <div>
                    <div class="progress-meta">
                      <span>${m.name}</span>
                      <span>${numFmt.format(done)} / ${numFmt.format(m.target)}</span>
                    </div>
                    <div class="progress-track">
                      <div class="progress-fill" style="transform: scaleX(${pct / 100})"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </section>
        </div>

        <aside class="rail-stack">
          <section class="panel">
            <div class="section-bar">
              <h2 class="section-title">本周的小目标</h2>
              <button type="button" id="prog-edit-goal" class="text-action">调整</button>
            </div>
            <p class="muted">当前目标：每周练习 ${numFmt.format(state.goal)} 天，本周已完成 ${numFmt.format(stats.weekDoneCount)} 天。</p>
          </section>

          <section class="panel panel-quiet">
            <h2 class="section-title">下一步的小建议</h2>
            <p class="muted mt-3">目前练习最少的是「${lowestMod.name}」，花 3 到 4 分钟做一个小练习就能补齐节奏。</p>
            <div class="inline-actions">
              <a href="#${lowestMod.id}" class="btn btn-primary btn-sm">去练「${lowestMod.name}」</a>
            </div>
          </section>
        </aside>
      </div>
    `;

    document.getElementById('prog-edit-goal').addEventListener('click', openGoalModal);
  } else if (tab === 'issues') {
    const issueFreq = new Map();
    for (const r of state.records) {
      for (const iss of r.issues) {
        issueFreq.set(iss, (issueFreq.get(iss) || 0) + 1);
      }
    }
    const loggedIssues = [...issueFreq.entries()].sort((a, b) => b[1] - a[1]);

    body.innerHTML = `
      <div class="split-layout">
        <section class="panel" aria-labelledby="starter-issues-title">
          <h2 id="starter-issues-title" class="section-title">起步阶段的三个重点</h2>
          <div class="records-list mt-4">
            ${STARTER_ISSUES.map((iss) => {
              const resolved = state.resolved.includes(iss.id);
              return `
                <div class="record-item">
                  <div>
                    <h3 class="record-title">${escapeHtml(iss.title)} ${resolved ? '<span class="badge badge-discussion">已改善</span>' : ''}</h3>
                    <p class="record-notes">${escapeHtml(iss.desc)}</p>
                    <div class="inline-actions">
                      <a href="${iss.route}" class="btn btn-secondary btn-sm">专项练习</a>
                      <button type="button" class="btn btn-ghost btn-sm" data-toggle-resolved="${iss.id}" aria-pressed="${resolved ? 'true' : 'false'}">
                        ${resolved ? '重新标为待加强' : '标记已改善'}
                      </button>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <section class="panel" aria-labelledby="logged-issues-title">
          <h2 id="logged-issues-title" class="section-title">从记录里发现的重点</h2>
          ${loggedIssues.length ? `
            <div class="module-bars">
              ${loggedIssues.map(([name, count]) => `
                <div>
                  <div class="progress-meta">
                    <span>${escapeHtml(name)}</span>
                    <span>提及 ${numFmt.format(count)} 次</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" style="transform: scaleX(${Math.min(1, count * 0.2)})"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : `
            <p class="muted mt-3">当你记录练习时勾选“下次想多关注”的标签，这里会自动汇总你最需要打磨的方向。</p>
          `}
        </section>
      </div>
    `;

    body.querySelectorAll('[data-toggle-resolved]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggleResolved;
        if (state.resolved.includes(id)) {
          state.resolved = state.resolved.filter((x) => x !== id);
        } else {
          state.resolved = [...state.resolved, id];
        }
        persist();
        renderRecords('issues');
      });
    });
  } else {
    body.innerHTML = `
      <section class="panel" aria-label="常见问题解答">
        <div class="faq-list">
          ${FAQS.map((item, idx) => `
            <details class="faq-item" ${idx === 0 || idx === FAQS.length - 1 ? 'open' : ''}>
              <summary>${escapeHtml(item.q)}</summary>
              <p class="faq-answer">${escapeHtml(item.a)}</p>
            </details>
          `).join('')}
        </div>
      </section>
    `;
  }
}

/* =========================================================
   MODALS & GLOBAL EVENT WIRING
   ========================================================= */
function openDrillModal(drillId) {
  const drill = DRILLS.find((d) => d.id === drillId);
  if (!drill) return;
  ui.activeDrillId = drill.id;

  const mod = MODULES[drill.cat];
  const badge = document.getElementById('drill-dialog-badge');
  badge.className = `badge ${mod.badgeClass}`;
  badge.textContent = `${mod.name}（约 ${numFmt.format(drill.minutes)} 分钟）`;

  document.getElementById('drill-dialog-title').textContent = drill.title;

  const body = document.getElementById('drill-dialog-body');
  body.innerHTML = `
    <p class="muted">${escapeHtml(drill.goal)}</p>
    <div class="drill-sample mt-4">
      <p>“${escapeHtml(drill.sample)}”</p>
      <p class="spoken-zh">${escapeHtml(drill.sampleZh)}</p>
      <div class="inline-actions">
        <button type="button" class="btn btn-secondary btn-sm" data-speak-text="${escapeHtml(drill.sample)}">听示范读音</button>
        <button type="button" class="btn btn-ghost btn-sm" data-copy-text="${escapeHtml(drill.sample)}">复制示范句</button>
      </div>
    </div>
    <ol class="dialog-steps">
      ${drill.steps.map((step, i) => `
        <li class="dialog-step">
          <span class="dialog-step-num">${i + 1}</span>
          <span>${escapeHtml(step)}</span>
        </li>
      `).join('')}
    </ol>
  `;
  wireGlobalInlineButtons(body);
  drillDialog.showModal();
}

function openRecordModal(prefill = {}) {
  const form = document.getElementById('record-form');
  form.reset();
  document.getElementById('rec-title-error').hidden = true;
  document.getElementById('rec-minutes-error').hidden = true;

  document.getElementById('rec-title').value = prefill.title || '';
  document.getElementById('rec-cat').value = prefill.cat || 'confidence';
  document.getElementById('rec-minutes').value = prefill.minutes || 5;
  document.getElementById('rec-confidence').value = prefill.confidence || 3;
  document.getElementById('rec-confidence-out').textContent = `${prefill.confidence || 3} / 5`;
  document.getElementById('rec-notes').value = prefill.notes || '';
  document.getElementById('rec-task-id').value = prefill.taskId || '';

  ui.recordFormDirty = Boolean(prefill.title || prefill.notes);
  recordDialog.showModal();
}

function openGoalModal() {
  document.getElementById('goal-days-select').value = String(state.goal);
  goalDialog.showModal();
}

function wireGlobalInlineButtons(root) {
  root.querySelectorAll('[data-speak-text]').forEach((btn) => {
    btn.addEventListener('click', () => {
      speakText(btn.dataset.speakText, { accentId: state.accent, rate: 0.95 });
    });
  });
  root.querySelectorAll('[data-copy-text]').forEach((btn) => {
    btn.addEventListener('click', () => copyText(btn.dataset.copyText));
  });
}

function initGlobalListeners() {
  const today = new Date();
  topbarDate.textContent = topbarDateFmt.format(today);
  topbarDate.setAttribute('datetime', localDateKey(today));
  updateStoragePill();

  // Mobile nav
  openNavBtn.addEventListener('click', openMobileNav);
  closeNavBtn.addEventListener('click', closeMobileNav);
  backdropEl.addEventListener('click', closeMobileNav);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && railEl.classList.contains('is-open')) {
      closeMobileNav();
      openNavBtn.focus();
    }
  });

  // Topbar record button
  document.getElementById('open-record-modal-btn').addEventListener('click', () => openRecordModal());

  // Random drill button in sidebar
  document.getElementById('random-drill-btn').addEventListener('click', () => {
    closeMobileNav();
    const pick = DRILLS[Math.floor(Math.random() * DRILLS.length)];
    openDrillModal(pick.id);
  });

  // Close buttons & backdrop clicks on all dialogs
  document.querySelectorAll('dialog.studio-dialog').forEach((dlg) => {
    dlg.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => dlg.close());
    });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', () => {
      stopSpeaking();
      if (dlg === recordDialog) ui.recordFormDirty = false;
    });
  });

  // Drill dialog actions
  document.getElementById('drill-send-coach-btn').addEventListener('click', () => {
    const drill = DRILLS.find((d) => d.id === ui.activeDrillId);
    drillDialog.close();
    if (!drill) return;
    ui.coachInput = drill.sample;
    ui.coachContext = drill.coachContext || 'discussion';
    ui.coachResult = improveEnglish(drill.sample, ui.coachContext);
    setHash('#coach');
  });

  document.getElementById('drill-complete-btn').addEventListener('click', () => {
    const drill = DRILLS.find((d) => d.id === ui.activeDrillId);
    drillDialog.close();
    if (!drill) return;
    openRecordModal({
      title: drill.title,
      cat: drill.cat,
      minutes: drill.minutes,
      taskId: drill.id
    });
  });

  // Record form slider & validation
  const recForm = document.getElementById('record-form');
  const confRange = document.getElementById('rec-confidence');
  const confOut = document.getElementById('rec-confidence-out');
  confRange.addEventListener('input', () => {
    confOut.textContent = `${confRange.value} / 5`;
  });
  recForm.addEventListener('input', () => {
    ui.recordFormDirty = true;
  });

  recForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const titleEl = document.getElementById('rec-title');
    const minEl = document.getElementById('rec-minutes');
    const titleErr = document.getElementById('rec-title-error');
    const minErr = document.getElementById('rec-minutes-error');

    const title = titleEl.value.trim();
    const minutes = Number(minEl.value);
    let firstInvalid = null;

    if (!title) {
      titleErr.textContent = '请先填写本次练习内容，例如“跟读会议收尾句型”。';
      titleErr.hidden = false;
      firstInvalid = titleEl;
    } else {
      titleErr.hidden = true;
    }

    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 180) {
      minErr.textContent = '请填写 1 到 180 之间的整数分钟。';
      minErr.hidden = false;
      if (!firstInvalid) firstInvalid = minEl;
    } else {
      minErr.hidden = true;
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const issues = [...recForm.querySelectorAll('input[name="issues"]:checked')].map((el) => el.value);
    const newRecord = {
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      cat: document.getElementById('rec-cat').value,
      minutes: Math.round(minutes),
      confidence: Number(confRange.value) || 3,
      issues,
      notes: document.getElementById('rec-notes').value.trim(),
      taskId: document.getElementById('rec-task-id').value.trim(),
      at: new Date().toISOString()
    };

    state.records = [newRecord, ...state.records];
    persist();
    ui.recordFormDirty = false;
    recordDialog.close();
    showToast('已保存这条练习记录');
    renderCurrentRoute();
  });

  // Goal form
  document.getElementById('goal-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = Number(document.getElementById('goal-days-select').value);
    if (val >= 2 && val <= 7) {
      state.goal = val;
      persist();
      goalDialog.close();
      showToast(`本周目标已更新为每周 ${numFmt.format(val)} 天`);
      renderCurrentRoute();
    }
  });

  // Delete confirm
  document.getElementById('confirm-dialog-ok').addEventListener('click', () => {
    if (ui.pendingDeleteId) {
      state.records = state.records.filter((r) => r.id !== ui.pendingDeleteId);
      ui.pendingDeleteId = null;
      persist();
      confirmDialog.close();
      showToast('已删除该条练习记录');
      renderCurrentRoute();
    }
  });

  // Unsaved warning when recording or editing unsaved log modal
  window.addEventListener('beforeunload', (e) => {
    if (ui.isRecording || (recordDialog.open && ui.recordFormDirty)) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  window.addEventListener('hashchange', renderCurrentRoute);
}

initGlobalListeners();
renderCurrentRoute();
