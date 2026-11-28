"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/Button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { supabase } from "@/lib/supabase";

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function subscribeToTicket(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export default function RegistrationRosterPage({ schoolId }: { schoolId: string }) {
  const ticketId = useSyncExternalStore(
    subscribeToTicket,
    () => window.location.hash.slice(1),
    () => "",
  );
  const validLink = uuid.test(schoolId) && uuid.test(ticketId);
  const { data: registration, isFetching, isError, refetch } = useQuery({
    queryKey: ["registrationConfirmation", schoolId, ticketId],
    enabled: validLink,
    gcTime: 0,
    refetchOnWindowFocus: true,
    queryFn: async ({ signal }) => {
      const { data } = await supabase.rpc("get_registration_confirmation", {
        p_school_id: schoolId,
        p_ticket_id: ticketId,
      }).abortSignal(signal).throwOnError();
      return data;
    },
  });

  return (
    <section className="mx-auto max-w-4xl space-y-8 px-5 py-12 text-brand-ink">
      <header className="space-y-3">
        <p className="text-sm font-medium text-brand-primary">School registration confirmation</p>
        <h1 className="text-3xl font-medium tracking-tight">{registration?.schoolName ?? "Registration roster"}</h1>
        {registration && <p className="text-brand-muted">{registration.eventName} · {registration.verifiedAt ? "Verified at check-in" : "Awaiting check-in"}</p>}
      </header>

      {isFetching && !registration ? (
        <p role="status">Loading registration…</p>
      ) : isError ? (
        <div role="alert" className="space-y-3">
          <p>We couldn’t load the registration.</p>
          <Button variant="outline" onClick={() => void refetch()}>Try again</Button>
        </div>
      ) : registration ? (
        <>
          <section className="space-y-3">
            <h2 className="text-xl font-medium">Students ({registration.students.length})</h2>
            <Table>
              <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Gender</TableHead><TableHead>Class</TableHead></TableRow></TableHeader>
              <TableBody>
                {registration.students.map((student, index) => (
                  <TableRow key={index}><TableCell>{student.name}</TableCell><TableCell>{student.gender}</TableCell><TableCell>{student.class}</TableCell></TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
          <section className="space-y-3">
            <h2 className="text-xl font-medium">Teachers ({registration.teachers.length})</h2>
            {registration.teachers.length > 0 ? (
              <ul className="divide-y divide-brand-line rounded-xl border border-brand-line">
                {registration.teachers.map((teacher, index) => <li key={index} className="px-4 py-3">{teacher.name}</li>)}
              </ul>
            ) : <p className="text-brand-muted">No teachers on this ticket.</p>}
          </section>
        </>
      ) : (
        <p>Registration unavailable. Open the link from your ticket QR code.</p>
      )}

      {uuid.test(schoolId) && (
        <Button asChild variant="outline">
          <Link href={`/admin/schools/${schoolId}`}>Admin check-in</Link>
        </Button>
      )}
    </section>
  );
}
