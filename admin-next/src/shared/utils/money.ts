/** Curemedz sells in India only, so every amount the admin shows is in Indian rupees. */
const RUPEES = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

const amountOf = (amount: string | number | null | undefined) => {
  const value = Number(amount ?? 0);
  return Number.isFinite(value) ? value : 0;
};

/** "₹1,067.00". A missing or unreadable amount is ₹0.00. */
export const money = (amount: string | number | null | undefined): string =>
  RUPEES.format(amountOf(amount));

/** "₹1,068": rounded to whole rupees, with Indian digit grouping (chart axes). */
export const wholeMoney = (amount: string | number | null | undefined): string =>
  `₹${Math.round(amountOf(amount)).toLocaleString("en-IN")}`;

/** "₹25" for a round amount and "₹24.99" otherwise (plan prices). */
export const shortMoney = (amount: string | number | null | undefined): string => {
  const value = amountOf(amount);
  return Number.isInteger(value) ? `₹${value.toLocaleString("en-IN")}` : money(value);
};
