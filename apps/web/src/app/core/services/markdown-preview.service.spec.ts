import { TestBed } from '@angular/core/testing';
import { MarkdownPreviewService } from './markdown-preview.service';

describe('MarkdownPreviewService (TF-I2-04)', () => {
  it('renders pure Markdown and entity wikilinks while blocking images and scripts', () => {
    const service = TestBed.inject(MarkdownPreviewService);
    const sample = [
      '10:00 _____',
      '# Titulo valido',
      'Texto con **negrita** y [[habit:11111111-1111-4111-8111-111111111111|Leer]]',
      '![imagen prohibida](https://example.com/pic.png)',
      '<img src="x" onerror="alert(1)" />',
      '<script>alert("xss")</script>',
    ].join('\n');

    const html = service.renderSafeHtml(sample);
    expect(html).toContain('Titulo valido');
    expect(html).toContain('<strong>negrita</strong>');
    expect(html).toContain('Leer');
    expect(html).toContain('10:00');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('pic.png');
  });
});
