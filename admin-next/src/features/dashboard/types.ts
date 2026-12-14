/** `GET dashboard`: the totals on the first screen. Money comes as text with two decimals. */
export interface DashboardSummary {
  total_users: number;
  total_staff: number;
  total_sub_admin: number;
  total_sales: string;
  total_orders: number;
  total_payments: string;
  current_month_payment: string;
  last_month_payment: string;
  total_products: number;
  total_stores: number;
  active_subscriptions: number;
  total_subscriptions: number;
}

export interface TrendYear {
  year: string;
  count: number;
}
export interface TrendMonth {
  month: string;
  month_name: string;
  count: number;
}
export interface TrendWeek {
  week: string;
  week_start: string;
  week_end: string;
  count: number;
}
type Amounts<T> = T & { sales_amount?: number; cancelled_amount?: number };

/** `GET sales-cancellation-report`: sales and cancelled amounts per year, month and ISO week. */
export interface SalesTrend {
  summary: {
    total_sales_amount: number;
    total_cancelled_amount: number;
    net_sales_amount: number;
    cancellation_rate: number;
  };
  by_year: { sales: Amounts<TrendYear>[]; cancelled: Amounts<TrendYear>[] };
  by_month: { sales: Amounts<TrendMonth>[]; cancelled: Amounts<TrendMonth>[] };
  by_week: { sales: Amounts<TrendWeek>[]; cancelled: Amounts<TrendWeek>[] };
}

export type Period = "week" | "month" | "year";
export interface ChartData {
  categories: string[];
  series: { name: string; data: number[] }[];
}
