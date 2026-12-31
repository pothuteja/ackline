import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  Incident,
  IncidentSeverity,
  IncidentStatus,
  SlaPolicy,
} from '../../shared/models/ackline.models';
import { IconComponent } from '../../shared/ui/icon.component';
import { CreateIncidentModalComponent } from './create-incident-modal.component';
import { IncidentService } from './incident.service';

@Component({
  selector: 'app-incidents',
  imports: [IconComponent, CreateIncidentModalComponent],
  templateUrl: './incidents.component.html',
  styleUrl: './incidents.component.css',
})
export class IncidentsComponent implements OnInit {
  private readonly incidentService = inject(IncidentService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly incidents = signal<Incident[]>([]);
  readonly policies = signal<SlaPolicy[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly createModalOpen = signal(false);

  // URL-synced filters
  readonly searchQuery = signal('');
  readonly statusFilter = signal<IncidentStatus | 'all'>('all');
  readonly severityFilter = signal<IncidentSeverity | 'all'>('all');

  // Ticking clock for live SLA countdowns
  readonly nowMs = signal(Date.now());

  // KPI metrics
  readonly openCount = computed(
    () => this.incidents().filter((i) => i.status !== 'resolved').length
  );
  readonly p1OpenCount = computed(
    () =>
      this.incidents().filter(
        (i) => i.status !== 'resolved' && i.severity === 'p1'
      ).length
  );
  readonly breachedCount = computed(() => {
    const now = this.nowMs();
    return this.incidents().filter(
      (i) => i.status !== 'resolved' && new Date(i.sla_due_at).getTime() < now
    ).length;
  });
  readonly resolvedCount = computed(
    () => this.incidents().filter((i) => i.status === 'resolved').length
  );

  // Filtered list
  readonly filteredIncidents = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const status = this.statusFilter();
    const severity = this.severityFilter();

    return this.incidents().filter((item) => {
      if (status !== 'all' && item.status !== status) {
        return false;
      }
      if (severity !== 'all' && item.severity !== severity) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        item.incident_key.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.service_name.toLowerCase().includes(q)
      );
    });
  });

  constructor() {
    const timer = setInterval(() => this.nowMs.set(Date.now()), 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  async ngOnInit(): Promise<void> {
    const params = this.route.snapshot.queryParamMap;
    this.searchQuery.set(params.get('q') ?? '');

    const status = params.get('status');
    if (status === 'triage' || status === 'investigating' || status === 'fixing' || status === 'resolved') {
      this.statusFilter.set(status);
    }

    const severity = params.get('severity');
    if (severity === 'p1' || severity === 'p2' || severity === 'p3') {
      this.severityFilter.set(severity);
    }

    await this.loadData();
  }

  async loadData(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);

    const [incidentsRes, policiesRes] = await Promise.all([
      this.incidentService.getIncidents(),
      this.incidentService.getSlaPolicies(),
    ]);

    if (incidentsRes.error) {
      this.errorMessage.set(incidentsRes.error);
    } else {
      this.incidents.set(incidentsRes.data);
    }

    if (!policiesRes.error) {
      this.policies.set(policiesRes.data);
    }

    this.loading.set(false);
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);
    this.syncUrlParams();
  }

  onStatusChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as IncidentStatus | 'all';
    this.statusFilter.set(value);
    this.syncUrlParams();
  }

  onSeverityChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as IncidentSeverity | 'all';
    this.severityFilter.set(value);
    this.syncUrlParams();
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.statusFilter.set('all');
    this.severityFilter.set('all');
    this.syncUrlParams();
  }

  onIncidentCreated(incident: Incident): void {
    this.incidents.update((list) => [incident, ...list]);
    this.createModalOpen.set(false);
  }

  getSlaState(incident: Incident): 'met' | 'breached' | 'warning' | 'ok' {
    if (incident.status === 'resolved') {
      return 'met';
    }
    const remainingMs = new Date(incident.sla_due_at).getTime() - this.nowMs();
    if (remainingMs < 0) {
      return 'breached';
    }
    if (remainingMs <= 30 * 60_000) {
      return 'warning';
    }
    return 'ok';
  }

  formatSlaCountdown(incident: Incident): string {
    if (incident.status === 'resolved') {
      return 'Resolved';
    }

    const diffMs = new Date(incident.sla_due_at).getTime() - this.nowMs();
    const absSeconds = Math.floor(Math.abs(diffMs) / 1000);
    const hours = Math.floor(absSeconds / 3600);
    const minutes = Math.floor((absSeconds % 3600) / 60);
    const seconds = absSeconds % 60;

    const formatted =
      hours > 0
        ? `${hours}h ${String(minutes).padStart(2, '0')}m`
        : `${minutes}m ${String(seconds).padStart(2, '0')}s`;

    return diffMs < 0 ? `-${formatted}` : formatted;
  }

  private syncUrlParams(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        q: this.searchQuery().trim() || null,
        status: this.statusFilter() === 'all' ? null : this.statusFilter(),
        severity: this.severityFilter() === 'all' ? null : this.severityFilter(),
      },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}