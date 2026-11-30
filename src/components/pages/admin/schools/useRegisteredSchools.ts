import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useEffect, useState } from "react";

import { useEvent } from "@/components/pages/admin/events/event-context";
import { downloadReport, type ExportFormat } from "@/components/pages/admin/exports/export";
import { supabase } from "@/lib/supabase";
import type { SchoolSummary } from "@/types/database";
import { deleteRegisteredSchool } from "@/components/pages/admin/schools/deleteRegisteredSchool";
import { dashboardQueryKey } from "@/components/pages/admin/dashboard/dashboardQuery";
import {
  getRegisteredSchoolsForExport,
  getRegisteredSchoolsPage,
  registeredSchoolsKey,
  schoolsPageSize,
  setSchoolVerification,
} from "@/components/pages/admin/schools/registeredSchools";
import { getErrorMessage } from "@/utils/error";

export function useRegisteredSchools(verifiedOnly: boolean) {
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Event filter — shared via context
  const { events, selectedEventId, setSelectedEventId } = useEvent();

  // Category filter
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [page, setPage] = useState(0);

  // Debounce search — reset to page 0 on new query
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(0);
    }, 350);
    return () => clearTimeout(t);
  }, [searchTerm]);

  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const filters = {
    eventId: selectedEventId,
    category: selectedCategory,
    verifiedOnly,
  };
  const {
    data: schoolsData,
    isLoading: loading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: [
      ...registeredSchoolsKey,
      page,
      debouncedSearch,
      selectedEventId,
      selectedCategory,
      verifiedOnly,
    ],
    queryFn: ({ signal }) =>
      getRegisteredSchoolsPage(
        { ...filters, search: debouncedSearch },
        page,
        signal,
      ),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  const schools = schoolsData?.schools || [];
  const totalCount = schoolsData?.totalCount || 0;
  const pageCount = Math.max(1, Math.ceil(totalCount / schoolsPageSize));

  const pageUnavailable =
    page > 0 &&
    ((error && "code" in error && error.code === "PGRST103") ||
      (schoolsData && page >= pageCount));

  // Real-time subscriptions
  useEffect(() => {
    const channel = supabase
      .channel("registered-schools-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "schools" },
        () => queryClient.invalidateQueries({ queryKey: registeredSchoolsKey }),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "students" },
        () => queryClient.invalidateQueries({ queryKey: registeredSchoolsKey }),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "teachers" },
        () => queryClient.invalidateQueries({ queryKey: registeredSchoolsKey }),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const handleVerifySchool = async (
    school: Pick<SchoolSummary, "id" | "name" | "verified_at">,
  ) => {
    setVerifyingId(school.id);
    try {
      await setSchoolVerification(school.id, !school.verified_at);
      if (verifiedOnly && schools.length === 1 && page > 0) {
        setPage(page - 1);
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: registeredSchoolsKey }),
        queryClient.invalidateQueries({ queryKey: dashboardQueryKey }),
        queryClient.invalidateQueries({
          queryKey: ["registrationConfirmation", school.id],
        }),
      ]);
    } catch (err) {
      toast.error(
        getErrorMessage(err) || "Couldn’t update school verification.",
      );
    } finally {
      setVerifyingId(null);
    }
  };

  const handleDeleteSchool = async (
    school: Pick<SchoolSummary, "id" | "name">,
  ) => {
    if (
      !window.confirm(
        `Delete "${school.name}" and all its student/teacher records? This cannot be undone.`,
      )
    )
      return;
    try {
      await deleteRegisteredSchool(school.id);

      const newTotal = totalCount - 1;
      const newPageCount = Math.max(1, Math.ceil(newTotal / schoolsPageSize));
      const safePage = Math.min(page, newPageCount - 1);
      setPage(safePage);
      toast.success(`"${school.name}" deleted successfully.`);
    } catch (err) {
      console.error("Delete failed:", err);
      toast.error(
        `Failed to delete: ${getErrorMessage(err) || JSON.stringify(err)}`,
      );
    } finally {
      void queryClient.invalidateQueries({ queryKey: registeredSchoolsKey });
      void queryClient.invalidateQueries({ queryKey: dashboardQueryKey });
    }
  };

  const handleExportSchools = async (format: ExportFormat) => {
    // Export ALL schools for selected event + category (not just current page)
    try {
      const allSchools = await getRegisteredSchoolsForExport(filters);
      const headers = [
        "School Name",
        "Category",
        "Contact Person",
        "Phone",
        "Address",
        "Total Students",
        "Total Teachers",
        "Registered On",
      ];
      const rows = allSchools.map((s) => [
        s.name,
        s.category || "",
        s.contact_person || "",
        s.phone || "",
        s.address || "",
        s.students[0]?.count || 0,
        s.teachers[0]?.count || 0,
        new Date(s.created_at).toLocaleDateString(),
      ]);
      const date = new Date().toISOString().slice(0, 10);
      await downloadReport(
        format,
        `kidscon_registered_schools_${date}`,
        "Registered Schools Report",
        headers,
        rows,
      );
      toast.success("Export completed successfully!");
    } catch (err) {
      console.error("Export failed:", err);
      toast.error("Failed to export. Please try again.");
    }
  };

  return {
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
  };
}
