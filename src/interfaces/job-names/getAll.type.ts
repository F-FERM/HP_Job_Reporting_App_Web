export interface ListJobNamesResponse {
  success: boolean;
  message: string;
  data: JobNames[];
  pagination: Pagination;
  statusCode: number;
}

interface Pagination {
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface JobNames {
  _id: string;
  isDeleted: boolean;
  createdBy: string;
  code?: string;
  amount?: number;
  name: string;
  companyId: string;
  isActive: boolean;
  isSystemGenerated: boolean;
  createdAt: string;
  updatedAt: string;
  __v: number;
}