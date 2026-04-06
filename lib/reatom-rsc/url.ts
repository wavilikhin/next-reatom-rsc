import { noop, type Rec, urlAtom } from '@reatom/core'

export type SearchParamsRecord = Rec<string | string[] | undefined>

const buildUrlFromSearchParams = (searchParams: SearchParamsRecord) => {
  const url = new URL('http://localhost')

  Object.entries(searchParams).forEach(([key, value]) => {
    if (value == null) {
      return
    }

    if (Array.isArray(value)) {
      value.forEach((entry) => {
        url.searchParams.append(key, entry)
      })
      return
    }

    url.searchParams.set(key, value)
  })

  return url
}

export const setupUrlAtom: {
  (url: URL): URL
  ({ searchParams }: { searchParams: SearchParamsRecord }): URL
} = (input) => {
  const url =
    input instanceof URL ? input : buildUrlFromSearchParams(input.searchParams)

  urlAtom.sync.set(() => noop)

  return urlAtom.set(url)
}
