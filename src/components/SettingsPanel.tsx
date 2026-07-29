import type { ConversionSettings } from '../types';
import { Settings, FileOutput, BookOpen, Link, Palette, Type, FileText, Minus } from 'lucide-react';

interface SettingsPanelProps {
  settings: ConversionSettings;
  onUpdate: (settings: ConversionSettings) => void;
}

export default function SettingsPanel({ settings, onUpdate }: SettingsPanelProps) {
  const update = <K extends keyof ConversionSettings>(key: K, value: ConversionSettings[K]) => {
    onUpdate({ ...settings, [key]: value });
  };

  return (
    <div className="space-y-6 p-1">
      <div className="flex items-center gap-2 mb-4">
        <Settings className="h-4 w-4 text-slate-400" />
        <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">Export Settings</h3>
      </div>

      {/* Output Mode */}
      <div>
        <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">
          <FileOutput className="h-3.5 w-3.5" />
          Output Mode
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => update('outputMode', 'single')}
            className={`rounded-lg border p-3 text-left text-xs transition-all ${
              settings.outputMode === 'single'
                ? 'border-orange-300 bg-orange-50 text-orange-700 shadow-sm'
                : 'border-slate-200 text-slate-600 hover:border-slate-300'
            }`}
          >
            <FileText className="mb-1 h-4 w-4" />
            <div className="font-semibold">Single PDF</div>
            <div className="text-[10px] opacity-70">All pages merged</div>
          </button>
          <button
            onClick={() => update('outputMode', 'per-section')}
            className={`rounded-lg border p-3 text-left text-xs transition-all ${
              settings.outputMode === 'per-section'
                ? 'border-orange-300 bg-orange-50 text-orange-700 shadow-sm'
                : 'border-slate-200 text-slate-600 hover:border-slate-300'
            }`}
          >
            <BookOpen className="mb-1 h-4 w-4" />
            <div className="font-semibold">Per Section</div>
            <div className="text-[10px] opacity-70">One PDF per top-level</div>
          </button>
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-3">
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">
          <Minus className="h-3.5 w-3.5" />
          Options
        </label>

        {[
          { key: 'includeTableOfContents' as const, label: 'Table of Contents', desc: 'Auto-generated hierarchical TOC' },
          { key: 'includeCoverPage' as const, label: 'Cover Page', desc: 'Title page with document info' },
          { key: 'preserveLinks' as const, label: 'Preserve Links', desc: 'Keep internal page references' },
          { key: 'headerFooter' as const, label: 'Header & Footer', desc: 'Page numbers and section titles' },
        ].map(({ key, label, desc }) => (
          <div
            key={key}
            className="flex items-center justify-between rounded-lg border border-slate-100 bg-white p-3"
          >
            <div>
              <div className="text-xs font-medium text-slate-700">{label}</div>
              <div className="text-[10px] text-slate-400">{desc}</div>
            </div>
            <button
              onClick={() => update(key, !settings[key])}
              className={`relative h-5 w-9 rounded-full transition-colors ${
                settings[key] ? 'bg-orange-500' : 'bg-slate-200'
              }`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                  settings[key] ? 'left-[18px]' : 'left-0.5'
                }`}
              />
            </button>
          </div>
        ))}
      </div>

      {/* Page Size */}
      <div>
        <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">
          <FileText className="h-3.5 w-3.5" />
          Page Size
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {(['a4', 'letter', 'legal'] as const).map((size) => (
            <button
              key={size}
              onClick={() => update('pageSize', size)}
              className={`rounded-lg border px-3 py-2 text-xs font-medium uppercase transition-all ${
                settings.pageSize === size
                  ? 'border-orange-300 bg-orange-50 text-orange-700'
                  : 'border-slate-200 text-slate-500 hover:border-slate-300'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Font Size */}
      <div>
        <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">
          <Type className="h-3.5 w-3.5" />
          Font Size
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {(['small', 'medium', 'large'] as const).map((size) => (
            <button
              key={size}
              onClick={() => update('fontSize', size)}
              className={`rounded-lg border px-3 py-2 text-xs font-medium capitalize transition-all ${
                settings.fontSize === size
                  ? 'border-orange-300 bg-orange-50 text-orange-700'
                  : 'border-slate-200 text-slate-500 hover:border-slate-300'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Theme */}
      <div>
        <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600 uppercase tracking-wider">
          <Palette className="h-3.5 w-3.5" />
          Theme
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { key: 'light' as const, label: 'Light', colors: 'from-white to-slate-50' },
            { key: 'sepia' as const, label: 'Sepia', colors: 'from-amber-50 to-orange-50' },
            { key: 'dark' as const, label: 'Dark', colors: 'from-slate-800 to-slate-900' },
          ].map(({ key, label, colors }) => (
            <button
              key={key}
              onClick={() => update('theme', key)}
              className={`flex flex-col items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-all ${
                settings.theme === key
                  ? 'border-orange-300 bg-orange-50 text-orange-700'
                  : 'border-slate-200 text-slate-500 hover:border-slate-300'
              }`}
            >
              <div className={`h-4 w-full rounded bg-gradient-to-br ${colors} border border-slate-200`} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Link */}
      <div className="flex items-center gap-1.5 rounded-lg bg-blue-50 p-3 text-[10px] text-blue-600">
        <Link className="h-3 w-3 shrink-0" />
        Internal page links will be converted to in-document anchors when possible.
      </div>
    </div>
  );
}
