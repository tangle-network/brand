import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative } from "node:path";
import { build } from "esbuild";
import { build as viteBuild } from "vite";
import { assertLightGraph, emittedGraph, reachableGraph } from "./graph.mjs";

const fixtures = ["primitives", "root", "markdown", "editor"];
const sourceDirectory = import.meta.dirname;

/** Extend the existing clean npm consumer; never resolve UI from workspace source. */
export async function runUiImportFixtures({ root, consumerDirectory, installedDirectory }) {
  const entries = join(consumerDirectory, "ui-imports");
  mkdirSync(entries, { recursive: true });
  for (const name of [...fixtures, "runtime"]) {
    cpSync(join(sourceDirectory, `${name}.mjs`), join(entries, `${name}.mjs`));
  }

  const manifest = JSON.parse(readFileSync(join(installedDirectory, "package.json"), "utf8"));
  // Both shared and story styles must survive tree shaking. JavaScript stays removable.
  assert.deepEqual(manifest.sideEffects, ["./src/styles/*.css", "./src/story/**/*.css"]);
  assert.ok(!lstatSync(installedDirectory).isSymbolicLink(), "UI must be a packed npm dependency, not a source link");

  const graphs = {};
  for (const fixture of fixtures) {
    const result = await viteBuild({
      root: consumerDirectory, configFile: false, logLevel: "error",
      build: {
        write: false, minify: false, sourcemap: false, target: "es2022",
        lib: { entry: join(entries, `${fixture}.mjs`), formats: ["es"], fileName: "entry" },
        outDir: join(consumerDirectory, "ui-imports-vite", fixture),
      },
    });
    const resources = (Array.isArray(result) ? result : [result]).flatMap((value) => value.output);
    const outputs = Object.fromEntries(resources.filter((value) => value.type === "chunk").map((value) => [value.fileName, {
      ...(value.isEntry ? { entryPoint: `ui-imports/${fixture}.mjs` } : {}),
      inputs: Object.fromEntries(Object.entries(value.modules).map(([id, module]) => {
        assert.ok(id.startsWith(`${consumerDirectory}/`) || id.startsWith("\0"), `Vite input outside clean consumer: ${id}`);
        return [relative(consumerDirectory, id), { bytesInOutput: module.renderedLength }];
      })),
      imports: [
        ...value.imports.map((path) => ({ path, kind: "import-statement" })),
        ...value.dynamicImports.map((path) => ({ path, kind: "dynamic-import" })),
      ].map((dependency) => ({ ...dependency, external: !resources.some((resource) => resource.fileName === dependency.path) })),
    }]));
    assert.equal(emittedGraph({ outputs }).external.length, 0, `${fixture}: the consumer must bundle its dependencies`);
    const entry = `ui-imports/${fixture}.mjs`;
    graphs[fixture] = { all: reachableGraph({ outputs }, entry), initial: reachableGraph({ outputs }, entry, { followDynamic: false }) };
  }

  for (const fixture of ["primitives", "root"]) assertLightGraph(graphs[fixture].all);
  assert.ok(graphs.markdown.all.modules.some((name) => /\/(?:shiki|@shikijs\/[^/]+)\//.test(name)),
    "markdown must keep syntax highlighting");
  assert.deepEqual(graphs.markdown.initial.modules.filter((name) =>
    /\/(?:shiki|@shikijs\/[^/]+|react-syntax-highlighter|highlight\.js|lowlight|prismjs|refractor)\//.test(name)), [],
  "markdown must fetch the syntax engine only when it is needed");
  for (const peer of ["@tiptap/core", "@tiptap/react"]) {
    assert.ok(graphs.editor.all.modules.some((name) => name.includes(`/${peer}/`)), `editor must retain ${peer}`);
  }

  // esbuild splits differently. It must keep `/primitives` light too; at the package root it does not.
  const esbuilt = await build({
    absWorkingDir: consumerDirectory, entryPoints: [join(entries, "primitives.mjs")],
    outdir: join(consumerDirectory, "ui-imports-output"), entryNames: "entry",
    bundle: true, splitting: true, treeShaking: true, format: "esm", platform: "browser", target: "es2022",
    define: { "process.env.NODE_ENV": '"production"' }, conditions: ["browser", "production"],
    mainFields: ["browser", "module", "main"], metafile: true, write: false, logLevel: "error",
  });
  assertLightGraph(reachableGraph(esbuilt.metafile, "ui-imports/primitives.mjs"));

  // Run the packed components. External React shares the renderer instance.
  const runtime = join(consumerDirectory, "ui-imports-runtime.cjs");
  await build({
    absWorkingDir: consumerDirectory, entryPoints: [join(entries, "runtime.mjs")],
    outfile: runtime, bundle: true, platform: "node", format: "cjs", target: "node22",
    external: ["react", "react-dom", "react-dom/*"],
    // Exercise the packed ESM dependency graph, as Vite does. The legacy
    // highlighter CJS main has different default-export interop.
    mainFields: ["module", "main"],
    define: { "process.env.NODE_ENV": '"production"' }, logLevel: "error",
  });
  const require = createRequire(join(root, "package.json"));
  const bootstrap = join(consumerDirectory, "ui-imports-bootstrap.cjs");
  writeFileSync(bootstrap, `
const { JSDOM } = require(${JSON.stringify(require.resolve("jsdom"))});
const dom = new JSDOM('<div id="root"></div>', { url: 'https://consumer.invalid/', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Element', 'Node', 'DOMParser', 'MutationObserver']) {
  Object.defineProperty(globalThis, name, { value: dom.window[name], configurable: true });
}
for (const name of ['getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame']) globalThis[name] = dom.window[name].bind(dom.window);
require('./ui-imports-runtime.cjs').verify().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => dom.window.close());
`);
  execFileSync(process.execPath, [bootstrap], {
    cwd: consumerDirectory, stdio: "inherit", timeout: 600000,
    env: { ...process.env, NODE_ENV: "production" },
  });
}
