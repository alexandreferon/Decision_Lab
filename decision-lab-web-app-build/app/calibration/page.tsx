import type { Metadata } from 'next'

import { CalibrationView } from '@/components/calibration/calibration-view'

export const metadata: Metadata = { title: 'Calibration' }

export default function Page() {
  return <CalibrationView />
}
