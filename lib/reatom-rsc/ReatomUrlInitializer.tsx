'use client'

import { reatomContext } from '@reatom/react'
import { type PropsWithChildren, useContext } from 'react'

import { setupUrlAtom, type SearchParamsRecord } from './url'

interface ReatomUrlInitializerProps extends PropsWithChildren {
  searchParams: SearchParamsRecord
}

export function ReatomUrlInitializer({
  children,
  searchParams,
}: ReatomUrlInitializerProps) {
  const frame = useContext(reatomContext)

  if (typeof window === 'undefined' && frame) {
    frame.run(() => {
      setupUrlAtom({ searchParams })
    })
  }

  return children
}
