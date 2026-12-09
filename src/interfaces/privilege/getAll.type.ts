export interface RootObject {
  success: boolean;
  message: string;
  data: Datum[];
  pagination: Pagination;
  statusCode: number;
}

export interface Pagination {
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Datum {
  _id: string;
  isDeleted: boolean;
  createdBy: null | string;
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