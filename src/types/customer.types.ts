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
