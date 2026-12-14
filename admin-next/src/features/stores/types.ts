/** One row of the store list. `status` 0 means saved as a draft and not finished. */
export interface StoreRow {
  id: number;
  store_name: string;
  city: string;
  township: string;
  neighborhood: string;
  email: string | null;
  calling_code: string | null;
  mobile: string | null;
  status: 0 | 1;
}

export interface StoreFile {
  image_name: string | null;
  dir_name: string | null;
  url: string | null;
}

export interface StoreDocumentFile extends StoreFile {
  id: number;
  /** What the paper is (for an identity paper: "Aadhar" or "Voter card"). */
  doc_type?: string | null;
  position: number | null;
}

export interface StorePlace {
  country_name: string | null;
  state_id: number | null;
  state_name: string | null;
  city: string | null;
  township: string | null;
  neighborhood: string | null;
  address_1: string | null;
  address_2: string | null;
}

export interface StoreAddress extends StorePlace {
  store_name: string;
  address_line_1: string | null;
  latitude: string | null;
  longitude: string | null;
  store_logo_url: string | null;
}

export interface StoreBank extends StorePlace {
  bank_name: string | null;
  /** The bank's name, where `bank_name` holds its id. */
  bank_name_label?: string;
  account_holder_name: string | null;
  account_number: string | null;
  account_type: string | null;
  aba_number: string | null;
  account_type_name: string;
}

export interface StoreHours {
  day: string;
  status: string;
  from: string | null;
  to: string | null;
}

export interface StoreStaffMember {
  id: number;
  first_name: string | null;
  last_name: string | null;
  employee_position_name: string | null;
  image_url: string | null;
}

/** The whole store, as the view screen and the edit form read it. */
export interface StoreDetail {
  id: number;
  increment_id: string | null;
  store_reg_id: string | null;
  country_id: number | null;
  status: 0 | 1;
  store_name: string;
  ruc: string | null;
  email: string | null;
  website: string | null;
  calling_code: string | null;
  mobile: string | null;
  address: Partial<StoreAddress>;
  bank_details: Partial<StoreBank>;
  open_hours: StoreHours[];
  images: StoreFile[];
  staff: StoreStaffMember[];
  documents: Record<
    | "bank_account_statement_or_credit_card_statement"
    | "certificate_of_public_registry"
    | "business_license"
    | "utility_bill"
    | "identity"
    | "store",
    StoreDocumentFile[]
  >;
}
