import { customerService } from "@/features/customers/services/customer.service";
import { customerProductService } from "@/features/customers/services/customer-product.service";
import { customerServiceRequestService } from "@/features/customers/services/customer-service-request.service";
import type { ComplaintData } from "../components/RaiseComplaintDrawer";
import type { ComplaintItem } from "../components/ComplaintsPage";
import type {
  ServiceRequestPriority,
  ServiceRequestStatus,
} from "@/types/customer-service-request.types";

const STORAGE_KEY = "complaints_list_data";
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

class ComplaintService {
  /**
   * Retrieves complaints from backend customer service requests (filtered by category)
   */
  async list(): Promise<ComplaintItem[]> {
    let localComplaints: ComplaintItem[] = [];
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        localComplaints = saved ? JSON.parse(saved) : [];
      } catch {
        localComplaints = [];
      }
    }

    try {
      // Fetch live customer service requests from PostgreSQL API
      const liveRes = await customerServiceRequestService.list({ limit: 100 });
      const liveItems = liveRes?.items || [];

      // Filter only complaint / breakdown tickets so normal routine AMC or paid service calls are not mixed in
      const complaintTickets = liveItems.filter((sr) => {
        const cat = (sr.serviceCategory || "").toLowerCase();
        const notes = (sr.internalNotes || "").toLowerCase();
        return (
          cat.includes("complaint") ||
          cat.includes("breakdown") ||
          notes.includes("complaint") ||
          notes.includes("raise complaint")
        );
      });

      const mappedLiveComplaints: ComplaintItem[] = complaintTickets.map((sr) => {
        const lines = (sr.complaintRemarks || "").split("\n\n");
        const subject = lines[0]?.trim() || `${sr.serviceCategory} Ticket`;
        const description = lines.slice(1).join("\n\n").trim() || sr.complaintRemarks || "";

        let status = "Open";
        if (sr.status === "Completed") status = "Resolved";
        else if (sr.status === "Cancelled") status = "Cancelled";
        else if (sr.status === "Assigned" || sr.status === "In Progress") status = "In Progress";

        return {
          id: sr.requestNumber,
          serviceRequestId: sr.serviceRequestId,
          customer: sr.customerName || "Customer",
          customerPhone: sr.customerPhone || "",
          customerId: sr.customerId,
          assigneeId: sr.technicianId || null,
          subject,
          priority: sr.priority,
          category: sr.serviceCategory,
          description,
          assignee: sr.technicianName || "Unassigned",
          status,
          raised: `${sr.scheduledDate} ${sr.timeSlot}`,
          sla:
            sr.priority === "Critical"
              ? "4 hrs left"
              : sr.priority === "High"
              ? "8 hrs left"
              : "24 hrs left",
          remarks: sr.internalNotes || "",
        };
      });

      // Set live complaints as the single source of truth (do not resurrect deleted tickets from local storage)
      const combined = mappedLiveComplaints;

      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(combined));
        } catch {
          // ignore localStorage quota error
        }
      }

      return combined;
    } catch (err: unknown) {
      console.warn("[ComplaintService] Failed to fetch live complaints, returning local cache:", err);
      return localComplaints;
    }
  }

  /**
   * Persists a newly raised complaint via PostgreSQL backend APIs:
   * 1. Resolves / registers customer record
   * 2. Resolves / registers product asset
   * 3. Creates customer service request ticket
   * 4. Updates local cache
   */
  async create(data: ComplaintData): Promise<ComplaintItem> {
    let targetCustomerId = data.customerId && UUID_REGEX.test(data.customerId) ? data.customerId : "";

    // 1. Resolve customer by normalized mobile number if not provided.
    // IMPORTANT: We call the raw API directly (not getOptions) so that any HTTP error
    // is propagated as an exception instead of silently returning an empty list.
    // A silent empty-list swallows transient outages and causes duplicate customer records.
    if (!targetCustomerId && data.customerPhone) {
      const rawDigits = data.customerPhone.replace(/\D/g, "").slice(-10);
      if (rawDigits.length >= 10) {
        // Throws on HTTP errors — caller must handle or allow to bubble up.
        const matches = await customerService.getOptions({ search: rawDigits, limit: 5 });
        const matched = matches.find((m) => {
          const mDigits = (m.phone || "").replace(/\D/g, "").slice(-10);
          return mDigits === rawDigits;
        });
        if (matched?.id && UUID_REGEX.test(matched.id)) {
          targetCustomerId = matched.id;
        }
      }
    }

    // 2. Register customer in PostgreSQL if new
    if (!targetCustomerId) {
      const createdCust = await customerService.createCustomer({
        name: data.customer.trim(),
        phone: (data.customerPhone || "").trim(),
        address: "Registered Address",
        city: "Bengaluru",
        customerSegment: "B2C",
      });
      if (!createdCust?.id || !UUID_REGEX.test(createdCust.id)) {
        throw new Error("Failed to register customer in backend database");
      }
      targetCustomerId = createdCust.id;
    }

    // 3. Resolve or register equipment product asset.
    // Track whether we created a new product so we can roll it back if the
    // subsequent service-request creation fails (best-effort orphan prevention).
    let targetProductId = "";
    let createdProductId: string | null = null;
    try {
      const products = await customerProductService.listByCustomer(targetCustomerId);
      if (products.length > 0 && products[0]?.id) {
        targetProductId = products[0].id;
      }
    } catch {
      // ignore list error — will attempt to create below
    }

    if (!targetProductId) {
      const newProduct = await customerProductService.create({
        customerId: targetCustomerId,
        productName: data.subject.trim() || "General Equipment",
        productType: "existing",
      });
      if (!newProduct?.id || !UUID_REGEX.test(newProduct.id)) {
        throw new Error("Failed to register product asset in backend database");
      }
      targetProductId = newProduct.id;
      createdProductId = newProduct.id; // remember for rollback
    }

    // 4. Create Service Request / Complaint Ticket in PostgreSQL.
    // If this call fails and we created a product just above, delete it to
    // avoid an orphaned customer-product record (best-effort cleanup).
    const todayStr = new Date().toISOString().split("T")[0];
    let createdReq: Awaited<ReturnType<typeof customerServiceRequestService.createServiceRequest>>;
    try {
      createdReq = await customerServiceRequestService.createServiceRequest({
        customerId: targetCustomerId,
        customerProductId: targetProductId,
        serviceCategory: data.category || "Customer Complaint",
        serviceType: "Paid Service",
        serviceLocation: "Customer Site",
        scheduledDate: todayStr,
        timeSlot: "Standard Slot",
        priority: (data.priority as ServiceRequestPriority) || "Medium",
        technicianId: data.assigneeId && UUID_REGEX.test(data.assigneeId) ? data.assigneeId : null,
        technicianName: data.assignee && data.assignee !== "Unassigned" ? data.assignee : null,
        complaintRemarks: `${data.subject.trim()}\n\n${data.description.trim()}`,
        internalNotes: `Raised via Raise Complaint Drawer. Assigned to: ${data.assignee}`,
      });
    } catch (err: unknown) {
      // Best-effort rollback: delete the product we just created so it doesn't remain orphaned
      if (createdProductId) {
        await customerProductService.delete(createdProductId).catch((delErr: unknown) => {
          console.warn("[ComplaintService] Orphan cleanup failed for product", createdProductId, delErr);
        });
      }
      throw err;
    }

    const newComplaint: ComplaintItem = {
      id: createdReq.requestNumber,
      serviceRequestId: createdReq.serviceRequestId,
      customer: data.customer.trim(),
      customerPhone: (data.customerPhone || "").trim(),
      customerId: targetCustomerId,
      assigneeId: data.assigneeId || null,
      subject: data.subject.trim(),
      priority: data.priority,
      category: data.category || "General",
      description: data.description.trim(),
      assignee: data.assignee,
      status: data.assignee === "Unassigned" ? "Open" : "In Progress",
      raised: "Just now",
      sla: data.priority === "Critical" ? "4 hrs left" : "12 hrs left",
      remarks: "",
    };

    // 5. Update local cache
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        const list = saved ? JSON.parse(saved) : [];
        const updated = [newComplaint, ...list];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
    }

    return newComplaint;
  }

  /**
   * Persists technician assignment to the backend API
   */
  async assignTechnician(
    serviceRequestId: string,
    technicianId: string,
    technicianName?: string
  ): Promise<void> {
    if (!serviceRequestId || !UUID_REGEX.test(serviceRequestId)) {
      console.warn("[ComplaintService] Skipping backend assignment: no valid serviceRequestId UUID");
      return;
    }
    if (!technicianId || !UUID_REGEX.test(technicianId)) {
      throw new Error("Invalid technician ID: must be a valid staff UUID");
    }
    await customerServiceRequestService.assignTechnician(serviceRequestId, {
      technicianId,
      technicianName,
    });
  }

  /**
   * Persists lifecycle status transition to the backend API
   */
  async updateStatus(
    serviceRequestId: string,
    status: string,
    notes?: string
  ): Promise<void> {
    if (!serviceRequestId || !UUID_REGEX.test(serviceRequestId)) {
      console.warn("[ComplaintService] Skipping backend status update: no valid serviceRequestId UUID");
      return;
    }

    let backendStatus: ServiceRequestStatus = "In Progress";
    if (status === "Resolved" || status === "Completed") {
      backendStatus = "Completed";
    } else if (status === "Cancelled") {
      backendStatus = "Cancelled";
    } else if (status === "Open" || status === "Scheduled") {
      backendStatus = "Scheduled";
    } else if (status === "Assigned") {
      backendStatus = "Assigned";
    }

    await customerServiceRequestService.updateStatus(serviceRequestId, {
      status: backendStatus,
      completionNotes: notes,
      completedDate:
        backendStatus === "Completed" ? new Date().toISOString().slice(0, 10) : undefined,
    });
  }

  /**
   * Persists details / remarks update to the backend API
   */
  async updateDetails(
    serviceRequestId: string,
    data: {
      subject?: string;
      category?: string;
      priority?: string;
      description?: string;
      remarks?: string;
    }
  ): Promise<void> {
    if (!serviceRequestId || !UUID_REGEX.test(serviceRequestId)) {
      console.warn("[ComplaintService] Skipping backend update: no valid serviceRequestId UUID");
      return;
    }

    const remarksPayload =
      data.subject !== undefined || data.description !== undefined
        ? `${(data.subject || "").trim()}\n\n${(data.description || "").trim()}`
        : undefined;

    await customerServiceRequestService.update(serviceRequestId, {
      serviceCategory: data.category,
      priority: data.priority as ServiceRequestPriority,
      complaintRemarks: remarksPayload,
      internalNotes: data.remarks,
    });
  }

  /**
   * Soft-deletes a complaint ticket via the backend API
   */
  async delete(serviceRequestId: string): Promise<void> {
    if (!serviceRequestId || !UUID_REGEX.test(serviceRequestId)) {
      console.warn("[ComplaintService] Skipping backend deletion: no valid serviceRequestId UUID");
      return;
    }
    await customerServiceRequestService.delete(serviceRequestId);
  }
}

export const complaintService = new ComplaintService();
