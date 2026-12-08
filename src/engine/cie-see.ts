import type { AssessmentProfile, CourseAssessmentState, EligibilityRule } from '../domain/assessments/types';
import {
  getEffectiveRawMarks,
  isConfirmedStatus,
  isExcludedStatus,
  isPendingOrUnknownStatus,
  validateComponentMarks,
} from './assessment-status';

export type EligibilityCheckOutcome = 'met_provisional' | 'below_threshold_provisional' | 'pending' | 'excluded';

export interface EligibilityCheckDetail {
  ruleId: string;
  componentId: string;
  componentName: string;
  minimumPercentage: number;
  actualPercentage: number | null;
  outcome: EligibilityCheckOutcome;
  note: string;
}

export interface CieSeeEvaluation {
  isCieSeeProfile: boolean;
  cieConfirmed: number;
  cieProjected: number;
  cieMax: number;
  seeConfirmed: number;
  seeProjected: number;
  seeMax: number;
  eligibilityEnabled: boolean;
  eligibilityChecks: EligibilityCheckDetail[];
  eligibilitySummaryNote: string;
}

function evaluateRuleComponents(
  rule: EligibilityRule,
  profile: AssessmentProfile,
  state: CourseAssessmentState
): EligibilityCheckDetail[] {
  return rule.applicableComponentIds.map((componentId) => {
    const def = profile.components.find((c) => c.componentId === componentId);
    const entry = state.entries[componentId];
    const componentName = def?.name ?? componentId;

    if (!entry || !def) {
      return {
        ruleId: rule.ruleId,
        componentId,
        componentName,
        minimumPercentage: rule.minimumPercentage,
        actualPercentage: null,
        outcome: 'pending',
        note: rule.note,
      };
    }

    if (isExcludedStatus(entry.status, state.absentPolicy)) {
      return {
        ruleId: rule.ruleId,
        componentId,
        componentName,
        minimumPercentage: rule.minimumPercentage,
        actualPercentage: null,
        outcome: 'excluded',
        note: rule.note,
      };
    }

    const validation = validateComponentMarks(entry.marksObtained, entry.maximumMarks, entry.status);
    const raw = getEffectiveRawMarks(entry.marksObtained, entry.status, state.absentPolicy);

    if (!validation.isValid || isPendingOrUnknownStatus(entry.status) || raw === null) {
      return {
        ruleId: rule.ruleId,
        componentId,
        componentName,
        minimumPercentage: rule.minimumPercentage,
        actualPercentage: null,
        outcome: 'pending',
        note: rule.note,
      };
    }

    const actualPercentage = (raw / entry.maximumMarks) * 100;
    const outcome: EligibilityCheckOutcome =
      actualPercentage >= rule.minimumPercentage ? 'met_provisional' : 'below_threshold_provisional';

    return {
      ruleId: rule.ruleId,
      componentId,
      componentName,
      minimumPercentage: rule.minimumPercentage,
      actualPercentage,
      outcome,
      note: rule.note,
    };
  });
}

export function evaluateCieSee(
  profile: AssessmentProfile,
  state: CourseAssessmentState,
  eligibilityEnabled = true
): CieSeeEvaluation {
  const isCieSeeProfile =
    profile.profileType === 'cie_see_integrated' ||
    profile.profileType === 'cie_see_non_integrated' ||
    profile.profileType === 'cie_see_laboratory' ||
    profile.profileType === 'cie_only_100';

  if (!isCieSeeProfile) {
    return {
      isCieSeeProfile: false,
      cieConfirmed: 0,
      cieProjected: 0,
      cieMax: 0,
      seeConfirmed: 0,
      seeProjected: 0,
      seeMax: 0,
      eligibilityEnabled: false,
      eligibilityChecks: [],
      eligibilitySummaryNote: 'Profile A uses six weighted relative-grading components rather than separate CIE/SEE buckets.',
    };
  }

  let cieConfirmed = 0;
  let cieProjected = 0;
  let cieMax = 0;
  let seeConfirmed = 0;
  let seeProjected = 0;
  let seeMax = 0;

  for (const def of profile.components) {
    const entry = state.entries[def.componentId];
    const maxMarks = entry?.maximumMarks ?? def.defaultMaxMarks;
    const status = entry?.status ?? 'not_entered';

    if (isExcludedStatus(status, state.absentPolicy)) {
      continue;
    }

    if (def.categoryGroup === 'CIE') {
      cieMax += def.weight;
    } else if (def.categoryGroup === 'SEE') {
      seeMax += def.weight;
    }

    if (!entry || isPendingOrUnknownStatus(status)) {
      continue;
    }

    const validation = validateComponentMarks(entry.marksObtained, maxMarks, status);
    const raw = getEffectiveRawMarks(entry.marksObtained, status, state.absentPolicy);
    if (!validation.isValid || raw === null) {
      continue;
    }

    const weighted = (raw / maxMarks) * def.weight;
    if (def.categoryGroup === 'CIE') {
      if (isConfirmedStatus(status, state.absentPolicy)) cieConfirmed += weighted;
      cieProjected += weighted;
    } else if (def.categoryGroup === 'SEE') {
      if (isConfirmedStatus(status, state.absentPolicy)) seeConfirmed += weighted;
      seeProjected += weighted;
    }
  }

  const eligibilityChecks =
    eligibilityEnabled && profile.eligibilityRules.length > 0
      ? profile.eligibilityRules.flatMap((rule) => evaluateRuleComponents(rule, profile, state))
      : [];

  let eligibilitySummaryNote = 'No SEE eligibility rules configured for this profile.';
  if (profile.eligibilityRules.length > 0) {
    if (!eligibilityEnabled) {
      eligibilitySummaryNote = 'Provisional 40% SEE eligibility check is turned off in policy settings.';
    } else {
      const below = eligibilityChecks.filter((c) => c.outcome === 'below_threshold_provisional').length;
      const pending = eligibilityChecks.filter((c) => c.outcome === 'pending').length;
      if (below > 0) {
        eligibilitySummaryNote = `NEEDS CONFIRMATION: ${below} component(s) are below the provisional 40% threshold. Official eligibility rules must be confirmed with the department.`;
      } else if (pending > 0) {
        eligibilitySummaryNote = `NEEDS CONFIRMATION: ${pending} component(s) pending; provisional 40% check cannot determine official eligibility.`;
      } else {
        eligibilitySummaryNote =
          'NEEDS CONFIRMATION: Entered CIE components meet the provisional 40% check. Not an official eligibility clearance.';
      }
    }
  }

  return {
    isCieSeeProfile: true,
    cieConfirmed,
    cieProjected,
    cieMax,
    seeConfirmed,
    seeProjected,
    seeMax,
    eligibilityEnabled,
    eligibilityChecks,
    eligibilitySummaryNote,
  };
}
