import { Component, input } from '@angular/core';

export type LineIconName =
  | 'journal'
  | 'habits'
  | 'states'
  | 'goals'
  | 'analytics'
  | 'graph'
  | 'search'
  | 'refresh'
  | 'plus'
  | 'edit'
  | 'trash'
  | 'close'
  | 'settings'
  | 'chevron-right'
  | 'chevron-left'
  | 'drag'
  | 'resize'
  | 'filter'
  | 'more'
  | 'check'
  | 'calendar'
  | 'board'
  | 'list'
  | 'flame'
  | 'panel-left'
  | 'panel-right'
  | 'keyboard'
  | 'book'
  | 'volume-on'
  | 'volume-off';

/**
 * Iconos minimalistas de trazado inspirados en `icon-sets.iconify.design/line-md`
 * (24x24, stroke 2, 100% offline-first sin CDN externo).
 */
@Component({
  selector: 'app-line-icon',
  standalone: true,
  styles: `
    @keyframes flameFlicker {
      0%, 100% {
        transform: scale(1, 1) skewX(0deg);
      }
      25% {
        transform: scale(0.96, 1.07) skewX(-2deg);
      }
      50% {
        transform: scale(1.04, 0.96) skewX(2deg);
      }
      75% {
        transform: scale(0.98, 1.04) skewX(-1deg);
      }
    }
    .flame-flicker {
      transform-origin: 50% 85%;
      animation: flameFlicker 1.6s ease-in-out infinite;
    }
    @media (prefers-reduced-motion: reduce) {
      .flame-flicker {
        animation: none;
      }
    }
  `,
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      [attr.stroke-width]="strokeWidth()"
      stroke-linecap="round"
      stroke-linejoin="round"
      [class.animate-spin]="spin()"
      [class.flame-flicker]="animated() && name() === 'flame'"
      class="shrink-0"
      aria-hidden="true"
    >
      @switch (name()) {
        @case ('journal') {
          <path
            d="M5 4a1 1 0 0 1 1-1h8l5 5v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4Z"
            [attr.fill]="filled() ? 'currentColor' : 'none'"
            [attr.fill-opacity]="filled() ? 0.2 : null"
          />
          <path d="M14 3v5h5" />
          <path d="M9 12h6" />
          <path d="M9 16h4" />
        }
        @case ('habits') {
          <circle
            cx="12"
            cy="12"
            r="9"
            [attr.fill]="filled() ? 'currentColor' : 'none'"
            [attr.fill-opacity]="filled() ? 0.2 : null"
          />
          <path d="M8.5 12.5l2.3 2.3L15.8 9.8" />
        }
        @case ('states') {
          <path
            d="M4 14a8 8 0 1 1 16 0"
            [attr.fill]="filled() ? 'currentColor' : 'none'"
            [attr.fill-opacity]="filled() ? 0.2 : null"
          />
          <path d="M12 14l3.5-3.5" />
          <path d="M6 18h12" />
        }
        @case ('goals') {
          <path d="M5 21V4" />
          <path
            d="M5 5h12l-2 4.5 2 4.5H5"
            [attr.fill]="filled() ? 'currentColor' : 'none'"
            [attr.fill-opacity]="filled() ? 0.24 : null"
          />
        }
        @case ('analytics') {
          <path d="M4 19h16" />
          @if (filled()) {
            <rect x="6" y="11" width="2.4" height="5.5" rx="0.8" fill="currentColor" stroke="none" />
            <rect x="10.8" y="6.5" width="2.4" height="10" rx="0.8" fill="currentColor" stroke="none" />
            <rect x="15.6" y="9" width="2.4" height="7.5" rx="0.8" fill="currentColor" stroke="none" />
          } @else {
            <path d="M7 16v-4" />
            <path d="M12 16V7" />
            <path d="M17 16v-6" />
          }
        }
        @case ('graph') {
          <circle cx="6" cy="18" r="2.5" />
          <circle cx="18" cy="16" r="2.5" />
          <circle cx="11" cy="6" r="2.5" />
          <path d="M8 16l2.2-7.6" />
          <path d="M13 8l3.5 5.8" />
          <path d="M8.5 17.5l7-1" />
        }
        @case ('search') {
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4 4" />
        }
        @case ('refresh') {
          <path d="M20 12a8 8 0 1 1-2.3-5.7" />
          <path d="M20 4v4.5h-4.5" />
        }
        @case ('plus') {
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        }
        @case ('edit') {
          <path d="M4 20h4l10.5-10.5a2 2 0 0 0-2.8-2.8L5 17.2V20Z" />
          <path d="M14 6.5l3.5 3.5" />
        }
        @case ('trash') {
          <path d="M5 7h14" />
          <path d="M9 7V4.5h6V7" />
          <path d="M7 7l1 12.5a1 1 0 0 0 1 .9h6a1 1 0 0 0 1-.9L17 7" />
        }
        @case ('close') {
          <path d="M6 6l12 12" />
          <path d="M18 6l-12 12" />
        }
        @case ('settings') {
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.2.6.8 1 1.5 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        }
        @case ('chevron-right') {
          <path d="M9 6l6 6-6 6" />
        }
        @case ('chevron-left') {
          <path d="M15 6l-6 6 6 6" />
        }
        @case ('drag') {
          <circle cx="9" cy="7" r="1" />
          <circle cx="15" cy="7" r="1" />
          <circle cx="9" cy="12" r="1" />
          <circle cx="15" cy="12" r="1" />
          <circle cx="9" cy="17" r="1" />
          <circle cx="15" cy="17" r="1" />
        }
        @case ('resize') {
          <path d="M15 4h5v5" />
          <path d="M20 4l-6 6" />
          <path d="M9 20H4v-5" />
          <path d="M4 20l6-6" />
        }
        @case ('filter') {
          <path d="M4 6h16" />
          <path d="M7 12h10" />
          <path d="M10 18h4" />
        }
        @case ('more') {
          <circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
          <circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none" />
        }
        @case ('check') {
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        }
        @case ('calendar') {
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4" />
          <path d="M8 3v4" />
          <path d="M3 10h18" />
        }
        @case ('board') {
          <rect x="3" y="4" width="5" height="16" rx="1" />
          <rect x="10" y="4" width="5" height="11" rx="1" />
          <rect x="17" y="4" width="4" height="14" rx="1" />
        }
        @case ('list') {
          <path d="M8 6h13" />
          <path d="M8 12h13" />
          <path d="M8 18h13" />
          <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
          <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
          <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
        }
        @case ('flame') {
          <path d="M12 3c1.2 2.4 4 4.2 4 8a4 4 0 1 1-8 0c0-1.6.7-3 1.6-4.1.2 1.2.9 2.1 1.7 2.5C11.1 7.2 11.4 5 12 3Z" />
          <path d="M12 21c3.3 0 6-2.5 6-5.8 0-3-1.8-5.4-3.8-7.4" />
        }
        @case ('panel-left') {
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          @if (filled()) {
            <rect x="3.5" y="4.5" width="5.5" height="15" rx="2" fill="currentColor" stroke="none" />
          } @else {
            <path d="M9 4v16" />
          }
        }
        @case ('panel-right') {
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          @if (filled()) {
            <rect x="15" y="4.5" width="5.5" height="15" rx="2" fill="currentColor" stroke="none" />
          } @else {
            <path d="M15 4v16" />
          }
        }
        @case ('keyboard') {
          <rect x="2.5" y="6" width="19" height="12" rx="2" />
          <path d="M6.5 10h.01M10 10h.01M13.5 10h.01M17 10h.01" />
          <path d="M7.5 14h9" />
        }
        @case ('book') {
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z" />
          <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5a2.5 2.5 0 0 1 2.5 2.5V5.5Z" />
        }
        @case ('volume-on') {
          <path d="M11 5L6 9H3v6h3l5 4V5Z" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 5.5a9 9 0 0 1 0 13" />
        }
        @case ('volume-off') {
          <path d="M11 5L6 9H3v6h3l5 4V5Z" />
          <path d="M22 9l-6 6" />
          <path d="M16 9l6 6" />
        }
      }
    </svg>
  `,
})
export class LineIconComponent {
  readonly name = input.required<LineIconName>();
  readonly size = input<number>(18);
  readonly strokeWidth = input<number>(2);
  readonly spin = input<boolean>(false);
  readonly animated = input<boolean>(false);
  readonly filled = input<boolean>(false);
}
