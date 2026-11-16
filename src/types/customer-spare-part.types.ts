export type ReplacementStatus =
  | 'Included with Product'
  | 'Installed'
  | 'Upcoming Due'
  | 'Due for Replacement'
  | 'Overdue'
  | 'Replacement Completed';

export interface CustomerSparePart {
  id: string;
  customerSparePartId?: string;
  customerId: string;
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

export interface CreateCustomerSparePartInput {
  customerId: string;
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

