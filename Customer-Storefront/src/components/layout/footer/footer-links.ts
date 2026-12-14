import { ROUTES } from '@/config/routes';

/**
 * Footer columns. Labels are i18n keys. Items without `href` had no
 * destination in the Angular app either; they render as plain text until
 * the business provides a URL (add `href` here and they become links).
 */
export interface FooterLink {
  label: string;
  href?: string;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
}

export const STATIC_FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: 'CureMedz',
    links: [
      { label: 'Terms of Use', href: ROUTES.termsOfUse },
      { label: 'Privacy & Security', href: ROUTES.privacyPolicy },
      { label: 'PrCA Privacy Rights' },
      { label: 'Our Vendor Partners' },
      { label: 'Community' },
      { label: 'Announcements' },
    ],
  },
  {
    title: 'Become a CureMedz Partner!',
    links: [{ label: 'Become an Affiliated Vendor Partner', href: ROUTES.vendorSignUp }, { label: 'Advertise Your Products' }],
  },
  {
    title: 'Customer Services',
    links: [
      { label: 'Help Center' },
      { label: 'Your Account', href: ROUTES.editProfile },
      { label: 'Your Reward Points' },
      { label: 'Your Orders', href: ROUTES.ordersHistory },
      { label: 'Your CureMedz Card' },
      { label: 'Returns or Replacements' },
      { label: 'Submit a Dispute' },
      { label: 'Contact Us' },
      { label: 'Store Pickup' },
      { label: 'Resolution Center' },
    ],
  },
];

/** Add the profile URLs when available; entries without one show as plain icons. */
export const SOCIAL_LINKS: { label: string; icon: string; width: number; height: number; href?: string }[] = [
  { label: 'Facebook', icon: '/images/social/fb-icon.png', width: 33, height: 33 },
  { label: 'Twitter', icon: '/images/social/twitter-icon.png', width: 33, height: 27 },
  { label: 'Instagram', icon: '/images/social/insta-icon.png', width: 33, height: 33 },
];
