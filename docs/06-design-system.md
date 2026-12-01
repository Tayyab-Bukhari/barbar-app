# Design system

Code: `src/shared/theme`. Colours and font names were read from the blueprint PDF's drawing data.
Sizes and spacing are chosen for real devices (the mockups are scaled down), so they are proposals.

## Theme
Light, soft lilac background, white rounded cards, purple primary, purple-to-pink gradient for the
main action and hero cards, near-black purple for emphasis cards (token, total).

## Colours
| Token | Hex | Use |
|-------|-----|-----|
| primary | `#7048E8` | selected chips, active tab, links |
| primaryPressed | `#5B3CC4` | pressed, text on soft purple |
| primarySoft | `#F0EBFF` | selected card fill, soft pills |
| accent | `#E64980` | "your token", busy, chart highlight |
| gradient action | `#6741D9` -> `#C2255C` | primary button, hero card |
| gradient brand | `#7048E8` -> `#E64980` | logo only |
| disabled / text | `#E4E0EC` `#5A5270` | disabled controls |
| background | `#F7F5FB` | screen |
| surface | `#FFFFFF` | cards |
| surfaceInverse | `#1C1530` | token and total cards |
| border | `#ECE6F6` | dividers |
| text | `#1C1530` | main text |
| textMuted | `#6B637F` | secondary text (darkened from `#7D7591`) |
| token | `#FFCC33` | token number on dark |
| success / text / soft | `#12A150` `#0B7A3B` `#E3F6EA` | done, free, commission |
| warning / text / soft | `#E8890C` `#9A5800` `#FFF1DF` | upcoming, next |
| danger / text / soft | `#D92D43` `#B42336` `#FDECEE` | errors |
| note bg / border / text | `#FFF7D6` `#F3DF8C` `#6B5200` | customer notes |

Avatars: `#9775FA` `#F783AC` `#4DABF7` `#FFA94D` `#38D9A9`.

For small text use the `*Text` variant. Contrast of these pairs and of the whole action gradient is
tested.

## Buttons
- Primary: action gradient, white, 17/24 bold, at least 56 high. White text passes AA everywhere.
- Secondary: white fill, purple border, dark purple label. Danger: white fill, red border and label.
- Disabled: grey fill with dark label (never faded). Loading: spinner beside the label.
- Labels wrap instead of truncating.

The blue, pink and gold role colours in the PDF label its pages only; the app screens use purple for
every role.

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
- Shadows: `card` (subtle), `raised` (purple glow under the main button).

## Screen anatomy
Overline (`AAPKA SALON · ROLE`) -> headline -> muted subtitle -> content cards -> primary button ->
bottom tabs.

## Assets still needed
App icon, splash, and a decision on icons (the mockups use emoji; they render differently per device).
Salon name and logo should become per-salon configuration.
