/**
 * The mechanical part of the craft floor (frontend-standard, references/craft.md; spec 123): what a machine
 * can see in the source. The judged part (the eight states of a control, the four of a data region) is
 * reviewed on the running app.
 */
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { classStrings, cssFiles, cssRules, sourceFiles } from "./helpers/sources";

/** Properties that move the layout or repaint each frame: never transitioned. */
const COSTLY =
  /\b(all|width|height|min-width|max-width|min-height|max-height|top|left|right|bottom|margin|padding|box-shadow|grid-template-rows|grid-template-columns)\b/;

function cssTransitions(): string[] {
  return cssFiles().flatMap(({ name, css }) =>
    [...css.matchAll(/transition(?:-property)?\s*:([^;}]+)/g)]
      .filter((m) => COSTLY.test(m[1].replace(/var\([^)]*\)/g, "")))
      .map((m) => `${name}: transition:${m[1].trim()}`),
  );
}

function classTransitions(): string[] {
  return sourceFiles().flatMap(({ name, code }) =>
    [...code.matchAll(/transition-(all\b|\[[^\]]*\])/g)]
      .filter((m) => m[1] === "all" || COSTLY.test(m[1].replace(/_/g, " ")))
      .map((m) => `${name}: ${m[0]}`),
  );
}

/** The classes of a string that apply at every width (no `sm:`, `hover:` or other variant). */
function unprefixed(classes: string): string[] {
  return classes.split(/\s+/).filter((c) => c !== "" && !c.includes(":"));
}

const SMALL_TEXT = /^text-(?:xs|sm|small|body|\[)/;

/** `--text-field` is 1rem: the 16px that keeps iOS from zooming. */

/**
 * The elements that take typed text; under 16 px on the phone iOS Safari zooms the page into them. The
 * attributes run to the next `<`, not the next `>`, which an arrow function in a handler also writes.
 */
const FIELD = /<(Input|Textarea|SelectTrigger|input|textarea|select)\b([^<]*?)className="([^"]*)"/g;

function smallFields(): string[] {
  return sourceFiles().flatMap(({ name, code }) =>
    [...code.matchAll(FIELD)]
      .filter((m) => !/type="(?:checkbox|radio|file|hidden|range|color)"/.test(m[2]))
      .filter((m) => unprefixed(m[3]).some((c) => SMALL_TEXT.test(c)))
      .map((m) => `${name}: <${m[1]} className="${m[3]}">`),
  );
}

/**
 * Selector or file → why it may set capitals or track its letters: only an object (a stamp, a seal, a
 * wordmark) has capitals of its own. Empty: every label is in sentence case (spec 123).
 */
const CAPITALS: Record<string, string> = {};

/** File → why it may write a middle dot. Empty: facts are joined by a comma, a colon or parentheses. */
const DOTS: Record<string, string> = {};

function trackedCssRules(): string[] {
  return cssRules()
    .filter(({ body }) => {
      const tracked = [...body.matchAll(/letter-spacing:\s*([\d.]+)em/g)].some((m) => Number(m[1]) > 0.03);
      return /text-transform:\s*uppercase|small-caps/.test(body) || tracked;
    })
    .filter(({ selector }) => !CAPITALS[selector])
    .map(({ name, selector }) => `${name}: ${selector}`);
}

function trackedClasses(): string[] {
  return sourceFiles()
    .filter(({ name }) => !CAPITALS[name])
    .flatMap(({ name, code }) =>
      classStrings(code)
        .filter((c) => /(?:^|\s)(?:[\w-]+:)*(?:uppercase|tracking-(?:wide|wider|widest|\[\d))/.test(c))
        .map((c) => `${name}: ${c}`),
    );
}

describe("craft floor", () => {
  it("never transitions all properties, nor one that moves the layout or repaints", () => {
    expect([...cssTransitions(), ...classTransitions()]).toEqual([]);
  });

  it("never sizes a box by 100vw, which counts the scrollbar and makes the page scroll sideways", () => {
    const css = cssFiles().flatMap(({ name, css }) =>
      [...css.matchAll(/[^;{}]*100vw[^;}]*/g)].map((m) => `${name}: ${m[0].trim()}`),
    );
    const classes = sourceFiles().flatMap(({ name, code }) =>
      [...code.matchAll(/[\w:-]*\[[^\]]*100vw[^\]]*\]/g)].map((m) => `${name}: ${m[0]}`),
    );
    expect([...css, ...classes]).toEqual([]);
  });

  it("clips horizontal overflow on html and body without making them scroll containers", () => {
    const base = cssFiles().find((f) => f.name === "index.css")!.css;
    for (const selector of ["html", "body"]) {
      const blocks = [...base.matchAll(new RegExp(`\\n\\s*${selector} \\{([^}]*)\\}`, "g"))].map((m) => m[1]);
      expect(blocks.join("\n"), selector).toMatch(/overflow-x:\s*clip/);
    }
    const hidden = cssFiles()
      .filter((f) => /overflow-x:\s*hidden/.test(f.css))
      .map((f) => f.name);
    const classes = sourceFiles()
      .filter((f) => /\boverflow-x-hidden\b/.test(f.code))
      .map((f) => f.name);
    expect([...hidden, ...classes]).toEqual([]);
  });

  it("puts no coloured bar down one side of a rounded box", () => {
    const wrong = sourceFiles().flatMap(({ name, code }) =>
      classStrings(code)
        .filter((c) => /(?:^|\s)rounded(?:-|\s|$)/.test(c) && /(?:^|\s)border-l-(?:[2-9]|\[)/.test(c))
        .map((c) => `${name}: ${c}`),
    );
    expect(wrong).toEqual([]);
  });

  it("sets text fields at 16px on the phone, so iOS does not zoom into them", () => {
    expect(cssFiles().find((f) => f.name === "index.css")!.css).toMatch(/--text-field:\s*1rem;/);
    for (const file of ["input", "textarea", "select"]) {
      const code = readFileSync(`src/components/ui/${file}.tsx`, "utf-8");
      const base = classStrings(code).find((c) => c.includes("border-control-edge"))!;
      expect(unprefixed(base), file).toContain("text-field");
      expect(
        unprefixed(base).filter((c) => SMALL_TEXT.test(c)),
        file,
      ).toEqual([]);
    }
    expect(smallFields()).toEqual([]);
  });

  it("themes the browser's own surfaces: color-scheme per theme, selection, caret and accent", () => {
    const base = cssFiles().find((f) => f.name === "index.css")!.css;
    expect(base).toMatch(/\bhtml \{[^}]*color-scheme:\s*light/);
    expect(base).toMatch(/html\.dark \{[^}]*color-scheme:\s*dark/);
    for (const property of ["accent-color", "caret-color", "scrollbar-color"]) {
      expect(base, property).toMatch(new RegExp(`${property}:\\s*hsl\\(var\\(--`));
    }
    expect(base).toMatch(/\n\s*::selection \{/);
  });

  it("balances headings and sets running text pretty, once, in the base layer", () => {
    const base = cssFiles().find((f) => f.name === "index.css")!.css;
    expect(base).toMatch(/h1, h2, h3, h4\) \{\s*text-wrap:\s*balance/);
    expect(base).toMatch(/text-wrap:\s*pretty/);
  });

  it("shows a hover style only where a pointer can hover", () => {
    expect(readFileSync("tailwind.config.ts", "utf-8")).toMatch(/hoverOnlyWhenSupported:\s*true/);
  });

  it("sets no label in tracked capitals: only the objects listed, each with why", () => {
    expect([...trackedCssRules(), ...trackedClasses()]).toEqual([]);
    for (const reason of Object.values(CAPITALS)) expect(reason.length).toBeGreaterThan(20);
  });

  it("joins no facts with middle dots: a comma, a colon or parentheses say it as the language writes", () => {
    const code = (text: string) => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    const wrong = sourceFiles()
      .filter(({ name, code: text }) => !DOTS[name] && code(text).includes("\u00b7"))
      .map(({ name }) => name);
    expect(wrong).toEqual([]);
    for (const reason of Object.values(DOTS)) expect(reason.length).toBeGreaterThan(20);
  });
});
