'use client'

import { urlAtom, wrap } from '@reatom/core'
import { reatomComponent } from '@reatom/react'

import {
  clearFilters,
  fetchOrders,
  requestLogAtom,
  setPage,
  setStatuses,
  stressStatuses,
  type FilterStatus,
  statusesAtom,
  stressStatusesAction,
  pageAtom,
} from '../lib/model'

const STATUS_OPTIONS: FilterStatus[] = ['draft', 'processing', 'archive']

export const OrdersClient = reatomComponent(() => {
  const data = fetchOrders.data()
  const error = fetchOrders.error()
  const pending = fetchOrders.pending()
  const currentStatuses = statusesAtom()
  const currentPage = pageAtom()
  const currentUrl = urlAtom().href
  const requestLog = requestLogAtom()
  const isStressRunning = stressStatusesAction.pending() > 0

  return (
    <main style={{ fontFamily: 'sans-serif', padding: 24 }}>
      <h1>Next + Reatom RSC URL Repro</h1>

      <p>
        This reproduces the same moving parts as the app: App Router, provider
        URL sync, URL-backed atoms, SSR-prefetched async data, and client-side
        filter changes.
      </p>

      <p>
        <strong>Current URL:</strong> {currentUrl}
      </p>
      <p>
        <strong>Current page:</strong> {currentPage}
      </p>
      <p>
        <strong>Current status filter:</strong>{' '}
        {currentStatuses.length > 0 ? currentStatuses.join(', ') : 'none'}
      </p>
      <p>
        <strong>Reactive fetch pending count:</strong> {pending}
      </p>

      <section>
        <h2>Page</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[1, 2, 3].map((page) => (
            <button key={page} onClick={wrap(() => setPage(page))}>
              Set page {page}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2>Status filter</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {STATUS_OPTIONS.map((status) => (
            <button
              key={status}
              onClick={wrap(() => {
                setStatuses([status])
              })}
            >
              Filter {status}
            </button>
          ))}
          <button onClick={wrap(() => clearFilters())}>Clear filters</button>
          <button
            onClick={wrap(() => stressStatuses())}
            disabled={isStressRunning}
          >
            {isStressRunning ? 'Stress running...' : 'Stress status changes'}
          </button>
        </div>
      </section>

      <section>
        <h2>Result</h2>
        {error ? (
          <p>
            <strong>Error:</strong> {error.message}
          </p>
        ) : null}
        <p>
          <strong>Hydrated list size:</strong> {data.items.length}
        </p>
        <ul>
          {data.items.map((item) => (
            <li key={item.id}>
              #{item.id} · {item.label} · {item.status}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Request log</h2>
        <p>
          One entry here equals one underlying async page request. This is the
          easiest thing to watch in CodeSandbox without the app’s business API.
        </p>
        <ol>
          {requestLog.map((entry) => (
            <li key={entry.id}>
              request #{entry.id} · page {entry.page} · statuses{' '}
              {entry.statuses.length > 0 ? entry.statuses.join(',') : 'none'} ·{' '}
              {entry.phase}
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}, 'OrdersClient')
