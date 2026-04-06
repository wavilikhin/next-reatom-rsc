'use client'

import { Suspense, type PropsWithChildren } from 'react'

import { ReatomProvider } from '../components/ReatomProvider'
import { ReatomUrlSync } from '../components/ReatomUrlSync'

export function Providers({ children }: PropsWithChildren) {
  return (
    <ReatomProvider>
      <Suspense fallback={null}>
        <ReatomUrlSync />
      </Suspense>
      {children}
    </ReatomProvider>
  )
}
