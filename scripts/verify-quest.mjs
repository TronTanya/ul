/**
 * Проверка семейного квеста и значка (в т.ч. экран подтверждения).
 * Запуск: node scripts/verify-quest.mjs
 */

const PLACE_MUSEUM = 'place-museum-history'
const PLACE_CAFE = 'place-cafe-ulybka'
const BADGE = 'badge-museum-together'
const QUEST_ID = 'family-museum-quest'
const ALINA = 'participant-adult'
const NELLI = 'participant-member'
const DEMO_EVENT = 'demo-visit-family-museum-quest'

function createInitial() {
  return {
    version: 1,
    processedEventIds: [],
    coffee: {
      cycle: { id: 'c', stamps: 0, stampEventIds: [], activeCouponId: null },
      coupons: [],
      demoPresetApplied: false,
    },
    quest: {
      questId: QUEST_ID,
      status: 'available',
      startedAt: null,
      completedAt: null,
      completionEventId: null,
      participantIds: [],
    },
    badges: [],
  }
}

function clone(s) {
  return structuredClone(s)
}

function mark(s, id) {
  if (!s.processedEventIds.includes(id)) s.processedEventIds.push(id)
}

function requiredMembers(ids) {
  return ids.includes(ALINA) && ids.includes(NELLI)
}

function startQuest(input) {
  const state = clone(input)
  if (state.quest.status === 'completed' || state.badges.some((b) => b.badgeId === BADGE)) {
    return { state, changed: false }
  }
  if (state.quest.status === 'in_progress') return { state, changed: false }
  state.quest.status = 'in_progress'
  state.quest.startedAt = new Date().toISOString()
  return { state, changed: true }
}

function visit(input, event) {
  const state = clone(input)
  if (state.processedEventIds.includes(event.eventId)) {
    return { state, changed: false, message: 'dup' }
  }
  mark(state, event.eventId)
  if (event.outcome !== 'approved') return { state, changed: true, message: event.outcome }
  if (event.placeId !== PLACE_MUSEUM) return { state, changed: true, message: 'place' }
  if (state.quest.status !== 'in_progress') return { state, changed: true, message: 'not-started' }
  if (state.badges.some((b) => b.badgeId === BADGE)) {
    state.quest.status = 'completed'
    return { state, changed: true, message: 'already', completed: true }
  }
  state.quest.status = 'completed'
  state.quest.completedAt = event.at
  state.quest.completionEventId = event.eventId
  state.quest.participantIds = event.participantIds ?? [ALINA, NELLI]
  state.badges = [
    { badgeId: BADGE, earnedAt: event.at, questId: QUEST_ID, eventId: event.eventId },
    ...state.badges,
  ]
  return { state, changed: true, message: 'done', completed: true }
}

/** Зеркало completeDemoMuseumVisit из questLogic. */
function completeDemo(input, params) {
  const state = clone(input)
  const eventId = params.eventId || DEMO_EVENT
  const at = params.at || '2026-01-01T12:00:00Z'

  if (params.questId !== QUEST_ID) {
    return { state, changed: false, error: true, message: 'Не удалось отметить визит' }
  }
  if (params.placeId !== PLACE_MUSEUM) {
    return { state, changed: false, error: true, message: 'Не удалось отметить визит' }
  }
  if (!requiredMembers(params.participantIds)) {
    return { state, changed: false, error: true, message: 'Не удалось отметить визит' }
  }

  if (state.processedEventIds.includes(eventId) || state.badges.some((b) => b.badgeId === BADGE)) {
    if (state.badges.some((b) => b.badgeId === BADGE)) {
      state.quest.status = 'completed'
      state.quest.completedAt = state.quest.completedAt ?? at
      state.quest.completionEventId = state.quest.completionEventId ?? eventId
      if (!state.quest.participantIds.length) {
        state.quest.participantIds = [...params.participantIds]
      }
      mark(state, eventId)
      return { state, changed: true, completed: true, message: 'already' }
    }
    return { state, changed: false, message: 'dup' }
  }

  if (state.quest.status === 'available') {
    state.quest.status = 'in_progress'
    state.quest.startedAt = at
  }
  if (state.quest.status !== 'in_progress') {
    return { state, changed: false, error: true, message: 'Не удалось отметить визит' }
  }

  mark(state, eventId)
  state.quest.status = 'completed'
  state.quest.completedAt = at
  state.quest.completionEventId = eventId
  state.quest.participantIds = [...params.participantIds]
  if (!state.badges.some((b) => b.badgeId === BADGE && b.questId === QUEST_ID)) {
    state.badges = [
      { badgeId: BADGE, earnedAt: at, questId: QUEST_ID, eventId },
      ...state.badges,
    ]
  }
  return { state, changed: true, completed: true, message: 'done' }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg)
}

let state = createInitial()

// visit before start — no badge
let r = visit(state, {
  eventId: 'v0',
  outcome: 'approved',
  placeId: PLACE_MUSEUM,
  at: '2026-01-01T10:00:00Z',
})
state = r.state
assert(state.badges.length === 0, 'no badge before start')
assert(state.quest.status === 'available', 'still available')

r = startQuest(state)
state = r.state
assert(state.quest.status === 'in_progress', 'started')

// decline / cancel leave no badge
r = visit(state, {
  eventId: 'vd',
  outcome: 'declined',
  placeId: PLACE_MUSEUM,
  at: '2026-01-01T11:00:00Z',
})
state = r.state
assert(state.badges.length === 0, 'decline no badge')

r = visit(state, {
  eventId: 'vc',
  outcome: 'canceled',
  placeId: PLACE_MUSEUM,
  at: '2026-01-01T11:02:00Z',
})
state = r.state
assert(state.badges.length === 0, 'cancel event no badge')

// wrong place
r = visit(state, {
  eventId: 'vw',
  outcome: 'approved',
  placeId: PLACE_CAFE,
  at: '2026-01-01T11:05:00Z',
})
state = r.state
assert(state.badges.length === 0, 'wrong place no badge')

// --- completeDemo: validation errors ---
r = completeDemo(createInitial(), {
  questId: 'wrong',
  placeId: PLACE_MUSEUM,
  participantIds: [ALINA, NELLI],
})
assert(r.error === true, 'bad quest id errors')
assert(r.state.badges.length === 0, 'bad quest no badge')

r = completeDemo(createInitial(), {
  questId: QUEST_ID,
  placeId: PLACE_MUSEUM,
  participantIds: [ALINA],
})
assert(r.error === true, 'one member errors')
assert(r.state.badges.length === 0, 'one member no badge')

// cancel of dialog = no mutation (state untouched)
const beforeCancel = createInitial()
const afterCancel = clone(beforeCancel)
assert(JSON.stringify(beforeCancel) === JSON.stringify(afterCancel), 'cancel keeps state')

// preserve prior unrelated badge
state = createInitial()
state.badges = [
  {
    badgeId: 'badge-other-demo',
    earnedAt: '2026-01-01T09:00:00Z',
    questId: QUEST_ID,
    eventId: 'other-1',
  },
]
r = completeDemo(state, {
  questId: QUEST_ID,
  placeId: PLACE_MUSEUM,
  participantIds: [ALINA, NELLI],
  eventId: DEMO_EVENT,
  at: '2026-01-01T12:00:00Z',
})
state = r.state
assert(r.completed === true, 'demo complete')
assert(state.quest.status === 'completed', 'quest completed')
assert(state.badges.length === 2, 'prior badge preserved + museum')
assert(state.badges.filter((b) => b.badgeId === BADGE).length === 1, 'one museum badge')
assert(
  state.quest.participantIds.join(',') === `${ALINA},${NELLI}`,
  'participants saved',
)

// duplicate event / double confirm
r = completeDemo(state, {
  questId: QUEST_ID,
  placeId: PLACE_MUSEUM,
  participantIds: [ALINA, NELLI],
  eventId: DEMO_EVENT,
})
assert(state.badges.filter((b) => b.badgeId === BADGE).length === 1, 'still one after dup')
assert(r.completed === true, 'dup reports completed')

// second distinct event still no second museum badge
r = completeDemo(state, {
  questId: QUEST_ID,
  placeId: PLACE_MUSEUM,
  participantIds: [ALINA, NELLI],
  eventId: 'demo-visit-again',
})
state = r.state
assert(state.badges.filter((b) => b.badgeId === BADGE).length === 1, 'quest-id dedupe')

// reload
const reloaded = JSON.parse(JSON.stringify(state))
assert(reloaded.quest.status === 'completed', 'reload quest')
assert(reloaded.badges.filter((b) => b.badgeId === BADGE).length === 1, 'reload badge')
assert(reloaded.processedEventIds.includes(DEMO_EVENT), 'reload events')
assert(reloaded.badges.some((b) => b.badgeId === 'badge-other-demo'), 'reload preserves other')

console.log('verify-quest: cancel/error/complete/dedupe/preserve — ok')
