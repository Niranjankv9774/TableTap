export interface Category {
  id: number
  name: string
  display_order: number
}
 
export interface OptionChoice {
  id: string
  choice_name: string
  additional_price: number
}
 
export interface OptionGroup {
  id: string
  name: string
  selection_type: 'single' | 'multiple'
  is_required: boolean
  display_order: number
  item_option_choices: OptionChoice[]
}
 
export interface MenuItem {
  id: string
  category_id: number
  name: string
  description: string | null
  price: number
  image_url: string | null
  is_vegetarian: boolean
  is_available: boolean
  is_bestseller: boolean
}
 
export interface MenuItemDetail extends MenuItem {
  item_option_groups: OptionGroup[]
}
 
export interface CartLineInput {
  menu_item_id: string
  quantity: number
  choice_ids: string[]
  notes?: string
}
 
export interface OrderConfirmation {
  order_id: string
  tracking_token: string
  total_amount: number
  status: 'received' | 'preparing' | 'ready'
}
 
export type StaffRole = 'admin' | 'staff'