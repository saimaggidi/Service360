export type CustomerStatus = "Active" | "Inactive" | "VIP" | "Blacklisted";

export type CustomerSegment = "B2C" | "B2B";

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

export interface MasterEntityRef {
  id: string;
  name: string;
  color?: string | null;
}

export interface ZoneEntityRef {
  id: string;
  name: string;
  code?: string | null;
}

export interface CustomerOptionItem {
  id: string;
  name: string;
  phone?: string;
  code?: string;
  email?: string;
  address?: string;
  city?: string;
  label?: string;
  isGuest?: boolean;
  customerId?: string;
  isActive?: boolean;
}

export type Customer = {
  id: string;
  sl?: string;
  code?: string;
  name: string;
  customerSegment?: CustomerSegment;
  customer_segment?: CustomerSegment;
  tradeName?: string;
  designation?: string;
  pan?: string;
  siteAddress?: string;
  billingAddress?: string;
  contact?: string;
  contactPerson?: string;
  phone: string;
  email?: string;
  whatsapp?: string;
  address: string;
  area?: string;
  city?: string;
  pincode?: string;
  customerType?: string;
  customerTypeId?: string;
  customerTypeColor?: string;
  type?: string;
  industry?: string;
  value?: number;
  amc?: string;
  status: CustomerStatus;
  joinedDate: string;
  note?: string;
  notes?: string;
  gstId?: string;
  gstin?: string;
  registrationDate?: string;
  customerCategory?: string;
  customerCategoryId?: string;
  customerCategoryColor?: string;
  customerTag?: string;
  customerTagId?: string;
  customerTagColor?: string;
  customerSource?: string;
  customerSourceType?: "lead_source" | "referral";
  customerSourceId?: string;
  referralId?: string | null;
  referralName?: string | null;
  customerSourceColor?: string;
  sourceLeadId?: string;
  sourceLeadCode?: string;
  dob?: string | number;
  specialDay?: string;
  specialDate?: string | number;
  addressDetails?: {
    houseNumber?: string;
    buildingName?: string;
    landmark?: string;
    addressArea?: string;
    mainArea?: string;
    pincode?: string;
    city?: string;
    mapLink?: string;
  };
  operationalDetails?: {
    zone?: string;
    zoneId?: string;
    referenceSource?: string;
    customerSourceId?: string;
  };
  profileImage?: string;
  documents?: Array<{ name: string; type: string; size: string; data?: string }>;
  productsCount?: number;
  totalSpent?: number;
  isGuest?: boolean;
  products?: CustomerProduct[];
  services?: CustomerServiceRecord[];
  createdAt?: number | string;
  updatedAt?: number | string;
};

export interface CreateCustomerApiInput {
  name: string;
  phone: string;
  customerSegment?: CustomerSegment;
  customer_segment?: CustomerSegment;
  tradeName?: string | null;
  designation?: string | null;
  pan?: string | null;
  siteAddress?: string | null;
  contactPerson?: string | null;
  email?: string | null;
  whatsapp?: string | null;
  gstin?: string | null;
  dob?: number | null;
  specialDay?: string | null;
  specialDate?: number | null;
  notes?: string | null;
  customerTypeId?: string | null;
  customerCategoryId?: string | null;
  customerTagId?: string | null;
  zoneId?: string | null;
  mainArea?: string | null;
  customerSourceType?: "lead_source" | "referral";
  customerSourceId?: string | null;
  referralId?: string | null;
  houseNumber?: string | null;
  buildingName?: string | null;
  landmark?: string | null;
  addressArea?: string | null;
  pincode?: string | null;
  city?: string | null;
  mapLink?: string | null;
  address?: string | null;
  status?: "Active" | "Inactive" | "Blocked" | string;
  sourceLeadId?: string | null;
  sourceLeadCode?: string | null;
  isGuest?: boolean;
}

export type UpdateCustomerApiInput = Partial<CreateCustomerApiInput>;

export interface CustomerApiItem {
  id: string;
  code?: string;
  customerId?: string;
  name: string;
  customerSegment?: CustomerSegment;
  customer_segment?: CustomerSegment;
  tradeName?: string | null;
  designation?: string | null;
  pan?: string | null;
  siteAddress?: string | null;
  contactPerson?: string | null;
  customerType?: MasterEntityRef | string | null;
  customerCategory?: MasterEntityRef | string | null;
  customerTag?: MasterEntityRef | string | null;
  customerSourceType?: "lead_source" | "referral";
  customerSource?: MasterEntityRef | string | null;
  referral?: { id: string; code: string; name: string } | null;
  zone?: ZoneEntityRef | string | null;
  zoneId?: string;
  zoneName?: string;
  phone: string;
  whatsapp?: string | null;
  email?: string | null;
  dob?: number | string | null;
  specialDay?: string | null;
  specialDate?: number | string | null;
  notes?: string | null;
  gstin?: string | null;
  mainArea?: string | null;
  addressArea?: string | null;
  houseNumber?: string | null;
  buildingName?: string | null;
  landmark?: string | null;
  pincode?: string | null;
  city?: string | null;
  mapLink?: string | null;
  address?: string | null;
  status: "Active" | "Inactive" | "VIP" | "Blacklisted" | "Blocked" | string;
  sourceLeadId?: string | null;
  sourceLeadCode?: string | null;
  referralId?: string | null;
  totalSpent?: number;
  productsCount?: number;
  isGuest?: boolean;
  productCategoryNames?: string[];
  nextServiceDate?: string | null;
  createdAt?: number | string;
  updatedAt?: number | string;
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
  customerSegment?: "B2B" | "B2C" | "All";
  tagId?: string;
  typeId?: string;
  categoryId?: string;
  sourceId?: string;
  productCategoryId?: string;
  productId?: string;
  serviceCategory?: string;
  isGuest?: boolean;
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

export interface GuestOverviewDto {
  guestTotal: number;
  guestServiceCalls: number;
  guestSpendTotal: number;
}

export interface CustomerStatsApiResponse {
  total: number;
  guestTotal?: number;
  byStatus: CustomerStatusStat[];
  byType: CustomerTypeStat[];
  totalSpent: number;
  productsSold: number;
  newThisMonth: number;
}

