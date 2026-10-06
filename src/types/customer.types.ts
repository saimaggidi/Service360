export type CustomerStatus = "Active" | "Inactive" | "VIP" | "Blacklisted";

export type CustomerProduct = {
  id: string;
  name: string;
  serialNo: string;
  installDate: string;
  warrantyUntil: string;
  amcActive: boolean;
  amcType?: string;
  status: "Working" | "Service Due" | "Under Repair" | "Replaced";
};

export type CustomerServiceRecord = {
  id: string;
  date: string;
  type: "Installation" | "Breakdown" | "Routine AMC" | "Filter Change";
  technician: string;
  status: "Completed" | "Pending" | "Cancelled";
  cost: number;
};

export type Customer = {
  id: string;
  sl?: string;
  name: string;
  contact?: string;
  phone: string;
  email?: string;
  whatsapp?: string;
  address: string;
  area?: string;
  city?: string;
  pincode?: string;
  customerType?: string;
  type?: string;
  industry?: string;
  value?: number;
  amc?: string;
  status: CustomerStatus;
  joinedDate: string;
  note?: string;
  gstId?: string;
  registrationDate?: string;
  customerCategory?: string;
  customerTag?: string;
  dob?: string;
  specialDay?: string;
  specialDate?: string;
  addressDetails?: {
    houseNumber?: string;
    buildingName?: string;
    landmark?: string;
    mainArea?: string;
    pincode?: string;
    mapLink?: string;
  };
  operationalDetails?: {
    zone?: string;
    referenceSource?: string;
  };
  profileImage?: string;
  documents?: Array<{ name: string; type: string; size: string; data?: string }>;
  productsCount?: number;
  totalSpent?: number;
  products?: CustomerProduct[];
  services?: CustomerServiceRecord[];
};

export interface CreateCustomerApiInput {
  name: string;
  phone: string;
  contactPerson: string;
  email: string;
  whatsapp: string;
  gstin: string;
  dob: number;
  specialDay: string;
  specialDate: number;
  notes: string;
  customerTypeId: string;
  customerCategoryId?: string;
  customerTagId?: string;
  zoneId: string;
  mainArea: string;
  customerSourceId?: string;
  houseNumber: string;
  buildingName: string;
  landmark: string;
  addressArea: string;
  pincode: string;
  city: string;
  mapLink: string;
  address: string;
  status: "Active" | "Inactive" | string;
  sourceLeadId?: string;
}

export interface CustomerApiItem {
  id: string;
  code?: string;
  name: string;
  contactPerson?: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  city?: string;
  zoneId?: string;
  zoneName?: string;
  mainArea?: string;
  status: "Active" | "Inactive" | "VIP" | "Blacklisted" | string;
  totalSpent?: number;
  productsCount?: number;
  createdAt?: number | string;
  customerId?: string;
}

export interface CustomerListApiResponse {
  totalPages: number;
  totalElements: number;
  pageOffset: number;
  pageSize: number;
  data: CustomerApiItem[];
}

export interface CustomerQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  zoneId?: string;
  status?: string;
  tagId?: string;
  typeId?: string;
  categoryId?: string;
  sourceId?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface CustomerStatusStat {
  status: string;
  count: number;
}

export interface CustomerTypeStat {
  id: string;
  name: string;
  count: number;
}

export interface CustomerStatsApiResponse {
  total: number;
  byStatus: CustomerStatusStat[];
  byType: CustomerTypeStat[];
  totalSpent: number;
  productsSold: number;
  newThisMonth: number;
}

