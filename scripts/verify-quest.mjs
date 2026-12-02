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
} from '../shared/data/catalog.ts'
import {
  ALINA_ID,
  ARTEM_ID,
  MIRA_ID,
  NELLI_ID,
  QUEST_DEMO_MEMBERS,
} from '../shared/data/family.ts'
import { createInitialProgress } from '../shared/state/coffeeLogic.ts'
import {
  DEMO_MUSEUM_VISIT_EVENT_ID,
  completeDemoMuseumVisit,
  createInitialQuestProgress,
  hasBadge,
} from '../shared/state/questLogic.ts'
import {
  clearProgressStorage,
  loadProgress,
  saveProgress,
} from '../frontend/src/state/progressStorage.ts'
import {
  areRequiredQuestMembers,
  formatQuestMemberNames,
  getQuestSelectionStatus,
  questMembersReady,
  getQuestVisitSelection,
  setQuestMembers,
  toggleQuestMember,
} from '../shared/state/questVisitSelection.ts'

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
  check('empty selection not ready', questMembersReady() === false)
  check('empty status', getQuestSelectionStatus() === 'empty')
  toggleQuestMember(ALINA_ID)
  check('adult alone not ready', questMembersReady() === false)
  check('adult alone needs child', getQuestSelectionStatus() === 'need-child')
  toggleQuestMember(MIRA_ID)
  check('adult + one child (Мира) ready', questMembersReady() === true)
  const snapshotIds = [...getQuestVisitSelection()]
  setQuestMembers([])
  setQuestMembers(snapshotIds)
  check(
    'selection restored after map round-trip simulation',
    questMembersReady() === true,
  )
  setQuestMembers([NELLI_ID, MIRA_ID])
  check('children without adult not ready', questMembersReady() === false)
  check('children without adult need adult', getQuestSelectionStatus() === 'need-adult')
  check('rule: adult + Артём', areRequiredQuestMembers([ALINA_ID, ARTEM_ID]))
  check('rule: adult + all children', areRequiredQuestMembers([ALINA_ID, NELLI_ID, ARTEM_ID, MIRA_ID]))
  check('rule: no adult', !areRequiredQuestMembers([NELLI_ID]))
  check('rule: unknown id rejected', !areRequiredQuestMembers([ALINA_ID, NELLI_ID, 'stranger']))
  check('names: one', formatQuestMemberNames([ALINA_ID]) === 'Алина')
  check('names: two', formatQuestMemberNames([ALINA_ID, MIRA_ID]) === 'Алина и Мира')
  check(
    'names: three',
    formatQuestMemberNames([ALINA_ID, NELLI_ID, MIRA_ID]) === 'Алина, Нелли и Мира',
  )
  setQuestMembers([])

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
    placeId: FAMILY_QUEST.placeId,
    questId: FAMILY_QUEST.id,
    participantIds: [NELLI_ID, ARTEM_ID],
    eventId: 'children-only-visit',
  })
  check('children-only visit rejected', r.error === true)

  // Взрослый с одним ребёнком (не Нелли) завершает квест.
  const single = completeDemoMuseumVisit(state, {
    placeId: FAMILY_QUEST.placeId,
    questId: FAMILY_QUEST.id,
    participantIds: [ALINA_ID, ARTEM_ID],
    eventId: 'adult-and-artem',
  })
  check('adult + one child completes', single.completed === true)
  check('adult + one child gets badge', hasBadge(single.state, BADGE_MUSEUM_TOGETHER_ID))
  check(
    'adult + one child participants saved',
    single.state.quest.participantIds.join() === [ALINA_ID, ARTEM_ID].join(),
  )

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
