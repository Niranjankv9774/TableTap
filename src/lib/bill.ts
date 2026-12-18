import { clearSession } from './session'
import type { KitchenOrder, OrderStatus } from './types'

const KEY = 'last_bill'

export interface BillLine {
  name: string
  qty: number
  unit: number // base price + chosen extras
  amount: number
  options: string[]
  notes: string | null
}
export interface BillOrder {
  number: number
  time: string
  lines: BillLine[]
  total: number
}
export interface Bill {
  billNo: string
  table: number
  issuedAt: string
  orders: BillOrder[]
  total: number
  closed: boolean // true once staff closed the table (final bill)
}

export function buildBill(orders: OrderStatus[], closed: boolean): Bill | null {
  if (orders.length === 0) return null
  const sorted = [...orders].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  )
  const billOrders: BillOrder[] = sorted.map((o, i) => ({
    number: i + 1,
    time: o.created_at,
    total: o.total_amount,
    lines: o.items.map((it) => {
      const extras = it.selected_options.reduce((s, x) => s + x.additional_price, 0)
      const unit = it.unit_price + extras
      return {
        name: it.item_name,
        qty: it.quantity,
        unit,
        amount: unit * it.quantity,
        options: it.selected_options.map((x) => x.choice),
        notes: it.notes,
      }
    }),
  }))
  const last = sorted[sorted.length - 1]
  return {
    billNo: `TT-${last.order_id.slice(0, 8).toUpperCase()}`,
    table: last.table_number,
    issuedAt: new Date().toISOString(),
    orders: billOrders,
    total: billOrders.reduce((s, o) => s + o.total, 0),
    closed,
  }
}

export function loadBill(): Bill | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    return null
  }
}

export function clearSavedBill() {
  localStorage.removeItem(KEY)
}

// Table closed: keep the final bill on this phone, then forget the orders
export function finalizeBill(orders: OrderStatus[]) {
  const bill = buildBill(orders, true)
  if (bill) localStorage.setItem(KEY, JSON.stringify(bill))
  clearSession()
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const money = (n: number) => `₹${n}`
const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

// A standalone file the customer can open on any device
export function billToHtml(b: Bill): string {
  const orders = b.orders
    .map(
      (o) => `
    <h3>Order ${o.number} <small>${when(o.time)}</small></h3>
    <table>
      ${o.lines
        .map(
          (l) => `<tr>
        <td>${l.qty} × ${esc(l.name)}${l.options.length ? `<br><small>${esc(l.options.join(' · '))}</small>` : ''}${
            l.notes ? `<br><small><i>"${esc(l.notes)}"</i></small>` : ''
          }</td>
        <td class="r">${money(l.unit)}</td>
        <td class="r">${money(l.amount)}</td></tr>`,
        )
        .join('')}
      <tr class="sub"><td colspan="2">Order total</td><td class="r">${money(o.total)}</td></tr>
    </table>`,
    )
    .join('')

  return `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TableTap bill ${b.billNo}</title>
<style>
 body{font-family:Arial,sans-serif;max-width:480px;margin:24px auto;padding:0 16px;color:#222}
 h1{margin:0} h3{margin:20px 0 4px} small{color:#666;font-weight:normal}
 table{width:100%;border-collapse:collapse} td{padding:6px 0;border-bottom:1px solid #eee;vertical-align:top}
 .r{text-align:right;white-space:nowrap;padding-left:12px} .sub td{font-weight:bold}
 .grand{display:flex;justify-content:space-between;font-size:20px;font-weight:bold;margin-top:20px;padding-top:10px;border-top:2px solid #222}
 .note{margin-top:24px;color:#666;font-size:12px}
</style></head><body>
<h1>☕ TableTap</h1>
<p>Bill no: <b>${b.billNo}</b><br>Table: <b>${b.table}</b><br>Date: ${when(b.issuedAt)}${
    b.closed ? '' : '<br><b>Provisional: more orders may be added</b>'
  }</p>
${orders}
<div class="grand"><span>Total</span><span>${money(b.total)}</span></div>
<p class="note">Thank you for visiting!.</p>
</body></html>`
}

export function downloadBill(b: Bill) {
  const blob = new Blob([billToHtml(b)], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `TableTap-Bill-Table${b.table}-${b.billNo}.html`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// Table bill for the kitchen, built from the table's open orders
export function buildKitchenBill(table: number, orders: KitchenOrder[], closed: boolean): Bill | null {
  if (orders.length === 0) return null
  const sorted = [...orders].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  )
  const billOrders: BillOrder[] = sorted.map((o, i) => ({
    number: i + 1,
    time: o.created_at,
    total: o.total_amount,
    lines: o.order_items.map((it) => {
      const extras = it.selected_options.reduce((s, x) => s + x.additional_price, 0)
      const unit = it.unit_price + extras
      return {
        name: it.item_name,
        qty: it.quantity,
        unit,
        amount: unit * it.quantity,
        options: it.selected_options.map((x) => x.choice),
        notes: it.notes,
      }
    }),
  }))
  return {
    billNo: `TT-${sorted[sorted.length - 1].id.slice(0, 8).toUpperCase()}`,
    table,
    issuedAt: new Date().toISOString(),
    orders: billOrders,
    total: billOrders.reduce((s, o) => s + o.total, 0),
    closed,
  }
}

// Opens the print dialog for a bill (works on a PC or a tablet, no popup window needed)
export function printBill(b: Bill) {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'
  frame.onload = () => {
    frame.contentWindow?.focus()
    frame.contentWindow?.print()
    setTimeout(() => frame.remove(), 2000)
  }
  frame.srcdoc = billToHtml(b)
  document.body.appendChild(frame)
}