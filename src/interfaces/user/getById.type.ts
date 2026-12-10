export interface ListUserByIdResponse {
  _id: string;
  isDeleted: boolean;
  createdBy: string;
  username: string;
  name: string;
  email: string;
  privilegeId: string;
  companyId: string;
  isActive: boolean;
  isSystemGenerated: boolean;
  createdAt: string;
  updatedAt: string;
  __v: number;
}