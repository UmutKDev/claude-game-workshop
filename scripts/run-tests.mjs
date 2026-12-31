#!/usr/bin/env node
// Runs every *.test.mjs under tests/, plugins/ and examples/. On Node 21 and later this equals
//   node --test "tests/**/*.test.mjs" "plugins/**/*.test.mjs" "examples/**/*.test.mjs"
// Listing the files here keeps "npm test" working on Node 18 and 20 too, where the test runner
// does not expand glob patterns itself.
// The files that start a browser come last and one by one: side by side they take the processor from each other
// on a small machine, and a test that listens for a sound at the right moment fails.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { ROOT, walk } from './lib/repo.mjs'

const files = ['tests', 'plugins', 'examples'].flatMap((dir) => walk(`${ROOT}${dir}`).filter((f) => f.endsWith('.test.mjs')).map((f) => `${dir}/${f}`))
if (!files.length) {
  console.error('no *.test.mjs files found under tests/, plugins/ or examples/')
  process.exit(1)
}
const startsBrowser = (file) => readFileSync(`${ROOT}${file}`, 'utf8').includes('kit/browser.mjs')
const groups = [files.filter((file) => !startsBrowser(file)), ...files.filter(startsBrowser).map((file) => [file])]
const results = groups.filter((group) => group.length).map((group) => spawnSync(process.execPath, ['--test', ...group], { cwd: ROOT, stdio: 'inherit' }).status)
process.exit(results.every((status) => status === 0) ? 0 : 1)
