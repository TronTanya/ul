/**
 * Квест «Вместе в музей» — реальные questLogic + каталог + save/load.
 */

import assert from 'node:assert/strict'
import { installTestEnv, resetTestStorage } from './lib/test-env.mjs'

installTestEnv()

import {
  BADGE_MUSEUM_TOGETHER_ID,
  FAMILY_QUEST,
  PLACE_MUSEUM_ID,
  getPlaceById,
  getPlaceDetailAction,
} from '../src/data/catalog.ts'
import { ALINA_ID, NELLI_ID, QUEST_DEMO_MEMBERS } from '../src/data/family.ts'
import { createInitialProgress } from '../src/state/coffeeLogic.ts'
import {
  DEMO_MUSEUM_VISIT_EVENT_ID,
  completeDemoMuseumVisit,
  createInitialQuestProgress,
  hasBadge,
} from '../src/state/questLogic.ts'
import {
  clearProgressStorage,
  loadProgress,
  saveProgress,
} from '../src/state/progressStorage.ts'
import {
  bothQuestMembersSelected,
  getQuestVisitSelection,
  setQuestMembers,
  toggleQuestMember,
} from '../src/state/questVisitSelection.ts'

function persistRoundTrip(state) {
  clearProgressStorage()
  saveProgress(state)
  return loadProgress()
}

export async function run() {
  resetTestStorage()
  clearProgressStorage()

  const results = []
  const check = (name, cond) => {
    assert.ok(cond, name)
    results.push(name)
  }

  const museum = getPlaceById(FAMILY_QUEST.placeId)
  check('quest place is museum id', FAMILY_QUEST.placeId === PLACE_MUSEUM_ID)
  check('museum exists in catalog', !!museum)
  check('museum title is history museum', museum?.title === 'Музей истории Якутии')
  check(
    'museum detail action returns family',
    getPlaceDetailAction(museum) === 'family',
  )
  check(
    'museum program is family quest',
    museum?.programIds.includes('family-museum-quest') === true,
  )

  setQuestMembers([])
  check('selection starts empty', getQuestVisitSelection().size === 0)
  check('incomplete bothSelected false', bothQuestMembersSelected() === false)
  toggleQuestMember(ALINA_ID)
  check('one member still incomplete', bothQuestMembersSelected() === false)
  toggleQuestMember(NELLI_ID)
  check('both members selected', bothQuestMembersSelected() === true)
  const snapshotIds = [...getQuestVisitSelection()]
  setQuestMembers([])
  setQuestMembers(snapshotIds)
  check(
    'selection restored after map round-trip simulation',
    bothQuestMembersSelected() === true,
  )

  let state = createInitialProgress()
  check('fresh quest available', state.quest.status === 'available')
  check('fresh no museum badge', !hasBadge(state, BADGE_MUSEUM_TOGETHER_ID))

  let r = completeDemoMuseumVisit(state, {
    placeId: FAMILY_QUEST.placeId,
    questId: FAMILY_QUEST.id,
    participantIds: [ALINA_ID],
    eventId: 'partial-visit',
  })
  check('incomplete visit rejected', r.error === true)
  check('incomplete visit no badge', !hasBadge(r.state, BADGE_MUSEUM_TOGETHER_ID))

  r = completeDemoMuseumVisit(state, {
    placeId: 'place-cafe-ulybka',
    questId: FAMILY_QUEST.id,
    participantIds: [...QUEST_DEMO_MEMBERS],
    eventId: 'wrong-place',
  })
  check('wrong place rejected', r.error === true)

  r = completeDemoMuseumVisit(state, {
    placeId: FAMILY_QUEST.placeId,
    questId: FAMILY_QUEST.id,
    participantIds: [...QUEST_DEMO_MEMBERS],
    eventId: DEMO_MUSEUM_VISIT_EVENT_ID,
    at: '2026-03-10T12:00:00.000Z',
  })
  state = r.state
  check('visit completes', r.completed === true)
  check('quest completed', state.quest.status === 'completed')
  check(
    'exactly one museum badge',
    state.badges.filter((b) => b.badgeId === BADGE_MUSEUM_TOGETHER_ID).length ===
      1,
  )
  check(
    'participants saved',
    state.quest.participantIds.includes(ALINA_ID) &&
      state.quest.participantIds.includes(NELLI_ID),
  )

  r = completeDemoMuseumVisit(state, {
    placeId: FAMILY_QUEST.placeId,
    questId: FAMILY_QUEST.id,
    participantIds: [...QUEST_DEMO_MEMBERS],
    eventId: DEMO_MUSEUM_VISIT_EVENT_ID,
  })
  check(
    'repeat same event keeps one badge',
    r.state.badges.filter((b) => b.badgeId === BADGE_MUSEUM_TOGETHER_ID).length ===
      1,
  )

  r = completeDemoMuseumVisit(state, {
    placeId: FAMILY_QUEST.placeId,
    questId: FAMILY_QUEST.id,
    participantIds: [...QUEST_DEMO_MEMBERS],
    eventId: 'demo-visit-family-museum-quest-again',
  })
  state = r.state
  check(
    'second confirmation still one badge',
    state.badges.filter((b) => b.badgeId === BADGE_MUSEUM_TOGETHER_ID).length ===
      1,
  )

  const reloaded = persistRoundTrip(state)
  check('storage reload keeps completed', reloaded.quest.status === 'completed')
  check(
    'storage reload keeps one badge',
    reloaded.badges.filter((b) => b.badgeId === BADGE_MUSEUM_TOGETHER_ID)
      .length === 1,
  )
  check(
    'storage reload keeps participants',
    reloaded.quest.participantIds.includes(NELLI_ID),
  )
  check(
    'initial quest factory empty participants',
    createInitialQuestProgress().participantIds.length === 0,
  )

  console.log(`verify-quest: ${results.length} checks passed`)
  return results.length
}

const isDirect =
  process.argv[1] &&
  import.meta.url.endsWith(
    process.argv[1].replaceAll('\\', '/').split('/').pop(),
  )

if (isDirect) {
  run()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error)
      process.exit(1)
    })
}
