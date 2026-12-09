# Haat design system

Haat is a printed market list that has been allowed to use colour. The page is still a catalogue: columns, rules and type do the organising. Colour marks the structure.

## Colour

Four working colours, plus paper. They are defined as custom properties and used with a job each.

| Token | Hex | Use |
| --- | --- | --- |
| `--ink` | `#1B1714` | Text, the header rule, filled buttons on the admin bar |
| `--saffron` | `#E7B23A` | Marker behind the wordmark, ticker rule, offset blocks, focus ring |
| `--terracotta` | `#9C341C` | Prices, current navigation, errors, the deal clock |
| `--teal` | `#0E5C56` | Primary buttons, chart bars, the second offset block |
| `--clay` | `#C45C26` | Large colour blocks only. Not for small text |
| `--paper` | `#F7F1E6` | Page |
| `--paper-2` | `#EFE4D2` | Empty image wells |
| `--muted` | `#5A5146` | Secondary text. 6.9:1 on paper |

Ink on paper is 15.8:1. Terracotta on paper is 6.4:1. Teal on paper is 7.0:1. Saffron is a fill: ink on saffron is 9.2:1, so small type never sits on saffron in the saffron colour itself.

A soft mesh of these three hues is allowed behind the hero. It is radial and low-contrast, not a rainbow wash. No glass, no blur, no emoji.

## Type

Two families.

1. **Fraunces** — headings, the hero, the pull quote, the ticker. Optical size left on auto. Weights 560 and 700.
2. **Figtree** — body, navigation, forms, tables, prices. Weights 400 and 600.

Fallbacks: `"Iowan Old Style", Palatino, Georgia` for Fraunces, and `"Avenir Next", "Segoe UI", sans-serif` for Figtree.

### Type scale

| Token | Size | Line height | Use |
| --- | --- | --- | --- |
| `--text-xs` | 12px | 1.4 | Labels, table headers, chart axis |
| `--text-sm` | 14px | 1.45 | UI, table cells, meta |
| `--text-md` | 16px | 1.5 | Body |
| `--text-lg` | 20px | 1.35 | Product names |
| `--text-xl` | 28px | 1.2 | Section headings |
| `--text-2xl` | 40px | 1.15 | View titles |
| `--text-3xl` | 72px | 0.95 | The word "Haat" on the home page only |

The hero is that word and one line: "A catalogue of household goods." No kicker and no second sentence. The collage beside it is pictures, not more copy.

## Spacing

Base unit 4px. Steps: 4, 8, 12, 16, 24, 32, 48, 64, 96.

## Grid

Page width 1120px. Twelve columns. Column gap 24px. Below 800px the shop is one column: filters, catalogue, then the deal and the lists.

## Motion

Motion is transform and opacity only.

- Product cards lift and the photograph zooms.
- Links draw an underline.
- Sections fade in through an intersection observer.
- A ticker runs under the header.
- The cart drawer slides.
- The sticky header tightens after a short scroll.
- Buttons shift up by 2px on hover.
- `prefers-reduced-motion` removes transitions, the ticker, the hero drift and the reveal.

## Focus

A custom ring: 2px saffron outline, 3px offset, with a teal outer line. It is not removed.

## Admin

Same type, paper and palette. Fewer motions: no ticker, no card lift, no hero collage. Teal for actions and the chart. Saffron is only the header rule.
