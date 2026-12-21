import { clearSavedBill } from './bill'
const TOKENS = 'session_tokens'

export function getTable(): number | null {
  const v = localStorage.getItem('table')
  return v ? Number(v) : null
}

// A different table means a new customer, so forget the old table's orders
export function saveTable(raw: string): boolean {
  const n = Number(raw)
  if (!Number.isInteger(n) || n < 1 || n > 999) return false
  if (getTable() !== n) {
    localStorage.removeItem(TOKENS)
    clearSavedBill()
  }
  localStorage.setItem('table', String(n))
  return true
}

// All order tokens for this table visit
export function getTokens(): string[] {
  try {
    return JSON.parse(localStorage.getItem(TOKENS) ?? '[]')
  } catch {
    return []
  }
}

export function addToken(t: string) {
  const list = getTokens()
  if (!list.includes(t)) localStorage.setItem(TOKENS, JSON.stringify([...list, t]))
}

export function clearSession() {
  localStorage.removeItem(TOKENS)
}