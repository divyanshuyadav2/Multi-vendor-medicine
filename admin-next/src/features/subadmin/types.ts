/** One sub admin, as the list and the edit form read them. `id` is the person's user id. */
export interface Subadmin {
  id: number;
  email: string;
  first_name: string | null;
  last_name: string | null;
  image_name: string | null;
  dir_name: string | null;
  image_url: string | null;
  calling_code: string | null;
  mobile: string | null;
  /** The role's id. */
  employee_position: number | null;
  /** The job title typed in the form. */
  employee_position_name: string;
  role_name: string;
  dob: string | null;
  gender: string | null;
  ID_number: string | null;
  ID_type: string | null;
  country: string | null;
  state: string | null;
  city: string | null;
  township: string | null;
  neighborhood: string | null;
  address_1: string | null;
  address_2: string | null;
  /** 1 working, 0 switched off. */
  status: 0 | 1;
  /** 0 saved as a draft and not finished. */
  subadmin_status: 0 | 1;
  created_by: string;
  created_by_email: string | null;
  created_at: string | null;
}
