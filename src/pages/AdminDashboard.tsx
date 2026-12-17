import { useEffect, useState, type FormEvent } from 'react'
import Status from '../components/Status'
import {
  createMenuItem,
  deleteMenuItem,
  getAllMenuItems,
  getCategories,
  updateMenuItem,
  type MenuItemInput,
} from '../lib/api'
import type { Category, MenuItem } from '../lib/types'

const EMPTY: MenuItemInput = {
  category_id: 0,
  name: '',
  description: '',
  price: 0,
  image_url: '',
  is_vegetarian: true,
  is_available: true,
  is_bestseller: false,
}

export default function AdminDashboard() {
  const [items, setItems] = useState<MenuItem[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<{ id: string | null; form: MenuItemInput } | null>(null)

  const load = async () => {
    try {
      const [i, c] = await Promise.all([getAllMenuItems(), getCategories()])
      setItems(i)
      setCategories(c)
      setError('')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const run = async (fn: () => Promise<void>) => {
    try {
      await fn()
      setError('')
      await load()
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    }
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const f = { ...editing.form, image_url: editing.form.image_url || null, description: editing.form.description || null }
    const ok = await run(() => (editing.id ? updateMenuItem(editing.id, f) : createMenuItem(f)))
    if (ok) setEditing(null)
  }

  const remove = (item: MenuItem) => {
    if (confirm(`Delete "${item.name}"?`)) run(() => deleteMenuItem(item.id))
  }

  const catName = (id: number) => categories.find((c) => c.id === id)?.name ?? '—'
  const set = <K extends keyof MenuItemInput>(k: K, v: MenuItemInput[K]) =>
    setEditing((cur) => (cur ? { ...cur, form: { ...cur.form, [k]: v } } : cur))

  const input = 'mt-1 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3'

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Products ({items.length})</h1>
        <button
          onClick={() => setEditing({ id: null, form: { ...EMPTY, category_id: categories[0]?.id ?? 0 } })}
          className="rounded-lg bg-amber-700 px-4 font-medium text-white"
        >
          + Add product
        </button>
      </div>

      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
      <Status loading={loading} error="" />

      <ul className="mt-4 space-y-2">
        {items.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-stone-200">
            <span className={`h-3 w-3 rounded-sm ${i.is_vegetarian ? 'bg-green-500' : 'bg-red-500'}`} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{i.name} {i.is_bestseller && <span className="text-xs text-amber-700">★</span>}</p>
              <p className="text-sm text-stone-500">{catName(i.category_id)} · ₹{i.price}</p>
            </div>
            <button
              onClick={() => run(() => updateMenuItem(i.id, { is_available: !i.is_available }))}
              className={`rounded-lg px-3 text-sm ${i.is_available ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}
            >
              {i.is_available ? 'Available' : 'Sold out'}
            </button>
            <button
              onClick={() =>
                setEditing({
                  id: i.id,
                  form: {
                    category_id: i.category_id,
                    name: i.name,
                    description: i.description ?? '',
                    price: i.price,
                    image_url: i.image_url ?? '',
                    is_vegetarian: i.is_vegetarian,
                    is_available: i.is_available,
                    is_bestseller: i.is_bestseller,
                  },
                })
              }
              className="rounded-lg border px-3 text-sm"
            >
              Edit
            </button>
            <button onClick={() => remove(i)} className="rounded-lg border border-red-300 px-3 text-sm text-red-600">Delete</button>
          </li>
        ))}
      </ul>

      {editing && (
        <div className="fixed inset-0 z-40 flex items-end bg-black/50 sm:items-center sm:justify-center">
          <form onSubmit={save} className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 sm:max-w-md sm:rounded-2xl">
            <h2 className="text-lg font-bold">{editing.id ? 'Edit product' : 'Add product'}</h2>

            <label className="mt-3 block text-sm font-medium">Name
              <input required value={editing.form.name} onChange={(e) => set('name', e.target.value)} className={input} />
            </label>
            <label className="mt-3 block text-sm font-medium">Category
              <select value={editing.form.category_id} onChange={(e) => set('category_id', Number(e.target.value))} className={input}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label className="mt-3 block text-sm font-medium">Price (₹)
              <input required type="number" min={1} value={editing.form.price} onChange={(e) => set('price', Number(e.target.value))} className={input} />
            </label>
            <label className="mt-3 block text-sm font-medium">Description
              <input value={editing.form.description ?? ''} onChange={(e) => set('description', e.target.value)} className={input} />
            </label>
            <label className="mt-3 block text-sm font-medium">Image URL
              <input value={editing.form.image_url ?? ''} onChange={(e) => set('image_url', e.target.value)} placeholder="https://..." className={input} />
            </label>

            <div className="mt-3 space-y-1">
              {([
                ['is_vegetarian', 'Vegetarian'],
                ['is_bestseller', 'Bestseller'],
                ['is_available', 'Available'],
              ] as const).map(([k, label]) => (
                <label key={k} className="flex min-h-11 items-center gap-3">
                  <input type="checkbox" className="h-5 w-5" checked={editing.form[k]} onChange={(e) => set(k, e.target.checked)} />
                  {label}
                </label>
              ))}
            </div>

            <div className="mt-4 flex gap-3">
              <button type="button" onClick={() => setEditing(null)} className="h-12 flex-1 rounded-xl border">Cancel</button>
              <button className="h-12 flex-1 rounded-xl bg-amber-700 font-semibold text-white">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}