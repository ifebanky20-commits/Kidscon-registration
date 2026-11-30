import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { schoolSummaryColumns } from "@/components/pages/admin/schools/registeredSchools";
import { supabase } from "@/lib/supabase";

export const dashboardQueryKey = ["adminDashboard"] as const;

async function getDashboard(eventId: string | null, signal: AbortSignal) {
  let schools = supabase
    .from("schools")
    .select("id", { count: "exact", head: true });
  let recent = supabase
    .from("schools")
    .select(schoolSummaryColumns)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(5);

  if (eventId) {
    schools = schools.eq("event_id", eventId);
    recent = recent.eq("event_id", eventId);
  }

  const students = eventId
    ? supabase
        .from("students")
        .select("id, schools!inner(event_id)", { count: "exact", head: true })
        .eq("schools.event_id", eventId)
    : supabase.from("students").select("id", { count: "exact", head: true });

  let verified = supabase
    .from("schools")
    .select("id", { count: "exact", head: true })
    .not("verified_at", "is", null);
  if (eventId) verified = verified.eq("event_id", eventId);
  const [schoolResult, studentResult, recentResult, verifiedResult] =
    await Promise.all([
      schools.abortSignal(signal),
      students.abortSignal(signal),
      recent.abortSignal(signal),
      verified.abortSignal(signal),
    ]);

  const error =
    schoolResult.error ??
    studentResult.error ??
    recentResult.error ??
    verifiedResult.error;
  if (error) throw error;

  return {
    verifiedSchools: verifiedResult.count ?? 0,
    totalSchools: schoolResult.count ?? 0,
    totalStudents: studentResult.count ?? 0,
    recent: recentResult.data ?? [],
  };
}

export function useDashboard(eventId: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const refresh = () =>
      void queryClient.invalidateQueries({ queryKey: dashboardQueryKey });
    const channel = supabase
      .channel("dashboard-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "schools" },
        refresh,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "students" },
        refresh,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "teachers" },
        refresh,
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return useQuery({
    queryKey: [...dashboardQueryKey, eventId],
    queryFn: ({ signal }) => getDashboard(eventId, signal),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
}
