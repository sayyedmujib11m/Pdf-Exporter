import jsPDF from 'jspdf';
import type { NotionPage, ConversionSettings } from '../types';

const PAGE_SIZES = {
  a4: { width: 210, height: 297 },
  letter: { width: 215.9, height: 279.4 },
  legal: { width: 215.9, height: 355.6 },
};

const FONT_SIZES = {
  small: { body: 9, h1: 22, h2: 16, h3: 13, h4: 11, toc: 9, title: 28, link: 10 },
  medium: { body: 10, h1: 26, h2: 18, h3: 14, h4: 12, toc: 10, title: 32, link: 11 },
  large: { body: 12, h1: 30, h2: 22, h3: 17, h4: 14, toc: 12, title: 36, link: 13 },
};

const THEMES = {
  light: {
    bg: '#ffffff', text: '#374151', heading: '#111827', accent: '#ea580c',
    muted: '#9ca3af', codeBg: '#f3f4f6', codeText: '#1f2937', link: '#2563eb',
    calloutInfo: { bg: '#dbeafe', border: '#3b82f6' },
    calloutSuccess: { bg: '#dcfce7', border: '#22c55e' },
    calloutWarning: { bg: '#fef3c7', border: '#f59e0b' },
    calloutError: { bg: '#fee2e2', border: '#ef4444' },
  },
  sepia: {
    bg: '#fef7ed', text: '#44403c', heading: '#1c1917', accent: '#c2410c',
    muted: '#a8a29e', codeBg: '#f5f5f4', codeText: '#292524', link: '#7c3aed',
    calloutInfo: { bg: '#e0e7ff', border: '#6366f1' },
    calloutSuccess: { bg: '#ecfccb', border: '#84cc16' },
    calloutWarning: { bg: '#fef3c7', border: '#f59e0b' },
    calloutError: { bg: '#fecaca', border: '#ef4444' },
  },
  dark: {
    bg: '#1e293b', text: '#e2e8f0', heading: '#f8fafc', accent: '#fb923c',
    muted: '#94a3b8', codeBg: '#334155', codeText: '#e2e8f0', link: '#60a5fa',
    calloutInfo: { bg: '#1e3a5f', border: '#3b82f6' },
    calloutSuccess: { bg: '#14532d', border: '#22c55e' },
    calloutWarning: { bg: '#422006', border: '#f59e0b' },
    calloutError: { bg: '#450a0a', border: '#ef4444' },
  },
};

interface PageLocation {
  id: string;
  pdfPage: number;
  y: number;
}

interface LinkToAdd {
  pdfPage: number;
  x: number;
  y: number;
  width: number;
  height: number;
  targetPageId: string;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) }
    : { r: 0, g: 0, b: 0 };
}

interface ContentBlock {
  type: 'heading' | 'paragraph' | 'code' | 'list' | 'callout' | 'table' | 'checkbox' | 'quote' | 'divider';
  content: string;
  level?: number;
  variant?: string;
  items?: Array<{ text: string; checked?: boolean; ordered?: boolean; index?: number }>;
  rows?: string[][];
}

function parseHtmlContent(html: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  const div = document.createElement('div');
  div.innerHTML = html;

  function getCalloutVariant(el: Element): string {
    const style = el.getAttribute('style') || '';
    const text = el.textContent || '';
    if (style.includes('dbeafe') || style.includes('e3f2fd') || text.includes('ℹ️') || text.includes('💡')) return 'info';
    if (style.includes('dcfce7') || style.includes('e8f5e9') || text.includes('✅')) return 'success';
    if (style.includes('fef3c7') || style.includes('fff3e0') || text.includes('⚠️')) return 'warning';
    if (style.includes('fee2e2') || style.includes('ffebee') || text.includes('❌')) return 'error';
    return 'info';
  }

  function walk(node: Node) {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    const style = el.getAttribute('style') || '';

    if (/^h[1-6]$/.test(tag)) {
      const text = el.textContent?.trim();
      if (text) blocks.push({ type: 'heading', content: text, level: parseInt(tag[1]) });
      return;
    }
    if (tag === 'pre') {
      blocks.push({ type: 'code', content: (el.textContent || '').trim() });
      return;
    }
    if (tag === 'ul' || tag === 'ol') {
      const items: ContentBlock['items'] = [];
      let hasCheckbox = false;
      el.querySelectorAll(':scope > li').forEach((li, idx) => {
        const cb = li.querySelector('input[type="checkbox"]');
        let text = '';
        li.childNodes.forEach(c => {
          if (c.nodeType === Node.TEXT_NODE) text += c.textContent;
          else if ((c as HTMLElement).tagName?.toLowerCase() !== 'ul' && (c as HTMLElement).tagName?.toLowerCase() !== 'ol')
            text += (c as HTMLElement).textContent || '';
        });
        text = text.trim();
        if (cb) { hasCheckbox = true; items.push({ text, checked: (cb as HTMLInputElement).checked }); }
        else items.push({ text, ordered: tag === 'ol', index: idx + 1 });
      });
      blocks.push({ type: hasCheckbox ? 'checkbox' : 'list', content: '', items });
      return;
    }
    if (tag === 'table') {
      const rows: string[][] = [];
      el.querySelectorAll('tr').forEach(tr => {
        const cells: string[] = [];
        tr.querySelectorAll('td, th').forEach(c => cells.push(c.textContent?.trim() || ''));
        if (cells.length) rows.push(cells);
      });
      if (rows.length) blocks.push({ type: 'table', content: '', rows });
      return;
    }
    if ((tag === 'div' || tag === 'aside') && (style.includes('border-left') || style.includes('background'))) {
      const text = el.textContent?.trim();
      if (text) blocks.push({ type: 'callout', content: text, variant: getCalloutVariant(el) });
      return;
    }
    if (tag === 'blockquote') {
      const text = el.textContent?.trim();
      if (text) blocks.push({ type: 'quote', content: text });
      return;
    }
    if (tag === 'hr') { blocks.push({ type: 'divider', content: '' }); return; }
    if (tag === 'p') {
      const text = el.textContent?.trim();
      if (text) blocks.push({ type: 'paragraph', content: text });
      return;
    }
    el.childNodes.forEach(walk);
  }
  div.childNodes.forEach(walk);

  // Dedupe
  const out: ContentBlock[] = [];
  for (const b of blocks) {
    const last = out[out.length - 1];
    if (last && last.type === 'paragraph' && b.type === 'paragraph' && last.content === b.content) continue;
    out.push(b);
  }
  return out;
}

export async function generatePDF(
  pages: NotionPage[],
  settings: ConversionSettings,
  onProgress?: (progress: number, message: string) => void
): Promise<Blob[]> {
  const pageSize = PAGE_SIZES[settings.pageSize];
  const fonts = FONT_SIZES[settings.fontSize];
  const theme = THEMES[settings.theme];
  const margin = { top: 25, bottom: 25, left: 22, right: 22 };
  const contentWidth = pageSize.width - margin.left - margin.right;

  const colors = {
    bg: hexToRgb(theme.bg),
    text: hexToRgb(theme.text),
    heading: hexToRgb(theme.heading),
    accent: hexToRgb(theme.accent),
    muted: hexToRgb(theme.muted),
    codeBg: hexToRgb(theme.codeBg),
    codeText: hexToRgb(theme.codeText),
    link: hexToRgb(theme.link),
  };

  // Track where each page is rendered
  const pageLocations: Map<string, PageLocation> = new Map();
  const linksToAdd: LinkToAdd[] = [];

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [pageSize.width, pageSize.height],
  });

  function fillBg() {
    doc.setFillColor(colors.bg.r, colors.bg.g, colors.bg.b);
    doc.rect(0, 0, pageSize.width, pageSize.height, 'F');
  }
  fillBg();

  function newPage(): number {
    doc.addPage();
    fillBg();
    return margin.top;
  }

  function checkPage(y: number, need: number): number {
    if (y + need > pageSize.height - margin.bottom) return newPage();
    return y;
  }

  // ═══════════════════════════════════════════════════════════════
  // PASS 1: Render all pages and track locations
  // ═══════════════════════════════════════════════════════════════

  let y = margin.top;

  // ─── Cover Page ───
  if (settings.includeCoverPage) {
    onProgress?.(5, 'Creating cover page...');
    const titleY = pageSize.height / 3;
    doc.setFillColor(colors.accent.r, colors.accent.g, colors.accent.b);
    doc.roundedRect(margin.left, titleY - 20, 55, 4, 2, 2, 'F');

    doc.setFontSize(fonts.title);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(colors.heading.r, colors.heading.g, colors.heading.b);
    const mainTitle = pages.length === 1 ? pages[0].title : 'Documentation';
    doc.text(mainTitle, margin.left, titleY);

    doc.setFontSize(fonts.body);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(colors.muted.r, colors.muted.g, colors.muted.b);
    doc.text(`Interactive PDF with ${countAllPages(pages)} navigable pages`, margin.left, titleY + 12);
    doc.text(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), margin.left, titleY + 19);
    doc.text('Click any link to navigate • Generated with NotionPDF', margin.left, titleY + 26);

    y = newPage();
  }

  // ─── Home / Index Page (shows only top-level pages as links) ───
  onProgress?.(10, 'Creating navigation index...');
  const homePageNum = doc.getNumberOfPages();
  
  doc.setFontSize(fonts.h1);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(colors.heading.r, colors.heading.g, colors.heading.b);
  doc.text('📚 Contents', margin.left, y);
  y += 12;

  doc.setFillColor(colors.accent.r, colors.accent.g, colors.accent.b);
  doc.roundedRect(margin.left, y - 3, 40, 2.5, 1, 1, 'F');
  y += 10;

  doc.setFontSize(fonts.body);
  doc.setTextColor(colors.text.r, colors.text.g, colors.text.b);
  doc.text('Click any page below to navigate. Each page contains its content and links to sub-pages.', margin.left, y);
  y += 12;

  // Render top-level page links (we'll add actual links in pass 2)
  for (const page of pages) {
    y = checkPage(y, 18);
    
    // Card background
    doc.setFillColor(colors.codeBg.r, colors.codeBg.g, colors.codeBg.b);
    doc.roundedRect(margin.left, y - 4, contentWidth, 14, 2, 2, 'F');
    
    // Icon
    const icon = page.children.length > 0 ? '📁' : '📄';
    doc.setFontSize(fonts.link + 2);
    doc.text(icon, margin.left + 4, y + 4);
    
    // Title (link)
    doc.setFontSize(fonts.link);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(colors.link.r, colors.link.g, colors.link.b);
    doc.text(page.title, margin.left + 14, y + 3);
    
    // Store link location (will resolve target in pass 2)
    linksToAdd.push({
      pdfPage: doc.getNumberOfPages(),
      x: margin.left,
      y: y - 4,
      width: contentWidth,
      height: 14,
      targetPageId: page.id,
    });
    
    // Sub-page count
    if (page.children.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(fonts.body - 1);
      doc.setTextColor(colors.muted.r, colors.muted.g, colors.muted.b);
      doc.text(`${countAllPages([page])} pages inside →`, margin.left + 14, y + 8);
    }
    
    y += 18;
  }

  y = newPage();

  // ─── Render each page with its content and child links ───
  async function renderPage(page: NotionPage, breadcrumb: NotionPage[]): Promise<void> {
    onProgress?.(20 + (pageLocations.size / countAllPages(pages)) * 70, `Rendering: ${page.title}`);

    // Always start on a new page for clean navigation
    if (pageLocations.size > 0) {
      y = newPage();
    }

    // Record this page's location
    pageLocations.set(page.id, {
      id: page.id,
      pdfPage: doc.getNumberOfPages(),
      y: margin.top,
    });

    // ── Breadcrumb navigation ──
    if (breadcrumb.length > 0) {
      doc.setFontSize(fonts.body - 1);
      let bx = margin.left;

      // Home link
      doc.setTextColor(colors.link.r, colors.link.g, colors.link.b);
      doc.text('🏠 Home', bx, y);
      linksToAdd.push({
        pdfPage: doc.getNumberOfPages(),
        x: bx, y: y - 3, width: 18, height: 5,
        targetPageId: '__HOME__',
      });
      bx += 22;

      // Breadcrumb links
      for (const ancestor of breadcrumb) {
        doc.setTextColor(colors.muted.r, colors.muted.g, colors.muted.b);
        doc.text('/', bx, y);
        bx += 4;
        doc.setTextColor(colors.link.r, colors.link.g, colors.link.b);
        const ancestorTitle = ancestor.title.length > 20 ? ancestor.title.slice(0, 18) + '…' : ancestor.title;
        doc.text(ancestorTitle, bx, y);
        const tw = doc.getTextWidth(ancestorTitle);
        linksToAdd.push({
          pdfPage: doc.getNumberOfPages(),
          x: bx, y: y - 3, width: tw, height: 5,
          targetPageId: ancestor.id,
        });
        bx += tw + 3;
      }
      y += 8;
    } else {
      // Just home link
      doc.setFontSize(fonts.body - 1);
      doc.setTextColor(colors.link.r, colors.link.g, colors.link.b);
      doc.text('← Back to Contents', margin.left, y);
      linksToAdd.push({
        pdfPage: doc.getNumberOfPages(),
        x: margin.left, y: y - 3, width: 35, height: 5,
        targetPageId: '__HOME__',
      });
      y += 8;
    }

    // ── Page title ──
    y = checkPage(y, 15);
    doc.setFontSize(fonts.h1);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(colors.heading.r, colors.heading.g, colors.heading.b);
    
    const titleLines = doc.splitTextToSize(page.title, contentWidth);
    for (const line of titleLines) {
      doc.text(line, margin.left, y);
      y += fonts.h1 * 0.4;
    }
    y += 5;

    // Accent line
    doc.setFillColor(colors.accent.r, colors.accent.g, colors.accent.b);
    doc.roundedRect(margin.left, y - 2, 35, 2, 1, 1, 'F');
    y += 8;

    // ── Page content ──
    const blocks = parseHtmlContent(page.htmlContent);
    
    for (const block of blocks) {
      switch (block.type) {
        case 'heading': {
          y = checkPage(y, 12);
          const sz = block.level === 1 ? fonts.h2 : block.level === 2 ? fonts.h3 : fonts.h4;
          doc.setFontSize(sz);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(colors.heading.r, colors.heading.g, colors.heading.b);
          const lines = doc.splitTextToSize(block.content, contentWidth);
          for (const line of lines) {
            y = checkPage(y, sz * 0.45);
            doc.text(line, margin.left, y);
            y += sz * 0.42;
          }
          y += 3;
          break;
        }
        case 'paragraph': {
          doc.setFontSize(fonts.body);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(colors.text.r, colors.text.g, colors.text.b);
          const lines = doc.splitTextToSize(block.content, contentWidth);
          for (const line of lines) {
            y = checkPage(y, fonts.body * 0.45);
            doc.text(line, margin.left, y);
            y += fonts.body * 0.42;
          }
          y += 3;
          break;
        }
        case 'code': {
          const lines = doc.splitTextToSize(block.content, contentWidth - 12);
          const h = Math.min(lines.length * 4 + 8, 60);
          y = checkPage(y, h);
          doc.setFillColor(colors.codeBg.r, colors.codeBg.g, colors.codeBg.b);
          doc.roundedRect(margin.left, y - 2, contentWidth, h, 2, 2, 'F');
          doc.setFontSize(fonts.body - 1);
          doc.setFont('courier', 'normal');
          doc.setTextColor(colors.codeText.r, colors.codeText.g, colors.codeText.b);
          y += 4;
          for (const line of lines.slice(0, 12)) {
            doc.text(line, margin.left + 5, y);
            y += 4;
          }
          y += 4;
          doc.setFont('helvetica', 'normal');
          break;
        }
        case 'list': {
          doc.setFontSize(fonts.body);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(colors.text.r, colors.text.g, colors.text.b);
          for (const item of block.items || []) {
            y = checkPage(y, 6);
            const prefix = item.ordered ? `${item.index}. ` : '• ';
            const lines = doc.splitTextToSize(prefix + item.text, contentWidth - 8);
            for (let i = 0; i < lines.length; i++) {
              doc.text(lines[i], margin.left + (i === 0 ? 4 : 10), y);
              y += fonts.body * 0.42;
            }
          }
          y += 3;
          break;
        }
        case 'checkbox': {
          doc.setFontSize(fonts.body);
          for (const item of block.items || []) {
            y = checkPage(y, 6);
            const check = item.checked ? '☑' : '☐';
            doc.setTextColor(item.checked ? colors.muted.r : colors.text.r,
                            item.checked ? colors.muted.g : colors.text.g,
                            item.checked ? colors.muted.b : colors.text.b);
            doc.text(`${check} ${item.text}`, margin.left + 4, y);
            y += fonts.body * 0.45;
          }
          y += 3;
          break;
        }
        case 'callout': {
          const variant = block.variant || 'info';
          const cv = theme[`callout${variant.charAt(0).toUpperCase() + variant.slice(1)}` as keyof typeof theme] as { bg: string; border: string } || theme.calloutInfo;
          const bg = hexToRgb(cv.bg);
          const border = hexToRgb(cv.border);
          const lines = doc.splitTextToSize(block.content, contentWidth - 14);
          const h = Math.min(lines.length * 4.5 + 8, 40);
          y = checkPage(y, h);
          doc.setFillColor(bg.r, bg.g, bg.b);
          doc.roundedRect(margin.left, y - 2, contentWidth, h, 2, 2, 'F');
          doc.setFillColor(border.r, border.g, border.b);
          doc.rect(margin.left, y - 2, 3, h, 'F');
          doc.setFontSize(fonts.body);
          doc.setTextColor(colors.text.r, colors.text.g, colors.text.b);
          y += 4;
          for (const line of lines.slice(0, 6)) {
            doc.text(line, margin.left + 7, y);
            y += 4.5;
          }
          y += 4;
          break;
        }
        case 'quote': {
          const lines = doc.splitTextToSize(block.content, contentWidth - 12);
          const h = lines.length * 4.5 + 4;
          y = checkPage(y, h);
          doc.setFillColor(colors.muted.r, colors.muted.g, colors.muted.b);
          doc.rect(margin.left, y - 2, 2, h, 'F');
          doc.setFontSize(fonts.body);
          doc.setFont('helvetica', 'italic');
          doc.setTextColor(colors.muted.r, colors.muted.g, colors.muted.b);
          y += 2;
          for (const line of lines) {
            doc.text(line, margin.left + 6, y);
            y += 4.5;
          }
          y += 4;
          doc.setFont('helvetica', 'normal');
          break;
        }
        case 'table': {
          if (!block.rows?.length) break;
          const cols = Math.max(...block.rows.map(r => r.length));
          const cw = (contentWidth - 2) / cols;
          y = checkPage(y, 8);
          y += 2;
          doc.setFontSize(fonts.body - 1);
          for (let ri = 0; ri < Math.min(block.rows.length, 10); ri++) {
            y = checkPage(y, 6);
            const row = block.rows[ri];
            if (ri === 0) {
              doc.setFillColor(colors.codeBg.r, colors.codeBg.g, colors.codeBg.b);
              doc.rect(margin.left, y - 3.5, contentWidth, 6, 'F');
              doc.setFont('helvetica', 'bold');
            } else {
              doc.setFont('helvetica', 'normal');
            }
            doc.setDrawColor(colors.muted.r, colors.muted.g, colors.muted.b);
            for (let ci = 0; ci < cols; ci++) {
              doc.rect(margin.left + ci * cw, y - 3.5, cw, 6);
              doc.setTextColor(colors.text.r, colors.text.g, colors.text.b);
              const txt = (row[ci] || '').slice(0, 25);
              doc.text(txt, margin.left + ci * cw + 2, y);
            }
            y += 6;
          }
          y += 4;
          break;
        }
        case 'divider': {
          y = checkPage(y, 8);
          y += 3;
          doc.setDrawColor(colors.muted.r, colors.muted.g, colors.muted.b);
          doc.setLineWidth(0.3);
          doc.line(margin.left, y, margin.left + 30, y);
          y += 6;
          break;
        }
      }
    }

    // ── Child pages section ──
    if (page.children.length > 0) {
      y = checkPage(y, 25);
      y += 8;

      doc.setFillColor(colors.codeBg.r, colors.codeBg.g, colors.codeBg.b);
      doc.roundedRect(margin.left, y - 5, contentWidth, page.children.length * 12 + 18, 3, 3, 'F');

      doc.setFontSize(fonts.h4);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(colors.heading.r, colors.heading.g, colors.heading.b);
      doc.text(`📂 Pages inside (${page.children.length})`, margin.left + 6, y + 2);
      y += 12;

      for (const child of page.children) {
        y = checkPage(y, 12);
        
        const icon = child.children.length > 0 ? '📁' : '📄';
        doc.setFontSize(fonts.link);
        doc.text(icon, margin.left + 8, y);
        
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(colors.link.r, colors.link.g, colors.link.b);
        doc.text(child.title, margin.left + 18, y);
        
        const tw = doc.getTextWidth(child.title);
        linksToAdd.push({
          pdfPage: doc.getNumberOfPages(),
          x: margin.left + 8,
          y: y - 4,
          width: tw + 12,
          height: 7,
          targetPageId: child.id,
        });

        if (child.children.length > 0) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(fonts.body - 2);
          doc.setTextColor(colors.muted.r, colors.muted.g, colors.muted.b);
          doc.text(` (${child.children.length} sub-pages)`, margin.left + 18 + tw + 2, y);
        }
        
        y += 10;
      }
      y += 5;
    }

    // Recursively render children
    for (const child of page.children) {
      await renderPage(child, [...breadcrumb, page]);
    }
  }

  // Render all pages
  for (const page of pages) {
    await renderPage(page, []);
  }

  // ═══════════════════════════════════════════════════════════════
  // PASS 2: Add clickable links now that we know all page locations
  // ═══════════════════════════════════════════════════════════════
  onProgress?.(92, 'Adding navigation links...');

  for (const link of linksToAdd) {
    let targetPage: number;
    
    if (link.targetPageId === '__HOME__') {
      targetPage = homePageNum;
    } else {
      const loc = pageLocations.get(link.targetPageId);
      if (!loc) continue;
      targetPage = loc.pdfPage;
    }

    doc.setPage(link.pdfPage);
    doc.link(link.x, link.y, link.width, link.height, { pageNumber: targetPage });
  }

  // ─── Add footer with page numbers ───
  if (settings.headerFooter) {
    const total = doc.getNumberOfPages();
    for (let i = 1; i <= total; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(colors.muted.r, colors.muted.g, colors.muted.b);
      doc.text(`Page ${i} of ${total}`, pageSize.width - margin.right, pageSize.height - 10, { align: 'right' });
    }
  }

  onProgress?.(100, 'Complete!');
  return [doc.output('blob')];
}

function countAllPages(pages: NotionPage[]): number {
  let count = 0;
  function walk(p: NotionPage) { count++; p.children.forEach(walk); }
  pages.forEach(walk);
  return count;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
