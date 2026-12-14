export interface ReportSummary {
  orders: number;
  items: number;
  units: number;
  amount: string;
  cancelled_items: number;
}

export interface OrdersReportRow {
  order_id: number;
  custom_order_id: string;
  ordered_at: string | null;
  customer_name: string;
  payment_type: string | null;
  is_self_pickup: boolean;
  items: number;
  units: number;
  amount: string;
  cancelled_items: number;
  currency: string | null;
}

export interface SalesReport {
  summary: ReportSummary;
  daily: { date: string; orders: number; units: number; amount: string }[];
  top_products: { product_id: number; name: string | null; units: number; amount: string }[];
  from_date: string;
  to_date: string;
}
