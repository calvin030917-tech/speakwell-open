# Speakwell Studio — Design System (MASTER)

> Derived via `/ui-ux-pro-max` (verified typography pairings `Newsreader` + `Plus Jakarta Sans`, UX accessibility & focus rules) and refined through `/frontend-design` two-pass anti-template critique. Note: the initial raw `--design-system` database match returned a children's edtech palette (`#4F46E5` + `Baloo 2` / `Comic Neue`), which was rejected as off-tone for an adult voice rehearsal studio.

## 1. Visual Direction: Acoustic Voice Studio

Speakwell is a quiet rehearsal room and spoken-script desk for Chinese-speaking adults practicing English meetings, discussions, and presentations. Instead of a generic white-cards-on-gray SaaS dashboard, the visual identity borrows from a physical acoustic recording desk: crisp mineral studio paper, architectural hairline divisions, a single deep pine acoustic console (`#12352C`) with warm amber signal indicator (`#D4872C`), and editorial serif typography for spoken English lines.

## 2. Color Palette (WCAG AA+ Verified)

| Token | Value | Role | Contrast Notes |
| --- | --- | --- | --- |
| `--bg-canvas` | `#F5F7F4` | Primary page canvas (cool mineral linen, not yellow-cream) | Base surface |
| `--bg-surface` | `#FFFFFF` | Active workspace & script paper surface | Crisp lift over canvas |
| `--bg-subtle` | `#ECF1ED` | Quiet tint for secondary panels & audio tracks | Subtle tone shift |
| `--bg-console` | `#12352C` | Signature dark acoustic booth console (used sparingly for the Hero Voice Cue & active recording monitor) | Primary bold anchor |
| `--ink-primary` | `#182723` | Headings & primary body copy | 14.8:1 on `#FFFFFF`, 13.7:1 on `#F5F7F4` |
| `--ink-secondary` | `#4A5D57` | Secondary descriptions & metadata | 6.6:1 on `#FFFFFF`, 6.1:1 on `#F5F7F4` (replaces original `#7a8580` which failed AA) |
| `--ink-on-console` | `#F1F6F3` | Primary copy inside dark acoustic console | 13.2:1 on `#12352C` |
| `--ink-on-console-muted` | `#A9C2B8` | Secondary copy inside dark acoustic console | 6.8:1 on `#12352C` |
| `--brand-primary` | `#144B3E` | Primary buttons, active navigation, links | 9.9:1 with `#FFFFFF` |
| `--brand-hover` | `#0E392F` | Button hover / pressed state | 12.6:1 with `#FFFFFF` |
| `--signal-amber` | `#D4872C` | Live studio audio/recording signal accent | Used for active indicator & waveform bars on `#12352C` (5.6:1) |
| `--border-hairline` | `#D7DFDA` | Structural dividers & console borders | Crisp 1px rules |
| `--border-strong` | `#B7C6BE` | Interactive input borders & hover outlines | Clear affordance |
| `--danger` | `#A63229` | Destructive confirmations & validation errors | 6.6:1 on `#FFFFFF` |

### Semantic Module Tints
- Listening (`--mod-listening`): `#1A5C6B` on `#EAF3F5`
- Confidence (`--mod-confidence`): `#8C5311` on `#FBF2E4`
- Clarity (`--mod-clarity`): `#3A4684` on `#ECEFFA`
- Discussion (`--mod-discussion`): `#144B3E` on `#E7F2EC`
- Presentation (`--mod-presentation`): `#6A3F7B` on `#F3ECF6`

## 3. Typography Scale

- **UI & Chinese Body**: `'Plus Jakarta Sans', 'Noto Sans SC', -apple-system, BlinkMacSystemFont, sans-serif`
- **Spoken English Script & Display Quotes**: `'Newsreader', 'Noto Serif SC', Georgia, serif`
- **Tabular Figures**: `font-variant-numeric: tabular-nums` on timers, counters, and progress bars (no gratuitous monospace labels).
- **Scale & Measure**:
  - Hero H1: `clamp(1.85rem, 3vw, 2.5rem)`, weight 600, line-height `1.2`, `text-wrap: balance`
  - Page H1: `clamp(1.6rem, 2.4vw, 2.05rem)`, weight 600, line-height `1.25`
  - Section H2: `1.25rem`, weight 600, line-height `1.35`
  - Spoken English Script: `1.1875rem` (19px) `Newsreader`, line-height `1.65`, max measure `64ch`
  - Body: `1rem` (16px), line-height `1.65`, max measure `68ch`
  - Metadata / Captions: `0.875rem` (14px), never below `12px`

## 4. Layout & Structural Principles

1. **Workspace Rail + Open Editorial Canvas**: Left navigation rail (`236px` desktop) collapses cleanly into a sticky mobile top header + accessible bottom/sheet drawer navigation (no clipped horizontal scroll bar!).
2. **Hierarchy by Surface, Not Identical Cards**: Reserve white framed panels for interactive studios (Listening Console, Expression Coach, Presentation Desk). Use hairline dividers and typographic ledgers for stats, paths, and checklists.
3. **One Bold Moment**: The dark pine Acoustic Warm-Up Console in the Home Hero gives Speakwell immediate studio character while keeping surrounding controls calm and spacious.
4. **Anti-Template Discipline**: No tracked-out ALL-CAPS eyebrows, no `A · B · C` middot chains, no `→` button suffixes, no single-word highlighted headlines, no `transition: all`, full `prefers-reduced-motion` compliance.
