export interface AddJobFormPayload {
  date: string;
  items: Item[];
  customerId: string;
  bookSerialNo: string;
  locationId: string;
  hardCopyImageUrls: string[];
}

interface Item {
  jobCode: string;
  jobNameId: string;
  lpoNumber: string;
  remark: string;
  amount: number;
  isVatApplicable: boolean;
  vatPercentage: number;
}