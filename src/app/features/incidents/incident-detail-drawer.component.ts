import { DatePipe } from '@angular/common';
import {
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RealtimeChannel } from '@supabase/supabase-js';
import { AuthService } from '../../core/auth/auth.service';
import { SupabaseService } from '../../core/supabase/supabase.service';
import {
  Incident,
  IncidentComment,
  IncidentStatus,
  UserProfile,
} from '../../shared/models/ackline.models';
import { IconComponent } from '../../shared/ui/icon.component';
import { IncidentService } from './incident.service';

@Component({
  selector: 'app-incident-detail-drawer',
  imports: [DatePipe, FormsModule, IconComponent],
  styles: `
    .drawer-backdrop {
      position: fixed;
      inset: 0;
      z-index: 50;
      background-color: rgba(17, 24, 39, 0.35);
      display: flex;
      justify-content: flex-end;
    }

    .drawer-panel {
      width: 100%;
      max-width: 520px;
      height: 100%;
      background-color: var(--bg-surface);
      border-left: 1px solid var(--border-hairline);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .drawer-header {
      padding: 16px 20px;
      border-bottom: 1px solid var(--border-hairline);
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }

    .header-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
    }

    .inc-key {
      font-size: 12px;
      font-weight: 600;
      color: var(--text-secondary);
    }

    .sev-badge {
      font-size: 11px;
      font-weight: 600;
      padding: 2px 6px;
      border-radius: var(--radius-sm);
      border: 1px solid transparent;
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

    .drawer-title {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      line-height: 1.35;
      color: var(--text-primary);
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

    .drawer-body {
      flex: 1;
      overflow-y: auto;
      padding: 18px 20px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .alert-error {
      font-size: 13px;
      padding: 10px 12px;
      border-radius: var(--radius-md);
      color: var(--status-critical);
      background-color: var(--status-critical-bg);
      border: 1px solid #fecaca;
    }

    .controls-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      padding: 14px;
      background-color: var(--bg-canvas);
      border: 1px solid var(--border-hairline);
      border-radius: var(--radius-md);
    }

    .control-field {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .control-field label {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text-secondary);
    }

    .control-field select {
      height: 34px;
      padding: 0 8px;
      font-family: var(--font-sans);
      font-size: 13px;
      color: var(--text-primary);
      background-color: var(--bg-surface);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-md);
      outline: none;
    }

    .control-field select:disabled {
      background-color: var(--bg-subtle);
      color: var(--text-secondary);
      cursor: not-allowed;
    }

    .section-label {
      margin: 0 0 8px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text-secondary);
    }

    .description-box {
      margin: 0;
      font-size: 13px;
      color: var(--text-primary);
      white-space: pre-wrap;
      line-height: 1.55;
    }

    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      font-size: 12px;
      color: var(--text-secondary);
      padding-top: 12px;
      border-top: 1px solid var(--border-hairline);
    }

    .meta-item strong {
      display: block;
      color: var(--text-primary);
      font-weight: 500;
      margin-top: 2px;
    }

    .timeline {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .comment-card {
      padding: 10px 12px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-hairline);
      background-color: var(--bg-surface);
    }

    .comment-card.system-event {
      background-color: var(--bg-canvas);
      border-style: dashed;
    }

    .comment-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 4px;
      font-size: 12px;
    }

    .comment-author {
      font-weight: 600;
      color: var(--text-primary);
    }

    .comment-time {
      color: var(--text-muted);
      font-size: 11px;
    }

    .comment-body {
      margin: 0;
      font-size: 13px;
      color: var(--text-primary);
      white-space: pre-wrap;
    }

    .empty-timeline {
      font-size: 13px;
      color: var(--text-secondary);
      margin: 0;
    }

    .drawer-footer {
      padding: 14px 20px;
      border-top: 1px solid var(--border-hairline);
      background-color: var(--bg-canvas);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .comment-form {
      display: flex;
      gap: 8px;
    }

    .comment-input {
      flex: 1;
      height: 36px;
      padding: 0 10px;
      font-family: var(--font-sans);
      font-size: 13px;
      color: var(--text-primary);
      background-color: var(--bg-surface);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-md);
      outline: none;
    }

    .comment-input:focus {
      border-color: var(--accent-primary);
      box-shadow: 0 0 0 2px rgba(29, 78, 216, 0.14);
    }

    .primary-btn {
      height: 36px;
      padding: 0 14px;
      border: 1px solid var(--accent-primary);
      border-radius: var(--radius-md);
      background-color: var(--accent-primary);
      color: #ffffff;
      font-family: var(--font-sans);
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
    }

    .primary-btn:hover:not(:disabled) {
      background-color: var(--accent-hover);
    }

    .primary-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .danger-row {
      display: flex;
      justify-content: flex-end;
    }

    .danger-btn {
      border: none;
      background: transparent;
      color: var(--status-critical);
      font-family: var(--font-sans);
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      padding: 4px 6px;
      border-radius: var(--radius-sm);
    }

    .danger-btn:hover {
      background-color: var(--status-critical-bg);
    }
  `,
  template: `
    <div class="drawer-backdrop" (click)="close.emit()">
      <aside
        class="drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Incident details"
        (click)="$event.stopPropagation()"
      >
        <header class="drawer-header">
          <div>
            <div class="header-meta">
              <span class="inc-key mono-tabular">{{ incident().incident_key }}</span>
              <span class="sev-badge mono-tabular" [attr.data-sev]="incident().severity">
                {{ incident().severity.toUpperCase() }}
              </span>
              <span class="inc-key mono-tabular">{{ incident().service_name }}</span>
            </div>
            <h2 class="drawer-title">{{ incident().title }}</h2>
          </div>

          <button type="button" class="close-btn" aria-label="Close drawer" (click)="close.emit()">
            <app-icon name="x" [size]="18" />
          </button>
        </header>

        <div class="drawer-body">
          @if (errorMessage(); as error) {
            <div class="alert-error" role="alert">{{ error }}</div>
          }

          <section class="controls-grid">
            <div class="control-field">
              <label for="drawer-status">Status</label>
              <select
                id="drawer-status"
                [value]="incident().status"
                [disabled]="!auth.canManageIncidents() || saving()"
                (change)="onStatusChange($event)"
              >
                <option value="triage">Triage</option>
                <option value="investigating">Investigating</option>
                <option value="fixing">Fixing</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>

            <div class="control-field">
              <label for="drawer-assignee">Assignee</label>
              <select
                id="drawer-assignee"
                [value]="incident().assignee_id ?? ''"
                [disabled]="!auth.canManageIncidents() || saving()"
                (change)="onAssigneeChange($event)"
              >
                <option value="">Unassigned</option>
                @for (member of teamMembers(); track member.id) {
                  <option [value]="member.id">{{ member.full_name }}</option>
                }
              </select>
            </div>
          </section>

          <section>
            <h3 class="section-label">Description</h3>
            <p class="description-box">
              {{ incident().description || 'No description provided.' }}
            </p>

            <div class="meta-grid">
              <div class="meta-item">
                Reporter
                <strong>{{ incident().reporter?.full_name ?? 'Unknown' }}</strong>
              </div>
              <div class="meta-item">
                SLA Deadline
                <strong class="mono-tabular">
                  {{ incident().sla_due_at | date: 'MMM d, HH:mm' }}
                </strong>
              </div>
            </div>
          </section>

          <section>
            <h3 class="section-label">Activity &amp; Audit Timeline</h3>
            @if (loadingComments()) {
              <p class="empty-timeline">Loading activity...</p>
            } @else if (comments().length === 0) {
              <p class="empty-timeline">No activity yet. Post the first update below.</p>
            } @else {
              <div class="timeline">
                @for (item of comments(); track item.id) {
                  <article
                    class="comment-card"
                    [class.system-event]="item.event_type !== 'comment'"
                  >
                    <div class="comment-header">
                      <span class="comment-author">
                        {{ item.author?.full_name ?? 'System' }}
                      </span>
                      <span class="comment-time mono-tabular">
                        {{ item.created_at | date: 'MMM d, HH:mm' }}
                      </span>
                    </div>
                    <p class="comment-body">{{ item.body }}</p>
                  </article>
                }
              </div>
            }
          </section>
        </div>

        <footer class="drawer-footer">
          <form class="comment-form" (ngSubmit)="submitComment()">
            <input
              type="text"
              class="comment-input"
              name="commentBody"
              [(ngModel)]="commentDraft"
              placeholder="Add an investigation update or note..."
              [disabled]="postingComment()"
            />
            <button
              type="submit"
              class="primary-btn"
              [disabled]="postingComment() || !commentDraft.trim()"
            >
              {{ postingComment() ? 'Posting...' : 'Post' }}
            </button>
          </form>

          @if (auth.isAdmin()) {
            <div class="danger-row">
              <button
                type="button"
                class="danger-btn"
                [disabled]="saving()"
                (click)="deleteCurrentIncident()"
              >
                Delete incident
              </button>
            </div>
          }
        </footer>
      </aside>
    </div>
  `,
})
export class IncidentDetailDrawerComponent {
  readonly auth = inject(AuthService);
  private readonly incidentService = inject(IncidentService);
  private readonly supabase = inject(SupabaseService).client;
  private readonly destroyRef = inject(DestroyRef);

  readonly incident = input.required<Incident>();
  readonly teamMembers = input<UserProfile[]>([]);

  readonly close = output<void>();
  readonly updated = output<Incident>();
  readonly deleted = output<string>();

  readonly comments = signal<IncidentComment[]>([]);
  readonly loadingComments = signal(true);
  readonly saving = signal(false);
  readonly postingComment = signal(false);
  readonly errorMessage = signal<string | null>(null);

  commentDraft = '';
  private commentChannel: RealtimeChannel | null = null;

  constructor() {
    effect(() => {
      const currentId = this.incident().id;
      void this.loadComments(currentId);
      this.subscribeToComments(currentId);
    });

    this.destroyRef.onDestroy(() => {
      if (this.commentChannel) {
        void this.supabase.removeChannel(this.commentChannel);
      }
    });
  }

  async onStatusChange(event: Event): Promise<void> {
    const nextStatus = (event.target as HTMLSelectElement).value as IncidentStatus;
    const current = this.incident();
    if (nextStatus === current.status) {
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);

    const { data, error } = await this.incidentService.updateIncident(current.id, {
      status: nextStatus,
    });

    if (error || !data) {
      this.errorMessage.set(error ?? 'Failed to update status.');
      this.saving.set(false);
      return;
    }

    this.updated.emit(data);

    const userId = this.auth.session()?.user.id;
    if (userId) {
      await this.incidentService.addComment(
        current.id,
        userId,
        `Changed status from ${current.status} to ${nextStatus}.`,
        'status_change'
      );
    }

    this.saving.set(false);
  }

  async onAssigneeChange(event: Event): Promise<void> {
    const nextAssigneeId = (event.target as HTMLSelectElement).value || null;
    const current = this.incident();
    if (nextAssigneeId === current.assignee_id) {
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);

    const { data, error } = await this.incidentService.updateIncident(current.id, {
      assignee_id: nextAssigneeId,
    });

    if (error || !data) {
      this.errorMessage.set(error ?? 'Failed to update assignee.');
      this.saving.set(false);
      return;
    }

    this.updated.emit(data);

    const userId = this.auth.session()?.user.id;
    if (userId) {
      const targetName =
        this.teamMembers().find((m) => m.id === nextAssigneeId)?.full_name ??
        'Unassigned';
      await this.incidentService.addComment(
        current.id,
        userId,
        `Assigned incident to ${targetName}.`,
        'assignment'
      );
    }

    this.saving.set(false);
  }

  async submitComment(): Promise<void> {
    const body = this.commentDraft.trim();
    const userId = this.auth.session()?.user.id;
    if (!body || !userId) {
      return;
    }

    this.postingComment.set(true);
    this.errorMessage.set(null);

    const { error } = await this.incidentService.addComment(
      this.incident().id,
      userId,
      body,
      'comment'
    );

    if (error) {
      this.errorMessage.set(error);
    } else {
      this.commentDraft = '';
      await this.loadComments(this.incident().id);
    }

    this.postingComment.set(false);
  }

  async deleteCurrentIncident(): Promise<void> {
    const current = this.incident();
    if (!confirm(`Delete ${current.incident_key}? This cannot be undone.`)) {
      return;
    }

    this.saving.set(true);
    const { error } = await this.incidentService.deleteIncident(current.id);
    if (error) {
      this.errorMessage.set(error);
      this.saving.set(false);
      return;
    }

    this.deleted.emit(current.id);
  }

  private async loadComments(incidentId: string): Promise<void> {
    this.loadingComments.set(true);
    const { data, error } = await this.incidentService.getComments(incidentId);
    if (!error) {
      this.comments.set(data);
    }
    this.loadingComments.set(false);
  }

  private subscribeToComments(incidentId: string): void {
    if (this.commentChannel) {
      void this.supabase.removeChannel(this.commentChannel);
    }

    this.commentChannel = this.supabase
      .channel(`comments-${incidentId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'incident_comments',
          filter: `incident_id=eq.${incidentId}`,
        },
        () => {
          void this.loadComments(incidentId);
        }
      )
      .subscribe();
  }
}