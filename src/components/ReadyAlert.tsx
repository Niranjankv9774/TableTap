import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useTableOrders } from '../hooks/useTableOrders'
import { OUTBOX_EVENT } from '../lib/outbox'
import { getTokens } from '../lib/session'

const KEY = 'ready_dismissed'

function loadDismissed(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]')
  } catch {
    return []
  }
}

// Three short beeps
function chime(ctx: AudioContext) {
  ;[0, 0.35, 0.7].forEach((offset) => {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.connect(g)
    g.connect(ctx.destination)
    o.frequency.value = 880
    g.gain.value = 0.25
    const t = ctx.currentTime + offset
    o.start(t)
    o.stop(t + 0.22)
  })
}

export default function ReadyAlert() {
  const { pathname } = useLocation()
  const [tokens, setTokens] = useState(getTokens())
  const [dismissed, setDismissed] = useState<string[]>(loadDismissed())
  const { orders } = useTableOrders(tokens)

  const audio = useRef<AudioContext | null>(null)
  const announced = useRef<Set<string>>(new Set())

  // Re-read tokens after navigation, and when a queued order is finally sent
  useEffect(() => {
    setTokens(getTokens())
  }, [pathname])
  useEffect(() => {
    const refresh = () => setTokens(getTokens())
    window.addEventListener(OUTBOX_EVENT, refresh)
    return () => window.removeEventListener(OUTBOX_EVENT, refresh)
  }, [])

  // Browsers only allow sound after a tap, so unlock audio on the first touch
  useEffect(() => {
    const unlock = () => {
      if (!audio.current) audio.current = new AudioContext()
      audio.current.resume().catch(() => {})
    }
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  const readyOrders = orders.filter((o) => o.status === 'ready' && !dismissed.includes(o.order_id))
  const key = readyOrders.map((o) => o.order_id).join(',')

  // Sound and vibration once for each newly ready order
  useEffect(() => {
    const fresh = readyOrders.filter((o) => !announced.current.has(o.order_id))
    if (fresh.length === 0) return
    fresh.forEach((o) => announced.current.add(o.order_id))
    if (audio.current && audio.current.state === 'running') chime(audio.current)
    navigator.vibrate?.([300, 150, 300])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  if (readyOrders.length === 0) return null

  const done = () => {
    const next = [...dismissed, ...readyOrders.map((o) => o.order_id)]
    localStorage.setItem(KEY, JSON.stringify(next))
    setDismissed(next)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label="Your order is ready"
        className="max-h-[85vh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-6 text-center shadow-2xl"
      >
        <p className="text-5xl">🎉</p>
        <h2 className="mt-2 text-2xl font-bold text-stone-800">
          {readyOrders.length > 1 ? 'Your orders are ready!' : 'Your order is ready!'}
        </h2>
        <p className="mt-1 text-sm text-stone-500">It will be served to your table shortly.</p>

        <div className="mt-4 space-y-3 text-left">
          {readyOrders.map((o) => (
            <section key={o.order_id} className="rounded-2xl bg-green-50 p-3 ring-1 ring-green-200">
              <p className="font-bold text-green-900">
                Order {orders.findIndex((x) => x.order_id === o.order_id) + 1}
              </p>
              <ul className="mt-1 space-y-1 text-sm">
                {o.items.map((it, i) => (
                  <li key={i}>
                    <b>{it.quantity} ×</b> {it.item_name}
                    {it.selected_options.length > 0 && (
                      <span className="block text-stone-600">
                        {it.selected_options.map((s) => s.choice).join(' · ')}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <button onClick={done} className="mt-5 h-12 w-full rounded-xl bg-green-700 text-lg font-semibold text-white">
          Done
        </button>
      </div>
    </div>
  )
}