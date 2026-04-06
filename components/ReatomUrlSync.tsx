'use client'

import { urlAtom } from '@reatom/core'
import { reatomContext } from '@reatom/react'
import { usePathname, useSearchParams } from 'next/navigation'
import { useContext, useEffect } from 'react'

export function ReatomUrlSync() {
  const frame = useContext(reatomContext)
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const searchString = searchParams.toString()

  useEffect(() => {
    if (!frame) {
      return
    }

    frame.run(() => {
      urlAtom.syncFromSource(new URL(window.location.href), true)
    })
  }, [frame, pathname, searchString])

  return null
}
