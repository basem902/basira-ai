'use client'

import {
  createContext,
  useContext,
  useCallback,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react'

// ---------------------------------------------------------------------------
// Lightweight reactive store — replaces heavier libs until the app needs them.
// Supports subscribe/getSnapshot for useSyncExternalStore (concurrent-safe).
// ---------------------------------------------------------------------------

type Listener = () => void

interface Store<T extends object> {
  getSnapshot: () => T
  subscribe: (listener: Listener) => () => void
  set: (partial: Partial<T> | ((prev: T) => Partial<T>)) => void
}

function createStore<T extends object>(initial: T): Store<T> {
  let state = initial
  const listeners = new Set<Listener>()

  function getSnapshot() {
    return state
  }

  function subscribe(listener: Listener) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  function set(partial: Partial<T> | ((prev: T) => Partial<T>)) {
    const next = typeof partial === 'function' ? partial(state) : partial
    state = { ...state, ...next }
    listeners.forEach((l) => l())
  }

  return { getSnapshot, subscribe, set }
}

// ---------------------------------------------------------------------------
// App-level store — add shared keys here as the app grows.
// ---------------------------------------------------------------------------

interface AppState {
  /** Currently selected city filter (defaults to Jeddah). */
  selectedCityId: string | null
}

const initialAppState: AppState = {
  selectedCityId: null,
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const QueryContext = createContext<Store<AppState> | null>(null)
QueryContext.displayName = 'QueryContext'

/**
 * useAppStore — access the lightweight reactive store.
 *
 * Returns a tuple of [snapshot, setter] so components can both read and write.
 * Reading is concurrent-safe via useSyncExternalStore.
 */
export function useAppStore(): [AppState, Store<AppState>['set']] {
  const store = useContext(QueryContext)
  if (!store) {
    throw new Error('useAppStore must be used within <QueryProvider>')
  }
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
  return [snapshot, store.set]
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

interface QueryProviderProps {
  children: ReactNode
}

export function QueryProvider({ children }: QueryProviderProps) {
  // Stable store reference — created once per mount.
  const storeRef = useRef<Store<AppState> | null>(null)
  if (storeRef.current === null) {
    storeRef.current = createStore(initialAppState)
  }

  // Memoised context value — the ref itself never changes.
  const getStore = useCallback(() => storeRef.current!, [])

  return (
    <QueryContext.Provider value={getStore()}>
      {children}
    </QueryContext.Provider>
  )
}
