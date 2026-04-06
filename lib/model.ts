import {
  abortVar,
  action,
  atom,
  computed,
  withAsync,
  withAsyncData,
  withParams,
  withSearchParams,
  wrap,
} from '@reatom/core'

import { withSsr } from './reatom-rsc/storage'
import { sleepWithAbortSignal } from './sleepWithAbortSignal'

export type FilterStatus = 'archive' | 'draft' | 'processing'

interface OrderItem {
  id: string
  label: string
  status: FilterStatus
}

interface OrdersData {
  items: OrderItem[]
  page: number
  count: number
  hasMore: boolean
}

interface RequestLogEntry {
  id: number
  page: number
  statuses: FilterStatus[]
  phase: 'aborted' | 'fulfilled' | 'pending'
}

const DEFAULT_COUNT = 5
const DEFAULT_PAGE = 1
const DEFAULT_STATUSES: FilterStatus[] = []
const FORWARD_ABORT_SIGNAL = false
const STATUS_OPTIONS: FilterStatus[] = ['draft', 'processing', 'archive']
const STRESS_SEQUENCE: FilterStatus[] = [
  'draft',
  'processing',
  'archive',
  'processing',
  'draft',
  'archive',
  'draft',
  'processing',
  'archive',
  'draft',
]

const EMPTY_DATA: OrdersData = {
  items: [],
  page: DEFAULT_PAGE,
  count: DEFAULT_COUNT,
  hasMore: false,
}

let nextRequestId = 0

const normalizePositiveInteger = ({
  fallback,
  value,
}: {
  fallback: number
  value: number | string | undefined
}) => {
  const parsedValue =
    typeof value === 'number' ? value : Number(value ?? Number.NaN)

  if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
    return fallback
  }

  return parsedValue
}

const parseStatuses = (value?: string) => {
  if (!value) {
    return DEFAULT_STATUSES
  }

  const normalizedStatuses = value
    .split(',')
    .map((status) => status.trim())
    .filter((status): status is FilterStatus =>
      STATUS_OPTIONS.includes(status as FilterStatus),
    )

  return Array.from(new Set(normalizedStatuses)).sort()
}

const serializeStatuses = (statuses: FilterStatus[]) => {
  if (statuses.length === 0) {
    return undefined
  }

  return Array.from(new Set(statuses)).sort().join(',')
}

const mergePages = (pages: OrdersData[]) => {
  const items: OrderItem[] = []
  const seenIds = new Set<string>()

  for (const page of pages) {
    for (const item of page.items) {
      if (seenIds.has(item.id)) {
        continue
      }

      seenIds.add(item.id)
      items.push(item)
    }
  }

  const lastPage = pages.at(-1) ?? EMPTY_DATA

  return {
    items,
    page: lastPage.page,
    count: lastPage.count,
    hasMore: lastPage.hasMore,
  }
}

const replaceRequestPhase = ({
  id,
  phase,
}: {
  id: number
  phase: RequestLogEntry['phase']
}) => {
  requestLogAtom.set((currentLog) =>
    currentLog.map((entry) => {
      if (entry.id !== id) {
        return entry
      }

      return {
        ...entry,
        phase,
      }
    }),
  )
}

const buildPageData = ({
  count,
  page,
  statuses,
}: {
  count: number
  page: number
  statuses: FilterStatus[]
}): OrdersData => {
  const filterLabel = statuses.length > 0 ? statuses.join('+') : 'none'

  return {
    items: Array.from({ length: count }, (_, index) => {
      const id = `${page}-${index + 1}-${filterLabel}`
      const status =
        statuses[0] ?? STATUS_OPTIONS[(page + index) % STATUS_OPTIONS.length]

      return {
        id,
        label: `Order ${id}`,
        status,
      }
    }),
    page,
    count,
    hasMore: page < 3,
  }
}

const loadPage = async ({
  count,
  page,
  statuses,
}: {
  count: number
  page: number
  statuses: FilterStatus[]
}) => {
  const abortSubscription = abortVar.subscribe()
  const requestId = ++nextRequestId

  requestLogAtom.set((currentLog) => [
    ...currentLog,
    {
      id: requestId,
      page,
      statuses,
      phase: 'pending',
    },
  ])

  try {
    if (FORWARD_ABORT_SIGNAL) {
      await wrap(
        sleepWithAbortSignal(
          500 + page * 150,
          abortSubscription.controller.signal,
        ),
      )
    } else {
      await wrap(
        new Promise<void>((resolve) => {
          setTimeout(resolve, 500 + page * 150)
        }),
      )
    }

    replaceRequestPhase({
      id: requestId,
      phase: 'fulfilled',
    })

    return buildPageData({
      count,
      page,
      statuses,
    })
  } catch (error) {
    replaceRequestPhase({
      id: requestId,
      phase: 'aborted',
    })
    throw error
  } finally {
    abortSubscription.unsubscribe()
  }
}

export const pageAtom = atom(DEFAULT_PAGE, 'repro.page').extend(
  withParams((value: number) =>
    normalizePositiveInteger({
      value,
      fallback: DEFAULT_PAGE,
    }),
  ),
  withSearchParams('page', {
    parse: (value) =>
      normalizePositiveInteger({
        value,
        fallback: DEFAULT_PAGE,
      }),
    serialize: (value) => {
      if (value === DEFAULT_PAGE) {
        return undefined
      }

      return String(value)
    },
    replace: true,
  }),
)

export const countAtom = atom(DEFAULT_COUNT, 'repro.count').extend(
  withSearchParams('count', {
    parse: (value) =>
      normalizePositiveInteger({
        value,
        fallback: DEFAULT_COUNT,
      }),
    serialize: (value) => {
      if (value === DEFAULT_COUNT) {
        return undefined
      }

      return String(value)
    },
    replace: true,
  }),
)

export const statusesAtom = atom<FilterStatus[]>(
  DEFAULT_STATUSES,
  'repro.statuses',
).extend(
  withParams((statuses) => parseStatuses(statuses.join(','))),
  withSearchParams('statuses', {
    parse: parseStatuses,
    serialize: serializeStatuses,
    replace: true,
  }),
)

export const requestLogAtom = atom<RequestLogEntry[]>([], 'repro.requestLog')

export const fetchOrders = computed(async () => {
  const page = pageAtom()
  const count = countAtom()
  const statuses = statusesAtom()
  const pages = await wrap(
    Promise.all(
      Array.from({ length: page }, (_, pageIndex) => pageIndex + 1).map(
        (currentPage) =>
          wrap(
            loadPage({
              count,
              page: currentPage,
              statuses,
            }),
          ),
      ),
    ),
  )

  return mergePages(pages)
}, 'repro.fetchOrders').extend(
  withAsyncData({
    initState: EMPTY_DATA,
    resetError: 'onCall',
  }),
)

fetchOrders.data.extend(withSsr(fetchOrders.data.name))

export const setPage = action((page: number) => {
  pageAtom.set(page)
}, 'repro.setPage')

export const setStatuses = action((statuses: FilterStatus[]) => {
  pageAtom.set(DEFAULT_PAGE)
  statusesAtom.set(statuses)
}, 'repro.setStatuses')

export const clearFilters = action(() => {
  pageAtom.set(DEFAULT_PAGE)
  statusesAtom.set(DEFAULT_STATUSES)
}, 'repro.clearFilters')

export const stressStatusesAction = action(async () => {
  for (const status of STRESS_SEQUENCE) {
    setStatuses([status])
    await wrap(
      new Promise<void>((resolve) => {
        setTimeout(resolve, 120)
      }),
    )
  }
}, 'repro.stressStatuses').extend(
  withAsync({
    resetError: 'onCall',
  }),
)

export const stressStatuses = action(() => {
  requestLogAtom.set([])
  fetchOrders.error.set(undefined)

  return stressStatusesAction()
}, 'repro.runStressStatuses')
