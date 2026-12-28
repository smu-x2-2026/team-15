import { readFile, stat } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import ts from "typescript";

const suffixes = ["", ".ts", ".tsx", ".json"];
async function locate(from, name) {
  if (!name.startsWith(".")) throw new Error(`${from} imports the package "${name}", which the worker cannot include`);
  for (const suffix of suffixes) {
    const file = join(dirname(from), name + suffix);
    if ((await stat(file).catch(() => null))?.isFile()) return file;
  }
  throw new Error(`${from} imports "${name}", but no such file exists`);
}

// Turns one server file and everything it imports into a single expression that evaluates to its exports.
export async function bundle(entry, root = process.cwd()) {
  const key = file => relative(root, file).replaceAll("\\", "/");
  const modules = new Map();
  async function add(file) {
    if (modules.has(key(file))) return;
    modules.set(key(file), "");
    const text = await readFile(file, "utf8");
    if (file.endsWith(".json")) {
      modules.set(key(file), `(module) => { module.exports = ${JSON.stringify(JSON.parse(text))}; }`);
      return;
    }
    const { outputText } = ts.transpileModule(text, { fileName: file, compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
    } });
    const paths = {};
    for (const [, name] of outputText.matchAll(/\brequire\("([^"]+)"\)/g)) {
      const target = await locate(file, name);
      paths[name] = key(target);
      await add(target);
    }
    modules.set(key(file), `(module, exports, load) => { const require = name => load(${JSON.stringify(paths)}[name]);\n${outputText}\n}`);
  }
  await add(join(root, entry));
  const table = [...modules].map(([name, code]) => `${JSON.stringify(name)}: ${code}`).join(",\n");
  return `(() => {
const table = {\n${table}\n};
const cache = {};
const load = name => {
  if (cache[name]) return cache[name].exports;
  const module = cache[name] = { exports: {} };
  table[name](module, module.exports, load);
  return module.exports;
};
return load(${JSON.stringify(key(join(root, entry)))});
})()`;
}
