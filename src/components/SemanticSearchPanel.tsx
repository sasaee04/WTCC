import React, { useRef, useState } from 'react';
import { ImagePlus, Search, Sparkles, X } from 'lucide-react';
import { Language } from '../types/nexus';
import { localizeContent, tx } from '../i18n/persianData';

export interface SemanticSearchResultItem {
  id: string;
  entityType: 'company' | 'opportunity' | 'news';
  title: string;
  subtitle: string;
  snippet: string;
  similarityPercent: number;
  cosineScore: number;
  isDemoData: boolean;
  code?: string;
}

export interface SemanticSearchPayload {
  query: string;
  multimodal: boolean;
  modelUsed: string;
  latencyMs: number;
  results: SemanticSearchResultItem[];
}

interface SemanticSearchPanelProps {
  language: Language;
  liveFaCache?: Record<string, string>;
  onSearch: (payload: {
    query: string;
    imageBase64?: string;
    imageMimeType?: string;
  }) => Promise<SemanticSearchPayload>;
  onSelectOpportunity?: (oppId: string) => void;
  onSelectCompany?: (companyId: string) => void;
}

export const SemanticSearchPanel: React.FC<SemanticSearchPanelProps> = ({
  language,
  liveFaCache,
  onSearch,
  onSelectOpportunity,
  onSelectCompany,
}) => {
  const isFa = language === 'fa';
  const loc = (s: string | null | undefined) => localizeContent(s, language, liveFaCache);
  const fileRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [imageFileName, setImageFileName] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [imageMimeType, setImageMimeType] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<SemanticSearchPayload | null>(null);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError(
        tx(language, 'Image must be smaller than 6 MB.', 'حجم تصویر باید کمتر از ۶ مگابایت باشد.')
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      const parts = dataUrl.split(',');
      if (parts.length === 2) {
        setImageBase64(parts[1]);
        setImageMimeType(file.type || 'image/png');
        setImageFileName(file.name);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImageBase64(undefined);
    setImageMimeType(undefined);
    setImageFileName(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const executeSearch = async (customQuery?: string) => {
    const q = (customQuery ?? query).trim();
    if (!q && !imageBase64) return;
    if (customQuery !== undefined) setQuery(customQuery);
    setLoading(true);
    setError(null);
    try {
      const res = await onSearch({ query: q, imageBase64, imageMimeType });
      setResponse(res);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : tx(language, 'Semantic search failed.', 'جست‌وجوی معنایی با خطا مواجه شد.')
      );
    } finally {
      setLoading(false);
    }
  };

  const presets = isFa
    ? [
        'توزیع‌کننده آلمانی تجهیزات تله‌متری و استاندارد VDE',
        'انطباق CBAM اتحادیه اروپا، لجستیک دریایی سبز و بندر روتردام',
        'زنجیره سرد زیست‌دارویی GDP و آزمایشگاه کنترل کیفیت',
      ]
    : [
        'German industrial telemetry distributor with VDE compliance',
        'EU CBAM border compliance and Rotterdam green maritime corridor',
        'Cold-chain GDP biopharma logistics and quality testing',
      ];

  return (
    <section
      className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
      data-testid="semantic-search-panel"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#0B1B34] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#9A7426]" aria-hidden="true" />
            {tx(
              language,
              'Smart Semantic & Multimodal Search',
              'جست‌وجو و تطبیق معنایی هوشمند (متنی و تصویری)'
            )}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {tx(
              language,
              'Matches natural-language needs or uploaded product images against authorized companies, opportunities, and trade signals by cosine similarity.',
              'نیازهای تجاری به زبان طبیعی یا تصویر محصول/کاتالوگ را بر اساس شباهت برداری (Cosine Similarity) با شرکت‌های مجاز، فرصت‌ها و اخبار تجاری تطبیق می‌دهد.'
            )}
          </p>
        </div>
        {response && (
          <span className="text-[11px] font-mono-tabular text-slate-500 whitespace-nowrap">
            {response.modelUsed} · {response.latencyMs}ms
          </span>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void executeSearch();
        }}
        className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" aria-hidden="true" />
          <input
            type="text"
            aria-label={tx(language, 'Semantic search query', 'عبارت جست‌وجوی معنایی')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tx(
              language,
              'Describe a capability, regulation, market need, or attach a product photo...',
              'یک توانمندی، مقررات (مثل CBAM یا آفلاتوکسین)، نیاز بازار را بنویسید یا تصویر پیوست کنید...'
            )}
            className="w-full ps-9 pe-3 py-2 text-sm border border-slate-300 rounded-md text-[#0B1B34]"
          />
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleImagePick}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium border border-slate-300 text-[#0B1B34] rounded-md hover:bg-slate-50 whitespace-nowrap"
        >
          <ImagePlus className="w-3.5 h-3.5 text-[#9A7426]" aria-hidden="true" />
          {imageFileName
            ? imageFileName.slice(0, 18)
            : tx(language, 'Attach Image', 'پیوست تصویر')}
        </button>

        {imageFileName && (
          <button
            type="button"
            onClick={clearImage}
            aria-label={tx(language, 'Remove image', 'حذف تصویر')}
            className="p-2 text-slate-500 hover:text-red-600 border border-slate-200 rounded-md"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="submit"
          disabled={loading || (!query.trim() && !imageBase64)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#0B1B34] text-white rounded-md hover:bg-[#132A4F] disabled:opacity-50 whitespace-nowrap"
        >
          {loading
            ? tx(language, 'Matching...', 'در حال تطبیق...')
            : tx(language, 'Smart Match', 'تطبیق معنایی')}
        </button>
      </form>

      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className="text-slate-500">{tx(language, 'Try:', 'پیشنهاد:')}</span>
        {presets.map((p) => (
          <button
            key={p}
            type="button"
            disabled={loading}
            onClick={() => void executeSearch(p)}
            className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200/80 text-slate-700 transition-colors text-start"
          >
            {p}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700">
          {error}
        </div>
      )}

      {response && (
        <div className="pt-3 border-t border-slate-200 space-y-2.5" data-testid="semantic-search-results">
          <div className="text-xs font-semibold text-[#0B1B34]">
            {isFa
              ? `برترین نتایج تطبیق معنایی (${response.results.length} مورد)`
              : `Top Semantic Matches (${response.results.length} ranked by cosine similarity)`}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {response.results.map((item) => {
              const typeLabel =
                item.entityType === 'company'
                  ? tx(language, 'Company', 'شرکت')
                  : item.entityType === 'opportunity'
                    ? tx(language, 'Opportunity', 'فرصت تجاری')
                    : tx(language, 'Trade Signal', 'خبر / سیگنال تجاری');
              return (
                <div
                  key={`${item.entityType}-${item.id}`}
                  className="border border-slate-200 rounded-lg p-3.5 bg-[#FAFBFD] flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#9A7426]">{typeLabel}</span>
                      <span className="font-mono-tabular font-semibold text-[#0B1B34]" dir="ltr">
                        {item.similarityPercent}% {tx(language, 'match', 'تطابق')}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#B68D3A] rounded-full"
                        style={{ width: `${Math.max(8, item.similarityPercent)}%` }}
                      />
                    </div>
                    <h3 className="text-sm font-semibold text-[#0B1B34] pt-1">
                      {loc(item.title)}
                    </h3>
                    <div className="text-[11px] text-slate-500">{loc(item.subtitle)}</div>
                    <p className="text-xs text-slate-600 line-clamp-2">{loc(item.snippet)}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 text-[11px]">
                    <span className="text-slate-400">
                      {item.isDemoData
                        ? tx(language, 'Demo Data', 'داده نمایشی')
                        : tx(language, 'Verified / Curated', 'رکورد معتبر')}
                    </span>
                    {item.entityType === 'opportunity' && onSelectOpportunity && (
                      <button
                        type="button"
                        onClick={() => onSelectOpportunity(item.id)}
                        className="font-medium text-[#0B1B34] hover:text-[#9A7426] hover:underline"
                      >
                        {tx(language, 'Open Workspace', 'باز کردن میز کار')}
                      </button>
                    )}
                    {item.entityType === 'company' && onSelectCompany && (
                      <button
                        type="button"
                        onClick={() => onSelectCompany(item.id)}
                        className="font-medium text-[#0B1B34] hover:text-[#9A7426] hover:underline"
                      >
                        {tx(language, 'Inspect Profile', 'مشاهده پروفایل')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
