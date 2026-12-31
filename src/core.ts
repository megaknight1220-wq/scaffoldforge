import {lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../templates/', import.meta.url));
export const languages = readdirSync(root, {withFileTypes:true})
  .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();

const extras = new Map([
  ['editorconfig', 'root = true\n\n[*]\ncharset = utf-8\nend_of_line = lf\ninsert_final_newline = true\n'],
  ['contributing', '# Contributing\n\nRead README.md, run the tests and include a regression test with fixes.\n']
]);
export const features = [...extras.keys()];

function safePart(part: string) {
  return /^[a-z0-9_.-]+$/i.test(part) && !part.endsWith('.') &&
    !/^(con|prn|aux|nul|com\d|lpt\d|\.git)(\.|$)/i.test(part);
}

// Check every prefix before writing, including on case-sensitive hosts.
export function validatePaths(paths: Iterable<string>) {
  const seen = new Map<string, string>();
  for (const path of paths) {
    const parts = path.split('/');
    if (!parts.every(safePart)) throw Error('Unsafe output path: ' + path);
    let prefix = '';
    for (const [i, part] of parts.entries()) {
      prefix += part;
      const key = prefix.toLowerCase();
      const directory = i < parts.length - 1;
      if (directory) prefix += '/';
      if (seen.has(key) && (!directory || seen.get(key) !== prefix))
        throw Error('Conflicting output paths at ' + path);
      seen.set(key, prefix);
    }
  }
}

export function plan(name: string, language: string, selected: string[]) {
  if (!/^[a-z][a-z0-9_-]{0,63}$/.test(name) || !safePart(name))
    throw Error('Use 1–64 lowercase letters, digits, _ or -, starting with a letter. Avoid Windows device names.');
  if (language === 'typescript' && ['node_modules','favicon.ico'].includes(name))
    throw Error('Reserved npm name. Choose a different --name.');
  if (!languages.includes(language)) throw Error('Choose --language ' + languages.join(', '));
  const folder = join(root, language);
  const {files} = JSON.parse(readFileSync(join(folder, 'manifest.json'), 'utf8'));
  if (!Array.isArray(files) || !files.length) throw Error('Manifest needs a files array');
  if (!files.every(path => typeof path === 'string')) throw Error('Expected string file paths');
  validatePaths(files);
  const result = new Map<string,string>();
  for (const path of files) {
    result.set(path, readFileSync(join(folder, path + '.tpl'), 'utf8').replaceAll('{{name}}', name));
  }
  for (const key of selected) {
    const body = extras.get(key);
    if (!body) throw Error('Choose --features ' + features.join(','));
    const path = key === 'editorconfig' ? '.editorconfig' : 'CONTRIBUTING.md';
    if (result.has(path)) throw Error('Duplicate output: ' + path);
    result.set(path, body);
  }
  validatePaths(result.keys());
  return result;
}

export function generate(name:string, language:string, selected:string[], dry:boolean) {
  const files = plan(name, language, selected);
  const existing = lstatSync(name, {throwIfNoEntry:false});
  if (existing && (!existing.isDirectory() || readdirSync(name).length))
    throw Error(name + ' is occupied or linked. Choose a new name or an empty directory.');
  if (!dry) {
    if (!existing) mkdirSync(name);
    // Create each parent exclusively once. Never merge into an unexpected subtree.
    const created = new Set<string>([name]);
    function ensure(dir:string) {
      if (created.has(dir)) return;
      ensure(dirname(dir));
      mkdirSync(dir);
      created.add(dir);
    }
    for (const [path, body] of files) {
      const dest = join(name,path);
      ensure(dirname(dest));
      writeFileSync(dest,body,{flag:'wx'});
    }
  }
  return [...files.keys()];
}
