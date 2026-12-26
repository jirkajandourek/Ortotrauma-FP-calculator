import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bone,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ScanLine,
} from 'lucide-react';
import {
  CDI_DISTANCE_BOUNDS,
  computeCdiFromDistances,
  computeSpeFromDistances,
  getParameterInputState,
  MEASUREMENT_METHODOLOGIES,
  MeasurementParameterId,
  SPE_DISTANCE_BOUNDS,
} from '../data/measurementMethodologies';
import { evaluateConditionalDiagnostics, ConditionalMeasurementPrompt } from '../engine/conditionalDiagnostics';
import { computeAutoDejourV3 } from '../engine/dejourV3';
import {
  ActivityLevel,
  ApprehensionResult,
  CartilageStatus,
  ChondralCharacter,
  ChondralLocation,
  ChondralSeverity,
  ClinicalTestTriState,
  ContralateralStatus,
  DejourType,
  DejourV3Grade,
  DislocationPattern,
  DominantSymptom,
  EffusionType,
  FunctionalLimitation,
  ImagingModality,
  JSignSeverity,
  KneeSide,
  MpflLesionCharacter,
  MpflSeverity,
  MpflTearLocation,
  MriMpflStatus,
  OcfCharacter,
  OcfLocation,
  OcfSeverity,
  OsteochondralFinding,
  PassiveTiltCorrectability,
  PatellarGlide,
  PatientCase,
  PatientTreatmentPreference,
  PfOaCharacter,
  PfOaExtent,
  PfOaLocation,
  PfOaSeverity,
  PhysealStatus,
  PreviousStabilizationSurgery,
  PriorDislocationsCount,
  RehabStatus,
  RevisionDiagnostics,
  RevisionGraftStatus,
  RevisionHardwareConflict,
  RevisionMissedDrivers,
  RevisionTunnelPosition,
  RomStatus,
  TraumaEnergy,
  TriStatePresence,
  TrochlearGrooveMedialization,
} from '../models/clinical';
import { ParameterMethodologyPanel } from './ParameterMethodologyPanel';

interface ClinicalInputPanelProps {
  patientCase: PatientCase;
  isSurgicalPlanning?: boolean;
  onChange: (updated: PatientCase) => void;
}

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

function SegmentedGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: SegmentedOption<T>[];
  onChange: (val: T) => void;
  columns?: 2 | 3 | 4 | 5;
}) {
  return (
    <div className="space-y-1 min-w-0">
      <div className="text-[12px] font-medium text-[var(--ot-text-secondary)]">{label}</div>
      <div className="flex flex-wrap gap-1 ot-well p-1">
        {options.map((opt) => {
          const active = opt.value === value;
          const isUnexamined = opt.value === 'not_examined' || opt.value === 'unknown';
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`flex-1 min-w-fit max-w-full px-2.5 py-1.5 text-xs leading-snug font-medium rounded-[5px] transition-colors text-center sm:whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ot-accent-blue)] ${
                active
                  ? isUnexamined
                    ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700/70 shadow-2xs'
                    : 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] border border-[var(--ot-accent-blue-border)] shadow-2xs'
                  : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)] border border-transparent'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function NullableNumberField({
  label,
  unit,
  referenceText,
  value,
  step = 1,
  min = 0,
  max = 100,
  defaultWhenEnabled,
  isPathologic,
  isBorderline,
  onChange,
}: {
  label: string;
  unit: string;
  referenceText: string;
  value: number | null;
  step?: number;
  min?: number;
  max?: number;
  defaultWhenEnabled: number;
  isPathologic?: (v: number) => boolean;
  isBorderline?: (v: number) => boolean;
  onChange: (val: number | null) => void;
}) {
  const [draft, setDraft] = useState<string>(() => (value !== null ? String(value) : ''));
  const isFocusedRef = useRef(false);

  useEffect(() => {
    if (!isFocusedRef.current) {
      setDraft(value !== null ? String(value) : '');
    }
  }, [value]);

  const patho = value !== null && isPathologic?.(value);
  const border = value !== null && !patho && isBorderline?.(value);

  const statusText =
    value === null
      ? 'Nezadáno'
      : patho
      ? 'Patologické'
      : border
      ? 'Hraniční'
      : 'Norma';

  const statusColor =
    value === null
      ? 'text-[var(--ot-text-muted)]'
      : patho
      ? 'text-red-700 dark:text-red-400'
      : border
      ? 'text-amber-700 dark:text-amber-400'
      : 'text-[var(--ot-accent-teal-dark)]';

  return (
    <div className="p-2.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[var(--ot-text-primary)] leading-tight">{label}</div>
          <div className="text-[11px] text-[var(--ot-text-muted)] mt-0.5 leading-tight">{referenceText}</div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-[11px] font-medium ${statusColor}`}>{statusText}</span>
          <button
            type="button"
            onClick={() => onChange(value === null ? defaultWhenEnabled : null)}
            className="text-[11px] font-medium text-[var(--ot-accent-blue)] hover:underline cursor-pointer whitespace-nowrap"
          >
            {value === null ? 'Zadat' : 'Vymazat'}
          </button>
        </div>
      </div>

      {value !== null && (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const next = Math.max(min, Number((value - step).toFixed(2)));
              setDraft(String(next));
              onChange(next);
            }}
            className="ot-stepper-btn w-8 h-8 flex items-center justify-center rounded-[5px] font-mono-tabular text-sm cursor-pointer"
            aria-label={`Snížit ${label}`}
          >
            −
          </button>
          <div className="relative flex-1">
            <input
              type="number"
              inputMode="decimal"
              value={draft}
              step={step}
              min={min}
              max={max}
              onFocus={() => {
                isFocusedRef.current = true;
              }}
              onChange={(e) => {
                const raw = e.target.value;
                setDraft(raw);
                const parsed = parseFloat(raw.replace(',', '.'));
                if (!Number.isNaN(parsed) && parsed >= min && parsed <= max) {
                  onChange(parsed);
                }
              }}
              onBlur={() => {
                isFocusedRef.current = false;
                const parsed = parseFloat(draft.replace(',', '.'));
                if (Number.isNaN(parsed)) {
                  setDraft(String(value));
                } else {
                  const clamped = Math.min(max, Math.max(min, parsed));
                  setDraft(String(clamped));
                  if (clamped !== value) {
                    onChange(clamped);
                  }
                }
              }}
              className="ot-input w-full h-8 px-2.5 pr-9 font-mono-tabular text-xs font-medium"
            />
            {unit && (
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-[var(--ot-text-muted)] font-mono-tabular pointer-events-none">
                {unit}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              const next = Math.min(max, Number((value + step).toFixed(2)));
              setDraft(String(next));
              onChange(next);
            }}
            className="ot-stepper-btn w-8 h-8 flex items-center justify-center rounded-[5px] font-mono-tabular text-sm cursor-pointer"
            aria-label={`Zvýšit ${label}`}
          >
            +
          </button>
        </div>
      )}
    </div>
  );
}

export const ClinicalInputPanel: React.FC<ClinicalInputPanelProps> = ({
  patientCase,
  isSurgicalPlanning = false,
  onChange,
}) => {
  const { anamnesis, clinical, imaging } = patientCase;
  const [showOptionalScores, setShowOptionalScores] = useState(false);
  const [openMethodology, setOpenMethodology] = useState<MeasurementParameterId | null>(null);
  const [ageDraft, setAgeDraft] = useState<string>(() => String(anamnesis.age));
  const isAgeFocusedRef = useRef(false);

  useEffect(() => {
    if (!isAgeFocusedRef.current) {
      setAgeDraft(String(anamnesis.age));
    }
  }, [anamnesis.age]);

  const [directClassificationSystem, setDirectClassificationSystem] = useState<
    'auto_v3' | 'dejour_ad' | 'dejour_v3'
  >(() =>
    imaging.trochlearDysplasia !== 'none'
      ? 'dejour_ad'
      : imaging.dejourV3Direct && imaging.dejourV3Direct !== 'none'
      ? 'dejour_v3'
      : 'auto_v3'
  );

  const toggleMethodology = (id: MeasurementParameterId) => {
    setOpenMethodology((prev) => (prev === id ? null : id));
  };

  // Sync switcher when external preset loads a direct classification
  const effectiveSelectorTab =
    imaging.trochlearDysplasia !== 'none' && directClassificationSystem === 'auto_v3'
      ? 'dejour_ad'
      : imaging.dejourV3Direct &&
        imaging.dejourV3Direct !== 'none' &&
        directClassificationSystem === 'auto_v3'
      ? 'dejour_v3'
      : directClassificationSystem;

  const isFirstDislocation = anamnesis.dislocationPattern === 'first_time';
  const isPainOnly = anamnesis.dislocationPattern === 'pain_without_instability';

  const valgusValue: ClinicalTestTriState =
    clinical.clinicalValgusStatus ?? (clinical.suspectedValgus ? 'positive' : 'negative');
  const torsionValue: ClinicalTestTriState =
    clinical.suspectedTorsionStatus ?? (clinical.suspectedTorsion ? 'positive' : 'negative');
  const hyperlaxityValue: ClinicalTestTriState =
    clinical.hyperlaxityStatus ?? (clinical.hyperlaxityBeighton ? 'positive' : 'negative');
  const passiveTiltValue: PassiveTiltCorrectability =
    clinical.passiveTiltCorrectability ??
    (clinical.lateralRetinaculumTightness ? 'not_correctable' : 'correctable');
  const romValue: RomStatus = clinical.romStatus ?? 'full';

  const conditionalPlan = evaluateConditionalDiagnostics(patientCase, isSurgicalPlanning);

  const deriveSyncedCartilageStatus = (nextImg: PatientCase['imaging']): CartilageStatus => {
    if (
      nextImg.pfOsteoarthritisStatus === 'present' &&
      (nextImg.pfOaSeverity === 'iwano_3' ||
        nextImg.pfOaSeverity === 'iwano_4' ||
        !nextImg.pfOaSeverity)
    ) {
      return 'advanced_pf_oa';
    }
    if (nextImg.chondralLesionStatus === 'present') {
      if (nextImg.chondralSeverity === 'icrs_3' || nextImg.chondralSeverity === 'icrs_4') {
        return 'focal_full_thickness';
      }
      return 'focal_partial';
    }
    if (nextImg.pfOsteoarthritisStatus === 'present') {
      return 'focal_partial';
    }
    return 'normal';
  };

  const updateRevision = <K extends keyof RevisionDiagnostics>(
    key: K,
    val: RevisionDiagnostics[K]
  ) => {
    onChange({
      ...patientCase,
      revisionDiagnostics: {
        ...(patientCase.revisionDiagnostics ?? {}),
        [key]: val,
      },
    });
  };

  const renderConditionalHeader = (prompt: ConditionalMeasurementPrompt) => (
    <div className="space-y-1">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="text-xs font-semibold text-[var(--ot-text-primary)]">{prompt.titleCs}</div>
        {prompt.triggerReasonsCs.length > 0 && (
          <span className="text-[11px] font-medium text-[var(--ot-accent-blue)]">
            Spouštěč: {prompt.triggerReasonsCs.join(' · ')}
          </span>
        )}
      </div>
      <div className="text-[11px] text-[var(--ot-text-secondary)] leading-snug bg-[var(--ot-surface-card)] rounded-[4px] border border-[var(--ot-accent-blue-border)] px-2.5 py-1.5 space-y-0.5">
        <div>
          <span className="font-semibold text-[var(--ot-text-primary)]">Proč je požadováno: </span>
          {prompt.whyRequestedCs}
        </div>
        <div>
          <span className="font-semibold text-[var(--ot-accent-teal-dark)]">
            Jaké rozhodnutí změní:{' '}
          </span>
          {prompt.treatmentImpactCs}
        </div>
      </div>
    </div>
  );

  const updateAnamnesis = <K extends keyof PatientCase['anamnesis']>(
    key: K,
    val: PatientCase['anamnesis'][K]
  ) => {
    const nextAnamnesis = { ...anamnesis, [key]: val };
    if (key === 'age' && typeof val === 'number') {
      if (val <= 13) nextAnamnesis.physealStatus = 'open';
      else if (val >= 18) nextAnamnesis.physealStatus = 'closed';
    }
    if (key === 'dislocationPattern') {
      if (val === 'first_time') {
        nextAnamnesis.priorDislocationsCount = '1';
      } else if (val === 'pain_without_instability') {
        nextAnamnesis.priorDislocationsCount = '0';
        nextAnamnesis.dominantSymptom = 'anterior_pain';
      } else if (
        (val === 'recurrent' || val === 'habitual_or_fixed') &&
        (!nextAnamnesis.priorDislocationsCount || nextAnamnesis.priorDislocationsCount === '0' || nextAnamnesis.priorDislocationsCount === '1')
      ) {
        nextAnamnesis.priorDislocationsCount = '2_3';
      }
    }
    onChange({ ...patientCase, anamnesis: nextAnamnesis });
  };

  const updateClinical = <K extends keyof PatientCase['clinical']>(
    key: K,
    val: PatientCase['clinical'][K]
  ) => {
    onChange({
      ...patientCase,
      clinical: { ...clinical, [key]: val },
    });
  };

  const updateImaging = <K extends keyof PatientCase['imaging']>(
    key: K,
    val: PatientCase['imaging'][K]
  ) => {
    onChange({
      ...patientCase,
      imaging: { ...imaging, [key]: val },
    });
  };

  const currentRehabStatus: RehabStatus =
    anamnesis.rehabStatus ?? (anamnesis.rehabCompleted ? 'completed_ineffective' : 'not_done');

  const currentContralateralStatus: ContralateralStatus =
    anamnesis.contralateralStatus ?? (anamnesis.contralateralInstability ? 'yes' : 'no');

  const normalizedPattern: DislocationPattern =
    anamnesis.dislocationPattern === 'subjective_instability'
      ? 'recurrent_subluxation'
      : anamnesis.dislocationPattern;

  const normalizedPhysis: PhysealStatus =
    anamnesis.physealStatus === 'closing' ? 'open' : anamnesis.physealStatus;

  return (
    <div className="ot-card divide-y divide-[var(--ot-border-hairline)]">
      {/* Section 1: Core Anamnesis (Fast Selectors Only) */}
      <section className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--ot-accent-teal)] shrink-0" />
            <h2 className="font-display text-sm font-semibold text-[var(--ot-text-primary)]">
              1. Základní klinické údaje
            </h2>
          </div>
          <div className="flex items-center gap-1 ot-well p-0.5">
            {(['right', 'left'] as KneeSide[]).map((side) => (
              <button
                key={side}
                type="button"
                onClick={() => onChange({ ...patientCase, side })}
                className={`px-2.5 py-1 text-xs font-medium rounded-[5px] transition-colors cursor-pointer whitespace-nowrap ${
                  patientCase.side === side
                    ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] border border-[var(--ot-accent-blue-border)] shadow-2xs'
                    : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)] border border-transparent'
                }`}
              >
                {side === 'right' ? 'Pravé (dx.)' : 'Levé (sin.)'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-3 space-y-1">
            <label
              htmlFor="patient-age"
              className="block text-[12px] font-medium text-[var(--ot-text-secondary)]"
            >
              Věk pacienta (roky)
            </label>
            <input
              id="patient-age"
              type="number"
              inputMode="numeric"
              min={6}
              max={75}
              value={ageDraft}
              onFocus={() => {
                isAgeFocusedRef.current = true;
              }}
              onChange={(e) => {
                const raw = e.target.value;
                setAgeDraft(raw);
                const v = parseInt(raw.trim(), 10);
                if (!Number.isNaN(v) && v >= 6 && v <= 75) {
                  updateAnamnesis('age', v);
                }
              }}
              onBlur={() => {
                isAgeFocusedRef.current = false;
                const parsed = parseInt(ageDraft.trim(), 10);
                if (Number.isNaN(parsed)) {
                  setAgeDraft(String(anamnesis.age));
                  return;
                }
                const clamped = Math.min(75, Math.max(6, parsed));
                setAgeDraft(String(clamped));
                if (clamped !== anamnesis.age) {
                  updateAnamnesis('age', clamped);
                }
              }}
              className="ot-input w-full h-9 px-2.5 font-mono-tabular text-sm font-medium"
            />
          </div>

          <div className="sm:col-span-9">
            <SegmentedGroup<PhysealStatus>
              label="Skeletální zralost (růstové ploténky)"
              value={normalizedPhysis}
              columns={3}
              onChange={(v) => updateAnamnesis('physealStatus', v)}
              options={[
                { value: 'open', label: 'Otevřené fýzy' },
                { value: 'closed', label: 'Uzavřené fýzy' },
                { value: 'unknown', label: 'Neznámé' },
              ]}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-[12px] font-medium text-[var(--ot-text-secondary)]">Typ patologie</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1 ot-well p-1">
            {(
              [
                { value: 'first_time', label: 'První luxace' },
                { value: 'recurrent', label: 'Recidivující luxace' },
                { value: 'recurrent_subluxation', label: 'Recidivující subluxace' },
                { value: 'pain_without_instability', label: 'Bolest bez obj. instability' },
                { value: 'habitual_or_fixed', label: 'Habituelní / obligátní luxace' },
              ] as SegmentedOption<DislocationPattern>[]
            ).map((opt) => {
              const active = normalizedPattern === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateAnamnesis('dislocationPattern', opt.value)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-[5px] transition-colors text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ot-accent-blue)] ${
                    active
                      ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] border border-[var(--ot-accent-blue-border)] shadow-2xs'
                      : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)] border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {!isPainOnly && (
          <SegmentedGroup<TraumaEnergy>
            label="Mechanismus první luxace"
            value={anamnesis.traumaEnergy}
            columns={3}
            onChange={(v) => updateAnamnesis('traumaEnergy', v)}
            options={[
              { value: 'low_energy', label: 'Nízkoenergetický' },
              { value: 'high_energy', label: 'Vysokoenergetický' },
              { value: 'non_traumatic_or_unknown', label: 'Neúrazový / nezn.' },
            ]}
          />
        )}

        {!isPainOnly && !isFirstDislocation ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SegmentedGroup<PriorDislocationsCount>
              label="Počet předchozích luxací"
              value={anamnesis.priorDislocationsCount ?? '2_3'}
              columns={5}
              onChange={(v) => updateAnamnesis('priorDislocationsCount', v)}
              options={[
                { value: '0', label: '0' },
                { value: '1', label: '1' },
                { value: '2_3', label: '2–3' },
                { value: '4_plus', label: '≥ 4' },
                { value: 'unknown', label: 'Nezn.' },
              ]}
            />

            <SegmentedGroup<ContralateralStatus>
              label="Kontralaterální instabilita"
              value={currentContralateralStatus}
              columns={3}
              onChange={(v) => {
                onChange({
                  ...patientCase,
                  anamnesis: {
                    ...anamnesis,
                    contralateralStatus: v,
                    contralateralInstability: v === 'yes',
                  },
                });
              }}
              options={[
                { value: 'no', label: 'Ne' },
                { value: 'yes', label: 'Ano' },
                { value: 'unknown', label: 'Neznámo' },
              ]}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SegmentedGroup<ContralateralStatus>
              label="Kontralaterální instabilita"
              value={currentContralateralStatus}
              columns={3}
              onChange={(v) => {
                onChange({
                  ...patientCase,
                  anamnesis: {
                    ...anamnesis,
                    contralateralStatus: v,
                    contralateralInstability: v === 'yes',
                  },
                });
              }}
              options={[
                { value: 'no', label: 'Ne' },
                { value: 'yes', label: 'Ano' },
                { value: 'unknown', label: 'Neznámo' },
              ]}
            />

            <SegmentedGroup<PreviousStabilizationSurgery>
              label="Předchozí stabilizační operace"
              value={anamnesis.previousStabilizationSurgery ?? 'none'}
              columns={4}
              onChange={(v) => updateAnamnesis('previousStabilizationSurgery', v)}
              options={[
                { value: 'none', label: 'Žádná' },
                { value: 'mpfl', label: 'MPFL' },
                { value: 'tto_or_bony', label: 'TTO / kostní' },
                { value: 'combined_or_other', label: 'Kombinovaná' },
              ]}
            />
          </div>
        )}

        {!isPainOnly && !isFirstDislocation && (
          <SegmentedGroup<PreviousStabilizationSurgery>
            label="Předchozí stabilizační operace"
            value={anamnesis.previousStabilizationSurgery ?? 'none'}
            columns={4}
            onChange={(v) => updateAnamnesis('previousStabilizationSurgery', v)}
            options={[
              { value: 'none', label: 'Žádná' },
              { value: 'mpfl', label: 'MPFL' },
              { value: 'tto_or_bony', label: 'TTO / kostní' },
              { value: 'combined_or_other', label: 'Kombinovaná' },
            ]}
          />
        )}

        {/* Revision Diagnostic Panel — shown ONLY when previous stabilization surgery is present */}
        {conditionalPlan.revisionPanel.visible && (
          <div className="rounded-[var(--ot-radius-control)] border border-[var(--ot-accent-blue-border)] bg-[var(--ot-accent-blue-soft)] p-3 space-y-2.5">
            {renderConditionalHeader(conditionalPlan.revisionPanel)}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <SegmentedGroup<RevisionTunnelPosition>
                label="Poloha femorálního tunelu MPFL (RTG / CT / MRI)"
                value={patientCase.revisionDiagnostics?.femoralTunnelPosition ?? 'not_evaluated'}
                columns={4}
                onChange={(v) => updateRevision('femoralTunnelPosition', v)}
                options={[
                  { value: 'not_evaluated', label: 'Nehodnoc.' },
                  { value: 'anatomical_schottle', label: 'Schöttle OK' },
                  { value: 'malpositioned_anterior_proximal', label: 'Malpozice' },
                  { value: 'widened_osteolysis', label: 'Osteolýza' },
                ]}
              />

              <SegmentedGroup<RevisionGraftStatus>
                label="Stav původního MPFL štěpu"
                value={patientCase.revisionDiagnostics?.graftStatus ?? 'not_evaluated'}
                columns={4}
                onChange={(v) => updateRevision('graftStatus', v)}
                options={[
                  { value: 'not_evaluated', label: 'Nehodnoc.' },
                  { value: 'intact_functional', label: 'Intaktní' },
                  { value: 'elongated_insufficient', label: 'Elongace' },
                  { value: 'ruptured_absent', label: 'Ruptura' },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <SegmentedGroup<RevisionMissedDrivers>
                label="Přehlédnutý kostní driver selhání"
                value={patientCase.revisionDiagnostics?.missedBonyDrivers ?? 'not_evaluated'}
                columns={4}
                onChange={(v) => updateRevision('missedBonyDrivers', v)}
                options={[
                  { value: 'not_evaluated', label: 'Nehodnoc.' },
                  { value: 'none_identified', label: 'Žádný' },
                  { value: 'unaddressed_dysplasia_alta_tttg', label: 'Bump/Alta/TT' },
                  { value: 'unaddressed_torsion_valgus', label: 'Torze/Valgus' },
                ]}
              />

              <SegmentedGroup<RevisionHardwareConflict>
                label="Osteosyntetický materiál / kolize tunelu"
                value={patientCase.revisionDiagnostics?.priorHardwareConflict ?? 'not_evaluated'}
                columns={3}
                onChange={(v) => updateRevision('priorHardwareConflict', v)}
                options={[
                  { value: 'not_evaluated', label: 'Nehodnoceno' },
                  { value: 'none', label: 'Bez kolize' },
                  { value: 'hardware_in_situ_conflict', label: 'Kolize in situ' },
                ]}
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SegmentedGroup<DominantSymptom>
            label="Dominantní symptom"
            value={anamnesis.dominantSymptom}
            columns={3}
            onChange={(v) => updateAnamnesis('dominantSymptom', v)}
            options={[
              { value: 'instability', label: 'Instabilita' },
              { value: 'mixed', label: 'Smíšený' },
              { value: 'anterior_pain', label: 'Bolest' },
            ]}
          />

          <SegmentedGroup<FunctionalLimitation>
            label="Funkční omezení"
            value={anamnesis.functionalLimitation ?? 'sport_only'}
            columns={4}
            onChange={(v) => updateAnamnesis('functionalLimitation', v)}
            options={[
              { value: 'none', label: 'Žádné' },
              { value: 'sport_only', label: 'Sport' },
              { value: 'daily_activities', label: 'Běžně' },
              { value: 'severe', label: 'Výrazné' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SegmentedGroup<ActivityLevel>
            label="Sportovní nároky"
            value={anamnesis.activityLevel}
            columns={3}
            onChange={(v) => updateAnamnesis('activityLevel', v)}
            options={[
              { value: 'pivoting_competitive', label: 'Pivotový sport' },
              { value: 'recreational', label: 'Rekreační' },
              { value: 'sedentary', label: 'Běžná zátěž' },
            ]}
          />

          <SegmentedGroup<RehabStatus>
            label="Dosavadní rehabilitace a efekt"
            value={currentRehabStatus}
            columns={4}
            onChange={(v) => {
              onChange({
                ...patientCase,
                anamnesis: {
                  ...anamnesis,
                  rehabStatus: v,
                  rehabCompleted: v === 'completed_ineffective',
                },
              });
            }}
            options={[
              { value: 'not_done', label: 'Nebyla' },
              { value: 'in_progress', label: 'Probíhá' },
              { value: 'completed_effective', label: 'Pomohla' },
              { value: 'completed_ineffective', label: 'Selhala' },
            ]}
          />
        </div>

        <SegmentedGroup<PatientTreatmentPreference>
          label="Preference pacienta (sdílené rozhodování)"
          value={anamnesis.patientPreference ?? 'undecided'}
          columns={4}
          onChange={(v) => updateAnamnesis('patientPreference', v)}
          options={[
            { value: 'undecided', label: 'Nerozhodnut(a)' },
            { value: 'prefers_conservative', label: 'Preferuje RHB' },
            { value: 'open_to_early_surgery', label: 'Zváží časnou op.' },
            { value: 'requests_definitive_stabilization', label: 'Definitivní stabil.' },
          ]}
        />
      </section>

      {/* Section 2: Main Clinical Examination (Positive / Negative / Not Examined) */}
      <section className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bone className="w-4 h-4 text-[var(--ot-accent-teal)] shrink-0" />
            <h2 className="font-display text-sm font-semibold text-[var(--ot-text-primary)]">
              2. Hlavní klinické vyšetření
            </h2>
          </div>
          <span className="text-[11px] text-[var(--ot-text-muted)]">
            Nevyšetřeno ≠ negativní nález
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SegmentedGroup<ApprehensionResult>
            label="Apprehension test"
            value={clinical.apprehensionTest}
            columns={3}
            onChange={(v) => updateClinical('apprehensionTest', v)}
            options={[
              { value: 'positive', label: 'Pozitivní' },
              { value: 'negative', label: 'Negativní' },
              { value: 'not_examined', label: 'Nevyšetřeno' },
            ]}
          />

          <SegmentedGroup<JSignSeverity>
            label="J-sign (terminální lateralizace)"
            value={clinical.jSign}
            columns={4}
            onChange={(v) => updateClinical('jSign', v)}
            options={[
              { value: 'absent', label: 'Negativní' },
              { value: 'mild', label: 'Mírný' },
              { value: 'marked', label: 'Výrazný' },
              { value: 'not_examined', label: 'Nevyšetř.' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SegmentedGroup<PatellarGlide>
            label="Patellar glide"
            value={clinical.patellarGlide}
            columns={4}
            onChange={(v) => updateClinical('patellarGlide', v)}
            options={[
              { value: 'normal', label: '1–2 kv.' },
              { value: 'hypermobile', label: '≥ 3 kv.' },
              { value: 'fixed_lateral', label: 'Fixovaná' },
              { value: 'not_examined', label: 'Nevyšetř.' },
            ]}
          />

          <SegmentedGroup<PassiveTiltCorrectability>
            label="Pasivní korigovatelnost laterálního tiltu"
            value={passiveTiltValue}
            columns={3}
            onChange={(v) => {
              onChange({
                ...patientCase,
                clinical: {
                  ...clinical,
                  passiveTiltCorrectability: v,
                  lateralRetinaculumTightness: v === 'not_correctable',
                },
              });
            }}
            options={[
              { value: 'correctable', label: 'Korigovatelný' },
              { value: 'not_correctable', label: 'Nekorigov.' },
              { value: 'not_examined', label: 'Nevyšetřeno' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SegmentedGroup<ClinicalTestTriState>
            label="Hyperlaxita"
            value={hyperlaxityValue}
            columns={3}
            onChange={(v) => {
              onChange({
                ...patientCase,
                clinical: {
                  ...clinical,
                  hyperlaxityStatus: v,
                  hyperlaxityBeighton: v === 'positive',
                },
              });
            }}
            options={[
              { value: 'negative', label: 'Negativní' },
              { value: 'positive', label: 'Pozitivní' },
              { value: 'not_examined', label: 'Nevyšetřeno' },
            ]}
          />

          <SegmentedGroup<RomStatus>
            label="Rozsah pohybu (ROM)"
            value={romValue}
            columns={3}
            onChange={(v) => updateClinical('romStatus', v)}
            options={[
              { value: 'full', label: 'Plný rozsah' },
              { value: 'limited', label: 'Omezený / blok' },
              { value: 'not_examined', label: 'Nevyšetřeno' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SegmentedGroup<ClinicalTestTriState>
            label="Klinické genu valgum"
            value={valgusValue}
            columns={3}
            onChange={(v) => {
              onChange({
                ...patientCase,
                clinical: {
                  ...clinical,
                  clinicalValgusStatus: v,
                  suspectedValgus: v === 'positive',
                },
              });
            }}
            options={[
              { value: 'negative', label: 'Negativní' },
              { value: 'positive', label: 'Pozitivní' },
              { value: 'not_examined', label: 'Nevyšetřeno' },
            ]}
          />

          <SegmentedGroup<ClinicalTestTriState>
            label="Podezření na torzní deformitu"
            value={torsionValue}
            columns={3}
            onChange={(v) => {
              onChange({
                ...patientCase,
                clinical: {
                  ...clinical,
                  suspectedTorsionStatus: v,
                  suspectedTorsion: v === 'positive',
                },
              });
            }}
            options={[
              { value: 'negative', label: 'Negativní' },
              { value: 'positive', label: 'Pozitivní' },
              { value: 'not_examined', label: 'Nevyšetřeno' },
            ]}
          />
        </div>

        {isFirstDislocation && (
          <SegmentedGroup<EffusionType>
            label="Nitrokloubní náplň / hemartros (rozhoduje o akutní MRI u 1. luxace)"
            value={clinical.effusion}
            columns={4}
            onChange={(v) => updateClinical('effusion', v)}
            options={[
              { value: 'none', label: 'Bez výpotku' },
              { value: 'acute_hemarthrosis', label: 'Hemartros' },
              { value: 'chronic_effusion', label: 'Výpotek' },
              { value: 'not_examined', label: 'Nevyšetřeno' },
            ]}
          />
        )}
      </section>

      {/* Section 3: Focused Imaging Parameters (Strictly 5 Main Numeric Inputs + MRI Findings + Conditional Diagnostics) */}
      <section className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ScanLine className="w-4 h-4 text-[var(--ot-accent-teal)] shrink-0" />
            <h2 className="font-display text-sm font-semibold text-[var(--ot-text-primary)]">
              3. Zobrazovací parametry (5 hlavních měření & MRI)
            </h2>
          </div>
          <span className="text-[11px] text-[var(--ot-text-muted)]">
            CDI · TT–TG (CT/MRI) · SA · LTI · Bump
          </span>
        </div>

        {/* 5 Main Numeric Imaging Parameters */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* 1. Caton-Deschamps index (CDI) — direct index or AT/AP distances */}
            {(() => {
              const cdiMode = imaging.cdiInputMode ?? 'direct';
              const cdiVal = imaging.catonDeschampsIndex;
              const cdiCheck = getParameterInputState(cdiVal, false, 'cdi');
              const cdiCalc =
                cdiMode === 'distances'
                  ? computeCdiFromDistances(imaging.cdiAtMm, imaging.cdiApMm)
                  : null;
              const isOutOfRange =
                cdiMode === 'distances'
                  ? cdiCalc?.state === 'out_of_range' ||
                    (imaging.cdiAtMm !== null &&
                      imaging.cdiAtMm !== undefined &&
                      (imaging.cdiAtMm < CDI_DISTANCE_BOUNDS.atMinMm ||
                        imaging.cdiAtMm > CDI_DISTANCE_BOUNDS.atMaxMm)) ||
                    (imaging.cdiApMm !== null &&
                      imaging.cdiApMm !== undefined &&
                      (imaging.cdiApMm < CDI_DISTANCE_BOUNDS.apMinMm ||
                        imaging.cdiApMm > CDI_DISTANCE_BOUNDS.apMaxMm))
                  : cdiCheck.state === 'out_of_range';

              const isPatho = !isOutOfRange && cdiVal !== null && (cdiVal >= 1.3 || cdiVal < 0.8);
              const isBorder = !isOutOfRange && cdiVal !== null && cdiVal > 1.2 && cdiVal < 1.3;

              const statusText = isOutOfRange
                ? 'Mimo rozsah'
                : cdiVal === null
                ? 'Nezadáno'
                : isPatho
                ? 'Patologické'
                : isBorder
                ? 'Hraniční'
                : 'Norma';

              const statusColor = isOutOfRange
                ? 'text-red-700 dark:text-red-400'
                : cdiVal === null
                ? 'text-[var(--ot-text-muted)]'
                : isPatho
                ? 'text-red-700 dark:text-red-400'
                : isBorder
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-[var(--ot-accent-teal-dark)]';

              const updateCdiDistances = (atMm: number | null, apMm: number | null) => {
                const res = computeCdiFromDistances(atMm, apMm);
                onChange({
                  ...patientCase,
                  imaging: {
                    ...imaging,
                    cdiInputMode: 'distances',
                    cdiAtMm: atMm,
                    cdiApMm: apMm,
                    catonDeschampsIndex: res.value,
                  },
                });
              };

              return (
                <div
                  className={`p-2.5 rounded-[var(--ot-radius-control)] border space-y-2 ${
                    isOutOfRange
                      ? 'border-red-300 dark:border-red-800/70 bg-red-50/40 dark:bg-red-950/20'
                      : 'border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--ot-text-primary)] leading-tight">
                        1. Caton–Deschamps index (CDI)
                      </div>
                      <div className="text-[11px] text-[var(--ot-text-muted)] mt-0.5 leading-tight">
                        Norma 0,80–1,20 · Alta &gt; 1,20 (≥ 1,30) · rozsah 0,40–2,50
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-[11px] font-medium ${statusColor}`}>
                        {statusText}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleMethodology('cdi')}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ot-text-secondary)] hover:text-[var(--ot-accent-blue)] cursor-pointer whitespace-nowrap"
                        title="Metodika měření a anatomické schéma CDI"
                      >
                        <BookOpen className="w-3 h-3" />
                        <span>Metodika</span>
                      </button>
                    </div>
                  </div>

                  {/* Mode Switcher + Clear/Enable */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1 ot-well p-0.5">
                      <button
                        type="button"
                        onClick={() => updateImaging('cdiInputMode', 'direct')}
                        className={`px-2 py-0.5 text-[11px] font-medium rounded-[4px] cursor-pointer ${
                          cdiMode === 'direct'
                            ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] shadow-2xs'
                            : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)]'
                        }`}
                      >
                        Přímý index
                      </button>
                      <button
                        type="button"
                        onClick={() => updateImaging('cdiInputMode', 'distances')}
                        className={`px-2 py-0.5 text-[11px] font-medium rounded-[4px] cursor-pointer ${
                          cdiMode === 'distances'
                            ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] shadow-2xs'
                            : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)]'
                        }`}
                      >
                        AT / AP (mm)
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (
                          cdiVal !== null ||
                          imaging.cdiAtMm !== null ||
                          imaging.cdiApMm !== null
                        ) {
                          onChange({
                            ...patientCase,
                            imaging: {
                              ...imaging,
                              catonDeschampsIndex: null,
                              cdiAtMm: null,
                              cdiApMm: null,
                            },
                          });
                        } else if (cdiMode === 'distances') {
                          updateCdiDistances(33, 30);
                        } else {
                          updateImaging('catonDeschampsIndex', 1.1);
                        }
                      }}
                      className="text-[11px] font-medium text-[var(--ot-accent-blue)] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      {cdiVal !== null ||
                      (imaging.cdiAtMm !== null && imaging.cdiAtMm !== undefined) ||
                      (imaging.cdiApMm !== null && imaging.cdiApMm !== undefined)
                        ? 'Vymazat'
                        : 'Zadat'}
                    </button>
                  </div>

                  {cdiMode === 'direct' && cdiVal !== null && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateImaging(
                            'catonDeschampsIndex',
                            Math.max(0.4, Number((cdiVal - 0.05).toFixed(2)))
                          )
                        }
                        className="ot-stepper-btn w-8 h-8 flex items-center justify-center rounded-[5px] font-mono-tabular text-sm cursor-pointer"
                        aria-label="Snížit CDI"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        value={cdiVal}
                        step={0.05}
                        onChange={(e) => {
                          const parsed = parseFloat(e.target.value);
                          updateImaging('catonDeschampsIndex', Number.isNaN(parsed) ? null : parsed);
                        }}
                        className={`ot-input w-full h-8 px-2.5 font-mono-tabular text-xs font-medium ${
                          isOutOfRange ? '!border-red-400 focus:!border-red-600' : ''
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateImaging(
                            'catonDeschampsIndex',
                            Math.min(2.5, Number((cdiVal + 0.05).toFixed(2)))
                          )
                        }
                        className="ot-stepper-btn w-8 h-8 flex items-center justify-center rounded-[5px] font-mono-tabular text-sm cursor-pointer"
                        aria-label="Zvýšit CDI"
                      >
                        +
                      </button>
                    </div>
                  )}

                  {cdiMode === 'distances' && (
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-2 gap-1.5">
                        <div>
                          <label className="block text-[10px] text-[var(--ot-text-muted)] mb-0.5">
                            AT (pól → plató, mm)
                          </label>
                          <input
                            type="number"
                            step={0.5}
                            placeholder="např. 36"
                            value={imaging.cdiAtMm ?? ''}
                            onChange={(e) => {
                              const parsed = parseFloat(e.target.value);
                              updateCdiDistances(
                                Number.isNaN(parsed) ? null : parsed,
                                imaging.cdiApMm ?? null
                              );
                            }}
                            className="ot-input w-full h-8 px-2 font-mono-tabular text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[var(--ot-text-muted)] mb-0.5">
                            AP (kloubní plocha, mm)
                          </label>
                          <input
                            type="number"
                            step={0.5}
                            placeholder="např. 30"
                            value={imaging.cdiApMm ?? ''}
                            onChange={(e) => {
                              const parsed = parseFloat(e.target.value);
                              updateCdiDistances(
                                imaging.cdiAtMm ?? null,
                                Number.isNaN(parsed) ? null : parsed
                              );
                            }}
                            className="ot-input w-full h-8 px-2 font-mono-tabular text-xs"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px] px-2 py-1 rounded bg-[var(--ot-surface-card)] border border-[var(--ot-border-hairline)]">
                        <span className="text-[var(--ot-text-secondary)]">Vypočtený CDI (AT / AP):</span>
                        <span className="font-mono-tabular font-semibold text-[var(--ot-text-primary)]">
                          {cdiVal !== null ? cdiVal.toFixed(2) : '–'}
                        </span>
                      </div>
                    </div>
                  )}

                  {isOutOfRange && (
                    <div className="text-[11px] text-red-700 dark:text-red-300 bg-red-100/70 dark:bg-red-950/40 px-2 py-1 rounded font-medium">
                      {cdiMode === 'distances'
                        ? cdiCalc?.errorCs ??
                          `Vzdálenosti AT (${CDI_DISTANCE_BOUNDS.atMinMm}–${CDI_DISTANCE_BOUNDS.atMaxMm} mm) nebo AP (${CDI_DISTANCE_BOUNDS.apMinMm}–${CDI_DISTANCE_BOUNDS.apMaxMm} mm) jsou mimo rozsah.`
                        : `Mimo validní rozsah (${MEASUREMENT_METHODOLOGIES.cdi.validRange.labelCs}) – zkontrolujte hodnotu.`}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* 2. TT-TG Distance with MANDATORY CT / MRI Modality Selection */}
            {(() => {
              const mod: ImagingModality | null = imaging.ttTgModality ?? null;
              const val = imaging.ttTgMm;
              const ttTgCheck = getParameterInputState(val, false, 'tt_tg');
              const isOutOfRange = ttTgCheck.state === 'out_of_range';
              const isPatho =
                !isOutOfRange &&
                mod !== null &&
                val !== null &&
                (mod === 'mri' ? val >= 15 : val >= 20);
              const isBorder =
                !isOutOfRange &&
                mod !== null &&
                val !== null &&
                !isPatho &&
                (mod === 'mri' ? val >= 13 : val >= 15);

              return (
                <div
                  className={`p-2.5 rounded-[var(--ot-radius-control)] border space-y-2 ${
                    isOutOfRange
                      ? 'border-red-300 dark:border-red-800/70 bg-red-50/40 dark:bg-red-950/20'
                      : val !== null && mod === null
                      ? 'border-amber-300 dark:border-amber-700/70 bg-amber-50/40 dark:bg-amber-950/20'
                      : 'border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--ot-text-primary)] leading-tight">
                        2. TT–TG vzdálenost {mod ? `(${mod.toUpperCase()})` : ''}
                      </div>
                      <div className="text-[11px] text-[var(--ot-text-muted)] mt-0.5 leading-tight">
                        {mod === 'mri'
                          ? 'MRI (chrupavka): norma ≤ 13 · patol. ≥ 15 mm'
                          : mod === 'ct'
                          ? 'CT (kost): norma < 15 · patol. ≥ 20 mm'
                          : 'Vyberte CT nebo MRI · validní rozsah 0–45 mm'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isOutOfRange ? (
                        <span className="text-[11px] font-medium text-red-700 dark:text-red-400">Mimo rozsah</span>
                      ) : (
                        val !== null &&
                        mod !== null && (
                          <span
                            className={`text-[11px] font-medium ${
                              isPatho
                                ? 'text-red-700 dark:text-red-400'
                                : isBorder
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-[var(--ot-accent-teal-dark)]'
                            }`}
                          >
                            {isPatho ? 'Patologické' : isBorder ? 'Hraniční' : 'Norma'}
                          </span>
                        )
                      )}
                      <button
                        type="button"
                        onClick={() => toggleMethodology('tt_tg')}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ot-text-secondary)] hover:text-[var(--ot-accent-blue)] cursor-pointer whitespace-nowrap"
                        title="Metodika měření a anatomické schéma TT-TG"
                      >
                        <BookOpen className="w-3 h-3" />
                        <span>Metodika</span>
                      </button>
                    </div>
                  </div>

                  {/* Modality selector buttons (required) */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 ot-well p-0.5">
                      {(['ct', 'mri'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            onChange({
                              ...patientCase,
                              imaging: {
                                ...imaging,
                                ttTgModality: m,
                                ttTgMm: imaging.ttTgMm ?? 14,
                              },
                            });
                          }}
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded-[4px] uppercase cursor-pointer transition-colors ${
                            mod === m
                              ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] shadow-2xs'
                              : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)]'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>

                    {val === null && mod !== null && (
                      <button
                        type="button"
                        onClick={() => updateImaging('ttTgMm', 14)}
                        className="text-[11px] font-medium text-[var(--ot-accent-blue)] hover:underline cursor-pointer"
                      >
                        Zadat ({mod.toUpperCase()})
                      </button>
                    )}

                    {val !== null && (
                      <button
                        type="button"
                        onClick={() => updateImaging('ttTgMm', null)}
                        className="text-[11px] font-medium text-[var(--ot-accent-blue)] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Vymazat
                      </button>
                    )}

                    {val === null && mod === null && (
                      <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                        Zvolte CT nebo MRI
                      </span>
                    )}
                  </div>

                  {val !== null && mod === null && (
                    <div className="text-[11px] font-medium text-amber-800 dark:text-amber-200 bg-amber-100/70 dark:bg-amber-950/40 px-2 py-1 rounded">
                      Nutno zvolit modalitu (CT nebo MRI) – liší se metodika měření i prahové hodnoty.
                    </div>
                  )}

                  {val !== null && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateImaging('ttTgMm', Math.max(0, Number((val - 1).toFixed(1))))
                        }
                        className="ot-stepper-btn w-8 h-8 flex items-center justify-center rounded-[5px] font-mono-tabular text-sm cursor-pointer"
                        aria-label="Snížit TT-TG"
                      >
                        −
                      </button>
                      <div className="relative flex-1">
                        <input
                          type="number"
                          value={val}
                          step={1}
                          onChange={(e) => {
                            const parsed = parseFloat(e.target.value);
                            updateImaging('ttTgMm', Number.isNaN(parsed) ? null : parsed);
                          }}
                          className={`ot-input w-full h-8 px-2.5 pr-9 font-mono-tabular text-xs font-medium ${
                            isOutOfRange ? '!border-red-400 focus:!border-red-600' : ''
                          }`}
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-[var(--ot-text-muted)] font-mono-tabular pointer-events-none">
                          mm
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateImaging('ttTgMm', Math.min(45, Number((val + 1).toFixed(1))))
                        }
                        className="ot-stepper-btn w-8 h-8 flex items-center justify-center rounded-[5px] font-mono-tabular text-sm cursor-pointer"
                        aria-label="Zvýšit TT-TG"
                      >
                        +
                      </button>
                    </div>
                  )}

                  {isOutOfRange && (
                    <div className="text-[11px] text-red-700 dark:text-red-300 bg-red-100/70 dark:bg-red-950/40 px-2 py-1 rounded font-medium">
                      Mimo validní rozsah (0–45 mm) – zkontrolujte měření a jednotky.
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {(openMethodology === 'cdi' || openMethodology === 'tt_tg') && (
            <ParameterMethodologyPanel
              parameterId={openMethodology}
              onClose={() => setOpenMethodology(null)}
            />
          )}

          {/* 3. Sulcus Angle (SA), 4. Lateral Trochlear Inclination (LTI), 5. Central Trochlear Bump */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* 3. Sulcus Angle */}
            {(() => {
              const saCheck = getParameterInputState(
                imaging.sulcusAngleDeg,
                Boolean(imaging.sulcusAngleUnmeasurable),
                'sa'
              );
              const isOutOfRange = saCheck.state === 'out_of_range';
              const isUnmeas = saCheck.state === 'anatomically_unmeasurable';
              const isMissing = saCheck.state === 'missing';
              const isPatho =
                saCheck.state === 'valid' && (imaging.sulcusAngleDeg ?? 0) >= 157;

              return (
                <div
                  className={`p-2.5 rounded-[var(--ot-radius-control)] border space-y-2 ${
                    isOutOfRange
                      ? 'border-red-300 dark:border-red-800/70 bg-red-50/40 dark:bg-red-950/20'
                      : 'border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--ot-text-primary)] leading-tight">
                        3. Sulcus angle (SA)
                      </div>
                      <div className="text-[11px] text-[var(--ot-text-muted)] mt-0.5 leading-tight">
                        Norma &lt; 157° · Patol. ≥ 157°
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleMethodology('sa')}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ot-text-secondary)] hover:text-[var(--ot-accent-blue)] cursor-pointer shrink-0"
                      title="Metodika měření a schéma SA"
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>Metodika</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`font-medium ${
                        isOutOfRange || isPatho
                          ? 'text-red-700 dark:text-red-400'
                          : isUnmeas
                          ? 'text-amber-700 dark:text-amber-400'
                          : isMissing
                          ? 'text-[var(--ot-text-muted)]'
                          : 'text-[var(--ot-accent-teal-dark)]'
                      }`}
                    >
                      {isOutOfRange
                        ? 'Mimo rozsah (100–180°)'
                        : isUnmeas
                        ? 'Anatomicky neměřitelný'
                        : isMissing
                        ? 'Nezadáno'
                        : isPatho
                        ? 'Dysplazie (≥ 157°)'
                        : 'Norma (< 157°)'}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...patientCase,
                          imaging: {
                            ...imaging,
                            sulcusAngleUnmeasurable: false,
                            sulcusAngleDeg:
                              imaging.sulcusAngleDeg === undefined ||
                              imaging.sulcusAngleDeg === null
                                ? 150
                                : null,
                          },
                        })
                      }
                      className="font-medium text-[var(--ot-accent-blue)] hover:underline cursor-pointer shrink-0"
                    >
                      {imaging.sulcusAngleDeg !== undefined && imaging.sulcusAngleDeg !== null
                        ? 'Vymazat'
                        : 'Zadat'}
                    </button>
                  </div>

                  <label className="flex items-center gap-1.5 text-[11px] text-[var(--ot-text-secondary)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(imaging.sulcusAngleUnmeasurable)}
                      onChange={(e) =>
                        onChange({
                          ...patientCase,
                          imaging: {
                            ...imaging,
                            sulcusAngleUnmeasurable: e.target.checked,
                            sulcusAngleDeg: e.target.checked
                              ? null
                              : imaging.sulcusAngleDeg ?? null,
                          },
                        })
                      }
                      className="rounded border-[var(--ot-border-strong)] accent-[var(--ot-accent-blue)]"
                    />
                    <span>Anatomicky neměřitelný</span>
                  </label>

                  {!imaging.sulcusAngleUnmeasurable &&
                    imaging.sulcusAngleDeg !== undefined &&
                    imaging.sulcusAngleDeg !== null && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateImaging(
                              'sulcusAngleDeg',
                              Math.max(100, Number((imaging.sulcusAngleDeg! - 1).toFixed(1)))
                            )
                          }
                          className="ot-stepper-btn w-8 h-8 flex items-center justify-center rounded-[5px] font-mono-tabular text-sm cursor-pointer"
                          aria-label="Snížit SA"
                        >
                          −
                        </button>
                        <div className="relative flex-1">
                          <input
                            type="number"
                            value={imaging.sulcusAngleDeg}
                            step={1}
                            onChange={(e) => {
                              const parsed = parseFloat(e.target.value);
                              updateImaging(
                                'sulcusAngleDeg',
                                Number.isNaN(parsed) ? null : parsed
                              );
                            }}
                            className={`ot-input w-full h-8 px-2.5 pr-7 font-mono-tabular text-xs font-medium ${
                              isOutOfRange ? '!border-red-400 focus:!border-red-600' : ''
                            }`}
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-[var(--ot-text-muted)] font-mono-tabular pointer-events-none">
                            °
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateImaging(
                              'sulcusAngleDeg',
                              Math.min(180, Number((imaging.sulcusAngleDeg! + 1).toFixed(1)))
                            )
                          }
                          className="ot-stepper-btn w-8 h-8 flex items-center justify-center rounded-[5px] font-mono-tabular text-sm cursor-pointer"
                          aria-label="Zvýšit SA"
                        >
                          +
                        </button>
                      </div>
                    )}
                </div>
              );
            })()}

            {/* 4. Lateral Trochlear Inclination (LTI) */}
            {(() => {
              const ltiCheck = getParameterInputState(
                imaging.lateralTrochlearInclinationDeg,
                Boolean(imaging.ltiUnmeasurable),
                'lti'
              );
              const isOutOfRange = ltiCheck.state === 'out_of_range';
              const isUnmeas = ltiCheck.state === 'anatomically_unmeasurable';
              const isMissing = ltiCheck.state === 'missing';
              const isPatho =
                ltiCheck.state === 'valid' && (imaging.lateralTrochlearInclinationDeg ?? 99) < 14;

              return (
                <div
                  className={`p-2.5 rounded-[var(--ot-radius-control)] border space-y-2 ${
                    isOutOfRange
                      ? 'border-red-300 dark:border-red-800/70 bg-red-50/40 dark:bg-red-950/20'
                      : 'border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--ot-text-primary)] leading-tight">
                        4. Lateral trochlear inclination (LTI)
                      </div>
                      <div className="text-[11px] text-[var(--ot-text-muted)] mt-0.5 leading-tight">
                        Norma ≥ 14° · Dysplazie &lt; 14°
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleMethodology('lti')}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ot-text-secondary)] hover:text-[var(--ot-accent-blue)] cursor-pointer shrink-0"
                      title="Metodika měření a schéma LTI"
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>Metodika</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`font-medium ${
                        isOutOfRange || isPatho
                          ? 'text-red-700 dark:text-red-400'
                          : isUnmeas
                          ? 'text-amber-700 dark:text-amber-400'
                          : isMissing
                          ? 'text-[var(--ot-text-muted)]'
                          : 'text-[var(--ot-accent-teal-dark)]'
                      }`}
                    >
                      {isOutOfRange
                        ? 'Mimo rozsah (0–45°)'
                        : isUnmeas
                        ? 'Anatomicky neměřitelná'
                        : isMissing
                        ? 'Nezadáno'
                        : isPatho
                        ? 'Dysplazie (< 14°)'
                        : 'Norma (≥ 14°)'}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...patientCase,
                          imaging: {
                            ...imaging,
                            ltiUnmeasurable: false,
                            lateralTrochlearInclinationDeg:
                              imaging.lateralTrochlearInclinationDeg === undefined ||
                              imaging.lateralTrochlearInclinationDeg === null
                                ? 12
                                : null,
                          },
                        })
                      }
                      className="font-medium text-[var(--ot-accent-blue)] hover:underline cursor-pointer shrink-0"
                    >
                      {imaging.lateralTrochlearInclinationDeg !== undefined &&
                      imaging.lateralTrochlearInclinationDeg !== null
                        ? 'Vymazat'
                        : 'Zadat'}
                    </button>
                  </div>

                  <label className="flex items-center gap-1.5 text-[11px] text-[var(--ot-text-secondary)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(imaging.ltiUnmeasurable)}
                      onChange={(e) =>
                        onChange({
                          ...patientCase,
                          imaging: {
                            ...imaging,
                            ltiUnmeasurable: e.target.checked,
                            lateralTrochlearInclinationDeg: e.target.checked
                              ? null
                              : imaging.lateralTrochlearInclinationDeg ?? null,
                          },
                        })
                      }
                      className="rounded border-[var(--ot-border-strong)] accent-[var(--ot-accent-blue)]"
                    />
                    <span>Anatomicky neměřitelná</span>
                  </label>

                  {!imaging.ltiUnmeasurable &&
                    imaging.lateralTrochlearInclinationDeg !== undefined &&
                    imaging.lateralTrochlearInclinationDeg !== null && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateImaging(
                              'lateralTrochlearInclinationDeg',
                              Math.max(
                                0,
                                Number((imaging.lateralTrochlearInclinationDeg! - 1).toFixed(1))
                              )
                            )
                          }
                          className="ot-stepper-btn w-8 h-8 flex items-center justify-center rounded-[5px] font-mono-tabular text-sm cursor-pointer"
                          aria-label="Snížit LTI"
                        >
                          −
                        </button>
                        <div className="relative flex-1">
                          <input
                            type="number"
                            value={imaging.lateralTrochlearInclinationDeg}
                            step={1}
                            onChange={(e) => {
                              const parsed = parseFloat(e.target.value);
                              updateImaging(
                                'lateralTrochlearInclinationDeg',
                                Number.isNaN(parsed) ? null : parsed
                              );
                            }}
                            className={`ot-input w-full h-8 px-2.5 pr-7 font-mono-tabular text-xs font-medium ${
                              isOutOfRange ? '!border-red-400 focus:!border-red-600' : ''
                            }`}
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-[var(--ot-text-muted)] font-mono-tabular pointer-events-none">
                            °
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateImaging(
                              'lateralTrochlearInclinationDeg',
                              Math.min(
                                45,
                                Number((imaging.lateralTrochlearInclinationDeg! + 1).toFixed(1))
                              )
                            )
                          }
                          className="ot-stepper-btn w-8 h-8 flex items-center justify-center rounded-[5px] font-mono-tabular text-sm cursor-pointer"
                          aria-label="Zvýšit LTI"
                        >
                          +
                        </button>
                      </div>
                    )}
                </div>
              );
            })()}

            {/* 5. Central Trochlear Bump */}
            {(() => {
              const bumpVal = imaging.trochlearBumpMm ?? null;
              const bumpCheck = getParameterInputState(bumpVal, false, 'central_bump');
              const isOutOfRange = bumpCheck.state === 'out_of_range';
              const isMissing = bumpCheck.state === 'missing';
              const isPatho = bumpCheck.state === 'valid' && bumpVal! >= 5;

              return (
                <div
                  className={`p-2.5 rounded-[var(--ot-radius-control)] border space-y-2 ${
                    isOutOfRange
                      ? 'border-red-300 dark:border-red-800/70 bg-red-50/40 dark:bg-red-950/20'
                      : 'border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--ot-text-primary)] leading-tight">
                        5. Central trochlear bump
                      </div>
                      <div className="text-[11px] text-[var(--ot-text-muted)] mt-0.5 leading-tight">
                        &lt; 5 mm (typ 0–2) · ≥ 5 mm (typ 3)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleMethodology('central_bump')}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ot-text-secondary)] hover:text-[var(--ot-accent-blue)] cursor-pointer shrink-0"
                      title="Metodika měření a schéma Central bump"
                    >
                      <BookOpen className="w-3 h-3" />
                      <span>Metodika</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`font-medium ${
                        isOutOfRange || isPatho
                          ? 'text-red-700 dark:text-red-400'
                          : isMissing
                          ? 'text-[var(--ot-text-muted)]'
                          : 'text-[var(--ot-accent-teal-dark)]'
                      }`}
                    >
                      {isOutOfRange
                        ? 'Mimo rozsah (0–20 mm)'
                        : isMissing
                        ? 'Nezadáno'
                        : isPatho
                        ? 'Bump ≥ 5 mm (Typ 3)'
                        : 'Norma (< 5 mm)'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateImaging('trochlearBumpMm', bumpVal === null ? 5.5 : null)
                      }
                      className="font-medium text-[var(--ot-accent-blue)] hover:underline cursor-pointer shrink-0"
                    >
                      {bumpVal !== null ? 'Vymazat' : 'Zadat'}
                    </button>
                  </div>

                  {bumpVal !== null && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateImaging(
                            'trochlearBumpMm',
                            Math.max(0, Number((bumpVal - 0.5).toFixed(1)))
                          )
                        }
                        className="ot-stepper-btn w-8 h-8 flex items-center justify-center rounded-[5px] font-mono-tabular text-sm cursor-pointer"
                        aria-label="Snížit Central bump"
                      >
                        −
                      </button>
                      <div className="relative flex-1">
                        <input
                          type="number"
                          value={bumpVal}
                          step={0.5}
                          onChange={(e) => {
                            const parsed = parseFloat(e.target.value);
                            updateImaging('trochlearBumpMm', Number.isNaN(parsed) ? null : parsed);
                          }}
                          className={`ot-input w-full h-8 px-2.5 pr-9 font-mono-tabular text-xs font-medium ${
                            isOutOfRange ? '!border-red-400 focus:!border-red-600' : ''
                          }`}
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-[var(--ot-text-muted)] font-mono-tabular pointer-events-none">
                          mm
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateImaging(
                            'trochlearBumpMm',
                            Math.min(20, Number((bumpVal + 0.5).toFixed(1)))
                          )
                        }
                        className="ot-stepper-btn w-8 h-8 flex items-center justify-center rounded-[5px] font-mono-tabular text-sm cursor-pointer"
                        aria-label="Zvýšit Central bump"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {(openMethodology === 'sa' ||
            openMethodology === 'lti' ||
            openMethodology === 'central_bump') && (
            <ParameterMethodologyPanel
              parameterId={openMethodology}
              onClose={() => setOpenMethodology(null)}
            />
          )}
        </div>

        {/* Trochlear Classification: Auto MRI Dejour 3.0 readout + Direct Dejour A-D or Dejour 3.0 selector (no A-D <-> 0-3 auto-conversion) */}
        {(() => {
          const autoV3 = computeAutoDejourV3(imaging);
          const directV3: DejourV3Grade = imaging.dejourV3Direct ?? 'none';

          return (
            <div className="rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[var(--ot-text-primary)]">
                    Klasifikace trochleární dysplazie (Dejour 3.0 / Dejour A–D)
                  </div>
                  <div className="text-[11px] text-[var(--ot-text-muted)]">
                    Automatický výpočet Dejour 3.0 z SA, LTI a bumpu nebo přímé zadání známého stupně bez vytváření smyšlených numerických hodnot
                  </div>
                </div>
              </div>

              {/* Automatic MRI Dejour 3.0 readout */}
              <div
                className={`px-2.5 py-2 rounded-[5px] border space-y-1 ${
                  autoV3.requiresMeasurementCheck
                    ? 'bg-red-50/70 dark:bg-red-950/30 border-red-200 dark:border-red-800/70'
                    : 'bg-[var(--ot-surface-card)] border-[var(--ot-border-hairline)]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[var(--ot-text-secondary)]">
                    Auto MRI Dejour 3.0 (DOI 10.1002/ksa.12539):
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      autoV3.computedGrade === 'out_of_range' ||
                      autoV3.computedGrade === 'grade_3'
                        ? 'text-red-700 dark:text-red-400'
                        : autoV3.computedGrade === 'unclassifiable' || autoV3.isDysplastic
                        ? 'text-amber-700 dark:text-amber-400'
                        : autoV3.computedGrade === 'grade_0'
                        ? 'text-[var(--ot-accent-teal-dark)]'
                        : 'text-[var(--ot-text-secondary)]'
                    }`}
                  >
                    {autoV3.labelCs}
                  </span>
                </div>
                {autoV3.hasAnyMetric && (
                  <div
                    className={`text-[11px] flex items-start gap-1.5 ${
                      autoV3.requiresMeasurementCheck ? 'text-red-800 dark:text-red-300 font-medium' : 'text-[var(--ot-text-muted)]'
                    }`}
                  >
                    {autoV3.requiresMeasurementCheck && (
                      <AlertTriangle className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    )}
                    <span>{autoV3.detailCs}</span>
                  </div>
                )}
              </div>

              {/* Switcher for direct entry without conversion */}
              <div className="flex flex-wrap gap-1 ot-well p-1">
                {(
                  [
                    { id: 'auto_v3', label: 'Použít výpočet z MRI měření' },
                    { id: 'dejour_ad', label: 'Přímé zadání Dejour A–D' },
                    { id: 'dejour_v3', label: 'Přímé zadání Dejour 3.0' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDirectClassificationSystem(tab.id)}
                    className={`flex-1 min-w-fit max-w-full px-2.5 py-1 text-[11px] font-medium rounded-[4px] sm:whitespace-nowrap cursor-pointer transition-colors ${
                      effectiveSelectorTab === tab.id
                        ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] shadow-2xs'
                        : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {effectiveSelectorTab === 'dejour_ad' && (
                <div className="flex flex-wrap gap-1 ot-well p-1">
                  {(
                    [
                      { value: 'none', label: 'Nezadáno' },
                      { value: 'dejour_A', label: 'Dejour A' },
                      { value: 'dejour_B', label: 'Dejour B' },
                      { value: 'dejour_C', label: 'Dejour C' },
                      { value: 'dejour_D', label: 'Dejour D' },
                    ] as SegmentedOption<DejourType>[]
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateImaging('trochlearDysplasia', opt.value)}
                      className={`flex-1 min-w-fit max-w-full px-2.5 py-1.5 text-xs font-medium rounded-[5px] transition-colors text-center sm:whitespace-nowrap cursor-pointer ${
                        imaging.trochlearDysplasia === opt.value
                          ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] border border-[var(--ot-accent-blue-border)] shadow-2xs'
                          : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)] border border-transparent'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              {effectiveSelectorTab === 'dejour_v3' && (
                <div className="flex flex-wrap gap-1 ot-well p-1">
                  {(
                    [
                      { value: 'none', label: 'Nezadáno' },
                      { value: 'grade_0', label: 'Typ 0' },
                      { value: 'grade_1', label: 'Typ 1' },
                      { value: 'grade_2', label: 'Typ 2' },
                      { value: 'grade_3', label: 'Typ 3' },
                    ] as SegmentedOption<DejourV3Grade>[]
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateImaging('dejourV3Direct', opt.value)}
                      className={`flex-1 min-w-fit max-w-full px-2.5 py-1.5 text-xs font-medium rounded-[5px] transition-colors text-center sm:whitespace-nowrap cursor-pointer ${
                        directV3 === opt.value
                          ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] border border-[var(--ot-accent-blue-border)] shadow-2xs'
                          : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)] border border-transparent'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* Contextual Supplementary Functional Measurement: Sagittal Patellofemoral Engagement (SPE) */}
        {(() => {
          const hasSuspectedEngagement = Boolean(imaging.suspectedInsufficientEngagement);
          const showSpeCard = conditionalPlan.speEngagement.visible;

          const speMode = imaging.speInputMode ?? 'direct';
          const speVal = imaging.speRatio ?? null;
          const speCheck = getParameterInputState(speVal, false, 'spe');
          const speCalc =
            speMode === 'distances'
              ? computeSpeFromDistances(imaging.speTlMm, imaging.spePlMm)
              : null;
          const isSpeOutOfRange =
            speMode === 'distances'
              ? speCalc?.state === 'out_of_range' ||
                (imaging.speTlMm !== null &&
                  imaging.speTlMm !== undefined &&
                  (imaging.speTlMm < SPE_DISTANCE_BOUNDS.tlMinMm ||
                    imaging.speTlMm > SPE_DISTANCE_BOUNDS.tlMaxMm)) ||
                (imaging.spePlMm !== null &&
                  imaging.spePlMm !== undefined &&
                  (imaging.spePlMm < SPE_DISTANCE_BOUNDS.plMinMm ||
                    imaging.spePlMm > SPE_DISTANCE_BOUNDS.plMaxMm))
              : speCheck.state === 'out_of_range';
          const isSpePatho = !isSpeOutOfRange && speVal !== null && speVal < 0.45;

          const updateSpeDistances = (tlMm: number | null, plMm: number | null) => {
            const res = computeSpeFromDistances(tlMm, plMm);
            onChange({
              ...patientCase,
              imaging: {
                ...imaging,
                speInputMode: 'distances',
                speTlMm: tlMm,
                spePlMm: plMm,
                speRatio: res.value,
              },
            });
          };

          return showSpeCard ? (
            <div
              className={`rounded-[var(--ot-radius-control)] border p-3 space-y-2.5 ${
                isSpeOutOfRange
                  ? 'border-red-300 dark:border-red-800/70 bg-red-50/40 dark:bg-red-950/20'
                  : 'border-[var(--ot-accent-blue-border)] bg-[var(--ot-accent-blue-soft)]'
              }`}
            >
              {renderConditionalHeader(conditionalPlan.speEngagement)}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 ot-well p-0.5">
                  <button
                    type="button"
                    onClick={() => updateImaging('speInputMode', 'direct')}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded-[4px] cursor-pointer ${
                      speMode === 'direct'
                        ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] shadow-2xs'
                        : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)]'
                    }`}
                  >
                    Přímý index
                  </button>
                  <button
                    type="button"
                    onClick={() => updateImaging('speInputMode', 'distances')}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded-[4px] cursor-pointer ${
                      speMode === 'distances'
                        ? 'bg-[var(--ot-surface-card)] text-[var(--ot-accent-blue)] shadow-2xs'
                        : 'text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)]'
                    }`}
                  >
                    TL / PL (mm)
                  </button>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleMethodology('spe')}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ot-text-secondary)] hover:text-[var(--ot-accent-blue)] cursor-pointer shrink-0"
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>Metodika</span>
                  </button>
                  <span
                    className={`text-[11px] font-medium ${
                      isSpeOutOfRange || isSpePatho
                        ? 'text-red-700 dark:text-red-400'
                        : speVal === null
                        ? 'text-[var(--ot-text-muted)]'
                        : 'text-[var(--ot-accent-teal-dark)]'
                    }`}
                  >
                    {isSpeOutOfRange
                      ? 'Mimo rozsah (0,00–1,50)'
                      : speVal === null
                      ? 'Nezadáno'
                      : isSpePatho
                      ? 'Nedostatečný (< 0,45)'
                      : 'Norma (≥ 0,45)'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        speVal !== null ||
                        (imaging.speTlMm !== null && imaging.speTlMm !== undefined) ||
                        (imaging.spePlMm !== null && imaging.spePlMm !== undefined)
                      ) {
                        onChange({
                          ...patientCase,
                          imaging: {
                            ...imaging,
                            speRatio: null,
                            speTlMm: null,
                            spePlMm: null,
                          },
                        });
                      } else if (speMode === 'distances') {
                        updateSpeDistances(12, 30);
                      } else {
                        updateImaging('speRatio', 0.38);
                      }
                    }}
                    className="text-[11px] font-medium text-[var(--ot-accent-blue)] hover:underline cursor-pointer"
                  >
                    {speVal !== null ||
                    (imaging.speTlMm !== null && imaging.speTlMm !== undefined) ||
                    (imaging.spePlMm !== null && imaging.spePlMm !== undefined)
                      ? 'Vymazat'
                      : 'Zadat'}
                  </button>
                </div>
              </div>

              {speMode === 'direct' && speVal !== null && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateImaging('speRatio', Math.max(0, Number((speVal - 0.05).toFixed(2))))
                    }
                    className="ot-stepper-btn w-8 h-8 flex items-center justify-center rounded-[5px] font-mono-tabular text-sm cursor-pointer"
                    aria-label="Snížit SPE"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    value={speVal}
                    step={0.05}
                    onChange={(e) => {
                      const parsed = parseFloat(e.target.value);
                      updateImaging('speRatio', Number.isNaN(parsed) ? null : parsed);
                    }}
                    className={`ot-input w-full h-8 px-2.5 font-mono-tabular text-xs font-medium ${
                      isSpeOutOfRange ? '!border-red-400 focus:!border-red-600' : ''
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateImaging('speRatio', Math.min(1.5, Number((speVal + 0.05).toFixed(2))))
                    }
                    className="ot-stepper-btn w-8 h-8 flex items-center justify-center rounded-[5px] font-mono-tabular text-sm cursor-pointer"
                    aria-label="Zvýšit SPE"
                  >
                    +
                  </button>
                </div>
              )}

              {speMode === 'distances' && (
                <div className="space-y-1.5">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-[var(--ot-text-secondary)] mb-0.5">
                        TL (překryv trochley, mm)
                      </label>
                      <input
                        type="number"
                        step={0.5}
                        placeholder="např. 11"
                        value={imaging.speTlMm ?? ''}
                        onChange={(e) => {
                          const parsed = parseFloat(e.target.value);
                          updateSpeDistances(
                            Number.isNaN(parsed) ? null : parsed,
                            imaging.spePlMm ?? null
                          );
                        }}
                        className="ot-input w-full h-8 px-2 font-mono-tabular text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[var(--ot-text-secondary)] mb-0.5">
                        PL (délka chrupavky pately, mm)
                      </label>
                      <input
                        type="number"
                        step={0.5}
                        placeholder="např. 28"
                        value={imaging.spePlMm ?? ''}
                        onChange={(e) => {
                          const parsed = parseFloat(e.target.value);
                          updateSpeDistances(
                            imaging.speTlMm ?? null,
                            Number.isNaN(parsed) ? null : parsed
                          );
                        }}
                        className="ot-input w-full h-8 px-2 font-mono-tabular text-xs"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] px-2 py-1 rounded bg-[var(--ot-surface-card)] border border-[var(--ot-border-hairline)]">
                    <span className="text-[var(--ot-text-secondary)]">Vypočtený SPE (TL / PL):</span>
                    <span className="font-mono-tabular font-semibold text-[var(--ot-text-primary)]">
                      {speVal !== null ? speVal.toFixed(2) : '–'}
                    </span>
                  </div>
                </div>
              )}

              {isSpeOutOfRange && (
                <div className="text-[11px] text-red-700 dark:text-red-300 bg-red-100/70 dark:bg-red-950/40 px-2 py-1 rounded font-medium">
                  {speMode === 'distances'
                    ? speCalc?.errorCs ??
                      `Vzdálenosti TL (${SPE_DISTANCE_BOUNDS.tlMinMm}–${SPE_DISTANCE_BOUNDS.tlMaxMm} mm) nebo PL (${SPE_DISTANCE_BOUNDS.plMinMm}–${SPE_DISTANCE_BOUNDS.plMaxMm} mm) jsou mimo rozsah.`
                    : `Mimo validní rozsah (${MEASUREMENT_METHODOLOGIES.spe.validRange.labelCs}) – zkontrolujte hodnotu.`}
                </div>
              )}

              {openMethodology === 'spe' && (
                <ParameterMethodologyPanel
                  parameterId="spe"
                  onClose={() => setOpenMethodology(null)}
                />
              )}
            </div>
          ) : (
            <label className="flex items-center gap-2 text-xs text-[var(--ot-text-secondary)] cursor-pointer select-none px-1">
              <input
                type="checkbox"
                checked={hasSuspectedEngagement}
                onChange={(e) => updateImaging('suspectedInsufficientEngagement', e.target.checked)}
                className="rounded border-[var(--ot-border-strong)] accent-[var(--ot-accent-blue)]"
              />
              <span>
                Podezření na nedostatečný sagitální engagement (nabídnout doplňkové měření SPE)
              </span>
            </label>
          );
        })()}

        {/* Conditional Diagnostic Modules (Strictly displayed ONLY when clinically/radiologically indicated) */}
        {conditionalPlan.highTttgEtiology.visible && (
          <div className="rounded-[var(--ot-radius-control)] border border-[var(--ot-accent-blue-border)] bg-[var(--ot-accent-blue-soft)] p-3 space-y-2.5">
            {renderConditionalHeader(conditionalPlan.highTttgEtiology)}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <NullableNumberField
                label="TT–PCL vzdálenost"
                unit="mm"
                referenceText="Norma < 21 · Patol. ≥ 24 mm"
                value={imaging.ttPclMm}
                step={1}
                min={5}
                max={40}
                defaultWhenEnabled={20}
                isBorderline={(v) => v >= 21 && v < 24}
                isPathologic={(v) => v >= 24}
                onChange={(v) => updateImaging('ttPclMm', v)}
              />

              <NullableNumberField
                label="Zevní tibiofemorální rotace (v extenzi)"
                unit="°"
                referenceText="Norma ≤ 10° · > 10° nadhodnocuje TT–TG"
                value={imaging.tibiofemoralRotationDeg ?? null}
                step={1}
                min={-10}
                max={35}
                defaultWhenEnabled={12}
                isBorderline={(v) => v > 7 && v <= 10}
                isPathologic={(v) => v > 10}
                onChange={(v) => updateImaging('tibiofemoralRotationDeg', v)}
              />
            </div>

            <SegmentedGroup<TrochlearGrooveMedialization>
              label="Posouzení medializace trochleárního žlábku (dysplastická trochlea)"
              value={imaging.trochlearGrooveMedialization ?? 'not_assessed'}
              columns={3}
              onChange={(v) => updateImaging('trochlearGrooveMedialization', v)}
              options={[
                { value: 'not_assessed', label: 'Nehodnoceno' },
                { value: 'absent', label: 'Nepřítomna' },
                { value: 'present', label: 'Přítomna (žlábek mediálně)' },
              ]}
            />
          </div>
        )}

        {conditionalPlan.torsionalProfile.visible && (
          <div className="rounded-[var(--ot-radius-control)] border border-[var(--ot-accent-blue-border)] bg-[var(--ot-accent-blue-soft)] p-3 space-y-2.5">
            {renderConditionalHeader(conditionalPlan.torsionalProfile)}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <NullableNumberField
                label="Antetorze femuru (CT profil)"
                unit="°"
                referenceText="Norma 10–20° · Patol. > 25–30°"
                value={imaging.femoralAnteversionDeg}
                step={1}
                min={0}
                max={60}
                defaultWhenEnabled={28}
                isBorderline={(v) => v > 20 && v <= 25}
                isPathologic={(v) => v > 25}
                onChange={(v) => updateImaging('femoralAnteversionDeg', v)}
              />

              <NullableNumberField
                label="Zevní torze tibie (CT profil)"
                unit="°"
                referenceText="Norma 20–30° · Patol. > 35–40°"
                value={imaging.externalTibialTorsionDeg}
                step={1}
                min={5}
                max={65}
                defaultWhenEnabled={38}
                isBorderline={(v) => v > 30 && v <= 35}
                isPathologic={(v) => v > 35}
                onChange={(v) => updateImaging('externalTibialTorsionDeg', v)}
              />
            </div>

            <div className="space-y-1">
              <div className="text-[11px] font-medium text-[var(--ot-text-secondary)]">
                Metodika CT měření antetorze femuru (rozdíl až 8–10° mezi metodami)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(
                  [
                    ['not_specified', 'Neuvedeno'],
                    ['waidelich', 'Waidelich'],
                    ['murphy', 'Murphy'],
                    ['hernandez', 'Hernandez'],
                  ] as const
                ).map(([val, label]) => {
                  const active = (imaging.torsionMeasurementMethod ?? 'not_specified') === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateImaging('torsionMeasurementMethod', val)}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded-[var(--ot-radius-control)] border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--ot-surface-card)] border-[var(--ot-accent-blue-border)] text-[var(--ot-accent-blue)] shadow-2xs'
                          : 'bg-[var(--ot-surface-subtle)] border-[var(--ot-border-hairline)] text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {conditionalPlan.coronalValgus.visible && (
          <div className="rounded-[var(--ot-radius-control)] border border-[var(--ot-accent-blue-border)] bg-[var(--ot-accent-blue-soft)] p-3 space-y-2.5">
            {renderConditionalHeader(conditionalPlan.coronalValgus)}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
              <NullableNumberField
                label="HKA mechanický valgus (dlouhá osa DK)"
                unit="°"
                referenceText="Norma 0–3° · Patol. > 5°"
                value={imaging.mechanicalValgusDeg}
                step={1}
                min={-10}
                max={20}
                defaultWhenEnabled={6}
                isBorderline={(v) => v > 3 && v <= 5}
                isPathologic={(v) => v > 5}
                onChange={(v) => updateImaging('mechanicalValgusDeg', v)}
              />

              <label className="flex items-start gap-2 p-2.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-card)] text-xs text-[var(--ot-text-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(conditionalPlan.coronalValgus.showMldfaMpta)}
                  onChange={(e) => updateImaging('axialCorrectionConsidered', e.target.checked)}
                  className="mt-0.5 rounded border-[var(--ot-border-strong)] accent-[var(--ot-accent-blue)]"
                />
                <span>
                  <span className="font-medium text-[var(--ot-text-primary)] block">
                    Zvažuje se osová korekce (doplnit mLDFA a MPTA)
                  </span>
                  <span className="text-[11px] text-[var(--ot-text-muted)]">
                    Rozlišuje femorální vs. tibiální zdroj valgozity pro volbu DFO / HTO.
                  </span>
                </span>
              </label>
            </div>

            {conditionalPlan.coronalValgus.showMldfaMpta && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <NullableNumberField
                  label="mLDFA (mechanický laterální distální femorální úhel)"
                  unit="°"
                  referenceText="Norma 85–90° · < 85° femorální valgus"
                  value={imaging.mldfaDeg ?? null}
                  step={1}
                  min={70}
                  max={100}
                  defaultWhenEnabled={83}
                  isPathologic={(v) => v < 85}
                  isBorderline={(v) => v > 90}
                  onChange={(v) => updateImaging('mldfaDeg', v)}
                />

                <NullableNumberField
                  label="MPTA (mediální proximální tibiální úhel)"
                  unit="°"
                  referenceText="Norma 85–90° · > 90° tibiální valgus"
                  value={imaging.mptaDeg ?? null}
                  step={1}
                  min={75}
                  max={105}
                  defaultWhenEnabled={88}
                  isPathologic={(v) => v > 90}
                  isBorderline={(v) => v < 85}
                  onChange={(v) => updateImaging('mptaDeg', v)}
                />
              </div>
            )}
          </div>
        )}

        {/* MRI Findings Assessable in ALL Patients + Positive-Only Subfields */}
        <div className="rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] p-3 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-[var(--ot-text-primary)]">
                MRI nález (hodnotitelný u všech pacientů)
              </div>
              <div className="text-[11px] text-[var(--ot-text-muted)]">
                Nedostupnost MRI („Nehodnoceno“) není nikdy použita jako důkaz normální anatomie. Podrobnosti se zobrazí pouze při pozitivním nálezu.
              </div>
            </div>
          </div>

          {/* 1. MPFL status */}
          <div className="space-y-2 pt-2 border-t border-[var(--ot-border-hairline)]">
            <div className="flex flex-wrap items-baseline justify-between gap-1">
              <span className="text-[11px] text-[var(--ot-text-muted)]">
                <strong className="text-[var(--ot-text-secondary)]">MPFL:</strong>{' '}
                {conditionalPlan.mriFindingsRationale.mpfl.treatmentImpactCs}
              </span>
            </div>
            <SegmentedGroup<MriMpflStatus>
              label="Stav MPFL (MRI)"
              value={imaging.mpflStatus ?? 'not_evaluated'}
              columns={5}
              onChange={(v) => updateImaging('mpflStatus', v)}
              options={[
                { value: 'not_evaluated', label: 'Nehodnoc.' },
                { value: 'intact', label: 'Intaktní' },
                { value: 'sprain_partial', label: 'Parciální' },
                { value: 'complete_tear', label: 'Ruptura' },
                { value: 'attenuated_chronic', label: 'Chron. ins.' },
              ]}
            />
            {imaging.mpflStatus &&
              imaging.mpflStatus !== 'not_evaluated' &&
              imaging.mpflStatus !== 'intact' && (
                <div className="grid grid-cols-1 gap-2.5 p-2.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-card)]">
                  <SegmentedGroup<MpflTearLocation>
                    label="Lokalizace léze MPFL"
                    value={imaging.mpflTearLocation ?? 'unknown'}
                    columns={2}
                    onChange={(v) => updateImaging('mpflTearLocation', v)}
                    options={[
                      { value: 'femoral', label: 'Femorální' },
                      { value: 'patellar', label: 'Patelární' },
                      { value: 'midsubstance', label: 'Střední' },
                      { value: 'multifocal', label: 'Multifokální' },
                    ]}
                  />
                  <SegmentedGroup<MpflSeverity>
                    label="Závažnost léze MPFL"
                    value={imaging.mpflSeverity ?? 'complete'}
                    columns={3}
                    onChange={(v) => updateImaging('mpflSeverity', v)}
                    options={[
                      { value: 'partial', label: 'Parciální' },
                      { value: 'complete', label: 'Kompletní' },
                      { value: 'chronic_insufficiency', label: 'Chronická' },
                    ]}
                  />
                  <SegmentedGroup<MpflLesionCharacter>
                    label="Charakter léze MPFL"
                    value={imaging.mpflLesionCharacter ?? 'acute_avulsion'}
                    columns={3}
                    onChange={(v) => updateImaging('mpflLesionCharacter', v)}
                    options={[
                      { value: 'acute_avulsion', label: 'Avulze' },
                      { value: 'intrasubstance_tear', label: 'Ruptura vazu' },
                      { value: 'chronic_scarring', label: 'Jizvení' },
                    ]}
                  />
                </div>
              )}
          </div>

          {/* 2. Osteochondral fragment */}
          <div className="space-y-2 pt-2 border-t border-[var(--ot-border-hairline)]">
            <div className="text-[11px] text-[var(--ot-text-muted)]">
              <strong className="text-[var(--ot-text-secondary)]">Osteochondrální fragment:</strong>{' '}
              {conditionalPlan.mriFindingsRationale.ocf.treatmentImpactCs}
            </div>
            <SegmentedGroup<OsteochondralFinding>
              label="Přítomnost osteochondrálního fragmentu (RTG / MRI)"
              value={imaging.osteochondralFracture}
              columns={3}
              onChange={(v) => updateImaging('osteochondralFracture', v)}
              options={[
                { value: 'none', label: 'Nepřítomno' },
                { value: 'small_avulsion', label: 'Drobná avulze' },
                { value: 'displaced_fragment', label: 'Dislokovaný fragment' },
              ]}
            />
            {imaging.osteochondralFracture !== 'none' && (
              <div className="space-y-2 p-2.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-card)]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <SegmentedGroup<OcfLocation>
                    label="Lokalizace fragmentu"
                    value={imaging.ocfLocation ?? 'patella_medial'}
                    columns={3}
                    onChange={(v) => updateImaging('ocfLocation', v)}
                    options={[
                      { value: 'patella_medial', label: 'Med. patela' },
                      { value: 'lateral_femoral_condyle', label: 'Lat. kondyl' },
                      { value: 'loose_body', label: 'Volné těleso' },
                    ]}
                  />
                  <NullableNumberField
                    label="Velikost fragmentu"
                    unit="mm"
                    referenceText="≥ 10 mm v zátěžové zóně -> refixace"
                    value={imaging.ocfSizeMm ?? null}
                    step={1}
                    min={2}
                    max={45}
                    defaultWhenEnabled={12}
                    isPathologic={(v) => v >= 10}
                    onChange={(v) => updateImaging('ocfSizeMm', v)}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <SegmentedGroup<OcfSeverity>
                    label="Závažnost / dislokace"
                    value={imaging.ocfSeverity ?? 'displaced_loose'}
                    columns={3}
                    onChange={(v) => updateImaging('ocfSeverity', v)}
                    options={[
                      { value: 'non_displaced', label: 'Nedislokovaný' },
                      { value: 'displaced_loose', label: 'Dislokovaný' },
                      { value: 'comminuted', label: 'Kominutivní' },
                    ]}
                  />
                  <SegmentedGroup<OcfCharacter>
                    label="Charakter fragmentu"
                    value={imaging.ocfCharacter ?? 'osteochondral_bone_cap'}
                    columns={2}
                    onChange={(v) => updateImaging('ocfCharacter', v)}
                    options={[
                      { value: 'osteochondral_bone_cap', label: 'Osteochondrální' },
                      { value: 'pure_chondral', label: 'Čistě chondrální' },
                    ]}
                  />
                </div>
              </div>
            )}
          </div>

          {/* 3. Chondral lesion */}
          <div className="space-y-2 pt-2 border-t border-[var(--ot-border-hairline)]">
            <div className="text-[11px] text-[var(--ot-text-muted)]">
              <strong className="text-[var(--ot-text-secondary)]">Chondrální léze:</strong>{' '}
              {conditionalPlan.mriFindingsRationale.chondral.treatmentImpactCs}
            </div>
            <SegmentedGroup<TriStatePresence>
              label="Přítomnost chondrální léze (MRI)"
              value={imaging.chondralLesionStatus ?? 'not_evaluated'}
              columns={3}
              onChange={(v) => {
                const nextImg: PatientCase['imaging'] = {
                  ...imaging,
                  chondralLesionStatus: v,
                };
                nextImg.cartilageStatus = deriveSyncedCartilageStatus(nextImg);
                onChange({ ...patientCase, imaging: nextImg });
              }}
              options={[
                { value: 'not_evaluated', label: 'Nehodnoceno' },
                { value: 'absent', label: 'Nepřítomna' },
                { value: 'present', label: 'Přítomna (pozitivní)' },
              ]}
            />
            {imaging.chondralLesionStatus === 'present' && (
              <div className="space-y-2 p-2.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-card)]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <SegmentedGroup<ChondralLocation>
                    label="Lokalizace chondrální léze"
                    value={imaging.chondralLocation ?? 'patella_lateral'}
                    columns={3}
                    onChange={(v) => updateImaging('chondralLocation', v)}
                    options={[
                      { value: 'patella_medial_odd', label: 'Med. patela' },
                      { value: 'patella_lateral', label: 'Lat. patela' },
                      { value: 'trochlea_lateral', label: 'Lat. trochlea' },
                    ]}
                  />
                  <NullableNumberField
                    label="Velikost defektu"
                    unit="cm²"
                    referenceText="≥ 1,0 cm² ICRS III–IV -> AMIC/MACI"
                    value={imaging.chondralSizeCm2 ?? null}
                    step={0.2}
                    min={0.1}
                    max={12}
                    defaultWhenEnabled={1.2}
                    isPathologic={(v) => v >= 1}
                    onChange={(v) => updateImaging('chondralSizeCm2', v)}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <SegmentedGroup<ChondralSeverity>
                    label="Závažnost (ICRS stupeň)"
                    value={imaging.chondralSeverity ?? 'icrs_1_2'}
                    columns={3}
                    onChange={(v) => {
                      const nextImg: PatientCase['imaging'] = {
                        ...imaging,
                        chondralSeverity: v,
                      };
                      nextImg.cartilageStatus = deriveSyncedCartilageStatus(nextImg);
                      onChange({ ...patientCase, imaging: nextImg });
                    }}
                    options={[
                      { value: 'icrs_1_2', label: 'ICRS I–II' },
                      { value: 'icrs_3', label: 'ICRS III' },
                      { value: 'icrs_4', label: 'ICRS IV' },
                    ]}
                  />
                  <SegmentedGroup<ChondralCharacter>
                    label="Charakter léze"
                    value={imaging.chondralCharacter ?? 'fissure_fibrillation'}
                    columns={2}
                    onChange={(v) => updateImaging('chondralCharacter', v)}
                    options={[
                      { value: 'fissure_fibrillation', label: 'Fisury / fibrilace' },
                      { value: 'delamination_flap', label: 'Delaminace' },
                      { value: 'contained_full_thickness', label: 'Ohraničený defekt' },
                      { value: 'uncontained_subchondral', label: 'Subchondr. kost' },
                    ]}
                  />
                </div>
              </div>
            )}
          </div>

          {/* 4. Significant Patellofemoral Osteoarthritis */}
          <div className="space-y-2 pt-2 border-t border-[var(--ot-border-hairline)]">
            <div className="text-[11px] text-[var(--ot-text-muted)]">
              <strong className="text-[var(--ot-text-secondary)]">Femoropatelární artróza:</strong>{' '}
              {conditionalPlan.mriFindingsRationale.pfOa.treatmentImpactCs}
            </div>
            <SegmentedGroup<TriStatePresence>
              label="Přítomnost významné femoropatelární artrózy"
              value={imaging.pfOsteoarthritisStatus ?? 'not_evaluated'}
              columns={3}
              onChange={(v) => {
                const nextImg: PatientCase['imaging'] = {
                  ...imaging,
                  pfOsteoarthritisStatus: v,
                };
                nextImg.cartilageStatus = deriveSyncedCartilageStatus(nextImg);
                onChange({ ...patientCase, imaging: nextImg });
              }}
              options={[
                { value: 'not_evaluated', label: 'Nehodnoceno' },
                { value: 'absent', label: 'Nepřítomna' },
                { value: 'present', label: 'Přítomna (pozitivní)' },
              ]}
            />
            {imaging.pfOsteoarthritisStatus === 'present' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-card)]">
                <SegmentedGroup<PfOaLocation>
                  label="Lokalizace PF artrózy"
                  value={imaging.pfOaLocation ?? 'lateral_pf'}
                  columns={2}
                  onChange={(v) => updateImaging('pfOaLocation', v)}
                  options={[
                    { value: 'lateral_pf', label: 'Laterální PF' },
                    { value: 'medial_pf', label: 'Mediální PF' },
                    { value: 'central_trochlear', label: 'Trochleární' },
                    { value: 'pan_pf', label: 'Celý PF kloub' },
                  ]}
                />
                <SegmentedGroup<PfOaExtent>
                  label="Velikost / rozsah postižení"
                  value={imaging.pfOaExtent ?? 'diffuse_pf'}
                  columns={3}
                  onChange={(v) => updateImaging('pfOaExtent', v)}
                  options={[
                    { value: 'focal_compartment', label: 'Fokální' },
                    { value: 'diffuse_pf', label: 'Difuzní PF' },
                    { value: 'tricompartmental', label: 'Tříkomp.' },
                  ]}
                />
                <SegmentedGroup<PfOaSeverity>
                  label="Závažnost (Iwano)"
                  value={imaging.pfOaSeverity ?? 'iwano_3'}
                  columns={3}
                  onChange={(v) => {
                    const nextImg: PatientCase['imaging'] = {
                      ...imaging,
                      pfOaSeverity: v,
                    };
                    nextImg.cartilageStatus = deriveSyncedCartilageStatus(nextImg);
                    onChange({ ...patientCase, imaging: nextImg });
                  }}
                  options={[
                    { value: 'iwano_1_2', label: 'Iwano I–II' },
                    { value: 'iwano_3', label: 'Iwano III' },
                    { value: 'iwano_4', label: 'Iwano IV' },
                  ]}
                />
                <SegmentedGroup<PfOaCharacter>
                  label="Charakter změn"
                  value={imaging.pfOaCharacter ?? 'joint_space_narrowing'}
                  columns={3}
                  onChange={(v) => updateImaging('pfOaCharacter', v)}
                  options={[
                    { value: 'joint_space_narrowing', label: 'Zúžení štěrbiny' },
                    { value: 'bone_on_bone_eburnation', label: 'Eburnace' },
                    { value: 'osteophytes_cysts', label: 'Osteofyty/cysty' },
                  ]}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 4: Optional Detailed Scores & Additional Clinical Parameters (Collapsed by Default) */}
      <section className="p-4">
        <button
          type="button"
          onClick={() => setShowOptionalScores((v) => !v)}
          aria-expanded={showOptionalScores}
          className="w-full flex items-center justify-between text-xs font-semibold text-[var(--ot-text-primary)] hover:text-[var(--ot-accent-blue)] cursor-pointer"
        >
          <span>4. Volitelné podrobné skóre a další parametry (Beighton, Kujala, Lysholm, Tilt)</span>
          {showOptionalScores ? (
            <ChevronDown className="w-4 h-4 shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 shrink-0" />
          )}
        </button>

        {showOptionalScores && (
          <div className="mt-3 space-y-3 pt-3 border-t border-[var(--ot-border-hairline)]">
            {isFirstDislocation && (
              <label className="flex items-start gap-2.5 p-2.5 rounded-[var(--ot-radius-control)] border border-[var(--ot-border-hairline)] bg-[var(--ot-surface-subtle)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={anamnesis.enableOptionalPissScore !== false}
                  onChange={(e) =>
                    updateAnamnesis('enableOptionalPissScore', e.target.checked)
                  }
                  className="mt-0.5 rounded border-[var(--ot-border-strong)] accent-[var(--ot-accent-blue)]"
                />
                <span className="text-xs text-[var(--ot-text-secondary)] leading-snug">
                  <strong className="font-semibold text-[var(--ot-text-primary)]">
                    Volitelný výpočet PISS skóre (Balcarek 2014)
                  </strong>{' '}
                  – validováno výhradně pro první luxaci pately (nepřidává duplicitní skóre RIP/Jaquith).
                </span>
              </label>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <NullableNumberField
                label="Detailní Beighton score"
                unit="b."
                referenceText="0–9 bodů · ≥ 4 hyperlaxita"
                value={clinical.beightonScore ?? null}
                step={1}
                min={0}
                max={9}
                defaultWhenEnabled={5}
                isPathologic={(v) => v >= 4}
                onChange={(v) => {
                  onChange({
                    ...patientCase,
                    clinical: {
                      ...clinical,
                      beightonScore: v,
                      ...(v !== null
                        ? {
                            hyperlaxityStatus: v >= 4 ? 'positive' : 'negative',
                            hyperlaxityBeighton: v >= 4,
                          }
                        : {}),
                    },
                  });
                }}
              />

              <NullableNumberField
                label="Patelární tilt (volitelný parametr pro PISS)"
                unit="°"
                referenceText="Norma < 15° · Patol. ≥ 20° (sekundární)"
                value={imaging.patellarTiltDeg}
                step={1}
                min={0}
                max={60}
                defaultWhenEnabled={16}
                isBorderline={(v) => v >= 15 && v < 20}
                isPathologic={(v) => v >= 20}
                onChange={(v) => updateImaging('patellarTiltDeg', v)}
              />

              <NullableNumberField
                label="Kujala score (AKPS)"
                unit="b."
                referenceText="0–100 bodů (volitelné)"
                value={anamnesis.kujalaScore ?? null}
                step={1}
                min={0}
                max={100}
                defaultWhenEnabled={65}
                onChange={(v) => updateAnamnesis('kujalaScore', v)}
              />

              <NullableNumberField
                label="Lysholm score"
                unit="b."
                referenceText="0–100 bodů (volitelné)"
                value={anamnesis.lysholmScore ?? null}
                step={1}
                min={0}
                max={100}
                defaultWhenEnabled={70}
                onChange={(v) => updateAnamnesis('lysholmScore', v)}
              />
            </div>

            {!isFirstDislocation && (
              <SegmentedGroup<EffusionType>
                label="Nitrokloubní náplň / výpotek (volitelné)"
                value={clinical.effusion}
                columns={4}
                onChange={(v) => updateClinical('effusion', v)}
                options={[
                  { value: 'none', label: 'Bez výpotku' },
                  { value: 'acute_hemarthrosis', label: 'Hemartros' },
                  { value: 'chronic_effusion', label: 'Chronický' },
                  { value: 'not_examined', label: 'Nevyšetřeno' },
                ]}
              />
            )}

            <div className="space-y-1">
              <label
                htmlFor="clinical-note"
                className="block text-[12px] font-medium text-[var(--ot-text-secondary)]"
              >
                Krátká ambulantní poznámka (volitelné)
              </label>
              <input
                id="clinical-note"
                type="text"
                value={patientCase.clinicalNote ?? ''}
                onChange={(e) => onChange({ ...patientCase, clinicalNote: e.target.value })}
                placeholder="Volitelná stručná poznámka do zprávy..."
                className="ot-input w-full h-9 px-3 text-xs placeholder:text-[var(--ot-text-muted)]"
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
