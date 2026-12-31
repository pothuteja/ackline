import { Injectable, inject } from '@angular/core';
import { SupabaseService } from '../../core/supabase/supabase.service';
import {
  CommentEventType,
  Incident,
  IncidentComment,
  IncidentSeverity,
  IncidentStatus,
  SlaPolicy,
  UserProfile,
} from '../../shared/models/ackline.models';

export interface CreateIncidentInput {
  title: string;
  description: string;
  service_name: string;
  severity: IncidentSeverity;
  reporter_id: string;
  resolutionTargetMinutes: number;
}

const INCIDENT_SELECT = `
  id,
  incident_key,
  title,
  description,
  service_name,
  severity,
  status,
  reporter_id,
  assignee_id,
  sla_due_at,
  resolved_at,
  created_at,
  updated_at,
  reporter:profiles!reporter_id(id, full_name, email),
  assignee:profiles!assignee_id(id, full_name, email)
`;

const COMMENT_SELECT = `
  id,
  incident_id,
  author_id,
  body,
  event_type,
  created_at,
  author:profiles!author_id(id, full_name, role)
`;

@Injectable({
  providedIn: 'root',
})
export class IncidentService {
  private readonly supabase = inject(SupabaseService).client;

  async getIncidents(): Promise<{ data: Incident[]; error: string | null }> {
    const { data, error } = await this.supabase
      .from('incidents')
      .select(INCIDENT_SELECT)
      .order('created_at', { ascending: false });

    if (error) {
      return { data: [], error: error.message };
    }

    return { data: (data ?? []) as unknown as Incident[], error: null };
  }

  async getIncidentById(
    id: string
  ): Promise<{ data: Incident | null; error: string | null }> {
    const { data, error } = await this.supabase
      .from('incidents')
      .select(INCIDENT_SELECT)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      return { data: null, error: error.message };
    }

    return { data: (data as unknown as Incident) ?? null, error: null };
  }

  async getSlaPolicies(): Promise<{ data: SlaPolicy[]; error: string | null }> {
    const { data, error } = await this.supabase
      .from('sla_policies')
      .select('severity, label, response_target_minutes, resolution_target_minutes, updated_at')
      .order('resolution_target_minutes', { ascending: true });

    if (error) {
      return { data: [], error: error.message };
    }

    return { data: (data ?? []) as SlaPolicy[], error: null };
  }

  async getTeamMembers(): Promise<{ data: UserProfile[]; error: string | null }> {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('id, email, full_name, role, created_at')
      .order('full_name', { ascending: true });

    if (error) {
      return { data: [], error: error.message };
    }

    return { data: (data ?? []) as UserProfile[], error: null };
  }

  async createIncident(
    input: CreateIncidentInput
  ): Promise<{ data: Incident | null; error: string | null }> {
    const slaDueAt = new Date(
      Date.now() + input.resolutionTargetMinutes * 60_000
    ).toISOString();

    const { data, error } = await this.supabase
      .from('incidents')
      .insert({
        title: input.title.trim(),
        description: input.description.trim(),
        service_name: input.service_name.trim() || 'core-api',
        severity: input.severity,
        reporter_id: input.reporter_id,
        sla_due_at: slaDueAt,
      })
      .select(INCIDENT_SELECT)
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    return { data: data as unknown as Incident, error: null };
  }

  async updateIncident(
    id: string,
    patch: { status?: IncidentStatus; assignee_id?: string | null }
  ): Promise<{ data: Incident | null; error: string | null }> {
    const payload: Record<string, unknown> = { ...patch };

    if (patch.status !== undefined) {
      payload['resolved_at'] =
        patch.status === 'resolved' ? new Date().toISOString() : null;
    }

    const { data, error } = await this.supabase
      .from('incidents')
      .update(payload)
      .eq('id', id)
      .select(INCIDENT_SELECT)
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    return { data: data as unknown as Incident, error: null };
  }

  async deleteIncident(id: string): Promise<{ error: string | null }> {
    const { error } = await this.supabase.from('incidents').delete().eq('id', id);
    return { error: error ? error.message : null };
  }

  async getComments(
    incidentId: string
  ): Promise<{ data: IncidentComment[]; error: string | null }> {
    const { data, error } = await this.supabase
      .from('incident_comments')
      .select(COMMENT_SELECT)
      .eq('incident_id', incidentId)
      .order('created_at', { ascending: true });

    if (error) {
      return { data: [], error: error.message };
    }

    return { data: (data ?? []) as unknown as IncidentComment[], error: null };
  }

  async addComment(
    incidentId: string,
    authorId: string,
    body: string,
    eventType: CommentEventType = 'comment'
  ): Promise<{ data: IncidentComment | null; error: string | null }> {
    const { data, error } = await this.supabase
      .from('incident_comments')
      .insert({
        incident_id: incidentId,
        author_id: authorId,
        body: body.trim(),
        event_type: eventType,
      })
      .select(COMMENT_SELECT)
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    return { data: data as unknown as IncidentComment, error: null };
  }
}