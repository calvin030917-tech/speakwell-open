# Web Interface Guidelines Audit Report (`/web-design-guidelines`)

All findings below were identified via line-by-line inspection against `web-design-guidelines/references/command.md` and fixed immediately.

## index.html

- `index.html:119` — middot meta chain `免登录 · 仅保存在本机浏览器` → natural prose copy (**FIXED**)
- `index.html:135` — `<time id="topbar-date">` missing `datetime` attribute → populated with ISO local date in `initGlobalListeners()` (**FIXED**)
- `index.html:331-332` — missing non-breaking spaces in `Ctrl/Cmd + C` & missing `name`/`spellcheck="false"` on readonly copy textarea (**FIXED**)

## styles/main.css

- `styles/main.css:227` — `.workspace-col` missing `overflow-x: clip` safeguard against accidental horizontal scroll (**FIXED**)
- `styles/main.css:299` — `.main-content:focus { outline: none; }` removed focus ring without replacement → switched to `:focus:not(:focus-visible)` + visible `:focus-visible` ring (**FIXED**)
- `styles/main.css:868` — `.week-dot.is-today.is-done` color specificity bug (brand text over brand fill rendered checkmark invisible on practiced today!) → fixed selector order + double ring indicator (**FIXED**)
- `styles/main.css:886` — `.progress-fill` transitioned layout `width` instead of compositor-friendly `transform: scaleX()` (**FIXED**)
- `styles/main.css:1040` — `.tab-btn` missing `display: inline-flex; align-items: center` and `[aria-current="page"]` state selector (**FIXED**)
- `styles/main.css:1082` — `.sentence-seg` height `10px` too small for touch target & lacked high-contrast `:focus-visible` on dark console → expanded hit area to `36px` with `::before` visual bar and amber focus ring (**FIXED**)
- `styles/main.css:1186, 1693` — compound controls `.quiz-option` and `.check-chip` missing `:focus-within` ring (**FIXED**)
- `styles/main.css:1340` — `.star-btn` `36px` touch target enlarged to `40px` (**FIXED**)
- `styles/main.css:1432` — `.record-item` missing `content-visibility: auto; contain-intrinsic-size` for large history lists (**FIXED**)

## scripts/app.js

- `scripts/app.js:272, 523, 1101, 1525, 1942` — middot-chained strings replaced with natural Chinese phrasing (**FIXED**)
- `scripts/app.js:505-515` — `role="tablist"` scenario tabs lacked `ArrowLeft`/`ArrowRight` keyboard navigation (**FIXED**)
- `scripts/app.js:1056-1069` — `#discussion` filter category and search term did not reflect in URL hash → synced via `history.replaceState` (**FIXED**)
- `scripts/app.js:1101` — empty Presentation draft rendered `0 词 · 预计 1 秒` instead of `0 秒` (**FIXED**)
- `scripts/app.js:1693-1696` — inactive `#records` tab links set `aria-current="false"` and used inline `style` hacks → omitted inactive `aria-current` and moved active styling to CSS (**FIXED**)

## scripts/data.js & scripts/coach.js

- `scripts/data.js:154, 187, 279, 295` — `"..."` → `"…"` (**FIXED**)
- `scripts/coach.js:94-101` — `"..."` → `"…"` (**FIXED**)

## Verification Status

✓ All findings resolved.
