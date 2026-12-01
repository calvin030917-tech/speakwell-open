// Speakwell Open-Source Content Library
// Contributors can freely add new listening scenarios, drills, or phrases here.

export const MODULES = {
  listening: { id: 'listening', name: '听力训练', badgeClass: 'badge-listening', target: 3 },
  confidence: { id: 'confidence', name: '自信表达', badgeClass: 'badge-confidence', target: 3 },
  clarity: { id: 'clarity', name: '清晰陈述观点', badgeClass: 'badge-clarity', target: 3 },
  discussion: { id: 'discussion', name: '小组讨论', badgeClass: 'badge-discussion', target: 3 },
  presentation: { id: 'presentation', name: 'Presentation 模拟', badgeClass: 'badge-presentation', target: 3 }
};

export const ROUTE_TITLES = {
  home: '练习总览',
  listening: '听力训练',
  confidence: '自信表达',
  clarity: '清晰陈述观点',
  discussion: '小组讨论',
  presentation: 'Presentation 模拟',
  coach: '表达教练',
  records: '进度与记录'
};

export const ACCENTS = {
  india: {
    id: 'india',
    label: '印度英语',
    shortLabel: '印度',
    lang: 'en-IN',
    voiceHints: ['Rishi', 'Veena', 'Heera', 'Neerja', 'India', 'en-IN'],
    desc: '重点适应印度英语的卷舌音与较快语速节奏'
  },
  british: {
    id: 'british',
    label: '英国英语',
    shortLabel: '英国',
    lang: 'en-GB',
    voiceHints: ['Daniel', 'Serena', 'Martha', 'Arthur', 'Libby', 'UK', 'en-GB'],
    desc: '熟悉英式元音与克制的句尾语调变化'
  },
  american: {
    id: 'american',
    label: '美国英语',
    shortLabel: '美国',
    lang: 'en-US',
    voiceHints: ['Samantha', 'Alex', 'Allison', 'Ava', 'Jenny', 'US', 'en-US'],
    desc: '熟悉美式连读、弱读与高频会议口语节奏'
  }
};

export const LISTENING_SCENARIOS = [
  {
    id: 'next-steps',
    title: '会议快结束时，大家决定了什么？',
    enTitle: 'Agreeing on the next steps',
    level: '入门',
    minutes: 3,
    sentences: [
      {
        en: 'Before we wrap up, could we agree on the next steps?',
        zh: '在结束之前，我们能确定一下接下来的安排吗？'
      },
      {
        en: 'I suggest that we finish the outline by Thursday.',
        zh: '我建议周四前完成大纲。'
      },
      {
        en: 'Each person can take one section, and we can review the draft together on Friday.',
        zh: '每人负责一个部分，我们可以在周五一起审阅初稿。'
      },
      {
        en: 'Does that work for everyone?',
        zh: '大家觉得这样可以吗？'
      }
    ],
    chunks: ['wrap up', 'next steps', 'outline', 'by Thursday', 'one section', 'review the draft', 'on Friday'],
    question: 'When will the group review the draft?',
    questionZh: '小组计划在哪一天一起审阅初稿？',
    options: [
      { value: 'thursday', label: 'On Thursday（周四）' },
      { value: 'friday', label: 'On Friday（周五）' },
      { value: 'monday', label: 'On Monday（周一）' }
    ],
    answer: 'friday',
    explanation: '周四前完成大纲（finish the outline by Thursday），周五一起审阅初稿（review the draft together on Friday）。'
  },
  {
    id: 'timeline-scope',
    title: '跨组讨论时，怎么确认时间线？',
    enTitle: 'Clarifying timeline and scope',
    level: '实用',
    minutes: 4,
    sentences: [
      {
        en: 'Just to clarify, are we aiming to launch the pilot next Tuesday?',
        zh: '确认一下，我们的目标是下周二上线试点版本吗？'
      },
      {
        en: 'Yes, if the test data looks solid by Monday afternoon.',
        zh: '是的，前提是周一下午前测试数据没有问题。'
      },
      {
        en: 'Let us keep the first release small and focus only on the core workflow.',
        zh: '我们先控制第一版的范围，只聚焦在核心流程上。'
      },
      {
        en: 'I will share a short summary in the channel right after this call.',
        zh: '会议一结束，我就把简短纪要发到群里。'
      }
    ],
    chunks: ['Just to clarify', 'launch the pilot', 'looks solid', 'Monday afternoon', 'core workflow', 'short summary'],
    question: 'What condition must be met before launching on Tuesday?',
    questionZh: '下周二上线试点版本之前，需要满足什么条件？',
    options: [
      { value: 'design', label: 'Final slides approved on Sunday（周日通过最终 PPT）' },
      { value: 'data', label: 'Test data looks solid by Monday afternoon（周一下午前测试数据稳定）' },
      { value: 'budget', label: 'New budget confirmed by Friday（周五前确认新预算）' }
    ],
    answer: 'data',
    explanation: '关键信息是“if the test data looks solid by Monday afternoon”，先抓时间词和条件词就能听懂核心。'
  },
  {
    id: 'standup-update',
    title: '站会轮到你发言，如何听懂阻塞点？',
    enTitle: 'Giving a brief stand-up update',
    level: '进阶',
    minutes: 4,
    sentences: [
      {
        en: 'Quick update from my side: I wrapped up the user interview notes yesterday.',
        zh: '同步一下我这边的进展：昨天我整理完了用户访谈记录。'
      },
      {
        en: 'Today, I am drafting two layout options for the onboarding screen.',
        zh: '今天我在为引导页起草两套布局方案。'
      },
      {
        en: 'One small blocker is that I still need the updated copy from marketing.',
        zh: '有一个小卡点是我还在等市场部更新后的文案。'
      },
      {
        en: 'Once that arrives, I can send the preview link before five.',
        zh: '文案一到，我五点前就能发预览链接。'
      }
    ],
    chunks: ['Quick update', 'wrapped up', 'onboarding screen', 'small blocker', 'updated copy', 'preview link'],
    question: 'What is currently blocking the speaker?',
    questionZh: '发言人目前遇到的卡点是什么？',
    options: [
      { value: 'interview', label: 'User interviews are not finished（用户访谈尚未完成）' },
      { value: 'copy', label: 'Waiting for updated copy from marketing（在等市场部更新文案）' },
      { value: 'link', label: 'The preview server is offline（预览服务器宕机）' }
    ],
    answer: 'copy',
    explanation: '听到 “One small blocker is…” 时马上提高注意力，后面紧跟的就是具体阻塞项（updated copy from marketing）。'
  }
];

export const DRILLS = [
  // Confidence
  {
    id: 'confidence-1',
    cat: 'confidence',
    minutes: 3,
    title: '用一句话，加入讨论',
    goal: '不需要长篇大论，先用一句自然的话让自己进入对话。',
    sample: 'I’d like to add one point. I think we should start with a simple outline.',
    sampleZh: '我想补充一点。我觉得我们可以先从一份简单的大纲开始。',
    coachContext: 'discussion',
    steps: [
      '先听一遍示范读音，注意 “add one point” 的自然停顿。',
      '深吸一口气，放慢 10% 语速，直接把这两句完整说出口。',
      '把 “a simple outline” 换成你最近真实项目里的一个小建议，再说一遍。'
    ]
  },
  {
    id: 'confidence-2',
    cat: 'confidence',
    minutes: 3,
    title: '给自己三秒钟思考',
    goal: '被突然点名时不用慌，用缓冲句稳住节奏再作答。',
    sample: 'That’s a good question. Let me think for a moment. My first thought is that we could test the idea with a small group.',
    sampleZh: '这是个好问题。让我想一下。我的第一反应是我们可以先用一个小范围团队来测试这个想法。',
    coachContext: 'discussion',
    steps: [
      '把前两句 “That’s a good question. Let me think for a moment.” 练到脱口而出。',
      '说完 “for a moment” 后，刻意停顿 2 到 3 秒，体会安静并不尴尬。',
      '接着用 “My first thought is…” 说出一个不完美但真诚的初步想法。'
    ]
  },
  {
    id: 'confidence-3',
    cat: 'confidence',
    minutes: 4,
    title: '听不懂时，也能自信回应',
    goal: '说明自己听懂了哪部分、漏掉了哪部分，礼貌又专业。',
    sample: 'Could you say that last part again, please? I understood the main idea, but I missed the deadline.',
    sampleZh: '请问你可以再说一下最后那部分吗？我听懂了主要想法，但没听清截止时间。',
    coachContext: 'discussion',
    steps: [
      '记住关键心态：具体发问比假装听懂更显得专业。',
      '大声朗读示范句，重音放在 “main idea” 和 “deadline” 上。',
      '把 “deadline” 换成 “next step / owner / file name” 各练习一遍。'
    ]
  },

  // Clarity
  {
    id: 'clarity-1',
    cat: 'clarity',
    minutes: 4,
    title: '30 秒，说清一个观点',
    goal: '用 PREP 结构把想法收拢在四句话里，听众一听就懂。',
    sample: 'I suggest starting with a shared outline because it will keep our work consistent. For example, we can agree on the main sections before writing. That way, everyone knows what to focus on.',
    sampleZh: '我建议先做一份共享大纲，因为这样能让我们的内容保持一致。比如，写作前先敲定主要板块。这样每个人都清楚自己该聚焦什么。',
    coachContext: 'clarity',
    steps: [
      '对照 PREP 标出四部分：观点（shared outline）、理由（consistent）、例子（agree on main sections）、收束（focus on）。',
      '用 30 秒完整朗读一遍，每句话之间停顿半拍。',
      '套用相同骨架，把主题换成你本周想在会上提出的一条建议。'
    ]
  },
  {
    id: 'clarity-2',
    cat: 'clarity',
    minutes: 4,
    title: '把长句拆成三个短句',
    goal: '长从句容易卡壳，拆成清晰短句反而更有说服力。',
    sample: 'We have two options. The first is faster, but it costs more. I recommend the second because we have a limited budget.',
    sampleZh: '我们有两个方案。第一个更快，但成本更高。我推荐第二个，因为我们的预算有限。',
    coachContext: 'clarity',
    steps: [
      '感受每句不到 12 个词的轻松感，开口时完全不用抢气。',
      '朗读时在 “two options” 和 “second” 上稍微加重语气。',
      '试着用同样的三句法比较两个工具、两个时间或两个方案。'
    ]
  },
  {
    id: 'clarity-3',
    cat: 'clarity',
    minutes: 3,
    title: '用路标句带着听众走',
    goal: '先报数量再分点，让听众在快节奏会议里轻松跟上你。',
    sample: 'There are two reasons for my suggestion. First, it saves time. Second, it makes our responsibilities clearer. The main takeaway is that a little planning helps us work better together.',
    sampleZh: '我的建议有两个原因。第一，它节省时间。第二，它让我们的分工更清晰。核心结论是，一点提前规划就能让我们合作得更顺畅。',
    coachContext: 'clarity',
    steps: [
      '留意三个路标词：There are two reasons / First / Second / The main takeaway。',
      '用手势配合 “First” 和 “Second” 大声说一遍。',
      '去掉多余铺垫，试着只用 25 秒说完你的两个理由。'
    ]
  },

  // Discussion
  {
    id: 'discussion-1',
    cat: 'discussion',
    minutes: 4,
    title: '确认会议的下一步',
    goal: '复述关键行动项与时间点，既确认理解也推动会议落地。',
    sample: 'Just to make sure I understood, we’re finishing the outline by Thursday and reviewing the draft on Friday. Is that right?',
    sampleZh: '为了确认我理解准确，我们是周四前完成大纲，周五审阅初稿，对吗？',
    coachContext: 'discussion',
    steps: [
      '把 “Just to make sure I understood,” 当成你最常用的会议安全词。',
      '读完时间节点后，结尾用上扬语调问出 “Is that right?”。',
      '回想你最近听过的会议或今天的听力材料，自己复述一次行动项。'
    ]
  },
  {
    id: 'discussion-2',
    cat: 'discussion',
    minutes: 4,
    title: '有礼貌地提出不同意见',
    goal: '先肯定对方立场，再说出顾虑与温和替代方案。',
    sample: 'I see your point about moving quickly. My concern is that we may miss important details. Could we spend ten minutes reviewing the plan first?',
    sampleZh: '我理解你想快速推进的想法。我担心的是我们可能会漏掉重要细节。我们能不能先花十分钟过一下计划？',
    coachContext: 'discussion',
    steps: [
      '观察“三段缓冲”结构：认同（I see your point）→ 顾虑（My concern is）→ 提议（Could we…）。',
      '保持平缓语气温和朗读，不带对立感。',
      '把场景替换成工作/学习中的一次分歧，重新说一遍。'
    ]
  },
  {
    id: 'discussion-3',
    cat: 'discussion',
    minutes: 3,
    title: '邀请安静的组员发言',
    goal: '自然接住讨论、点名邀请同伴并做简短收拢。',
    sample: 'We’ve heard a few ideas so far. What do you think, Alex? To sum up, we agree on the goal, and we still need to decide on the timeline.',
    sampleZh: '目前我们听到了几个想法。Alex，你怎么看？总结一下，我们在目标上达成了一致，接下来还需要敲定时间线。',
    coachContext: 'discussion',
    steps: [
      '练习自然过渡：先肯定已有发言，再把话筒递给另一位成员。',
      '练熟收尾句 “To sum up, we agree on…, and we still need to decide on…”。',
      '把 Alex 换成你身边同事或同学的名字说一遍。'
    ]
  },

  // Presentation
  {
    id: 'presentation-1',
    cat: 'presentation',
    minutes: 5,
    title: '你的第一个 1 分钟开场',
    goal: '用三句话定住主题与预告结构，让前 15 秒稳稳落地。',
    sample: 'Hi everyone. Today, I’d like to share one thing I learned from our first group meeting. I’ll talk about the challenge, what I tried, and what I’ll do differently next time.',
    sampleZh: '大家好。今天我想分享我在第一次小组会议中学到的一件事。我会聊一聊遇到的挑战、我的尝试，以及下次我会怎样改进。',
    coachContext: 'presentation',
    steps: [
      '站起身或坐直，先微笑停顿一秒再说出 “Hi everyone.”。',
      '三段预告（the challenge / what I tried / what I’ll do differently）每段略微放慢。',
      '配合右侧 1 分钟倒计时，试着脱稿说完这段开场。'
    ]
  },
  {
    id: 'presentation-2',
    cat: 'presentation',
    minutes: 5,
    title: '用一个故事解释你的成长',
    goal: '用“遇到困难 → 做出改变 → 下一步”讲清个人经历，真实最有力量。',
    sample: 'At our first group meeting, I found it hard to follow an unfamiliar accent. I felt nervous about speaking. I started asking specific questions and summarizing what I heard. Next time, I want to contribute one clear idea.',
    sampleZh: '在第一次小组会议上，我发现很难跟上不熟悉的口音，开口也很紧张。后来我开始提出具体问题并复述听到的内容。下次我希望主动贡献一个清晰的观点。',
    coachContext: 'presentation',
    steps: [
      '不要背诵，试着像跟朋友聊天一样讲出这四句。',
      '留意过去时（found / felt / started）到未来打算（Next time, I want to）的自然过渡。',
      '点击“开始录音”录下 40 秒，回听自己的语速是否从容。'
    ]
  },
  {
    id: 'presentation-3',
    cat: 'presentation',
    minutes: 4,
    title: '从容结束，迎接提问',
    goal: '利落收尾，并提前准备好“暂时不知道答案”时的体面回应。',
    sample: 'To wrap up, my main point is that small, consistent practice makes a difference. Thank you for listening. I’m happy to take questions. I don’t have the exact answer right now, but I can look into it.',
    sampleZh: '总结一下，我的核心观点是持续的小步练习会带来改变。谢谢大家聆听，欢迎提问。我手头暂时没有确切答案，但我会去查证后回复你。',
    coachContext: 'presentation',
    steps: [
      '收尾时语速放慢，把 “makes a difference” 说得笃定清晰。',
      '把 “I don’t have the exact answer right now, but I can look into it.” 默念两遍，它能帮你化解 90% 的问答焦虑。',
      '演练一遍完整结尾，完成后记得在下方勾选复盘清单。'
    ]
  }
];

export const PHRASES = [
  {
    id: 'p-1',
    cat: '澄清确认',
    en: 'Could you say that last part again, please?',
    zh: '请问你可以再说一下最后那部分吗？'
  },
  {
    id: 'p-2',
    cat: '澄清确认',
    en: 'Just to make sure I understood, do you mean we should finish by Friday?',
    zh: '确认一下我理解得对不对，你的意思是我们要在周五前完成吗？'
  },
  {
    id: 'p-3',
    cat: '加入讨论',
    en: 'I’d like to add one point.',
    zh: '我想补充一点。'
  },
  {
    id: 'p-4',
    cat: '加入讨论',
    en: 'Building on your idea, we could try a shorter introduction.',
    zh: '顺着你的想法，我们可以试试把开场缩短一点。'
  },
  {
    id: 'p-5',
    cat: '表达观点',
    en: 'I suggest starting with a shared outline because it will save us time.',
    zh: '我建议先做一份共享大纲，因为这样能帮我们节省时间。'
  },
  {
    id: 'p-6',
    cat: '表达观点',
    en: 'The main point I’d like to make is that we need a clear goal.',
    zh: '我想强调的核心观点是，我们需要一个明确的目标。'
  },
  {
    id: 'p-7',
    cat: '礼貌回应',
    en: 'I see your point. My concern is that we may not have enough time.',
    zh: '我理解你的意思。我担心的是我们的时间可能不太够。'
  },
  {
    id: 'p-8',
    cat: '礼貌回应',
    en: 'That’s a good question. Let me think for a moment.',
    zh: '这是个好问题，让我想一下。'
  },
  {
    id: 'p-9',
    cat: '总结推进',
    en: 'To sum up, we agree on the goal. Shall we decide on the next steps?',
    zh: '总结一下，我们在目标上达成了一致。我们要不要定一下接下来的步骤？'
  },
  {
    id: 'p-10',
    cat: '总结推进',
    en: 'What do you think? I’d love to hear your perspective.',
    zh: '你怎么看？我很想听听你的观点。'
  },
  {
    id: 'p-11',
    cat: '澄清确认',
    en: 'Did you say Thursday or Friday? I want to note it down accurately.',
    zh: '你刚才说的是周四还是周五？我想准确记下来。'
  },
  {
    id: 'p-12',
    cat: '总结推进',
    en: 'I’ll take care of that part and share an update before tomorrow evening.',
    zh: '那部分交给我来负责，明晚前我会同步一次进展。'
  }
];

export const STARTER_ISSUES = [
  {
    id: 'issue-accent',
    title: '听懂不熟悉的口音',
    desc: '第一次遇到印度英语或较快连读时容易发懵，先抓时间词、动词与人名。',
    route: '#listening'
  },
  {
    id: 'issue-confidence',
    title: '更自信地加入讨论',
    desc: '心里有想法但总在犹豫“要不要打断别人”，提前备好 1 到 2 句自然切入语。',
    route: '#confidence'
  },
  {
    id: 'issue-clarity',
    title: '让观点更清晰',
    desc: '一紧张就说成一长串从句，练习先抛结论再用短句给理由和例子。',
    route: '#clarity'
  }
];

export const FAQS = [
  {
    q: '遇到印度口音或语速很快的同事，怎么练习最有效？',
    a: '不必追求第一个词到最后一个词全部听清。先在“听力训练”用 0.75× 听第一遍抓主旨（谁、做什么、何时截止），再用 1× 对照中英原文点击关键意群跟读，最后不看原文听一遍。连续练 3 到 5 次，大脑就会迅速适应陌生口音的韵律。'
  },
  {
    q: '会议上真的没听清，怎么问才不会显得不专业？',
    a: '最专业的做法是“先确认听懂的部分，再精准追问漏掉的点”，例如 “I understood the main idea, but I missed the deadline.”。团队成员通常很欣赏明确核对细节的人，因为这能避免后续返工。'
  },
  {
    q: '总觉得自己的语法不够完美，不敢在小组里开口怎么办？',
    a: '日常会议看重的是“想法能否被理解”，而不是考场满分语法。给自己设定一个微小目标：每次会议只用一句话加入讨论（比如 “I’d like to add one point.”），先建立开口的肌肉记忆。'
  },
  {
    q: '什么是 PREP 表达法？为什么适合英语陈述？',
    a: 'PREP 代表 Point（先给结论）→ Reason（一个理由）→ Example（一个具体例子）→ Point（收尾重申）。它把思考拆成四个短句，能明显减少临场组织长句的认知负担。'
  },
  {
    q: '第一次做 1 分钟英文 Presentation，应该准备什么？',
    a: '只讲一个核心观点。开头 15 秒说明主题，中间 30 秒讲一个具体例子或经历，最后 15 秒总结并致谢。提前用“Presentation 模拟”的倒计时和录音练两遍即可。'
  },
  {
    q: '表达教练是怎么工作的？需要联网或调用 AI 账号吗？',
    a: '不需要任何账号或付费 API。表达教练内置 30+ 条针对中文母语者高频英语表达的确定性改写规则与结构诊断，纯浏览器本地即时运行，并展示逐词改动对比与实用句式骨架。'
  },
  {
    q: '我的练习记录和录音会保存到哪里？换设备怎么办？',
    a: '所有记录、收藏句型和草稿仅保存在你当前浏览器的 localStorage 中；录音仅暂存在本次会话内存里，关闭或切换页面后自动释放，随时可下载保存。需要迁移设备时，在“进度与记录”点击导出 JSON 备份，再在新设备导入即可合并恢复。'
  },
  {
    q: '每天需要花多久练习？',
    a: '推荐每天 8 到 12 分钟：3 分钟多口音听力 + 4 分钟一个场景跟读 + 3 分钟记录或改写一句自己的表达。频率比单次时长更重要。'
  },
  {
    q: '这个网页是开源的吗？可以发给朋友直接打开使用吗？',
    a: '是的。Speakwell 是完全开源、零登录、零服务器依赖的纯静态前端项目。任何人点开公开链接就能直接使用全部功能，也可以自由 Fork 到自己的 GitHub Pages、Vercel 或 Cloudflare Pages 上托管和定制内容。'
  }
];

export const DAILY_WARMUPS = [
  {
    en: 'Before we wrap up, could we agree on the next steps?',
    zh: '在结束之前，我们能确定一下接下来的安排吗？',
    tag: '会议收尾确认'
  },
  {
    en: 'I’d like to add one point. Starting with a simple outline could save us time.',
    zh: '我想补充一点，先从一份简单大纲开始可以帮我们省时间。',
    tag: '自然加入讨论'
  },
  {
    en: 'Could you say that last part again, please? I want to make sure I got the deadline right.',
    zh: '请问你可以再说一遍最后那部分吗？我想确认自己记对了截止时间。',
    tag: '礼貌澄清细节'
  }
];
