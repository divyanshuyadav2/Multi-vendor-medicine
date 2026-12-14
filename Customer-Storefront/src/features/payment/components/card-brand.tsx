const SPRITE = '/images/payment/card-brands.svg';
const KNOWN = new Set(['mastercard', 'amex', 'interac', 'cartesbancaires', 'jcb', 'unionpay', 'visa', 'diners', 'discover']);
/** Visa and Discover logos are wide (Angular: 50×32, others 32×32). */
const WIDE = new Set(['visa', 'discover']);

/** Card network logo from the Angular sprite; nothing for unknown brands. */
export function CardBrand({ brand, className, width, height = 32 }: { brand?: string; className?: string; width?: number; height?: number }) {
  const key = (brand ?? '').toLowerCase();
  if (!KNOWN.has(key)) return null;
  return (
    <svg width={width ?? (WIDE.has(key) ? 50 : 32)} height={height} className={className} role="img" aria-label={key}>
      <use href={`${SPRITE}#${key}`} />
    </svg>
  );
}
