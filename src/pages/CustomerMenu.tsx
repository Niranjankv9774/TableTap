import { Link } from 'react-router-dom'
import Status from '../components/Status'
import { useFetch } from '../hooks/useFetch'
import { getCategories } from '../lib/api'

// Emoji and colour per category name. Unknown names fall back to the default.
const STYLE: Record<string, { icon: string; bg: string }> = {
  coffee: { icon: '☕', bg: 'bg-amber-100' },
  tea: { icon: '🍵', bg: 'bg-green-100' },
  snacks: { icon: '🥪', bg: 'bg-orange-100' },
  meals: { icon: '🍔', bg: 'bg-red-100' },
  desserts: { icon: '🍰', bg: 'bg-pink-100' },
}
const DEFAULT_STYLE = { icon: '🍽️', bg: 'bg-stone-100' }

export default function CustomerMenu() {
  const { data: categories, loading, error } = useFetch(getCategories, [])

  return (
    <div className="pb-8">
      {/* Banner */}
      <section className="bg-gradient-to-br from-amber-700 to-amber-900 px-4 pb-8 pt-6 text-white">
        <p className="text-sm text-amber-100">Welcome 👋</p>
        <h1 className="mt-1 text-2xl font-bold">What would you like today?</h1>

        <Link
          to="/menu/all"
          className="mt-4 flex min-h-12 items-center gap-2 rounded-full bg-white px-4 text-stone-500 shadow-md"
        >
          <span aria-hidden="true">🔍</span>
          <span>Search the whole menu</span>
        </Link>
      </section>

      {/* Categories */}
      <main className="-mt-3 rounded-t-3xl bg-stone-50 px-4 pt-6">
        <h2 className="text-lg font-bold text-stone-800">Categories</h2>

        <Status loading={loading} error={error} />

        <div className="mt-3 grid grid-cols-2 gap-3">
          {categories?.map((c) => {
            const s = STYLE[c.name.toLowerCase()] ?? DEFAULT_STYLE
            return (
              <Link
                key={c.id}
                to={`/menu/${c.id}`}
                className="flex flex-col items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200 transition active:scale-95"
              >
                <span className={`flex h-14 w-14 items-center justify-center rounded-full text-3xl ${s.bg}`}>
                  {s.icon}
                </span>
                <span className="font-semibold text-stone-800">{c.name}</span>
              </Link>
            )
          })}
        </div>
      </main>
    </div>
  )
}