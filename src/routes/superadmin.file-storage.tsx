import { createFileRoute } from "@tanstack/react-router";
import { FileStoragePage } from "@/app/modules/superadmin/usage/FileStoragePage";

export const Route = createFileRoute("/superadmin/file-storage")({
  component: FileStoragePage,
});
