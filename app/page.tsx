import type { Rec } from '@reatom/core'
import { wrap } from '@reatom/core'

import { OrdersClient } from '../components/OrdersClient'
import { fetchOrders } from '../lib/model'
import { ReatomUrlInitializer } from '../lib/reatom-rsc/ReatomUrlInitializer'
import { reatomServerComponent } from '../lib/reatom-rsc/server-component'
import { setupUrlAtom } from '../lib/reatom-rsc/url'

interface PageProps {
  searchParams?: Promise<Rec<string | string[] | undefined>>
}

export default reatomServerComponent<PageProps>(async ({ searchParams }) => {
  const resolvedSearchParams = searchParams ? await wrap(searchParams) : {}

  setupUrlAtom({ searchParams: resolvedSearchParams })
  await wrap(fetchOrders())

  return (
    <ReatomUrlInitializer searchParams={resolvedSearchParams}>
      <OrdersClient />
    </ReatomUrlInitializer>
  )
})
