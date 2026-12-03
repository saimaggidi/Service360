export type CustomerProductType = 'catalog' | 'existing';

export type InstallationStatus = 'Pending' | 'Completed' | 'Not Required';
export type RegistrationStatus = 'Pending' | 'Completed';
export type SetupOverallStatus =
  | 'Pending Setup'
  | 'Pending Installation'
  | 'Pending Registration'
  | 'Completed'
  | 'Active'
  | 'Inactive';

/**
 * Calculates overall status dynamically based on independent installation
 * and registration statuses.
 */
export function computeOverallSetupStatus(
  installationStatus?: string | null,
  registrationStatus?: string | null,
  installationRequired: boolean = true
): SetupOverallStatus {
  const normInst: InstallationStatus = !installationRequired
    ? 'Not Required'
    : (installationStatus === 'Completed' ? 'Completed' : (installationStatus === 'Not Required' ? 'Not Required' : 'Pending'));
  const normReg: RegistrationStatus = registrationStatus === 'Completed' ? 'Completed' : 'Pending';

  const isInstDone = normInst === 'Completed' || normInst === 'Not Required';
  const isRegDone = normReg === 'Completed';

  if (!isInstDone && !isRegDone) return 'Pending Setup';
  if (isInstDone && !isRegDone) return 'Pending Registration';
  if (!isInstDone && isRegDone) return 'Pending Installation';
  return 'Completed';
}

export interface CustomerProduct {
  id: string;
  customerId: string;
  customerName?: string;
  customerPhone?: string;
  productType: CustomerProductType;
  productId: string | null;
  productName: string;
  brand: string | null;
  modelName: string | null;
  serialNumber: string | null;
  sku?: string | null;
  quantity?: number;
  price?: number;
  invoiceNumber?: string | null;
  purchaseYear: string | null;
  purchaseDate: string | null;
  sourceType?: "lead_source" | "referral";
  leadSourceId?: string | null;
  referralId?: string | null;
  referenceBy: string | null;
  reference_by?: string | null;
  warrantyCode: string | null;
  warranty_code?: string | null;
  warrantyTimeline: string | null;
  warranty_timeline?: string | null;
  serviceTimeline?: string | null;
  warrantyStartDate: string | null;
  warrantyEndDate: string | null;
  warrantyStatus?: string | null;
  firstServiceDate: string | null;
  installationRequired: boolean;
  installationDate: string | null;
  installationTimeSlot: string | null;
  installationTechnicianId: string | null;
  installationTechnicianName: string | null;
  installationNote: string | null;
  installationStatus: string;
  registrationStatus?: string;
  salesOrderId: string | null;
  salesOrderItemId?: string | null;
  unitIndex?: number;
  status: string;
  notes: string | null;
  imageUrl: string | null;
  createdDate: number;
  updatedDate: number;
}

export interface CreateCustomerProductInput {
  customerId: string;
  productType?: CustomerProductType;
  productId?: string | null;
  productName?: string;
  brand?: string | null;
  modelName?: string | null;
  serialNumber?: string | null;
  sku?: string | null;
  quantity?: number;
  price?: number;
  invoiceNumber?: string | null;
  purchaseYear?: string | null;
  purchaseDate?: string | null;
  sourceType?: "lead_source" | "referral";
  leadSourceId?: string | null;
  referralId?: string | null;
  referenceBy?: string | null;
  warrantyCode?: string | null;
  warrantyTimeline?: string | null;
  warrantyStartDate?: string | null;
  warrantyEndDate?: string | null;
  firstServiceDate?: string | null;
  installationRequired?: boolean;
  installationDate?: string | null;
  installationTimeSlot?: string | null;
  installationTechnicianId?: string | null;
  installationTechnicianName?: string | null;
  installationNote?: string | null;
  installationStatus?: string;
  registrationStatus?: string;
  salesOrderId?: string | null;
  salesOrderItemId?: string | null;
  unitIndex?: number;
  status?: string;
  notes?: string | null;
  imageUrl?: string | null;
}

export type UpdateCustomerProductInput = Partial<CreateCustomerProductInput>;

export interface CustomerProductListResult {
  data: CustomerProduct[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ListCustomerProductsParams {
  page?: number;
  limit?: number;
  customerId?: string;
  productType?: CustomerProductType;
  search?: string;
  status?: string;
}
