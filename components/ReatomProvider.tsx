'use client'

import { clearStack, context, type RootFrame, urlAtom } from '@reatom/core'
import { reatomContext } from '@reatom/react'
import { type PropsWithChildren, useState } from 'react'

clearStack()

export function ReatomProvider({ children }: PropsWithChildren) {
  const [frame] = useState<RootFrame>(() => {
    const nextFrame = context.start()

    nextFrame.run(() => {
      urlAtom.catchLinks.set(false)
      urlAtom.sync.set(() => (url, replace) => {
        setTimeout(() => {
          const state = window.history.state

          if (replace) {
            window.history.replaceState(state, '', url.href)
            return
          }

          window.history.pushState(state, '', url.href)
        }, 0)
      })
    })

    return nextFrame
  })

  return (
    <reatomContext.Provider value={frame}>{children}</reatomContext.Provider>
  )
}
