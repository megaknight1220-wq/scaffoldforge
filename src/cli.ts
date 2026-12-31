#!/usr/bin/env node
import {parseArgs} from 'node:util';
import {createInterface} from 'node:readline/promises';
import {features, generate, languages} from './core.js';

async function main() {
  const {values} = parseArgs({options:{
    name:{type:'string'}, language:{type:'string'}, features:{type:'string'},
    'dry-run':{type:'boolean'}, help:{type:'boolean',short:'h'}
  }});
  const usage = 'scaffoldforge --name demo --language <' + languages.join('|') +
    '> [--features ' + features.join(',') + '] [--dry-run]\nOmit required flags in a terminal for the wizard.';
  if (values.help) return console.log(usage);
  let {name, language, features: choices} = values;
  if (!name || !language) {
    if (!process.stdin.isTTY) throw Error(usage);
    const rl = createInterface({input:process.stdin,output:process.stdout});
    try {
      name ||= await rl.question('Project name: ');
      language ||= await rl.question('Language (' + languages.join('/') + '): ');
      choices ??= await rl.question('Optional features (' + features.join(',') + ' or Enter): ');
    } finally { rl.close(); }
  }
  const dry = !!values['dry-run'];
  const paths = generate(name,language,choices ? choices.split(',').map(s=>s.trim()) : [],dry);
  console.log((dry ? 'Would create ' : 'Created ') + name + '/');
  for (const path of paths) console.log('  ' + path);
  if (!dry) console.log('Next: cd ' + name + ' and review README.md');
}
main().catch(error => {
  console.error('ScaffoldForge: ' + error.message + '\nRun with --help for usage.');
  process.exitCode = 1;
});
