import { supabase } from './supabase'

import type {
  Category,
  MenuItem,
  MenuItemDetail,
  CartLineInput,
  OrderConfirmation,
} from './types'
 
const ITEM_FIELDS =
  'id,category_id,name,description,price,image_url,is_vegetarian,is_available,is_bestseller'
const DETAIL_FIELDS =ITEM_FIELDS +',item_option_groups(id,name,selection_type,is_required,display_order,' +
  'item_option_choices(id,choice_name,additional_price))'
 
// 1. All categories

export async function getCategories(): Promise<Category[]> {
  const { data, error } = await supabase.from('categories')
    .select('*')
    .order('display_order')

  if (error) throw error
  return data as Category[]
}
 
// 2-6. Menu items with any combination of category, filters and search

export interface MenuFilters {

  categoryId?: number
  vegOnly?: boolean
  underPrice?: number
  bestsellerOnly?: boolean
  search?: string
  includeUnavailable?: boolean

}
 
export async function getMenuItems(filters: MenuFilters = {}): Promise<MenuItem[]> {
  let query = supabase
    .from('menu_items')
    .select(ITEM_FIELDS)
    .eq('is_available', true)
    .order('name')
 
  if (filters.categoryId !== undefined) query = query.eq('category_id', filters.categoryId)

  if (filters.vegOnly) query = query.eq('is_vegetarian', true)

  if (filters.underPrice !== undefined) query = query.lt('price', filters.underPrice)

  if (filters.bestsellerOnly) query = query.eq('is_bestseller', true)

  if (filters.search?.trim()) query = query.ilike('name', `%${filters.search.trim()}%`)
 
  const { data, error } = await query

  if (error) throw error
  return data as unknown as MenuItem[]

}
 
// 7. One item with its option groups and choices (sorted)

export async function getItemDetail(itemId: string): Promise<MenuItemDetail> {

  const { data, error } = await supabase
    .from('menu_items')
    .select(DETAIL_FIELDS)
    .eq('id', itemId)
    .order('display_order', { referencedTable: 'item_option_groups' })
    .order('additional_price', { referencedTable: 'item_option_groups.item_option_choices' })
    .single()

  if (error) throw error
  return data as unknown as MenuItemDetail

}
 
// 8. Place an order (no login needed)

export async function placeOrder(

  tableNumber: number,

  items: CartLineInput[]

): Promise<OrderConfirmation> {
  const { data, error } = await supabase.rpc('create_customer_order', {
    p_table_number: tableNumber,
    p_items: items,
  })

  if (error) throw new Error(error.message)
  return data as unknown as OrderConfirmation

}
 
// 9. Track an order by its private token (response shape not documented yet)

export async function getOrderStatus(trackingToken: string): Promise<unknown> {

  const { data, error } = await supabase.rpc('get_customer_order_status', {

    p_tracking_token: trackingToken,

  })

  if (error) throw new Error(error.message)

  return data

}
 
// 10. Call waiter / request bill

export async function createServiceRequest(
  tableNumber: number,
  requestType: 'call_waiter' | 'request_bill'

): Promise<unknown> {
  const { data, error } = await supabase.rpc('create_service_request', {
    p_table_number: tableNumber,
    p_request_type: requestType,
  })

  if (error) throw new Error(error.message)
  return data

}
 