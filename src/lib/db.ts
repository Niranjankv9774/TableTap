import Dexie, { type Table } from 'dexie'
import type { CartLineInput } from './types'

export interface CacheRow {
  key: string
  data: unknown
  savedAt: number
}

export interface OutboxOrder {
  clientOrderId: string // created once, reused on every retry
  table: number
  items: CartLineInput[]
  createdAt: number
  status: 'pending' | 'rejected'
  error?: string
}

class TableTapDB extends Dexie {
  cache!: Table<CacheRow, string>
  outbox!: Table<OutboxOrder, string>

  constructor() {
    super('tabletap')
    this.version(1).stores({
      cache: 'key',
      outbox: 'clientOrderId, createdAt',
    })
  }
}

export const db = new TableTapDB()