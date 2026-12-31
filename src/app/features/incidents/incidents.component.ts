import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-incidents',
  styles: `
    .panel {
      background-color: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: var(--radius-lg);
      padding: 20px;
    }

    .panel-title {
      margin: 0 0 6px;
      font-size: 14px;
      font-weight: 600;
    }

    .panel-text {
      margin: 0;
      font-size: 13px;
      color: var(--text-secondary);
    }

    .meta-row {
      margin-top: 14px;
      padding-top: 14px;
      border-top: 1px solid var(--border-hairline);
      font-size: 12px;
      color: var(--text-secondary);
      display: flex;
      gap: 16px;
      flex-wrap: wrap;
    }
  `,
  template: `
    <section class="panel">
      <h2 class="panel-title">Incident Board</h2>
      <p class="panel-text">
        Authentication and role resolution are active. The live incident queue, filters, and creation modal are added in Milestone 4.
      </p>
      <div class="meta-row mono-tabular">
        <span>ROLE: {{ (auth.userRole() ?? 'reporter').toUpperCase() }}</span>
        <span>CAN_MANAGE: {{ auth.canManageIncidents() ? 'TRUE' : 'FALSE' }}</span>
      </div>
    </section>
  `,
})
export class IncidentsComponent {
  readonly auth = inject(AuthService);
}