import {
  EvidenceEntry,
  EvidenceSourceType,
  StudyProcedureTag,
  StudyTopicTag,
} from '../models/clinical';

export const STUDY_TOPIC_LABELS: Record<'all' | StudyTopicTag, string> = {
  all: 'Všechna témata',
  classification_imaging: 'Klasifikace a měření',
  risk_stratification: 'Stratifikace rizika',
  biomechanics_alignment: 'Biomechanika, osy a torze',
  conservative_rehab: 'Konzervativní léčba a RHB',
  cartilage_acute: 'Chrupavka a akutní OCF',
  pediatric: 'Pediatrický skelet / fýzy',
};

export const STUDY_PROCEDURE_LABELS: Record<'all' | StudyProcedureTag, string> = {
  all: 'Všechny typy výkonů',
  mpfl_mqtfl: 'MPFL / MQTFL',
  tto: 'Osteotomie TT (TTO / AMZ / distalizace)',
  trochleoplasty: 'Trochleoplastika',
  osteotomy_torsion_axis: 'Derotační a osové osteotomie',
  lateral_retinaculum: 'Laterální retinakulum',
  cartilage_ocf: 'OCF refixace / chrupavka',
  conservative: 'Konzervativní protokol',
  revision: 'Revizní stabilizace',
};

export interface StudyTaxonomyTags {
  topics: StudyTopicTag[];
  procedures: StudyProcedureTag[];
}

export const STUDY_METADATA_TAGS: Record<string, StudyTaxonomyTags> = {
  esska_2024_part1: {
    topics: ['classification_imaging', 'risk_stratification', 'cartilage_acute'],
    procedures: ['conservative', 'mpfl_mqtfl', 'cartilage_ocf'],
  },
  esska_2024_part2: {
    topics: ['conservative_rehab', 'cartilage_acute', 'risk_stratification'],
    procedures: ['conservative', 'mpfl_mqtfl', 'cartilage_ocf', 'tto'],
  },
  dejour_2025_current: {
    topics: ['classification_imaging', 'biomechanics_alignment'],
    procedures: ['mpfl_mqtfl', 'tto', 'trochleoplasty', 'osteotomy_torsion_axis', 'conservative'],
  },
  dejour_2025_mri_v3: {
    topics: ['classification_imaging', 'biomechanics_alignment'],
    procedures: ['trochleoplasty', 'mpfl_mqtfl'],
  },
  dejour_2021_guidelines: {
    topics: ['classification_imaging', 'biomechanics_alignment'],
    procedures: ['tto', 'mpfl_mqtfl', 'trochleoplasty', 'osteotomy_torsion_axis'],
  },
  white_2021_radiologic: {
    topics: ['classification_imaging', 'biomechanics_alignment'],
    procedures: ['tto', 'mpfl_mqtfl'],
  },
  barbosa_2023_imaging: {
    topics: ['classification_imaging'],
    procedures: ['tto', 'trochleoplasty', 'mpfl_mqtfl'],
  },
  dandu_2025_mpfl_failure: {
    topics: ['risk_stratification', 'biomechanics_alignment'],
    procedures: ['mpfl_mqtfl', 'trochleoplasty', 'tto', 'revision'],
  },
  huntington_2020_recurrence: {
    topics: ['risk_stratification', 'conservative_rehab'],
    procedures: ['conservative', 'mpfl_mqtfl'],
  },
  pmid_33954219_jsign: {
    topics: ['risk_stratification', 'biomechanics_alignment'],
    procedures: ['mpfl_mqtfl', 'trochleoplasty', 'tto', 'revision'],
  },
  dejour_1994: {
    topics: ['classification_imaging', 'biomechanics_alignment'],
    procedures: ['tto', 'trochleoplasty', 'mpfl_mqtfl'],
  },
  balcarek_2014_piss: {
    topics: ['risk_stratification', 'conservative_rehab'],
    procedures: ['conservative', 'mpfl_mqtfl'],
  },
  seitlinger_2012_ttpcl: {
    topics: ['classification_imaging', 'biomechanics_alignment'],
    procedures: ['tto', 'osteotomy_torsion_axis'],
  },
  fulkerson_1990_amz: {
    topics: ['biomechanics_alignment', 'cartilage_acute'],
    procedures: ['tto', 'cartilage_ocf'],
  },
  nelitz_2013_pediatric: {
    topics: ['pediatric'],
    procedures: ['mpfl_mqtfl'],
  },
  dejour_2007_dysplasia: {
    topics: ['classification_imaging', 'biomechanics_alignment'],
    procedures: ['trochleoplasty'],
  },
  dickschas_2017_torsion: {
    topics: ['biomechanics_alignment'],
    procedures: ['osteotomy_torsion_axis', 'revision'],
  },
  aljadaan_2025_trochleoplasty: {
    topics: ['biomechanics_alignment'],
    procedures: ['trochleoplasty', 'mpfl_mqtfl', 'revision'],
  },
  klasan_2024_dfo: {
    topics: ['biomechanics_alignment'],
    procedures: ['osteotomy_torsion_axis', 'mpfl_mqtfl', 'revision'],
  },
  doyle_2025_pediatric_mpfl: {
    topics: ['pediatric'],
    procedures: ['mpfl_mqtfl'],
  },
  migliorini_2021_lateral_release: {
    topics: ['biomechanics_alignment'],
    procedures: ['lateral_retinaculum', 'mpfl_mqtfl'],
  },
  guevel_2023_tto_mpfl: {
    topics: ['biomechanics_alignment', 'risk_stratification'],
    procedures: ['tto', 'mpfl_mqtfl'],
  },
  pintore_2026_spe_distalization: {
    topics: ['classification_imaging', 'biomechanics_alignment'],
    procedures: ['tto'],
  },
};

export function getStudyTaxonomyTags(entry: EvidenceEntry): StudyTaxonomyTags {
  const mapped = STUDY_METADATA_TAGS[entry.id];
  if (mapped) return mapped;

  const domainTopicMap: Record<EvidenceEntry['domain'], StudyTopicTag> = {
    classification: 'classification_imaging',
    risk_stratification: 'risk_stratification',
    conservative: 'conservative_rehab',
    mpfl: 'biomechanics_alignment',
    tto: 'biomechanics_alignment',
    trochleoplasty: 'biomechanics_alignment',
    osteotomy: 'biomechanics_alignment',
    pediatric: 'pediatric',
    cartilage: 'cartilage_acute',
  };

  const domainProcMap: Record<EvidenceEntry['domain'], StudyProcedureTag> = {
    classification: 'mpfl_mqtfl',
    risk_stratification: 'conservative',
    conservative: 'conservative',
    mpfl: 'mpfl_mqtfl',
    tto: 'tto',
    trochleoplasty: 'trochleoplasty',
    osteotomy: 'osteotomy_torsion_axis',
    pediatric: 'mpfl_mqtfl',
    cartilage: 'cartilage_ocf',
  };

  return {
    topics: [domainTopicMap[entry.domain]],
    procedures: [domainProcMap[entry.domain]],
  };
}

export interface StudyLibraryFilterCriteria {
  topicFilter: 'all' | StudyTopicTag;
  procedureFilter: 'all' | StudyProcedureTag;
  sourceTypeFilter: 'all' | EvidenceSourceType;
  searchQuery: string;
}

export function filterEvidenceLibrary(
  entries: EvidenceEntry[],
  criteria: StudyLibraryFilterCriteria
): EvidenceEntry[] {
  const q = criteria.searchQuery.trim().toLowerCase();
  return entries.filter((item) => {
    const tags = getStudyTaxonomyTags(item);
    if (criteria.topicFilter !== 'all' && !tags.topics.includes(criteria.topicFilter)) {
      return false;
    }
    if (criteria.procedureFilter !== 'all' && !tags.procedures.includes(criteria.procedureFilter)) {
      return false;
    }
    if (criteria.sourceTypeFilter !== 'all' && item.sourceType !== criteria.sourceTypeFilter) {
      return false;
    }
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.authors.toLowerCase().includes(q) ||
      (item.doi ?? '').toLowerCase().includes(q) ||
      (item.pmcid ?? '').toLowerCase().includes(q) ||
      (item.pmid ?? '').toLowerCase().includes(q) ||
      item.verifiedFindingsCs.toLowerCase().includes(q) ||
      item.engineInterpretationCs.toLowerCase().includes(q) ||
      item.methodologicalNoteCs.toLowerCase().includes(q)
    );
  });
}
