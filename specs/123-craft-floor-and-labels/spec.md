# Spec 123 — Craft floor and plain labels (requirements)

This changes spec 106 §6 (the landing's FAQ no longer animates its height) and the landing's section labels, which
were set in tracked capitals.

## 1. What was asked

Apply the `frontend-standard` skill (and `project-standard` where it touches the repository) to the frontend, with
Crivo's specs 22 and 31 as the worked example. An audit came first (`references/review.md`); its scores were 3 for
accessibility, performance, responsive and integrity, and 2 for theming. The fixes that are the craft floor went in
without a verdict. What changes the identity was shown on a before-and-after page, pair by pair, and the user
approved every pair.

## 2. The craft floor (no change to the identity)

| Rule | What changed |
|---|---|
| Typed text is 16 px on the phone, the body size from `sm:` up | `--text-field` (1rem) and the `text-field` token; `Input`, `Textarea`, `Select` and every raw field use `text-field sm:text-body` or `sm:text-small` |
| The browser's surfaces follow the theme | `color-scheme` per theme (`html`, `html.dark`), `accent-color`, `caret-color`, `scrollbar-color`, `::selection` in `frontend/src/index.css` |
| `overflow-x: clip` on `html` and `body`; nothing sized by `100vw` | the compile output dock is as wide as its status row allows, not `100vw` |
| Headings balance, running text is `pretty` | base layer of `frontend/src/index.css` |
| No `transition-all`, no transition of a layout property or `box-shadow` | the landing's six `transition-all` name their properties; the nav underline grows by `scaleX` |
| A hover style only where a pointer hovers; a pressed button sinks 1 px | `future.hoverOnlyWhenSupported` in `frontend/tailwind.config.ts`; `active:translate-y-px` on `Button` |
| An error with a known cause says it and what to do | a network failure in the sign-in forms says the server could not be reached; the compile server's error is not "Something went wrong"; "Please" cut |

## 3. The identity changes (approved on the before-and-after page)

1. **No tracked capitals on labels.** The landing's section labels and the footer's column heads are in sentence
   case, untracked, in the text face. No stamp, seal or wordmark in Inkstave needs capitals, so the list of
   exceptions is empty.
2. **No middle dot between facts.** A comma, a colon or parentheses join them, in both languages: the history
   line (`v3, 2 changes`), comments (`(edited)`, `Message deleted on …`), Git tokens, the compile log
   (`failure in 2.5 s (exit 1)`, a no-break space before the unit), the agent's file list
   (`main.tex (2 hunks)`), a pending e-mail and the landing's strings.
3. **The FAQ answer takes its room at once.** It no longer animates its height; the text settles in by opacity and
   4 px of slide (`faq-settle`, `--motion-base`), and closing is instant. Under reduced motion nothing moves.
4. **The landing's hover shadow appears at once.** The card still rises by `transform`; only the shadow stopped
   animating.

## 4. Rule and guarantee

| Rule | Guarantee |
|---|---|
| No `transition-all`; no transition of a layout property, `grid-template-*` or `box-shadow` | `frontend/tests/craft-floor.test.ts` |
| No `100vw`; `overflow-x: clip` on `html` and `body`, `hidden` nowhere | same test |
| No coloured bar down one side of a rounded box | same test |
| Fields at 16 px on the phone, in the shared components and at every call site | same test |
| `color-scheme` per theme, accent, caret, scrollbar and selection themed | same test |
| Headings balance, running text pretty; hover only where it is supported | same test |
| No label in tracked capitals; exceptions in `CAPITALS`, each with its reason | same test |
| No middle dot in `frontend/src`; exceptions in `DOTS`, each with its reason | same test |
| A network failure at sign-in names the cause | `frontend/src/modules/auth/login.test.tsx` |

## 5. Out of scope

- A `loading` state inside `Button` (progress in the control, no width jump) and `cursor: not-allowed` on a
  disabled button: recorded in `docs/known-gaps.md`.
- The landing's `ink-underline` (a `background-size` transition) is the landing's own motion under spec 106 §6.
