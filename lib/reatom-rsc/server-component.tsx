import { type Rec, wrap } from '@reatom/core'
import type { ReactNode } from 'react'

import { frameCache } from './frame-cache'
import { ReatomHydrator } from './hydrator'
import { memoryStorage, type Snapshot } from './storage'

export const reatomServerComponent = <Props extends Rec = {}>(
  renderFn: (props: Props) => ReactNode | Promise<ReactNode>,
) => {
  return (props: Props) => {
    const frame = frameCache()

    return frame.run(async () => {
      const beforeSnapshot = { ...memoryStorage.snapshotAtom() }
      const node = await wrap(renderFn(props))
      const afterSnapshot = memoryStorage.snapshotAtom()
      const diff = diffSnapshot(beforeSnapshot, afterSnapshot)

      return (
        <>
          <ReatomHydrator snapshotDiff={diff} />
          {node}
        </>
      )
    })
  }
}

const diffSnapshot = (before: Snapshot, after: Snapshot) => {
  const diff: Snapshot = {}

  for (const key in after) {
    const nextRecord = after[key]
    const previousRecord = before[key]

    if (
      !previousRecord ||
      previousRecord.id !== nextRecord.id ||
      previousRecord.version !== nextRecord.version
    ) {
      diff[key] = nextRecord
    }
  }

  return diff
}
