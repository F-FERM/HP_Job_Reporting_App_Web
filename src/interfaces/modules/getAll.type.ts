export interface ListModulesResponse {
  success: boolean;
  message: string;
  data: Modules[];
  pagination: Pagination;
  statusCode: number;
}

interface Pagination {
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Modules {
  _id: string;
  companyId: string;
  identity: string;
  __v: number;
  createdAt: string;
  createdBy: null;
  isActive: boolean;
  isDeleted: boolean;
  isSystemGenerated: boolean;
  label: string;
  updatedAt: string;
}