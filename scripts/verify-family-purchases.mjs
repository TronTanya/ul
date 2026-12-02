/**
 * Покупки семьи — реальные familyPurchases + save/load.
 */

import assert from 'node:assert/strict'
import { installTestEnv, resetTestStorage } from './lib/test-env.mjs'

installTestEnv()

import { NELLI_ID } from '../shared/data/family.ts'
import { STORAGE_KEY as PROGRESS_KEY } from '../shared/data/catalog.ts'
import {
  FAMILY_PURCHASE_STORAGE_KEY,
  createChildPurchaseSeed,
  createInitialFamilyPurchases,
  getLatestApprovedPurchase,
  getPurchaseViewState,
} from '../frontend/src/state/familyPurchases.ts'
import {
  loadFamilyPurchases,
  saveFamilyPurchases,
} from '../frontend/src/state/familyPurchaseStorage.ts'
import { FAMILY_LOCATION_STORAGE_KEY } from '../frontend/src/state/familyLocation.ts'
import { createInitialProgress } from '../shared/state/coffeeLogic.ts'

export async function run() {
  resetTestStorage()

  const results = []
  const check = (name, cond) => {
    assert.ok(cond, name)
    results.push(name)
  }

  const initial = createInitialFamilyPurchases()
  check('initial selected is Nelli', initial.selectedParticipantId === NELLI_ID)
  check('initial version is 2', initial.version === 2)

  const disabled = {
    ...initial,
    purchaseAccessEnabled: false,
    history: [],
  }
  check('disabled access view', getPurchaseViewState(disabled) === 'disabled')
  check('disabled ≠ empty', getPurchaseViewState(disabled) !== 'empty')

  const emptyOn = {
    ...initial,
    purchaseAccessEnabled: true,
    history: [],
  }
  check('empty history with access', getPurchaseViewState(emptyOn) === 'empty')
  check('empty ≠ disabled', getPurchaseViewState(emptyOn) !== 'disabled')

  const seed = createChildPurchaseSeed(NELLI_ID)
  const ready = {
    ...initial,
    purchaseAccessEnabled: true,
    history: [seed],
  }
  check('ready view with purchase', getPurchaseViewState(ready) === 'ready')
  check(
    'latest purchase id matches',
    getLatestApprovedPurchase(ready.history, NELLI_ID)?.participantId ===
      NELLI_ID,
  )

  check(
    'disabled hides ready history',
    getPurchaseViewState({ ...ready, purchaseAccessEnabled: false }) ===
      'disabled',
  )

  check(
    'other participant purchase is empty for Nelli',
    getPurchaseViewState({
      ...ready,
      history: [
        {
          ...seed,
          id: 'other',
          participantId: 'participant-other',
        },
      ],
    }) === 'empty',
  )

  check(
    'purchase key is independent from location',
    FAMILY_PURCHASE_STORAGE_KEY !== FAMILY_LOCATION_STORAGE_KEY,
  )
  check(
    'purchase key is independent from progress',
    FAMILY_PURCHASE_STORAGE_KEY !== PROGRESS_KEY,
  )

  const progress = createInitialProgress()
  progress.coffee.cycle.stamps = 2
  const before = JSON.stringify(progress)
  void getPurchaseViewState(ready)
  check(
    'purchase view does not mutate progress',
    JSON.stringify(progress) === before,
  )

  saveFamilyPurchases(ready)
  const loaded = loadFamilyPurchases()
  check('storage reload access enabled', loaded.purchaseAccessEnabled === true)
  check('storage reload history length', loaded.history.length === 1)
  check('storage reload view ready', getPurchaseViewState(loaded) === 'ready')

  console.log(`verify-family-purchases: ${results.length} checks passed`)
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
