// True when a failure was caused by the connection, not rejected by the server
export function isNetworkError(e: unknown): boolean {
  if (!navigator.onLine) return true
  const msg = (e instanceof Error ? e.message : String(e)).toLowerCase()
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed')
  )
}