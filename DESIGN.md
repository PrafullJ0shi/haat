# Haat design system

Haat is a print catalogue, set like a magazine inventory. Rules, columns and type do the work. Decoration does not.

## Colour

One accent. Everything else is paper, ink, or a hairline.

| Token | Hex | Use |
| --- | --- | --- |
| `--paper` | `#F3F0E8` | Page background |
| `--paper-2` | `#E7E2D6` | Empty image wells, alternating table rows |
| `--ink` | `#1C1915` | Text, rules that are structural (header, totals) |
| `--muted` | `#5E584E` | Secondary text. 6.2:1 on paper |
| `--rule` | `#CFC8BA` | Hairline dividers. Never used as text |
| `--accent` | `#8F2D22` | Prices, current nav, errors, focus, chart bars, the deal clock |

`--accent` on `--paper` is 7.2:1. Paper text on an accent fill is the same ratio. No second hue, no tint scale, no gradients, no glows, no drop shadows.

## Type

Two families. No others.

1. **Newsreader** — names, titles, body, the pull quote. Optical serif, used at its natural weights 400, 500 and 600. Italics only for the pull quote.
2. **IBM Plex Mono** — prices, navigation, labels, tables, the clock, order ids, meta. Weights 400 and 500.

Fallback if a file fails to load: `"Iowan Old Style", Palatino, Georgia` for the serif, and `ui-monospace, "Courier New", monospace` for the mono. Those are fallbacks, not alternate designs.

### Type scale

Fixed. Do not insert sizes between these steps.

| Token | Size | Line height | Use |
| --- | --- | --- | --- |
| `--text-xs` | 12px | 1.4 | Mono labels, table headers, chart axis |
| `--text-sm` | 14px | 1.45 | UI, table cells, meta |
| `--text-md` | 16px | 1.5 | Body |
| `--text-lg` | 20px | 1.35 | Product names |
| `--text-xl` | 28px | 1.2 | Section headings |
| `--text-2xl` | 40px | 1.15 | View titles (checkout, product, admin) |
| `--text-3xl` | 72px | 1.0 | The word "Haat" on the home page only |

The home hero is that word plus one line of body text. No kicker, no eyebrow, no second sentence.

## Spacing

Base unit 4px. Use only these steps.

| Token | px |
| --- | --- |
| `--space-1` | 4 |
| `--space-2` | 8 |
| `--space-3` | 12 |
| `--space-4` | 16 |
| `--space-5` | 24 |
| `--space-6` | 32 |
| `--space-7` | 48 |
| `--space-8` | 64 |
| `--space-9` | 96 |

## Grid

- Page width: `1120px`, centred.
- Outer margin: 24px, reduced only by the viewport when it is narrower than the page.
- Columns: 12.
- Column gap: 24px.
- Row gap between stacked regions: 48px.

The shop spread places filters in columns 1–4, the catalogue in columns 5–12, and the deal, top-rated and trending lists back in columns 1–4 under the filters. Below 800px everything is one column, in this order: filters, catalogue, deal and lists.

Corners are square. Borders are 1px solid `--rule` or `--ink`. Focus is a 2px `--accent` outline, offset by 3px, on every interactive control.

## Images

Product photographs share one treatment: 4:5 crop, 800×1000, JPEG, a 1px `--rule` frame, and no overlay. The same frame is used in the grid, the deal and the product view.

## Motion

No entrance animation. The deal clock updates its text in place. `prefers-reduced-motion` removes any remaining transition.
