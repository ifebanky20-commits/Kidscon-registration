/** Database columns used by the application. Keep in sync with the Supabase schema. */
export type EventRow = {
  id: string;
  name: string;
  location: string;
  date: string;
  is_open: boolean;
  max_students: number;
  created_at: string;
};
export type SchoolRow = {
  id: string;
  name: string;
  category: string;
  address: string;
  contact_person: string;
  phone: string;
  event_id: string | null;
  verified_at: string | null;
  created_at: string;
};
export type StudentRow = {
  id: string;
  school_id: string;
  name: string;
  gender: string;
  class: string;
  created_at: string;
};
export type TeacherRow = {
  id: string;
  school_id: string;
  name: string;
  created_at: string;
};
export type AvailableSchoolRow = {
  id: string;
  name: string;
  created_at: string;
};
type Table<
  Row,
  Required extends keyof Row,
  Relationships extends unknown[] = [],
> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Row>;
  Update: Partial<Row>;
  Relationships: Relationships;
};
export type Database = {
  public: {
    Tables: {
      events: Table<EventRow, "name" | "location" | "date">;
      schools: Table<
        SchoolRow,
        "name" | "category" | "address" | "contact_person" | "phone",
        [
          {
            foreignKeyName: "schools_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
        ]
      >;
      students: Table<
        StudentRow,
        "school_id" | "name" | "gender" | "class",
        [
          {
            foreignKeyName: "students_school_id_fkey";
            columns: ["school_id"];
            isOneToOne: false;
            referencedRelation: "schools";
            referencedColumns: ["id"];
          },
        ]
      >;
      teachers: Table<
        TeacherRow,
        "school_id" | "name",
        [
          {
            foreignKeyName: "teachers_school_id_fkey";
            columns: ["school_id"];
            isOneToOne: false;
            referencedRelation: "schools";
            referencedColumns: ["id"];
          },
        ]
      >;
      available_schools: Table<AvailableSchoolRow, "name">;
      app_settings: Table<{ key: string; value: string }, "key" | "value">;
    };
    Views: {
      registration_student_monthly: {
        Row: { school_id: string; month: string; gender: string; student_count: number };
        Relationships: [];
      };
    };
    Functions: {
      is_kidscon_admin: { Args: never; Returns: boolean };
      get_registration_confirmation: {
        Args: { p_school_id: string; p_ticket_id: string };
        Returns: RegistrationConfirmation | null;
      };
      resolve_school_ticket: { Args: { p_ticket_id: string }; Returns: string | null };
      set_school_verification: {
        Args: { p_school_id: string; p_verified: boolean };
        Returns: string | null;
      };
      submit_school_registration: {
        Args: {
          p_request_id: string;
          p_event_id: string;
          p_school: { name: string; category: string; address: string; contactPerson: string; phone: string };
          p_students: { name: string; gender: string; class: string }[];
          p_teachers: { name: string }[];
        };
        Returns: string;
      };
      delete_registered_school: {
        Args: { p_school_id: string };
        Returns: undefined;
      };
      merge_registered_schools: {
        Args: { p_primary_id: string; p_duplicate_ids: string[]; p_contact_source_id: string };
        Returns: undefined;
      };
    };
  };
};

export type CountRelation = { count: number }[];
export type SchoolCounts = Pick<SchoolRow, "id" | "name" | "created_at" | "verified_at"> & {
  students: CountRelation;
};
export type SchoolSummary = Omit<SchoolRow, "event_id"> & {
  events: Pick<EventRow, "name"> | null;
  students: CountRelation;
  teachers: CountRelation;
};
export type SchoolDetails = SchoolRow & {
  students: StudentRow[];
  teachers: TeacherRow[];
};
export type EventWithCounts = EventRow & { schools: CountRelation };
export type ToastMessage = { type: "success" | "error"; msg: string };


export type RegistrationConfirmation = {
  schoolName: string;
  eventName: string | null;
  verifiedAt: string | null;
  students: Pick<StudentRow, "name" | "gender" | "class">[];
  teachers: Pick<TeacherRow, "name">[];
};
