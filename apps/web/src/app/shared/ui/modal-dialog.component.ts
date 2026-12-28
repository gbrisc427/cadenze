import { Component, HostListener, input, output } from '@angular/core';

/**
 * Shell reutilizable de diálogo modal con accesibilidad ARIA estándar
 * (`role="dialog"`, `aria-modal="true"`), backdrop glass y cierre con `Escape`.
 */
@Component({
  selector: 'app-modal-dialog',
  standalone: true,
  template: `
    <div
      class="glass-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      [attr.data-testid]="testId()"
      (click)="backdropClick.emit()"
    >
      <div
        role="dialog"
        aria-modal="true"
        class="glass-modal animate-popover w-full rounded-[14px] p-5"
        [class]="maxWidthClass()"
        (click)="$event.stopPropagation()"
      >
        <ng-content />
      </div>
    </div>
  `,
})
export class ModalDialogComponent {
  readonly testId = input<string | null>(null);
  readonly maxWidthClass = input('max-w-md');
  readonly closeOnEscape = input(true);

  readonly backdropClick = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.closeOnEscape()) {
      this.backdropClick.emit();
    }
  }
}
