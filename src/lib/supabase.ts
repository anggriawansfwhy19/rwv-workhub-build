import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
export type ProfileRow = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "user";
  active: boolean;
  created_at: string;
};
export type TaskRow = {
  id: string;
  title: string;
  description: string;
  deadline: string;
  priority: string;
  status: "Berjalan" | "Menunggu Review" | "Revisi" | "Disetujui" | "Ditolak";
  creator_id: string;
  assignee_id: string;
  assignee_name: string;
  created_at: string;
  submission_note: string;
  submissions: Json;
  comments: Json;
  history: Json;
};
export type NotificationRow = {
  id: string;
  recipient_id: string;
  actor_id: string;
  actor_name: string;
  task_id: string;
  message: string;
  type: "assigned" | "submitted" | "comment" | "revision" | "approved" | "rejected" | "status";
  created_at: string;
  read: boolean;
};
type Table<Row> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};
type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow>;
      tasks: Table<TaskRow>;
      notifications: Table<NotificationRow>;
    };
    Views: Record<string, never>;
    Functions: {
      get_my_profile: { Args: Record<string, never>; Returns: ProfileRow };
      create_task: {
        Args: { p_title: string; p_description: string; p_deadline: string; p_priority: string; p_assignee_id: string };
        Returns: TaskRow;
      };
      submit_task: { Args: { p_task_id: string; p_note: string; p_files: Json }; Returns: TaskRow };
      review_task: { Args: { p_task_id: string; p_status: TaskRow["status"]; p_note: string }; Returns: TaskRow };
      add_task_comment: { Args: { p_task_id: string; p_text: string }; Returns: TaskRow };
      set_user_active: { Args: { p_user_id: string; p_active: boolean }; Returns: undefined };
      mark_notifications_read: { Args: Record<string, never>; Returns: undefined };
      mark_notification_read: { Args: { p_notification_id: string }; Returns: undefined };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

let client: SupabaseClient<Database> | null = null;

export function getSupabaseClient(): SupabaseClient<Database> | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) return null;
  client ??= createClient<Database>(url, publishableKey, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true },
  });
  return client;
}
