import assert from 'node:assert/strict'
import test from 'node:test'
import { GUIDE_CONFIG, type GuideModule } from '../src/components/preferences/guideConfig.ts'

const REQUIRED_MODULES: readonly GuideModule[] = [
  'home', 'transfers', 'protection', 'pocket', 'investments',
  'simulator', 'academy', 'passport', 'assistant', 'goals',
]

test('defines contextual, actionable guidance for every Nexora module', () => {
  assert.deepEqual(Object.keys(GUIDE_CONFIG).sort(), [...REQUIRED_MODULES].sort())
  for (const module of REQUIRED_MODULES) {
    const steps = GUIDE_CONFIG[module]
    assert.ok(steps.length >= 2, `${module} debe tener al menos dos pasos`)
    for (const step of steps) {
      assert.ok(step.title.length > 3)
      assert.ok(step.body.length > 20)
      assert.ok(step.action.length > 10)
    }
  }
  assert.notEqual(GUIDE_CONFIG.transfers[0].body, GUIDE_CONFIG.protection[0].body)
  assert.match(GUIDE_CONFIG.passport[0].body, /veinte sellos/i)
  assert.match(GUIDE_CONFIG.simulator[1].body, /no representan ganancias aseguradas/i)
})
