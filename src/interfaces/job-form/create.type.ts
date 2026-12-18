export interface AddJobFormPayload {
  date: string;
  customerId: string;
  bookSerialNo: string;
  lpoNumber?: string;
  locationId?: string;
  hardCopyImageUrls: string[];
  items: Item[];
}

interface Item {
  jobCode?: string;
  winNumber?: string;
  jobNameId: string;
  remark?: string;
  amount: number;
  isVatApplicable: boolean;
  vatPercentage: number;
}