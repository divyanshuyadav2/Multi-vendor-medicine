/** Store as nested in an order's product (store_address is an object, sometimes an array). */
export interface OrderStore {
  mobile?: string | null;
  store_address?: StoreAddress | StoreAddress[] | null;
}

export interface StoreAddress {
  address_line_1?: string | null;
  address_1?: string | null;
}

export interface OrderProduct {
  product_name?: string;
  slug?: string;
  price?: string | number;
  featured_image_name?: string | null;
  featured_dir_name?: string | null;
  store_name?: string;
  store?: OrderStore[];
  avg_rating?: number | string | null;
}

export interface OrderAddress {
  full_name?: string;
  address_1?: string | null;
  address?: string | null;
  landmark?: string | null;
  city?: string | null;
  state_name?: string | { name?: string | null } | null;
  zip_code?: string | null;
  country_name?: string | { name?: string | null } | null;
  calling_code?: string | null;
  mobile?: string | null;
}

export interface SelfPickup {
  receiver?: string;
  receiver_email?: string;
  identification_no?: string;
  pickup_date?: string;
  pickup_from?: string;
  pickup_to?: string;
  calling_code?: string;
  phone_number?: string;
  otp?: string | number;
  pickup_otp?: string | number;
  pickup_code?: string | number;
}

export interface RecurringDetails {
  recurrence_title?: string;
  recurrence_days?: number;
  start_date?: string;
  first_order_value?: number | string;
  recurring_value?: number | string;
  discount_phase?: 'first_order' | string;
}

/** Totals of the whole order, repeated on each of its items. */
export interface OrderTotals {
  sub_total?: string | number;
  discounts?: string | number;
  delivery?: string | number;
  tax_value?: string | number;
  estimated_total?: string | number;
  items_quantity?: number;
  is_recurring?: boolean | number;
  recurring_details?: { discount_phase?: string }[];
}

export type OrderStatus = 'ordered' | 'packed' | 'shipped' | 'delivered' | 'cancelled' | 'closed' | string;

/** One product line of an order (my-orders and order/detail return these; lines of one order share custom_order_id). */
export interface OrderItem {
  id: number;
  custom_order_id?: string;
  product_id: number;
  status: OrderStatus;
  orderDate?: string;
  cancelDate?: string | null;
  quantity?: number | string;
  price?: string | number;
  product?: OrderProduct;
  attributes?: { attribute_name?: string; attribute_value?: string }[];
  price_details?: { unit_price?: string | number; sub_total?: string | number; discount?: string | number; total?: string | number; quantity?: number };
  order_details?: OrderTotals | null;
  address?: OrderAddress | null;
  is_self_pickup?: boolean | number | string;
  delivery_option?: string;
  delivery_type?: string;
  self_pickup?: SelfPickup | null;
  self_pickup_address?: SelfPickup | null;
  pickup_details?: SelfPickup | null;
  pickup_otp?: string | number | null;
  otp?: string | number | null;
  self_pickup_otp?: string | number | null;
  pickup_code?: string | number | null;
  delivery_date?: string | null;
  expected_delivery_date?: string | null;
  estimated_delivery_date?: string | null;
  is_recurring?: boolean | number;
  order_is_recurring?: boolean | number;
  recurring_details?: RecurringDetails | null;
}

export interface OrderPage {
  items: OrderItem[];
  total: number;
}

export interface PaymentDetail {
  status?: string;
  /** 'card', or 'cod' for cash on delivery (paid when the order is handed over). */
  payment_type?: string | null;
  transaction_id?: string;
  amount?: string | number;
  items_quantity?: number;
  discount_price?: string | number;
  estimated_tax?: string | number;
  delivery_fee?: string | number;
  total_amount?: string | number;
  paymentDetails?: { payment_method_details?: { card?: PaymentCard } };
}

export interface PaymentCard {
  brand?: string;
  last4?: string;
  exp_month?: number;
  exp_year?: number;
  funding?: string;
  country?: string;
}

export interface OrderDetail {
  items: OrderItem[];
  payment: PaymentDetail | null;
}

/** A product offered on the Reorders tab (re-order/products). */
export interface ReorderProduct {
  product_id: number;
  product_name: string;
  slug?: string;
  featured_image_name?: string | null;
  featured_dir_name?: string | null;
  price: string | number;
  discount_price?: string | number | null;
  quantity?: number | string;
  attributes?: { attr_id: number; attribute_value_id: number }[];
  avg_rating?: number | string | null;
}

/** Which orders a tab lists (my-orders `status`). */
export type OrderFilter = 'all' | 'open' | 'close' | 'cancel';
