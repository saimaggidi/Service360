import { createFileRoute } from "@tanstack/react-router";
import { ReferralsPage } from "@/features/referrals/components/ReferralsPage";

export const Route = createFileRoute("/referrals")({
  head: () => ({
    meta: [
      { title: "Referral Program — Service360" },
      {
        name: "description",
        content:
          "Track referral partners, referred leads, conversions and reward payouts across the Sales & Service network.",
      },
      { property: "og:title", content: "Referral Program — Service360" },
      {
        property: "og:description",
        content:
          "Track referral partners, referred leads, conversions and reward payouts.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReferralsPage,
});
