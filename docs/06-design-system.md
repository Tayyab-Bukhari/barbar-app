# Design system

Code: `src/shared/theme`. **The colours below replace the blueprint's purple and pink** (changed
2026-12-01); layout still follows the blueprint. Sizes and spacing are chosen for real devices.

## Theme: Navy & Copper
Warm ivory background, white rounded cards, deep navy for actions, copper for highlights, near-black
navy with gold for emphasis cards (token, total).

## Colours
| Token | Hex | Use |
|-------|-----|-----|
| primary | `#1E3A5F` | selected chips, active tab, links |
| primaryPressed | `#14263F` | pressed, text on soft navy |
| primarySoft / Muted | `#E8EFF7` `#C9D8E8` | soft pills, chart columns, input border |
| accent / soft | `#B4622D` `#F8E6DA` | "your token", busy, chart highlight |
| gradient action | `#14263F` -> `#2E5A87` | primary button, hero card |
| gradient brand | `#1E3A5F` -> `#B4622D` | logo only |
| background | `#F8F6F2` | screen |
| surface | `#FFFFFF` | cards |
| surfaceInverse | `#101C2E` | token and total cards |
| border | `#ECE6DC` | dividers |
| text | `#101C2E` | main text |
| textMuted | `#646058` | secondary text |
| token | `#F2C14E` | token number on dark |
| disabled / text | `#E6E2DA` `#55524B` | disabled controls |
| success / text / soft | `#2E8B57` `#1F6B40` `#E2F2E8` | done, free |
| warning / text / soft | `#D98E04` `#8A5A00` `#FDF0D5` | upcoming, next |
| danger / text / soft | `#C93B3B` `#A52A2A` `#FBE9E7` | errors |
| note bg / border / text | `#FBF3DC` `#EBD69A` `#6A4E0A` | customer notes |

Avatars: `#9DBBE0` `#E8AE87` `#9FCBBB` `#E9C77B` `#C6B5D8`.

For small text use the `*Text` variant. Contrast of the text pairs and of the whole action gradient
is tested.

## Buttons
- Primary: action gradient, white, 17/24 bold, at least 56 high. White text passes AA everywhere.
- Secondary: white fill, navy border and label. Danger: white fill, red border and label.
- Disabled: grey fill with dark label (never faded). Loading: spinner beside the label.
- Labels wrap instead of truncating.

## Typography: Inter
| Variant | Size / line | Weight | Use |
|---------|-------------|--------|-----|
| display | 40/48 | 800 | hero numbers |
| headline | 24/30 | 800 | screen title |
| title | 18/24 | 700 | card title |
| bodyStrong | 15/22 | 600 | names, prices |
| body | 15/22 | 500 | text |
| button | 17/24 | 700 | buttons |
| caption | 12/16 | 500 | secondary line |
| overline | 11/14 | 700, uppercase | section labels |

(The PDF's own headings use Space Grotesk and JetBrains Mono; the app does not.)

## Spacing, shape, size
- Spacing: 2, 4, 8, 12, 16, 24, 32, 48. Screen padding 16.
- Radius: 8, 12 (chips, inputs), 16 (cards), 24 (hero), 999 (pills).
- Touch target 48; button height 56, input 52; avatar 40; icon 24.
- Shadows: `card` (subtle), `raised` (navy shadow under the main button).

## Screen anatomy
Overline (`AAPKA SALON · ROLE`) -> headline -> muted subtitle -> content cards -> primary button ->
bottom tabs.

## Assets still needed
App icon, splash, and a decision on icons (the mockups use emoji; they render differently per device).
Salon name and logo should become per-salon configuration.
