/** One day of an address's delivery window. Times are 'HH:mm' (the API may return 'HH:mm:ss'). */
export interface AvailabilityDay {
  day: string;
  opening_time: string;
  closing_time: string;
  status: boolean | number | string;
  id?: number;
  address_id?: number;
}

/** A saved delivery address as the API returns it. */
export interface Address {
  id: number;
  full_name?: string | null;
  /** Street address. */
  address?: string | null;
  /** Apartment, suite, building... */
  address_1?: string | null;
  landmark?: string | null;
  /** City (India) or district name (Panama). */
  city?: string | null;
  township?: string | null;
  /** The API returns `neighborhood`; the request sends `neighbourhood`. */
  neighborhood?: string | null;
  neighbourhood?: string | null;
  state_name?: string | { name?: string | null } | null;
  state_id?: number | string | null;
  zip_code?: string | null;
  mobile?: string | null;
  calling_code?: string | null;
  country_name?: string | null;
  country_id?: number | string | null;
  /** 1 = default. */
  is_default?: number | boolean | string | null;
  /** Array or JSON string, under either spelling. */
  availability?: AvailabilityDay[] | string | null;
  availablity?: AvailabilityDay[] | string | null;
}

export interface Country {
  id: number;
  name: string;
}

export interface Township {
  name: string;
}

export interface District {
  id: number;
  name: string;
  townships?: Township[];
}

export interface State {
  id: number;
  state_name: string;
  districts?: District[];
}

/** Request body for address/create and address/update/:id, built exactly like Angular's form value. */
export interface AddressPayload {
  country_id: string;
  full_name: string;
  address: string;
  address_1: string;
  landmark: string;
  city: string;
  state_id: number | string;
  zip_code: string;
  mobile: string;
  calling_code: string;
  /** Sic: the API expects this spelling. */
  availablity: {
    day: string;
    opening_time: string;
    closing_time: string;
    status: boolean;
  }[];
  item: { township: string; neighbourhood: string }[];
  /** Panama only (spread from item[0], as Angular did). */
  township?: string;
  neighbourhood?: string;
}
