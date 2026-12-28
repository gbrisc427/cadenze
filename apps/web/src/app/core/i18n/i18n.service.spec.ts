import { TestBed } from '@angular/core/testing';
import { I18nService } from './i18n.service';

describe('I18nService', () => {
  it('switches dynamically between Spanish and English dictionaries', () => {
    const service = TestBed.inject(I18nService);
    expect(service.language()).toBe('es');
    expect(service.t().nav.settings).toBe('Ajustes');

    service.setLanguage('en');
    expect(service.language()).toBe('en');
    expect(service.t().nav.settings).toBe('Settings');
  });
});
