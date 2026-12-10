export interface AddJobFormPayload {
  date: string;
  jobCode: string;
  jobNameIds: string[];
  lpoNumber: string;
  customerId: string;
  bookSerialNo: string;
  amount: number;
  winNumber: string;
  locationId: string;
  hardCopyImageUrls: string[];
  remark: string;
}