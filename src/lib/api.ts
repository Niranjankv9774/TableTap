import { supabase } from './supabase'
import { cached } from './cache'
import type {
  Category,
  MenuItem,
  MenuItemDetail,
  CartLineInput,
  OrderConfirmation,
  OrderStatus,
  OrderState,
  KitchenOrder,
  ServiceRequest,
  StaffRole,
} from './types'

const ITEM_FIELDS =
  'id,category_id,name,description,price,image_url,is_vegetarian,is_available,is_bestseller'
const DETAIL_FIELDS =
  ITEM_FIELDS +
  ',item_option_groups(id,name,selection_type,is_required,display_order,' +
  'item_option_choices(id,choice_name,additional_price))'
const ORDER_FIELDS =
  'id,table_number,status,total_amount,created_at,updated_at,' +
  'order_items(item_name,quantity,unit_price,selected_options,notes)'

// ---------- Customer: menu ----------

export function getCategories(): Promise<Category[]> {
  return cached('categories', async () => {
    const { data, error } = await supabase.from('categories').select('*').order('display_order')
    if (error) throw error
    return data as Category[]
  })
}

export interface MenuFilters {
  categoryId?: number
  vegOnly?: boolean
  underPrice?: number
  bestsellerOnly?: boolean
  search?: string
  includeUnavailable?: boolean
}

export function getMenuItems(filters: MenuFilters = {}): Promise<MenuItem[]> {
  return cached(`items:${JSON.stringify(filters)}`, async () => {
    let query = supabase.from('menu_items').select(ITEM_FIELDS).order('name')

    if (filters.categoryId !== undefined) query = query.eq('category_id', filters.categoryId)
    if (filters.vegOnly) query = query.eq('is_vegetarian', true)
    if (filters.underPrice !== undefined) query = query.lt('price', filters.underPrice)
    if (filters.bestsellerOnly) query = query.eq('is_bestseller', true)
    if (filters.search?.trim()) query = query.ilike('name', `%${filters.search.trim()}%`)
    if (!filters.includeUnavailable) query = query.eq('is_available', true)

    const { data, error } = await query
    if (error) throw error
    return data as unknown as MenuItem[]
  })
}

export function getItemDetail(itemId: string): Promise<MenuItemDetail> {
  return cached(`item:${itemId}`, async () => {
    const { data, error } = await supabase
      .from('menu_items')
      .select(DETAIL_FIELDS)
      .eq('id', itemId)
      .order('display_order', { referencedTable: 'item_option_groups' })
      .order('additional_price', { referencedTable: 'item_option_groups.item_option_choices' })
      .single()
    if (error) throw error
    return data as unknown as MenuItemDetail
  })
}

export async function prefetchMenu(): Promise<void> {
  const categories = await getCategories()
  const all = await getMenuItems({ includeUnavailable: true })
  await Promise.all(
    categories.map((c) => getMenuItems({ categoryId: c.id, includeUnavailable: true })),
  )
  await Promise.all(all.map((i) => getItemDetail(i.id)))
}

// ---------- Customer: orders ----------

export async function placeOrder(
  tableNumber: number,
  items: CartLineInput[],
): Promise<OrderConfirmation> {
  const { data, error } = await supabase.rpc('create_customer_order', {
    p_table_number: tableNumber,
    p_items: items,
  })
  if (error) throw new Error(error.message)
  return data as unknown as OrderConfirmation
}

// Safe to retry: the same clientOrderId never creates two orders
export async function placeOrderSafe(
  tableNumber: number,
  items: CartLineInput[],
  clientOrderId: string,
): Promise<OrderConfirmation> {
  const { data, error } = await supabase.rpc('create_customer_order_idempotent', {
    p_table_number: tableNumber,
    p_items: items,
    p_client_order_id: clientOrderId,
  })
  if (error) throw new Error(error.message)
  return data as unknown as OrderConfirmation
}

// Returns null when the token doesn't match any order
export async function getOrderStatus(trackingToken: string): Promise<OrderStatus | null> {
  const { data, error } = await supabase.rpc('get_customer_order_status', {
    p_tracking_token: trackingToken,
  })
  if (error) throw new Error(error.message)
  return (data as unknown as OrderStatus | null) ?? null
}

export async function createServiceRequest(
  tableNumber: number,
  requestType: 'call_waiter' | 'request_bill',
): Promise<unknown> {
  const { data, error } = await supabase.rpc('create_service_request', {
    p_table_number: tableNumber,
    p_request_type: requestType,
  })
  if (error) throw new Error(error.message)
  return data
}

// ---------- Staff: orders ----------

export async function getActiveOrders(): Promise<KitchenOrder[]> {
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_FIELDS)
    .in('status', ['received', 'preparing', 'ready'])
    .order('created_at', { ascending: true })
  if (error) throw error
  return data as unknown as KitchenOrder[]
}

// Last 24 hours, oldest first (the kitchen screen sorts it by status)
export async function getAllOrders(): Promise<KitchenOrder[]> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_FIELDS)
    .gte('created_at', since)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data as unknown as KitchenOrder[]
}

export async function updateOrderStatus(orderId: string, status: OrderState): Promise<void> {
  const { data, error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', orderId)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('Not allowed to update this order')
}

// Bill paid: close a table only when ALL its open orders are ready
export async function closeTable(tableNumber: number): Promise<void> {
  const { data: open, error: readError } = await supabase
    .from('orders')
    .select('id,status')
    .eq('table_number', tableNumber)
    .in('status', ['received', 'preparing', 'ready'])
  if (readError) throw new Error(readError.message)

  if (open?.some((o) => o.status !== 'ready')) throw new Error('NOT_READY')

  const { error } = await supabase
    .from('orders')
    .update({ status: 'completed' })
    .eq('table_number', tableNumber)
    .in('status', ['ready'])
  if (error) throw new Error(error.message)
}

export async function getPendingRequests(): Promise<ServiceRequest[]> {
  const { data, error } = await supabase
    .from('service_requests')
    .select('id,table_number,request_type,status,created_at')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
  if (error) throw error
  return data as ServiceRequest[]
}

export async function completeRequest(requestId: string): Promise<void> {
  const { data, error } = await supabase
    .from('service_requests')
    .update({ status: 'completed' })
    .eq('id', requestId)
    .select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('Not allowed to update this request')
}

export function subscribeToKitchen(onChange: () => void): () => void {
  const channel = supabase
    .channel('kitchen-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'service_requests' }, onChange)
    .subscribe()
  return () => {
    supabase.removeChannel(channel)
  }
}

// ---------- Admin: products ----------

export type MenuItemInput = Omit<MenuItem, 'id'>

export const getAllMenuItems = () => getMenuItems({ includeUnavailable: true })


export async function createMenuItem(input: MenuItemInput): Promise<void> {
  const { error } = await supabase.from('menu_items').insert(input)
  if (error) throw new Error(error.message)
}

export async function updateMenuItem(id: string, input: Partial<MenuItemInput>): Promise<void> {
  const { data, error } = await supabase.from('menu_items').update(input).eq('id', id).select('id')
  if (error) throw new Error(error.message)
  if (!data || data.length === 0) throw new Error('Not allowed to update this product')
}

export async function deleteMenuItem(id: string): Promise<void> {
  const { data, error } = await supabase.from('menu_items').delete().eq('id', id).select('id')
  if (error) {
    if (error.message.toLowerCase().includes('foreign key'))
      throw new Error('This product has past orders and cannot be deleted. Mark it Sold out instead.')
    throw new Error(error.message)
  }
  if (!data || data.length === 0) throw new Error('Not allowed to delete this product')
}


// ___________________________________
export async function getMyRole(): Promise<StaffRole | null> {
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', auth.user.id)
    .maybeSingle()
  if (error || !data) return null
  return data.role as StaffRole
}

export async function getOrdersForDay(date: string): Promise<KitchenOrder[]> {
  const start = new Date(`${date}T00:00:00`)
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000)
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_FIELDS)
    .gte('created_at', start.toISOString())
    .lt('created_at', end.toISOString())
    .order('created_at', { ascending: true })
  if (error) throw new Error(error.message)
  return data as unknown as KitchenOrder[]
}

// ---------- Admin: tables ----------

export async function getTables(): Promise<number[]> {
  const { data, error } = await supabase
    .from('restaurant_tables')
    .select('table_number')
    .order('table_number')
  if (error) throw new Error(error.message)
  return (data ?? []).map((r) => r.table_number as number)
}

export async function addTables(numbers: number[]): Promise<void> {
  const { error } = await supabase
    .from('restaurant_tables')
    .insert(numbers.map((table_number) => ({ table_number })))
  if (error) throw new Error(error.message)
}

// ---------- Admin: product photos ----------

const MAX_PHOTO_BYTES = 2 * 1024 * 1024
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

// Shrinks the photo to max 800 px wide (WebP) so the menu loads fast on 3G
async function shrinkImage(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 800 / bitmap.width)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/webp', 0.82))
    return blob ?? file
  } catch {
    return file // if shrinking fails, upload the original
  }
}

// Uploads a photo and returns its public URL
export async function uploadMenuImage(file: File): Promise<string> {
  if (!PHOTO_TYPES.includes(file.type)) throw new Error('Please choose a JPG, PNG or WebP image.')
  if (file.size > MAX_PHOTO_BYTES) throw new Error('The photo is too large. Maximum size is 2 MB.')

  const body = await shrinkImage(file)
  const ext = body.type === 'image/webp' ? 'webp' : file.type === 'image/png' ? 'png' : 'jpg'
  const path = `${crypto.randomUUID()}.${ext}`

  const { error } = await supabase.storage
    .from('menu-photos')
    .upload(path, body, { contentType: body.type || file.type, cacheControl: '31536000' })
  if (error) throw new Error(`Photo upload failed: ${error.message}`)

  return supabase.storage.from('menu-photos').getPublicUrl(path).data.publicUrl
}