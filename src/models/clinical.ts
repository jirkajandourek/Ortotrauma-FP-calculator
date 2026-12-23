export type KneeSide = 'right' | 'left';

export type PhysealStatus = 'open' | 'closing' | 'closed' | 'unknown';

export type DislocationPattern =
  | 'first_time'
  | 'recurrent'
  | 'recurrent_subluxation'
  | 'pain_without_instability'
  | 'habitual_or_fixed'
  | 'subjective_instability';

export type TraumaEnergy = 'low_energy' | 'high_energy' | 'non_traumatic_or_unknown';

export type PriorDislocationsCount = '0' | '1' | '2_3' | '4_plus' | 'unknown';

export type ContralateralStatus = 'no' | 'yes' | 'unknown';

export type FunctionalLimitation = 'none' | 'sport_only' | 'daily_activities' | 'severe';

export type PreviousStabilizationSurgery =
  | 'none'
  | 'mpfl'
  | 'tto_or_bony'
  | 'combined_or_other';

export type RehabStatus =
  | 'not_done'
  | 'in_progress'
  | 'completed_effective'
  | 'completed_ineffective';

export type ActivityLevel = 'pivoting_competitive' | 'recreational' | 'sedentary';

export type DominantSymptom = 'instability' | 'anterior_pain' | 'mixed';

export type PatientTreatmentPreference =
  | 'undecided'
  | 'prefers_conservative'
  | 'open_to_early_surgery'
  | 'requests_definitive_stabilization';

export type ClinicalTestTriState = 'positive' | 'negative' | 'not_examined';

export type ApprehensionResult = ClinicalTestTriState;

export type JSignSeverity = 'absent' | 'mild' | 'marked' | 'not_examined';

export type PatellarGlide = 'normal' | 'hypermobile' | 'fixed_lateral' | 'not_examined';

export type PassiveTiltCorrectability = 'correctable' | 'not_correctable' | 'not_examined';

export type RomStatus = 'full' | 'limited' | 'not_examined';

export type EffusionType = 'none' | 'acute_hemarthrosis' | 'chronic_effusion' | 'not_examined';

export type OsteochondralFinding = 'none' | 'displaced_fragment' | 'small_avulsion';

export type DejourType = 'none' | 'dejour_A' | 'dejour_B' | 'dejour_C' | 'dejour_D';

export type DejourV3Grade = 'none' | 'grade_0' | 'grade_1' | 'grade_2' | 'grade_3';

export type CartilageStatus =
  | 'normal'
  | 'focal_partial'
  | 'focal_full_thickness'
  | 'advanced_pf_oa';

export type ImagingModality = 'ct' | 'mri';

export interface PatientAnamnesis {
  age: number;
  physealStatus: PhysealStatus;
  dislocationPattern: DislocationPattern;
  traumaEnergy: TraumaEnergy;
  priorDislocationsCount?: PriorDislocationsCount;
  activityLevel: ActivityLevel;
  rehabCompleted: boolean;
  rehabStatus?: RehabStatus;
  contralateralInstability: boolean;
  contralateralStatus?: ContralateralStatus;
  dominantSymptom: DominantSymptom;
  functionalLimitation?: FunctionalLimitation;
  previousStabilizationSurgery?: PreviousStabilizationSurgery;
  patientPreference?: PatientTreatmentPreference;
  /** Volitelný výpočet skóre PISS (validováno výhradně pro 1. luxaci pately) */
  enableOptionalPissScore?: boolean;
  kujalaScore?: number | null;
  lysholmScore?: number | null;
}

export interface ClinicalExamination {
  /** Urgentní screeningové situace před elektivním plánováním */
  unreducedDislocation?: boolean;
  mechanicalBlock?: boolean;
  suspectedFracture?: boolean;
  extensorMechanismInjury?: boolean;
  apprehensionTest: ApprehensionResult;
  jSign: JSignSeverity;
  patellarGlide: PatellarGlide;
  passiveTiltCorrectability?: PassiveTiltCorrectability;
  effusion: EffusionType;
  hyperlaxityBeighton: boolean;
  hyperlaxityStatus?: ClinicalTestTriState;
  beightonScore?: number | null;
  suspectedValgus: boolean;
  clinicalValgusStatus?: ClinicalTestTriState;
  suspectedTorsion: boolean;
  suspectedTorsionStatus?: ClinicalTestTriState;
  lateralRetinaculumTightness: boolean;
  romStatus?: RomStatus;
}

export type MeasurementInputState =
  | 'valid'
  | 'missing'
  | 'anatomically_unmeasurable'
  | 'out_of_range';

export type TrochlearGrooveMedialization = 'not_assessed' | 'absent' | 'present';

export type MriMpflStatus =
  | 'not_evaluated'
  | 'intact'
  | 'sprain_partial'
  | 'complete_tear'
  | 'attenuated_chronic';

export type MpflTearLocation =
  | 'unknown'
  | 'femoral'
  | 'patellar'
  | 'midsubstance'
  | 'multifocal';

export type MpflSeverity = 'partial' | 'complete' | 'chronic_insufficiency';

export type MpflLesionCharacter =
  | 'acute_avulsion'
  | 'intrasubstance_tear'
  | 'chronic_scarring';

export type OcfLocation =
  | 'patella_medial'
  | 'patella_central'
  | 'lateral_femoral_condyle'
  | 'trochlea'
  | 'loose_body';

export type OcfSeverity = 'non_displaced' | 'displaced_loose' | 'comminuted';

export type OcfCharacter = 'pure_chondral' | 'osteochondral_bone_cap';

export type TriStatePresence = 'not_evaluated' | 'absent' | 'present';

export type ChondralLocation =
  | 'patella_medial_odd'
  | 'patella_lateral'
  | 'patella_central'
  | 'trochlea_lateral'
  | 'trochlea_central'
  | 'bipolar';

export type ChondralSeverity = 'icrs_1_2' | 'icrs_3' | 'icrs_4';

export type ChondralCharacter =
  | 'fissure_fibrillation'
  | 'delamination_flap'
  | 'contained_full_thickness'
  | 'uncontained_subchondral';

export type PfOaLocation =
  | 'lateral_pf'
  | 'medial_pf'
  | 'central_trochlear'
  | 'pan_pf';

export type PfOaExtent = 'focal_compartment' | 'diffuse_pf' | 'tricompartmental';

export type PfOaSeverity = 'iwano_1_2' | 'iwano_3' | 'iwano_4';

export type PfOaCharacter =
  | 'joint_space_narrowing'
  | 'bone_on_bone_eburnation'
  | 'osteophytes_cysts';

export type RevisionTunnelPosition =
  | 'not_evaluated'
  | 'anatomical_schottle'
  | 'malpositioned_anterior_proximal'
  | 'widened_osteolysis';

export type RevisionGraftStatus =
  | 'not_evaluated'
  | 'intact_functional'
  | 'elongated_insufficient'
  | 'ruptured_absent';

export type RevisionMissedDrivers =
  | 'not_evaluated'
  | 'none_identified'
  | 'unaddressed_dysplasia_alta_tttg'
  | 'unaddressed_torsion_valgus';

export type RevisionHardwareConflict =
  | 'not_evaluated'
  | 'none'
  | 'hardware_in_situ_conflict';

export interface RevisionDiagnostics {
  femoralTunnelPosition?: RevisionTunnelPosition;
  graftStatus?: RevisionGraftStatus;
  missedBonyDrivers?: RevisionMissedDrivers;
  priorHardwareConflict?: RevisionHardwareConflict;
}

export interface ImagingParameters {
  osteochondralFracture: OsteochondralFinding;
  ocfLocation?: OcfLocation;
  ocfSizeMm?: number | null;
  ocfSeverity?: OcfSeverity;
  ocfCharacter?: OcfCharacter;
  /** Přímé zadání známé klasifikace Dejour A–D (bez automatického převodu na 0–3) */
  trochlearDysplasia: DejourType;
  /** Přímé zadání známé MRI klasifikace Dejour 3.0 (0–3, bez automatického převodu z/na A–D) */
  dejourV3Direct?: DejourV3Grade | null;
  /** 1. Caton-Deschampsův index (jediný rutinní anatomický index výšky pately) */
  catonDeschampsIndex: number | null;
  cdiInputMode?: 'direct' | 'distances';
  cdiAtMm?: number | null;
  cdiApMm?: number | null;
  /** 2. TT-TG vzdálenost (vyžaduje explicitní volbu modality CT nebo MRI) */
  ttTgMm: number | null;
  ttTgModality?: ImagingModality | null;
  /** 3. Sulcus angle (SA) */
  sulcusAngleDeg?: number | null;
  sulcusAngleUnmeasurable?: boolean;
  /** 4. Lateral trochlear inclination (LTI) */
  lateralTrochlearInclinationDeg?: number | null;
  ltiUnmeasurable?: boolean;
  /** 5. Central trochlear bump */
  trochlearBumpMm?: number | null;
  /** Doplňkové funkční měření: Sagittal patellofemoral engagement (SPE) */
  speRatio?: number | null;
  speInputMode?: 'direct' | 'distances';
  speTlMm?: number | null;
  spePlMm?: number | null;
  suspectedInsufficientEngagement?: boolean;
  /** Podmíněné došetření vysokého TT-TG nejasné etiologie */
  ttPclMm: number | null;
  trochlearGrooveMedialization?: TrochlearGrooveMedialization;
  tibiofemoralRotationDeg?: number | null;
  /** MRI nález hodnotitelný u všech pacientů + podmíněná pole při pozitivním nálezu */
  mpflStatus?: MriMpflStatus;
  mpflTearLocation?: MpflTearLocation;
  mpflSeverity?: MpflSeverity;
  mpflLesionCharacter?: MpflLesionCharacter;
  chondralLesionStatus?: TriStatePresence;
  chondralLocation?: ChondralLocation;
  chondralSizeCm2?: number | null;
  chondralSeverity?: ChondralSeverity;
  chondralCharacter?: ChondralCharacter;
  pfOsteoarthritisStatus?: TriStatePresence;
  pfOaLocation?: PfOaLocation;
  pfOaExtent?: PfOaExtent;
  pfOaSeverity?: PfOaSeverity;
  pfOaCharacter?: PfOaCharacter;
  /** Specifická podmíněná měření osy a torze */
  patellarTiltDeg: number | null;
  cartilageStatus: CartilageStatus;
  femoralAnteversionDeg: number | null;
  torsionMeasurementMethod?: 'waidelich' | 'murphy' | 'hernandez' | 'not_specified';
  externalTibialTorsionDeg: number | null;
  mechanicalValgusDeg: number | null;
  axialCorrectionConsidered?: boolean;
  mldfaDeg?: number | null;
  mptaDeg?: number | null;
}

export interface PatientCase {
  side: KneeSide;
  anamnesis: PatientAnamnesis;
  clinical: ClinicalExamination;
  imaging: ImagingParameters;
  revisionDiagnostics?: RevisionDiagnostics;
  clinicalNote?: string;
}

export type EvidenceLevel = 'I' | 'II' | 'III' | 'IV' | 'V';

export type EvidenceSourceType =
  | 'primary_study'
  | 'systematic_review_meta'
  | 'expert_consensus'
  | 'narrative_review';

export type EvidenceVerificationScope =
  | 'abstract_and_indexed_metadata'
  | 'open_access_summary';

export interface EvidenceEntry {
  id: string;
  title: string;
  authors: string;
  journal: string;
  year: number;
  sourceType: EvidenceSourceType;
  evidenceLevel: EvidenceLevel;
  verificationScope: EvidenceVerificationScope;
  domain:
    | 'classification'
    | 'risk_stratification'
    | 'mpfl'
    | 'tto'
    | 'trochleoplasty'
    | 'osteotomy'
    | 'pediatric'
    | 'conservative'
    | 'cartilage';
  doi?: string;
  pmid?: string;
  pmcid?: string;
  url: string;
  pmidOrDoi?: string;
  verifiedFindingsCs: string;
  engineInterpretationCs: string;
  methodologicalNoteCs: string;
  keyThresholdOrFinding: string;
  clinicalImplicationCs: string;
}

export type DecisionRuleRole =
  | 'diagnostic_threshold'
  | 'risk_factor'
  | 'surgical_indication'
  | 'safety_contraindication';

export type RuleVerificationStatus = 'verified_active' | 'unverified_inactive';

export interface ConflictingInterpretation {
  topicCs: string;
  interpretationACs: string;
  sourceAId: string;
  interpretationBCs: string;
  sourceBId: string;
}

export interface RuleEvaluationContext {
  patientCase: PatientCase;
  pissScore: number;
  isIsolatedPainWithoutInstability: boolean;
  hasDisplacedOcf: boolean;
  isRecurrentOrHabitual: boolean;
  isRefractorySubjectiveInstability: boolean;
  isHighRiskFirstTime: boolean;
}

export type EvidenceBasisNature =
  | 'direct_diagnostic_validation'
  | 'observational_only'
  | 'expert_consensus'
  | 'observational_and_consensus'
  | 'prognostic_association_only'
  | 'no_rct_available'
  | 'unverified_hypothesis';

export type PopulationCohortId =
  | 'first_time_dislocation'
  | 'isolated_mpfl'
  | 'combined_procedures'
  | 'general_or_non_instability';

export interface RuleEvidenceDomainState {
  applicable: boolean;
  statusMet: boolean;
  statusLabelCs: string;
  evidenceBasis: EvidenceBasisNature;
  evidenceBasisLabelCs: string;
  validatedCohort: PopulationCohortId;
  validatedCohortLabelCs: string;
  clinicalOutcomePriorityCs: string;
  summaryCs: string;
  limitationCs: string;
}

export interface ThreeDomainEvidenceProfile {
  diagnostic: RuleEvidenceDomainState;
  prognostic: RuleEvidenceDomainState;
  therapeutic: RuleEvidenceDomainState;
}

export interface RuleConditionCheck {
  diagnosticThresholdMet: boolean;
  indicationCriteriaMet: boolean;
  excluded: boolean;
  exclusionReasonCs?: string;
  contraindicated: boolean;
  contraindicationReasonCs?: string;
  triggered: boolean;
  runtimeDetailCs: string;
  evidenceDomains: ThreeDomainEvidenceProfile;
}

export interface ClinicalDecisionRule {
  id: string;
  version: string;
  titleCs: string;
  ruleRole: DecisionRuleRole;
  clinicalDomainCs: string;
  populationCs: string;
  targetCohort: PopulationCohortId;
  inputParametersCs: string[];
  measurementMethodologyCs: string;
  activationConditionsCs: string;
  diagnosticThresholdCs: string | null;
  riskFactorSignificanceCs: string | null;
  indicationThresholdCs: string | null;
  exclusionConditionsCs: string[];
  contraindicationsCs: string[];
  recommendedActionCs: string;
  clinicalRationaleCs: string;
  alternativesCs: string[];
  evidenceIds: string[];
  evidenceQualityCs: string;
  limitationsCs: string;
  conflictingInterpretations: ConflictingInterpretation[];
  verificationStatus: RuleVerificationStatus;
  verificationNoteCs: string;
  lastRevisedIso: string;
  evaluate: (ctx: RuleEvaluationContext) => RuleConditionCheck;
}

export interface EvaluatedDecisionRule {
  id: string;
  version: string;
  titleCs: string;
  ruleRole: DecisionRuleRole;
  clinicalDomainCs: string;
  populationCs: string;
  targetCohort: PopulationCohortId;
  inputParametersCs: string[];
  measurementMethodologyCs: string;
  activationConditionsCs: string;
  diagnosticThresholdCs: string | null;
  riskFactorSignificanceCs: string | null;
  indicationThresholdCs: string | null;
  exclusionConditionsCs: string[];
  contraindicationsCs: string[];
  recommendedActionCs: string;
  clinicalRationaleCs: string;
  alternativesCs: string[];
  evidenceIds: string[];
  evidenceQualityCs: string;
  limitationsCs: string;
  conflictingInterpretations: ConflictingInterpretation[];
  verificationStatus: RuleVerificationStatus;
  verificationNoteCs: string;
  lastRevisedIso: string;
  activeInEngine: boolean;
  diagnosticThresholdMet: boolean;
  indicationCriteriaMet: boolean;
  excluded: boolean;
  exclusionReasonCs?: string;
  contraindicated: boolean;
  contraindicationReasonCs?: string;
  triggered: boolean;
  runtimeDetailCs: string;
  evidenceDomains: ThreeDomainEvidenceProfile;
}

export interface KnowledgeBaseThreshold {
  id: string;
  parameterCs: string;
  verifiedThresholdCs: string;
  sourceTypeSummaryCs: string;
  consensusStatusCs: string;
  engineRuleApplicationCs: string;
  evidenceIds: string[];
}

export type ProcedureCategory =
  | 'soft_tissue_proximal'
  | 'distal_realignment'
  | 'trochlear_contouring'
  | 'rotational_coronal_osteotomy'
  | 'cartilage_acute'
  | 'lateral_release_lengthening'
  | 'revision_surgery';

export type RecommendationStrength = 'primary' | 'adjunctive' | 'conditional' | 'contraindicated';

export type ProcedureEvaluationStatus =
  | 'supported'
  | 'conditional'
  | 'alternative'
  | 'not_supported'
  | 'contraindicated'
  | 'insufficient_data';

export interface ProcedureCatalogItem {
  id: string;
  nameCs: string;
  shortNameCs: string;
  category: ProcedureCategory;
  indicationsCs: string[];
  contraindicationsCs: string[];
  keyStepsCs: string[];
  rehabMilestonesCs: string;
  pitfallsCs: string[];
  expectedBenefitMechanismCs?: string;
  mainRisksCs?: string[];
  alternativeSummaryCs?: string;
  evidenceIds: string[];
}

export interface ExpandableSurgicalPlan {
  procedureId: string;
  /** 1. Vhodné technické varianty */
  technicalVariantsCs: string[];
  /** 2. Anatomický cíl */
  anatomicalTargetCs: string;
  /** 3. Princip provedení */
  executionPrincipleCs: string;
  /** 4. Možnosti fixace */
  fixationOptionsCs: string[];
  /** 5. Důležitá anatomická rizika */
  anatomicalRisksCs: string[];
  /** 6. Kontraindikace */
  contraindicationsCs: string[];
  /** 7. Hlavní komplikace */
  mainComplicationsCs: string[];
  /** 8. Alternativy */
  alternativesCs: string;
  /** Specifické biomechanické poznámky pro MPFL / MQTFL / revize (Schöttleho bod, izometrie, napětí, malpozice tunelu) */
  mpflBiomechanicsCs?: string;
  /** Specifický směr korekce a biomechanický cíl pro TTO */
  ttoDirectionAndGoalCs?: string;
  /** Upozornění na absenci výpočtu přesné velikosti osteotomie / polohy implantátu / napětí štěpu bez dostatečných dat */
  planningLimitsNoteCs: string;
  /** Explicitní vyjádření, zda a kdy není prokázána nadřazenost konkrétní techniky */
  techniqueSuperiorityNoteCs: string;
  /** Povinné prohlášení o konečném rozhodnutí operatéra */
  surgeonAuthorityDisclaimerCs: string;
}

export type BonyCorrectionEvidenceBasis =
  | 'comparative_studies'
  | 'observational_studies'
  | 'expert_consensus';

export interface SelectedProcedure {
  procedureId: string;
  nameCs: string;
  shortNameCs: string;
  category: ProcedureCategory;
  strength: RecommendationStrength;
  rationaleCs: string;
  technicalNotesCs: string;
  evidenceIds: string[];
  isBonyCorrection?: boolean;
  bonyCorrectionEvidenceBasis?: BonyCorrectionEvidenceBasis;
  bonyCorrectionEvidenceLabelCs?: string;
  bonyCorrectionJustificationCs?: string;
  surgicalPlan?: ExpandableSurgicalPlan;
}

export interface ProcedureEvaluationItem {
  procedureId: string;
  nameCs: string;
  shortNameCs: string;
  category: ProcedureCategory;
  status: ProcedureEvaluationStatus;
  statusLabelCs: string;
  clinicalCauseCs: string;
  anatomicalCauseCs: string;
  rationaleCs: string;
  missingDataCs: string | null;
  expectedBenefitMechanismCs: string;
  mainRisksCs: string[];
  contraindicationsCs: string[];
  alternativeCs: string;
  combinationRoleCs: string;
  evidenceIds: string[];
  isBonyCorrection?: boolean;
  bonyCorrectionEvidenceBasis?: BonyCorrectionEvidenceBasis;
  bonyCorrectionEvidenceLabelCs?: string;
  bonyCorrectionJustificationCs?: string;
  surgicalPlan?: ExpandableSurgicalPlan;
}

export interface AnatomicalFactorStatus {
  id: string;
  labelCs: string;
  measuredValueCs: string;
  referenceRangeCs: string;
  status: 'normal' | 'borderline' | 'pathologic' | 'missing' | 'out_of_range' | 'unclassifiable';
  driverSummaryCs: string;
}

export type ClinicalPhenotypeId =
  | 'first_time_dislocation'
  | 'objective_patellar_instability'
  | 'potential_patellar_instability'
  | 'painful_patellar_syndrome'
  | 'habitual_or_obligatory_dislocation'
  | 'revision_instability';

export interface ClinicalPhenotypeClassification {
  phenotypeId: ClinicalPhenotypeId;
  labelCs: string;
  shortBadgeCs: string;
  rationaleCs: string;
  morphologyOnlyWarningCs: string | null;
  sourceEvidenceIds: string[];
}

export type UrgentConditionId =
  | 'unreduced_dislocation'
  | 'mechanical_block'
  | 'displaced_osteochondral_fragment'
  | 'suspected_fracture'
  | 'extensor_mechanism_injury';

export interface UrgentConditionItem {
  id: UrgentConditionId;
  labelCs: string;
  clinicalReasonCs: string;
  immediateActionCs: string;
}

export interface UrgentTriageResult {
  isUrgent: boolean;
  electiveAlgorithmInterrupted: boolean;
  fullElectiveHalt: boolean;
  acuteOrthopedicExamRequired: boolean;
  detectedConditions: UrgentConditionItem[];
  bannerTitleCs: string;
  bannerSummaryCs: string;
}

export type RecurrenceRiskFactorId =
  | 'young_age_immaturity'
  | 'prior_and_contralateral_dislocation'
  | 'trochlear_dysplasia'
  | 'patella_alta'
  | 'elevated_tt_tg'
  | 'hyperlaxity'
  | 'axial_torsional_deformities';

export interface RecurrenceRiskFactorItem {
  id: RecurrenceRiskFactorId;
  labelCs: string;
  status: 'present' | 'borderline' | 'absent' | 'unknown';
  valueSummaryCs: string;
  clinicalImpactCs: string;
  validatedCohorts: PopulationCohortId[];
  cohortApplicabilityNoteCs: string;
}

export type TreatmentStrategy =
  | 'urgent_acute_evaluation'
  | 'conservative_primary'
  | 'surgical_urgent_osteochondral'
  | 'surgical_indicated'
  | 'surgical_consider_high_risk';

export interface RuleTraceItem {
  ruleId: string;
  titleCs: string;
  triggered: boolean;
  conditionSummaryCs: string;
  outcomeCs: string;
  evidenceIds: string[];
}

export interface ConservativeProtocol {
  indicatedAsPrimary: boolean;
  prehabOrRehabTitleCs: string;
  immobilizationCs: string;
  mainGoalsCs: string[];
  phasesCs: {
    phase: string;
    goalsCs: string;
    exercisesCs: string;
    progressionCriteriaCs: string;
  }[];
  progressionCriteriaCs: string[];
  reassessmentReasonsCs: string[];
  returnToSportCriteriaCs: string[];
  evidenceIds: string[];
}

export type TherapeuticTrackId =
  | 'conservative_treatment'
  | 'conditional_early_surgery'
  | 'elective_stabilization'
  | 'additional_workup'
  | 'specialized_complex_consultation';

export type TherapeuticTrackStatus =
  | 'primary_recommended'
  | 'conditional_option'
  | 'required_workup'
  | 'not_indicated'
  | 'interrupted_urgent';

export interface TherapeuticTrackOption {
  id: TherapeuticTrackId;
  titleCs: string;
  status: TherapeuticTrackStatus;
  statusLabelCs: string;
  summaryCs: string;
  rationaleCs: string;
  actionItemsCs: string[];
  evidenceIds: string[];
}

export interface AmbiguousEvidenceAlternative {
  id: string;
  topicCs: string;
  clinicalContextCs: string;
  optionACs: string;
  optionBCs: string;
  evidenceIds: string[];
}

export interface OsteochondralDualAssessment {
  hasLesion: boolean;
  lesionSummaryCs: string;
  isolatedTreatmentNeedCs: string;
  concurrentStabilizationNeedCs: string;
  strategyCs: string;
  rationaleCs: string;
  evidenceIds: string[];
}

export interface TherapeuticAlgorithmPlan {
  tracks: TherapeuticTrackOption[];
  osteochondralAssessment: OsteochondralDualAssessment;
  ambiguousEvidenceAlternatives: AmbiguousEvidenceAlternative[];
  sharedDecisionNotesCs: string[];
}

export interface PrognosticStudyContext {
  firstTimeDislocationMetaCs: string;
  isolatedMpflPredictorsCs: string;
  isolatedMpflReviewTriggersCs: string[];
  isolatedMpflNeedsThoroughCombinedReview: boolean;
  isolatedMpflReviewSummaryCs: string;
  oddsRatioStatisticalGuardrailCs: string;
}

export interface RiskStratification {
  pissApplicable: boolean;
  pissEnabled: boolean;
  pissInapplicabilityReasonCs: string | null;
  pissScore: number;
  pissMaxScore: number;
  riskTier: 'low' | 'moderate' | 'high' | 'not_applicable';
  estimatedRecurrenceRiskCs: string;
  dejourFactorsCount: number;
  riskFactorsPresentCs: string[];
  mainRecurrenceRiskFactors: RecurrenceRiskFactorItem[];
  prognosticStudyContext?: PrognosticStudyContext;
}

export interface CombinedDeformityInteraction {
  id: string;
  mechanismCs: string;
  involvedProcedureIds: string[];
  interactionExplanationCs: string;
  overcorrectionRiskCs: string;
  sequencingRecommendationCs: string;
  evidenceIds: string[];
}

export interface CombinedDeformityAssessment {
  hasCombinedDeformities: boolean;
  activeDriversCount: number;
  summaryCs: string;
  noMechanicalStackingPrincipleCs: string;
  interactions: CombinedDeformityInteraction[];
  overlappingCorrectionWarningsCs: string[];
  surgeonDecisionDisclaimerCs: string;
}

export interface PopulationCohortOutcome {
  cohortId: 'first_time_dislocation' | 'isolated_mpfl' | 'combined_procedures';
  titleCs: string;
  relevanceForCurrentCase: 'primary_applicable' | 'conditional_reference' | 'not_applicable';
  relevanceLabelCs: string;
  clinicalOutcomesSummaryCs: string;
  applicableRiskFactorsCs: string[];
  evidenceBasisLabelCs: string;
  nonTransferWarningCs: string;
  evidenceIds: string[];
}

export interface ClinicalDecisionResult {
  rulesDatabaseVersion: string;
  phenotype: ClinicalPhenotypeClassification;
  urgentTriage: UrgentTriageResult;
  strategy: TreatmentStrategy;
  strategyLabelCs: string;
  urgencyLabelCs: string;
  summaryCs: string;
  riskStratification: RiskStratification;
  populationOutcomes: PopulationCohortOutcome[];
  anatomicalFactors: AnatomicalFactorStatus[];
  recommendedProcedures: SelectedProcedure[];
  contraindicatedProcedures: SelectedProcedure[];
  procedureEvaluations: ProcedureEvaluationItem[];
  combinedDeformityAssessment: CombinedDeformityAssessment;
  diagnosticWorkupGapsCs: string[];
  clinicalAlertsCs: string[];
  conservativeProtocol: ConservativeProtocol;
  therapeuticPlan: TherapeuticAlgorithmPlan;
  ruleTrace: RuleTraceItem[];
  evaluatedRules: EvaluatedDecisionRule[];
  referencedEvidenceIds: string[];
}

export interface ClinicalPreset {
  id: string;
  titleCs: string;
  subtitleCs: string;
  patientCase: PatientCase;
}

export type StudyTopicTag =
  | 'classification_imaging'
  | 'risk_stratification'
  | 'biomechanics_alignment'
  | 'conservative_rehab'
  | 'cartilage_acute'
  | 'pediatric';

export type StudyProcedureTag =
  | 'mpfl_mqtfl'
  | 'tto'
  | 'trochleoplasty'
  | 'osteotomy_torsion_axis'
  | 'lateral_retinaculum'
  | 'cartilage_ocf'
  | 'conservative'
  | 'revision';

export type ReportSemanticColor = 'green' | 'orange' | 'red' | 'gray';

export type ReportSemanticKind =
  | 'clinical_state'
  | 'parameter'
  | 'procedure_supported'
  | 'procedure_conditional'
  | 'procedure_alternative'
  | 'procedure_not_supported'
  | 'procedure_contraindicated'
  | 'missing_gap';

export interface ReportActivatedRuleSummary {
  ruleId: string;
  titleCs: string;
  runtimeDetailCs: string;
}

export interface ReportWhyDetails {
  activatedRules: ReportActivatedRuleSummary[];
  inputValuesCs: string[];
  clinicalBiomechanicalRationaleCs: string;
}

export interface ReportConflictItem {
  topicCs: string;
  interpretationACs: string;
  sourceALabel: string;
  sourceAUrl: string;
  interpretationBCs: string;
  sourceBLabel: string;
  sourceBUrl: string;
}

export interface ReportEvidenceCitation {
  id: string;
  shortLabelCs: string;
  title: string;
  authors: string;
  year: number;
  sourceTypeLabelCs: string;
  evidenceLevel: EvidenceLevel;
  identifierLabel: string;
  url: string;
}

export interface ReportEvidenceDetails {
  evidenceStrengthCs: string;
  evidenceLimitationsCs: string;
  threeDomainSummaryCs?: {
    diagnosticCs: string;
    prognosticCs: string;
    therapeuticCs: string;
  };
  conflictingStudies: ReportConflictItem[];
  citations: ReportEvidenceCitation[];
}

export interface ReportItemEntry {
  id: string;
  titleCs: string;
  valueOrStatusCs: string;
  summaryCs: string;
  semanticColor: ReportSemanticColor;
  semanticLabelCs: string;
  semanticKind: ReportSemanticKind;
  whyDetails: ReportWhyDetails;
  evidenceDetails: ReportEvidenceDetails;
}

export type ReportSectionId =
  | 'clinical_pathology_type'
  | 'dominant_instability_cause'
  | 'secondary_risk_factors'
  | 'key_measurements'
  | 'proposed_treatment'
  | 'considered_procedures'
  | 'alternative_procedures'
  | 'not_recommended_or_contraindicated'
  | 'missing_data';

export interface StructuredReportSection {
  order: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  id: ReportSectionId;
  headingCs: string;
  conciseSummaryCs: string;
  items: ReportItemEntry[];
}

export interface StructuredClinicalReport {
  generatedAtIso: string;
  anonymized: boolean;
  headerBannerCs: string;
  titleCs: string;
  patientContextLineCs: string;
  redactedFieldsNoticeCs: string | null;
  sections: StructuredReportSection[];
  surgeonDisclaimerCs: string;
}

export interface OutpatientReport {
  generatedAtIso: string;
  anonymized: boolean;
  titleCs: string;
  plainTextCs: string;
  sections: {
    headingCs: string;
    linesCs: string[];
  }[];
  structuredReport: StructuredClinicalReport;
}
