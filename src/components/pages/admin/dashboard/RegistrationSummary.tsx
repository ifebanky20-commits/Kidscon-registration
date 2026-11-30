import { House, PieChart, Users } from "lucide-react";

import { Card, CardContent } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

interface RegistrationSummaryProps {
  totalSchools?: number;
  totalStudents?: number;
  loading: boolean;
}

export function RegistrationSummary({
  totalSchools,
  totalStudents,
  loading,
}: RegistrationSummaryProps) {
  return (
    <section
      aria-label="Registration summary"
      className="grid grid-cols-1 gap-4 sm:grid-cols-3"
    >
      {[
        {
          label: "Registered schools",
          value: totalSchools?.toLocaleString() ?? "—",
          icon: House,
          detail: "Schools taking part",
          color: "bg-brand-tint text-brand-primary",
        },
        {
          label: "Registered students",
          value: totalStudents?.toLocaleString() ?? "—",
          icon: Users,
          detail: "Young minds ready to explore",
          color: "bg-brand-highlight text-brand-on-highlight",
        },
        {
          label: "Students per school",
          value: totalSchools && totalStudents !== undefined
            ? Math.round(totalStudents / totalSchools).toLocaleString()
            : "—",
          icon: PieChart,
          detail: "Average across registered schools",
          color: "bg-brand-soft text-brand-muted",
        },
      ].map(({ label, value, icon: Icon, detail, color }) => (
        <Card
          key={label}
          className="rounded-2xl border border-brand-line bg-brand-surface shadow-none hover:shadow-none hover:border-brand-line"
        >
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-brand-muted">{label}</p>
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color}`}
              >
                <Icon size={20} strokeWidth={1.6} aria-hidden="true" />
              </span>
            </div>
            {loading ? (
              <Skeleton className="mt-4 h-10 w-20" />
            ) : (
              <p className="mt-4 text-4xl font-medium tracking-[-0.055em] text-brand-ink">{value}</p>
            )}
            <p className="mt-2 text-xs text-brand-muted">{detail}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
