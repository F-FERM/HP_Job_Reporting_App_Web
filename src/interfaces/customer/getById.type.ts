
export interface ListCustomerByIdResponse {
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