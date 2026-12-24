# §6 — Styling

*[Index](README.md) · [← §5 Text and languages](05-text-and-languages.md)*

---

## 6.1 Plain CSS, one file per component

No CSS framework, no CSS-in-JS, no preprocessor. A component that needs styles has a `.css` file of the same name beside it and imports it at the top of its module:

```tsx
import 'src/components/launch/LaunchScreen.css';
```

Vite collects those imports into one stylesheet at build time. Class names are namespaced by hand with the component's own name — `launch-screen`, `launch-screen-title` — because there is no scoping mechanism and a collision would be silent.

`src/index.css` is the only global stylesheet: the theme variables, the `body`, the React root, and the focus ring.

## 6.2 One theme, and it is dark

[§1](../functional/specs/01-premise-and-constraints.md) fixes a dark theme only — no light theme, no switch, no system preference to follow. So the variables in `src/index.css` are *the* colors rather than one theme's set of them, and there is no second block to keep in step.

Every color is written as a variable and used through `var(--…)`. A color written inline in a component is a bug: it is what makes a later change to the palette a search-and-replace across the tree.

**`body` also declares `color-scheme: dark`**, for what the browser draws itself and no variable reaches: a checkbox's box, a picker's dropped list, a scrollbar.

**Two colors are repeated in `src/config/AppConfig.ts`**, the one exception. Where the window draws its own title bar ([§1.4](01-architecture.md#14-what-the-main-process-does-at-startup)) Electron paints the window buttons, so `TITLE_BAR_CONFIG` carries the values of `--colors-background-primary` and `--colors-text-primary` and has to be changed with them.

The groups are:

| Group | What it covers |
| --- | --- |
| Surfaces | The four backgrounds — page, section, raised, field — and the two interactive backgrounds, the overlay and the two shadows |
| Text and lines | The three strengths of text, the accent with the ink written on it, and the two borders |
| States | Danger in its several strengths, warning, disabled, the green a positive amount is printed in, and the violet that marks a category a rule assigned rather than one the user set |
| Charts | Five series colors, eleven slice colors, a grid and an axis. A chart names a series by its number and a slice by its rank rather than either by a color, so two charts never draw the same thing two different ways |
| Fonts | The three families, described below |
| Focus | The one ring, described below |

- **The family is warm**: an ink that keeps a trace of brown, solid warm hairlines rather than a translucent white, and a brass accent.
- **The four surfaces are a scale, darkest to lightest**: field, page, section, raised. The page is what a screen is drawn on; a section — a card, a dialog, the sidebar — sits on it; a raised surface is a control on a section; a field is sunk below the page. A component picks the one its depth calls for.
- **The three strengths of text are roles, not sizes**: what is being read, what qualifies it, and the small uppercase labels.
- **On an accent background the text is `--colors-text-on-accent`**, never the page's background color.
- **The first five slice colors are the series colors**, by reference. There are eleven because the breakdown by type has at most eleven types ([§3.1](../functional/specs/03-portfolio.md#31-behaviour)).

**The charts are SVG** (D8), so a `stroke` is `var(--colors-chart-series-1)` in the markup like any other color. The three files that import the library — `LineChart.tsx`, `PieChart.tsx` and `BarChart.tsx` in `src/components/common/` — are also the only ones that turn a series number or a slice rank into a variable name.

**There are three families and each has one job.**

- **`--font-family` is what the application is read in**: Inter, at weights 300 and 700, bundled through `@fontsource/inter` and imported in `src/index.tsx`, so the three platforms draw the same page and nothing is fetched at runtime.
- **`--font-family-display` is for what names a thing**: a screen's title, a dialog's, the application's name, and the few figures a screen exists to state. It is a system stack of old-style serifs. Never a paragraph, and at most a title and one figure on a screen.
- **`--font-family-mono` is for what has to line up under itself**: the small uppercase labels, a table's headings and figures, a path, a date field, a schema version.

`body` sets the size and the leading rather than leaving them to the browser's sixteen, so that a control saying `font: inherit` is the size of the text around it.

## 6.3 The focus ring

One rule, in `src/index.css`, on `:focus-visible`:

```css
:focus-visible {
	outline: none;
	box-shadow: var(--focus-ring);
}
```

It is a shadow so that it follows the control's own shape, `:focus-visible` so that a pointer click stays quiet, and starts with a dark hairline so that it shows on an accent-filled control too.

**Every focusable control shows this ring and none of them draws its own.** A control that genuinely has to override it must say why in a comment next to the override. Where something would clip the ring, give it room rather than dropping it.

This is also why anything clickable is a real `<button>` or `<a>` and never a clickable `<div>`: the keyboard has to reach it and activate it, and the ring has to have something to draw around.

Three overrides exist, each with its reason beside it: `DecimalField` draws the ring on the box around its input, `DateField` puts it back on the calendar's days where the library draws an outline, and `PieChart` takes the browser's outline off a clicked sector, which is not a control.

## 6.4 A library's stylesheet

`react-datepicker` is the only dependency that ships CSS, and it ships a light calendar. `DateField.tsx` imports it and `DateField.css` overrides it to the theme: the surfaces, the borders, the text, the selected day and the focus outline.

**It also puts an element of its own beside the input while the calendar is open**, so `.date-field` spaces its refusal with a margin and not a `gap`: a gap would make the field grow as the calendar opens and move every control beside it.

The drag library (D10) ships none: `RulesTable` styles its own handle and dragged row, and writes the row's transform by hand rather than importing the transitive `@dnd-kit/utilities`. It does add a visually hidden live region, which the translated drag announcements are read out from.

---

[← §5 Text and languages](05-text-and-languages.md) · [§7 Testing →](07-testing.md)
