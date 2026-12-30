export type UserRole = 'admin' | 'agent' | 'reporter';
export type IncidentSeverity = 'p1' | 'p2' | 'p3';
export type IncidentStatus = 'triage' | 'investigating' | 'fixing' | 'resolved';
export type CommentEventType = 'comment' | 'status_change' | 'assignment';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  created_at: string;
}

export interface SlaPolicy {
  severity: IncidentSeverity;
  label: string;
  response_target_minutes: number;
  resolution_target_minutes: number;
  updated_at: string;
}

export interface Incident {
  id: string;
  incident_key: string;
  title: string;
  description: string;
  service_name: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  reporter_id: string;
  assignee_id: string | null;
  sla_due_at: string;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  reporter?: Pick<UserProfile, 'id' | 'full_name' | 'email'>;
  assignee?: Pick<UserProfile, 'id' | 'full_name' | 'email'> | null;
}

export interface IncidentComment {
  id: string;
  incident_id: string;
  author_id: string;
  body: string;
  event_type: CommentEventType;
  created_at: string;
  author?: Pick<UserProfile, 'id' | 'full_name' | 'role'>;
}