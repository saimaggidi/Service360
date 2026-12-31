export type UploadedDoc = {
  type: string;
  name: string;
  size: string;
};

export const DOC_TYPES = [
  "Aadhaar Card",
  "PAN Card",
  "Driving License",
  "Corporate ID Card",
  "Police Verification",
  "Educational Certificate",
] as const;
export type StaffType = "Field Agent" | "Office / Sales Staff";

export interface CreateStaffInput {
  name: string;
  phone: string;
  email?: string | null;
  emergencyContact?: string | null;
  residentialAddress?: string | null;
  staffType: StaffType;
  roleId: string;
  joiningDate: number;
  experienceYears: number;
  monthlyBaseSalary: number;
  shiftStartTime?: string | null;
  shiftEndTime?: string | null;
  isOnDuty?: boolean;
  todayDutyStatus?: "On Duty" | "On Break" | "Off Duty";
  dailyWorkingHours?: number | null;
  monthlyWeekOffs?: number | null;
  notes?: string | null;
  reportsTo?: string | null;
  bloodGroup?: string | null;
  skills?: string[] | null;
  isActive: boolean;
  portalPassword?: string | null;
  geofenceMode?: "everywhere" | "restricted";
  geofenceLocationIds?: string[];
}

// Update payload shares the same contract as creation payload
export type UpdateStaffInput = Partial<CreateStaffInput>;

export interface StaffDto {
  id: string;
  code?: string;
  name: string;
  phone: string;
  email?: string | null;
  emergencyContact?: string | null;
  residentialAddress?: string | null;
  staffType: StaffType;
  roleId?: string | null;
  role?: { id: string; name: string } | null;
  joiningDate?: number | null;
  experienceYears?: number | null;
  monthlyBaseSalary?: number | null;
  shiftStartTime?: string | null;
  shiftEndTime?: string | null;
  isOnDuty?: boolean;
  todayDutyStatus?: "On Duty" | "On Break" | "Off Duty";
  dailyWorkingHours?: number | null;
  monthlyWeekOffs?: number | null;
  notes?: string | null;
  reportsTo?: string | null;
  bloodGroup?: string | null;
  skills?: string[] | null;
  isActive: boolean;
  geofenceMode?: "everywhere" | "restricted";
  geofenceLocations?: Array<{
    id: string;
    code: string;
    name: string;
    radiusMeters: number;
    isEverywhere: boolean;
  }>;
  createdAt?: number | string | null;
  updatedAt?: number | string | null;
  portalCredentials?: { email: string; password: string } | null;
}

export interface StaffListParams {
  pageOffset?: number;
  pageSize?: number;
  page?: number;
  limit?: number;
  search?: string;
  staffType?: StaffType;
  roleId?: string;
  isActive?: boolean;
  sortBy?: "createdAt" | "name" | "code" | "joiningDate" | "monthlyBaseSalary" | string;
  sortOrder?: "asc" | "desc";
}

export interface StaffListResponse {
  totalPages: number;
  totalElements: number;
  pageOffset: number;
  pageSize: number;
  data: StaffDto[];
}

export interface StaffStatsDto {
  total: number;
  active: number;
  inactive: number;
  byStaffType: Array<{
    staffType: string;
    count: number;
  }>;
  newThisMonth: number;
}

export interface StaffOption {
  id: string;
  code?: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  staffType?: StaffType;
  role?: { id: string; name: string } | null;
  hasPortalAccount?: boolean;
  hasErpAccess?: boolean;
}
