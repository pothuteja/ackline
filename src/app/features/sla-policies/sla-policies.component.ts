import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { SupabaseService } from '../../core/supabase/supabase.service';
import { IncidentSeverity, SlaPolicy } from '../../shared/models/ackline.models';

interface EditablePolicy extends SlaPolicy {
  saving?: boolean;
  saved?: boolean;
}

@Component({
  selector: 'app-sla-policies',
  imports: [DatePipe, FormsModule],
  styles: `
    .page-stack {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .banner {
      padding: 12px 16px;
      border-radius: var(--radius-md);
      font-size: 13px;
      border: 1px solid var(--border-hairline);
      background-color: var(--bg-surface);
      color: var(--text-secondary);
    }

    .banner.error {
      color: var(--status-critical);
      background-color: var(--status-critical-bg);
      border-color: #fecaca;
    }

    .table-panel {
      background-color: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: var(--radius-lg);
      overflow: hidden;
    }

    .table-scroll {
      overflow-x: auto;
    }

    .policy-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 13px;
    }

    .policy-table th {
      padding: 10px 16px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text-secondary);
      background-color: var(--bg-canvas);
      border-bottom: 1px solid var(--border-hairline);
      white-space: nowrap;
    }

    .policy-table td {
      padding: 14px 16px;
      border-bottom: 1px solid var(--border-hairline);
      vertical-align: middle;
    }

    .policy-table tbody tr:last-child td {
      border-bottom: none;
    }

    .sev-badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 600;
      padding: 2px 6px;
      border-radius: var(--radius-sm);
      border: 1px solid transparent;
      margin-right: 8px;
    }

    .sev-badge[data-sev='p1'] {
      color: var(--status-critical);
      background-color: var(--status-critical-bg);
      border-color: #fecaca;
    }

    .sev-badge[data-sev='p2'] {
      color: var(--status-warning);
      background-color: var(--status-warning-bg);
      border-color: #fde68a;
    }

    .sev-badge[data-sev='p3'] {
      color: var(--status-neutral);
      background-color: var(--status-neutral-bg);
      border-color: var(--border-hairline);
    }

    .num-input {
      width: 96px;
      height: 32px;
      padding: 0 8px;
      font-family: var(--font-mono);
      font-size: 13px;
      color: var(--text-primary);
      background-color: var(--bg-surface);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-md);
      outline: none;
    }

    .num-input:focus {
      border-color: var(--accent-primary);
      box-shadow: 0 0 0 2px rgba(29, 78, 216, 0.14);
    }

    .num-input:disabled {
      background-color: var(--bg-subtle);
      color: var(--text-secondary);
      border-color: var(--border-hairline);
      cursor: not-allowed;
    }

    .unit {
      margin-left: 6px;
      font-size: 12px;
      color: var(--text-secondary);
    }

    .save-btn {
      height: 32px;
      padding: 0 12px;
      border: 1px solid var(--accent-primary);
      border-radius: var(--radius-md);
      background-color: var(--accent-primary);
      color: #ffffff;
      font-family: var(--font-sans);
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
    }

    .save-btn:hover:not(:disabled) {
      background-color: var(--accent-hover);
    }

    .save-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .saved-tag {
      margin-left: 8px;
      font-size: 12px;
      font-weight: 500;
      color: var(--status-success);
    }

    .empty-state {
      padding: 36px 20px;
      text-align: center;
      color: var(--text-secondary);
      font-size: 13px;
    }
  `,
  template: `
    <div class="page-stack">
      <div class="banner">
        @if (auth.isAdmin()) {
          Changes to resolution targets apply immediately to all newly created incidents.
        } @else {
          Read-only view. Only workspace admins can modify SLA thresholds (enforced by PostgreSQL RLS).
        }
      </div>

      @if (errorMessage(); as error) {
        <div class="banner error" role="alert">{{ error }}</div>
      }

      <section class="table-panel">
        @if (loading()) {
          <div class="empty-state">Loading SLA policies...</div>
        } @else {
          <div class="table-scroll">
            <table class="policy-table">
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Response Target</th>
                  <th>Resolution Target</th>
                  <th>Last Updated</th>
                  @if (auth.isAdmin()) {
                    <th>Action</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (policy of policies(); track policy.severity) {
                  <tr>
                    <td>
                      <span class="sev-badge mono-tabular" [attr.data-sev]="policy.severity">
                        {{ policy.severity.toUpperCase() }}
                      </span>
                      <strong>{{ policy.label }}</strong>
                    </td>
                    <td>
                      <input
                        type="number"
                        min="1"
                        class="num-input mono-tabular"
                        [(ngModel)]="policy.response_target_minutes"
                        [disabled]="!auth.isAdmin() || !!policy.saving"
                      />
                      <span class="unit">min</span>
                    </td>
                    <td>
                      <input
                        type="number"
                        min="1"
                        class="num-input mono-tabular"
                        [(ngModel)]="policy.resolution_target_minutes"
                        [disabled]="!auth.isAdmin() || !!policy.saving"
                      />
                      <span class="unit">min</span>
                    </td>
                    <td class="mono-tabular">
                      {{ policy.updated_at | date: 'MMM d, HH:mm' }}
                    </td>
                    @if (auth.isAdmin()) {
                      <td>
                        <button
                          type="button"
                          class="save-btn"
                          [disabled]="!!policy.saving"
                          (click)="savePolicy(policy)"
                        >
                          {{ policy.saving ? 'Saving...' : 'Save' }}
                        </button>
                        @if (policy.saved) {
                          <span class="saved-tag">Saved</span>
                        }
                      </td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </div>
  `,
})
export class SlaPoliciesComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly supabase = inject(SupabaseService).client;

  readonly policies = signal<EditablePolicy[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.loadPolicies();
  }

  async loadPolicies(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);

    const { data, error } = await this.supabase
      .from('sla_policies')
      .select('severity, label, response_target_minutes, resolution_target_minutes, updated_at')
      .order('resolution_target_minutes', { ascending: true });

    if (error) {
      this.errorMessage.set(error.message);
    } else {
      this.policies.set((data ?? []) as EditablePolicy[]);
    }

    this.loading.set(false);
  }

  async savePolicy(policy: EditablePolicy): Promise<void> {
    if (policy.response_target_minutes < 1 || policy.resolution_target_minutes < 1) {
      this.errorMessage.set('Target minutes must be at least 1.');
      return;
    }

    this.errorMessage.set(null);
    this.patchLocal(policy.severity, { saving: true, saved: false });

    const nowIso = new Date().toISOString();
    const { error } = await this.supabase
      .from('sla_policies')
      .update({
        response_target_minutes: Math.floor(policy.response_target_minutes),
        resolution_target_minutes: Math.floor(policy.resolution_target_minutes),
        updated_at: nowIso,
      })
      .eq('severity', policy.severity);

    if (error) {
      this.errorMessage.set(error.message);
      this.patchLocal(policy.severity, { saving: false });
      return;
    }

    this.patchLocal(policy.severity, {
      saving: false,
      saved: true,
      updated_at: nowIso,
    });
  }

  private patchLocal(
    severity: IncidentSeverity,
    patch: Partial<EditablePolicy>
  ): void {
    this.policies.update((list) =>
      list.map((item) => (item.severity === severity ? { ...item, ...patch } : item))
    );
  }
}