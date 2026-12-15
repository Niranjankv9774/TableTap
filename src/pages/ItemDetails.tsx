import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Status from '../components/Status'
import { useFetch } from '../hooks/useFetch'
import { getItemDetail } from '../lib/api'

export default function ItemDetails() {
  const { id = '' } = useParams()
  const { data: item, loading, error } = useFetch(() => getItemDetail(id), [id])

  // selected[groupId] = list of chosen choice ids
  const [selected, setSelected] = useState<Record<string, string[]>>({})
  const [note, setNote] = useState('')
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)

  if (!item) {
    return (
      <div className="p-4">
        <Link to="/menu" className="text-sm underline">← Back</Link>
        <Status loading={loading} error={error} />
      </div>
    )
  }

  const groups = item.item_option_groups ?? []

  const pick = (groupId: string, choiceId: string, multiple: boolean) => {
    setSelected((prev) => {
      const current = prev[groupId] ?? []
      if (!multiple) return { ...prev, [groupId]: [choiceId] }
      return {
        ...prev,
        [groupId]: current.includes(choiceId)
          ? current.filter((c) => c !== choiceId)
          : [...current, choiceId],
      }
    })
  }

  const chosenIds = Object.values(selected).flat()
  const extras = groups
    .flatMap((g) => g.item_option_choices)
    .filter((c) => chosenIds.includes(c.id))
    .reduce((sum, c) => sum + c.additional_price, 0)

  const unitPrice = item.price + extras
  const missingRequired = groups.some((g) => g.is_required && !(selected[g.id]?.length > 0))

  const add = () => {
    // Cart comes on Day 3. Matches the backend's CartLineInput shape.
    console.log({ menu_item_id: item.id, quantity: qty, choice_ids: chosenIds, notes: note })
    setAdded(true)
  }

  return (
    <div className="p-4 pb-8">
      <Link to={`/menu/${item.category_id}`} className="text-sm underline">← Back</Link>

      {item.image_url && (
        <img src={item.image_url} alt={item.name} className="mt-3 h-48 w-full rounded-xl object-cover" />
      )}

      <h1 className="mt-3 text-2xl font-bold">{item.name}</h1>
      {item.is_bestseller && <span className="text-sm font-medium text-amber-700">★ Bestseller</span>}
      {item.description && <p className="mt-1 text-gray-600">{item.description}</p>}
      <p className="mt-2 text-lg font-semibold">₹{item.price}</p>

      {groups.map((g) => {
        const multiple = g.selection_type === 'multiple'
        return (
          <fieldset key={g.id} className="mt-5">
            <legend className="font-semibold">
              {g.name}{' '}
              <span className="text-sm font-normal text-gray-500">
                {g.is_required ? '(required)' : '(optional)'} · {multiple ? 'choose any' : 'choose one'}
              </span>
            </legend>
            {g.item_option_choices.map((c) => (
              <label key={c.id} className="flex min-h-11 items-center gap-3">
                <input
                  type={multiple ? 'checkbox' : 'radio'}
                  name={g.id}
                  className="h-5 w-5"
                  checked={selected[g.id]?.includes(c.id) ?? false}
                  onChange={() => pick(g.id, c.id, multiple)}
                />
                <span className="flex-1">{c.choice_name}</span>
                {c.additional_price > 0 && <span className="text-gray-600">+₹{c.additional_price}</span>}
              </label>
            ))}
          </fieldset>
        )
      })}

      <label className="mt-5 block">
        <span className="font-semibold">Special instructions</span>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. less sugar"
          className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3"
        />
      </label>

      <div className="mt-6 flex items-center gap-3">
        <button aria-label="Decrease" onClick={() => setQty(Math.max(1, qty - 1))} className="h-11 w-11 rounded-full border text-xl">−</button>
        <span className="w-6 text-center font-semibold">{qty}</span>
        <button aria-label="Increase" onClick={() => setQty(qty + 1)} className="h-11 w-11 rounded-full border text-xl">+</button>
        <button
          onClick={add}
          disabled={missingRequired}
          className="h-12 flex-1 rounded-xl bg-gray-900 font-semibold text-white disabled:bg-gray-300"
        >
          Add ₹{unitPrice * qty}
        </button>
      </div>

      {missingRequired && <p className="mt-2 text-sm text-red-600">Please choose the required options.</p>}
      {added && <p className="mt-2 text-sm text-green-700">Selection captured (cart comes on Day 3).</p>}
    </div>
  )
}