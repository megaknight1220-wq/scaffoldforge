# ScaffoldForge

Create a small, tested starter from local text templates. The generator has no runtime dependencies and never installs packages or runs generated code.

## Try it from source

Use Node.js 22 or 24 and npm. From the extracted source directory run

```sh
npm ci --ignore-scripts
npm run build
node dist/cli.js
```

The wizard asks for a name, language and optional features. For scripts, supply both required flags. Use a fresh name for each project.

```sh
node dist/cli.js --name notebook --language python --dry-run
node dist/cli.js --name notebook --language python
node dist/cli.js --name sketch --language typescript --features editorconfig,contributing
node dist/cli.js --name prism --language cpp
```

Read the new README before running anything. Python uses unittest, TypeScript uses tsc and Node's test runner, and C++17 uses CMake and CTest. Optional features add .editorconfig and CONTRIBUTING.md respectively.

Output goes directly under the working directory. Names start with a lowercase ASCII letter and allow lowercase letters, digits, hyphens and underscores up to 64 characters. Windows device names are reserved. Existing destinations must be empty directories. Links and files are refused. Dry runs check the same destination without writing. Use a trusted working directory without concurrent writers. Interrupted writes may leave partial output. Inspect it and retry with a fresh name.

## Terminal demo

```console
$ node dist/cli.js --name prism --language cpp --dry-run
Would create prism/
  README.md
  .gitignore
  CMakeLists.txt
  src/greet.hpp
  src/main.cpp
  tests/greet.cpp
```

## Architecture and templates

`src/cli.ts` handles flags, prompts and diagnostics. In `src/core.ts`, plan reads local manifests and renders UTF-8 text into memory. generate checks the destination and either returns the preview or creates files exclusively.

1. Create a new directory such as `templates/ruby/`. Its name becomes the language flag automatically.
2. Add `manifest.json` listing output paths, for example
   ```json
   {"files":["README.md",".gitignore","src/main.rb","test/main_test.rb"]}
   ```
3. Supply each file with a .tpl suffix, such as `src/main.rb.tpl`. Use literal `{{name}}` for substitution. Use portable, unique relative paths with forward slashes. Avoid links, case collisions, file/directory conflicts and optional feature filenames. Templates are trusted source files. Review them as code.
4. Document prerequisites and build/test commands in README.md.tpl. Add rendering and CLI coverage to test/forge.test.js and run `npm test`.

## Roadmap

Before v0.1.0, review the license and name, validate starters manually across platforms and review CI. Later improvements could include manifest linting and recovery from interrupted writes.

See [contributing](CONTRIBUTING.md) and [security](SECURITY.md). [MIT license draft](LICENSE) pending review.
