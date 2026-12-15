'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { computeCalibration } from './analytics'
import { createSampleDataset } from './sample-data'
import { DEFAULT_SETTINGS, defaultDecision, defaultParams } from './templates'
import type { Calibration, Dataset, Decision, Settings, SimulationParams, SimulationResult } from './types'

const KEYS = {
  dataset: 'dl.dataset',
  calibration: 'dl.calibration',
  decision: 'dl.decision',
  params: 'dl.params',
  history: 'dl.history',
  settings: 'dl.settings',
  lastResult: 'dl.lastResult',
} as const

const MAX_HISTORY = 50

type State = {
  dataset: Dataset | null
  calibration: Calibration | null
  decision: Decision
  params: SimulationParams
  history: SimulationResult[]
  settings: Settings
  lastResult: SimulationResult | null
}

type Store = State & {
  hydrated: boolean
  setDataset: (d: Dataset) => void
  loadSample: () => void
  setCalibration: (c: Calibration) => void
  setDecision: (d: Decision) => void
  setParams: (p: SimulationParams) => void
  setSettings: (s: Settings) => void
  setLastResult: (r: SimulationResult) => void
  saveToHistory: (r: SimulationResult) => void
  removeFromHistory: (id: string) => void
  clearHistory: () => void
  resetAll: () => void
}

const StoreContext = createContext<Store | null>(null)

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    toast.error('Stockage local plein', {
      description: 'Certaines données n’ont pas pu être enregistrées dans le navigateur.',
    })
  }
}

function initialState(): State {
  return {
    dataset: null,
    calibration: null,
    decision: defaultDecision(),
    params: defaultParams(),
    history: [],
    settings: DEFAULT_SETTINGS,
    lastResult: null,
  }
}

export function DecisionLabProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(initialState)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const settings = { ...DEFAULT_SETTINGS, ...(read<Settings>(KEYS.settings) ?? {}) }
    const dataset = read<Dataset>(KEYS.dataset) ?? createSampleDataset()
    setState({
      dataset,
      calibration: read<Calibration>(KEYS.calibration) ?? computeCalibration(dataset.rows),
      decision: read<Decision>(KEYS.decision) ?? defaultDecision(),
      params: read<SimulationParams>(KEYS.params) ?? defaultParams(settings.defaultIterations),
      history: read<SimulationResult[]>(KEYS.history) ?? [],
      settings,
      lastResult: read<SimulationResult>(KEYS.lastResult),
    })
    setHydrated(true)
  }, [])

  const persist = useCallback(<K extends keyof State>(key: K, value: State[K]) => {
    setState((s) => ({ ...s, [key]: value }))
    write(KEYS[key], value)
  }, [])

  const setDataset = useCallback(
    (d: Dataset) => {
      persist('dataset', d)
      persist('calibration', computeCalibration(d.rows))
    },
    [persist],
  )

  const value = useMemo<Store>(
    () => ({
      ...state,
      hydrated,
      setDataset,
      loadSample: () => setDataset(createSampleDataset()),
      setCalibration: (c) => persist('calibration', c),
      setDecision: (d) => persist('decision', d),
      setParams: (p) => persist('params', p),
      setSettings: (s) => persist('settings', s),
      setLastResult: (r) => persist('lastResult', r),
      saveToHistory: (r) => {
        setState((s) => {
          const history = [r, ...s.history.filter((h) => h.id !== r.id)].slice(0, MAX_HISTORY)
          write(KEYS.history, history)
          return { ...s, history }
        })
      },
      removeFromHistory: (id) => {
        setState((s) => {
          const history = s.history.filter((h) => h.id !== id)
          write(KEYS.history, history)
          return { ...s, history }
        })
      },
      clearHistory: () => persist('history', []),
      resetAll: () => {
        Object.values(KEYS).forEach((k) => localStorage.removeItem(k))
        const dataset = createSampleDataset()
        setState({ ...initialState(), dataset, calibration: computeCalibration(dataset.rows) })
      },
    }),
    [state, hydrated, persist, setDataset],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useDecisionLab() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useDecisionLab doit être utilisé dans DecisionLabProvider')
  return ctx
}
