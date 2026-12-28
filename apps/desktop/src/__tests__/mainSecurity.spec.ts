import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  isAllowedExternalUrl,
  isAllowedNavigationUrl,
  resolveAllowedDevUrl,
} from '../infrastructure/electron/windowSecurity';

describe('windowSecurity', () => {
  it('allows CADENZE_DEV_URL only when unpackaged and pointing to localhost HTTP', () => {
    expect(resolveAllowedDevUrl('http://localhost:4200', false)).toBe('http://localhost:4200/');
    expect(resolveAllowedDevUrl('http://127.0.0.1:4200/dashboard', false)).toBe(
      'http://127.0.0.1:4200/dashboard',
    );
    expect(resolveAllowedDevUrl('http://localhost:4200/#/welcome', false)).toBe(
      'http://localhost:4200/#/welcome',
    );
    expect(resolveAllowedDevUrl('http://localhost:4200', true)).toBeNull();
    expect(resolveAllowedDevUrl('https://evil.example', false)).toBeNull();
    expect(resolveAllowedDevUrl('https://localhost:4200', false)).toBeNull();
    expect(resolveAllowedDevUrl('not-a-url', false)).toBeNull();
    expect(resolveAllowedDevUrl(undefined, false)).toBeNull();
  });

  it('restricts external links to https and mailto', () => {
    expect(isAllowedExternalUrl('https://github.com/gbrisc427/cadenze')).toBe(true);
    expect(isAllowedExternalUrl('mailto:test@example.com')).toBe(true);
    expect(isAllowedExternalUrl('http://insecure.example')).toBe(false);
    expect(isAllowedExternalUrl('file:///etc/passwd')).toBe(false);
    expect(isAllowedExternalUrl('javascript:alert(1)')).toBe(false);
  });

  it('restricts window navigation to allowed dev origin or app index.html', () => {
    const devUrl = 'http://localhost:4200/';
    const indexPath = path.resolve('opt', 'cadenze', 'web', 'index.html');
    const indexFileUrl = pathToFileURL(indexPath).href;
    const otherFileUrl = pathToFileURL(path.resolve('other', 'secret.txt')).href;

    expect(isAllowedNavigationUrl('http://localhost:4200/goals', devUrl, indexPath)).toBe(true);
    expect(isAllowedNavigationUrl('https://evil.example', devUrl, indexPath)).toBe(false);
    expect(isAllowedNavigationUrl(`${indexFileUrl}#habits`, null, indexPath)).toBe(true);
    expect(isAllowedNavigationUrl(otherFileUrl, null, indexPath)).toBe(false);
    expect(isAllowedNavigationUrl('file:///etc/passwd', null, indexPath)).toBe(false);
  });
});
