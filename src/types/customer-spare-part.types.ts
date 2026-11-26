export type ReplacementStatus =
  | 'Included with Product'
  | 'Installed'
  | 'Upcoming Due'
  | 'Due for Replacement'
  | 'Overdue'
  | 'Follow-up Pending'
  | 'Replacement Completed';

export type SpareCustomerType = 'Onboarded' | 'Service Guest' | 'Walk-in';
export type SpareSourceType =
  | 'product_install'
  | 'sales_billing'
  | 'service_closure'
  | 'customer_billing'
  | 'direct_sale';

export interface CustomerSparePart {
  id: string;
  customerSparePartId?: string;
  customerId: string | null;
  customerCode?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  customerAddress?: string | null;
  customerType?: SpareCustomerType;
  sourceType?: SpareSourceType;
  serviceRequestId?: string | null;
  serviceRequestNumber?: string | null;
  customerProductId?: string | null;
  sparePartId?: string | null;
  salesOrderId?: string | null;
  salesOrderItemId?: string | null;
  invoiceNumber?: string | null;
  partName: string;
  partCode?: string | null;
  sku?: string | null;
  partCategory: string;
  quantity: number;
  unitPrice: number | null;
  totalPrice: number | null;
  salePrice: number | null; // For compatibility with existing views
  warrantyMonths?: number | null;
  mappingType?: 'PRODUCT_MAPPED' | 'DIRECT_SALE' | 'REPLACEMENT';
  parentProductName?: string | null;
  saleDate: string;
  replacementDueDate?: string | null;
  status: ReplacementStatus;
  technicianId?: string | null;
  technicianName?: string | null;
  notes?: string | null;
  createdDate?: number;
  updatedDate?: number;
}

export interface CustomerSparePartsListParams {
  customerType?: 'all' | 'onboarded' | 'guest' | 'walkin';
  sourceType?: 'all' | SpareSourceType;
  mappingType?: 'all' | 'PRODUCT_MAPPED' | 'DIRECT_SALE' | 'REPLACEMENT';
  status?: string;
  search?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

export interface CustomerSparesListApiResponse {
  success: boolean;
  data: CustomerSparePart[];
  total?: number;
}

export interface CreateCustomerSparePartInput {
  customerId: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  customerAddress?: string | null;
  customerType?: SpareCustomerType;
  sourceType?: SpareSourceType;
  serviceRequestId?: string | null;
  customerProductId?: string | null;
  sparePartId?: string | null;
  salesOrderId?: string | null;
  salesOrderItemId?: string | null;
  invoiceNumber?: string | null;
  partName: string;
  partCode?: string | null;
  sku?: string | null;
  partCategory?: string;
  quantity?: number;
  unitPrice?: number | null;
  salePrice?: number | null;
  totalPrice?: number | null;
  warrantyMonths?: number | null;
  mappingType?: 'PRODUCT_MAPPED' | 'DIRECT_SALE' | 'REPLACEMENT';
  parentProductName?: string | null;
  saleDate?: string;
  replacementDueDate?: string | null;
  status?: ReplacementStatus;
  technicianId?: string | null;
  technicianName?: string | null;
  notes?: string | null;
}

export interface UpdateCustomerSparePartInput {
  customerProductId?: string | null;
  partName?: string;
  partCode?: string | null;
  sku?: string | null;
  partCategory?: string;
  quantity?: number;
  unitPrice?: number | null;
  salePrice?: number | null;
  totalPrice?: number | null;
  warrantyMonths?: number | null;
  mappingType?: 'PRODUCT_MAPPED' | 'DIRECT_SALE' | 'REPLACEMENT';
  parentProductName?: string | null;
  saleDate?: string;
  replacementDueDate?: string | null;
  status?: ReplacementStatus;
  technicianId?: string | null;
  technicianName?: string | null;
  notes?: string | null;
}

