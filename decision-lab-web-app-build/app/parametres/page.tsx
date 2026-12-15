import type { Metadata } from 'next'

import { ParametersView } from '@/components/parameters/parameters-view'

export const metadata: Metadata = { title: 'Paramètres de simulation' }

export default function Page() {
  return <ParametersView />
}
