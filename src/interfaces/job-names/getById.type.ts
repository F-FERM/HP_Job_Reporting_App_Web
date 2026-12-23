export interface ListJobNamesByIdResponse {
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