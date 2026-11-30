"use client";

import {
  CalendarDays,
  ChevronDown,
  House,
  Search,
  X,
} from "lucide-react";

import { SchoolExportMenu } from "@/components/pages/admin/schools/SchoolExportMenu";
import { RegisteredSchoolsTable } from "@/components/pages/admin/schools/RegisteredSchoolsTable";
import { Button } from "@/components/ui/Button";
import Pagination from "@/components/ui/Pagination";
import { useDashboard } from "@/components/pages/admin/dashboard/dashboardQuery";
import { useRegisteredSchools } from "@/components/pages/admin/schools/useRegisteredSchools";
import { Card, CardContent } from "@/components/ui/Card";

export default function AdminSchoolsPage({
  verifiedOnly = false,
}: {
  verifiedOnly?: boolean;
}) {
  const {
    events,
    selectedEventId,
    setSelectedEventId,
    searchTerm,
    setSearchTerm,
    debouncedSearch,
    selectedCategory,
    setSelectedCategory,
    page,
    setPage,
    schoolsData,
    schools,
    totalCount,
    pageCount,
    pageUnavailable,
    loading,
    isError,
    refetch,
    verifyingId,
    handleVerifySchool,
    handleDeleteSchool,
    handleExportSchools,
  } = useRegisteredSchools(verifiedOnly);
  const { data: overview } = useDashboard(selectedEventId);

  return (
    <div className="space-y-7 pb-12 motion-safe:animate-enter [--enter-y:1rem] duration-500 ease-md">
      {/* ── HEADER ROW ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-medium tracking-[-0.045em] text-brand-ink sm:text-4xl">
            {verifiedOnly ? "Verified schools" : "Registered schools"}
          </h1>
          <p className="mt-3 text-sm leading-7 text-brand-muted">
            {verifiedOnly
              ? "Schools verified at event check-in."
              : "Browse, verify and manage the schools taking part in KIDSCON."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {/* Event filter */}
          {events.length > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-brand-line bg-brand-surface px-3">
              <CalendarDays size={16} className="text-brand-muted" />
              <div className="relative">
                <select
                  aria-label="Filter by event"
                  value={selectedEventId || ""}
                  onChange={(e) => {
                    setSelectedEventId(e.target.value || null);
                    setPage(0);
                  }}
                  className="h-11 appearance-none bg-transparent py-2 pl-1 pr-8 text-sm font-medium text-brand-ink transition focus:outline-none focus:ring-2 focus:ring-brand-primary/40"
                >
                  <option value="">All events</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-brand-muted"
                  aria-hidden="true"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <section
        aria-label="Registration summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        {[
          {
            label: "Registered schools",
            value: overview?.totalSchools ?? "—",
            detail: "Schools taking part",
          },
          {
            label: "Verified schools",
            value: overview?.verifiedSchools ?? "—",
            detail: "Schools verified at check-in",
          },
        ].map(({ label, value, detail }) => (
          <Card
            key={label}
            className="rounded-2xl border border-brand-line bg-brand-surface shadow-none hover:shadow-none hover:border-brand-line"
          >
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-brand-muted">{label}</p>
              </div>
              <p className="mt-4 text-4xl font-medium tracking-[-0.055em] text-brand-ink">
                {value}
              </p>
              <p className="mt-2 text-xs text-brand-muted">{detail}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* ── FILTER & ACTION CARD ── */}
      <div className="flex flex-col gap-4 rounded-2xl border border-brand-line bg-brand-surface p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        {/* Search Input Box */}
        <div className="relative w-full lg:max-w-md">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-muted"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Search by school name"
            placeholder="Search by school name…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-12 w-full rounded-xl border border-brand-line bg-brand-canvas pl-11 pr-10 text-sm text-brand-ink transition placeholder:text-brand-muted/70 focus:outline-none focus:ring-2 focus:ring-brand-primary/40"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-brand-muted transition hover:bg-brand-soft hover:text-brand-ink"
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Filters and Exports Dropdowns */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Category Dropdown Selector */}
          <label className="relative flex h-11 shrink-0 items-center gap-2 rounded-xl border border-brand-line bg-brand-canvas px-3 text-brand-muted">
            <House size={15} className="shrink-0" aria-hidden="true" />
            <span className="sr-only">Filter by category</span>
            <select
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(0);
              }}
              className="h-full appearance-none bg-transparent pr-6 text-sm font-medium text-brand-ink focus:outline-none"
            >
              <option value="All">All categories</option>
              <option value="Primary">Primary only</option>
              <option value="Secondary">Secondary only</option>
            </select>
            <ChevronDown
              size={14}
              className="pointer-events-none absolute right-3 text-brand-muted"
              aria-hidden="true"
            />
          </label>

          <SchoolExportMenu
            disabled={loading || totalCount === 0}
            onExport={handleExportSchools}
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <p aria-live="polite" className="text-sm text-brand-muted">
          {loading
            ? "Loading schools…"
            : isError && !schoolsData
              ? "School list unavailable"
              : `Showing ${schools.length} of ${totalCount} school${totalCount !== 1 ? "s" : ""}${selectedCategory !== "All" ? ` · ${selectedCategory}` : ""}${debouncedSearch ? ` matching "${debouncedSearch}"` : ""}`}
        </p>
        <span className="self-start rounded-full border border-brand-line bg-brand-surface px-3 py-1 text-xs font-medium text-brand-muted sm:self-auto">
          Page {page + 1} of {pageCount}
        </span>
      </div>

      {pageUnavailable ? (
        <div role="status" className="rounded-xl border border-brand-line p-5">
          <p>The school list has changed.</p>
          <Button variant="outline" className="mt-3" onClick={() => setPage(0)}>
            Return to first page
          </Button>
        </div>
      ) : isError && !schoolsData ? (
        <div role="alert" className="rounded-xl border border-brand-line p-5">
          <p>Couldn’t load registered schools.</p>
          <Button
            variant="outline"
            className="mt-3"
            onClick={() => void refetch()}
          >
            Try again
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-brand-line bg-brand-surface [scrollbar-width:thin]">
          <RegisteredSchoolsTable
            loading={loading}
            schools={schools}
            emptyMessage={
              searchTerm
                ? `No schools found matching "${searchTerm}".`
                : verifiedOnly
                  ? "No schools have been verified for this selection."
                  : "No schools have registered yet."
            }
            actions={{
              verifyingId,
              onVerify: handleVerifySchool,
              onDelete: handleDeleteSchool,
            }}
            verifiedOnly={verifiedOnly}
          />
        </div>
      )}

      {!pageUnavailable && !loading && pageCount > 1 && (
        <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
      )}
    </div>
  );
}
