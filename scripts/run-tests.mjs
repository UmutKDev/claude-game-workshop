#!/usr/bin/env node
// Runs every *.test.mjs under tests/, plugins/ and examples/. On Node 21 and later this equals
//   node --test "tests/**/*.test.mjs" "plugins/**/*.test.mjs" "examples/**/*.test.mjs"
// Listing the files here keeps "npm test" working on Node 18 and 20 too, where the test runner
// does not expand glob patterns itself.
import { spawnSync } from 'node:child_process'
import { ROOT, walk } from './lib/repo.mjs'

const files = ['tests', 'plugins', 'examples'].flatMap((dir) => walk(`${ROOT}${dir}`).filter((f) => f.endsWith('.test.mjs')).map((f) => `${dir}/${f}`))
if (!files.length) {
  console.error('no *.test.mjs files found under tests/, plugins/ or examples/')
  process.exit(1)
}
process.exit(spawnSync(process.execPath, ['--test', ...files], { cwd: ROOT, stdio: 'inherit' }).status ?? 1)
