'use client'

import { reatomContext } from '@reatom/react'
import { useContext, useRef } from 'react'

import { memoryStorage, type Snapshot } from './storage'

const applySnapshotDiff = (currentSnapshot: Snapshot, diff: Snapshot) => {
  const nextSnapshot = { ...currentSnapshot }
  let isModified = false

  for (const [key, incomingRecord] of Object.entries(diff)) {
    if (!incomingRecord) {
      continue
    }

    const existingRecord = currentSnapshot[key]
    if (
      !existingRecord ||
      incomingRecord.timestamp > existingRecord.timestamp
    ) {
      nextSnapshot[key] = incomingRecord
      isModified = true
    }
  }

  return isModified ? nextSnapshot : currentSnapshot
}

interface ReatomHydratorProps {
  snapshotDiff: Snapshot
}

export const ReatomHydrator = ({ snapshotDiff }: ReatomHydratorProps) => {
  const frame = useContext(reatomContext)
  const lastAppliedDiffRef = useRef<Snapshot | null>(null)

  if (
    typeof window !== 'undefined' &&
    frame &&
    lastAppliedDiffRef.current !== snapshotDiff
  ) {
    frame.run(() =>
      memoryStorage.snapshotAtom.set((snapshot) =>
        applySnapshotDiff(snapshot, snapshotDiff),
      ),
    )
    lastAppliedDiffRef.current = snapshotDiff
  }

  return null
}
