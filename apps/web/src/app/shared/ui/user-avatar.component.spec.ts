import { TestBed } from '@angular/core/testing';
import { UserAvatarComponent } from './user-avatar.component';

describe('UserAvatarComponent', () => {
  it('renders the uppercase initial and binds background to --accent-color', () => {
    const fixture = TestBed.createComponent(UserAvatarComponent);
    fixture.componentRef.setInput('username', 'alex');
    fixture.componentRef.setInput('size', 'sm');
    fixture.detectChanges();

    const el = fixture.nativeElement.querySelector('span') as HTMLElement;
    expect(el.textContent?.trim()).toBe('a');
    expect(el.className).toContain('h-9');
    expect(el.className).toContain('uppercase');
    expect(el.style.backgroundColor).toBe('var(--accent-color)');
    expect(el.style.color).toBe('var(--bg-primary)');
  });

  it('falls back to C when username is empty or whitespace', () => {
    const fixture = TestBed.createComponent(UserAvatarComponent);
    fixture.componentRef.setInput('username', '   ');
    fixture.componentRef.setInput('size', 'lg');
    fixture.detectChanges();

    const el = fixture.nativeElement.querySelector('span') as HTMLElement;
    expect(el.textContent?.trim()).toBe('C');
    expect(el.className).toContain('h-11');
  });
});
