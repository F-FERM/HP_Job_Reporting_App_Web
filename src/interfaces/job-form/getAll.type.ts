export interface ListJobFormResponse {
  success: boolean;
  message: string;
  data: JobForm[];
  pagination: Pagination;
  totals: Totals;
  statusCode: number;
}

interface Totals {
  count: number;
  amount: number;
}

interface Pagination {
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface JobForm {
  _id: string;
  isDeleted: boolean;
  createdBy: CreatedBy;
  date: string;
  jobCode: string;
  jobNameIds: JobNameId[];
  jobNamesSnapshot: string[];
  lpoNumber: string;
  customerId: CustomerId;
  customerNameSnapshot: string;
  bookSerialNo: string;
  amount: number;
  winNumber: string;
  locationId: JobNameId;
  locationNameSnapshot: string;
  hardCopyImageUrls: string[];
  remark: string;
  companyId: string;
  submittedAt: string;
  isSystemGenerated: boolean;
  auditHistory: any[];
  createdAt: string;
  updatedAt: string;
  __v: number;
}

interface CustomerId {
  _id: string;
  name: string;
  phone: string;
}

interface JobNameId {
  _id: string;
  name: string;
}

interface CreatedBy {
  _id: string;
  username: string;
  name: string;
}