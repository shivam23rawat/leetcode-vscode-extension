import axios from 'axios';
import * as vscode from 'vscode';

const GRAPHQL_URL = 'https://leetcode.com/graphql';

let channel: vscode.OutputChannel | undefined;
function out(line: string) {
  if (!channel) channel = vscode.window.createOutputChannel('LeetCode Helper');
  channel.appendLine(line);
}
function mask(v?: string) {
  if (!v) return 'none';
  const s = String(v);
  if (s.length <= 8) return '*'.repeat(s.length);
  return s.slice(0, 4) + '…' + s.slice(-4);
}

function getHeaders() {
  const cfg = vscode.workspace.getConfiguration('leetcodeHelper');
  const session = (cfg.get<string>('sessionCookie') || '').trim();
  const csrf = (cfg.get<string>('csrfToken') || '').trim();

  const headers: Record<string, string> = {
    'content-type': 'application/json',
    origin: 'https://leetcode.com',
    referer: 'https://leetcode.com/problemset/',
    'user-agent': 'Mozilla/5.0 (compatible; LeetCode VSCode Helper)',
  };
  if (session) headers['cookie'] = `LEETCODE_SESSION=${session}; csrftoken=${csrf || ''}`;
  if (csrf) headers['x-csrftoken'] = csrf;
  return headers;
}

export type ProblemListItem = {
  title: string;
  titleSlug: string;
  difficulty: string;
  isPaidOnly: boolean;
  frontendQuestionId?: string;
};

export async function fetchProblems(limitTotal = 200): Promise<ProblemListItem[]> {
  const headers = getHeaders();
  out('[LeetCode] fetchProblems start');
  out(
    `[LeetCode] Auth: session=${mask(headers['cookie']) !== 'none' ? 'yes' : 'no'}, csrf=${headers['x-csrftoken'] ? 'yes' : 'no'}`,
  );
  const cfg = vscode.workspace.getConfiguration('leetcodeHelper');
  const preferGraphql = !!cfg.get<boolean>('preferGraphql');
  const maxProblems = cfg.get<number>('maxProblems') ?? 0;
  if (typeof maxProblems === 'number' && maxProblems > 0) {
    limitTotal = maxProblems;
  } else {
    // 0 or invalid means fetch all available
    limitTotal = Number.MAX_SAFE_INTEGER;
  }

  async function tryGraphQL(): Promise<ProblemListItem[]> {
    const pageSize = 50;
    let skip = 0;
    const items: any[] = [];
    while (items.length < limitTotal) {
      const body = {
        query: `
                    query problemsetQuestionList($categorySlug: String, $skip: Int, $limit: Int) {
                        problemsetQuestionList: problemsetQuestionListV2(categorySlug: $categorySlug, skip: $skip, limit: $limit) {
                            questions {
                                title
                                titleSlug
                                difficulty
                                paidOnly
                            }
                        }
                    }
                `,
        variables: { categorySlug: 'algorithms', skip, limit: pageSize },
      };
      const res = await axios.post(GRAPHQL_URL, body, { headers });
      const page = res.data?.data?.problemsetQuestionList?.questions ?? [];
      out(`[LeetCode] GraphQL page fetched: skip=${skip}, got=${page.length}`);
      if (!page.length) break;
      items.push(...page);
      skip += pageSize;
    }
    return items.slice(0, limitTotal).map((q: any) => ({
      title: q.title,
      titleSlug: q.titleSlug,
      difficulty: q.difficulty,
      isPaidOnly: (q.isPaidOnly ?? q.paidOnly) || false,
    }));
  }
  if (preferGraphql) {
    // Try GraphQL first
    try {
      return await tryGraphQL();
    } catch (err: any) {
      const status = err?.response?.status;
      const text = err?.response?.data
        ? JSON.stringify(err.response.data).slice(0, 500)
        : err?.message;
      out(`[LeetCode] GraphQL list failed: status=${status} body=${text}. Falling back to REST.`);
    }
  }

  // REST list (stable, includes frontend_question_id)
  try {
    const url = 'https://leetcode.com/api/problems/all/';
    const res = await axios.get(url, { headers: { ...headers } });
    const pairs = res.data?.stat_status_pairs ?? [];
    out(`[LeetCode] REST list fetched: count=${pairs.length}`);
    const mapped: ProblemListItem[] = pairs
      .map((p: any) => ({
        title: p.stat?.question__title,
        titleSlug: p.stat?.question__title_slug,
        difficulty: ['Unknown', 'Easy', 'Medium', 'Hard'][p.difficulty?.level ?? 0] || 'Unknown',
        isPaidOnly: !!p.paid_only,
        frontendQuestionId: String(p.stat?.frontend_question_id ?? '') || undefined,
      }))
      .filter((x: ProblemListItem) => !!x.title && !!x.titleSlug)
      .sort((a: ProblemListItem, b: ProblemListItem) => {
        const ai = a.frontendQuestionId
          ? parseInt(a.frontendQuestionId, 10)
          : Number.POSITIVE_INFINITY;
        const bi = b.frontendQuestionId
          ? parseInt(b.frontendQuestionId, 10)
          : Number.POSITIVE_INFINITY;
        return ai - bi;
      })
      .slice(0, limitTotal);
    return mapped;
  } catch (err: any) {
    const status = err?.response?.status;
    const text = err?.response?.data
      ? JSON.stringify(err.response.data).slice(0, 500)
      : err?.message;
    out(`[LeetCode] REST list failed: status=${status} body=${text}`);
  }

  // If REST also failed, last resort: GraphQL
  try {
    return await tryGraphQL();
  } catch (err: any) {
    const status = err?.response?.status;
    const text = err?.response?.data
      ? JSON.stringify(err.response.data).slice(0, 500)
      : err?.message;
    out(`[LeetCode] GraphQL last-resort failed: status=${status} body=${text}`);
    throw err;
  }
}

export type QuestionDetail = {
  title: string;
  titleSlug: string;
  content: string;
  difficulty: string;
  codeSnippets: { lang: string; langSlug: string; code: string }[];
  sampleTestCase?: string;
  exampleTestcases?: string;
  metaData?: string;
};

export async function fetchQuestionDetail(titleSlug: string): Promise<QuestionDetail> {
  const headers = getHeaders();
  const body = {
    query: `
            query questionContent($titleSlug: String!) {
                question(titleSlug: $titleSlug) {
                    questionId
                    questionFrontendId
                    title
                    titleSlug
                    content
                    difficulty
                    codeSnippets { lang langSlug code }
                    sampleTestCase
                    exampleTestcases
                    metaData
                }
            }
        `,
    variables: { titleSlug },
  };
  try {
    const res = await axios.post(GRAPHQL_URL, body, { headers });
    const q = res.data?.data?.question;
    if (!q) {
      out(`[LeetCode] fetchQuestionDetail: not found for ${titleSlug}`);
      throw new Error('Question not found.');
    }
    out(`[LeetCode] fetchQuestionDetail: ok for ${titleSlug}`);
    return q as QuestionDetail;
  } catch (err: any) {
    const status = err?.response?.status;
    const text = err?.response?.data
      ? JSON.stringify(err.response.data).slice(0, 500)
      : err?.message;
    out(`[LeetCode] fetchQuestionDetail error: status=${status} body=${text}`);
    throw err;
  }
}
