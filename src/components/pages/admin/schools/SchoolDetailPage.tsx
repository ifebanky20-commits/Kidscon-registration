"use client";

import {
  ArrowLeft,
  Download,
  MapPin,
  Phone,
  ShieldCheck,
  Printer,
  User,
} from "lucide-react";
import { Skeleton } from "@/components/ui/Skeleton";
import Link from "next/link";
import { useParams } from "next/navigation";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table";
import { supabase } from "@/lib/supabase";
import { dashboardQueryKey } from "@/components/pages/admin/dashboard/dashboardQuery";
import { registeredSchoolsKey, setSchoolVerification } from "@/components/pages/admin/schools/registeredSchools";
import type { SchoolDetails } from "@/types/database";

export default function SchoolDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [school, setSchool] = useState<SchoolDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [eventName, setEventName] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const verifySchool = async () => {
    if (!school || verifying) return;
    setVerifying(true);
    try {
      const verifiedAt = await setSchoolVerification(school.id, true);
      setSchool({ ...school, verified_at: verifiedAt });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: registeredSchoolsKey }),
        queryClient.invalidateQueries({ queryKey: dashboardQueryKey }),
        queryClient.invalidateQueries({ queryKey: ["registrationConfirmation", school.id] }),
      ]);
      toast.success("School verified.");
    } catch {
      toast.error("Couldn’t verify this school. Please try again.");
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    async function fetchSchool() {
      setLoading(true);
      setSchool(null);
      try {
        const { data: schoolId } = await supabase.rpc("resolve_school_ticket", {
          p_ticket_id: id,
        }).abortSignal(controller.signal).throwOnError();
        if (!schoolId) return;
        const { data, error } = await supabase
          .from("schools")
          .select(
            `
            *,
            students (*),
            teachers (*),
            events (name)
          `,
          )
          .eq("id", schoolId)
          .abortSignal(controller.signal)
          .single();

        if (error) throw error;

        // Sort students logically if needed by ID
        if (data.students) {
          data.students.sort(
            (a, b) =>
              new Date(a.created_at).getTime() -
              new Date(b.created_at).getTime(),
          );
        }

        if (!controller.signal.aborted) {
          setSchool(data);
          setEventName(data.events?.name ?? null);
        }
      } catch (err) {
        if (!controller.signal.aborted) console.error("Error fetching school details:", err);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void fetchSchool();
    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <div role="status" className="space-y-6">
        <span className="sr-only">Loading school details</span>
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-10 w-4/5 max-w-sm" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {["contact", "students", "teachers"].map((section) => (
            <Skeleton key={section} className="h-28 rounded-2xl bg-brand-soft" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-2xl bg-brand-soft" />
      </div>
    );
  }

  if (!school) {
    return (
      <div className="text-center py-20 motion-safe:animate-enter">
        <h2 className="text-2xl font-medium text-brand-ink">
          School Not Found
        </h2>
        <p className="text-brand-muted mt-2 mb-6">
          The registration record you are looking for does not exist.
        </p>
        <Link href="/admin">
          <Button variant="outline">Return to Dashboard</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-7 max-w-6xl motion-safe:animate-enter [--enter-y:1.0rem] duration-500 ease-md pb-12">
      {/* Header Area */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div className="flex items-center gap-4">
          <Link href="/admin">
            <Button
              variant="ghost"
              className="rounded-xl w-12 h-12 rounded-xl p-0 flex items-center justify-center bg-brand-surface hover:bg-brand-wash hover:shadow-sm"
            >
              <ArrowLeft size={20} />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-medium text-brand-ink tracking-[-0.045em] sm:text-4xl flex items-center gap-3">
              {school.name}
            </h1>
            <p className="mt-3 text-sm leading-7 text-brand-muted">
              {eventName && `${eventName} · `}{school.category} Category
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 w-full lg:w-auto">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => void verifySchool()}
            disabled={verifying || Boolean(school.verified_at)}
          >
            <ShieldCheck size={18} />
            {verifying ? "Verifying…" : school.verified_at ? "Verified at check-in" : "Verify school"}
          </Button>
          <Button
            variant="outline"
            className="rounded-xl flex-1 lg:flex-none gap-2 bg-brand-surface border-brand-line"
          >
            <Download size={18} /> Download PDF
          </Button>
          <Link
            href={`/print/${school.id}`}
            target="_blank"
            className="flex-1 lg:flex-none"
          >
            <Button variant="primary" className="rounded-xl w-full gap-2 shadow-none">
              <Printer size={18} /> Print Attendance
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Contact Info */}
        <div className="space-y-8 lg:sticky lg:top-0 lg:self-start">
          <Card className="rounded-2xl shadow-none bg-brand-surface border border-brand-line">
            <CardHeader className="pt-8 px-8 pb-4 border-b-0">
              <CardTitle className="font-medium tracking-tight text-xl">
                Contact Directory
              </CardTitle>
            </CardHeader>
            <CardContent className="p-8 pt-2 space-y-6">
              <div className="flex gap-4 group">
                <div className="mt-1 w-10 h-10 rounded-xl bg-brand-tint text-brand-primary flex items-center justify-center shrink-0 transition-transform group-hover:scale-110">
                  <MapPin size={18} />
                </div>
                <div>
                  <p className="text-sm font-medium text-brand-muted tracking-wide uppercase mb-1">
                    Physical Address
                  </p>
                  <p className="text-base text-brand-ink font-medium leading-relaxed">
                    {school.address || "N/A"}
                  </p>
                </div>
              </div>

              <div className="h-px w-full bg-md-outline/10"></div>

              <div className="flex gap-4 group">
                <div className="mt-1 w-10 h-10 rounded-xl bg-md-tertiary/20 text-brand-muted flex items-center justify-center shrink-0 transition-transform group-hover:scale-110">
                  <User size={18} />
                </div>
                <div>
                  <p className="text-sm font-medium text-brand-muted tracking-wide uppercase mb-1">
                    Contact Person
                  </p>
                  <p className="text-base text-brand-ink font-medium">
                    {school.contact_person || "N/A"}
                  </p>
                </div>
              </div>

              <div className="h-px w-full bg-md-outline/10"></div>

              <div className="flex gap-4 group">
                <div className="mt-1 w-10 h-10 rounded-xl bg-brand-tint text-brand-primary flex items-center justify-center shrink-0 transition-transform group-hover:scale-110">
                  <Phone size={18} />
                </div>
                <div>
                  <p className="text-sm font-medium text-brand-muted tracking-wide uppercase mb-1">
                    Phone Reference
                  </p>
                  <p className="text-base text-brand-ink font-medium">
                    {school.phone || "N/A"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Stat */}
          <div className="bg-brand-tint text-brand-primary p-8 rounded-2xl text-center shadow-none transform transition-transform hover:-translate-y-2 hover:shadow-lg duration-500 ease-md">
            <p className="font-semibold tracking-wide uppercase mb-2 text-sm opacity-80">
              Total Enrollments
            </p>
            <p className="text-6xl font-medium tracking-tight">
              {school.students?.length || 0}
            </p>
          </div>
        </div>

        {/* Right Column - Students List */}
        <div className="lg:col-span-2">
          <div className="flex justify-between items-end mb-6">
            <h2 className="text-2xl font-medium text-brand-ink tracking-tight">
              Students ({school.students.length})
            </h2>
          </div>

          <Table className="rounded-2xl overflow-hidden shadow-none border border-brand-line bg-md-background">
            <TableHeader className="bg-brand-wash border-b-0">
              <TableRow className="border-0">
                <TableHead className="w-16 text-center rounded-tl-[24px]">
                  S/N
                </TableHead>
                <TableHead className="font-semibold">Student Name</TableHead>
                <TableHead className="font-semibold">Gender</TableHead>
                <TableHead className="font-semibold rounded-tr-3xl">
                  Class / Grade
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="[&_tr:last-child_td:first-child]:rounded-bl-3xl [&_tr:last-child_td:last-child]:rounded-br-3xl">
              {!school.students || school.students.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="text-center py-10 font-medium text-brand-muted"
                  >
                    No students registered for this school.
                  </TableCell>
                </TableRow>
              ) : (
                school.students.map((student, idx) => (
                  <TableRow
                    key={student.id}
                    className="hover:bg-brand-surface transition-colors duration-200 border-brand-line"
                  >
                    <TableCell className="text-center text-brand-muted font-medium">
                      {idx + 1}
                    </TableCell>
                    <TableCell className="font-medium text-brand-ink">
                      {student.name}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold tracking-wide ${student.gender === "Female"
                            ? "bg-brand-highlight text-brand-on-highlight"
                            : "bg-brand-tint text-brand-primary"
                          }`}
                      >
                        {student.gender}
                      </span>
                    </TableCell>
                    <TableCell className="text-brand-muted font-medium">
                      {student.class}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <section className="mt-8 space-y-4">
            <h2 className="text-2xl font-medium text-brand-ink">Teachers ({school.teachers.length})</h2>
            {school.teachers.length > 0 ? (
              <ul className="divide-y divide-brand-line rounded-2xl border border-brand-line bg-brand-surface">
                {school.teachers.map((teacher) => (
                  <li key={teacher.id} className="px-5 py-3">{teacher.name}</li>
                ))}
              </ul>
            ) : <p className="text-brand-muted">No teachers registered for this school.</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
