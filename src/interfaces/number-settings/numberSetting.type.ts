export type NumberSettingMode = "Auto" | "Manual";

export interface NumberSetting {
  _id: string;
  companyId: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
  mode: NumberSettingMode;
  nextNumber: number;
  nextNumberRaw: string;
  prefix: string;
  __v?: number;
}

export interface ListNumberSettingsResponse {
  success: boolean;
  message: string;
  data: NumberSetting[];
  pagination: {
    totalCount: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  statusCode: number;
}

export interface GetNumberSettingByIdResponse {
  success: boolean;
  message: string;
  data: NumberSetting;
  statusCode: number;
}

export interface UpdateNumberSettingPayload {
  prefix: string;
  nextNumber: number;
  nextNumberRaw: string;
  mode: NumberSettingMode;
}

export interface UpdateNumberSettingResponse {
  success: boolean;
  message: string;
  data: NumberSetting;
  statusCode: number;
}
