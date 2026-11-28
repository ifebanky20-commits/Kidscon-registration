"use client";

import { Ellipsis, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

export function SchoolActions({
  school,
  onDelete,
  onUnverify,
  verificationBusy,
}: {
  school: { id: string; name: string };
  onDelete: () => void;
  onUnverify?: () => void;
  verificationBusy?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        aria-label={`Actions for ${school.name}`}
        aria-haspopup="dialog"
      >
        <Ellipsis size={20} />
      </Button>
      <Modal isOpen={open} onClose={() => setOpen(false)} title={school.name}>
        <div className="flex flex-col items-stretch gap-2">
          <Button variant="outline" asChild>
            <Link href={`/admin/schools/${school.id}`}>View roster</Link>
          </Button>
          {onUnverify && (
            <Button
              variant="outline"
              disabled={verificationBusy}
              onClick={() => {
                setOpen(false);
                onUnverify();
              }}
            >
              Unverify school
            </Button>
          )}
          <Button variant="ghost" className="text-brand-red" onClick={() => {
            setOpen(false);
            onDelete();
          }}>
            <Trash2 size={16} /> Delete registration
          </Button>
        </div>
      </Modal>
    </>
  );
}
