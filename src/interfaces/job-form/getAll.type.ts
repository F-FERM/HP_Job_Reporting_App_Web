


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
  items: Item[];
  finalTotalAmount: number;
  customerId: CustomerId;
  customerNameSnapshot: string;
  customerCodeSnapshot?: string;
  bookSerialNo: string;
  serialNo?: string;
  lpoNumber?: string;
  locationId?: JobNameId | null;
  locationNameSnapshot?: string;
  hardCopyImageUrls: string[];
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
  code?: string;
  name: string;
  phone: string;
}

export interface Item {
  jobCardNumber?: string;
  jobCode?: string;
  winNumber?: string;
  jobNameId: JobNameId;
  jobNameSnapshot: string;
  lpoNumber?: string;
  remark?: string;
  amount: number;
  isVatApplicable?: boolean;
  vatPercentage: number;
  vatAmount: number;
  totalAmount: number;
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