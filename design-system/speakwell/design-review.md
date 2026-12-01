# Two-Pass Anti-Template Design Review (`/frontend-design`)

## Pass 1 — Initial Design Plan

- **Palette**: Sage linen `#F5F7F4`, pure white `#FFFFFF` cards, forest green `#144B3E`, charcoal `#182723`, muted `#4A5D57`, warm amber `#D4872C`.
- **Type**: `Plus Jakarta Sans` + `Noto Sans SC` for UI; `Newsreader` for English spoken scripts and pull quotes.
- **Layout Concept (Initial)**: Left sidebar + topbar; Home screen with a full-width soft green banner, 3 equal stat cards below, 2-column split (Today's Path cards on left, Weekly Goal + Quote card on right), and Expression Coach card at bottom.

```text
+----------+----------------------------------------------+
| Sidebar  | Topbar                         [+ Record]    |
+----------+----------------------------------------------+
| Nav      | [ Soft Green Hero Card                     ] |
|          | [ Stat 1 ]     [ Stat 2 ]     [ Stat 3 ]     |
|          | [ Path List Card   ] [ Weekly Goal Card    ] |
|          | [ Expression Coach ] [ Daily Quote Card    ] |
+----------+----------------------------------------------+
```

- **Principles**: Calm learning studio, supportive Chinese copy, zero login wall, audio-first practice.

---

## Pass 2 — Anti-Template Critique & Revisions

Reviewing Pass 1 against `/frontend-design` defaults reveals **four generic SaaS-dashboard tells** carried over from the original Speakwell site:

1. **Tell #1 — Uniform SaaS-card fragmentation**: Pass 1 wrapped Hero, 3 Stats, Path, Goal, Quote, and Coach into identical rounded white boxes with identical shadows/borders.
   - **Revision**: Replace the 3 separate stat boxes with a single architectural **Studio Ledger Strip** (flush hairline borders, vertical rules, tabular numerals). Present "Today's Path" as a crisp numbered rehearsal cue sheet (it IS a 3-step sequence!) directly on the canvas with hairline separators, reserving elevated white surfaces for real interactive studios (Expression Coach, Listening Console, Presentation Desk).
2. **Tell #2 — Passive decorative Hero**: A pale green rounded card with a static decorative microphone icon and an ALL-CAPS eyebrow (`A LITTLE PRACTICE, A STRONGER VOICE`) wastes the most valuable above-the-fold real estate and reads as templated marketing chrome.
   - **Revision**: Remove all tracked-out ALL-CAPS eyebrows and decorative icons. Turn the Hero into an asymmetric two-column **Acoustic Sound-Booth Opening**: left side has bold, left-aligned Chinese editorial typography + direct CTA + inline ledger; right side is our **one bold element** — a deep pine (`#12352C`) **Live Voice Warm-Up Console** where visitors can immediately hit Play to listen to today's meeting sentence in Indian, British, or American English with live speech progress and one-click shadowing!
3. **Tell #3 — Template copy chrome (`A · B · C` middot chains & `→` suffixes & low-contrast muted text)**: Original site relied heavily on `约 12 分钟 · 3 个小任务`, `听力训练 · 3 分钟 · 重点推荐`, and `#7a8580` (3.7:1 contrast, below WCAG AA).
   - **Revision**: Replace middot chains with structured badge/metadata groups and natural Chinese sentences. Upgrade secondary ink to `#4A5D57` (6.1:1+ contrast). Remove decorative arrows from buttons.
4. **Tell #4 — Broken audio/select/mobile rough edges from original site**:
   - **Revision**:
     - Fix double `<select>` chevrons (`appearance: none` + single crisp inline SVG background chevron).
     - Fix `beperfect` quote wrap bug by using natural responsive typography without hidden `<br>` collapsing words.
     - Replace clipped mobile horizontal scrolling nav with a clean mobile top header + full accessible navigation drawer (`<button aria-expanded>` + Escape/backdrop close + `overscroll-behavior: contain`).
     - Replace single-script static `.wav` dependency with **Web Speech API multi-accent synthesis** (`en-IN`, `en-GB`, `en-US`) across **3 real-world meeting listening scenarios** + 1-click "听示范读音" playback on every drill and every phrase in the Discussion Phrase Book, with graceful visual karaoke reading fallback if a browser lacks speech voices!

```text
Revised Layout (Desktop):
+----------+--------------------------------------------------------+
| Studio   | Breadcrumb / Current View        [Open Source] [+ 记录] |
| Rail     +--------------------------------------------------------+
|          | HERO (Asymmetric 1.15fr : 1fr)                         |
| Speakwell|  Left: Direct H1 + subcopy    Right: [ #12352C Pine    |
|          |  [开始今日练习]               Live Voice Warm-Up       |
| Nav (7)  |  -------------------------    Audio Console + Accent   |
|          |  0 分钟 | 0 天 | 0 次          Play + Waveform + 1-tap]|
|          +--------------------------------------------------------+
| Quick    | TODAY'S REHEARSAL SEQUENCE     | WEEKLY RHYTHM         |
| Random   | 01 听懂会议下一步   [去练习]    | Mon..Sun dots + bar   |
| Drill    | 02 30 秒说清观点    [去练习]    |-----------------------|
|          | 03 1 分钟开场模拟   [去练习]    | Daily Spoken Line     |
| Local    +--------------------------------------------------------+
| Storage  | EXPRESSION COACH (Interactive Studio Desk)             |
| Status   | Input + Context -> Refined Script + Diff + Frame       |
+----------+--------------------------------------------------------+
```
