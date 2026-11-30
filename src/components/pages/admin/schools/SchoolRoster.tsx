import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table";
import type { SchoolDetails } from "@/types/database";

export function SchoolRoster({ students, teachers }: Pick<SchoolDetails, "students" | "teachers">) {
  return (
    <div className="lg:col-span-2">
      <div className="flex justify-between items-end mb-6">
        <h2 className="text-2xl font-medium text-brand-ink tracking-tight">
          Students ({students.length})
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
          {!students || students.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={4}
                className="text-center py-10 font-medium text-brand-muted"
              >
                No students registered for this school.
              </TableCell>
            </TableRow>
          ) : (
            students.map((student, idx) => (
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
        <h2 className="text-2xl font-medium text-brand-ink">Teachers ({teachers.length})</h2>
        {teachers.length > 0 ? (
          <ul className="divide-y divide-brand-line rounded-2xl border border-brand-line bg-brand-surface">
            {teachers.map((teacher) => (
              <li key={teacher.id} className="px-5 py-3">{teacher.name}</li>
            ))}
          </ul>
        ) : <p className="text-brand-muted">No teachers registered for this school.</p>}
      </section>
    </div>
  );
}
