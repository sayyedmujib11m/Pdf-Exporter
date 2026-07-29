import type { NotionPage } from '../types';
import JSZip from 'jszip';

let idCounter = 0;

function generateId(): string {
  return `page-${++idCounter}`;
}

function cleanTitle(filename: string): string {
  // Remove the Notion hash from filenames like "My Page abc123def456.html"
  let name = filename.replace(/\.html$/i, '');
  // Notion appends a 32-char hex hash separated by a space (or %20)
  name = name.replace(/%20/g, ' ');
  name = name.replace(/\s+[a-f0-9]{32}$/i, '');
  // Clean up any remaining artifacts
  name = name.trim();
  return name || 'Untitled';
}

function extractTitleFromHtml(html: string): string | null {
  const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
  if (titleMatch && titleMatch[1]) {
    const decoded = titleMatch[1]
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .trim();
    if (decoded && decoded.length > 0) return decoded;
  }

  // Try to find first h1 or h2
  const headingMatch = html.match(/<h[12][^>]*>(.*?)<\/h[12]>/i);
  if (headingMatch && headingMatch[1]) {
    const text = headingMatch[1].replace(/<[^>]+>/g, '').trim();
    if (text.length > 0) return text;
  }

  return null;
}

function processHtmlContent(html: string, depth: number): string {
  // Extract body content
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  let content = bodyMatch ? bodyMatch[1] : html;

  // Remove script tags
  content = content.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');

  // Adjust heading levels based on depth
  // Shift all headings down by depth levels to maintain hierarchy
  for (let h = 6; h >= 1; h--) {
    const newLevel = Math.min(h + depth, 6);
    const regex = new RegExp(`<(\\/?)h${h}([^>]*)>`, 'gi');
    content = content.replace(regex, `<$1h${newLevel}$2>`);
  }

  return content;
}

interface FileEntry {
  path: string;
  content: string;
}

/**
 * Notion export structure:
 * 
 * Export Root/
 * ├── Page 1 <hash>.html
 * ├── Page 1 <hash>/              ← folder name = sibling html filename minus .html
 * │   ├── Child A <hash>.html
 * │   ├── Child A <hash>/
 * │   │   └── Grandchild <hash>.html
 * │   └── Child B <hash>.html
 * ├── Page 2 <hash>.html
 * └── Page 2 <hash>/
 *     ├── Sub A <hash>.html
 *     └── Sub B <hash>.html
 *
 * The key rule: a child file at path "X/Y/file.html" belongs to the parent
 * whose HTML file lives at "X/Y.html" (the folder Y is named the same as Y.html minus the extension).
 *
 * We build a lookup: for every HTML file, compute what its "parent folder path" maps to
 * as a sibling .html file one level up, and look that up.
 */
function buildTree(files: FileEntry[]): NotionPage[] {
  idCounter = 0;

  // Sort files by path depth (shorter paths first) so parents are created before children
  const sortedFiles = [...files].sort((a, b) => {
    const aDepth = a.path.split('/').length;
    const bDepth = b.path.split('/').length;
    if (aDepth !== bDepth) return aDepth - bDepth;
    return a.path.localeCompare(b.path);
  });

  // Map from the full path of an html file (without .html) to the NotionPage
  // This lets us look up a parent by constructing the expected path
  const pageByBasePath = new Map<string, NotionPage>();

  // Also map by full file path for link resolution
  const pageByFilePath = new Map<string, NotionPage>();

  const rootPages: NotionPage[] = [];

  for (const file of sortedFiles) {
    const pathParts = file.path.split('/').filter(Boolean);
    const fileName = pathParts[pathParts.length - 1];          // e.g. "Child A abc123.html"
    const dirParts = pathParts.slice(0, -1);                    // e.g. ["Page 1 def456"]
    const depth = dirParts.length;

    const htmlTitle = extractTitleFromHtml(file.content);
    const title = htmlTitle || cleanTitle(fileName);

    const page: NotionPage = {
      id: generateId(),
      title,
      htmlContent: processHtmlContent(file.content, depth),
      path: file.path,
      depth,
      children: [],
      parentId: null,
    };

    // Register this page by its base path (full path minus .html)
    // e.g. "Page 1 def456/Child A abc123.html" → basePath = "Page 1 def456/Child A abc123"
    const basePath = file.path.replace(/\.html$/i, '');
    pageByBasePath.set(basePath, page);
    pageByFilePath.set(file.path, page);

    // Now find this page's parent:
    // The page at "X/Y/file.html" is a child of the page whose basePath = "X/Y"
    // i.e., the parent directory path as a string should match an existing page's basePath
    if (dirParts.length > 0) {
      const parentBasePath = dirParts.join('/');   // e.g. "Page 1 def456"
      const parentPage = pageByBasePath.get(parentBasePath);

      if (parentPage) {
        page.parentId = parentPage.id;
        parentPage.children.push(page);
      } else {
        // Fallback: try fuzzy matching by comparing just the folder name to all existing pages
        // This handles edge cases where the common root was stripped differently
        let foundParent = false;
        const parentDirName = dirParts[dirParts.length - 1];

        for (const [bp, existingPage] of pageByBasePath) {
          // Only match pages at the correct depth (one level up)
          if (existingPage.depth !== depth - 1) continue;

          // The basePath's last segment should match the parent dir name
          const bpLastSegment = bp.split('/').pop() || '';
          if (bpLastSegment === parentDirName) {
            // Extra validation: ensure the parent's directory context matches
            // The parent's directory parts should match our directory parts minus the last one
            const parentDirParts = bp.split('/').slice(0, -1);
            const ourParentContext = dirParts.slice(0, -1);

            if (parentDirParts.length === ourParentContext.length &&
                parentDirParts.every((part, i) => part === ourParentContext[i])) {
              page.parentId = existingPage.id;
              existingPage.children.push(page);
              foundParent = true;
              break;
            }
          }
        }

        if (!foundParent) {
          // If still no parent found, add as root
          rootPages.push(page);
        }
      }
    } else {
      // Top-level file (no parent directory)
      rootPages.push(page);
    }
  }

  // Debug: log the resolved hierarchy
  console.group('🌳 NotionPDF: Resolved hierarchy');
  function logTree(pages: NotionPage[], indent: number = 0) {
    for (const p of pages) {
      console.log(`${'  '.repeat(indent)}${indent > 0 ? '├─ ' : ''}[${p.id}] ${p.title} (depth=${p.depth}, children=${p.children.length})`);
      logTree(p.children, indent + 1);
    }
  }
  logTree(rootPages);
  console.groupEnd();

  return rootPages;
}

/**
 * Strip common root folder(s) from all file paths.
 * Notion exports often wrap everything in a single root folder like "Export-xxxx/".
 * We peel off shared prefixes until files start branching.
 */
function stripCommonRoot(files: FileEntry[]): void {
  if (files.length === 0) return;

  // Keep stripping as long as ALL files share the exact same first path segment
  // AND that segment is purely a directory (no html file at that level)
  let changed = true;
  while (changed) {
    changed = false;
    const firstSegments = files.map((f) => f.path.split('/')[0]);
    const allSame = firstSegments.every((s) => s === firstSegments[0]);

    if (allSame && firstSegments[0]) {
      const prefix = firstSegments[0] + '/';
      // Check that every path actually has more after the prefix
      const allHaveMore = files.every((f) => f.path.length > prefix.length);
      if (allHaveMore) {
        for (const f of files) {
          f.path = f.path.substring(prefix.length);
        }
        changed = true;
      }
    }
  }
}

export async function parseNotionExport(
  file: File,
  onProgress?: (progress: number, message: string) => void
): Promise<NotionPage[]> {
  onProgress?.(5, 'Reading ZIP file...');

  const zip = new JSZip();
  const contents = await zip.loadAsync(file);

  const htmlFiles: FileEntry[] = [];
  const fileNames = Object.keys(contents.files).filter(
    (name) => name.endsWith('.html') && !contents.files[name].dir
  );

  onProgress?.(15, `Found ${fileNames.length} HTML files. Extracting...`);

  let processed = 0;
  for (const fileName of fileNames) {
    const content = await contents.files[fileName].async('text');

    // Normalize URL-encoded characters in paths (Notion sometimes uses %20 for spaces)
    let normalizedPath = fileName;
    try {
      normalizedPath = decodeURIComponent(fileName);
    } catch {
      // If decodeURIComponent fails (malformed %), just replace %20 manually
      normalizedPath = fileName.replace(/%20/g, ' ');
    }

    htmlFiles.push({
      path: normalizedPath,
      content,
    });

    processed++;
    const progress = 15 + (processed / fileNames.length) * 40;
    onProgress?.(progress, `Extracted ${processed}/${fileNames.length} files...`);
  }

  // Strip shared root directory if all files live under a common folder
  stripCommonRoot(htmlFiles);

  // Debug: log the file paths and structure for troubleshooting
  console.group('📂 NotionPDF: Parsed file paths');
  for (const f of htmlFiles) {
    const depth = f.path.split('/').filter(Boolean).length - 1;
    console.log(`${'  '.repeat(depth)}${depth > 0 ? '└─ ' : ''}${f.path}`);
  }
  console.groupEnd();

  onProgress?.(60, 'Building page hierarchy...');

  const tree = buildTree(htmlFiles);

  onProgress?.(90, 'Finalizing structure...');

  return tree;
}

export function flattenTree(pages: NotionPage[]): NotionPage[] {
  const result: NotionPage[] = [];
  function walk(page: NotionPage) {
    result.push(page);
    for (const child of page.children) {
      walk(child);
    }
  }
  for (const page of pages) {
    walk(page);
  }
  return result;
}

export function generateTableOfContents(pages: NotionPage[]): { title: string; depth: number; id: string }[] {
  const toc: { title: string; depth: number; id: string }[] = [];
  function walk(page: NotionPage) {
    toc.push({ title: page.title, depth: page.depth, id: page.id });
    for (const child of page.children) {
      walk(child);
    }
  }
  for (const page of pages) {
    walk(page);
  }
  return toc;
}

export function countPages(pages: NotionPage[]): number {
  let count = 0;
  function walk(page: NotionPage) {
    count++;
    for (const child of page.children) {
      walk(child);
    }
  }
  for (const page of pages) {
    walk(page);
  }
  return count;
}
