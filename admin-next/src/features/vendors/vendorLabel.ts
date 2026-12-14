import type { Vendor } from "./types";

/** The name to call a vendor by in a message: their full name, else their email. */
export const vendorLabel = (v: Pick<Vendor, "first_name" | "last_name" | "email">) =>
  `${v.first_name ?? ""} ${v.last_name ?? ""}`.trim() || v.email;
