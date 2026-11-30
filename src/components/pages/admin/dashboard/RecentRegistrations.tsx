import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { RegisteredSchoolsTable } from "@/components/pages/admin/schools/RegisteredSchoolsTable";
import { Button } from "@/components/ui/Button";
import type { SchoolSummary } from "@/types/database";

interface RecentRegistrationsProps {
  schools: SchoolSummary[];
  eventName?: string;
  loading: boolean;
  showError: boolean;
  onRetry: () => void;
}

export function RecentRegistrations({
  schools,
  eventName,
  loading,
  showError,
  onRetry,
}: RecentRegistrationsProps) {
  return (
    <section aria-labelledby="recent-registrations" className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 id="recent-registrations" className="text-xl font-medium text-brand-ink tracking-[-0.035em]">
          Latest registrations
        </h2>
        <Link
          href="/admin/schools"
          className="flex items-center gap-1 text-sm font-semibold text-md-primary hover:underline"
        >
          View all <ChevronRight size={15} />
        </Link>
      </div>
      {loading && <p className="sr-only" role="status">Loading registrations</p>}
      {showError ? (
        <div role="alert" className="rounded-xl border border-brand-line p-5">
          <p>Couldn’t load registration data.</p>
          <Button variant="outline" className="mt-3" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-brand-line bg-brand-surface">
          <RegisteredSchoolsTable
            schools={schools}
            loading={loading}
            emptyMessage={eventName
              ? `No registrations yet for ${eventName}.`
              : "Waiting for initial registrations…"}
          />
        </div>
      )}
    </section>
  );
}
