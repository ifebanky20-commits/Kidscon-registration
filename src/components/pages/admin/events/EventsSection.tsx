import { useState } from "react";

import type { EventFormValues } from "@/components/pages/admin/events/EventFormModal";
import { Skeleton } from "@/components/ui/Skeleton";
import { AdminPageHeading } from "@/components/pages/admin/ui/AdminPageHeading";
import { CalendarDays, Plus } from "lucide-react";

import { AdminEventCard } from "@/components/pages/admin/events/AdminEventCard";
import { currentEventDate } from "@/components/pages/public/events/eventDates";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/InlineToast";
import Pagination from "@/components/ui/Pagination";
import type { EventWithCounts, ToastMessage } from "@/types/database";

const eventsPerPage = 8;

type EventFilter = "all" | "upcoming" | "past";

interface EventsSectionProps {
  eventsToast: ToastMessage | null;
  setCreateOpen: (value: boolean) => void;
  eventsLoading: boolean;
  eventsError: boolean;
  retryEvents: () => Promise<void>;
  events: EventWithCounts[];
  busyId: string | null;
  handleToggle: (event: EventWithCounts) => Promise<void>;
  handleDelete: (event: EventWithCounts) => Promise<void>;
  setEditTarget: (event: EventWithCounts | null) => void;
  setEditForm: (
    form: EventFormValues,
  ) => void;
  setEditOpen: (value: boolean) => void;
}

export function EventsSection({
  eventsToast,
  setCreateOpen,
  eventsLoading,
  eventsError,
  retryEvents,
  events,
  busyId,
  handleToggle,
  handleDelete,
  setEditTarget,
  setEditForm,
  setEditOpen,
}: EventsSectionProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<EventFilter>("all");
  const [page, setPage] = useState(0);
  const today = currentEventDate();
  const query = search.trim().toLowerCase();
  const matchingEvents = events.filter((event) =>
    event.name.toLowerCase().includes(query) ||
    event.location.toLowerCase().includes(query),
  );
  const upcoming = matchingEvents.filter((event) => event.date >= today).reverse();
  const past = matchingEvents.filter((event) => event.date < today);
  const filteredEvents = filter === "all" ? [...upcoming, ...past] : filter === "upcoming" ? upcoming : past;
  const pageCount = Math.ceil(filteredEvents.length / eventsPerPage);
  const currentPage = Math.min(page, Math.max(0, pageCount - 1));
  const offset = currentPage * eventsPerPage;
  const visibleEvents = filteredEvents.slice(offset, offset + eventsPerPage);

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <AdminPageHeading title="Events" description={<> Create and manage KIDSCON programs. Each event has its own
            registration pool. </>} />
        <div className="flex items-center gap-3 flex-wrap">
          <Toast toast={eventsToast} />
          <Button
            onClick={() => setCreateOpen(true)}
            className="gap-2 h-11 px-6 shrink-0"
          >
            <Plus size={18} /> New Event
          </Button>
        </div>
      </div>

      {!eventsLoading && !eventsError && <div className="grid grid-cols-1 gap-4 sm:grid-cols-3" aria-label="Event summary">
        {[{ label: "Total events", value: events.length }, { label: "Accepting registrations", value: events.filter(event => event.is_open && event.date >= today).length }, { label: "School registrations", value: events.reduce((total, event) => total + (event.schools?.[0]?.count ?? 0), 0) }].map(({ label, value }) => <div key={label} className="rounded-2xl border border-brand-line bg-brand-surface p-5"><p className="text-sm text-brand-muted">{label}</p><p className="mt-4 text-3xl font-medium tracking-[-0.045em] text-brand-ink">{value.toLocaleString()}</p></div>)}
      </div>}

      {events.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="search"
            aria-label="Search events"
            placeholder="Search by event name or location"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            className="h-11 w-full rounded-xl border border-brand-line bg-brand-surface px-4 text-sm sm:max-w-sm"
          />
          <select
            aria-label="Filter events by date"
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value as EventFilter);
              setPage(0);
            }}
            className="h-11 rounded-xl border border-brand-line bg-brand-surface px-4 text-sm"
          >
            <option value="all">All events</option>
            <option value="upcoming">Upcoming events</option>
            <option value="past">Past events</option>
          </select>
        </div>
      )}

      {eventsLoading ? (
        <div role="status" className="space-y-6">
          <span className="sr-only">Loading events</span>
          <div className="grid gap-4 sm:grid-cols-3">
            {["total", "open", "registrations"].map((metric) => (
              <Skeleton key={metric} className="h-24 rounded-2xl bg-brand-soft" />
            ))}
          </div>
          {[1, 2, 3].map((event) => (
            <div key={event} className="space-y-3 rounded-2xl border border-brand-line bg-brand-surface p-5">
              <Skeleton className="h-6 w-3/5 max-w-xs" />
              <Skeleton className="h-4 w-2/5 max-w-48" />
            </div>
          ))}
        </div>
      ) : eventsError ? (
        <div className="space-y-3 text-center">
          <p role="alert" className="text-sm text-brand-muted">Unable to load events.</p>
          <Button variant="outline" onClick={() => void retryEvents()}>Try again</Button>
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-brand-line rounded-2xl bg-brand-surface">
          <CalendarDays
            size={40}
            className="mx-auto text-brand-muted/40 mb-4"
          />
          <p className="text-brand-muted font-semibold text-lg">
            No events yet
          </p>
          <p className="text-sm text-brand-muted/70 mt-1">
            Create your first program to get started.
          </p>
          <Button
            onClick={() => setCreateOpen(true)}
            variant="secondary"
            className="mt-6 gap-2"
          >
            <Plus size={16} /> Create Event
          </Button>
        </div>
      ) : visibleEvents.length === 0 ? (
        <p className="py-8 text-center text-sm text-brand-muted">No events match your search or filter.</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibleEvents.map((event) => (
            <AdminEventCard
              key={event.id}
              event={event}
              isPast={event.date < today}
              busy={busyId === event.id}
              onEdit={() => {
                setEditTarget(event);
                setEditForm({
                  name: event.name,
                  location: event.location,
                  date: event.date,
                  maxStudents: String(event.max_students),
                });
                setEditOpen(true);
              }}
              onToggle={() => void handleToggle(event)}
              onDelete={() => void handleDelete(event)}
            />
          ))}
          {pageCount > 1 && (
            <div className="col-span-full">
              <Pagination page={currentPage} pageCount={pageCount} onPageChange={setPage} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
