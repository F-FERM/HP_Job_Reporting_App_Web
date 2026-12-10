export interface ListUserResponse {
  success: boolean;
  message: string;
  data: User[];
  pagination: Pagination;
  statusCode: number;
}

interface Pagination {
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface User {
  _id: string;
  isDeleted: boolean;
  createdBy: null | string;
  username: string;
  name: string;
  email: string;
  privilegeId: PrivilegeId;
  companyId: string;
  isActive: boolean;
  isSystemGenerated: boolean;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

interface PrivilegeId {
  _id: string;
  name: string;
}