import { useCallback, useState } from 'react';
import { Upload, FileArchive, AlertCircle, Sparkles } from 'lucide-react';

interface UploadZoneProps {
  onFileSelected: (file: File) => void;
  onUseSample: () => void;
}

export default function UploadZone({ onFileSelected, onUseSample }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(
    (file: File) => {
      setError(null);
      if (!file.name.endsWith('.zip')) {
        setError('Please upload a .zip file exported from Notion.');
        return;
      }
      if (file.size > 500 * 1024 * 1024) {
        setError('File too large. Maximum size is 500 MB.');
        return;
      }
      onFileSelected(file);
    },
    [onFileSelected]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-20">
      {/* Hero Section */}
      <div className="mb-10 text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 shadow-lg shadow-orange-200/50">
          <FileArchive className="h-8 w-8 text-white" />
        </div>
        <h2 className="mb-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Convert Notion Exports to
          <span className="bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
            {' '}Structured PDFs
          </span>
        </h2>
        <p className="mx-auto max-w-xl text-base text-slate-500 sm:text-lg">
          Upload your Notion HTML export (.zip) and we'll preserve the page hierarchy,
          generate a table of contents, and create a beautifully formatted PDF document.
        </p>
      </div>

      {/* Upload Area */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`
          group relative cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition-all duration-200
          ${isDragging
            ? 'border-orange-400 bg-orange-50 shadow-lg shadow-orange-100'
            : 'border-slate-200 bg-white hover:border-orange-300 hover:bg-orange-50/50 hover:shadow-md'
          }
        `}
      >
        <input
          type="file"
          accept=".zip"
          onChange={handleInputChange}
          className="absolute inset-0 z-10 cursor-pointer opacity-0"
        />
        <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl transition-colors ${isDragging ? 'bg-orange-100' : 'bg-slate-100 group-hover:bg-orange-100'}`}>
          <Upload className={`h-6 w-6 transition-colors ${isDragging ? 'text-orange-600' : 'text-slate-400 group-hover:text-orange-500'}`} />
        </div>
        <p className="mb-1 text-base font-semibold text-slate-700">
          {isDragging ? 'Drop your file here' : 'Drop your Notion export here'}
        </p>
        <p className="mb-4 text-sm text-slate-400">or click to browse files</p>
        <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
          .zip files up to 500 MB
        </span>
      </div>

      {/* Error */}
      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Divider */}
      <div className="my-8 flex items-center gap-4">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-sm text-slate-400">or try a demo</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      {/* Sample button */}
      <div className="text-center">
        <button
          onClick={onUseSample}
          className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition-all hover:shadow-lg hover:shadow-indigo-300"
        >
          <Sparkles className="h-4 w-4 transition-transform group-hover:rotate-12" />
          Load Sample Documentation
        </button>
        <p className="mt-2 text-xs text-slate-400">
          See how NotionPDF preserves hierarchy with a sample project docs export
        </p>
      </div>

      {/* Features Grid */}
      <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { icon: '🌳', title: 'Hierarchy Preserved', desc: 'Maintains parent-child page structure from your Notion workspace' },
          { icon: '📑', title: 'Auto Table of Contents', desc: 'Generates a clickable, hierarchical table of contents' },
          { icon: '🎨', title: 'Clean Formatting', desc: 'Tables, code blocks, callouts, and lists rendered beautifully' },
        ].map((f) => (
          <div key={f.title} className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="mb-2 text-2xl">{f.icon}</div>
            <h3 className="mb-1 text-sm font-semibold text-slate-800">{f.title}</h3>
            <p className="text-xs leading-relaxed text-slate-500">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
