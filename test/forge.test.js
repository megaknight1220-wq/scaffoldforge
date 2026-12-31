import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {plan, validatePaths} from '../dist/core.js';

function sandbox(t) {
  const cwd = mkdtempSync(join(tmpdir(),'forge-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  const run = (...args)=>spawnSync(process.execPath,
    [fileURLToPath(new URL('../dist/cli.js',import.meta.url)),...args],
    {cwd,encoding:'utf8',input:''});
  return {cwd,run};
}

for (const [lang,main,spec,command] of [
  ['cpp','src/main.cpp','tests/greet.cpp','ctest'],
  ['typescript','src/main.ts','test/greet.test.js','npm test'],
  ['python','app/__main__.py','tests/test_greet.py','unittest discover']
]) {
  test(lang + ' renders name and test instructions',()=>{
    const files = plan('demo',lang,[]);
    assert.match(files.get(main),/demo/);
    assert.match(files.get(spec),/Hello, Ada!/);
    assert.ok(files.get('README.md').includes(command));
    assert.ok(files.get('.gitignore'));
    assert.ok(!files.has('.editorconfig'));
    if (lang==='typescript') assert.equal(JSON.parse(files.get('package.json')).scripts.build,'tsc');
    if (lang==='cpp') assert.match(files.get('CMakeLists.txt'),/add_test/);
  });
  test(lang + ' preview and disk output agree',t=>{
    const {cwd,run} = sandbox(t);
    const args = ['--name=demo','--language',lang,'--features','editorconfig,contributing'];
    const preview = run(...args,'--dry-run');
    assert.equal(preview.status,0,preview.stderr);
    assert.deepEqual(readdirSync(cwd),[]);
    mkdirSync(join(cwd,'demo'));
    const result = run(...args);
    assert.equal(result.status,0,result.stderr);
    const paths = preview.stdout.trim().split('\n').slice(1).map(s=>s.trim());
    for (const file of [main,spec,'.editorconfig','CONTRIBUTING.md']) assert.ok(paths.includes(file));
    for (const file of paths) assert.doesNotMatch(readFileSync(join(cwd,'demo',file),'utf8'),/{{name}}/);
    assert.equal(run(...args).status,1);
  });
}

test('portable single component names',()=>{
  for (const name of ['','..','../x','a/b','a\\b','C:foo','/tmp','con','lpt1','a.','x\n','a'.repeat(65)])
    assert.throws(()=>plan(name,'cpp',[]),/lowercase/);
});

test('bad arguments fail before writes',t=>{
  const {cwd,run} = sandbox(t);
  for (const args of [[],['--name'],['--unknown'],['--name','../x','--language','cpp'],
    ['--name','demo','--language','unknown'],['--name','demo','--language','cpp','--features','oops']]) {
    const result = run(...args);
    assert.equal(result.status,1);
    assert.match(result.stderr,/--help/);
  }
  assert.equal(run('-h').status,0);
  assert.deepEqual(readdirSync(cwd),[]);
});

test('preserves hidden files, refuses files and directory links',t=>{
  const {cwd,run} = sandbox(t);
  mkdirSync(join(cwd,'full'));
  mkdirSync(join(cwd,'empty'));
  writeFileSync(join(cwd,'full','.keep'),'original');
  writeFileSync(join(cwd,'file'),'original');
  symlinkSync(join(cwd,'empty'),join(cwd,'link'),'junction');
  for (const name of ['full','file','link']) {
    for (const options of [[],['--dry-run']])
      assert.match(run('--name',name,'--language','python',...options).stderr,/occupied/);
  }
  assert.deepEqual(readdirSync(join(cwd,'empty')),[]);
  assert.deepEqual(readdirSync(join(cwd,'full')),['.keep']);
  assert.equal(readFileSync(join(cwd,'full','.keep'),'utf8'),'original');
});

test('rejects conflicting and unsafe template paths before generation',()=>{
  for (const paths of [['a','A'],['a','a/b'],['src/a','Src/b'],['.git/config'],
    ['a/../b'],['CON.txt'],['/absolute'],['a','a'],['a/b','a']])
    assert.throws(()=>validatePaths(paths));
  assert.doesNotThrow(()=>validatePaths(['src/main.ts','src/lib.ts']));
});

test('new destination and reserved npm name',t=>{
  const {cwd,run} = sandbox(t);
  assert.match(run('--name','node_modules','--language','typescript').stderr,/Reserved npm/);
  assert.deepEqual(readdirSync(cwd),[]);
  assert.equal(run('--name','hello','--language','cpp').status,0);
  assert.ok(readFileSync(join(cwd,'hello','README.md'),'utf8').startsWith('# hello'));
});
