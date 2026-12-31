import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-sla-policies',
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
  `,
  template: `
    <section class="panel">
      <h2 class="panel-title">SLA Policies</h2>
      <p class="panel-text">
        @if (auth.isAdmin()) {
          Admin access verified. Editing controls for P1, P2, and P3 response targets will be added here in Milestone 6.
        } @else {
          Read-only access. Only admins can modify SLA target thresholds (enforced by PostgreSQL RLS).
        }
      </p>
    </section>
  `,
})
export class SlaPoliciesComponent {
  readonly auth = inject(AuthService);
}