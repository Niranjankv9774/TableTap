import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Status from '../components/Status'
import { useFetch } from '../hooks/useFetch'
import { useCart } from '../hooks/useCart'
import { getItemDetail } from '../lib/api'

export default function ItemDetails() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { add: addToCart } = useCart()
  const { data: item, loading, error } = useFetch(() => getItemDetail(id), [id])

  const [selected, setSelected] = useState<Record<string, string[]>>({})
  const [note, setNote] = useState('')
  const [qty, setQty] = useState(1)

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
        [groupId]: current.includes(choiceId) ? current.filter((c) => c !== choiceId) : [...current, choiceId],
      }
    })
  }

  const chosenIds = Object.values(selected).flat()
  const chosen = groups.flatMap((g) => g.item_option_choices).filter((c) => chosenIds.includes(c.id))
  const extras = chosen.reduce((sum, c) => sum + c.additional_price, 0)
  const unitPrice = item.price + extras
  const missingRequired = groups.some((g) => g.is_required && !(selected[g.id]?.length > 0))

  const add = () => {
    addToCart({
      menu_item_id: item.id,
      name: item.name,
      unitPrice,
      quantity: qty,
      choice_ids: chosenIds,
      optionLabels: chosen.map((c) => c.choice_name),
      notes: note.trim(),
    })
    navigate(`/menu/${item.category_id}`)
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
          className="h-12 flex-1 rounded-xl bg-amber-700 font-semibold text-white disabled:bg-gray-300"
        >
          Add ₹{unitPrice * qty}
        </button>
      </div>

      {missingRequired && <p className="mt-2 text-sm text-red-600">Please choose the required options.</p>}
    </div>
  )
}