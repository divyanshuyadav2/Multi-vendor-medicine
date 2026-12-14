/** One staff member, as the list and the edit form read them. `id` is the person's user id. */
export interface StaffMember {
  id: number;
  first_name: string | null;
  last_name: string | null;
  email: string;
  image_name: string | null;
  dir_name: string | null;
  image_url: string | null;
  calling_code: string | null;
  mobile: string | null;
  /** The role's id. */
  employee_position: number | null;
  /** The job title typed in the form ("Cashier"). */
  employee_position_name: string;
  role_name: string;
  dob: string | null;
  gender: string | null;
  /** 1 working, 0 switched off (or saved as a draft). */
  status: 0 | 1;
  store_id: number[];
  store_name: string[];
  created_by: string;
  created_by_email: string | null;
  created_at: string | null;
}
