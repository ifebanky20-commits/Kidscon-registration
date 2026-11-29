"use client";

import { Ellipsis, Trash2 } from "lucide-react";
import Link from "next/link";
import { useId, useRef } from "react";

import { Button } from "@/components/ui/Button";

const actionClassName =
  "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm cursor-pointer  focus-visible:bg-brand-soft  focus-visible:outline-none disabled:opacity-50 disabled:hover:bg-transparent";

export function SchoolActions({
  school,
  onDelete,
  onUnverify,
  verificationBusy,
  onVerify,
}: {
  school: { id: string; name: string };
  onDelete: () => void;
  onUnverify?: () => void;
  onVerify?: () => void;
  verificationBusy?: boolean;
}) {
  const popoverId = useId();
  const popoverRef = useRef<HTMLDivElement>(null);
  const verificationAction = onUnverify ?? onVerify;

  function closePopover() {
    popoverRef.current?.hidePopover();
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        popoverTarget={popoverId}
        aria-label={`Actions for ${school.name}`}
      >
        <Ellipsis size={20} />
      </Button>
      <div
        id={popoverId}
        ref={popoverRef}
        popover="auto"
        aria-label={`Actions for ${school.name}`}
        role="group"
        className="fixed inset-auto m-0 w-max rounded-md border border-brand-line bg-brand-surface p-1 text-brand-ink shadow-md [position-area:block-end_span-inline-start] [justify-self:end] [margin-block-start:0.25rem] [position-try-fallbacks:flip-block,flip-inline,flip-block_flip-inline]"
      >
        <Link
          href={`/admin/schools/${school.id}`}
          className={actionClassName}
          onNavigate={closePopover}
        >
          View roster
        </Link>
        {verificationAction && (
          <button
            type="button"
            className={`${actionClassName} hover:bg-brand-soft`}
            disabled={verificationBusy}
            onClick={() => {
              closePopover();
              verificationAction();
            }}
          >
            {onUnverify ? "Unverify school" : "Verify"}
          </button>
        )}
        <button
          type="button"
          className={`${actionClassName} text-brand-red hover:bg-brand-red hover:text-white`}
          onClick={() => {
            closePopover();
            onDelete();
          }}
        >
          <Trash2 size={16} /> Delete registration
        </button>
      </div>
    </>
  );
}
