/**
 * Digits a mobile number has after the country code, per dial code. Countries
 * not listed fall back to the E.164 range. "+1-xxx" dial codes (Caribbean,
 * US territories) already include the area code, so 7 digits remain.
 */
interface PhoneRule {
  min: number;
  max: number;
}

const FALLBACK: PhoneRule = { min: 6, max: 15 };

const exactly = (digits: number): PhoneRule => ({ min: digits, max: digits });

const RULES: Record<string, PhoneRule> = {
  // Central America and the Caribbean
  '+507': exactly(8), // Panama
  '+506': exactly(8), // Costa Rica
  '+503': exactly(8), // El Salvador
  '+502': exactly(8), // Guatemala
  '+504': exactly(8), // Honduras
  '+505': exactly(8), // Nicaragua
  '+501': exactly(7), // Belize
  '+53': exactly(8), // Cuba
  '+509': exactly(8), // Haiti
  // North America
  '+1': exactly(10), // United States, Canada
  '+52': exactly(10), // Mexico
  // South America
  '+57': exactly(10), // Colombia
  '+58': exactly(10), // Venezuela
  '+593': exactly(9), // Ecuador
  '+51': exactly(9), // Peru
  '+591': exactly(8), // Bolivia
  '+56': exactly(9), // Chile
  '+54': { min: 10, max: 11 }, // Argentina (with or without the mobile 9)
  '+55': exactly(11), // Brazil
  '+595': exactly(9), // Paraguay
  '+598': exactly(8), // Uruguay
  // Europe
  '+34': exactly(9), // Spain
  '+44': exactly(10), // United Kingdom
  '+33': exactly(9), // France
  '+49': { min: 10, max: 11 }, // Germany
  '+39': { min: 9, max: 10 }, // Italy
  '+351': exactly(9), // Portugal
  '+31': exactly(9), // Netherlands
  '+32': exactly(9), // Belgium
  '+41': exactly(9), // Switzerland
  '+7': exactly(10), // Russia, Kazakhstan
  // Asia, Middle East, Oceania
  '+91': exactly(10), // India
  '+86': exactly(11), // China
  '+81': exactly(10), // Japan
  '+82': { min: 9, max: 10 }, // South Korea
  '+971': exactly(9), // United Arab Emirates
  '+966': exactly(9), // Saudi Arabia
  '+61': exactly(9), // Australia
  '+64': { min: 8, max: 10 }, // New Zealand
};

export function phoneRule(dialCode: string): PhoneRule {
  if (/^\+1-\d{3}$/.test(dialCode)) return exactly(7);
  return RULES[dialCode] ?? FALLBACK;
}

/** True when `digits` has a valid length for the country of `dialCode`. */
export function isValidPhoneLength(dialCode: string, digits: string) {
  const { min, max } = phoneRule(dialCode);
  return /^\d+$/.test(digits) && digits.length >= min && digits.length <= max;
}
