import type { Metadata } from 'next'
import { Suspense } from 'react'
import { PageLoading } from '@/components/shared/primitives'
import { ResultsView } from '@/components/results/results-view'

export const metadata: Metadata = { title: 'Résultats' }

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ResultsView />
    </Suspense>
  )
}
