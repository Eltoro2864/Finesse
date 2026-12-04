export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          allow_access_requests: boolean
          id: number
          updated_at: string
          welcome_message: string
        }
        ComputedFields: never
        Insert: {
          allow_access_requests?: boolean
          id?: number
          updated_at?: string
          welcome_message?: string
        }
        Update: {
          allow_access_requests?: boolean
          id?: number
          updated_at?: string
          welcome_message?: string
        }
        Relationships: []
      }
      buddies: {
        Row: {
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          addressee_id: string
          created_at?: string
          id?: string
          requester_id: string
          status?: string
        }
        Update: {
          addressee_id?: string
          created_at?: string
          id?: string
          requester_id?: string
          status?: string
        }
        Relationships: []
      }
      challenge_participants: {
        Row: {
          challenge_id: string
          joined_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          joined_at?: string
          user_id: string
        }
        Update: {
          challenge_id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_participants_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenge_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      challenges: {
        Row: {
          created_at: string
          description: string
          end_date: string
          exercise_id: string | null
          goal_type: string
          id: string
          is_active: boolean
          start_date: string
          target: number
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          end_date?: string
          exercise_id?: string | null
          goal_type?: string
          id?: string
          is_active?: boolean
          start_date?: string
          target?: number
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          end_date?: string
          exercise_id?: string | null
          goal_type?: string
          id?: string
          is_active?: boolean
          start_date?: string
          target?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenges_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          program_id: string
          started_on: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          program_id: string
          started_on?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          program_id?: string
          started_on?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      exercise_requests: {
        Row: {
          category: string
          created_at: string
          id: string
          name: string
          notes: string
          reviewed_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          name: string
          notes?: string
          reviewed_at?: string | null
          status?: string
          user_id?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          name?: string
          notes?: string
          reviewed_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      exercises: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          default_hold_seconds: number | null
          default_reps: number | null
          default_sets: number
          description: string
          easier_variation: string | null
          equipment: string
          form_tips: string[]
          id: string
          instructions: string[]
          name: string
          safety_notes: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          created_by?: string | null
          default_hold_seconds?: number | null
          default_reps?: number | null
          default_sets?: number
          description?: string
          easier_variation?: string | null
          equipment?: string
          form_tips?: string[]
          id?: string
          instructions?: string[]
          name: string
          safety_notes?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          default_hold_seconds?: number | null
          default_reps?: number | null
          default_sets?: number
          description?: string
          easier_variation?: string | null
          equipment?: string
          form_tips?: string[]
          id?: string
          instructions?: string[]
          name?: string
          safety_notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exercises_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          id: string
          invited_by: string | null
          note: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          id?: string
          invited_by?: string | null
          note?: string | null
          status?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          id?: string
          invited_by?: string | null
          note?: string | null
          status?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          challenge_reminders: boolean
          created_at: string
          display_name: string | null
          email: string
          id: string
          notifications_enabled: boolean
          quiet_mode: boolean
          reminder_time: string
          status: Database["public"]["Enums"]["account_status"]
          workout_days: number[]
        }
        ComputedFields: never
        Insert: {
          challenge_reminders?: boolean
          created_at?: string
          display_name?: string | null
          email: string
          id: string
          notifications_enabled?: boolean
          quiet_mode?: boolean
          reminder_time?: string
          status?: Database["public"]["Enums"]["account_status"]
          workout_days?: number[]
        }
        Update: {
          challenge_reminders?: boolean
          created_at?: string
          display_name?: string | null
          email?: string
          id?: string
          notifications_enabled?: boolean
          quiet_mode?: boolean
          reminder_time?: string
          status?: Database["public"]["Enums"]["account_status"]
          workout_days?: number[]
        }
        Relationships: []
      }
      program_sessions: {
        Row: {
          description: string
          est_minutes: number
          id: string
          name: string
          position: number
          program_id: string
          week: number
        }
        ComputedFields: never
        Insert: {
          description?: string
          est_minutes?: number
          id?: string
          name: string
          position?: number
          program_id: string
          week?: number
        }
        Update: {
          description?: string
          est_minutes?: number
          id?: string
          name?: string
          position?: number
          program_id?: string
          week?: number
        }
        Relationships: [
          {
            foreignKeyName: "program_sessions_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      programs: {
        Row: {
          created_at: string
          description: string
          goals: string
          id: string
          is_published: boolean
          is_sample: boolean
          name: string
          owner_id: string | null
          weeks: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          goals?: string
          id?: string
          is_published?: boolean
          is_sample?: boolean
          name: string
          owner_id?: string | null
          weeks?: number
        }
        Update: {
          created_at?: string
          description?: string
          goals?: string
          id?: string
          is_published?: boolean
          is_sample?: boolean
          name?: string
          owner_id?: string | null
          weeks?: number
        }
        Relationships: [
          {
            foreignKeyName: "programs_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rest_days: {
        Row: {
          day: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          user_id: string
        }
        Update: {
          day?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rest_days_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_sessions: {
        Row: {
          enrollment_id: string
          id: string
          scheduled_date: string | null
          session_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          enrollment_id: string
          id?: string
          scheduled_date?: string | null
          session_id: string
          status?: string
          user_id: string
        }
        Update: {
          enrollment_id?: string
          id?: string
          scheduled_date?: string | null
          session_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_sessions_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_sessions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "program_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      session_exercises: {
        Row: {
          exercise_id: string
          hold_seconds: number | null
          id: string
          notes: string | null
          position: number
          reps: number | null
          rest_seconds: number
          session_id: string
          sets: number
        }
        ComputedFields: never
        Insert: {
          exercise_id: string
          hold_seconds?: number | null
          id?: string
          notes?: string | null
          position?: number
          reps?: number | null
          rest_seconds?: number
          session_id: string
          sets?: number
        }
        Update: {
          exercise_id?: string
          hold_seconds?: number | null
          id?: string
          notes?: string | null
          position?: number
          reps?: number | null
          rest_seconds?: number
          session_id?: string
          sets?: number
        }
        Relationships: [
          {
            foreignKeyName: "session_exercises_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_exercises_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "program_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      set_logs: {
        Row: {
          created_at: string
          exercise_id: string | null
          exercise_name: string
          hold_seconds: number | null
          id: string
          log_id: string
          reps: number | null
          set_number: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exercise_id?: string | null
          exercise_name: string
          hold_seconds?: number | null
          id?: string
          log_id: string
          reps?: number | null
          set_number: number
          user_id: string
        }
        Update: {
          created_at?: string
          exercise_id?: string | null
          exercise_name?: string
          hold_seconds?: number | null
          id?: string
          log_id?: string
          reps?: number | null
          set_number?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "set_logs_exercise_id_fkey"
            columns: ["exercise_id"]
            isOneToOne: false
            referencedRelation: "exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "set_logs_log_id_fkey"
            columns: ["log_id"]
            isOneToOne: false
            referencedRelation: "workout_logs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "set_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      training_preferences: {
        Row: {
          completed_at: string
          equipment: string[]
          experience: string
          goal: string
          user_id: string
          workout_days: number[]
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          equipment: string[]
          experience: string
          goal: string
          user_id: string
          workout_days: number[]
        }
        Update: {
          completed_at?: string
          equipment?: string[]
          experience?: string
          goal?: string
          user_id?: string
          workout_days?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "training_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      workout_logs: {
        Row: {
          completed_at: string
          duration_seconds: number
          id: string
          program_id: string | null
          scheduled_session_id: string | null
          session_id: string | null
          session_name: string
          sets_completed: number
          sets_total: number
          skipped_exercises: number
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          duration_seconds?: number
          id?: string
          program_id?: string | null
          scheduled_session_id?: string | null
          session_id?: string | null
          session_name: string
          sets_completed?: number
          sets_total?: number
          skipped_exercises?: number
          started_at: string
          user_id: string
        }
        Update: {
          completed_at?: string
          duration_seconds?: number
          id?: string
          program_id?: string | null
          scheduled_session_id?: string | null
          session_id?: string | null
          session_name?: string
          sets_completed?: number
          sets_total?: number
          skipped_exercises?: number
          started_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_logs_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_logs_scheduled_session_id_fkey"
            columns: ["scheduled_session_id"]
            isOneToOne: false
            referencedRelation: "scheduled_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_logs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "program_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_buddy_request: { Args: { _id: string }; Returns: undefined }
      can_edit_program: { Args: { _pid: string }; Returns: boolean }
      can_read_program: { Args: { _pid: string }; Returns: boolean }
      can_register: { Args: { _email: string }; Returns: boolean }
      finish_workout: {
        Args: {
          _duration_seconds: number
          _id: string
          _scheduled_id: string
          _session_id: string
          _sets: Json
          _started_at: string
        }
        Returns: {
          completed_at: string
          duration_seconds: number
          id: string
          program_id: string | null
          scheduled_session_id: string | null
          session_id: string | null
          session_name: string
          sets_completed: number
          sets_total: number
          skipped_exercises: number
          started_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "workout_logs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_active: { Args: { _user_id: string }; Returns: boolean }
      is_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
      my_buddies: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          incoming: boolean
          link_id: string
          status: string
          workouts_this_week: number
        }[]
      }
      review_exercise_request: {
        Args: { _approve: boolean; _id: string }
        Returns: undefined
      }
      save_training_preferences: {
        Args: {
          _days: number[]
          _equipment: string[]
          _experience: string
          _goal: string
        }
        Returns: undefined
      }
      send_buddy_request: { Args: { _email: string }; Returns: undefined }
    }
    Enums: {
      account_status: "pending" | "active" | "deactivated"
      app_role: "owner" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      account_status: ["pending", "active", "deactivated"],
      app_role: ["owner", "user"],
    },
  },
} as const
