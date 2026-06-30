import '@testing-library/jest-dom'

// Node.js 22 ships an experimental localStorage that is non-functional (requires
// --localstorage-file) and shadows jsdom's implementation. Stub it globally so
// every test file gets a reliable in-memory storage with the standard Web Storage API.
const buildLocalStorageMock = () => {
  let store: Record<string, string> = {}
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = String(value) },
    removeItem: (key: string) => { delete store[key] },
    clear: () => { store = {} },
    get length() { return Object.keys(store).length },
    key: (index: number) => Object.keys(store)[index] ?? null,
  }
}

Object.defineProperty(window, 'localStorage', {
  value: buildLocalStorageMock(),
  writable: true,
  configurable: true,
})
