/**
 * Геопозиция семьи — реальные familyLocation + save/load + abort refresh.
 */

import assert from 'node:assert/strict'
import { installTestEnv, resetTestStorage } from './lib/test-env.mjs'

installTestEnv()

import { STORAGE_KEY as PROGRESS_KEY } from '../shared/data/catalog.ts'
import { NELLI_ID } from '../shared/data/family.ts'
import {
  FAMILY_LOCATION_STORAGE_KEY,
  STALE_THRESHOLD_MS,
  createDemoSnapshot,
  createInitialFamilyLocation,
  createStaleDemoSnapshot,
  getPhoneLocationViewState,
  simulateDemoPhoneRefresh,
} from '../frontend/src/state/familyLocation.ts'
import {
  loadFamilyLocation,
  saveFamilyLocation,
} from '../frontend/src/state/familyLocationStorage.ts'

export async function run() {
  resetTestStorage()

  const results = []
  const check = (name, cond) => {
    assert.ok(cond, name)
    results.push(name)
  }

  const freshSave = createInitialFamilyLocation()
  check('initial version is 2', freshSave.version === 2)

  const hidden = { ...freshSave, sharingEnabled: false }
  check(
    'sharing off → hidden',
    getPhoneLocationViewState(hidden, Date.now(), NELLI_ID) === 'hidden',
  )

  const withFresh = {
    ...freshSave,
    sharingEnabled: true,
    snapshots: {
      ...freshSave.snapshots,
      [NELLI_ID]: createDemoSnapshot({
        participantId: NELLI_ID,
        capturedAt: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
      }),
    },
    unavailableById: {},
  }
  check(
    'fresh snapshot view',
    getPhoneLocationViewState(withFresh, Date.now(), NELLI_ID) === 'fresh',
  )

  const stale = {
    ...withFresh,
    snapshots: {
      ...withFresh.snapshots,
      [NELLI_ID]: createStaleDemoSnapshot(
        STALE_THRESHOLD_MS + 60_000,
        NELLI_ID,
      ),
    },
  }
  check(
    'stale snapshot view',
    getPhoneLocationViewState(stale, Date.now(), NELLI_ID) === 'stale',
  )

  check(
    'unavailable view',
    getPhoneLocationViewState(
      {
        ...withFresh,
        unavailableById: { [NELLI_ID]: true },
      },
      Date.now(),
      NELLI_ID,
    ) === 'unavailable',
  )

  check(
    'revoke hides live snapshot',
    getPhoneLocationViewState(
      { ...withFresh, sharingEnabled: false },
      Date.now(),
      NELLI_ID,
    ) === 'hidden',
  )

  check(
    'location key ≠ progress key',
    FAMILY_LOCATION_STORAGE_KEY !== PROGRESS_KEY,
  )

  let sharingEnabled = true
  let applied = false
  const controller = new AbortController()
  const pending = simulateDemoPhoneRefresh(NELLI_ID, controller.signal, 40)
    .then((snap) => {
      if (!sharingEnabled) return
      applied = true
      return snap
    })
    .catch(() => null)
  sharingEnabled = false
  controller.abort()
  const result = await pending
  check('late revoke does not apply refresh', result === null && applied === false)

  saveFamilyLocation(withFresh)
  const loaded = loadFamilyLocation()
  check('storage reload sharing on', loaded.sharingEnabled === true)
  check(
    'storage reload has Nelli snapshot',
    !!loaded.snapshots[NELLI_ID],
  )
  check(
    'storage reload view fresh-or-stale',
    ['fresh', 'stale'].includes(
      getPhoneLocationViewState(loaded, Date.now(), NELLI_ID),
    ),
  )

  console.log(`verify-family-location: ${results.length} checks passed`)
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
