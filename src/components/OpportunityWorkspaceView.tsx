import React, { useState } from 'react';
import { Calendar, CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react';
import {
  Language,
  OPPORTUNITY_STAGES,
  OpportunityDTO,
  OpportunityStage,
} from '../types/nexus';
import { TRANSLATIONS } from '../i18n/translations';
import { localizeContent, tx } from '../i18n/persianData';

interface OpportunityWorkspaceViewProps {
  opportunities: OpportunityDTO[];
  selectedOpportunityId: string | null;
  onSelectOpportunity: (id: string) => void;
  language: Language;
  liveFaCache?: Record<string, string>;
  onProposeIntroduction: (oppId: string) => Promise<void>;
  onApproveIntroduction: (oppId: string, initiateOutreach: boolean) => Promise<void>;
  onTransitionStage: (oppId: string, stage: OpportunityStage, note?: string) => Promise<void>;
  onScheduleMeeting: (
    oppId: string,
    payload: { title: string; scheduledFor: string; participants: string; notes: string }
  ) => Promise<void>;
  onRecordOutcome: (
    oppId: string,
    payload: {
      status: 'won' | 'lost';
      summary: string;
      estimatedValueEur: string;
      isEstimate: boolean;
      lessonsLearned: string;
    }
  ) => Promise<void>;
}

export const OpportunityWorkspaceView: React.FC<OpportunityWorkspaceViewProps> = ({
  opportunities,
  selectedOpportunityId,
  onSelectOpportunity,
  language,
  liveFaCache,
  onProposeIntroduction,
  onApproveIntroduction,
  onTransitionStage,
  onScheduleMeeting,
  onRecordOutcome,
}) => {
  const t = TRANSLATIONS[language];
  const loc = (text: string) => localizeContent(text, language, liveFaCache);
  const selected =
    opportunities.find((o) => o.id === selectedOpportunityId) ?? opportunities[0] ?? null;

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Meeting form state
  const [meetingTitle, setMeetingTitle] = useState('Executive Bilateral Introduction Call');
  const [meetingDate, setMeetingDate] = useState('2026-12-18');
  const [meetingNotes, setMeetingNotes] = useState(
    'Review technical certification scope, German distributor territory, and pilot timeline.'
  );

  // Outcome form state
  const [outcomeStatus, setOutcomeStatus] = useState<'won' | 'lost'>('won');
  const [outcomeSummary, setOutcomeSummary] = useState(
    'Executed DACH distribution framework agreement and confirmed initial 2-substation German pilot order.'
  );
  const [outcomeValue, setOutcomeValue] = useState('850000');
  const [outcomeIsEstimate, setOutcomeIsEstimate] = useState(true);
  const [outcomeLessons, setOutcomeLessons] = useState(
    'Early VDE pre-compliance alignment via WTC Barcelona–WTC Hamburg desk accelerated bilateral trust.'
  );

  const runAction = async (label: string, fn: () => Promise<void>, successMessage: string) => {
    setBusyAction(label);
    setError(null);
    setNotice(null);
    try {
      await fn();
      setNotice(successMessage);
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : tx(language, 'Action failed.', 'عملیات با خطا مواجه شد.')
      );
    } finally {
      setBusyAction(null);
    }
  };

  if (!selected) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-sm text-slate-500">
        {tx(
          language,
          'No opportunities available in your authorized WTC tenant scope.',
          'هیچ فرصتی در محدوده مجاز مرکز WTC شما ثبت نشده است.'
        )}
      </div>
    );
  }

  const humanApproved =
    selected.humanReviewStatus === 'approved' || Boolean(selected.proposedIntroduction?.approvedBy);

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200 space-y-1">
        <p className="text-xs font-medium text-[#9A7426]">
          {tx(
            language,
            '11-Stage Execution Lifecycle · Mandatory Human Approval Gate · Outcome Attribution',
            'چرخه اجرای ۱۱ مرحله‌ای · دروازه تأیید انسانی الزامی · ثبت نتایج تجاری'
          )}
        </p>
        <h1 className="text-2xl lg:text-3xl font-semibold text-[#0B1B34] tracking-tight">
          {t.nav.workspace}
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          {tx(
            language,
            'Manage opportunity validation, review supporting evidence and gaps, enforce human authorization before external outreach, schedule meetings, and record real commercial outcomes.',
            'اعتبارسنجی فرصت‌ها، بررسی شواهد و شکاف‌های اطلاعاتی، اعمال تأیید انسانی پیش از هرگونه تماس بیرونی، زمان‌بندی جلسات و ثبت نتایج تجاری واقعی را مدیریت کنید.'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Pipeline Selector Sidebar */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-[760px] overflow-y-auto">
          {opportunities.map((opp) => {
            const active = opp.id === selected.id;
            return (
              <button
                key={opp.id}
                type="button"
                onClick={() => {
                  onSelectOpportunity(opp.id);
                  setError(null);
                  setNotice(null);
                }}
                className={`w-full text-start p-4 transition-colors ${
                  active ? 'bg-slate-50' : 'hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono-tabular font-medium text-[#0B1B34]">{opp.code}</span>
                  <span>{t.stages[opp.stage]}</span>
                </div>
                <div className="text-sm font-semibold text-[#0B1B34] mt-1">{loc(opp.title)}</div>
                <div className="text-xs text-slate-500 mt-1">
                  {loc(opp.geographicMarket)} · {t.classifications[opp.classification]}
                </div>
              </button>
            );
          })}
        </aside>

        {/* Active Opportunity Workspace */}
        <div className="lg:col-span-8 space-y-6">
          {error && (
            <div role="alert" className="p-3.5 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800">
              {notice}
            </div>
          )}

          {/* Core Summary & 11-Stage Transition Bar */}
          <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs text-slate-500">
                  <span className="font-mono-tabular font-semibold text-[#0B1B34]">{selected.code}</span>
                  {' · '}
                  <span className="text-[#9A7426] font-medium">
                    {t.classifications[selected.classification]}
                  </span>
                  {' · '}
                  <span>
                    {tx(language, 'Owner:', 'مسئول:')} {selected.ownerName}
                  </span>
                  {' · '}
                  <span className="whitespace-nowrap">
                    {selected.isDemoData
                      ? tx(language, 'Demo Data', 'داده نمایشی')
                      : tx(language, 'Verified Record', 'رکورد تأییدشده')}
                  </span>
                </div>
                <h2 className="text-xl font-semibold text-[#0B1B34]">{loc(selected.title)}</h2>
                <p className="text-sm text-slate-600">{loc(selected.description)}</p>
              </div>
              <div className="text-end shrink-0">
                <div className="text-xs text-slate-500">
                  {tx(language, 'Current Stage', 'مرحله فعلی')}
                </div>
                <div className="text-sm font-semibold text-[#0B1B34] mt-0.5" data-testid="opportunity-stage">
                  {t.stages[selected.stage]}
                </div>
                <div className="text-xs text-slate-500 font-mono-tabular mt-0.5">
                  {tx(language, 'Confidence:', 'اطمینان:')} {selected.confidenceLevel}% ·{' '}
                  {loc(selected.evidenceFreshness)}
                </div>
              </div>
            </div>

            {/* Stage Stepper Selector */}
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#0B1B34]">
                  {tx(language, 'Lifecycle Stage Control', 'کنترل مراحل چرخه عمر')}
                </span>
                <span className="text-slate-500">
                  {humanApproved
                    ? language === 'fa'
                      ? `دروازه تأیید انسانی توسط ${selected.reviewedBy ?? selected.proposedIntroduction?.approvedBy} تأیید شد`
                      : `Human Gate Approved by ${selected.reviewedBy ?? selected.proposedIntroduction?.approvedBy}`
                    : tx(
                        language,
                        'Human Approval Required Before Outreach / Closing',
                        'پیش از ارسال معرفی یا نهایی‌سازی، تأیید انسانی الزامی است'
                      )}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {OPPORTUNITY_STAGES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={busyAction !== null || selected.stage === st}
                    onClick={() =>
                      runAction(
                        `stage-${st}`,
                        () => onTransitionStage(selected.id, st),
                        language === 'fa'
                          ? `فرصت به مرحله «${t.stages[st]}» منتقل شد.`
                          : `Opportunity moved to "${t.stages[st]}".`
                      )
                    }
                    className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors ${
                      selected.stage === st
                        ? 'bg-[#0B1B34] text-white border-[#0B1B34]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {t.stages[st]}
                  </button>
                ))}
              </div>
            </div>

            {/* Evidence, Missing Info, Risks */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-slate-100 text-xs">
              <div className="space-y-2">
                <h3 className="font-semibold text-[#0B1B34]">
                  {language === 'fa'
                    ? `شواهد پشتیبان (${selected.supportingEvidence.length})`
                    : `Supporting Evidence (${selected.supportingEvidence.length})`}
                </h3>
                {selected.supportingEvidence.length === 0 ? (
                  <p className="text-slate-500">
                    {tx(language, 'No verified evidence linked yet.', 'هنوز شاهد تأییدشده‌ای ثبت نشده است.')}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {selected.supportingEvidence.map((ev) => (
                      <li key={ev.id} className="border border-slate-100 rounded p-2.5 bg-slate-50/70">
                        <p className="text-slate-700">{loc(ev.claim)}</p>
                        <div className="text-[11px] text-slate-500 mt-1">
                          {tx(language, 'Source:', 'منبع:')} {loc(ev.sourceRef)} ·{' '}
                          {ev.verified
                            ? tx(language, 'Verified', 'تأییدشده')
                            : tx(language, 'Unverified', 'تأییدنشده')}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-amber-800 mb-1">
                    {language === 'fa'
                      ? `اطلاعات ناقص (${selected.missingInformation.length})`
                      : `Missing Information (${selected.missingInformation.length})`}
                  </h3>
                  {selected.missingInformation.length === 0 ? (
                    <p className="text-slate-500">
                      {tx(language, 'No open information gaps recorded.', 'هیچ شکاف اطلاعاتی باز ثبت نشده است.')}
                    </p>
                  ) : (
                    <ul className="list-disc ps-4 space-y-1 text-slate-700">
                      {selected.missingInformation.map((m, i) => (
                        <li key={i}>{loc(m)}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <h3 className="font-semibold text-[#0B1B34] mb-1">
                    {tx(language, 'Potential Risks & Next Action', 'ریسک‌های بالقوه و اقدام بعدی')}
                  </h3>
                  <ul className="list-disc ps-4 space-y-1 text-slate-600 mb-2">
                    {selected.potentialRisks.map((r, i) => (
                      <li key={i}>{loc(r)}</li>
                    ))}
                  </ul>
                  <p className="text-[#0B1B34] font-medium">
                    {tx(language, 'Recommended Next Action:', 'اقدام پیشنهادی بعدی:')}{' '}
                    {loc(selected.recommendedNextAction)}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Mandatory Human Approval Gate for Proposed Introduction */}
          <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#0B1B34] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#9A7426]" aria-hidden="true" />
                  {tx(
                    language,
                    'Bilateral Introduction & Mandatory Human Approval Gate',
                    'معرفی تجاری دوجانبه و دروازه الزامی تأیید انسانی'
                  )}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {tx(
                    language,
                    'No external message or introduction may be sent automatically without explicit human authorization.',
                    'هیچ پیام یا معرفی تجاری بیرونی بدون مجوز صریح انسانی به‌صورت خودکار ارسال نخواهد شد.'
                  )}
                </p>
              </div>
              {!selected.proposedIntroduction && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() =>
                    runAction(
                      'propose-intro',
                      () => onProposeIntroduction(selected.id),
                      tx(
                        language,
                        'Proposed introduction draft generated. Explicit human approval is now required before sending.',
                        'پیش‌نویس معرفی دوجانبه ایجاد شد. پیش از ارسال، تأیید صریح انسانی الزامی است.'
                      )
                    )
                  }
                  className="px-3.5 py-2 text-xs font-medium bg-[#0B1B34] text-white rounded-md hover:bg-[#132A4F] whitespace-nowrap"
                >
                  {busyAction === 'propose-intro'
                    ? tx(language, 'Drafting...', 'در حال تهیه پیش‌نویس...')
                    : t.actions.proposeIntro}
                </button>
              )}
            </div>

            {selected.proposedIntroduction && (
              <div className="border border-slate-200 rounded-md p-4 bg-[#FAFBFD] space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                  <span className="font-semibold text-[#0B1B34]">
                    {loc(selected.proposedIntroduction.subject)}
                  </span>
                  <span
                    className={
                      selected.proposedIntroduction.approvedBy
                        ? 'text-emerald-700 font-semibold'
                        : 'text-amber-800 font-semibold'
                    }
                  >
                    {selected.proposedIntroduction.approvedBy
                      ? language === 'fa'
                        ? `تأییدشده توسط ${selected.proposedIntroduction.approvedBy}`
                        : `Approved by ${selected.proposedIntroduction.approvedBy}`
                      : tx(language, 'Pending Human Authorization', 'در انتظار مجوز انسانی')}
                  </span>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-slate-700 leading-relaxed">
                  {loc(selected.proposedIntroduction.draftMessage)}
                </pre>

                {!selected.proposedIntroduction.sentAt && (
                  <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-3">
                    {!selected.proposedIntroduction.approvedBy && (
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          runAction(
                            'approve-only',
                            () => onApproveIntroduction(selected.id, false),
                            tx(
                              language,
                              'Introduction approved by human reviewer (stage updated to Approved for Introduction).',
                              'معرفی توسط ارزیاب انسانی تأیید شد (مرحله به «تأییدشده برای معرفی» به‌روزرسانی گردید).'
                            )
                          )
                        }
                        className="px-3.5 py-2 text-xs font-medium border border-[#0B1B34] text-[#0B1B34] bg-white rounded-md hover:bg-slate-50"
                      >
                        {t.actions.approveIntro}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        runAction(
                          'approve-send',
                          () => onApproveIntroduction(selected.id, true),
                          tx(
                            language,
                            'Human approval recorded and bilateral introduction logged as initiated.',
                            'تأیید انسانی ثبت شد و معرفی تجاری دوجانبه به‌عنوان آغازشده ثبت گردید.'
                          )
                        )
                      }
                      className="px-4 py-2 text-xs font-medium bg-[#0B1B34] text-white rounded-md hover:bg-[#132A4F]"
                    >
                      {t.actions.approveAndSend}
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Meetings & Commercial Outcome Execution Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Schedule Meeting */}
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <h3 className="text-sm font-semibold text-[#0B1B34] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#9A7426]" aria-hidden="true" />
                {language === 'fa'
                  ? `جلسات (${selected.meetings.length})`
                  : `Meetings (${selected.meetings.length})`}
              </h3>

              {selected.meetings.length > 0 && (
                <ul className="space-y-2 text-xs">
                  {selected.meetings.map((m) => (
                    <li key={m.id} className="border border-slate-100 rounded p-2.5 bg-slate-50/70">
                      <div className="font-semibold text-[#0B1B34]">{loc(m.title)}</div>
                      <div className="text-slate-500 font-mono-tabular mt-0.5">
                        {m.scheduledFor.slice(0, 10)} · {loc(m.status)}
                      </div>
                      <p className="text-slate-600 mt-1">{loc(m.notes)}</p>
                    </li>
                  ))}
                </ul>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(
                    'meeting',
                    () =>
                      onScheduleMeeting(selected.id, {
                        title: meetingTitle,
                        scheduledFor: meetingDate,
                        participants: `${selected.leadCompanyName}, ${selected.counterpartyCompanyName ?? 'Partner'}`,
                        notes: meetingNotes,
                      }),
                    tx(
                      language,
                      'Bilateral meeting scheduled and saved.',
                      'جلسه تجاری دوجانبه زمان‌بندی و ثبت شد.'
                    )
                  );
                }}
                className="space-y-2.5 pt-2 border-t border-slate-100 text-xs"
              >
                <label className="block">
                  <span className="text-slate-600 font-medium">
                    {tx(language, 'Meeting Title', 'عنوان جلسه')}
                  </span>
                  <input
                    type="text"
                    value={meetingTitle}
                    onChange={(e) => setMeetingTitle(e.target.value)}
                    className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 text-[#0B1B34]"
                  />
                </label>
                <label className="block">
                  <span className="text-slate-600 font-medium">
                    {tx(language, 'Scheduled Date', 'تاریخ برگزاری')}
                  </span>
                  <input
                    type="date"
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 text-[#0B1B34]"
                  />
                </label>
                <label className="block">
                  <span className="text-slate-600 font-medium">
                    {tx(language, 'Agenda / Notes', 'دستور جلسه و یادداشت‌ها')}
                  </span>
                  <textarea
                    rows={2}
                    value={meetingNotes}
                    onChange={(e) => setMeetingNotes(e.target.value)}
                    className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 text-[#0B1B34]"
                  />
                </label>
                <button
                  type="submit"
                  disabled={busyAction !== null}
                  className="w-full py-2 font-medium bg-white border border-[#0B1B34] text-[#0B1B34] rounded-md hover:bg-slate-50"
                >
                  {t.actions.scheduleMeeting}
                </button>
              </form>
            </section>

            {/* Record Commercial Outcome */}
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <h3 className="text-sm font-semibold text-[#0B1B34] flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-[#9A7426]" aria-hidden="true" />
                {tx(language, 'Commercial Outcome Attribution', 'ثبت و انتساب نتیجه تجاری')}
              </h3>

              {selected.recordedOutcome ? (
                <div className="border border-emerald-200 bg-emerald-50/60 rounded p-4 space-y-2 text-xs" data-testid="recorded-outcome-card">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    {language === 'fa'
                      ? `نتیجه ثبت‌شده: ${selected.recordedOutcome.status === 'won' ? 'موفق (بسته‌شده)' : 'ناموفق'}`
                      : `Outcome Recorded: ${selected.recordedOutcome.status.toUpperCase()}`}
                  </div>
                  <p className="text-slate-700">{loc(selected.recordedOutcome.summary)}</p>
                  {selected.recordedOutcome.estimatedValueEur !== null && (
                    <div className="font-mono-tabular font-semibold text-[#0B1B34]">
                      €{selected.recordedOutcome.estimatedValueEur.toLocaleString()} (
                      {selected.recordedOutcome.isEstimate
                        ? tx(language, 'Estimated Value', 'ارزش برآوردی')
                        : tx(language, 'Confirmed Value', 'ارزش قطعی‌شده')}
                      )
                    </div>
                  )}
                  <p className="text-slate-600">
                    {tx(language, 'Lessons Learned:', 'درس‌آموخته‌ها:')}{' '}
                    {loc(selected.recordedOutcome.lessonsLearned)}
                  </p>
                  <div className="text-[11px] text-slate-500">
                    {language === 'fa'
                      ? `ثبت توسط ${selected.recordedOutcome.recordedBy} در تاریخ ${selected.recordedOutcome.recordedAt.slice(0, 10)}`
                      : `Recorded by ${selected.recordedOutcome.recordedBy} on ${selected.recordedOutcome.recordedAt.slice(0, 10)}`}
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runAction(
                      'outcome',
                      () =>
                        onRecordOutcome(selected.id, {
                          status: outcomeStatus,
                          summary: outcomeSummary,
                          estimatedValueEur: outcomeValue,
                          isEstimate: outcomeIsEstimate,
                          lessonsLearned: outcomeLessons,
                        }),
                      tx(
                        language,
                        'Commercial outcome saved and reflected on the Executive Dashboard.',
                        'نتیجه تجاری ثبت شد و در داشبورد اجرایی منعکس گردید.'
                      )
                    );
                  }}
                  className="space-y-2.5 text-xs"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-slate-600 font-medium">
                        {tx(language, 'Outcome Status', 'وضعیت نتیجه')}
                      </span>
                      <select
                        value={outcomeStatus}
                        onChange={(e) => setOutcomeStatus(e.target.value as 'won' | 'lost')}
                        className="mt-1 w-full border border-slate-300 rounded px-2 py-1.5 bg-white text-[#0B1B34]"
                      >
                        <option value="won">
                          {tx(language, 'Closed — Won', 'بسته‌شده — موفق')}
                        </option>
                        <option value="lost">
                          {tx(language, 'Closed — Lost', 'بسته‌شده — ناموفق')}
                        </option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-slate-600 font-medium">
                        {tx(language, 'Value (EUR)', 'ارزش (یورو)')}
                      </span>
                      <input
                        type="number"
                        value={outcomeValue}
                        onChange={(e) => setOutcomeValue(e.target.value)}
                        className="mt-1 w-full border border-slate-300 rounded px-2 py-1.5 font-mono-tabular text-[#0B1B34]"
                      />
                    </label>
                  </div>
                  <label className="flex items-center gap-2 text-slate-600">
                    <input
                      type="checkbox"
                      checked={outcomeIsEstimate}
                      onChange={(e) => setOutcomeIsEstimate(e.target.checked)}
                    />
                    {tx(
                      language,
                      'Mark financial figure explicitly as an estimate',
                      'ثبت صریح رقم مالی به‌عنوان برآورد تخمینی'
                    )}
                  </label>
                  <label className="block">
                    <span className="text-slate-600 font-medium">
                      {tx(language, 'Outcome Summary', 'خلاصه نتیجه تجاری')}
                    </span>
                    <textarea
                      rows={2}
                      value={outcomeSummary}
                      onChange={(e) => setOutcomeSummary(e.target.value)}
                      className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 text-[#0B1B34]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-slate-600 font-medium">
                      {tx(language, 'Institutional Lessons Learned', 'درس‌آموخته‌های سازمانی')}
                    </span>
                    <input
                      type="text"
                      value={outcomeLessons}
                      onChange={(e) => setOutcomeLessons(e.target.value)}
                      className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 text-[#0B1B34]"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={busyAction !== null}
                    className="w-full py-2 font-medium bg-[#0B1B34] text-white rounded-md hover:bg-[#132A4F]"
                  >
                    {t.actions.recordOutcome}
                  </button>
                </form>
              )}
            </section>
          </div>

          {/* Audit & Assessment History */}
          <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#0B1B34]">
              {language === 'fa'
                ? `تاریخچه نسخه‌بندی‌شده ارزیابی و اجرا (${selected.assessmentHistory.length})`
                : `Versioned Assessment & Execution History (${selected.assessmentHistory.length})`}
            </h3>
            <ul className="divide-y divide-slate-100 text-xs">
              {selected.assessmentHistory
                .slice()
                .reverse()
                .map((h, i) => (
                  <li key={i} className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div>
                      <span className="font-medium text-[#0B1B34]">{loc(h.stage)}</span> ·{' '}
                      <span className="text-slate-600">{loc(h.note)}</span>
                    </div>
                    <span className="text-slate-400 font-mono-tabular whitespace-nowrap">
                      {h.actor} · {h.timestamp.slice(0, 16).replace('T', ' ')}
                    </span>
                  </li>
                ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};

