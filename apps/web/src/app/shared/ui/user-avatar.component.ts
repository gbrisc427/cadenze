import { Component, computed, input } from '@angular/core';

export type UserAvatarSize = 'sm' | 'md' | 'lg';

const SIZE_CLASSES: Record<UserAvatarSize, string> = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-11 w-11 text-sm',
};

/**
 * Avatar circular único de perfil cuyo fondo sólido sigue dinámicamente `--accent-color`
 * con texto en `--bg-primary` para máximo contraste (Opción A).
 */
@Component({
  selector: 'app-user-avatar',
  standalone: true,
  template: `
    <span
      [class]="containerClasses()"
      style="background-color: var(--accent-color); color: var(--bg-primary)"
      aria-hidden="true"
    >
      {{ initial() }}
    </span>
  `,
})
export class UserAvatarComponent {
  readonly username = input<string>('C');
  readonly size = input<UserAvatarSize>('md');

  readonly initial = computed(() => (this.username().trim() || 'C').slice(0, 1));
  readonly containerClasses = computed(
    () =>
      `flex shrink-0 items-center justify-center rounded-full border border-[rgba(238,227,225,0.22)] font-mono font-bold uppercase shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_12px_-4px_rgba(0,0,0,0.55)] transition-colors duration-200 ${SIZE_CLASSES[this.size()]}`,
  );
}
