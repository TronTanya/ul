/**
 * Связи квеста «Вместе в музей» ↔ карта ↔ награды (проверка исходников).
 */

import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8')

const PLACE_CAFE = 'place-cafe-ulybka'
const PLACE_BAKERY = 'place-bakery-bodry'
const PLACE_MUSEUM = 'place-museum-history'

export async function run() {
  const home = read('frontend/src/screens/HomeScreen.tsx')
  const map = read('frontend/src/screens/MapScreen.tsx')
  const family = read('frontend/src/screens/FamilyScreen.tsx')
  const quest = read('frontend/src/screens/family/MuseumQuestDetail.tsx')
  const catalog = read('shared/data/catalog.ts')
  const teaser = read('frontend/src/components/MapTeaserCard.tsx')
  const nav = read('frontend/src/state/AppNavContext.tsx')
  const selection = read('shared/state/questVisitSelection.ts')
  const placeCard = read('frontend/src/components/PlaceCard.tsx')

  assert.match(home, /goToMap/)
  assert.match(teaser, /Открыть карту/)

  assert.match(family, /openFamilyPanel\('quest'\)/)
  assert.match(family, /Открыть задание/)
  assert.match(
    quest,
    /goToMap\(FAMILY_QUEST\.placeId,\s*\{\s*returnToQuest:\s*true\s*\}\)/,
  )
  assert.match(quest, /Показать на карте/)
  assert.match(quest, /Выберите взрослого и хотя бы одного ребёнка/)
  assert.match(quest, /QUEST_CANDIDATE_MEMBERS/)
  assert.match(quest, /completeMuseumQuestVisit/)
  assert.match(quest, /setActiveTab\('collection'\)/)

  assert.ok(
    catalog.includes(`placeId: PLACE_MUSEUM_ID`) ||
      catalog.includes(`placeId: '${PLACE_MUSEUM}'`),
    'FAMILY_QUEST must point at museum place',
  )
  assert.match(catalog, /family-museum-quest/)
  // Все места семейных квестов (музей, театр, парк) ведут в «Семью».
  assert.match(catalog, /isQuestPlace\(place\)\) return 'family'/)

  assert.match(nav, /requestMapFocus/)
  assert.match(nav, /mapFocusNonce/)
  assert.match(nav, /returnToQuest/)
  assert.match(nav, /pendingFamilyPanel/)
  assert.match(nav, /focusQuest/)
  assert.match(map, /mapFocusNonce/)
  assert.match(map, /goToFamily\(\{\s*focusQuest:\s*true\s*\}\)/)
  assert.match(map, /openCoffee\(\{\s*placeId:/)
  assert.match(map, /К заданию/)
  assert.match(placeCard, /detailsLabel/)

  assert.match(selection, /переживает уход на «Карту»/)
  assert.match(selection, /toggleQuestMember/)
  assert.match(selection, /questMembersReady/)

  assert.match(catalog, new RegExp(PLACE_CAFE))
  assert.match(catalog, new RegExp(PLACE_BAKERY))
  assert.match(catalog, new RegExp(PLACE_MUSEUM))
  assert.match(catalog, /getPlaceDetailAction/)
  assert.match(catalog, /coffee-stamps/)
  assert.match(catalog, /discount-10/)

  assert.match(map, /map-stage__fallback-list/)
  assert.match(map, /Карта недоступна/)
  assert.match(map, /Поиск партнёров/)
  assert.match(map, /popstate|Escape/)

  function detailAction(programIds) {
    if (programIds.includes('coffee-stamps')) return 'coffee'
    if (programIds.includes('family-museum-quest')) return 'family'
    return 'offer'
  }
  assert.equal(detailAction(['coffee-stamps']), 'coffee')
  assert.equal(detailAction(['family-museum-quest']), 'family')
  assert.equal(detailAction(['discount-10']), 'offer')

  console.log(
    'verify-map-links: quest↔map return, museum focus, fallback list — ok',
  )
  return 1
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
