'use client'

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { runMonteCarlo } from './simulation'
import { useDecisionLab } from './store'
import type { SimulationParams } from './types'

export function useSimulationRunner() {
  const { decision, calibration, settings, setLastResult, saveToHistory } = useDecisionLab()
  const [progress, setProgress] = useState<number | null>(null)
  const controller = useRef<AbortController | null>(null)

  const run = useCallback(
    async (params: SimulationParams) => {
      if (!calibration) {
        toast.error('Calibration manquante', { description: 'Importez des données puis validez la calibration.' })
        return null
      }
      controller.current?.abort()
      const ac = new AbortController()
      controller.current = ac
      setProgress(0)
      try {
        const result = await runMonteCarlo({
          decision,
          params,
          calibration,
          confidence: settings.confidence,
          currency: settings.currency,
          onProgress: setProgress,
          signal: ac.signal,
        })
        setLastResult(result)
        if (settings.autoSave) saveToHistory(result)
        return result
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') {
          toast('Simulation annulée')
        } else {
          toast.error('La simulation a échoué', { description: e instanceof Error ? e.message : undefined })
        }
        return null
      } finally {
        if (controller.current === ac) controller.current = null
        setProgress(null)
      }
    },
    [calibration, decision, settings, setLastResult, saveToHistory],
  )

  const cancel = useCallback(() => controller.current?.abort(), [])

  return { run, cancel, progress, running: progress !== null }
}
