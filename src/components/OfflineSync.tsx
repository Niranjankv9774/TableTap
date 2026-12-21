import { useEffect } from 'react'
import { prefetchMenu } from '../lib/api'
import { flushOutbox } from '../lib/outbox'

export default function OfflineSync() {
  useEffect(() => {
    const sync = () => {
      flushOutbox()
      if (navigator.onLine) prefetchMenu().catch(() => {})
    }
    sync() // on app start
    window.addEventListener('online', sync) // when the network returns
    const timer = setInterval(flushOutbox, 15000) // safety net
    return () => {
      window.removeEventListener('online', sync)
      clearInterval(timer)
    }
  }, [])

  return null
}