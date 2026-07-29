export interface NotionPage {
  id: string;
  title: string;
  htmlContent: string;
  path: string;
  depth: number;
  children: NotionPage[];
  parentId: string | null;
}

export interface TableOfContentsEntry {
  id: string;
  title: string;
  depth: number;
  pageNumber?: number;
}

export interface ConversionSettings {
  outputMode: 'single' | 'per-section';
  includeTableOfContents: boolean;
  includeCoverPage: boolean;
  preserveLinks: boolean;
  pageSize: 'a4' | 'letter' | 'legal';
  fontSize: 'small' | 'medium' | 'large';
  theme: 'light' | 'sepia' | 'dark';
  headerFooter: boolean;
}

export interface ProcessingStatus {
  stage: 'idle' | 'extracting' | 'parsing' | 'building-tree' | 'rendering' | 'generating-pdf' | 'complete' | 'error';
  progress: number;
  message: string;
  totalFiles: number;
  processedFiles: number;
}

export type AppView = 'upload' | 'preview' | 'settings' | 'export';
