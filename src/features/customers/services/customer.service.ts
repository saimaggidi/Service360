import { apiClient, unwrapApiData } from "@/services/api/api-client";

export interface CustomerOverviewDto {
  customerId: string;
  lifetimeValue: number;
  duePayments: number;
  pendingInvoicesCount: number;
  registeredProductsCount: number;
  serviceCallsCount: number;
  totalInvoicesCount: number;
  operationalZone: string | null;
  operationalArea: string | null;
}

export interface CustomerTimelineItemDto {
  id: string;
  category: string;
  title: string;
  description: string;
  referenceId: string | null;
  performedBy: string | null;
  performedByName: string | null;
  createdDate: number;
}

export interface CustomerTimelineResult {
  data: CustomerTimelineItemDto[];
  page: number;
  limit: number;
  totalElements: number;
  hasMore: boolean;
}

export interface CustomerNoteDto {
  id: string;
  customerId: string;
  title: string | null;
  description: string;
  createdBy: string | null;
  createdByName: string | null;
  updatedBy: string | null;
  createdDate: number;
  updatedDate: number;
}
import { StorageRepository } from "@/services/storage/repository.service";
import { formatDateISO, toSafeDate } from "@/lib/date-utils";
import type {
  Customer,
  CreateCustomerApiInput,
  UpdateCustomerApiInput,
  CustomerStatus,
  CustomerApiItem,
  CustomerListApiResponse,
  CustomerQueryParams,
  CustomerStatsApiResponse,
  GuestOverviewDto,
  CustomerOptionItem,
  MasterEntityRef,
  ZoneEntityRef,
} from "@/types/customer.types";
import { customers as defaultCustomersData } from "@/lib/mock-data";

interface RawMockCustomer {
  id?: string;
  name: string;
  phone?: string;
  contact?: string;
  city?: string;
  status?: string;
  value?: number;
}

const initialCustomers: Customer[] = (defaultCustomersData as RawMockCustomer[]).map((c, index: number) => ({
  id: c.id || `CUS-${1000 + index}`,
  sl: String(index + 1).padStart(2, "0"),
  name: c.name,
  phone: c.phone || "",
  email: c.contact ? `${c.contact.toLowerCase().replace(/\s+/g, ".")}@example.com` : undefined,
  address: `${c.city || "Bengaluru"}, India`,
  city: c.city || "Bengaluru",
  status: (c.status === "Inactive" || c.status === "VIP" || c.status === "Blacklisted" ? c.status : "Active") as CustomerStatus,
  joinedDate: "2025-01-15",
  totalSpent: c.value || 0,
  productsCount: 0,
}));

export interface CreateCustomerExtraData {
  customerSegment?: "B2C" | "B2B";
  tradeName?: string;
  designation?: string;
  pan?: string;
  siteAddress?: string;
  profileImage?: string;
  documents?: Array<{ name: string; type: string; size: string; data?: string }>;
  totalSpent?: number;
  customerType?: string;
  customerCategory?: string;
  customerTag?: string;
  referenceSource?: string;
  zone?: string;
}

class CustomerService {
  private repo = new StorageRepository<Customer>("customers", initialCustomers);

  private inFlightCustomerList = new Map<string, Promise<CustomerListApiResponse>>();
  private inFlightStatsPromise: Promise<CustomerStatsApiResponse> | null = null;

  /**
   * GET /api/customers/options
   * Fetches unpaginated, lightweight customer options for dropdowns & selection
   */
  public async getOptions(
    params?: { search?: string; isActive?: boolean; limit?: number; orderBy?: "name" | "createdDate" },
    options?: { signal?: AbortSignal }
  ): Promise<CustomerOptionItem[]> {
    try {
      const queryParams: Record<string, string | number | boolean> = {};
      if (params?.search) queryParams.search = params.search;
      if (params?.isActive !== undefined) queryParams.isActive = params.isActive;
      if (params?.limit) queryParams.limit = params.limit;
      if (params?.orderBy) queryParams.orderBy = params.orderBy;
      const res = await apiClient.get<CustomerOptionItem[] | { data: CustomerOptionItem[] }>(
        "/api/customers/options",
        queryParams,
        options
      );
      return Array.isArray(res) ? res : Array.isArray((res as { data?: CustomerOptionItem[] })?.data) ? (res as { data: CustomerOptionItem[] }).data : [];
    } catch (err: unknown) {
      console.warn("[CustomerService] GET /api/customers/options failed:", err);
      return [];
    }
  }

  public getCustomers(): Customer[] {
    return this.repo.getAll();
  }

  public getCustomerById(id: string): Customer | undefined {
    return this.repo.getById(id);
  }

  /**
   * Resolves a customer record by ID using all available channels:
   * 1. Local storage repository cache (if complete)
   * 2. Direct backend API fetch
   * 3. Static mock dataset fallback
   * 4. Synthesized customer fallback with specified ID so UI navigation never breaks.
   */
  public async resolveCustomer(id: string): Promise<Customer> {
    let c = this.getCustomerById(id);
    if (!c || (!c.code && !c.gstin && !c.customerType && !c.addressDetails?.buildingName)) {
      const fetched = await this.fetchCustomerById(id);
      if (fetched) {
        c = fetched;
      }
    }
    if (!c) {
      const mockFound = (defaultCustomersData as RawMockCustomer[]).find((x) => x.id === id);
      if (mockFound) {
        c = mockFound as unknown as Customer;
      }
    }
    if (!c) {
      c = this.mapApiItemToCustomer({
        id,
        code: id,
        name: "Customer Profile",
        phone: "+91 98450 00000",
        status: "Active",
      });
    }
    return c;
  }

  /**
   * Transforms an API customer item into a full Customer object,
   * preserving all real API master relations, dates, addresses, and compliance fields.
   */
  public mapApiItemToCustomer(item: CustomerApiItem): Customer {
    const customerId = String(item.customerId || item.id || item.code || "");
    const customerCode = item.code || customerId;

    const resolveName = (val: MasterEntityRef | ZoneEntityRef | string | null | undefined): string => {
      if (!val) return "";
      if (typeof val === "string") return val;
      return val.name || "";
    };

    const resolveColor = (val: MasterEntityRef | ZoneEntityRef | string | null | undefined): string | undefined => {
      if (!val || typeof val !== "object") return undefined;
      return "color" in val && val.color ? val.color : undefined;
    };

    const resolveId = (val: MasterEntityRef | ZoneEntityRef | string | null | undefined): string | undefined => {
      if (!val) return undefined;
      if (typeof val === "string") return val;
      return val.id || undefined;
    };

    const typeName = resolveName(item.customerType) || "Corporate";
    const typeColor = resolveColor(item.customerType);
    const typeId = resolveId(item.customerType);

    const categoryName = resolveName(item.customerCategory) || "Regular Priority";
    const categoryColor = resolveColor(item.customerCategory);
    const categoryId = resolveId(item.customerCategory);

    const tagName = resolveName(item.customerTag) || "Direct Client";
    const tagColor = resolveColor(item.customerTag);
    const tagId = resolveId(item.customerTag);

    const sourceType: "lead_source" | "referral" =
      item.customerSourceType ?? ((item.referral?.id || item.referralId) ? "referral" : "lead_source");
    const sourceName =
      sourceType === "referral"
        ? item.referral?.name || "Referral"
        : resolveName(item.customerSource) || "Direct Walk-in";
    const sourceColor = resolveColor(item.customerSource);
    const sourceId = sourceType === "lead_source" ? resolveId(item.customerSource) : undefined;
    const referralId = sourceType === "referral" ? (item.referral?.id ?? item.referralId ?? null) : null;
    const referralName = sourceType === "referral" ? (item.referral?.name ?? null) : null;

    const zoneName = resolveName(item.zone) || item.zoneName || "South";
    const zoneId = resolveId(item.zone) || item.zoneId;

    const area = item.addressArea || item.mainArea || "";
    const city = item.city || "";
    const pincode = item.pincode || "";

    // Build structured full address if address string is not explicitly provided
    const addressParts = [
      item.houseNumber,
      item.buildingName,
      item.landmark ? `Near ${item.landmark}` : "",
      area,
      city ? (pincode ? `${city} - ${pincode}` : city) : pincode,
    ].filter(Boolean);
    const computedAddress = addressParts.join(", ") || (city ? `${city}, India` : "India");
    const formattedAddress = item.address && item.address.trim() ? item.address.trim() : computedAddress;

    const regDate = formatDateISO(item.createdAt) || formatDateISO(new Date());
    const dobFormatted = item.dob ? (typeof item.dob === "number" ? formatDateISO(item.dob) : String(item.dob)) : undefined;
    const specialDateFormatted = item.specialDate ? (typeof item.specialDate === "number" ? formatDateISO(item.specialDate) : String(item.specialDate)) : undefined;
    const gstinValue = (item.gstin || "").trim();

    return {
      id: customerId,
      code: customerCode,
      sl: customerCode,
      name: item.name || "Customer Profile",
      customerSegment: item.customerSegment || (typeName.toLowerCase().includes("business") || typeName.toLowerCase().includes("dealer") || typeName.toLowerCase().includes("distributor") || Boolean(gstinValue) ? "B2B" : "B2C"),
      tradeName: item.tradeName || undefined,
      designation: item.designation || undefined,
      pan: item.pan || (gstinValue.length >= 12 ? gstinValue.substring(2, 12).toUpperCase() : undefined),
      siteAddress: item.siteAddress || undefined,
      contact: item.contactPerson || item.name || "Primary Contact",
      contactPerson: item.contactPerson || item.name || "Primary Contact",
      phone: item.phone || "",
      whatsapp: item.whatsapp || item.phone || "",
      email: item.email || undefined,
      address: formattedAddress,
      city: city,
      area: area,
      pincode: pincode,
      type: typeName,
      customerType: typeName,
      customerTypeId: typeId,
      customerTypeColor: typeColor,
      industry: "Retail & Services",
      value: typeof item.totalSpent === "number" ? item.totalSpent : 0,
      totalSpent: typeof item.totalSpent === "number" ? item.totalSpent : 0,
      productsCount: typeof item.productsCount === "number" ? item.productsCount : 0,
      amc: "Active Comprehensive AMC",
      status: (item.status === "Inactive" || item.status === "VIP" || item.status === "Blacklisted" || item.status === "Blocked"
        ? (item.status === "Blocked" ? "Blacklisted" : item.status)
        : "Active") as CustomerStatus,
      joinedDate: regDate,
      registrationDate: regDate,
      customerCategory: categoryName,
      customerCategoryId: categoryId,
      customerCategoryColor: categoryColor,
      customerTag: tagName,
      customerTagId: tagId,
      customerTagColor: tagColor,
      customerSource: sourceName,
      customerSourceType: sourceType,
      customerSourceId: sourceId,
      referralId,
      referralName,
      customerSourceColor: sourceColor,
      sourceLeadId: item.sourceLeadId || undefined,
      gstId: gstinValue || undefined,
      gstin: gstinValue || undefined,
      dob: dobFormatted,
      specialDay: item.specialDay || undefined,
      specialDate: specialDateFormatted,
      note: item.notes || undefined,
      notes: item.notes || undefined,
      addressDetails: {
        houseNumber: item.houseNumber || undefined,
        buildingName: item.buildingName || undefined,
        landmark: item.landmark || undefined,
        addressArea: item.addressArea || undefined,
        mainArea: item.mainArea || area || undefined,
        pincode: pincode || undefined,
        city: city || undefined,
        mapLink: item.mapLink || undefined,
      },
      operationalDetails: {
        zone: zoneName,
        zoneId: zoneId,
        referenceSource: sourceName,
        customerSourceId: sourceId,
      },
      isGuest: Boolean(item.isGuest),
      products: [],
      services: [],
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  /**
   * Fetches a customer by ID either from the local repository, direct API call,
   * or by searching the customer list.
   */
  public async fetchCustomerById(id: string, force = false): Promise<Customer | undefined> {
    if (!force) {
      const cached = this.repo.getById(id);
      if (cached && (cached.code || cached.gstin || cached.notes || cached.addressDetails?.buildingName)) {
        return cached;
      }
    }

    try {
      const response = await apiClient.get<Record<string, unknown>>(`/api/customers/${id}`);
      if (response && typeof response === "object") {
        const item = (response.data && typeof response.data === "object" ? response.data : response) as Record<string, unknown>;
        const candidateId = item.id || item.customerId || item._id;
        if (candidateId || item.name) {
          const customer = this.mapApiItemToCustomer(item as unknown as CustomerApiItem);
          const exists = this.repo.getById(customer.id);
          if (exists) {
            this.repo.update(customer.id, customer);
          } else {
            this.repo.create(customer);
          }
          return customer;
        }
      }
    } catch {
      // Fallback to customer list query
    }

    try {
      const listRes = await this.listCustomers({ limit: 100 });
      const found = listRes.data.find((c) => c.id === id || c.customerId === id || c.code === id);
      if (found) {
        const customer = this.mapApiItemToCustomer(found);
        const exists = this.repo.getById(customer.id);
        if (exists) {
          this.repo.update(customer.id, customer);
        } else {
          this.repo.create(customer);
        }
        return customer;
      }
    } catch {
      // ignore
    }

    return this.repo.getById(id);
  }

  /**
   * GET /api/customers
   * Fetches paginated customer records from backend API with in-flight deduplication
   */
  public async listCustomers(
    params?: CustomerQueryParams,
    options?: { signal?: AbortSignal }
  ): Promise<CustomerListApiResponse> {
    const queryParams: Record<string, string | number | boolean | undefined> = {};
    if (params?.page !== undefined) queryParams.page = params.page;
    if (params?.limit !== undefined) queryParams.limit = params.limit;
    if (params?.search && params.search.trim()) queryParams.search = params.search.trim();
    if (params?.zoneId && params.zoneId !== "All") queryParams.zoneId = params.zoneId;
    if (params?.status && params.status !== "All") {
      if (["Active", "Inactive", "Blocked"].includes(params.status)) {
        queryParams.status = params.status;
      } else {
        queryParams.tagId = params.status;
      }
    }
    if (params?.tagId && params.tagId !== "All") queryParams.tagId = params.tagId;
    if (params?.typeId && params.typeId !== "All") queryParams.typeId = params.typeId;
    if (params?.categoryId && params.categoryId !== "All") queryParams.categoryId = params.categoryId;
    if (params?.sourceId && params.sourceId !== "All") queryParams.sourceId = params.sourceId;
    if (params?.productId && params.productId !== "All") queryParams.productId = params.productId;
    if (params?.customerSegment && params.customerSegment !== "All") {
      queryParams.customerSegment = params.customerSegment;
    }
    if (params?.isGuest !== undefined) queryParams.isGuest = params.isGuest;
    if (params?.sortBy) queryParams.sortBy = params.sortBy;
    if (params?.sortOrder) queryParams.sortOrder = params.sortOrder;

    const cacheKey = JSON.stringify(queryParams);
    const existing = this.inFlightCustomerList.get(cacheKey);
    if (existing) {
      return existing;
    }

    const requestPromise = (async (): Promise<CustomerListApiResponse> => {
      try {
        const response = await apiClient.get<CustomerListApiResponse | CustomerApiItem[]>(
          "/api/customers",
          queryParams,
          options
        );

        let finalData: CustomerApiItem[] = [];
        let total = 0;
        let pageSize = params?.limit || 10;
        let totalPages = 1;
        let pageOffset = (params?.page || 1) - 1;

        if (Array.isArray(response)) {
          finalData = response;
          total = response.length;
          pageSize = response.length || 10;
        } else if (response && typeof response === "object") {
          const resObj = response as Partial<CustomerListApiResponse>;
          finalData = Array.isArray(resObj.data) ? resObj.data : [];
          total = typeof resObj.totalElements === "number" ? resObj.totalElements : finalData.length;
          pageSize = typeof resObj.pageSize === "number" ? resObj.pageSize : (params?.limit || 10);
          totalPages = typeof resObj.totalPages === "number" ? resObj.totalPages : Math.max(1, Math.ceil(total / (pageSize || 10)));
          pageOffset = typeof resObj.pageOffset === "number" ? resObj.pageOffset : ((params?.page || 1) - 1);
        }

        // Normalize customer IDs to prevent missing/undefined IDs when backend returns customerId
        finalData = finalData.map((item) => ({
          ...item,
          id: String(item.customerId || item.id || item.code || ""),
        }));

        // Upsert fetched items into repo so clicking "View" resolves instantaneously
        for (const item of finalData) {
          if (item && item.id) {
            const mapped = this.mapApiItemToCustomer(item);
            const exists = this.repo.getById(mapped.id);
            if (exists) {
              this.repo.update(mapped.id, mapped);
            } else {
              this.repo.create(mapped);
            }
          }
        }

        return {
          totalPages,
          totalElements: total,
          pageOffset,
          pageSize,
          data: finalData,
        };

      } catch {
        // Graceful repository fallback for offline resilience
        const local = this.repo.getAll();
        const search = params?.search?.toLowerCase();
        const filtered = local.filter((c) => {
          if (!search) return true;
          return (
            c.name.toLowerCase().includes(search) ||
            c.phone.includes(search) ||
            c.id.toLowerCase().includes(search) ||
            Boolean(c.contact && c.contact.toLowerCase().includes(search))
          );
        });
        const limit = params?.limit || 10;
        const page = params?.page || 1;
        const start = (page - 1) * limit;
        const paginated = filtered.slice(start, start + limit);

        return {
          totalPages: Math.ceil(filtered.length / limit) || 1,
          totalElements: filtered.length,
          pageOffset: page - 1,
          pageSize: limit,
          data: paginated.map((c) => ({
            id: c.id,
            code: c.sl || c.id,
            name: c.name,
            contactPerson: c.contact,
            phone: c.phone,
            whatsapp: c.whatsapp,
            email: c.email,
            city: c.city,
            zoneId: c.operationalDetails?.zone,
            zoneName: c.operationalDetails?.zone,
            mainArea: c.area || c.addressDetails?.mainArea,
            status: c.status,
            totalSpent: c.totalSpent || 0,
            productsCount: c.productsCount || 0,
            createdAt: c.joinedDate ? (toSafeDate(c.joinedDate)?.getTime() || Date.now()) : Date.now(),
          })),
        };
      } finally {
        this.inFlightCustomerList.delete(cacheKey);
      }
    })();

    this.inFlightCustomerList.set(cacheKey, requestPromise);
    return requestPromise;
  }

  /**
   * GET /api/customers/stats
   * Fetches customer dashboard statistics for total counts, status breakdown, and business metrics.
   */
  public async getCustomerStats(): Promise<CustomerStatsApiResponse> {
    if (this.inFlightStatsPromise) {
      return this.inFlightStatsPromise;
    }

    this.inFlightStatsPromise = (async (): Promise<CustomerStatsApiResponse> => {
      try {
        const response = await apiClient.get<CustomerStatsApiResponse>("/api/customers/stats");
        if (response && typeof response === "object") {
          return {
            total: typeof response.total === "number" ? response.total : 0,
            guestTotal: typeof response.guestTotal === "number" ? response.guestTotal : 0,
            byStatus: Array.isArray(response.byStatus) ? response.byStatus : [],
            byType: Array.isArray(response.byType) ? response.byType : [],
            totalSpent: typeof response.totalSpent === "number" ? response.totalSpent : 0,
            productsSold: typeof response.productsSold === "number" ? response.productsSold : 0,
            newThisMonth: typeof response.newThisMonth === "number" ? response.newThisMonth : 0,
          };
        }
      } catch {
        // Fall through to repository fallback
      } finally {
        this.inFlightStatsPromise = null;
      }

      // Graceful fallback from repository
      const all = this.repo.getAll();
      const regular = all.filter((c) => !c.isGuest);
      const guest = all.filter((c) => Boolean(c.isGuest));
      const active = regular.filter((c) => c.status === "Active").length;
      const inactive = regular.filter((c) => c.status === "Inactive").length;
      return {
        total: regular.length,
        guestTotal: guest.length,
        byStatus: [
          { status: "Active", count: active },
          { status: "Inactive", count: inactive },
        ],
        byType: [],
        totalSpent: regular.reduce((sum, c) => sum + (c.totalSpent || 0), 0),
        productsSold: regular.reduce((sum, c) => sum + (c.productsCount || 0), 0),
        newThisMonth: regular.length,
      };
    })();

    return this.inFlightStatsPromise;
  }

  /**
   * GET /api/customers/overview
   * Fetches lightweight SQL-aggregated KPIs for All Customer List overview cards.
   */
  public async getOverview(): Promise<{
    total: number;
    active: number;
    inactive: number;
    newThisMonth: number;
  }> {
    type CustomerOverviewPayload = {
      total: number;
      active: number;
      inactive: number;
      newThisMonth: number;
    };
    const res = await apiClient.get<CustomerOverviewPayload | { data?: CustomerOverviewPayload | null }>(
      "/api/customers/overview"
    );
    const data = unwrapApiData(res);
    return {
      total: Number(data?.total ?? 0),
      active: Number(data?.active ?? 0),
      inactive: Number(data?.inactive ?? 0),
      newThisMonth: Number(data?.newThisMonth ?? 0),
    };
  }

  /**
   * GET /api/customers/guests/overview
   * Fetches lightweight SQL-aggregated KPIs for Guest Customers Directory.
   */
  public async getGuestOverview(): Promise<GuestOverviewDto> {
    const res = await apiClient.get<GuestOverviewDto | { data?: GuestOverviewDto | null }>(
      "/api/customers/guests/overview"
    );
    const data = unwrapApiData(res);
    return {
      guestTotal: Number(data?.guestTotal ?? 0),
      guestServiceCalls: Number(data?.guestServiceCalls ?? 0),
      guestSpendTotal: Number(data?.guestSpendTotal ?? 0),
    };
  }

  /**
   * Calls POST /api/customers to register a new customer in the backend database
   * and synchronizes the local repository for instant UI responsiveness.
   */
  public async createCustomer(
    input: CreateCustomerApiInput,
    extraData?: CreateCustomerExtraData
  ): Promise<Customer> {
    // 1. Sanitize payload: strip non-UUID or empty optional UUID keys (e.g. sourceLeadId) so backend validation succeeds
    const isUuid = (val: unknown): boolean =>
      typeof val === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val.trim());

    const apiPayload: Record<string, unknown> = { ...input };
    if (!isUuid(apiPayload.sourceLeadId)) {
      delete apiPayload.sourceLeadId;
    }
    if (!isUuid(apiPayload.customerTypeId)) {
      delete apiPayload.customerTypeId;
    }
    if (!isUuid(apiPayload.customerTagId)) {
      delete apiPayload.customerTagId;
    }
    if (!isUuid(apiPayload.customerCategoryId)) {
      delete apiPayload.customerCategoryId;
    }
    if (!isUuid(apiPayload.customerSourceId)) {
      delete apiPayload.customerSourceId;
    }
    if (!isUuid(apiPayload.referralId)) {
      delete apiPayload.referralId;
    }
    if (!isUuid(apiPayload.zoneId)) {
      delete apiPayload.zoneId;
    }

    // Send strictly-typed and sanitized payload to the backend REST API
    const apiRes = await apiClient.post<Record<string, unknown>>("/api/customers", apiPayload);

    // 2. Extract primary ID returned by the API server
    let resolvedId = "";
    if (apiRes && typeof apiRes === "object") {
      const resObj = apiRes as Record<string, unknown>;
      const data = (resObj.data && typeof resObj.data === "object" ? resObj.data : resObj) as Record<string, unknown>;
      const candidateId = data.id ?? data._id ?? data.customerId;
      if (typeof candidateId === "string" && candidateId.trim()) {
        resolvedId = candidateId.trim();
      }
    }
    if (!resolvedId || !isUuid(resolvedId)) {
      throw new Error("Backend customer registration did not return a valid customer UUID. Creation aborted.");
    }

    // 3. Assemble and persist the customer record locally
    const newCustomer: Customer = {
      id: resolvedId,
      name: input.name,
      customerSegment: input.customerSegment || extraData?.customerSegment,
      tradeName: input.tradeName || extraData?.tradeName,
      designation: input.designation || extraData?.designation,
      pan: input.pan || extraData?.pan,
      siteAddress: input.siteAddress || extraData?.siteAddress,
      contact: input.contactPerson || input.name,
      contactPerson: input.contactPerson || input.name,
      phone: input.phone,
      email: input.email || undefined,
      whatsapp: input.whatsapp || undefined,
      address: input.address || input.city || "",
      city: input.city || "",
      area: input.addressArea || input.mainArea || undefined,
      pincode: input.pincode || undefined,
      customerType: extraData?.customerType,
      customerCategory: extraData?.customerCategory,
      customerTag: extraData?.customerTag,
      dob: input.dob ? formatDateISO(input.dob) : undefined,
      specialDay: input.specialDay || undefined,
      specialDate: input.specialDate ? formatDateISO(input.specialDate) : undefined,
      note: input.notes || undefined,
      gstId: input.gstin || undefined,
      status: (input.status === "Inactive" || input.status === "VIP" || input.status === "Blacklisted" ? input.status : "Active") as CustomerStatus,
      joinedDate: formatDateISO(new Date()),
      addressDetails: {
        houseNumber: input.houseNumber || undefined,
        buildingName: input.buildingName || undefined,
        landmark: input.landmark || undefined,
        mainArea: (input.addressArea || input.mainArea) || undefined,
        pincode: input.pincode || undefined,
        mapLink: input.mapLink || undefined,
      },
      operationalDetails: {
        zone: extraData?.zone || input.zoneId || undefined,
        customerSourceId: input.customerSourceType !== "referral" ? (input.customerSourceId || undefined) : undefined,
        referenceSource: extraData?.referenceSource || input.customerSourceId || undefined,
      },
      customerSourceType: input.customerSourceType ?? (input.referralId ? "referral" : "lead_source"),
      customerSourceId: input.customerSourceType !== "referral" ? (input.customerSourceId || undefined) : undefined,
      referralId: input.customerSourceType === "referral" ? (input.referralId ?? null) : null,
      referralName: input.customerSourceType === "referral" ? (extraData?.referenceSource ?? null) : null,
      profileImage: extraData?.profileImage,
      documents: extraData?.documents,
      totalSpent: extraData?.totalSpent || 0,
      productsCount: 0,
    };

    return this.repo.create(newCustomer);
  }

  /**
   * Calls PUT /api/customers/:id with strictly sanitized UpdateCustomerInput payload,
   * updates the local storage repository, and returns the updated customer.
   */
  public async updateCustomerViaApi(
    id: string,
    input: UpdateCustomerApiInput,
    extraData?: CreateCustomerExtraData
  ): Promise<Customer> {
    const isUuid = (val: unknown): boolean =>
      typeof val === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val.trim());

    // Build strictly typed payload matching OpenAPI PUT /api/customers/{id} schema
    // UpdateCustomerInput specifies additionalProperties: false, so omit undefined/disallowed keys.
    const apiPayload: Record<string, unknown> = {};
    if (input.name !== undefined) apiPayload.name = input.name;
    if (input.phone !== undefined) apiPayload.phone = input.phone;
    if (input.contactPerson !== undefined) apiPayload.contactPerson = input.contactPerson;
    if (input.email !== undefined) apiPayload.email = input.email;
    if (input.whatsapp !== undefined) apiPayload.whatsapp = input.whatsapp;
    if (input.gstin !== undefined) apiPayload.gstin = input.gstin;
    if (input.dob !== undefined) apiPayload.dob = input.dob;
    if (input.specialDay !== undefined) apiPayload.specialDay = input.specialDay;
    if (input.specialDate !== undefined) apiPayload.specialDate = input.specialDate;
    if (input.notes !== undefined) apiPayload.notes = input.notes;
    if (input.customerTypeId && isUuid(input.customerTypeId)) apiPayload.customerTypeId = input.customerTypeId;
    if (input.customerCategoryId && isUuid(input.customerCategoryId)) apiPayload.customerCategoryId = input.customerCategoryId;
    if (input.customerTagId && isUuid(input.customerTagId)) apiPayload.customerTagId = input.customerTagId;
    if (input.zoneId && isUuid(input.zoneId)) apiPayload.zoneId = input.zoneId;
    if (input.mainArea !== undefined) apiPayload.mainArea = input.mainArea;
    if (input.customerSourceType !== undefined) apiPayload.customerSourceType = input.customerSourceType;
    if (input.customerSourceId !== undefined) {
      apiPayload.customerSourceId = input.customerSourceId && isUuid(input.customerSourceId) ? input.customerSourceId : null;
    }
    if (input.referralId !== undefined) {
      apiPayload.referralId = input.referralId && isUuid(input.referralId) ? input.referralId : null;
    }
    if (input.houseNumber !== undefined) apiPayload.houseNumber = input.houseNumber;
    if (input.buildingName !== undefined) apiPayload.buildingName = input.buildingName;
    if (input.landmark !== undefined) apiPayload.landmark = input.landmark;
    if (input.addressArea !== undefined) apiPayload.addressArea = input.addressArea;
    if (input.pincode !== undefined) apiPayload.pincode = input.pincode;
    if (input.city !== undefined) apiPayload.city = input.city;
    if (input.mapLink !== undefined) apiPayload.mapLink = input.mapLink;
    if (input.address !== undefined) apiPayload.address = input.address;
    if (input.status !== undefined) apiPayload.status = input.status;

    try {
      await apiClient.put(`/api/customers/${id}`, apiPayload);
    } catch (err: unknown) {
      if (isUuid(id)) {
        throw err;
      }
      console.warn(`[CustomerService] PUT /api/customers/${id} bypassed for local ID:`, err);
    }

    const existing = this.repo.getById(id);
    const updatedCustomer: Customer = {
      ...(existing || {}),
      id,
      name: input.name ?? existing?.name ?? "",
      customerSegment: input.customerSegment ?? extraData?.customerSegment ?? existing?.customerSegment,
      tradeName: input.tradeName ?? extraData?.tradeName ?? existing?.tradeName,
      designation: input.designation ?? extraData?.designation ?? existing?.designation,
      pan: input.pan ?? extraData?.pan ?? existing?.pan,
      siteAddress: input.siteAddress ?? extraData?.siteAddress ?? existing?.siteAddress,
      gstin: input.gstin ?? existing?.gstin,
      gstId: input.gstin ?? existing?.gstId,
      contact: input.contactPerson ?? existing?.contact ?? "",
      contactPerson: input.contactPerson ?? existing?.contactPerson ?? "",
      phone: input.phone ?? existing?.phone ?? "",
      email: input.email ?? existing?.email,
      whatsapp: input.whatsapp ?? existing?.whatsapp,
      address: input.address ?? existing?.address ?? "",
      city: input.city ?? existing?.city ?? "",
      area: input.addressArea || input.mainArea || existing?.area,
      pincode: input.pincode ?? existing?.pincode,
      customerType: extraData?.customerType ?? existing?.customerType,
      customerTypeId: input.customerTypeId ?? existing?.customerTypeId,
      customerCategory: extraData?.customerCategory ?? existing?.customerCategory,
      customerCategoryId: input.customerCategoryId ?? existing?.customerCategoryId,
      customerTag: extraData?.customerTag ?? existing?.customerTag,
      customerTagId: input.customerTagId ?? existing?.customerTagId,
      customerSource: extraData?.referenceSource ?? existing?.customerSource,
      customerSourceId: input.customerSourceId ?? existing?.customerSourceId,
      dob: input.dob ? formatDateISO(input.dob) : existing?.dob,
      specialDay: input.specialDay ?? existing?.specialDay,
      specialDate: input.specialDate ? formatDateISO(input.specialDate) : existing?.specialDate,
      note: input.notes ?? existing?.note,
      notes: input.notes ?? existing?.notes,
      status: (input.status as CustomerStatus) ?? existing?.status ?? "Active",
      joinedDate: existing?.joinedDate ?? formatDateISO(new Date()),
      addressDetails: {
        houseNumber: input.houseNumber ?? existing?.addressDetails?.houseNumber,
        buildingName: input.buildingName ?? existing?.addressDetails?.buildingName,
        landmark: input.landmark ?? existing?.addressDetails?.landmark,
        addressArea: input.addressArea ?? existing?.addressDetails?.addressArea,
        mainArea: input.mainArea ?? existing?.addressDetails?.mainArea,
        pincode: input.pincode ?? existing?.addressDetails?.pincode,
        city: input.city ?? existing?.addressDetails?.city,
        mapLink: input.mapLink ?? existing?.addressDetails?.mapLink,
      },
      operationalDetails: {
        zone: extraData?.zone ?? existing?.operationalDetails?.zone,
        zoneId: input.zoneId ?? existing?.operationalDetails?.zoneId,
        referenceSource: extraData?.referenceSource ?? existing?.operationalDetails?.referenceSource,
        customerSourceId: input.customerSourceId ?? existing?.operationalDetails?.customerSourceId,
      },
      profileImage: extraData?.profileImage ?? existing?.profileImage,
      documents: extraData?.documents ?? existing?.documents,
      totalSpent: extraData?.totalSpent ?? existing?.totalSpent ?? 0,
      productsCount: existing?.productsCount ?? 0,
    };

    if (existing) {
      this.repo.update(id, updatedCustomer);
    } else {
      this.repo.create(updatedCustomer);
    }

    return updatedCustomer;
  }

  public updateCustomer(id: string, updates: Partial<Customer>): Customer | undefined {
    const updated = this.repo.update(id, updates);

    // Synchronize with backend REST PUT /api/customers/:id in background if valid UUID
    try {
      const isUuid = (val: unknown): boolean =>
        typeof val === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val.trim());

      if (isUuid(id)) {
        const patchPayload: UpdateCustomerApiInput = {};
        if (updates.name !== undefined) patchPayload.name = updates.name;
        if (updates.phone !== undefined) patchPayload.phone = updates.phone;
        if (updates.contact !== undefined || updates.contactPerson !== undefined) patchPayload.contactPerson = updates.contactPerson || updates.contact;
        if (updates.email !== undefined) patchPayload.email = updates.email;
        if (updates.whatsapp !== undefined) patchPayload.whatsapp = updates.whatsapp;
        if (updates.gstin !== undefined || updates.gstId !== undefined) patchPayload.gstin = updates.gstin || updates.gstId;
        if (updates.city !== undefined) patchPayload.city = updates.city;
        if (updates.address !== undefined) patchPayload.address = updates.address;
        if (updates.notes !== undefined || updates.note !== undefined) patchPayload.notes = updates.notes || updates.note;
        if (updates.specialDay !== undefined) patchPayload.specialDay = updates.specialDay;
        if (updates.dob !== undefined) {
          patchPayload.dob = typeof updates.dob === "number" ? updates.dob : (toSafeDate(updates.dob)?.getTime() || undefined);
        }
        if (updates.specialDate !== undefined) {
          patchPayload.specialDate = typeof updates.specialDate === "number" ? updates.specialDate : (toSafeDate(updates.specialDate)?.getTime() || undefined);
        }
        if (updates.addressDetails?.houseNumber !== undefined) patchPayload.houseNumber = updates.addressDetails.houseNumber;
        if (updates.addressDetails?.buildingName !== undefined) patchPayload.buildingName = updates.addressDetails.buildingName;
        if (updates.addressDetails?.landmark !== undefined) patchPayload.landmark = updates.addressDetails.landmark;
        if (updates.addressDetails?.addressArea !== undefined || updates.addressDetails?.mainArea !== undefined) {
          patchPayload.addressArea = updates.addressDetails.addressArea || updates.addressDetails.mainArea;
        }
        if (updates.addressDetails?.mainArea !== undefined) patchPayload.mainArea = updates.addressDetails.mainArea;
        if (updates.addressDetails?.pincode !== undefined) patchPayload.pincode = updates.addressDetails.pincode;
        if (updates.addressDetails?.mapLink !== undefined) patchPayload.mapLink = updates.addressDetails.mapLink;
        if (isUuid(updates.customerTypeId)) patchPayload.customerTypeId = updates.customerTypeId;
        if (isUuid(updates.customerCategoryId)) patchPayload.customerCategoryId = updates.customerCategoryId;
        if (isUuid(updates.customerTagId)) patchPayload.customerTagId = updates.customerTagId;
        if (isUuid(updates.customerSourceId)) patchPayload.customerSourceId = updates.customerSourceId;
        const targetZoneId = updates.operationalDetails?.zoneId;
        if (isUuid(targetZoneId)) patchPayload.zoneId = targetZoneId;

        void apiClient.put(`/api/customers/${id}`, patchPayload).catch((err: unknown) => {
          console.warn(
            "[CustomerService] Backend PUT /api/customers/:id failed, preserved in local repository:",
            err instanceof Error ? err.message : String(err)
          );
        });
      }
    } catch {
      // ignore
    }

    return updated;
  }

  public async convertGuestToRegular(customerId: string): Promise<Customer> {
    const res = await apiClient.post<Record<string, unknown> | { data: CustomerApiItem }>(
      `/api/customers/${customerId}/convert-guest`
    );
    const item = (res && typeof res === "object" && "data" in res && res.data ? res.data : res) as CustomerApiItem;
    const mapped = this.mapApiItemToCustomer(item);
    const exists = this.repo.getById(mapped.id);
    if (exists) {
      this.repo.update(mapped.id, mapped);
    } else {
      this.repo.create(mapped);
    }
    return mapped;
  }

  public deleteCustomer(id: string): boolean {
    return this.repo.delete(id);
  }

  public subscribe(callback: (customers: Customer[]) => void) {
    return this.repo.subscribe(callback);
  }

  public async getProfileOverview(customerId: string): Promise<CustomerOverviewDto> {
    const res = await apiClient.get<CustomerOverviewDto | { data: CustomerOverviewDto }>(
      `/api/customers/${encodeURIComponent(customerId)}/overview`,
    );
    return unwrapApiData(res);
  }

  public async getTimeline(
    customerId: string,
    params?: { page?: number; limit?: number },
  ): Promise<CustomerTimelineResult> {
    const res = await apiClient.get<CustomerTimelineResult>(
      `/api/customers/${encodeURIComponent(customerId)}/timeline`,
      params,
    );
    return {
      data: Array.isArray(res?.data) ? res.data : [],
      page: Number(res?.page ?? 1),
      limit: Number(res?.limit ?? 20),
      totalElements: Number(res?.totalElements ?? 0),
      hasMore: Boolean(res?.hasMore),
    };
  }

  public async getNotes(
    customerId: string,
    search?: string,
    options?: { signal?: AbortSignal },
  ): Promise<CustomerNoteDto[]> {
    const res = await apiClient.get<CustomerNoteDto[] | { data?: CustomerNoteDto[] | null }>(
      `/api/customers/${encodeURIComponent(customerId)}/notes`,
      search?.trim() ? { search: search.trim() } : undefined,
      options,
    );
    const data = unwrapApiData(res);
    return Array.isArray(data) ? data : [];
  }

  public async createNote(
    customerId: string,
    input: { title?: string | null; description: string },
  ): Promise<CustomerNoteDto> {
    const res = await apiClient.post<CustomerNoteDto | { data: CustomerNoteDto }>(
      `/api/customers/${encodeURIComponent(customerId)}/notes`,
      input,
    );
    return unwrapApiData(res);
  }

  public async updateNote(
    customerId: string,
    noteId: string,
    input: { title?: string | null; description?: string },
  ): Promise<CustomerNoteDto> {
    const res = await apiClient.put<CustomerNoteDto | { data: CustomerNoteDto }>(
      `/api/customers/${encodeURIComponent(customerId)}/notes/${encodeURIComponent(noteId)}`,
      input,
    );
    return unwrapApiData(res);
  }

  public async deleteNote(customerId: string, noteId: string): Promise<{ deleted: boolean; id: string }> {
    const res = await apiClient.delete<{ deleted: boolean; id: string } | { data: { deleted: boolean; id: string } }>(
      `/api/customers/${encodeURIComponent(customerId)}/notes/${encodeURIComponent(noteId)}`,
    );
    return unwrapApiData(res);
  }
}

export const customerService = new CustomerService();
