const toAbortError = (reason: unknown) => {
  if (reason instanceof Error) {
    if (reason.name === 'AbortError') {
      return reason
    }

    const error = new Error(reason.message)
    error.name = 'AbortError'
    ;(error as Error & { cause?: unknown }).cause = reason

    if (reason.stack) {
      error.stack = reason.stack
    }

    return error
  }

  const error = new Error(typeof reason === 'string' ? reason : 'aborted')
  error.name = 'AbortError'
  return error
}

export const sleepWithAbortSignal = (ms: number, signal: AbortSignal) => {
  if (signal.aborted) {
    return Promise.reject(toAbortError(signal.reason))
  }

  return new Promise<void>((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      cleanup()
      resolve()
    }, ms)

    const onAbort = () => {
      clearTimeout(timeoutId)
      cleanup()
      reject(toAbortError(signal.reason))
    }

    const cleanup = () => {
      signal.removeEventListener('abort', onAbort)
    }

    signal.addEventListener('abort', onAbort)
  })
}
