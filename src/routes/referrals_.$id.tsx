import { createFileRoute } from "@tanstack/react-router";
import { ReferralDetailPage } from "@/features/referrals/components/ReferralDetailPage";

export const Route = createFileRoute("/referrals_/$id")({
  loader: ({ params }) => {
    return { partnerId: params.id };
  },
  component: ReferralDetailPage,
});
