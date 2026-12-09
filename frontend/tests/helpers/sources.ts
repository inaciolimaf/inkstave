/** Vitest runs with `css: false`, so a test of a CSS rule or a class string reads the files from disk. */
import { readdirSync, readFileSync } from "node:fs";

function files(extension: RegExp): string[] {
  return readdirSync("src", { recursive: true, encoding: "utf-8" })
    .filter((path) => extension.test(path) && !/\.(test|spec)\./.test(path) && !path.startsWith("test/"))
    .sort();
}

/** Every stylesheet under `src/`, without comments, named by its path inside `src/`. */
export function cssFiles(): { name: string; css: string }[] {
  return files(/\.css$/).map((name) => ({
    name,
    css: readFileSync(`src/${name}`, "utf-8").replace(/\/\*[\s\S]*?\*\//g, ""),
  }));
}

/** Every TypeScript source under `src/` except tests, named by its path inside `src/`. */
export function sourceFiles(): { name: string; code: string }[] {
  return files(/\.tsx?$/).map((name) => ({ name, code: readFileSync(`src/${name}`, "utf-8") }));
}

/** The flat rules (`selector { body }`) of every stylesheet; at-rule wrappers are skipped. */
export function cssRules(): { name: string; selector: string; body: string }[] {
  return cssFiles().flatMap(({ name, css }) =>
    [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ name, selector: m[1].trim(), body: m[2] })),
  );
}

/** The string literals that hold classes: `className="..."`, and the quoted strings of `cn(...)`/`cva(...)`. */
export function classStrings(code: string): string[] {
  return [...code.matchAll(/"([^"\n]*)"|`([^`]*)`/g)]
    .map((m) => m[1] ?? m[2])
    .filter((text) => /(?:^|\s)[a-z][\w-]*(?:-[\w[\]/.%(),]+)+/.test(text));
}
