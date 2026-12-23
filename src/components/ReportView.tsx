import React, { useMemo, useState } from 'react';
import {
  Ban,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  HelpCircle,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import {
  ClinicalDecisionResult,
  PatientCase,
  ReportItemEntry,
  ReportSemanticColor,
  ReportSemanticKind,
} from '../models/clinical';
import { renderReportToAnonymizedPdfBytes } from '../report/anonymizedPdfExporter';
import { generateOutpatientReport } from '../report/reportGenerator';
import { buildStructuredClinicalReport } from '../report/structuredReportBuilder';

interface ReportViewProps {
  patientCase: PatientCase;
  decision: ClinicalDecisionResult;
  aiExplanation: string | null;
}

function getItemVisualStyle(
  color: ReportSemanticColor,
  kind: ReportSemanticKind
): {
  container: string;
  labelClass: string;
  valueBox: string;
  isContraindicatedProc: boolean;
} {
  // Explicit visual separation between a pathologic imaging/clinical parameter vs. a contraindicated surgical procedure
  if (kind === 'procedure_contraindicated') {
    return {
      container:
        'border-red-400 dark:border-red-700/80 bg-red-50/75 dark:bg-red-950/35 print:border-red-400 print:bg-red-50/70',
      labelClass: 'text-red-900 dark:text-red-200 font-bold tracking-tight print:text-red-900',
      valueBox:
        'bg-red-900 dark:bg-red-700 text-white border border-red-950 dark:border-red-500 px-2 py-0.5 rounded-[4px] print:bg-red-900 print:text-white',
      isContraindicatedProc: true,
    };
  }

  if (kind === 'parameter') {
    switch (color) {
      case 'green':
        return {
          container:
            'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/35 dark:bg-emerald-950/25 print:border-emerald-200 print:bg-emerald-50/35',
          labelClass:
            'text-emerald-800 dark:text-emerald-300 font-semibold print:text-emerald-800',
          valueBox:
            'bg-[var(--ot-surface-card)] text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700/70 px-2 py-0.5 rounded-[4px]',
          isContraindicatedProc: false,
        };
      case 'orange':
        return {
          container:
            'border-amber-200 dark:border-amber-800/60 bg-amber-50/35 dark:bg-amber-950/25 print:border-amber-200 print:bg-amber-50/35',
          labelClass:
            'text-amber-800 dark:text-amber-300 font-semibold print:text-amber-800',
          valueBox:
            'bg-[var(--ot-surface-card)] text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700/70 px-2 py-0.5 rounded-[4px]',
          isContraindicatedProc: false,
        };
      case 'red':
        return {
          container:
            'border-rose-300 dark:border-rose-800/70 bg-rose-50/45 dark:bg-rose-950/30 print:border-rose-300 print:bg-rose-50/45',
          labelClass:
            'text-rose-800 dark:text-rose-300 font-semibold print:text-rose-800',
          valueBox:
            'bg-[var(--ot-surface-card)] text-rose-900 dark:text-rose-200 border border-rose-300 dark:border-rose-700/80 px-2 py-0.5 rounded-[4px]',
          isContraindicatedProc: false,
        };
      case 'gray':
        return {
          container:
            'border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)]',
          labelClass: 'text-[var(--ot-text-muted)] font-semibold',
          valueBox:
            'bg-[var(--ot-surface-card)] text-[var(--ot-text-secondary)] border border-[var(--ot-border-strong)] px-2 py-0.5 rounded-[4px]',
          isContraindicatedProc: false,
        };
    }
  }

  switch (color) {
    case 'green':
      return {
        container:
          'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/45 dark:bg-emerald-950/25 print:border-emerald-200 print:bg-emerald-50/45',
        labelClass:
          'text-emerald-800 dark:text-emerald-300 font-semibold print:text-emerald-800',
        valueBox: 'text-[var(--ot-text-primary)] font-medium',
        isContraindicatedProc: false,
      };
    case 'orange':
      return {
        container:
          'border-amber-200 dark:border-amber-800/60 bg-amber-50/45 dark:bg-amber-950/25 print:border-amber-200 print:bg-amber-50/45',
        labelClass:
          'text-amber-800 dark:text-amber-300 font-semibold print:text-amber-800',
        valueBox: 'text-[var(--ot-text-primary)] font-medium',
        isContraindicatedProc: false,
      };
    case 'red':
      return {
        container:
          'border-rose-300 dark:border-rose-800/70 bg-rose-50/50 dark:bg-rose-950/30 print:border-rose-300 print:bg-rose-50/50',
        labelClass:
          'text-rose-800 dark:text-rose-300 font-semibold print:text-rose-800',
        valueBox: 'text-rose-950 dark:text-rose-100 font-semibold print:text-rose-950',
        isContraindicatedProc: false,
      };
    case 'gray':
      return {
        container:
          'border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)]',
        labelClass: 'text-[var(--ot-text-muted)] font-semibold',
        valueBox: 'text-[var(--ot-text-secondary)] font-medium',
        isContraindicatedProc: false,
      };
  }
}

export const ReportView: React.FC<ReportViewProps> = ({
  patientCase,
  decision,
  aiExplanation,
}) => {
  const [anonymized, setAnonymized] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pdfExporting, setPdfExporting] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [showPlainTextNis, setShowPlainTextNis] = useState(false);
  const [openWhyIds, setOpenWhyIds] = useState<Record<string, boolean>>({});
  const [openEvidenceIds, setOpenEvidenceIds] = useState<Record<string, boolean>>({});

  const report = useMemo(
    () => generateOutpatientReport(patientCase, decision, aiExplanation, { anonymized }),
    [patientCase, decision, aiExplanation, anonymized]
  );

  const structured = report.structuredReport;

  const toggleWhy = (itemId: string) => {
    setOpenWhyIds((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const toggleEvidence = (itemId: string) => {
    setOpenEvidenceIds((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(report.plainTextCs);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadAnonymizedPdf = async () => {
    setPdfExporting(true);
    setPdfError(null);
    try {
      const anonStructured = buildStructuredClinicalReport(patientCase, decision, {
        anonymized: true,
      });
      const pdfBytes = await renderReportToAnonymizedPdfBytes(anonStructured);
      const copyBuffer = new Uint8Array(pdfBytes).buffer;
      const blob = new Blob([copyBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pftp-anonymizovany-report-${patientCase.side}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setPdfError(
        'Export do PDF se nezdařil. Pro uložení do PDF můžete použít také tlačítko Tisk.'
      );
    } finally {
      setPdfExporting(false);
    }
  };

  const renderItem = (item: ReportItemEntry) => {
    const style = getItemVisualStyle(item.semanticColor, item.semanticKind);
    const whyOpen = Boolean(openWhyIds[item.id]);
    const evidenceOpen = Boolean(openEvidenceIds[item.id]);

    return (
      <div
        key={item.id}
        className={`rounded-[var(--ot-radius-control)] border p-3 space-y-2 ${style.container}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {style.isContraindicatedProc && (
                <Ban
                  className="w-3.5 h-3.5 text-red-900 dark:text-red-300 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span className="font-display font-bold text-[var(--ot-text-primary)] text-[13px]">
                {item.titleCs}
              </span>
              <span className="text-[var(--ot-border-strong)]" aria-hidden="true">
                ·
              </span>
              <span className={`text-[11px] ${style.labelClass}`}>{item.semanticLabelCs}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className={`font-mono-tabular text-xs ${style.valueBox}`}>
                {item.valueOrStatusCs}
              </span>
            </div>

            <p className="text-xs text-[var(--ot-text-secondary)] leading-relaxed pt-0.5">
              {item.summaryCs}
            </p>
          </div>

          <div className="no-print flex items-center gap-1.5 shrink-0 pt-0.5">
            <button
              type="button"
              onClick={() => toggleWhy(item.id)}
              aria-expanded={whyOpen}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-[var(--ot-radius-control)] border transition-colors whitespace-nowrap cursor-pointer ${
                whyOpen
                  ? 'bg-[var(--ot-text-primary)] text-[var(--ot-bg-canvas)] border-[var(--ot-text-primary)]'
                  : 'bg-[var(--ot-surface-card)] text-[var(--ot-text-secondary)] border-[var(--ot-border-strong)] hover:bg-[var(--ot-surface-subtle)]'
              }`}
            >
              <HelpCircle className="w-3 h-3" />
              <span>Proč?</span>
              {whyOpen ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleEvidence(item.id)}
              aria-expanded={evidenceOpen}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-[var(--ot-radius-control)] border transition-colors whitespace-nowrap cursor-pointer ${
                evidenceOpen
                  ? 'bg-[var(--ot-accent-blue-btn)] text-white border-[var(--ot-accent-blue-btn)]'
                  : 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] border-[var(--ot-accent-blue-border)] hover:bg-[var(--ot-accent-blue-soft)]'
              }`}
            >
              <BookOpen className="w-3 h-3" />
              <span>Evidence</span>
              {evidenceOpen ? (
                <ChevronDown className="w-3 h-3" />
              ) : (
                <ChevronRight className="w-3 h-3" />
              )}
            </button>
          </div>
        </div>

        {/* Expandable "Proč?" Section */}
        {whyOpen && (
          <div className="bg-[var(--ot-surface-card)] border border-[var(--ot-border-hairline)] rounded-[var(--ot-radius-control)] p-3 space-y-2 text-xs">
            <div className="font-display font-semibold text-[var(--ot-text-primary)]">
              Proč? – Aktivované pravidlo, vstupní hodnoty a biomechanika
            </div>

            {item.whyDetails.activatedRules.length > 0 && (
              <div className="space-y-1">
                <div className="font-semibold text-[var(--ot-text-secondary)]">
                  Aktivovaná pravidla:
                </div>
                <ul className="space-y-1 text-[var(--ot-text-secondary)]">
                  {item.whyDetails.activatedRules.map((rule) => (
                    <li key={rule.ruleId} className="leading-relaxed">
                      <span className="font-mono-tabular font-semibold text-[var(--ot-text-primary)]">
                        {rule.ruleId}
                      </span>{' '}
                      –{' '}
                      <span className="font-medium text-[var(--ot-text-primary)]">
                        {rule.titleCs}:
                      </span>{' '}
                      {rule.runtimeDetailCs}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {item.whyDetails.inputValuesCs.length > 0 && (
              <div className="space-y-0.5 pt-1 border-t border-[var(--ot-border-hairline)]">
                <div className="font-semibold text-[var(--ot-text-secondary)]">
                  Zadané vstupní hodnoty případu:
                </div>
                <p className="font-mono-tabular text-[11px] text-[var(--ot-text-primary)]">
                  {item.whyDetails.inputValuesCs.join(' · ')}
                </p>
              </div>
            )}

            <div className="space-y-0.5 pt-1 border-t border-[var(--ot-border-hairline)]">
              <div className="font-semibold text-[var(--ot-text-secondary)]">
                Klinické a biomechanické zdůvodnění:
              </div>
              <p className="text-[var(--ot-text-secondary)] leading-relaxed">
                {item.whyDetails.clinicalBiomechanicalRationaleCs}
              </p>
            </div>
          </div>
        )}

        {/* Expandable "Evidence" Section */}
        {evidenceOpen && (
          <div className="bg-[var(--ot-surface-card)] border border-[var(--ot-accent-blue-border)] rounded-[var(--ot-radius-control)] p-3 space-y-2 text-xs">
            <div className="font-display font-semibold text-[var(--ot-accent-blue)]">
              Evidence – Síla důkazů, omezení, rozpory a primární odkazy
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div>
                <div className="font-semibold text-[var(--ot-text-primary)]">
                  Síla a charakter důkazů:
                </div>
                <p className="text-[var(--ot-text-secondary)] mt-0.5 leading-relaxed">
                  {item.evidenceDetails.evidenceStrengthCs}
                </p>
              </div>
              <div>
                <div className="font-semibold text-[var(--ot-text-primary)]">Omezení evidence:</div>
                <p className="text-[var(--ot-text-muted)] mt-0.5 leading-relaxed">
                  {item.evidenceDetails.evidenceLimitationsCs}
                </p>
              </div>
            </div>

            {item.evidenceDetails.threeDomainSummaryCs && (
              <div className="pt-1.5 border-t border-[var(--ot-border-hairline)] grid grid-cols-1 md:grid-cols-3 gap-2">
                <div className="p-2 rounded-[4px] bg-[var(--ot-surface-subtle)] border border-[var(--ot-border-hairline)]">
                  <div className="font-semibold text-[var(--ot-accent-blue)]">
                    1. Diagnostická evidence
                  </div>
                  <p className="text-[var(--ot-text-secondary)] mt-0.5 leading-relaxed">
                    {item.evidenceDetails.threeDomainSummaryCs.diagnosticCs}
                  </p>
                </div>
                <div className="p-2 rounded-[4px] bg-[var(--ot-surface-subtle)] border border-[var(--ot-border-hairline)]">
                  <div className="font-semibold text-amber-800 dark:text-amber-300">
                    2. Prognostická evidence
                  </div>
                  <p className="text-[var(--ot-text-secondary)] mt-0.5 leading-relaxed">
                    {item.evidenceDetails.threeDomainSummaryCs.prognosticCs}
                  </p>
                </div>
                <div className="p-2 rounded-[4px] bg-[var(--ot-surface-subtle)] border border-[var(--ot-border-hairline)]">
                  <div className="font-semibold text-[var(--ot-accent-teal-dark)]">
                    3. Terapeutická evidence
                  </div>
                  <p className="text-[var(--ot-text-secondary)] mt-0.5 leading-relaxed">
                    {item.evidenceDetails.threeDomainSummaryCs.therapeuticCs}
                  </p>
                </div>
              </div>
            )}

            {item.evidenceDetails.conflictingStudies.length > 0 && (
              <div className="pt-1.5 border-t border-[var(--ot-border-hairline)] space-y-1.5">
                <div className="font-semibold text-amber-800 dark:text-amber-300">
                  Konfliktní či nejednotné výsledky studií:
                </div>
                {item.evidenceDetails.conflictingStudies.map((conf, idx) => (
                  <div
                    key={idx}
                    className="space-y-0.5 text-[var(--ot-text-secondary)] bg-amber-50/50 dark:bg-amber-950/25 p-2 rounded-[4px] border border-amber-200/80 dark:border-amber-800/60"
                  >
                    <div className="font-semibold text-[var(--ot-text-primary)]">{conf.topicCs}</div>
                    <p>
                      <span className="font-medium">Pozice A ({conf.sourceALabel}):</span>{' '}
                      {conf.interpretationACs}{' '}
                      <a
                        href={conf.sourceAUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--ot-accent-blue)] hover:underline inline-flex items-center gap-0.5"
                      >
                        <span>Zdroj</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </p>
                    <p>
                      <span className="font-medium">Pozice B ({conf.sourceBLabel}):</span>{' '}
                      {conf.interpretationBCs}{' '}
                      <a
                        href={conf.sourceBUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--ot-accent-blue)] hover:underline inline-flex items-center gap-0.5"
                      >
                        <span>Zdroj</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </p>
                  </div>
                ))}
              </div>
            )}

            {item.evidenceDetails.citations.length > 0 && (
              <div className="pt-1.5 border-t border-[var(--ot-border-hairline)] space-y-1">
                <div className="font-semibold text-[var(--ot-text-primary)]">
                  Odkazy na studie (DOI / PubMed / PMC):
                </div>
                <ul className="space-y-1">
                  {item.evidenceDetails.citations.map((cit) => (
                    <li
                      key={cit.id}
                      className="flex flex-wrap items-center gap-1.5 text-[var(--ot-text-secondary)]"
                    >
                      <span className="font-medium text-[var(--ot-text-primary)]">
                        {cit.shortLabelCs}
                      </span>
                      <span className="text-[var(--ot-border-strong)]" aria-hidden="true">
                        ·
                      </span>
                      <span>{cit.title}</span>
                      <span className="text-[var(--ot-border-strong)]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[var(--ot-text-muted)]">
                        {cit.sourceTypeLabelCs}, LoE {cit.evidenceLevel}
                      </span>
                      <span className="text-[var(--ot-border-strong)]" aria-hidden="true">
                        ·
                      </span>
                      <a
                        href={cit.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono-tabular text-[var(--ot-accent-blue)] hover:underline font-medium"
                      >
                        <span>{cit.identifierLabel}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Action & Export Toolbar */}
      <div className="no-print ot-card p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-[var(--ot-text-primary)]">
            Výsledný klinický report (9 sekcí)
          </h2>
          <p className="text-xs text-[var(--ot-text-muted)] mt-0.5">
            Přehledný souhrn pro ambulanci s rozbalovacím zdůvodněním „Proč?“, evidencí a anonymizovaným PDF exportem
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-strong)] bg-[var(--ot-surface-subtle)] text-xs font-medium text-[var(--ot-text-primary)] cursor-pointer select-none whitespace-nowrap shrink-0">
            <input
              type="checkbox"
              checked={anonymized}
              onChange={(e) => setAnonymized(e.target.checked)}
              className="rounded border-[var(--ot-border-strong)] text-[var(--ot-accent-blue)] focus:ring-0"
            />
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--ot-accent-teal-dark)]" />
            <span>Anonymizovat náhled a tisk</span>
          </label>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--ot-text-primary)] bg-[var(--ot-surface-card)] border border-[var(--ot-border-strong)] rounded-[var(--ot-radius-control)] hover:bg-[var(--ot-surface-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Zkopírováno pro NIS' : 'Kopírovat text pro NIS'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--ot-text-primary)] bg-[var(--ot-surface-card)] border border-[var(--ot-border-strong)] rounded-[var(--ot-radius-control)] hover:bg-[var(--ot-surface-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{anonymized ? 'Tisk (anonymizovaně)' : 'Tisk'}</span>
          </button>

          <button
            type="button"
            disabled={pdfExporting}
            onClick={handleDownloadAnonymizedPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[var(--ot-accent-blue-btn)] rounded-[var(--ot-radius-control)] hover:bg-[var(--ot-accent-blue-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{pdfExporting ? 'Generuji PDF…' : 'Export anonymizovaného PDF'}</span>
          </button>
        </div>
      </div>

      {pdfError && (
        <div className="no-print ot-card border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/35 p-3 text-xs text-amber-900 dark:text-amber-200">
          {pdfError}
        </div>
      )}

      {/* Printable 9-Section Clinical Report */}
      <div className="print-only-container ot-card p-5 sm:p-7 max-w-5xl mx-auto space-y-5">
        {/* Report Header */}
        <header className="border-b border-[var(--ot-border-hairline)] pb-4 space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ot-accent-blue)]">
              {structured.headerBannerCs}
            </div>
            <div className="font-mono-tabular text-xs text-[var(--ot-text-muted)]">
              {anonymized
                ? '[Datum skryto – anonymizováno]'
                : new Date(structured.generatedAtIso).toLocaleDateString('cs-CZ')}
            </div>
          </div>

          <h2 className="font-display text-lg font-bold text-[var(--ot-text-primary)]">
            {structured.titleCs}
          </h2>

          <p className="text-xs text-[var(--ot-text-secondary)] font-medium">
            {structured.patientContextLineCs}
          </p>

          {structured.redactedFieldsNoticeCs && (
            <p className="text-[11px] text-[var(--ot-accent-teal-dark)] font-medium">
              {structured.redactedFieldsNoticeCs}
            </p>
          )}

          {/* Explicit 4-Color Semantic Legend + Separation of Parameter vs. Contraindicated Procedure */}
          <div className="pt-2 border-t border-[var(--ot-border-hairline)] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300 font-medium print:text-emerald-800">
              <span
                className="w-2.5 h-2.5 rounded-[2px] bg-emerald-600 dark:bg-emerald-500 inline-block"
                aria-hidden="true"
              />
              Zelená = referenční hodnota / podporováno
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-800 dark:text-amber-300 font-medium print:text-amber-800">
              <span
                className="w-2.5 h-2.5 rounded-[2px] bg-amber-500 inline-block"
                aria-hidden="true"
              />
              Oranžová = hraniční nález / podmíněná možnost
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-800 dark:text-rose-300 font-medium print:text-rose-800">
              <span
                className="w-2.5 h-2.5 rounded-[2px] bg-[var(--ot-surface-card)] border-2 border-rose-500 inline-block"
                aria-hidden="true"
              />
              Červený rámeček hodnoty = patologický parametr
            </span>
            <span className="inline-flex items-center gap-1.5 text-red-900 dark:text-red-300 font-bold print:text-red-900">
              <Ban className="w-3 h-3 text-red-900 dark:text-red-300 print:text-red-900" aria-hidden="true" />
              Tmavě červený blok = kontraindikovaný výkon
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--ot-text-muted)] font-medium">
              <span
                className="w-2.5 h-2.5 rounded-[2px] bg-slate-400 inline-block"
                aria-hidden="true"
              />
              Šedá = nedostatek údajů
            </span>
          </div>
        </header>

        {/* Strict 1-9 Ordered Sections */}
        <div className="space-y-5">
          {structured.sections.map((section) => (
            <section key={section.id} className="space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--ot-border-hairline)] pb-1.5">
                <h3 className="font-display text-sm font-bold text-[var(--ot-text-primary)]">
                  {section.headingCs}
                </h3>
                <span className="font-mono-tabular text-xs text-[var(--ot-text-muted)] font-medium">
                  {section.conciseSummaryCs}
                </span>
              </div>

              <div className="space-y-2">{section.items.map(renderItem)}</div>
            </section>
          ))}
        </div>

        {/* Non-anonymized or anonymized NIS Plain Text Drawer */}
        <div className="no-print pt-3 border-t border-[var(--ot-border-hairline)]">
          <button
            type="button"
            onClick={() => setShowPlainTextNis((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)] cursor-pointer"
          >
            {showPlainTextNis ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
            <span>
              {showPlainTextNis
                ? 'Skrýt prostý text pro nemocniční informační systém (NIS)'
                : 'Zobrazit prostý text pro nemocniční informační systém (NIS)'}
            </span>
          </button>

          {showPlainTextNis && (
            <pre className="mt-2 p-3 bg-[var(--ot-surface-subtle)] border border-[var(--ot-border-hairline)] rounded-[var(--ot-radius-control)] text-[11px] font-mono-tabular text-[var(--ot-text-secondary)] whitespace-pre-wrap overflow-x-auto">
              {report.plainTextCs}
            </pre>
          )}
        </div>

        {/* Mandatory Surgeon Authority & Non-Percentage Disclaimer */}
        <footer className="pt-3 border-t border-[var(--ot-border-hairline)] text-[11px] text-[var(--ot-text-muted)] leading-relaxed">
          {structured.surgeonDisclaimerCs}
        </footer>
      </div>
    </div>
  );
};
