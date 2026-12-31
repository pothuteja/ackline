import { Component, input } from '@angular/core';

@Component({
  selector: 'app-brand-mark',
  styles: `
    .brand-lockup {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: var(--text-primary);
      user-select: none;
    }

    .brand-wordmark {
      font-size: 15px;
      font-weight: 600;
      letter-spacing: -0.02em;
      line-height: 1;
    }
  `,
  template: `
    <span class="brand-lockup">
      <svg
        [attr.width]="size()"
        [attr.height]="size()"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <rect x="0.5" y="0.5" width="31" height="31" rx="6.5" fill="#111827" stroke="#374151" />
        <path
          d="M6 19.5h8l3.5 3.5L25.5 9.5"
          stroke="#F9FAFB"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      @if (showText()) {
        <span class="brand-wordmark">Ackline</span>
      }
    </span>
  `,
})
export class BrandMarkComponent {
  readonly size = input<number>(22);
  readonly showText = input<boolean>(true);
}