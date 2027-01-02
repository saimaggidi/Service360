import { createFileRoute } from "@tanstack/react-router";
import { DataMigrationPage } from "@/features/migration/DataMigrationPage";

export const Route = createFileRoute("/migration")({
  head: () => ({
    meta: [
      { title: "Data Migration Center — Vyavastha ERP" },
      { name: "description", content: "Global ZIP / multi-CSV bulk import with automatic ordering and one-click batch rollback." },
    ],
  }),
  component: DataMigrationPage,
});
