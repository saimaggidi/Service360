export type MasterResourceKey =
  | "locations"
  | "colors"
  | "customer-categories"
  | "customer-types"
  | "customer-tags"
  | "lead-sources"
  | "lead-statuses"
  | "follow-up-types"
  | "follow-up-results"
  | "priorities"
  | "lost-reasons"
  | "brands"
  | "units";

export interface MasterRecord {
  organizationId: string;
  code: string;
  name: string;
  description?: string | null;
  displayOrder: number;
  color?: string | null;
  icon?: string | null;
  isDefault: boolean;
  isActive: boolean;
  createdDate: number;
  updatedDate: number;
  createdBy?: string | null;
  updatedBy?: string | null;

  // Resource-specific primary keys
  locationId?: string;
  colorId?: string;
  customerCategoryId?: string;
  customerTypeId?: string;
  customerTagId?: string;
  leadSourceId?: string;
  leadStatusId?: string;
  followUpTypeId?: string;
  followUpResultId?: string;
  priorityId?: string;
  lostReasonId?: string;
  brandId?: string;
  unitId?: string;
  id?: string;

  // Specific properties
  mainAreas?: string[] | null;
  referencePerson?: string | null;
  referencePhone?: string | null;

  // Extensible for future/custom metadata
  [key: string]: any;
}

export interface MasterListResult {
  totalPages: number;
  totalElements: number;
  pageOffset: number;
  pageSize: number;
  data: MasterRecord[];
}

export interface CreateMasterInput {
  code: string;
  name: string;
  description?: string | null;
  displayOrder?: number;
  color?: string | null;
  icon?: string | null;
  isDefault?: boolean;
  isActive?: boolean;
  mainAreas?: string[] | null;
  referencePerson?: string | null;
  referencePhone?: string | null;
}

export interface UpdateMasterInput {
  code?: string;
  name?: string;
  description?: string | null;
  displayOrder?: number;
  color?: string | null;
  icon?: string | null;
  isDefault?: boolean;
  isActive?: boolean;
  mainAreas?: string[] | null;
  referencePerson?: string | null;
  referencePhone?: string | null;
}

export interface MasterAuditRecord {
  auditId: string;
  organizationId: string;
  masterTable: string;
  recordId: string;
  action: "INSERT" | "UPDATE" | "DELETE";
  fieldChanges: Record<string, { new?: any; old?: any }> | null;
  performedBy?: string | null;
  performedDate: number;
}

export interface MasterQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}
