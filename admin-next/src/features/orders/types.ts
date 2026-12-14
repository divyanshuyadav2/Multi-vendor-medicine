export interface OrderRow {
  id: number;
  custom_order_item_id: string | null;
  order_id: number;
  custom_order_id: string;
  status: string;
  is_self_pickup: boolean;
  quantity: number;
  price: string | null;
  line_total: string | null;
  currency: string | null;
  product: { id: number; name: string | null; sku: string | null; image_url: string | null };
  store_name: string;
  customer_name: string;
  payment_type: string | null;
  ordered_at: string | null;
}

export interface OrderLine {
  id: number;
  custom_order_item_id: string | null;
  product_id: number;
  product_name: string | null;
  sku: string | null;
  image_url: string | null;
  store_name: string;
  quantity: number;
  price: string | null;
  line_total: string | null;
  currency: string | null;
  status: string;
  attributes: { attribute_name: string; attribute_value: string }[];
  dates: Record<"packed" | "shipped" | "in_transit" | "delivered" | "cancelled", string | null>;
}

export interface OrderDetail {
  order: {
    id: number;
    custom_order_id: string;
    ordered_at: string | null;
    amount: string | null;
    discount_price: string | null;
    estimated_tax: string | null;
    delivery_fee: string | null;
    total_amount: string | null;
    currency: string | null;
    payment_type: string | null;
    payment_status: string | null;
    is_self_pickup: boolean;
    store_name: string;
  };
  items: OrderLine[];
  customer: {
    first_name: string;
    last_name: string;
    email: string;
    calling_code: string;
    mobile: string;
    address: {
      full_name: string | null;
      address: string | null;
      address_1: string | null;
      landmark: string | null;
      neighborhood: string | null;
      township: string | null;
      city: string | null;
      state_name: string | null;
      country_name: string;
      zip_code: string | null;
      calling_code: string | null;
      mobile: string | null;
    } | null;
    self_pickup: {
      receiver: string | null;
      receiver_email: string | null;
      identification_no: string | null;
      calling_code: string | null;
      phone_number: string | null;
      pickup_date: string | null;
      pickup_from: string | null;
      pickup_to: string | null;
    } | null;
  };
}
