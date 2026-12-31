import { Component, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import {
  Incident,
  IncidentSeverity,
  SlaPolicy,
} from '../../shared/models/ackline.models';
import { IconComponent } from '../../shared/ui/icon.component';
import { IncidentService } from './incident.service';

@Component({
  selector: 'app-create-incident-modal',
  imports: [ReactiveFormsModule, IconComponent],
  styles: `
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 50;
      background-color: rgba(17, 24, 39, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }

    .modal-card {
      width: 100%;
      max-width: 500px;
      background-color: var(--bg-surface);
      border: 1px solid var(--border-hairline);
      border-radius: var(--radius-lg);
      overflow: hidden;
    }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 20px;
      border-bottom: 1px solid var(--border-hairline);
    }

    .modal-title {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
    }

    .close-btn {
      border: none;
      background: transparent;
      color: var(--text-secondary);
      padding: 4px;
      border-radius: var(--radius-sm);
      cursor: pointer;
    }

    .close-btn:hover {
      background-color: var(--bg-hover);
      color: var(--text-primary);
    }

    .modal-body {
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .field label {
      font-size: 13px;
      font-weight: 500;
      color: var(--text-primary);
    }

    .field input,
    .field select,
    .field textarea {
      width: 100%;
      font-family: var(--font-sans);
      font-size: 13px;
      color: var(--text-primary);
      background-color: var(--bg-surface);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-md);
      outline: none;
    }

    .field input,
    .field select {
      height: 36px;
      padding: 0 10px;
    }

    .field textarea {
      padding: 8px 10px;
      resize: vertical;
      min-height: 84px;
    }

    .field input:focus,
    .field select:focus,
    .field textarea:focus {
      border-color: var(--accent-primary);
      box-shadow: 0 0 0 2px rgba(29, 78, 216, 0.14);
    }

    .field-error {
      font-size: 12px;
      color: var(--status-critical);
    }

    .alert-error {
      font-size: 13px;
      padding: 10px 12px;
      border-radius: var(--radius-md);
      color: var(--status-critical);
      background-color: var(--status-critical-bg);
      border: 1px solid #fecaca;
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      padding: 12px 20px;
      border-top: 1px solid var(--border-hairline);
      background-color: var(--bg-canvas);
    }

    .btn-secondary,
    .btn-primary {
      height: 34px;
      padding: 0 14px;
      border-radius: var(--radius-md);
      font-family: var(--font-sans);
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
    }

    .btn-secondary {
      background-color: var(--bg-surface);
      color: var(--text-primary);
      border: 1px solid var(--border-strong);
    }

    .btn-secondary:hover {
      background-color: var(--bg-hover);
    }

    .btn-primary {
      background-color: var(--accent-primary);
      color: #ffffff;
      border: 1px solid var(--accent-primary);
    }

    .btn-primary:hover:not(:disabled) {
      background-color: var(--accent-hover);
    }

    .btn-primary:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }
  `,
  template: `
    <div class="modal-backdrop" (click)="close.emit()">
      <section
        class="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-incident-title"
        (click)="$event.stopPropagation()"
      >
        <div class="modal-header">
          <h2 id="create-incident-title" class="modal-title">Report Incident</h2>
          <button type="button" class="close-btn" aria-label="Close modal" (click)="close.emit()">
            <app-icon name="x" [size]="16" />
          </button>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="modal-body">
            @if (errorMessage(); as error) {
              <div class="alert-error" role="alert">{{ error }}</div>
            }

            <div class="field">
              <label for="inc-title">Title</label>
              <input
                id="inc-title"
                type="text"
                formControlName="title"
                placeholder="e.g., Checkout API returning 500 errors"
              />
              @if (form.controls.title.touched && form.controls.title.invalid) {
                <span class="field-error">Title must be at least 3 characters.</span>
              }
            </div>

            <div class="row-2">
              <div class="field">
                <label for="inc-service">Affected service</label>
                <input
                  id="inc-service"
                  type="text"
                  formControlName="service_name"
                  placeholder="e.g., billing-api"
                />
              </div>

              <div class="field">
                <label for="inc-severity">Severity</label>
                <select id="inc-severity" formControlName="severity">
                  <option value="p1">P1 — Critical</option>
                  <option value="p2">P2 — High</option>
                  <option value="p3">P3 — Normal</option>
                </select>
              </div>
            </div>

            <div class="field">
              <label for="inc-desc">Description</label>
              <textarea
                id="inc-desc"
                formControlName="description"
                placeholder="Describe impact, error symptoms, and affected region..."
              ></textarea>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-secondary" (click)="close.emit()">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="submitting()">
              {{ submitting() ? 'Creating...' : 'Create incident' }}
            </button>
          </div>
        </form>
      </section>
    </div>
  `,
})
export class CreateIncidentModalComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly incidentService = inject(IncidentService);

  readonly policies = input<SlaPolicy[]>([]);
  readonly close = output<void>();
  readonly created = output<Incident>();

  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    service_name: ['core-api', [Validators.required]],
    severity: ['p2' as IncidentSeverity, [Validators.required]],
    description: [''],
  });

  async submit(): Promise<void> {
    this.errorMessage.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const userId = this.auth.session()?.user.id;
    if (!userId) {
      this.errorMessage.set('Your session expired. Please sign in again.');
      return;
    }

    const { title, service_name, severity, description } = this.form.getRawValue();
    const policy = this.policies().find((p) => p.severity === severity);
    const defaultMinutes: Record<IncidentSeverity, number> = {
      p1: 60,
      p2: 240,
      p3: 1440,
    };

    this.submitting.set(true);
    try {
      const { data, error } = await this.incidentService.createIncident({
        title,
        description,
        service_name,
        severity,
        reporter_id: userId,
        resolutionTargetMinutes:
          policy?.resolution_target_minutes ?? defaultMinutes[severity],
      });

      if (error || !data) {
        this.errorMessage.set(error ?? 'Failed to create incident.');
        return;
      }

      this.created.emit(data);
    } finally {
      this.submitting.set(false);
    }
  }
}