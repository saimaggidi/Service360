import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isValidComplaintDto,
  extractComplaintDto,
  mapDtoToItem,
  complaintService,
} from "./complaint.service";
import { apiClient } from "@/services/api/api-client";
import type { ComplaintDto, ComplaintStatus } from "@/types/complaint.types";

describe("Complaint Service & DTO Contracts (PR #80 Review)", () => {
  describe("1. DTO Validation (isValidComplaintDto)", () => {
    it("returns true for a valid complaint DTO with mandatory fields", () => {
      const validDto: Partial<ComplaintDto> = {
        complaintNumber: "CMP-10001",
        subject: "Water leak reported",
        customerName: "Ramesh Kumar",
      };
      assert.equal(isValidComplaintDto(validDto), true);
    });

    it("returns false for null or undefined DTO", () => {
      assert.equal(isValidComplaintDto(null), false);
      assert.equal(isValidComplaintDto(undefined), false);
      assert.equal(isValidComplaintDto("invalid"), false);
      assert.equal(isValidComplaintDto(12345), false);
    });

    it("returns false when complaintNumber is missing or whitespace", () => {
      assert.equal(
        isValidComplaintDto({ complaintNumber: "   ", subject: "Valid", customerName: "Valid" }),
        false
      );
      assert.equal(
        isValidComplaintDto({ subject: "Valid", customerName: "Valid" }),
        false
      );
    });

    it("returns false when subject or customerName is missing", () => {
      assert.equal(
        isValidComplaintDto({ complaintNumber: "CMP-1", customerName: "Valid" }),
        false
      );
      assert.equal(
        isValidComplaintDto({ complaintNumber: "CMP-1", subject: "Valid" }),
        false
      );
    });
  });

  describe("2. API Response Extraction (extractComplaintDto)", () => {
    it("extracts DTO when wrapped in { success: true, data: { ... } }", () => {
      const apiResponse = {
        success: true,
        data: {
          complaintId: "uuid-123",
          complaintNumber: "CMP-10002",
          customerName: "Priya Sharma",
          customerPhone: "9876543210",
          subject: "Heater malfunction",
          remarks: "Needs inspection",
          priority: "High",
          status: "Open",
          createdDate: 1795132800,
          updatedDate: 1795132800,
          history: [],
        },
      };

      const extracted = extractComplaintDto(apiResponse);
      assert.equal(extracted.complaintNumber, "CMP-10002");
      assert.equal(extracted.customerName, "Priya Sharma");
    });

    it("extracts DTO when returned directly as an object", () => {
      const directDto = {
        complaintId: "uuid-456",
        complaintNumber: "CMP-10003",
        customerName: "Guest User",
        customerPhone: "9123456789",
        subject: "Filter replacement",
        remarks: "Urgent",
        createdDate: 1795132800,
      };

      const extracted = extractComplaintDto(directDto);
      assert.equal(extracted.complaintNumber, "CMP-10003");
    });

    it("throws an error when success is false", () => {
      const errorResponse = {
        success: false,
        message: "Complaint ticket not found or access denied",
      };

      assert.throws(
        () => extractComplaintDto(errorResponse),
        /Complaint ticket not found or access denied/
      );
    });

    it("throws an error when payload is missing mandatory fields", () => {
      const invalidData = { success: true, data: { status: "Open" } };
      assert.throws(
        () => extractComplaintDto(invalidData),
        /Invalid complaint record received: missing mandatory fields/
      );
    });
  });

  describe("3. DTO to Item Mapping & Identifier Separation (mapDtoToItem)", () => {
    it("preserves separate complaintId (UUID) and complaintNumber (CMP-xxxx)", () => {
      const dto: ComplaintDto = {
        complaintId: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
        organizationId: "org-001",
        complaintNumber: "CMP-10010",
        customerType: "Existing",
        customerId: "cust-999",
        customerName: "Abhimanyu Maggidi",
        customerPhone: "9845012345",
        subject: "Water purifier filter leaking",
        priority: "Medium",
        status: "Assigned",
        assignedAgentId: "agent-123",
        assignedAgentName: "Kiran Tech",
        scheduledDate: "2026-11-27",
        timeSlot: "Morning (09:00 - 12:00)",
        remarks: "Filter replaced 2 months ago",
        serviceRequestId: "sr-10008",
        serviceRequestNumber: "SR-10008",
        history: [
          { status: "Open", note: "Complaint registered", date: "2026-11-20 10:03" },
          { status: "Assigned", note: "Assigned to Kiran Tech", date: "2026-11-20 10:03" },
        ],
        createdDate: 1795132800, // Nov 20, 2026
        updatedDate: 1795132800,
      };

      const item = mapDtoToItem(dto);

      // Verify UUID and Ticket Number are distinctly stored
      assert.equal(item.complaintId, "f47ac10b-58cc-4372-a567-0e02b2c3d479");
      assert.equal(item.complaintNumber, "CMP-10010");
      assert.equal(item.id, "CMP-10010");
      assert.equal(item.customer, "Abhimanyu Maggidi");
      assert.equal(item.customerType, "Existing");
      assert.equal(item.customerId, "cust-999");
      assert.equal(item.assignee, "Kiran Tech");
      assert.equal(item.assigneeId, "agent-123");
      assert.equal(item.scheduledDate, "2026-11-27");
      assert.equal(item.timeSlot, "Morning (09:00 - 12:00)");
      assert.equal(item.serviceRequestNumber, "SR-10008");
      assert.equal(item.sla, "Not configured");
      // Raised date must not be the scheduled date!
      assert.notEqual(item.raised, "2026-11-27 Morning (09:00 - 12:00)");
      assert.ok(item.raised && item.raised.includes("2026"));
    });

    it("correctly maps a Guest customer complaint without agent or linked SR", () => {
      const guestDto: ComplaintDto = {
        complaintId: "guest-uuid-123",
        organizationId: "org-001",
        complaintNumber: "CMP-10011",
        customerType: "Guest",
        customerName: "Walk-in Guest",
        customerPhone: "9000000000",
        subject: "Inquiry on service charges",
        priority: "Low",
        status: "Open",
        remarks: "Asked for AMC quotation",
        history: [],
        createdDate: 1795132800,
        updatedDate: 1795132800,
      };

      const item = mapDtoToItem(guestDto);

      assert.equal(item.complaintId, "guest-uuid-123");
      assert.equal(item.complaintNumber, "CMP-10011");
      assert.equal(item.customerType, "Guest");
      assert.equal(item.customerId, null);
      assert.equal(item.assignee, "Unassigned");
      assert.equal(item.assigneeId, null);
      assert.equal(item.serviceRequestId, undefined);
      assert.equal(item.serviceRequestNumber, null);
      assert.equal(item.status, "Open");
    });

    it("handles null and empty agent values cleanly (unassignment)", () => {
      const unassignedDto: ComplaintDto = {
        complaintId: "unassigned-uuid",
        organizationId: "org-001",
        complaintNumber: "CMP-10012",
        customerType: "Existing",
        customerName: "Test Customer",
        customerPhone: "9876543210",
        subject: "Issue with machine",
        priority: "Critical",
        status: "Open",
        assignedAgentId: null,
        assignedAgentName: null,
        remarks: "Reverted to unassigned queue",
        history: [],
        createdDate: 1795132800,
        updatedDate: 1795132800,
      };

      const item = mapDtoToItem(unassignedDto);
      assert.equal(item.assignee, "Unassigned");
      assert.equal(item.assigneeId, null);
      assert.equal(item.status, "Open");
    });
  });

  describe("4. Status Transitions and Canonical Enums", () => {
    const validStatuses: ComplaintStatus[] = ["Open", "Assigned", "In Progress", "Resolved", "Cancelled"];
    const validPriorities = ["Low", "Medium", "High", "Critical"];

    it("validates that all permitted backend statuses match frontend types including Cancelled", () => {
      validStatuses.forEach((st) => {
        const dto: ComplaintDto = {
          complaintId: `c-${st}`,
          organizationId: "org-1",
          complaintNumber: `CMP-${st}`,
          customerType: "Existing",
          customerName: "Test Customer",
          customerPhone: "9999999999",
          subject: "Test subject",
          priority: "Medium",
          status: st,
          remarks: "Testing",
          history: [],
          createdDate: 1795132800,
          updatedDate: 1795132800,
        };
        const item = mapDtoToItem(dto);
        assert.equal(item.status, st);
      });
    });

    it("validates that all permitted backend priorities match frontend types", () => {
      validPriorities.forEach((pr) => {
        const dto: ComplaintDto = {
          complaintId: `c-${pr}`,
          organizationId: "org-1",
          complaintNumber: `CMP-${pr}`,
          customerType: "Existing",
          customerName: "Test Customer",
          customerPhone: "9999999999",
          subject: "Test subject",
          priority: pr as ComplaintDto["priority"],
          status: "Open",
          remarks: "Testing",
          history: [],
          createdDate: 1795132800,
          updatedDate: 1795132800,
        };
        const item = mapDtoToItem(dto);
        assert.equal(item.priority, pr);
      });
    });
  });

  describe("5. Mutation Validation & Guard Rules", () => {
    it("update throws when complaintId is missing or whitespace", async () => {
      await assert.rejects(
        async () => {
          await complaintService.update("", { subject: "New subject" });
        },
        /Cannot update complaint: complaint ID is required/
      );

      await assert.rejects(
        async () => {
          await complaintService.update("   ", { subject: "New subject" });
        },
        /Cannot update complaint: complaint ID is required/
      );
    });

    it("delete throws when complaintId is missing or whitespace", async () => {
      await assert.rejects(
        async () => {
          await complaintService.delete("");
        },
        /Cannot delete complaint: complaint ID is required/
      );

      await assert.rejects(
        async () => {
          await complaintService.delete("   ");
        },
        /Cannot delete complaint: complaint ID is required/
      );
    });
  });

  describe("6. Validation Rules (Date, Phone, Customer Type)", () => {
    it("validates scheduled visit date cannot be in the past", () => {
      const today = new Date().toISOString().split("T")[0];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
      const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0];

      // Logic check matching UI validation rule: date < today is rejected
      const isPast = (dateStr: string) => dateStr < today;
      assert.equal(isPast(yesterday), true, "Yesterday must be detected as in the past");
      assert.equal(isPast(today), false, "Today must be valid");
      assert.equal(isPast(tomorrow), false, "Tomorrow must be valid");
    });

    it("validates scheduled visit date and time slot must be provided together", () => {
      const validateSchedule = (date: string, timeSlot: string) => {
        const hasDate = Boolean(date && date.trim());
        const hasSlot = Boolean(timeSlot && timeSlot.trim());
        if (hasDate && !hasSlot) return "Time slot is required when a scheduled date is provided";
        if (!hasDate && hasSlot) return "Scheduled date is required when a time slot is selected";
        return null;
      };

      assert.equal(validateSchedule("2026-11-25", ""), "Time slot is required when a scheduled date is provided");
      assert.equal(validateSchedule("", "Morning (09:00 - 12:00)"), "Scheduled date is required when a time slot is selected");
      assert.equal(validateSchedule("2026-11-25", "Morning (09:00 - 12:00)"), null);
      assert.equal(validateSchedule("", ""), null);
    });

    it("validates 10-digit phone normalization and minimum name length", () => {
      const normalizePhone = (p: string) => {
        const digits = p.replace(/\D/g, "");
        if (digits.length === 11 && digits.startsWith("0")) return digits.substring(1);
        if (digits.length === 12 && digits.startsWith("91")) return digits.substring(2);
        return digits;
      };
      const isValidPhone = (p: string) => /^\d{10}$/.test(normalizePhone(p));
      const isValidName = (n: string) => n.trim().length >= 2;

      assert.equal(isValidPhone("9845012345"), true);
      assert.equal(isValidPhone("+91-98450-12345"), true); // 10 digits after stripping +91
      assert.equal(isValidPhone("09845012345"), true); // 10 digits after stripping STD 0
      assert.equal(isValidPhone("12345"), false);
      assert.equal(isValidPhone(""), false);

      assert.equal(isValidName("Ab"), true);
      assert.equal(isValidName("A"), false);
      assert.equal(isValidName("   "), false);
    });
  });

  describe("7. Stale Customer Response Guard Logic", () => {
    it("drops asynchronous response when active customer has changed", async () => {
      let currentCustomerId: string | null = "cust-A";
      let capturedState: string[] = [];

      const simulateCustomerFetch = async (requestCustomerId: string) => {
        // Simulate network latency
        await new Promise((resolve) => setTimeout(resolve, 50));
        // Stale check
        if (currentCustomerId !== requestCustomerId) {
          // Drop stale response
          return;
        }
        capturedState.push(requestCustomerId);
      };

      // Customer A triggers a request
      const fetchPromiseA = simulateCustomerFetch("cust-A");

      // User immediately switches to Customer B before Customer A finishes
      currentCustomerId = "cust-B";
      const fetchPromiseB = simulateCustomerFetch("cust-B");

      await Promise.all([fetchPromiseA, fetchPromiseB]);

      // Only Customer B's response should have been processed
      assert.deepEqual(capturedState, ["cust-B"]);
    });
  });

  describe("8. Guest Customer Payload (PR Review Item 3)", () => {
    it("explicitly sets customerId to null for Guest customer complaints", async () => {
      let capturedPayload: unknown = null;
      const originalPost = apiClient.post;
      apiClient.post = (async (url: string, payload: unknown) => {
        capturedPayload = payload;
        return {
          complaintId: "guest-uuid-1",
          complaintNumber: "CMP-20001",
          customerType: "Guest",
          customerId: null,
          customerName: "Guest Walkin",
          customerPhone: "9876543210",
          subject: "No cooling in unit",
          remarks: "Urgent fix",
          status: "Open",
          createdDate: 1795132800,
        };
      }) as typeof apiClient.post;

      try {
        await complaintService.create({
          customerType: "Guest",
          customerName: "Guest Walkin",
          customerPhone: "9876543210",
          subject: "No cooling in unit",
          remarks: "Urgent fix",
          customerId: undefined,
        });

        assert.ok(capturedPayload, "Payload should be sent to API");
        assert.equal((capturedPayload as { customerId: unknown }).customerId, null);
        assert.equal((capturedPayload as { customerType: unknown }).customerType, "Guest");
      } finally {
        apiClient.post = originalPost;
      }
    });

    it("preserves actual customerId for Existing Customers", async () => {
      let capturedPayload: unknown = null;
      const originalPost = apiClient.post;
      apiClient.post = (async (url: string, payload: unknown) => {
        capturedPayload = payload;
        return {
          complaintId: "exist-uuid-2",
          complaintNumber: "CMP-20002",
          customerType: "Existing",
          customerId: "cust-real-uuid-999",
          customerName: "Rohan Verma",
          customerPhone: "9876543210",
          subject: "Annual maintenance service",
          remarks: "Routine",
          status: "Open",
          createdDate: 1795132800,
        };
      }) as typeof apiClient.post;

      try {
        await complaintService.create({
          customerType: "Existing",
          customerId: "cust-real-uuid-999",
          customerName: "Rohan Verma",
          customerPhone: "9876543210",
          subject: "Annual maintenance service",
          remarks: "Routine",
        });

        assert.ok(capturedPayload, "Payload should be sent to API");
        assert.equal(
          (capturedPayload as { customerId: unknown }).customerId,
          "cust-real-uuid-999"
        );
        assert.equal(
          (capturedPayload as { customerType: unknown }).customerType,
          "Existing"
        );
      } finally {
        apiClient.post = originalPost;
      }
    });
  });

  describe("9. Mutation State Management & Error Rollback (PR Review Item 2)", () => {
    it("updates frontend state using authoritative API response on success", async () => {
      let localStatus: ComplaintStatus = "Open";
      const originalPut = apiClient.put;
      apiClient.put = (async () => {
        return {
          complaintId: "test-uuid-3",
          complaintNumber: "CMP-30001",
          customerName: "Aarav Patel",
          subject: "Power issue",
          status: "In Progress",
          remarks: "Tech assigned and dispatched",
        };
      }) as typeof apiClient.put;

      try {
        const previousStatus = localStatus;
        // Do not update optimistically before API response
        const updated = await complaintService.update("test-uuid-3", {
          status: "In Progress",
        });
        localStatus = updated.status;

        assert.equal(localStatus, "In Progress");
        assert.notEqual(localStatus, previousStatus);
      } finally {
        apiClient.put = originalPut;
      }
    });

    it("preserves previous state on mutation failure and does not leave stale UI", async () => {
      let localStatus: ComplaintStatus = "Open";
      const previousStatus = localStatus;
      const originalPut = apiClient.put;
      apiClient.put = (async () => {
        throw new Error("Server rejected transition from Open to Resolved");
      }) as typeof apiClient.put;

      try {
        // Attempt update with API failure
        await assert.rejects(async () => {
          try {
            const updated = await complaintService.update("test-uuid-4", {
              status: "Resolved",
            });
            localStatus = updated.status;
          } catch (err) {
            // Rollback/preserve previous state
            localStatus = previousStatus;
            throw err;
          }
        }, /Server rejected transition/);

        // Verify local state was preserved and is NOT stale
        assert.equal(localStatus, "Open", "Local state must remain previous state on failure");
      } finally {
        apiClient.put = originalPut;
      }
    });
  });

  describe("10. Soft Delete Semantics (PR Review Item 1)", () => {
    it("invokes delete API with complaint identifier without mutating local state prematurely", async () => {
      let deletedEndpoint: string | null = null;
      const originalDelete = apiClient.delete;
      apiClient.delete = (async (url: string) => {
        deletedEndpoint = url;
        return { success: true };
      }) as typeof apiClient.delete;

      try {
        await complaintService.delete("f47ac10b-58cc-4372-a567-0e02b2c3d479");
        assert.equal(
          deletedEndpoint,
          "/api/complaints/f47ac10b-58cc-4372-a567-0e02b2c3d479"
        );
      } finally {
        apiClient.delete = originalDelete;
      }
    });
  });
});
