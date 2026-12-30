import { createFileRoute } from "@tanstack/react-router";
import { StaffPortalRemarksPage } from "@/staff-portal/pages/StaffPortalRemarksPage";

export const Route = createFileRoute("/staff-portal/remarks")({
  head: () => ({ meta: [{ title: "Remarks — Staff Portal" }] }),
  component: StaffPortalRemarksPage,
});
