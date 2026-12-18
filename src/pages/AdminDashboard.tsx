import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import Status from '../components/Status'
import {
  createMenuItem,
  deleteMenuItem,
  getAllMenuItems,
  getCategories,
  updateMenuItem,
  uploadMenuImage,
  type MenuItemInput,
} from '../lib/api'
import type { Category, MenuItem } from '../lib/types'

// Same as MenuItemInput, but the price is text while typing
type FormState = Omit<MenuItemInput, 'price'> & { price: string }

const EMPTY: FormState = {
  category_id: 0,
  name: '',
  description: '',
  price: '',
  image_url: '',
  is_vegetarian: true,
  is_available: true,
  is_bestseller: false,
}

// Keep digits and one dot, and drop leading zeros ("0200" becomes "200", "0.5" stays)
function cleanPrice(raw: string) {
  let s = raw.replace(/[^\d.]/g, '')
  const dot = s.indexOf('.')
  if (dot !== -1) s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, '')
  const [whole, frac] = s.split('.')
  const w = whole.replace(/^0+(?=\d)/, '')
  return frac !== undefined ? `${w}.${frac.slice(0, 2)}` : w
}

export default function AdminDashboard() {
  const [items, setItems] = useState<MenuItem[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<{ id: string | null; form: FormState } | null>(null)
  const [photo, setPhoto] = useState<File | null>(null)
  const [preview, setPreview] = useState('')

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

  // Free the temporary preview address when it changes or the form closes
  useEffect(() => {
    return () => {
      if (preview.startsWith('blob:')) URL.revokeObjectURL(preview)
    }
  }, [preview])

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

  const openForm = (id: string | null, form: FormState) => {
    setPhoto(null)
    setPreview(form.image_url ?? '')
    setEditing({ id, form })
  }

  const closeForm = () => {
    setEditing(null)
    setPhoto(null)
    setPreview('')
  }

  const pickPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // lets the same file be chosen again
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return setError('Please choose a JPG, PNG or WebP image.')
    }
    setError('')
    setPhoto(file)
    setPreview(URL.createObjectURL(file))
  }

  const removePhoto = () => {
    setPhoto(null)
    setPreview('')
    set('image_url', '')
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!editing || saving) return
    const price = Number(editing.form.price)
    if (editing.form.price.trim() === '' || Number.isNaN(price)) {
      return setError('Please enter a  price.')
    }
    if(price <= 0){
      return setError('Price must be greater than ₹0.')
    }

    setSaving(true)
    try {
      let image_url = editing.form.image_url || null
      if (photo) image_url = await uploadMenuImage(photo) // upload first, then save the product

      const f: MenuItemInput = {
        ...editing.form,
        price,
        image_url,
        description: editing.form.description || null,
      }
      const ok = await run(() => (editing.id ? updateMenuItem(editing.id, f) : createMenuItem(f)))
      if (ok) closeForm()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const remove = (item: MenuItem) => {
    if (confirm(`Delete "${item.name}"?`)) run(() => deleteMenuItem(item.id))
  }

  const catName = (id: number) => categories.find((c) => c.id === id)?.name ?? '—'
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setEditing((cur) => (cur ? { ...cur, form: { ...cur.form, [k]: v } } : cur))

  const input = 'mt-1 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3'

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Products ({items.length})</h1>
        <button
          onClick={() => openForm(null, { ...EMPTY, category_id: categories[0]?.id ?? 0 })}
          className="rounded-lg bg-amber-700 px-4 font-medium text-white"
        >
          + Add product
        </button>
      </div>

      {error && <p role="alert" className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <Status loading={loading} error="" />

      <ul className="mt-4 space-y-2">
        {items.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-stone-200">
            {i.image_url ? (
              <img src={i.image_url} alt={i.name} loading="lazy" className="h-12 w-12 rounded-lg object-cover" />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-stone-200 font-bold text-stone-400">
                {i.name[0]}
              </div>
            )}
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
                openForm(i.id, {
                  category_id: i.category_id,
                  name: i.name,
                  description: i.description ?? '',
                  price: String(i.price),
                  image_url: i.image_url ?? '',
                  is_vegetarian: i.is_vegetarian,
                  is_available: i.is_available,
                  is_bestseller: i.is_bestseller,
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
              <input
                required
                type="text"
                inputMode="decimal"
                placeholder="e.g. 200"
                value={editing.form.price}
                onChange={(e) => set('price', cleanPrice(e.target.value))}
                className={input}
              />
            </label>
            <label className="mt-3 block text-sm font-medium">Description
              <input value={editing.form.description ?? ''} onChange={(e) => set('description', e.target.value)} className={input} />
            </label>

            {/* Photo */}
            <div className="mt-3 text-sm font-medium">
              Photo
              <div className="mt-1 flex items-center gap-3">
                {preview ? (
                  <img src={preview} alt="Preview" className="h-20 w-20 rounded-lg object-cover ring-1 ring-stone-200" />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-stone-100 text-xs font-normal text-stone-400">
                    No photo
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  <label className="flex h-11 cursor-pointer items-center justify-center rounded-lg border border-amber-700 px-4 font-medium text-amber-800">
                    {preview ? 'Change photo' : 'Choose photo'}
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pickPhoto} className="sr-only" />
                  </label>
                  {preview && (
                    <button type="button" onClick={removePhoto} className="text-left text-sm font-normal text-red-600 underline">
                      Remove photo
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-1 text-xs font-normal text-stone-500">JPG, PNG or WebP, up to 2 MB. It is resized automatically.</p>
            </div>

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
              <button type="button" onClick={closeForm} disabled={saving} className="h-12 flex-1 rounded-xl border">Cancel</button>
              <button disabled={saving} className="h-12 flex-1 rounded-xl bg-amber-700 font-semibold text-white disabled:opacity-60">
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}