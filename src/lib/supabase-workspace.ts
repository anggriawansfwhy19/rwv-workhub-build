import type { DB, Notification, Task, TaskSubmission, User } from "@/lib/demo-store";
import type { Json, NotificationRow, ProfileRow, TaskRow } from "@/lib/supabase";

type Client = NonNullable<ReturnType<typeof import("@/lib/supabase").getSupabaseClient>>;

function jsonArray<T>(value: Json): T[] {
  return Array.isArray(value) ? value as T[] : [];
}

export function mapProfile(profile: ProfileRow): User {
  return {
    id: profile.id,
    name: profile.name,
    email: profile.email,
    role: profile.role,
    active: profile.active,
    createdAt: profile.created_at,
  };
}

export function mapTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    deadline: row.deadline,
    priority: row.priority,
    status: row.status,
    creatorId: row.creator_id,
    assigneeId: row.assignee_id,
    assigneeName: row.assignee_name,
    createdAt: row.created_at,
    submissionNote: row.submission_note,
    submissions: jsonArray<TaskSubmission>(row.submissions),
    comments: jsonArray(row.comments),
    history: jsonArray(row.history),
  };
}

export function mapNotification(row: NotificationRow): Notification {
  return {
    id: row.id,
    recipientId: row.recipient_id,
    actorId: row.actor_id,
    actorName: row.actor_name,
    taskId: row.task_id,
    message: row.message,
    type: row.type,
    createdAt: row.created_at,
    read: row.read,
  };
}

export async function fetchRemoteWorkspace(client: Client, currentUserId: string): Promise<Pick<DB, "users" | "tasks" | "notifications">> {
  const [profilesResult, tasksResult, notificationsResult] = await Promise.all([
    client.from("profiles").select("id,name,email,role,active,created_at").order("name"),
    client.from("tasks").select("*").order("created_at", { ascending: false }),
    client.from("notifications").select("*").eq("recipient_id", currentUserId).order("created_at", { ascending: false }),
  ]);
  if (profilesResult.error) throw profilesResult.error;
  if (tasksResult.error) throw tasksResult.error;
  if (notificationsResult.error) throw notificationsResult.error;
  return {
    users: profilesResult.data.map(mapProfile),
    tasks: tasksResult.data.map(mapTask),
    notifications: notificationsResult.data.map(mapNotification),
  };
}
