export interface ListCustomerResponse {
  success: boolean;
  message: string;
  data: Customer[];
  pagination: Pagination;
  statusCode: number;
}

interface Pagination {
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Customer {
  _id: string;
  isDeleted: boolean;
  createdBy: string;
  code?: string;
  name: string;
  phone: string;
  remark: string;
  companyId: string;
  isActive: boolean;
  isSystemGenerated: boolean;
  createdAt: string;
  updatedAt: string;
  __v: number;
}