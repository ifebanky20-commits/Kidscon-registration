"use client";

import { ArrowUpRight, CalendarDays } from "lucide-react";
import Link from "next/link";

import { EventPicker } from "@/components/pages/admin/dashboard/EventPicker";
import { RecentRegistrations } from "@/components/pages/admin/dashboard/RecentRegistrations";
import { RegistrationSummary } from "@/components/pages/admin/dashboard/RegistrationSummary";
import { useDashboard } from "@/components/pages/admin/dashboard/dashboardQuery";
import { useEvent } from "@/components/pages/admin/events/event-context";

export default function AdminDashboard() {
  const { events, selectedEventId, setSelectedEventId } = useEvent();
  const { data, isPending: loading, isError, refetch } = useDashboard(selectedEventId);
  const selectedEvent = events.find((event) => event.id === selectedEventId);

  return (
    <div className="space-y-7 motion-safe:animate-enter [--enter-y:1.0rem] duration-500 ease-md pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-medium text-brand-ink tracking-[-0.045em] sm:text-4xl">
            Registration overview
          </h1>
          <p className="text-brand-muted text-sm leading-7 mt-3">
            A little overview of the big things happening at KIDSCON.
          </p>
        </div>
        {/* Event Filter */}
        {events.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <CalendarDays size={16} className="text-md-on-surface-variant" />
            <EventPicker
              events={events}
              selectedId={selectedEventId}
              onChange={setSelectedEventId}
            />
          </div>
        )}
      </div>

      <section className="relative overflow-hidden rounded-3xl border border-brand-line bg-brand-wash p-6 text-brand-ink sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border-[40px] border-brand-primary/5" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-lg">
            <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.17em] text-brand-muted">
              Every registration is a new possibility
            </p>
            <h2 className="text-3xl font-medium leading-[1.13] tracking-[-0.055em] sm:text-4xl">
              Small steps. Big futures.
            </h2>
            <p className="mt-3 text-sm leading-6 text-brand-muted">
              Keep your schools, students and events moving together. Everything
              you need for the next great experience is right here.
            </p>
          </div>
          <Link
            href="/admin/analysis"
            className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-brand-action px-5 py-3 text-sm font-medium text-white transition hover:bg-brand-action-hover sm:self-auto"
          >
            Explore analytics <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>

      <RegistrationSummary
        totalSchools={data?.totalSchools}
        totalStudents={data?.totalStudents}
        loading={loading}
      />
      <RecentRegistrations
        schools={data?.recent ?? []}
        eventName={selectedEvent?.name}
        loading={loading}
        showError={isError && !data}
        onRetry={() => void refetch()}
      />
    </div>
  );
}
