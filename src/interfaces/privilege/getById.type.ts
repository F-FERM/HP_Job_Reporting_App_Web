export interface ListPrivilegeByIdResponse {
  _id: string;
  isDeleted: boolean;
  createdBy: string;
  name: string;
  description: string;
  roles: string[];
  isSystemGenerated: boolean;
  companyId: string;
  modulePermissions: ModulePermission[];
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface ModulePermission {
  moduleId: ModuleId;
  canCreate: boolean;
  canRead: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  _id: string;
}

export interface ModuleId {
  _id: string;
  identity: string;
  label: string;
}