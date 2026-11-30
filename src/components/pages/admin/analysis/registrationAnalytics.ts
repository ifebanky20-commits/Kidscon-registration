import type { CountRelation, Database, SchoolRow } from "@/types/database";

export type AnalyticsSchool = Pick<SchoolRow, "id" | "name" | "created_at" | "category" | "event_id"> & {
  students: CountRelation;
  teachers: CountRelation;
};

export type MonthlyStudentCount = Database["public"]["Views"]["registration_student_monthly"]["Row"];

export const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function summarizeRegistrations(
  filteredData: AnalyticsSchool[],
  rawStudents: MonthlyStudentCount[],
  eventName: string | undefined,
  selectedYear: string,
) {
  const totalSchools = filteredData.length;
  let totalStudents = 0;
  let totalTeachers = 0;
  let maleCount = 0;
  let femaleCount = 0;

  const monthsMap: Record<
    string,
    { name: string; Schools: number; sortKey: string }
  > = {};
  const daysMap: Record<
    string,
    { name: string; Schools: number; sortKey: string }
  > = {};
  const studentsByMonthMap: Record<
    string,
    { name: string; Students: number; sortKey: string }
  > = {};
  const catsMap: Record<string, number> = {};

  // Create a set of valid school IDs based on current filters
  const validSchoolIds = new Set(filteredData.map((s) => s.id));

  filteredData.forEach((school) => {
    const stCount = school.students[0]?.count || 0;
    const tCount = school.teachers[0]?.count || 0;
    totalStudents += stCount;
    totalTeachers += tCount;

    const date = new Date(school.created_at);
    const mKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const mLabel = `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;

    const dKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const dLabel = `${date.getDate()} ${MONTHS[date.getMonth()]}`;

    // Aggregate registrations per month
    if (!monthsMap[mKey])
      monthsMap[mKey] = { name: mLabel, Schools: 0, sortKey: mKey };
    monthsMap[mKey].Schools += 1;

    // Aggregate registrations per day
    if (!daysMap[dKey])
      daysMap[dKey] = { name: dLabel, Schools: 0, sortKey: dKey };
    daysMap[dKey].Schools += 1;

    // Aggregate categories
    const cat = school.category || "Uncategorized";
    catsMap[cat] = (catsMap[cat] || 0) + 1;
  });

  // Process students belonging to the filtered schools
  rawStudents.forEach((student) => {
    if (!validSchoolIds.has(student.school_id)) return;

    // Gender aggregation
    if (student.gender === "Male") maleCount += student.student_count;
    else if (student.gender === "Female") femaleCount += student.student_count;

    // Monthly student volume aggregation
    const [year, month] = student.month.split("-");
    const mKey = `${year}-${month}`;
    const mLabel = `${MONTHS[Number(month) - 1]} ${year}`;

    if (!studentsByMonthMap[mKey])
      studentsByMonthMap[mKey] = { name: mLabel, Students: 0, sortKey: mKey };
    studentsByMonthMap[mKey].Students += student.student_count;
  });

  const monthlyRegArr = Object.values(monthsMap).sort((a, b) =>
    a.sortKey.localeCompare(b.sortKey),
  );
  const dailyRegArr = Object.values(daysMap).sort((a, b) =>
    a.sortKey.localeCompare(b.sortKey),
  );
  const monthlyStudentArr = Object.values(studentsByMonthMap).sort((a, b) =>
    a.sortKey.localeCompare(b.sortKey),
  );

  const categoryArr = Object.keys(catsMap)
    .map((key) => ({ name: key, value: catsMap[key] }))
    .sort((a, b) => b.value - a.value);

  // Generate accurate written insights
  let topMonthText = "";
  if (monthlyStudentArr.length > 0) {
    const topMonth = [...monthlyStudentArr].sort(
      (a, b) => b.Students - a.Students,
    )[0];
    const matchingRegs =
      monthlyRegArr.find((m) => m.sortKey === topMonth.sortKey)?.Schools || 0;
    topMonthText = `${topMonth.name} represents your highest volume period, bringing in ${topMonth.Students} students across ${matchingRegs} schools.`;
  }

  let topCatText = "";
  if (categoryArr.length > 0) {
    const topCat = categoryArr[0];
    const pct = Math.round((topCat.value / totalSchools) * 100);
    topCatText = `${topCat.name} schools make up the majority of your registrations at ${pct}%.`;
  }

  const timeFrame = selectedYear === "All" ? "overall" : `in ${selectedYear}`;

  let insightText = "";
  if (totalSchools === 0) {
    insightText = `There is currently no registration data available for the selected filters.`;
  } else {
    insightText = `For ${eventName} ${timeFrame}, a total of ${totalStudents} students and ${totalTeachers} teachers have been registered across ${totalSchools} schools. ${topMonthText} ${topCatText}`;
  }

  return {
    monthlyRegData: monthlyRegArr,
    dailyRegData: dailyRegArr,
    monthlyStudentData: monthlyStudentArr,
    categoryData: categoryArr,
    genderData: [
      { name: "Male", value: maleCount },
      { name: "Female", value: femaleCount },
    ].filter((d) => d.value > 0),
    insights: insightText,
  };
}
