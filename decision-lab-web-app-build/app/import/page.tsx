import type { Metadata } from 'next'

import { ImportView } from '@/components/import/import-view'

export const metadata: Metadata = { title: 'Importer les données' }

export default function Page() {
  return <ImportView />
}
