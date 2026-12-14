/** One permission entry, e.g. { name: "add", is_checked: true }. */
export interface PermissionAction {
  name: string;
  is_checked: boolean;
}

/** Module permissions as returned by the login API: [{ name: "Product", permission: [...] }]. */
export interface ModulePermission {
  name: string;
  /** Module-level switch. The sidebar shows a module only when this is true (non-admin users). */
  is_checked?: boolean;
  permission?: PermissionAction[];
}

/** Login response from Laravel (`ApiController@login`), without the token. */
export interface SessionUser {
  user_id: number;
  first_name: string;
  last_name: string;
  email: string;
  country_id: number | null;
  is_account_activate?: number | boolean;
  user_type: string;
  role: number | null;
  permissions: ModulePermission[];
  image_name?: string | null;
  dir_name?: string | null;
  profile_image?: string | null;
  dob?: string | null;
  gender?: string | null;
  mobile?: string | null;
  employee_position?: string | null;
  employee_position_name?: string | null;
}

/** Raw backend login payload. The token never reaches browser JavaScript. */
export interface BackendLoginResponse extends SessionUser {
  status: boolean;
  access_token: string;
  token_type: "Bearer";
  expires_at: string;
}
