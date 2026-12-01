// Deterministic, offline Expression Coach for Chinese-speaking English learners

const RULES = [
  [/\bi think maybe we (?:can|could)\b/gi, 'I suggest we', '把犹豫的 “I think maybe we can” 改为直接自然的 “I suggest we”'],
  [/\bmaybe i think\b/gi, 'I think', '精简重复缓冲词 “maybe I think”'],
  [/\bi am agree\b/gi, 'I agree', 'agree 是动词，直接说 “I agree”'],
  [/\bi am not agree\b/gi, 'I don’t agree', '否定 agree 用 “I don’t agree”'],
  [/\bmore better\b/gi, 'better', '去掉重复比较级 “more better” → “better”'],
  [/\bmore easier\b/gi, 'easier', '去掉重复比较级 “more easier” → “easier”'],
  [/\bmore faster\b/gi, 'faster', '去掉重复比较级 “more faster” → “faster”'],
  [/\bdiscuss (?:about|on)\b/gi, 'discuss', 'discuss 是及物动词，后面不需要加 about/on'],
  [/\bin my opinion,\s*i think\b/gi, 'In my view,', '避免 “in my opinion” 与 “I think” 语义重复'],
  [/\baccording to me\b/gi, 'In my view', '表达个人看法更自然的是 “In my view”'],
  [/\bi want to say\b/gi, 'I’d like to say', '职场语境用 “I’d like to say” 更礼貌从容'],
  [/\bi have a (?:suggest|advise)\b/gi, 'I have a suggestion', '名词形式应为 “a suggestion”'],
  [/\bmy (?:suggest|advise) is\b/gi, 'my suggestion is', '名词形式应为 “my suggestion is”'],
  [/\bwe should to\b/gi, 'we should', '情态动词 should 后直接接动词原形'],
  [/\bwe can to\b/gi, 'we can', '情态动词 can 后直接接动词原形'],
  [/\beveryone (?:have|has got)\b/gi, 'everyone has', 'everyone 作主语时谓语用单数 has'],
  [/\bi have went\b/gi, 'I have gone', '完成时态用过去分词 gone'],
  [/\binformations\b/gi, 'information', 'information 是不可数名词，不加 s'],
  [/\badvices\b/gi, 'advice', 'advice 是不可数名词，不加 s'],
  [/\bpeoples\b/gi, 'people', '表示“人们”时用 people'],
  [/\bin the next meeting\b/gi, 'at the next meeting', '表示“在下次会议上”常用 “at the next meeting”'],
  [/\bi very like\b/gi, 'I really like', '英语中常用 “I really like” 而不是 “I very like”'],
  [/\bopen the (?:camera|mic|microphone)\b/gi, 'turn on the $1', '开启摄像头/麦克风更地道的是 “turn on”'],
  [/\bclose the (?:camera|mic|microphone)\b/gi, 'turn off the $1', '关闭摄像头/麦克风更地道的是 “turn off”'],
  [/\bmake a discussion\b/gi, 'have a discussion', '常见搭配是 “have a discussion”'],
  [/\bhow to say\b/gi, 'how should I put it', '寻找措辞时说 “how should I put it” 更自然'],
  [/\bhelp (us|me|them|you|everyone|the team) to ([a-z]+)\b/gi, 'help $1 $2', '口语中 “help someone do” 比 “help someone to do” 更干脆'],
  [/\bdue to the fact that\b/gi, 'because', '用简短直接的 “because” 替代冗长短语'],
  [/\bin order to\b/gi, 'to', '口语里直接用 “to” 更利落'],
  [/\b(?:um|uh|erm|emm)[,\s]*/gi, '', '清理书面记录中的口头犹豫词'],
  [/\b(\w+)\s+\1\b/gi, '$1', '移除连续重复的单词']
];

const FRAMES = {
  discussion: {
    label: '小组讨论参考骨架',
    template: 'I’d like to add one point. I suggest [your idea] because [your reason]. What do you think?'
  },
  clarity: {
    label: 'PREP 观点陈述骨架',
    template: 'My main point is [your idea]. The reason is [your reason]. For example, [a short example]. So [your takeaway].'
  },
  presentation: {
    label: '演讲表达参考骨架',
    template: 'Today, I’d like to focus on [your topic]. Here is why it matters: [your reason]. Let me share one quick example: [your example].'
  }
};

export const SAMPLE_COACH_SENTENCE =
  'I think maybe we can make a plan first because it can help us to work more better together.';

export function improveEnglish(rawInput, context = 'discussion') {
  const original = String(rawInput || '').trim();
  if (!original) {
    return null;
  }

  let text = original.replace(/\s+/g, ' ');
  const appliedNotes = [];

  for (const [pattern, replacement, note] of RULES) {
    if (pattern.test(text)) {
      pattern.lastIndex = 0;
      text = text.replace(pattern, replacement);
      if (!appliedNotes.includes(note)) appliedNotes.push(note);
    }
  }

  // Clean spacing around punctuation, standalone "i" -> "I", capitalize sentences, ensure end punctuation
  text = text
    .replace(/\s+([,.?!;:])/g, '$1')
    .replace(/([,.?!;:])([^\s])/g, '$1 $2')
    .replace(/\s{2,}/g, ' ')
    .replace(/\bi\b/g, 'I')
    .replace(/(^\s*|[.!?]\s+)([a-z])/g, (_, pre, ch) => pre + ch.toUpperCase())
    .trim();

  if (text && !/[.!?]$/.test(text)) {
    text += '.';
  }

  const words = text.split(/\s+/).filter(Boolean);
  const tips = [];

  if (/sorry.*english|english.*(?:bad|poor|not good)/i.test(original)) {
    tips.push('不必为自己的英语水平道歉——直接切入观点，听众会更专注你的内容本身。');
  }
  if (words.length > 30) {
    tips.push('这句话超过 30 个词，口头说容易喘不过气。可以拆成两到三个短句，先说核心观点再补细节。');
  }
  if (words.length < 12) {
    tips.push('句子简洁清晰！如果想让听众更容易接话，可以在后面补一句 “because…” 说明理由。');
  }
  if (!/\b(because|since|reason|as a result|so that|that way)\b/i.test(text) && words.length >= 12) {
    tips.push('试着用 “because…” 或 “That way…” 补一个简短理由，观点会立刻更有说服力。');
  }
  if (!/\b(for example|for instance|such as)\b/i.test(text) && context !== 'discussion') {
    tips.push('在观点陈述或演讲里，加一个 “For example, …” 的小例子会让听众印象深一倍。');
  }

  const finalTips = [...appliedNotes.slice(0, 3), ...tips].slice(0, 4);
  if (finalTips.length === 0) {
    finalTips.push('这句话已经很自然清晰！接下来可以放慢语速大声念两遍，把重音落在关键词上。');
  }

  const diff = computeWordDiff(original, text);
  const frame = FRAMES[context] || FRAMES.discussion;

  return {
    original,
    polished: text,
    changed: original.replace(/\s+/g, ' ') !== text,
    diff,
    tips: finalTips,
    frame,
    wordCount: words.length
  };
}

function computeWordDiff(a, b) {
  const aTokens = a.split(/\s+/).filter(Boolean);
  const bTokens = b.split(/\s+/).filter(Boolean);
  const m = aTokens.length;
  const n = bTokens.length;

  // Guard very long inputs so diff stays instant
  if (m * n > 25000) {
    return [{ type: 'same', text: b }];
  }

  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (aTokens[i] === bTokens[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const ops = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (aTokens[i] === bTokens[j]) {
      ops.push({ type: 'same', text: aTokens[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ type: 'del', text: aTokens[i] });
      i += 1;
    } else {
      ops.push({ type: 'add', text: bTokens[j] });
      j += 1;
    }
  }
  while (i < m) {
    ops.push({ type: 'del', text: aTokens[i] });
    i += 1;
  }
  while (j < n) {
    ops.push({ type: 'add', text: bTokens[j] });
    j += 1;
  }

  // Merge adjacent tokens of the same type
  const merged = [];
  for (const op of ops) {
    const prev = merged[merged.length - 1];
    if (prev && prev.type === op.type) {
      prev.text += ' ' + op.text;
    } else {
      merged.push({ ...op });
    }
  }
  return merged;
}
