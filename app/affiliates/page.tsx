import type { Metadata } from "next";
import { Invite } from "@/components/invite/invite";

/** proovd.co/affiliates — where "Got an audience?" leads. */
export const metadata: Metadata = {
  title: "Invite only for affiliates",
  description:
    "Proovd is invite only for now. Leave your email and we’ll send your invite.",
  alternates: { canonical: "/affiliates" },
  robots: { index: false, follow: true },
};

export default function AffiliatesInvite() {
  return <Invite audience="affiliates" />;
}
