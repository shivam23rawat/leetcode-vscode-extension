import { ProblemListItem } from '../services/leetcodeApi';

export function sortProblems(problems: ProblemListItem[]): ProblemListItem[] {
  return [...problems].sort((a, b) => {
    const ai = a.frontendQuestionId ? parseInt(a.frontendQuestionId, 10) : Number.POSITIVE_INFINITY;
    const bi = b.frontendQuestionId ? parseInt(b.frontendQuestionId, 10) : Number.POSITIVE_INFINITY;
    if (!Number.isNaN(ai) && !Number.isNaN(bi) && ai !== bi) return ai - bi;
    return a.titleSlug.localeCompare(b.titleSlug);
  });
}
