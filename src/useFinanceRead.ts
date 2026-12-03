import { useEffect, useState } from 'react'

export type Result<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T }

export function useFinanceRead<T>(read: (signal: AbortSignal) => Promise<T>, enabled = true) {
  const [attempt, setAttempt] = useState(0)
  const [last, setLast] = useState<{ read: typeof read; attempt: number; result: Result<T> }>()
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    const finish = (result: Result<T>) => {
      if (!controller.signal.aborted) setLast({ read, attempt, result })
    }
    read(controller.signal).then(data => finish({ status: 'ready', data }), () => finish({ status: 'error' }))
    return () => controller.abort()
  }, [read, attempt, enabled])
  const result: Result<T> = last?.read === read && last.attempt === attempt ? last.result : { status: 'loading' }
  return { result, retry: () => setAttempt(n => n + 1) }
}
