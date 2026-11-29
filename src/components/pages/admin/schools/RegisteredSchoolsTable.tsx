"use client";

import { School, ShieldCheck, ShieldX } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { SchoolActions } from "@/components/pages/admin/schools/SchoolActions";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table";
import type { SchoolSummary } from "@/types/database";

interface RegisteredSchoolsTableProps {
  loading: boolean;
  schools: SchoolSummary[];
  searchTerm: string;
  verifiedOnly: boolean;
  verifyingId: string | null;
  handleVerifySchool: (school: SchoolSummary) => Promise<void>;
  handleDeleteSchool: (school: SchoolSummary) => Promise<void>;
}

export function RegisteredSchoolsTable({
  loading,
  schools,
  searchTerm,
  verifiedOnly,
  verifyingId,
  handleVerifySchool,
  handleDeleteSchool,
}: RegisteredSchoolsTableProps) {
  const router = useRouter();

  return (
    <Table className="min-w-max whitespace-nowrap bg-brand-surface">
      <TableHeader className="bg-brand-wash">
        <TableRow className="border-brand-line">
          <TableHead className="py-5 font-semibold">School Name</TableHead>
          <TableHead className="py-5 font-semibold">Category</TableHead>
          <TableHead className="py-5 font-semibold">Contact</TableHead>
          <TableHead className="py-5 font-semibold text-center">
            Students
          </TableHead>
          <TableHead className="py-5 font-semibold text-center">
            Teachers
          </TableHead>
          <TableHead className="py-5 font-semibold">
            {verifiedOnly ? "Date Verified" : "Date Registered"}
          </TableHead>
          <TableHead className="py-5 font-semibold text-center">
            Verification Status
          </TableHead>
          <TableHead className="py-5 text-right font-semibold ">
            Actions
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <TableRow key={`skeleton-${i}`}>
              <TableCell className="py-5">
                <Skeleton className="h-6 w-48" />
              </TableCell>
              <TableCell className="py-5">
                <Skeleton className="h-6 w-24" />
              </TableCell>
              <TableCell className="py-5">
                <Skeleton className="h-6 w-32" />
              </TableCell>
              <TableCell className="py-5">
                <Skeleton className="h-6 w-12 mx-auto" />
              </TableCell>
              <TableCell className="py-5">
                <Skeleton className="h-6 w-12 mx-auto" />
              </TableCell>
              <TableCell className="py-5">
                <Skeleton className="h-6 w-24" />
              </TableCell>
              <TableCell className="py-5">
                <Skeleton className="h-6 w-16 mx-auto" />
              </TableCell>
              <TableCell className="py-5">
                <Skeleton className="h-8 w-8 ml-auto rounded-full" />
              </TableCell>
            </TableRow>
          ))
        ) : schools.length === 0 ? (
          <TableRow>
            <TableCell
              colSpan={8}
              className="py-10 text-center font-medium text-brand-muted"
            >
              {searchTerm
                ? `No schools found matching "${searchTerm}".`
                : verifiedOnly
                  ? "No schools have been verified for this selection."
                  : "No schools have registered yet."}
            </TableCell>
          </TableRow>
        ) : (
          schools.map((school) => {
            const isVerified = Boolean(school.verified_at);
            const detailHref = `/admin/schools/${school.id}`;
            return (
              <TableRow
                key={school.id}
                className="group cursor-pointer border-brand-line/70 transition-colors hover:bg-brand-soft"
                onClick={(event) => {
                  if (
                    event.target instanceof Element &&
                    !event.target.closest("a, button, [popover]")
                  ) {
                    router.push(detailHref);
                  }
                }}
              >
                <TableCell className="py-5 font-medium text-brand-ink">
                  <div className="flex items-center gap-2">
                    <School size={16} className="shrink-0 text-brand-primary" />
                    <div>
                      <Link
                        className="hover:underline"
                        href={detailHref}
                      >
                        {school.name}
                      </Link>
                      {school.events && (
                        <p className="text-xs text-brand-muted">
                          {school.events.name}
                        </p>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="py-5 font-medium text-brand-muted">
                  {school.category || "-"}
                </TableCell>
                <TableCell className="py-5 text-brand-muted">
                  <div className="flex flex-col">
                    <span className="font-medium text-brand-ink">
                      {school.contact_person || "-"}
                    </span>
                    <span className="text-xs">{school.phone || "-"}</span>
                  </div>
                </TableCell>
                <TableCell className="text-center py-5">
                  <span className="rounded-full bg-brand-tint px-3 py-1 text-sm font-medium tracking-wide text-brand-primary">
                    {school.students[0]?.count || 0}
                  </span>
                </TableCell>
                <TableCell className="text-center py-5">
                  <span className="rounded-full bg-brand-highlight px-3 py-1 text-sm font-medium tracking-wide text-brand-on-highlight">
                    {school.teachers[0]?.count || 0}
                  </span>
                </TableCell>
                <TableCell className="py-5 font-medium text-brand-muted">
                  {new Date(
                    verifiedOnly && school.verified_at
                      ? school.verified_at
                      : school.created_at,
                  ).toLocaleDateString()}
                </TableCell>
                <TableCell className="text-center py-5">
                  {isVerified ? (
                    <span className="inline-flex items-center gap-1 text-sm text-brand-primary">
                      <ShieldCheck size={15} /> Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-sm text-red-500">
                      <ShieldX size={15} /> Unverified
                    </span>
                  )}
                </TableCell>
                <TableCell className=" bg-brand-surface py-3 text-right transition-colors duration-200 group-hover:bg-brand-soft">
                  <SchoolActions
                    school={school}
                    onDelete={() => void handleDeleteSchool(school)}
                    onUnverify={
                      isVerified
                        ? () => void handleVerifySchool(school)
                        : undefined
                    }
                    verificationBusy={verifyingId !== null}
                    onVerify={() => void handleVerifySchool(school)}
                  />
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
