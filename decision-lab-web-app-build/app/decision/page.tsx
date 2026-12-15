import type { Metadata } from 'next'

import { DecisionView } from '@/components/decision/decision-view'

export const metadata: Metadata = { title: 'Décrire la décision' }

export default function Page() {
  return <DecisionView />
}
