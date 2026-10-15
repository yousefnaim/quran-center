export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      attendance_changes: {
        Row: {
          actor_id: string | null;
          actor_name: string;
          after_value: NonNullable<Json>;
          before_value: Json | null;
          changed_at: string;
          id: string;
          revision: number;
          sheet_id: string;
        };
        Insert: {
          actor_id?: string | null;
          actor_name: string;
          after_value: NonNullable<Json>;
          before_value?: Json | null;
          changed_at?: string;
          id?: string;
          revision: number;
          sheet_id: string;
        };
        Update: {
          actor_id?: string | null;
          actor_name?: string;
          after_value?: NonNullable<Json>;
          before_value?: Json | null;
          changed_at?: string;
          id?: string;
          revision?: number;
          sheet_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attendance_changes_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_changes_sheet_id_fkey";
            columns: ["sheet_id"];
            isOneToOne: false;
            referencedRelation: "attendance_sheets";
            referencedColumns: ["id"];
          },
        ];
      };
      attendance_entries: {
        Row: {
          full_name: string;
          national_id: string;
          participant_key: string;
          participant_role: string;
          sheet_id: string;
          status: Database["public"]["Enums"]["center_attendance_status"] | null;
        };
        Insert: {
          full_name: string;
          national_id: string;
          participant_key: string;
          participant_role: string;
          sheet_id: string;
          status?: Database["public"]["Enums"]["center_attendance_status"] | null;
        };
        Update: {
          full_name?: string;
          national_id?: string;
          participant_key?: string;
          participant_role?: string;
          sheet_id?: string;
          status?: Database["public"]["Enums"]["center_attendance_status"] | null;
        };
        Relationships: [
          {
            foreignKeyName: "attendance_entries_sheet_id_fkey";
            columns: ["sheet_id"];
            isOneToOne: false;
            referencedRelation: "attendance_sheets";
            referencedColumns: ["id"];
          },
        ];
      };
      attendance_sheets: {
        Row: {
          activity: string;
          attendance_date: string;
          completed: boolean;
          halaqa_id: string | null;
          id: string;
          kind: string;
          revision: number;
          scope_key: string;
          scope_name: string;
          updated_at: string;
          updated_by: string | null;
          updated_by_name: string;
        };
        Insert: {
          activity?: string;
          attendance_date: string;
          completed?: boolean;
          halaqa_id?: string | null;
          id?: string;
          kind: string;
          revision?: number;
          scope_key: string;
          scope_name: string;
          updated_at?: string;
          updated_by?: string | null;
          updated_by_name: string;
        };
        Update: {
          activity?: string;
          attendance_date?: string;
          completed?: boolean;
          halaqa_id?: string | null;
          id?: string;
          kind?: string;
          revision?: number;
          scope_key?: string;
          scope_name?: string;
          updated_at?: string;
          updated_by?: string | null;
          updated_by_name?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attendance_sheets_halaqa_id_fkey";
            columns: ["halaqa_id"];
            isOneToOne: false;
            referencedRelation: "halaqa_overview";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_sheets_halaqa_id_fkey";
            columns: ["halaqa_id"];
            isOneToOne: false;
            referencedRelation: "halaqat";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_sheets_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      exam_types: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          is_active: boolean;
          name: string;
          pass_mark: number;
          scope: Database["public"]["Enums"]["exam_scope"];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          pass_mark?: number;
          scope: Database["public"]["Enums"]["exam_scope"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          pass_mark?: number;
          scope?: Database["public"]["Enums"]["exam_scope"];
          updated_at?: string;
        };
        Relationships: [];
      };
      halaqa_teachers: {
        Row: {
          assigned_at: string;
          halaqa_id: string;
          teacher_id: string;
        };
        Insert: {
          assigned_at?: string;
          halaqa_id: string;
          teacher_id: string;
        };
        Update: {
          assigned_at?: string;
          halaqa_id?: string;
          teacher_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "halaqa_teachers_halaqa_id_fkey";
            columns: ["halaqa_id"];
            isOneToOne: false;
            referencedRelation: "halaqa_overview";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "halaqa_teachers_halaqa_id_fkey";
            columns: ["halaqa_id"];
            isOneToOne: false;
            referencedRelation: "halaqat";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "halaqa_teachers_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "teacher_overview";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "halaqa_teachers_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "teachers";
            referencedColumns: ["id"];
          },
        ];
      };
      halaqat: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          notes: string | null;
          updated_at: string;
          whatsapp_url: string | null;
        };
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          notes?: string | null;
          updated_at?: string;
          whatsapp_url?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          notes?: string | null;
          updated_at?: string;
          whatsapp_url?: string | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          full_name: string;
          id: string;
          national_id: string;
          role: Database["public"]["Enums"]["app_role"];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          full_name: string;
          id: string;
          national_id: string;
          role: Database["public"]["Enums"]["app_role"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          full_name?: string;
          id?: string;
          national_id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          updated_at?: string;
        };
        Relationships: [];
      };
      registration_requests: {
        Row: {
          birth_date: string | null;
          created_at: string;
          full_name: string;
          guardian_name: string | null;
          guardian_national_id: string | null;
          guardian_phone: string | null;
          guardian_relation: string | null;
          id: string;
          national_id: string;
          rejection_reason: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          stage: Database["public"]["Enums"]["study_stage"] | null;
          status: Database["public"]["Enums"]["registration_status"];
        };
        Insert: {
          birth_date?: string | null;
          created_at?: string;
          full_name: string;
          guardian_name?: string | null;
          guardian_national_id?: string | null;
          guardian_phone?: string | null;
          guardian_relation?: string | null;
          id?: string;
          national_id: string;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          stage?: Database["public"]["Enums"]["study_stage"] | null;
          status?: Database["public"]["Enums"]["registration_status"];
        };
        Update: {
          birth_date?: string | null;
          created_at?: string;
          full_name?: string;
          guardian_name?: string | null;
          guardian_national_id?: string | null;
          guardian_phone?: string | null;
          guardian_relation?: string | null;
          id?: string;
          national_id?: string;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          stage?: Database["public"]["Enums"]["study_stage"] | null;
          status?: Database["public"]["Enums"]["registration_status"];
        };
        Relationships: [
          {
            foreignKeyName: "registration_requests_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      student_edit_requests: {
        Row: {
          changes: NonNullable<Json>;
          created_at: string;
          id: string;
          rejection_reason: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["registration_status"];
          student_id: string;
          updated_at: string;
        };
        Insert: {
          changes: NonNullable<Json>;
          created_at?: string;
          id?: string;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["registration_status"];
          student_id: string;
          updated_at?: string;
        };
        Update: {
          changes?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["registration_status"];
          student_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "student_edit_requests_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_edit_requests_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
        ];
      };
      student_exams: {
        Row: {
          created_at: string;
          exam_date: string | null;
          exam_type_id: string;
          grade: Database["public"]["Enums"]["exam_grade"] | null;
          id: string;
          juz_count: number | null;
          notes: string | null;
          rejection_reason: string | null;
          requested_by: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          score: number | null;
          status: Database["public"]["Enums"]["exam_status"];
          student_id: string;
          subject: string | null;
          tajweed_course_id: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          exam_date?: string | null;
          exam_type_id: string;
          grade?: Database["public"]["Enums"]["exam_grade"] | null;
          id?: string;
          juz_count?: number | null;
          notes?: string | null;
          rejection_reason?: string | null;
          requested_by?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          score?: number | null;
          status?: Database["public"]["Enums"]["exam_status"];
          student_id: string;
          subject?: string | null;
          tajweed_course_id?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          exam_date?: string | null;
          exam_type_id?: string;
          grade?: Database["public"]["Enums"]["exam_grade"] | null;
          id?: string;
          juz_count?: number | null;
          notes?: string | null;
          rejection_reason?: string | null;
          requested_by?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          score?: number | null;
          status?: Database["public"]["Enums"]["exam_status"];
          student_id?: string;
          subject?: string | null;
          tajweed_course_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "student_exams_exam_type_id_fkey";
            columns: ["exam_type_id"];
            isOneToOne: false;
            referencedRelation: "exam_types";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_exams_requested_by_fkey";
            columns: ["requested_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_exams_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_exams_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_exams_tajweed_course_id_fkey";
            columns: ["tajweed_course_id"];
            isOneToOne: false;
            referencedRelation: "tajweed_course_overview";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_exams_tajweed_course_id_fkey";
            columns: ["tajweed_course_id"];
            isOneToOne: false;
            referencedRelation: "tajweed_courses";
            referencedColumns: ["id"];
          },
        ];
      };
      students: {
        Row: {
          birth_date: string | null;
          created_at: string;
          created_by: string | null;
          full_name: string;
          guardian_name: string | null;
          guardian_national_id: string | null;
          guardian_phone: string | null;
          guardian_relation: string | null;
          halaqa_id: string | null;
          id: string;
          last_achievement: string | null;
          last_recitation_juz: number | null;
          memorized_juz: number;
          national_id: string;
          profile_id: string | null;
          sponsorship: Database["public"]["Enums"]["sponsorship_status"];
          stage: Database["public"]["Enums"]["study_stage"] | null;
          updated_at: string;
        };
        Insert: {
          birth_date?: string | null;
          created_at?: string;
          created_by?: string | null;
          full_name: string;
          guardian_name?: string | null;
          guardian_national_id?: string | null;
          guardian_phone?: string | null;
          guardian_relation?: string | null;
          halaqa_id?: string | null;
          id?: string;
          last_achievement?: string | null;
          last_recitation_juz?: number | null;
          memorized_juz?: number;
          national_id: string;
          profile_id?: string | null;
          sponsorship?: Database["public"]["Enums"]["sponsorship_status"];
          stage?: Database["public"]["Enums"]["study_stage"] | null;
          updated_at?: string;
        };
        Update: {
          birth_date?: string | null;
          created_at?: string;
          created_by?: string | null;
          full_name?: string;
          guardian_name?: string | null;
          guardian_national_id?: string | null;
          guardian_phone?: string | null;
          guardian_relation?: string | null;
          halaqa_id?: string | null;
          id?: string;
          last_achievement?: string | null;
          last_recitation_juz?: number | null;
          memorized_juz?: number;
          national_id?: string;
          profile_id?: string | null;
          sponsorship?: Database["public"]["Enums"]["sponsorship_status"];
          stage?: Database["public"]["Enums"]["study_stage"] | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "students_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "students_halaqa_id_fkey";
            columns: ["halaqa_id"];
            isOneToOne: false;
            referencedRelation: "halaqa_overview";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "students_halaqa_id_fkey";
            columns: ["halaqa_id"];
            isOneToOne: false;
            referencedRelation: "halaqat";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "students_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      supervisors: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          phone: string | null;
          stages: Database["public"]["Enums"]["study_stage"][];
        };
        Insert: {
          created_at?: string;
          id: string;
          is_active?: boolean;
          phone?: string | null;
          stages: Database["public"]["Enums"]["study_stage"][];
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          phone?: string | null;
          stages?: Database["public"]["Enums"]["study_stage"][];
        };
        Relationships: [
          {
            foreignKeyName: "supervisors_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tajweed_attendance: {
        Row: {
          course_id: string;
          recorded_at: string;
          recorded_by: string | null;
          session_date: string;
          status: Database["public"]["Enums"]["attendance_status"];
          student_id: string;
        };
        Insert: {
          course_id: string;
          recorded_at?: string;
          recorded_by?: string | null;
          session_date: string;
          status: Database["public"]["Enums"]["attendance_status"];
          student_id: string;
        };
        Update: {
          course_id?: string;
          recorded_at?: string;
          recorded_by?: string | null;
          session_date?: string;
          status?: Database["public"]["Enums"]["attendance_status"];
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tajweed_attendance_course_id_student_id_fkey";
            columns: ["course_id", "student_id"];
            isOneToOne: false;
            referencedRelation: "tajweed_enrollments";
            referencedColumns: ["course_id", "student_id"];
          },
          {
            foreignKeyName: "tajweed_attendance_recorded_by_fkey";
            columns: ["recorded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tajweed_course_requests: {
        Row: {
          course_id: string;
          created_at: string;
          id: string;
          kind: Database["public"]["Enums"]["tajweed_request_kind"];
          payload: NonNullable<Json>;
          reason: string | null;
          rejection_reason: string | null;
          requested_by: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["registration_status"];
          student_id: string | null;
          updated_at: string;
        };
        Insert: {
          course_id: string;
          created_at?: string;
          id?: string;
          kind: Database["public"]["Enums"]["tajweed_request_kind"];
          payload?: NonNullable<Json>;
          reason?: string | null;
          rejection_reason?: string | null;
          requested_by?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["registration_status"];
          student_id?: string | null;
          updated_at?: string;
        };
        Update: {
          course_id?: string;
          created_at?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["tajweed_request_kind"];
          payload?: NonNullable<Json>;
          reason?: string | null;
          rejection_reason?: string | null;
          requested_by?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["registration_status"];
          student_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tajweed_course_requests_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "tajweed_course_overview";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tajweed_course_requests_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "tajweed_courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tajweed_course_requests_requested_by_fkey";
            columns: ["requested_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tajweed_course_requests_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tajweed_course_requests_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
        ];
      };
      tajweed_course_teachers: {
        Row: {
          assigned_at: string;
          course_id: string;
          teacher_id: string;
        };
        Insert: {
          assigned_at?: string;
          course_id: string;
          teacher_id: string;
        };
        Update: {
          assigned_at?: string;
          course_id?: string;
          teacher_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tajweed_course_teachers_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "tajweed_course_overview";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tajweed_course_teachers_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "tajweed_courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tajweed_course_teachers_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "teacher_overview";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tajweed_course_teachers_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "teachers";
            referencedColumns: ["id"];
          },
        ];
      };
      tajweed_courses: {
        Row: {
          created_at: string;
          days: number[];
          end_date: string;
          end_time: string;
          id: string;
          level: Database["public"]["Enums"]["tajweed_level"];
          location: string;
          name: string;
          notes: string | null;
          start_date: string;
          start_time: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          days: number[];
          end_date: string;
          end_time: string;
          id?: string;
          level?: Database["public"]["Enums"]["tajweed_level"];
          location: string;
          name: string;
          notes?: string | null;
          start_date: string;
          start_time: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          days?: number[];
          end_date?: string;
          end_time?: string;
          id?: string;
          level?: Database["public"]["Enums"]["tajweed_level"];
          location?: string;
          name?: string;
          notes?: string | null;
          start_date?: string;
          start_time?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tajweed_enrollments: {
        Row: {
          course_id: string;
          enrolled_at: string;
          enrolled_by: string | null;
          student_id: string;
        };
        Insert: {
          course_id: string;
          enrolled_at?: string;
          enrolled_by?: string | null;
          student_id: string;
        };
        Update: {
          course_id?: string;
          enrolled_at?: string;
          enrolled_by?: string | null;
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tajweed_enrollments_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "tajweed_course_overview";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tajweed_enrollments_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "tajweed_courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tajweed_enrollments_enrolled_by_fkey";
            columns: ["enrolled_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tajweed_enrollments_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
        ];
      };
      teacher_student_requests: {
        Row: {
          created_at: string;
          id: string;
          kind: Database["public"]["Enums"]["teacher_request_kind"];
          payload: NonNullable<Json>;
          rejection_reason: string | null;
          requested_by: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          status: Database["public"]["Enums"]["registration_status"];
          student_id: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          kind: Database["public"]["Enums"]["teacher_request_kind"];
          payload: NonNullable<Json>;
          rejection_reason?: string | null;
          requested_by?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["registration_status"];
          student_id?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["teacher_request_kind"];
          payload?: NonNullable<Json>;
          rejection_reason?: string | null;
          requested_by?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          status?: Database["public"]["Enums"]["registration_status"];
          student_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "teacher_student_requests_requested_by_fkey";
            columns: ["requested_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "teacher_student_requests_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "teacher_student_requests_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
        ];
      };
      teachers: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          phone: string | null;
        };
        Insert: {
          created_at?: string;
          id: string;
          is_active?: boolean;
          phone?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          phone?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "teachers_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      halaqa_overview: {
        Row: {
          created_at: string | null;
          id: string | null;
          name: string | null;
          notes: string | null;
          student_count: number | null;
          teachers: Json | null;
          whatsapp_url: string | null;
        };
        Insert: {
          created_at?: string | null;
          id?: string | null;
          name?: string | null;
          notes?: string | null;
          student_count?: never;
          teachers?: never;
          whatsapp_url?: string | null;
        };
        Update: {
          created_at?: string | null;
          id?: string | null;
          name?: string | null;
          notes?: string | null;
          student_count?: never;
          teachers?: never;
          whatsapp_url?: string | null;
        };
        Relationships: [];
      };
      supervisor_overview: {
        Row: {
          created_at: string | null;
          full_name: string | null;
          id: string | null;
          is_active: boolean | null;
          national_id: string | null;
          phone: string | null;
          stages: Database["public"]["Enums"]["study_stage"][] | null;
        };
        Relationships: [
          {
            foreignKeyName: "supervisors_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tajweed_course_overview: {
        Row: {
          created_at: string | null;
          days: number[] | null;
          end_date: string | null;
          end_time: string | null;
          id: string | null;
          level: Database["public"]["Enums"]["tajweed_level"] | null;
          location: string | null;
          name: string | null;
          notes: string | null;
          start_date: string | null;
          start_time: string | null;
          student_count: number | null;
          teachers: Json | null;
        };
        Insert: {
          created_at?: string | null;
          days?: number[] | null;
          end_date?: string | null;
          end_time?: string | null;
          id?: string | null;
          level?: Database["public"]["Enums"]["tajweed_level"] | null;
          location?: string | null;
          name?: string | null;
          notes?: string | null;
          start_date?: string | null;
          start_time?: string | null;
          student_count?: never;
          teachers?: never;
        };
        Update: {
          created_at?: string | null;
          days?: number[] | null;
          end_date?: string | null;
          end_time?: string | null;
          id?: string | null;
          level?: Database["public"]["Enums"]["tajweed_level"] | null;
          location?: string | null;
          name?: string | null;
          notes?: string | null;
          start_date?: string | null;
          start_time?: string | null;
          student_count?: never;
          teachers?: never;
        };
        Relationships: [];
      };
      teacher_overview: {
        Row: {
          created_at: string | null;
          full_name: string | null;
          halaqat: Json | null;
          id: string | null;
          is_active: boolean | null;
          national_id: string | null;
          phone: string | null;
          student_count: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "teachers_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      admin_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json };
      approve_registration: { Args: { p_halaqa_id?: string; p_request_id: string }; Returns: string };
      approve_student_edit: { Args: { p_request_id: string }; Returns: undefined };
      approve_tajweed_request: { Args: { p_request_id: string }; Returns: string };
      approve_teacher_request: { Args: { p_request_id: string }; Returns: string };
      exam_tajweed_courses: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          name: string;
        }[];
      };
      my_center_attendance: {
        Args: Record<PropertyKey, never>;
        Returns: {
          activity: string;
          attendance_date: string;
          scope_name: string;
          sheet_id: string;
          status: Database["public"]["Enums"]["center_attendance_status"];
        }[];
      };
      my_tajweed_courses: { Args: Record<PropertyKey, never>; Returns: Json };
      record_tajweed_attendance: {
        Args: { p_course_id: string; p_entries: Json; p_session_date: string };
        Returns: number;
      };
      save_center_attendance: {
        Args: {
          p_activity: string;
          p_completed: boolean;
          p_date: string;
          p_entries: Json;
          p_halaqa_id: string;
          p_kind: string;
          p_revision: number;
        };
        Returns: string;
      };
      save_halaqa: {
        Args: { p_id?: string; p_name: string; p_notes: string; p_teacher_ids: string[]; p_whatsapp_url?: string };
        Returns: string;
      };
      save_tajweed_course: {
        Args: {
          p_days: number[];
          p_end_date: string;
          p_end_time: string;
          p_id?: string;
          p_level: Database["public"]["Enums"]["tajweed_level"];
          p_location: string;
          p_name: string;
          p_notes: string;
          p_start_date: string;
          p_start_time: string;
          p_teacher_ids: string[];
        };
        Returns: string;
      };
      set_tajweed_enrollments: {
        Args: { p_add?: string[]; p_course_id: string; p_remove?: string[] };
        Returns: undefined;
      };
      set_teacher_halaqat: { Args: { p_halaqa_ids: string[]; p_teacher_id: string }; Returns: undefined };
      tajweed_course_roster: {
        Args: { p_course_id: string };
        Returns: {
          absent: number;
          enrolled_at: string;
          excused: number;
          full_name: string;
          guardian_name: string;
          guardian_phone: string;
          halaqa_name: string;
          national_id: string;
          present: number;
          stage: Database["public"]["Enums"]["study_stage"];
          student_id: string;
        }[];
      };
    };
    Enums: {
      app_role: "admin" | "teacher" | "student" | "supervisor";
      attendance_status: "present" | "absent" | "excused";
      center_attendance_status: "present" | "absent" | "late" | "excused";
      exam_grade: "excellent" | "very_good" | "good" | "acceptable";
      exam_scope: "juz" | "tajweed" | "general";
      exam_status: "requested" | "candidate" | "passed" | "failed" | "rejected";
      registration_status: "pending" | "approved" | "rejected";
      sponsorship_status: "none" | "candidate" | "sponsored";
      study_stage: "primary" | "preparatory" | "secondary" | "dropped_out";
      tajweed_level: "beginner" | "intermediate" | "advanced";
      tajweed_request_kind: "update_course" | "remove_student";
      teacher_request_kind: "create" | "update";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "teacher", "student", "supervisor"],
      attendance_status: ["present", "absent", "excused"],
      center_attendance_status: ["present", "absent", "late", "excused"],
      exam_grade: ["excellent", "very_good", "good", "acceptable"],
      exam_scope: ["juz", "tajweed", "general"],
      exam_status: ["requested", "candidate", "passed", "failed", "rejected"],
      registration_status: ["pending", "approved", "rejected"],
      sponsorship_status: ["none", "candidate", "sponsored"],
      study_stage: ["primary", "preparatory", "secondary", "dropped_out"],
      tajweed_level: ["beginner", "intermediate", "advanced"],
      tajweed_request_kind: ["update_course", "remove_student"],
      teacher_request_kind: ["create", "update"],
    },
  },
} as const;
