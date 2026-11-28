import type { Metadata } from "next";

import RegistrationRosterPage from "@/components/pages/registration/RegistrationRosterPage";

export const metadata: Metadata = {
  title: "School registration confirmation",
  robots: { index: false },
  referrer: "no-referrer",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RegistrationRosterPage schoolId={id} />;
}
