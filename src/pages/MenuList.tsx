import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ItemCard from '../components/ItemCard'
import Status from '../components/Status'
import { useFetch } from '../hooks/useFetch'
import { getCategories, getMenuItems } from '../lib/api'

export default function MenuList() {
  const { categoryId = 'all' } = useParams()
  const [query, setQuery] = useState('')
  const [vegOnly, setVegOnly] = useState(false)
  const [under150, setUnder150] = useState(false)
  const [bestsellers, setBestsellers] = useState(false)

  const { data: items, loading, error } = useFetch(
    () =>
      getMenuItems({
        categoryId: categoryId === 'all' ? undefined : Number(categoryId),
        includeUnavailable: true,
      }),
    [categoryId],
  )
  const { data: categories } = useFetch(getCategories, [])

  const title =
    categoryId === 'all'
      ? 'All items'
      : categories?.find((c) => String(c.id) === categoryId)?.name ?? 'Menu'

  const q = query.trim().toLowerCase()
  const visible = (items ?? []).filter((i) => {
    if (q && !i.name.toLowerCase().includes(q)) return false
    if (vegOnly && !i.is_vegetarian) return false
    if (under150 && i.price >= 150) return false
    if (bestsellers && !i.is_bestseller) return false
    return true
  })

  const anyFilter = q !== '' || vegOnly || under150 || bestsellers
  const clear = () => {
    setQuery('')
    setVegOnly(false)
    setUnder150(false)
    setBestsellers(false)
  }

  const chip = (on: boolean) =>
    `whitespace-nowrap rounded-full border px-4 text-sm font-medium transition ${
      on
        ? 'border-amber-700 bg-amber-700 text-white'
        : 'border-stone-300 bg-white text-stone-700'
    }`

  return (
    <div className="pb-8">
      {/* Header */}
      <section className="bg-gradient-to-br from-amber-700 to-amber-900 px-4 pb-6 pt-4 text-white">
        <Link to="/menu" className="text-sm text-amber-100 underline">← Categories</Link>
        <h1 className="mt-2 text-2xl font-bold">{title}</h1>
        {!loading && !error && (
          <p className="text-sm text-amber-100">
            {visible.length} item{visible.length !== 1 && 's'}
          </p>
        )}
      </section>

      {/* Search and filters (stay visible while scrolling) */}
      <section className="sticky top-0 z-10 -mt-3 rounded-t-3xl bg-stone-50 px-4 pb-3 pt-4 shadow-sm">
        <div className="flex min-h-12 items-center gap-2 rounded-full border border-stone-300 bg-white px-4">
          <span aria-hidden="true">🔍</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name"
            aria-label="Search by name"
            className="w-full bg-transparent outline-none"
          />
        </div>

        <div className="mt-3 flex items-center gap-2 overflow-x-auto">
          <button className={chip(vegOnly)} onClick={() => setVegOnly(!vegOnly)}>
            🌱 Veg only
          </button>
          <button className={chip(under150)} onClick={() => setUnder150(!under150)}>
            Under ₹150
          </button>
          <button className={chip(bestsellers)} onClick={() => setBestsellers(!bestsellers)}>
            ★ Bestsellers
          </button>
          {anyFilter && (
            <button className="whitespace-nowrap px-2 text-sm font-medium text-amber-800 underline" onClick={clear}>
              Clear
            </button>
          )}
        </div>
      </section>

      {/* Items */}
      <main className="space-y-3 bg-stone-50 px-4 pt-2">
        <Status loading={loading} error={error} />

        {visible.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}

        {!loading && !error && visible.length === 0 && (
          <div className="py-10 text-center text-stone-500">
            <p className="text-4xl">🍽️</p>
            <p className="mt-2">No items match your search.</p>
          </div>
        )}
      </main>
    </div>
  )
}