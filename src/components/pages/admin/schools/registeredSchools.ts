import { supabase } from "@/lib/supabase";
import { fetchAllPages } from "@/lib/fetchAllPages";

export const registeredSchoolsKey = ["registeredSchools"] as const;
export const schoolsPageSize = 10;
export const schoolSummaryColumns =
  "id, name, category, address, contact_person, phone, created_at, verified_at, events(name), students(count), teachers(count)";

type SchoolFilters = {
  eventId: string | null;
  category: string;
  search?: string;
  verifiedOnly?: boolean;
};

function selectRegisteredSchools({ eventId, category, search, verifiedOnly }: SchoolFilters) {
  let query = supabase
    .from("schools")
    .select(
      schoolSummaryColumns,
      { count: "exact" },
    )
    .order(verifiedOnly ? "verified_at" : "created_at", { ascending: false })
    .order("id");

  if (verifiedOnly) query = query.not("verified_at", "is", null);
  if (eventId) query = query.eq("event_id", eventId);
  if (category && category !== "All") query = query.in("category", [category, "Both"]);
  if (search) query = query.ilike("name", `%${search}%`);
  return query;
}

export async function getRegisteredSchoolsPage(
  filters: SchoolFilters,
  page: number,
  signal: AbortSignal,
) {
  const offset = page * schoolsPageSize;
  const { data, count, error } = await selectRegisteredSchools(filters)
    .range(offset, offset + schoolsPageSize - 1)
    .abortSignal(signal);
  if (error) throw error;
  return { schools: data, totalCount: count ?? 0 };
}

export async function getRegisteredSchoolsForExport(filters: SchoolFilters) {
  return fetchAllPages((from, to) => selectRegisteredSchools(filters).range(from, to));
}

export async function setSchoolVerification(id: string, verified: boolean) {
  const { data, error } = await supabase.rpc("set_school_verification", {
    p_school_id: id,
    p_verified: verified,
  });
  if (error) throw error;
  return data;
}
