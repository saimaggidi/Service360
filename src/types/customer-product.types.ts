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
  categoryId?: string | null;
  productCategoryName?: string | null;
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
  serviceIntervalMonths?: number | null;
  installationRequired: boolean;
  serviceRequired?: boolean;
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
  installedImageUrl?: string | null;
  createdDate: number;
  updatedDate: number;
}

export interface CreateCustomerProductInput {
  customerId: string;
  productType?: CustomerProductType;
  productId?: string | null;
  categoryId?: string | null;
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
  serviceIntervalMonths?: number | null;
  installationRequired?: boolean;
  serviceRequired?: boolean;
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
  installedImageUrl?: string | null;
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

export type ServiceScheduleTab = "all" | "amc" | "warranty" | "paid" | "pending";
export type ServiceScheduleDuePeriod =
  | "all"
  | "overdue"
  | "today"
  | "this_week"
  | "this_month"
  | "last_month"
  | "custom";

export type CoverageTag = "AMC" | "Warranty" | "Paid";
export type PastServiceStatus = "Given" | "Missed" | "Not Taken" | "Initial Due";
export type ServiceDueStatus = "Overdue" | "Due Today" | "Due Soon" | "Upcoming" | "Not Scheduled";

export interface ServiceScheduleQuery {
  tab?: ServiceScheduleTab;
  search?: string;
  zoneId?: string;
  area?: string;
  productName?: string;
  productCategoryId?: string;
  categoryId?: string;
  customerTypeId?: string;
  duePeriod?: ServiceScheduleDuePeriod;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
  exportAll?: boolean;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface ServiceScheduleItem {
  customerProductId: string;
  customerId: string;
  customerCode: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string | null;
  customerSegment: string;
  zoneId: string | null;
  zoneName: string;
  area: string;
  categoryId: string | null;
  categoryName: string;
  customerTypeId: string | null;
  customerTypeName: string;
  isGuest?: boolean;
  productId: string | null;
  productCategoryId?: string | null;
  productCategoryName?: string | null;
  productType: CustomerProductType;
  productName: string;
  brand: string | null;
  modelName: string | null;
  serialNumber: string | null;
  coverageTag: CoverageTag;
  amcContractNumber: string | null;
  amcPlanName: string | null;
  amcEndDate: string | null;
  warrantyEndDate: string | null;
  intervalMonths: number | null;
  serviceLimitLabel: string;
  completedVisitsCount?: number;
  totalVisitsCount?: number;
  remainingVisitsCount?: number;
  lastServiceDate: string | null;
  lastServiceNumber: string | null;
  pastServiceStatus: PastServiceStatus;
  nextServiceDate: string | null;
  openServiceNumber: string | null;
  openServiceStatus: string | null;
  dueStatus: ServiceDueStatus;
  daysUntilDue: number | null;
  missedCyclesCount: number;
  missedCycleDates: string[];
  expiredEntitlementNote: string | null;
  isPendingMissed: boolean;
}

export interface ServiceScheduleFilterOption {
  value: string;
  label: string;
  zoneId?: string | null;
}

export interface ServiceScheduleCounts {
  all: number;
  amc: number;
  warranty: number;
  paid: number;
  pending: number;
}

export interface ServiceScheduleFilterOptions {
  zones: ServiceScheduleFilterOption[];
  areas: ServiceScheduleFilterOption[];
  products: ServiceScheduleFilterOption[];
  productCategories?: ServiceScheduleFilterOption[];
  categories: ServiceScheduleFilterOption[];
  customerTypes: ServiceScheduleFilterOption[];
}

export interface ServiceScheduleResponse {
  items: ServiceScheduleItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  tabCounts: ServiceScheduleCounts;
  filterOptions: ServiceScheduleFilterOptions;
}
