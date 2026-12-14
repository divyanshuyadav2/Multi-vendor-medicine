/** Centered, chrome-free layout for sign-in/up screens (Angular: .sp-wrap). */
export default function AuthLayout({ children }: LayoutProps<'/'>) {
  return <main className="flex min-h-dvh items-start justify-center bg-white px-4 py-[15px] sm:items-center">{children}</main>;
}
