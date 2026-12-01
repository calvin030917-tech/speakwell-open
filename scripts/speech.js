// Multi-accent browser Web Speech synthesis with graceful fallback

import { ACCENTS } from './data.js';

let cachedVoices = [];
let activeSessionId = 0;
let fallbackTimer = null;

function refreshVoices() {
  if (!('speechSynthesis' in window)) return [];
  cachedVoices = window.speechSynthesis.getVoices() || [];
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
}

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function pickVoice(accentId = 'india') {
  const accent = ACCENTS[accentId] || ACCENTS.india;
  const voices = cachedVoices.length ? cachedVoices : refreshVoices();
  if (!voices.length) return { voice: null, exact: false, label: `${accent.label}（系统默认英文语音）` };

  const targetLang = accent.lang.toLowerCase();

  // 1. Preferred voice name hint + matching lang
  for (const hint of accent.voiceHints) {
    const lowerHint = hint.toLowerCase();
    const matched = voices.find(
      (v) => v.name.toLowerCase().includes(lowerHint) && v.lang.toLowerCase().startsWith('en')
    );
    if (matched) {
      return { voice: matched, exact: true, label: `${matched.name}（${matched.lang}）` };
    }
  }

  // 2. Exact locale match (e.g. en-IN, en-GB, en-US)
  const localeMatch = voices.find((v) => v.lang.toLowerCase() === targetLang);
  if (localeMatch) {
    return { voice: localeMatch, exact: true, label: `${localeMatch.name}（${localeMatch.lang}）` };
  }

  // 3. Any English voice fallback
  const anyEn = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  if (anyEn) {
    return {
      voice: anyEn,
      exact: false,
      label: `${anyEn.name}（当前浏览器未安装 ${accent.lang} 语音包，已自动回退）`
    };
  }

  return { voice: null, exact: false, label: '浏览器默认语音' };
}

export function stopSpeaking() {
  activeSessionId += 1;
  if (fallbackTimer) {
    window.clearTimeout(fallbackTimer);
    fallbackTimer = null;
  }
  if (isSpeechSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors in restricted environments
    }
  }
}

export function speakText(text, { accentId = 'american', rate = 1, onStart, onEnd } = {}) {
  stopSpeaking();
  const sessionId = activeSessionId;
  const cleaned = String(text || '').trim();
  if (!cleaned) return;

  if (!isSpeechSupported()) {
    onStart?.();
    fallbackTimer = window.setTimeout(() => {
      if (sessionId === activeSessionId) onEnd?.();
    }, Math.max(1500, cleaned.split(/\s+/).length * 420 / rate));
    return;
  }

  const accent = ACCENTS[accentId] || ACCENTS.american;
  const picked = pickVoice(accentId);
  const utter = new SpeechSynthesisUtterance(cleaned);
  utter.lang = picked.voice ? picked.voice.lang : accent.lang;
  if (picked.voice) utter.voice = picked.voice;
  utter.rate = rate;
  utter.pitch = 1;

  utter.onstart = () => {
    if (sessionId === activeSessionId) onStart?.(picked);
  };
  utter.onend = () => {
    if (sessionId === activeSessionId) onEnd?.();
  };
  utter.onerror = () => {
    if (sessionId === activeSessionId) onEnd?.();
  };

  onStart?.(picked);
  window.speechSynthesis.speak(utter);
}

export function speakSequence(sentences, {
  accentId = 'india',
  rate = 1,
  startIndex = 0,
  onSentence,
  onEnd
} = {}) {
  stopSpeaking();
  const sessionId = activeSessionId;
  const list = Array.isArray(sentences) ? sentences : [];
  if (!list.length) {
    onEnd?.();
    return;
  }

  const accent = ACCENTS[accentId] || ACCENTS.india;
  const picked = pickVoice(accentId);

  const playAt = (idx) => {
    if (sessionId !== activeSessionId) return;
    if (idx >= list.length) {
      onEnd?.();
      return;
    }

    onSentence?.(idx, picked);
    const sentenceText = typeof list[idx] === 'string' ? list[idx] : list[idx].en;

    if (!isSpeechSupported()) {
      const ms = Math.max(1800, (sentenceText.split(/\s+/).length * 460) / rate);
      fallbackTimer = window.setTimeout(() => playAt(idx + 1), ms);
      return;
    }

    const utter = new SpeechSynthesisUtterance(sentenceText);
    utter.lang = picked.voice ? picked.voice.lang : accent.lang;
    if (picked.voice) utter.voice = picked.voice;
    utter.rate = rate;
    utter.pitch = 1;

    let advanced = false;
    const next = () => {
      if (advanced || sessionId !== activeSessionId) return;
      advanced = true;
      playAt(idx + 1);
    };

    utter.onend = next;
    utter.onerror = next;

    window.speechSynthesis.speak(utter);
  };

  playAt(Math.max(0, Math.min(startIndex, list.length - 1)));
}
