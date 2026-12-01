/**
 * Окружение Node для verify: localStorage + минимальный window.
 * Вызывать до первого save/load.
 */

const store = new Map()

function createLocalStorage() {
  return {
    getItem(key) {
      const k = String(key)
      return store.has(k) ? store.get(k) : null
    },
    setItem(key, value) {
      store.set(String(key), String(value))
    },
    removeItem(key) {
      store.delete(String(key))
    },
    clear() {
      store.clear()
    },
    key(index) {
      return [...store.keys()][index] ?? null
    },
    get length() {
      return store.size
    },
  }
}

export function resetTestStorage() {
  store.clear()
}

export function installTestEnv() {
  // Node 22+ может объявлять пустой localStorage без --localstorage-file —
  // всегда ставим in-memory реализацию для verify.
  Object.defineProperty(globalThis, 'localStorage', {
    value: createLocalStorage(),
    configurable: true,
    enumerable: true,
    writable: true,
  })
  if (!globalThis.window) {
    globalThis.window = globalThis
  }
  if (typeof globalThis.window.setTimeout !== 'function') {
    globalThis.window.setTimeout = setTimeout
  }
  if (typeof globalThis.window.clearTimeout !== 'function') {
    globalThis.window.clearTimeout = clearTimeout
  }
  return store
}
