export interface PermissionAction {
  name: string;
  is_checked: boolean;
}

/** One module of a role's permissions: the module switch and the actions under it. */
export interface PermissionModule {
  name: string;
  is_checked: boolean;
  permission: PermissionAction[];
}

export interface Role {
  id: number;
  name: string;
  /** The name of whoever created the role. */
  guard_name: string;
  /** May the signed-in user change or delete it? Only the roles they made (an admin: any with an owner). */
  editable?: boolean;
  created_at: string | null;
  permission: PermissionModule[];
}
