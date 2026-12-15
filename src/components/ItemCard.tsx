import { Link } from 'react-router-dom'
import type { MenuItem } from '../lib/types'

export default function ItemCard({ item }: { item: MenuItem }) {
  const card = (
    <div className={`flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-stone-200 ${item.is_available ? '' : 'opacity-50'}`}>
      {item.image_url ? (
        <img
          src={item.image_url}
          alt={item.name}
          loading="lazy"
          width={80}
          height={80}
          className="h-20 w-20 rounded-lg object-cover"
        />
      ) : (
        <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-gray-200 text-2xl font-bold text-gray-400">
          {item.name[0]}
        </div>
      )}

      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            aria-label={item.is_vegetarian ? 'Vegetarian' : 'Non-vegetarian'}
            className={`inline-block h-3 w-3 rounded-sm border-2 ${
              item.is_vegetarian ? 'border-green-600 bg-green-500' : 'border-red-600 bg-red-500'
            }`}
          />
          <span className="font-semibold">{item.name}</span>
          {item.is_bestseller && (
            <span className="rounded bg-amber-100 px-1.5 text-xs font-medium text-amber-700">★ Bestseller</span>
          )}
        </div>
        <p className="mt-1 font-semibold text-amber-800">₹{item.price}</p>
        {!item.is_available && <p className="text-sm font-medium text-red-600">Sold out</p>}
      </div>
    </div>
  )

  // Sold-out items are shown but cannot be opened
  return item.is_available ? <Link to={`/item/${item.id}`}>{card}</Link> : card
}