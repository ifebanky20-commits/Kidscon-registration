import { buildCsv, downloadCsv, downloadReport, type ExportFormat } from "@/components/pages/admin/exports/export";
import type { ExportData } from "@/components/pages/admin/exports/useExportData";

export function exportAllStudents(students: ExportData["students"], format: ExportFormat) {
  const headers = [
    "S/N",
    "Student Name",
    "Gender",
    "Class / Grade",
    "School",
    "Category",
    "Registration Date",
  ];
  const rows = students.map((s, i) => [
    i + 1,
    s.name,
    s.gender,
    s.class,
    s.school_name,
    s.school_category || "",
    new Date(s.created_at).toLocaleDateString(),
  ]);
  const date = new Date().toISOString().slice(0, 10);
  return downloadReport(format, `kidscon_all_students_${date}`, "All Students Report", headers, rows);
}

export function exportSchoolRoster(school: ExportData["schools"][number], format: ExportFormat) {
  const headers = [
    "S/N",
    "Student Name",
    "Gender",
    "Class / Grade",
    "Registration Date",
  ];
  const rows = school.students.map((s, i) => [
    i + 1,
    s.name,
    s.gender,
    s.class,
    new Date(s.created_at).toLocaleDateString(),
  ]);
  const safeName = school.name.replace(/[^a-z0-9]/gi, "_").toLowerCase();
  const date = new Date().toISOString().slice(0, 10);
  return downloadReport(format, `kidscon_${safeName}_${date}`, `${school.name} — Student List`, headers, rows);
}

export function exportSchoolsOverview(schools: ExportData["schools"], format: ExportFormat) {
  const headers = [
    "School Name",
    "Category",
    "Contact Person",
    "Phone",
    "Address",
    "Total Students",
    "Registered On",
  ];
  const rows = schools.map((s) => [
    s.name,
    s.category || "",
    s.contact_person || "",
    s.phone || "",
    s.address || "",
    s.students?.length || 0,
    new Date(s.created_at).toLocaleDateString(),
  ]);
  const date = new Date().toISOString().slice(0, 10);
  return downloadReport(format, `kidscon_schools_overview_${date}`, "Schools Overview Report", headers, rows);
}

export function exportAttendance(students: ExportData["students"]) {
  const headers = [
    "S/N",
    "Student Name",
    "Gender",
    "Class / Grade",
    "School",
    "Category",
    "Attendance",
  ];
  const rows = students.map((s, i) => [
    i + 1,
    s.name,
    s.gender,
    s.class,
    s.school_name,
    s.school_category || "",
    "",
  ]);
  downloadCsv("kidscon.csv", buildCsv(headers, rows));
}
