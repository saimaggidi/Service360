import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isValidComplaintDto,
  extractComplaintDto,
  mapDtoToItem,
} from "./complaint.service";
import type { ComplaintDto } from "@/types/complaint.types";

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

  describe("3. DTO to Item Mapping (mapDtoToItem)", () => {
    it("correctly maps an Existing customer complaint with epoch seconds date", () => {
      const dto: ComplaintDto = {
        complaintId: "c-001",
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

      assert.equal(item.id, "CMP-10010");
      assert.equal(item.complaintId, "CMP-10010");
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
        complaintId: "c-guest-001",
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

      assert.equal(item.id, "CMP-10011");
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
        complaintId: "c-unassigned",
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

  describe("4. Status Transitions and Contract Invariants", () => {
    const validStatuses = ["Open", "Assigned", "In Progress", "Resolved", "Cancelled"];
    const validPriorities = ["Low", "Medium", "High", "Critical"];

    it("validates that all permitted backend statuses match frontend types", () => {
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
          status: st as ComplaintDto["status"],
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
});
