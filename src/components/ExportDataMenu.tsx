import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Download, FileSpreadsheet, FileText, Lock } from 'lucide-react';
import { Language, UserRole } from '../types/nexus';
import { canUserExport, ExportFormat } from '../utils/exportReport';
import { tx } from '../i18n/persianData';

interface ExportDataMenuProps {
  title: string;
  actorRole: UserRole;
  language: Language;
  formats?: ExportFormat[];
  onExport: (format: ExportFormat) => string;
}

export const ExportDataMenu: React.FC<ExportDataMenuProps> = ({
  title,
  actorRole,
  language,
  formats = ['pdf', 'xlsx', 'csv'],
  onExport,
}) => {
  const [open, setOpen] = useState(false);
  const [lastExported, setLastExported] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const authorized = canUserExport(actorRole);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSelect = (fmt: ExportFormat) => {
    if (!authorized) return;
    const filename = onExport(fmt);
    setLastExported(filename);
    setOpen(false);
    setTimeout(() => setLastExported(null), 4000);
  };

  const formatLabels: Record<ExportFormat, { label: string; sub: string; icon: React.ComponentType<{ className?: string }> }> = {
    pdf: {
      label: tx(language, 'PDF Executive Report', 'گزارش مدیریتی PDF'),
      sub: tx(language, 'Formatted print-ready summary', 'سند ساختاریافته آماده چاپ و ارائه'),
      icon: FileText,
    },
    xlsx: {
      label: tx(language, 'Excel Workbook (.xlsx)', 'فایل اکسل چندبرگه (.xlsx)'),
      sub: tx(language, 'Multi-sheet KPIs, funnel & records', 'شیت‌های مجزای شاخص‌ها، قیف و فرصت‌ها'),
      icon: FileSpreadsheet,
    },
    csv: {
      label: tx(language, 'CSV Data Table (.csv)', 'جدول داده استاندارد (.csv)'),
      sub: tx(language, 'UTF-8 BOM compatible with Excel', 'سازگار کامل با Excel و فونت فارسی'),
      icon: Download,
    },
  };

  if (!authorized) {
    return (
      <div
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-400 bg-slate-100 border border-slate-200 rounded-md cursor-not-allowed whitespace-nowrap"
        title={tx(
          language,
          'Export restricted to WTC Director, BD Manager, Analyst, or Admin roles.',
          'خروجی گزارش محدود به نقش‌های مدیر مرکز، مدیر توسعه کسب‌وکار، تحلیلگر یا ادمین است.'
        )}
      >
        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
        {title}
      </div>
    );
  }

  return (
    <div className="relative inline-block" ref={menuRef}>
      <button
        type="button"
        data-testid="export-data-trigger"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#0B1B34] bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
      >
        {lastExported ? (
          <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
        ) : (
          <Download className="w-3.5 h-3.5 text-[#9A7426]" aria-hidden="true" />
        )}
        <span>{lastExported ? tx(language, 'Report Downloaded', 'گزارش دانلود شد') : title}</span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute end-0 mt-1.5 w-64 bg-white border border-slate-200 rounded-lg shadow-lg py-1.5 z-30"
        >
          <div className="px-3 py-1.5 border-b border-slate-100 text-[11px] font-semibold text-slate-500">
            {tx(language, 'Download Current Filtered View', 'دریافت خروجی از نمای فیلترشده فعلی')}
          </div>
          {formats.map((fmt) => {
            const cfg = formatLabels[fmt];
            const Icon = cfg.icon;
            return (
              <button
                key={fmt}
                type="button"
                role="menuitem"
                data-testid={`export-format-${fmt}`}
                onClick={() => handleSelect(fmt)}
                className="w-full text-start px-3 py-2 hover:bg-slate-50 flex items-start gap-2.5 transition-colors"
              >
                <Icon className="w-4 h-4 text-[#9A7426] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#0B1B34]">{cfg.label}</div>
                  <div className="text-[11px] text-slate-500">{cfg.sub}</div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
