import { db } from './db'
import { isNetworkError } from './network'

// Network first. On success, save a copy. If the network is down, use the saved copy.
export async function cached<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  try {
    const data = await fetcher()
    db.cache.put({ key, data, savedAt: Date.now() }).catch(() => {})
    return data
  } catch (e) {
    if (isNetworkError(e)) {
      const hit = await db.cache.get(key)
      if (hit) return hit.data as T
    }
    throw e
  }
}