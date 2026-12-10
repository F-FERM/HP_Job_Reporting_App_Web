export interface AddPrivilegePayload {
  name: string;
  description: string;
  roles: string[];
  modulePermissions: ModulePermission[];
}

export interface ModulePermission {
  moduleId: string;
  canCreate: boolean;
  canRead: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}