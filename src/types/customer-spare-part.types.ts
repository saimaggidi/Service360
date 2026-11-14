export type ReplacementStatus =
  | 'Installed'
  | 'Upcoming Due'
  | 'Due for Replacement'
  | 'Overdue'
  | 'Replacement Completed';

export interface CustomerSparePart {
  id: string;
  customerId: string;
  sparePartId?: string | null;
  salesOrderId?: string | null;
  invoiceNumber?: string | null;
  partName: string;
  partCode?: string | null;
  sku?: string | null;
  partCategory: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  salePrice: number; // For compatibility with existing views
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
  sparePartId?: string | null;
  salesOrderId?: string | null;
  invoiceNumber?: string | null;
  partName: string;
  partCode?: string | null;
  sku?: string | null;
  partCategory?: string;
  quantity?: number;
  unitPrice?: number;
  salePrice?: number;
  totalPrice?: number;
  saleDate?: string;
  replacementDueDate?: string | null;
  status?: ReplacementStatus;
  technicianId?: string | null;
  technicianName?: string | null;
  notes?: string | null;
}

export interface UpdateCustomerSparePartInput {
  partName?: string;
  partCode?: string | null;
  sku?: string | null;
  partCategory?: string;
  quantity?: number;
  unitPrice?: number;
  salePrice?: number;
  totalPrice?: number;
  saleDate?: string;
  replacementDueDate?: string | null;
  status?: ReplacementStatus;
  technicianId?: string | null;
  technicianName?: string | null;
  notes?: string | null;
}

