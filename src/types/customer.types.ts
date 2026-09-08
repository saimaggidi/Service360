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
  phone: string;
  email?: string;
  address: string;
  area?: string;
  city?: string;
  pincode?: string;
  customerType?: "Residential" | "Commercial" | "Industrial";
  status: CustomerStatus;
  joinedDate: string;
  productsCount?: number;
  totalSpent?: number;
  products?: CustomerProduct[];
  services?: CustomerServiceRecord[];
};
