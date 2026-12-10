import type { QuestionnaireAnswers } from '@/types/diagnostic';

export interface NormalizedQuestionnaire {
  businessType: 'hotel' | 'restaurant' | 'agency' | 'other';
  businessSize: 'small' | 'medium' | 'large';
  currentChallenges: string[];
  goals: string[];
  technicalLevel: 'beginner' | 'intermediate' | 'advanced';
  experience: number;
  budget?: string;
  timeline?: string;
}

const toArray = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
  return typeof value === 'string' && value ? [value] : [];
};

const normalizeBusinessType = (value: unknown): NormalizedQuestionnaire['businessType'] => {
  switch (value) {
    case 'hotel':
    case 'pousada':
    case 'hospedagem':
      return 'hotel';
    case 'restaurant':
    case 'restaurante':
    case 'gastronomia':
      return 'restaurant';
    case 'agency':
    case 'agencia':
    case 'agencia_viagem':
    case 'servicos':
      return 'agency';
    default:
      return 'other';
  }
};

const normalizeBusinessSize = (answers: QuestionnaireAnswers): NormalizedQuestionnaire['businessSize'] => {
  if (['small', 'medium', 'large'].includes(answers.businessSize)) return answers.businessSize;

  const revenue = answers.revenue_monthly || answers.monthly_revenue || '';
  if (['50k_100k', 'acima_100k', '50000-100000', 'acima_100000'].includes(revenue)) return 'large';
  if (['15k_50k', '5k_15k', '15000-50000', '5000-15000'].includes(revenue)) return 'medium';
  return 'small';
};

const normalizeExperience = (answers: QuestionnaireAnswers): number => {
  if (typeof answers.experience === 'number') return answers.experience;

  const value = answers.experience_years || answers.years_in_operation || '';
  const ranges: Record<string, number> = {
    menos_1: 0.5,
    '1_3': 2,
    '3_5': 4,
    '5_10': 7,
    '5-10': 7,
    acima_10: 11,
  };
  return ranges[value] ?? (Number.parseInt(value, 10) || 0);
};

const normalizeChallenges = (answers: QuestionnaireAnswers): string[] => {
  const challenges = toArray(answers.currentChallenges ?? answers.current_challenges ?? answers.main_challenges);
  return challenges.map(challenge => challenge === 'baixa_ocupacao' ? 'ocupacao' : challenge);
};

/** Adapta os campos atuais do questionário e mantém compatibilidade com diagnósticos antigos. */
export const normalizeQuestionnaire = (answers: QuestionnaireAnswers): NormalizedQuestionnaire => {
  const digitalPresence = Number(answers.digital_presence);
  const technicalLevel = answers.technicalLevel || (
    digitalPresence >= 4 ? 'advanced' : digitalPresence > 0 && digitalPresence <= 2 ? 'beginner' : 'intermediate'
  );

  return {
    businessType: normalizeBusinessType(answers.businessType || answers.business_type),
    businessSize: normalizeBusinessSize(answers),
    currentChallenges: normalizeChallenges(answers),
    goals: toArray(answers.goals),
    technicalLevel,
    experience: normalizeExperience(answers),
    budget: answers.budget,
    timeline: answers.timeline,
  };
};
