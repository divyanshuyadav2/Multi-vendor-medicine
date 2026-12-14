/** One customer, as the list, the details and the edit form read them. */
export interface Customer {
  id: number;
  first_name: string | null;
  last_name: string | null;
  email: string;
  gender: string | null;
  dob: string | null;
  calling_code: string | null;
  mobile: string | null;
  image_name: string | null;
  dir_name: string | null;
  image_url: string | null;
  /** 1 can sign in, 0 switched off. */
  status: 0 | 1;
  created_at: string | null;
  /** The default address. */
  address: string | null;
  address_1: string | null;
  landmark: string | null;
  neighborhood: string | null;
  city: string | null;
  township: string | null;
  state_id: number | null;
  state: string | null;
  country_id: number | null;
  country: string | null;
  zip_code: string | null;
}
