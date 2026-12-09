import type { Metadata } from "next";
import { Invite } from "@/components/invite/invite";

/** proovd.co/founders — where Start, Jump in and Start Campaign lead. */
export const metadata: Metadata = {
  title: "Invite only for founders",
  description:
    "Proovd is invite only for now. Leave your email and we’ll send your invite.",
  alternates: { canonical: "/founders" },
  robots: { index: false, follow: true },
};

export default function FoundersInvite() {
  return <Invite audience="founders" />;
}
