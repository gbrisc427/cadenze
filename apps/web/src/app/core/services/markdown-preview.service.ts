import { Injectable, SecurityContext, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import {
  JOURNAL_SECTION_HEADER_REGEX,
  createJournalWikilinkRegex,
} from '@cadenze/shared';
import { Marked } from 'marked';

const SECTION_HEADER_LINE_REGEX = new RegExp(JOURNAL_SECTION_HEADER_REGEX.source, 'gm');
const MEDIA_TAG_REGEX =
  /<(img|video|audio|iframe|object|embed|script)\b[^>]*>[\s\S]*?<\/\1>|<(img|video|audio|iframe|object|embed|script)\b[^>]*\/?>/gi;

/**
 * Renderiza Markdown puro en HTML sanitizado bloqueando imágenes y multimedia (RF-JRN-04).
 */
@Injectable({ providedIn: 'root' })
export class MarkdownPreviewService {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly marked = new Marked({
    gfm: true,
    breaks: true,
    renderer: {
      // Bloqueo estricto de sintaxis Markdown de imágenes ![alt](url)
      image: () => '',
    },
  });

  renderSafeHtml(rawMarkdown: string): string {
    if (!rawMarkdown.trim()) {
      return '';
    }

    // 1. Eliminar cualquier etiqueta multimedia o script incrustada antes de parsear
    const stripped = rawMarkdown.replace(MEDIA_TAG_REGEX, '');

    // 2. Dar estilo semántico a los separadores HH:mm <sep> y wikilinks tipados
    const wikilinkRegex = createJournalWikilinkRegex();
    const preprocessed = stripped
      .replace(SECTION_HEADER_LINE_REGEX, (_full, hh: string, mm: string, sep: string) => {
        return `\n<div class="jrn-divider"><span class="jrn-time">${hh}:${mm}</span><span class="jrn-sep">${this.escapeHtml(sep)}</span></div>\n`;
      })
      .replace(wikilinkRegex, (_full, type: string, id: string, label?: string) => {
        const display = this.escapeHtml(label?.trim() || id.slice(0, 8));
        return `<span class="jrn-ref jrn-ref-${type}">${display}</span>`;
      });

    const parsedHtml = this.marked.parse(preprocessed, { async: false });
    const cleanHtml = typeof parsedHtml === 'string' ? parsedHtml.replace(MEDIA_TAG_REGEX, '') : '';

    return this.sanitizer.sanitize(SecurityContext.HTML, cleanHtml) ?? '';
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
