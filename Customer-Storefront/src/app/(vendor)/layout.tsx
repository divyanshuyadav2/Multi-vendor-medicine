/** Vendor sign-up screens have no header or footer. */
export default function VendorLayout({ children }: LayoutProps<'/'>) {
  return <main className="min-h-dvh bg-white">{children}</main>;
}
