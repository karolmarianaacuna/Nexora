import assert from 'node:assert/strict'
import test from 'node:test'
import { AuthService } from '../src/features/auth/service.ts'
import { OnboardingService } from '../src/features/onboarding/service.ts'
import { PassportService, STAMP_DEFINITIONS } from '../src/features/passport/service.ts'
import { MockProvider } from '../src/infrastructure/providers/mock/provider.ts'
import type { OnboardingInput } from '../src/features/auth/models.ts'

const onboarding: OnboardingInput = { countryCode:'CO', primaryCurrency:'COP', language:'es', financialInterests:['learn'], accessibility:{ experience:'essential', textSize:'normal', highContrast:false, simpleExplanations:true, reducedMotion:false } }

async function activeUser(provider: MockProvider, suffix: string) {
  const auth = new AuthService(provider), setup = new OnboardingService(provider)
  const identity = await auth.register({ firstName:'Ana', lastName:'Nexora', alias:`ana.${suffix}`, email:`ana.${suffix}@example.test`, password:'Nexora!2026' })
  const challenge = await auth.requestVerificationCode(identity.account.id)
  await auth.verifyAccount(identity.account.id, challenge.code)
  return setup.complete(identity.account.id, onboarding)
}

test('starts from verified account events and calculates levels deterministically', async () => {
  const provider = new MockProvider(), user = await activeUser(provider, 'level'), passport = new PassportService(provider)
  const initial = passport.getInitialPassport(user.id)!
  assert.deepEqual(initial.stamps.map(s => s.id), ['first-step'])
  assert.equal(passport.getLevel(initial).level, 1)
  const afterGoal = passport.recordVerifiedEvent(user.id, 'savings_goal_created', 'goal:one')
  assert.equal(passport.getLevel(afterGoal).level, 1)
  const third = passport.recordVerifiedEvent(user.id, 'budget_organized', 'budget:one')
  assert.equal(passport.getLevel(third).level, 1)
})

test('events and stamps are idempotent and missions update from real records', async () => {
  const provider = new MockProvider(), user = await activeUser(provider, 'idem'), passport = new PassportService(provider)
  passport.recordVerifiedEvent(user.id, 'education_completed', 'lesson:intro')
  const repeated = passport.recordVerifiedEvent(user.id, 'education_completed', 'lesson:intro')
  assert.equal(repeated.events.filter(e => e.referenceId === 'lesson:intro').length, 1)
  assert.equal(repeated.stamps.filter(s => s.id === 'learner').length, 1)
})

test('keeps passport history and achievements isolated per user', async () => {
  const provider = new MockProvider(), first = await activeUser(provider, 'first'), second = await activeUser(provider, 'second'), passport = new PassportService(provider)
  passport.recordVerifiedEvent(first.id, 'budget_organized', 'budget:2026')
  assert.ok(passport.getInitialPassport(first.id)?.stamps.some(s => s.id === 'organized'))
  assert.ok(!passport.getInitialPassport(second.id)?.stamps.some(s => s.id === 'organized'))
  assert.equal(passport.getInitialPassport(second.id)?.events.length, 2)
})

test('derives countries only from completed international operations', async () => {
  const provider = new MockProvider(), user = await activeUser(provider, 'world'), passport = new PassportService(provider)
  passport.recordVerifiedEvent(user.id, 'international_planning_completed', 'plan:one', { originCountry:'CO', destinationCountry:'ES' })
  assert.deepEqual(passport.getCountries(passport.getInitialPassport(user.id)!), [])
  const completed = passport.recordVerifiedEvent(user.id, 'international_transfer_completed', 'transfer:verified', { originCountry:'CO', destinationCountry:'ES', currency:'EUR' })
  assert.deepEqual(passport.getCountries(completed), ['CO','ES'])
})

test('deduplicates repeated country connections and ignores incomplete geography', async () => {
  const provider = new MockProvider(), user = await activeUser(provider, 'geography'), passport = new PassportService(provider)
  passport.recordVerifiedEvent(user.id, 'international_transfer_completed', 'transfer:one', { originCountry:'CO', destinationCountry:'ES', currency:'EUR' })
  passport.recordVerifiedEvent(user.id, 'international_transfer_completed', 'transfer:two', { originCountry:'CO', destinationCountry:'ES', currency:'EUR' })
  const incomplete = passport.recordVerifiedEvent(user.id, 'international_transfer_completed', 'transfer:incomplete', { currency:'USD' })
  assert.deepEqual(passport.getCountries(incomplete), ['CO','ES'])
  assert.equal(incomplete.events.filter(event => event.type === 'international_transfer_completed').length, 3)
})

test('defines exactly twenty active stamps and unlocks cumulative sender milestones idempotently', async () => {
  assert.equal(STAMP_DEFINITIONS.length, 20)
  assert.equal(new Set(STAMP_DEFINITIONS.map(stamp => stamp.id)).size, 20)
  const provider = new MockProvider(), user = await activeUser(provider, 'milestones'), passport = new PassportService(provider)
  for (let index = 1; index <= 10; index += 1) passport.recordVerifiedEvent(user.id, 'international_transfer_completed', `transfer:milestone:${index}`, { originCountry:'CO', destinationCountry:'CL', currency:'CLP' })
  let state = passport.getInitialPassport(user.id)!
  assert.ok(!state.stamps.some(stamp => stamp.id === 'frequent-sender'))
  passport.recordVerifiedEvent(user.id, 'international_transfer_completed', 'transfer:milestone:11', { originCountry:'CO', destinationCountry:'CL', currency:'CLP' })
  state = passport.getInitialPassport(user.id)!
  assert.ok(state.stamps.some(stamp => stamp.id === 'frequent-sender'))
  assert.ok(!state.stamps.some(stamp => stamp.id === 'global-legend'))
  passport.recordVerifiedEvent(user.id, 'international_transfer_completed', 'transfer:milestone:11', { originCountry:'CO', destinationCountry:'CL', currency:'CLP' })
  assert.equal(passport.getInitialPassport(user.id)!.events.filter(event => event.referenceId === 'transfer:milestone:11').length, 1)
  for (let index = 12; index <= 100; index += 1) passport.recordVerifiedEvent(user.id, 'international_transfer_completed', `transfer:milestone:${index}`, { originCountry:'CO', destinationCountry:'CL', currency:'CLP' })
  assert.ok(!passport.getInitialPassport(user.id)!.stamps.some(stamp => stamp.id === 'global-legend'))
  passport.recordVerifiedEvent(user.id, 'international_transfer_completed', 'transfer:milestone:101', { originCountry:'CO', destinationCountry:'CL', currency:'CLP' })
  state = passport.getInitialPassport(user.id)!
  assert.ok(state.stamps.some(stamp => stamp.id === 'global-legend'))
  assert.equal(passport.getLevel(state).level, 2)
})

test('reaches Leyenda Nexora only with all twenty verified achievements', async () => {
  const provider = new MockProvider(), user = await activeUser(provider, 'legend-level'), passport = new PassportService(provider)
  passport.recordVerifiedEvent(user.id, 'wallet_activated', 'wallet:usd', { currency:'USD' })
  passport.recordVerifiedEvent(user.id, 'wallet_activated', 'wallet:eur', { currency:'EUR' })
  for (let index = 1; index <= 101; index += 1) passport.recordVerifiedEvent(user.id, 'international_transfer_completed', `legend:${index}`, { originCountry:'CO', destinationCountry:'CL', currency:'CLP', ...(index === 1 ? { purpose:'family' } : {}) })
  passport.recordVerifiedEvent(user.id, 'currency_exchange_completed', 'exchange:legend')
  passport.recordVerifiedEvent(user.id, 'transfer_received', 'received:legend')
  passport.recordVerifiedEvent(user.id, 'savings_goal_created', 'pocket:legend')
  passport.recordVerifiedEvent(user.id, 'security_configured', 'security:legend')
  passport.recordVerifiedEvent(user.id, 'family_home_started', 'home:legend')
  passport.recordVerifiedEvent(user.id, 'education_completed', 'education:legend')
  passport.recordVerifiedEvent(user.id, 'savings_goal_completed', 'goal:legend')
  passport.recordVerifiedEvent(user.id, 'budget_organized', 'budget:legend')
  passport.recordVerifiedEvent(user.id, 'international_planning_completed', 'planning:legend')
  passport.recordVerifiedEvent(user.id, 'smart_route_used', 'smart-route:legend')
  passport.recordVerifiedEvent(user.id, 'education_completed', 'investment-education:legend', { topic:'investment' })
  passport.recordVerifiedEvent(user.id, 'protection_activated', 'protection:legend')
  const completed = passport.recordVerifiedEvent(user.id, 'savings_goal_completed', 'master-goal:legend')
  assert.equal(completed.stamps.filter(stamp => STAMP_DEFINITIONS.some(definition => definition.id === stamp.id)).length, 20)
  assert.deepEqual(passport.getLevel(completed), { level:6, name:'Leyenda Nexora', progress:100, totalProgress:100, nextAt:20 })
})

test('keeps exchange and incoming-transfer stamps pending until verified events exist', async () => {
  const provider = new MockProvider(), user = await activeUser(provider, 'pending-integrations'), passport = new PassportService(provider)
  const initial = passport.getInitialPassport(user.id)!
  assert.ok(!initial.stamps.some(stamp => stamp.id === 'first-exchange'))
  assert.ok(!initial.stamps.some(stamp => stamp.id === 'money-received'))
  passport.recordVerifiedEvent(user.id, 'currency_exchange_completed', 'exchange:verified')
  const exchanged = passport.recordVerifiedEvent(user.id, 'transfer_received', 'incoming:verified')
  assert.ok(exchanged.stamps.some(stamp => stamp.id === 'first-exchange'))
  assert.ok(exchanged.stamps.some(stamp => stamp.id === 'money-received'))
})
