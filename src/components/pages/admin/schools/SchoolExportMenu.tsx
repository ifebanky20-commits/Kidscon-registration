import { ChevronDown, Download } from "lucide-react";
import { useState } from "react";

import type { ExportFormat } from "@/components/pages/admin/exports/export";
import { Button } from "@/components/ui/Button";

interface SchoolExportMenuProps {
  disabled: boolean;
  onExport: (format: ExportFormat) => Promise<void>;
}

export function SchoolExportMenu({ disabled, onExport }: SchoolExportMenuProps) {
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  return (
    <div className="relative shrink-0">
      <Button
        onClick={() => setExportMenuOpen(!exportMenuOpen)}
        variant="outline"
        className="h-11 gap-2 rounded-xl border-brand-line px-4 text-brand-ink hover:bg-brand-soft"
        disabled={disabled}
        aria-expanded={exportMenuOpen}
        aria-haspopup="menu"
      >
        <Download size={16} className="text-brand-primary" />
        <span>Export</span>
        <ChevronDown size={14} className="text-brand-muted" />
      </Button>
      {exportMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-20"
            onClick={() => setExportMenuOpen(false)}
          />
          <div
            role="menu"
            className="absolute right-0 z-30 mt-2 w-56 rounded-2xl border border-brand-line bg-brand-surface py-2 shadow-xl motion-safe:animate-enter [--enter-y:-0.5rem] duration-200"
          >
            <p className="border-b border-brand-line px-4 pb-2 text-[10px] font-medium uppercase tracking-[0.15em] text-brand-muted">
              Choose a file format
            </p>
            <button
              role="menuitem"
              onClick={() => {
                void onExport("xlsx");
                setExportMenuOpen(false);
              }}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-brand-ink transition hover:bg-brand-soft"
            >
              <span className="h-2 w-2 rounded-full bg-brand-primary" />
              Microsoft Excel (.xlsx)
            </button>
            <button
              role="menuitem"
              onClick={() => {
                void onExport("docx");
                setExportMenuOpen(false);
              }}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-brand-ink transition hover:bg-brand-soft"
            >
              <span className="h-2 w-2 rounded-full bg-brand-accent" />
              Microsoft Word (.docx)
            </button>
            <button
              role="menuitem"
              onClick={() => {
                void onExport("csv");
                setExportMenuOpen(false);
              }}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-brand-ink transition hover:bg-brand-soft"
            >
              <span className="h-2 w-2 rounded-full bg-brand-orange" />
              Standard CSV (.csv)
            </button>
          </div>
        </>
      )}
    </div>
  );
}
