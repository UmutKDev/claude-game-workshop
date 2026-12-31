import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL(`../../plugins/${path}`, import.meta.url), 'utf8')
const words = (text) => text.split(/\s+/).filter(Boolean).length
const template = read('studio-team/skills/design-documents/references/art-bible.md')
const block = template.match(/^````markdown\n([\s\S]*?)\n````$/m)[1]

// Whoever finds, makes, places or judges something visible reads the page. A plugin is installed alone, so each names the file itself.
const READERS = [
  'render-pipeline/agents/technical-artist.md', 'render-pipeline/agents/frame-reviewer.md',
  'render-pipeline/skills/staged-scene-build/SKILL.md', 'render-pipeline/skills/add-layer/SKILL.md',
  'asset-pipeline/agents/asset-librarian.md', 'asset-pipeline/skills/asset-sourcing/SKILL.md', 'asset-pipeline/skills/import-checklist/SKILL.md',
  'blender-bridge/skills/blockout-to-model/SKILL.md',
  'hit-feel/agents/combat-feel-engineer.md',
  'studio-team/agents/level-designer.md', 'studio-team/agents/ux-designer.md',
]

test('every role that finds, makes, places or judges something visible reads the art bible', () => {
  assert.deepEqual(READERS.filter((file) => !read(file).includes('design/art-bible.md')), [])
})

test('the art bible template leaves room under its limits and carries its own rules of use', () => {
  assert.ok(block.split('\n').length <= 90, 'lines')
  assert.ok(words(block) <= 800, `${words(block)} words`)
  for (const answer of ['**fits**', '**does not\nfit**', '**the bible does not say**', '**not looked at**']) assert.ok(block.includes(answer), answer)
  assert.match(block, /When two rules disagree/)
})

const example = readFileSync(new URL('../../examples/duskway/design/art-bible.md', import.meta.url), 'utf8')

test('the art bible of the example game keeps the limits it is an example for', () => {
  assert.ok(example.split('\n').length <= 121, 'lines')
  assert.ok(words(example) <= 1200, `${words(example)} words`)
})

for (const [name, page] of [['the template', block], ['the example game', example]]) test(`every rule of ${name} has its own number, a must or a should, and one mark`, () => {
  const rules = page.split('\n').filter((line) => /^(\| |- )[A-Z]\d+ /.test(line))
  assert.ok(rules.length >= 15, `${rules.length} rules`)
  const numbers = rules.map((line) => line.match(/[A-Z]\d+/)[0])
  assert.equal(new Set(numbers).size, numbers.length)
  for (const line of rules) {
    assert.equal(line.match(/\[(decided|assumed|open)\]/g)?.length, 1, line)
    if (!/^- X\d/.test(line)) assert.match(line, /^(\| |- )[A-Z]\d+ (must|should) /, line)
  }
})

test('the word limit is stated wherever the line limit of the art bible is', () => {
  for (const file of ['studio-team/skills/design-documents/SKILL.md', 'studio-team/agents/art-director.md', 'studio-team/README.md', 'studio-team/workflows/preproduction.js', 'studio-team/skills/kickoff/SKILL.md']) {
    assert.match(read(file), /1,200 words/, file)
  }
})
