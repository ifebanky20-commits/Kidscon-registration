import { CalendarDays, Loader2, MapPin, Pencil, ToggleLeft, ToggleRight, Trash2 } from "lucide-react";

import { daysUntil, formatDate } from "@/components/pages/public/events/eventDates";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import type { EventWithCounts } from "@/types/database";

interface AdminEventCardProps {
  event: EventWithCounts;
  isPast: boolean;
  busy: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}

export function AdminEventCard({ event, isPast, busy, onEdit, onToggle, onDelete }: AdminEventCardProps) {
  const days = Math.max(0, daysUntil(event.date));
  const schoolCount = event.schools?.[0]?.count ?? 0;

  return (
    <Card
      className="rounded-2xl border border-brand-line bg-brand-surface shadow-none hover:shadow-none transition-shadow duration-300"
    >
      <CardContent className="p-6 flex flex-col gap-5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-medium text-xl text-brand-ink tracking-tight truncate">
                {event.name}
              </h2>
              <span
                className={`shrink-0 text-[10px] font-medium uppercase tracking-widest px-2.5 py-1 rounded-full ${
                  event.is_open && !isPast
                    ? "bg-brand-tint text-brand-primary"
                    : isPast
                      ? "bg-brand-wash text-brand-muted/60"
                      : "bg-md-error/10 text-md-error"
                }`}
              >
                {isPast ? "Ended" : event.is_open ? "Open" : "Closed"}
              </span>
            </div>

            <div className="flex items-center gap-1.5 mt-2 text-sm text-brand-muted font-medium">
              <MapPin size={13} className="shrink-0" />
              <span className="truncate">{event.location}</span>
            </div>

            <div className="flex items-center gap-1.5 mt-1 text-sm text-brand-muted font-medium">
              <CalendarDays size={13} className="shrink-0" />
              <span>{formatDate(event.date)}</span>
              {!isPast && (
                <span className="ml-1 text-xs text-brand-primary font-semibold">
                  ({days === 0 ? "Today!" : `${days}d away`})
                </span>
              )}
            </div>
          </div>

          {/* School count badge */}
          <div className="shrink-0 text-center bg-brand-tint text-brand-primary rounded-2xl px-4 py-3 min-w-[60px]">
            <p className="text-2xl font-medium leading-none">
              {schoolCount}
            </p>
            <p className="text-[10px] font-medium uppercase tracking-wide mt-1 opacity-75">
              Schools
            </p>
          </div>
        </div>

        <p className="text-sm text-brand-muted">
          Students per school {event.max_students.toLocaleString()}
        </p>

        {/* Shareable registration link */}
        <div className="bg-brand-wash rounded-2xl px-4 py-3">
          <p className="text-[10px] font-medium uppercase tracking-widest text-brand-muted/60 mb-1">
            Registration Link
          </p>
          <p className="text-xs font-mono text-brand-primary break-all select-all">
            {window.location.origin}/register?event={event.id}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1 border-t border-brand-line">
          {/* Edit */}
          <button
            onClick={onEdit}
            className="h-10 w-10 flex items-center justify-center rounded-xl text-brand-muted hover:text-brand-primary hover:bg-brand-tint transition-colors"
            title="Edit event"
          >
            <Pencil size={15} />
          </button>
          <Button
            variant="ghost"
            className={`flex-1 gap-2 h-10 text-sm font-semibold ${
              event.is_open
                ? "text-md-error hover:bg-md-error/10"
                : "text-brand-primary hover:bg-brand-wash"
            }`}
            onClick={onToggle}
            disabled={busy || isPast}
          >
            {busy ? (
              <Loader2 size={15} className="animate-spin" />
            ) : event.is_open ? (
              <ToggleRight size={18} />
            ) : (
              <ToggleLeft size={18} />
            )}
            {event.is_open
              ? "Close Registration"
              : "Open Registration"}
          </Button>

          <button
            onClick={onDelete}
            disabled={busy}
            className="h-10 w-10 flex items-center justify-center rounded-xl text-brand-muted hover:text-md-error hover:bg-md-error/10 transition-colors"
            title="Delete event"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
