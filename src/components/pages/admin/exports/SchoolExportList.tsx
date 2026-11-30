import { CheckCircle2, Download, Loader2 } from "lucide-react";

import type { ExportFormat } from "@/components/pages/admin/exports/export";
import type { ExportData } from "@/components/pages/admin/exports/useExportData";
import Pagination from "@/components/ui/Pagination";

const schoolsPerPage = 10;

interface SchoolExportListProps {
  schools: ExportData["schools"];
  schoolPage: number;
  exportFormat: ExportFormat;
  exporting: string | null;
  exported: string | null;
  onExport: (school: ExportData["schools"][number]) => void;
  onPageChange: (page: number) => void;
}

export function SchoolExportList({
  schools,
  schoolPage,
  exportFormat,
  exporting,
  exported,
  onExport,
  onPageChange,
}: SchoolExportListProps) {
  const schoolPageCount = Math.ceil(schools.length / schoolsPerPage);
  const currentSchoolPage = Math.min(schoolPage, Math.max(0, schoolPageCount - 1));
  const schoolOffset = currentSchoolPage * schoolsPerPage;
  const visibleSchools = schools.slice(schoolOffset, schoolOffset + schoolsPerPage);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-medium text-brand-ink tracking-tight">
        Export by School
      </h2>

      {schools.length === 0 ? (
        <p className="text-brand-muted font-medium py-8 text-center">
          No schools registered yet.
        </p>
      ) : (
        <div className="rounded-2xl overflow-hidden border border-brand-line bg-brand-surface">
          {visibleSchools.map((school, idx) => (
            <div
              key={school.id}
              className={`flex items-center justify-between px-6 py-4 gap-4 hover:bg-brand-wash transition-colors ${idx !== visibleSchools.length - 1 ? "border-b border-brand-line" : ""}`}
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-brand-tint text-brand-primary flex items-center justify-center shrink-0 font-medium text-sm">
                  {school.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-brand-ink truncate">
                    {school.name}
                  </p>
                  <p className="text-sm text-brand-muted font-medium">
                    {school.students?.length || 0} students
                    {school.category ? ` · ${school.category}` : ""}
                  </p>
                </div>
              </div>

              <button
                onClick={() => onExport(school)}
                disabled={
                  exporting === school.id ||
                  (school.students?.length || 0) === 0
                }
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 ${
                  exported === school.id
                    ? "bg-brand-tint text-brand-primary"
                    : (school.students?.length || 0) === 0
                      ? "bg-brand-wash text-brand-muted/40 cursor-not-allowed"
                      : "bg-brand-tint text-brand-primary hover:bg-md-primary hover:text-md-on-primary"
                }`}
              >
                {exporting === school.id ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : exported === school.id ? (
                  <CheckCircle2 size={14} />
                ) : (
                  <Download size={14} />
                )}
                {exported === school.id
                  ? "Exported!"
                  : (school.students?.length || 0) === 0
                    ? "No Data"
                    : `Export ${exportFormat.toUpperCase()}`}
              </button>
            </div>
          ))}
        </div>
      )}
      <Pagination
        page={currentSchoolPage}
        pageCount={schoolPageCount}
        onPageChange={onPageChange}
      />
    </div>
  );
}
