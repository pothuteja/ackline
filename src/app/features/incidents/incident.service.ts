import { Injectable, inject } from '@angular/core';
import { SupabaseService } from '../../core/supabase/supabase.service';
import {
  Incident,
  IncidentSeverity,
  SlaPolicy,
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
}