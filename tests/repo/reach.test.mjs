// With many skills installed Claude Code lists some by name only, without the description that says when to use them.
// So every knowledge skill has to be named on the way from the two entry points: the method, and a thread's work order.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const plugins = fileURLToPath(new URL('../../plugins/', import.meta.url))
const skills = new Map()
for (const plugin of readdirSync(plugins)) {
  const folder = `${plugins}${plugin}/skills`
  if (existsSync(folder)) for (const name of readdirSync(folder)) skills.set(`${plugin}:${name}`, readFileSync(`${folder}/${name}/SKILL.md`, 'utf8'))
}
const knowledge = [...skills.keys()].filter((id) => !/^disable-model-invocation: true$/m.test(skills.get(id)))

// The skills a skill names: `plugin:skill`, or a neighbour in its own plugin as `skill`.
const namedBy = (id) => [...skills.get(id).matchAll(/([a-z][\w-]+):([a-z][\w-]+)|`([a-z][\w-]+)`/g)].map((m) => (m[3] ? `${id.split(':')[0]}:${m[3]}` : `${m[1]}:${m[2]}`)).filter((name) => knowledge.includes(name))
function steps(start) {
  const found = new Map([[start, 0]])
  for (const id of found.keys()) for (const name of namedBy(id)) if (!found.has(name)) found.set(name, found.get(id) + 1) // a Map visits what is added on the way
  return found
}

for (const start of ['studio-core:gamedev-method', 'studio-team:thread-work-order']) {
  test(`every knowledge skill is at most three names away from ${start}`, () => {
    const found = steps(start)
    // The coordinator's skill is for the project conversation, and nobody is sent there from a session.
    const lost = knowledge.filter((id) => id !== 'studio-coordinator:dispatch-game-work' && !(found.get(id) <= 3))
    assert.deepEqual(lost, [], 'name it where the situation comes up: the routing table of gamedev-method, the flows of thread-work-order, or a neighbour')
  })
}
