import * as vscode from 'vscode';
import {
  fetchProblems,
  fetchQuestionDetail,
  ProblemListItem,
  QuestionDetail,
} from './services/leetcodeApi';
import { sortProblems } from './utils/sort';
import { ProblemPanel } from './webviews/problemPanel';
import { ensureBoilerplate } from './services/codeBoilerplate';
import { runSampleTests } from './services/testRunner';

let lastSelectedProblem: ProblemListItem | null = null;
let lastQuestionDetail: QuestionDetail | null = null;

export function activate(context: vscode.ExtensionContext) {
  context.subscriptions.push(
    vscode.commands.registerCommand('leetcode.fetchProblems', async () => {
      try {
        const problems = await fetchProblems();
        if (!problems.length) {
          vscode.window.showWarningMessage('No problems found.');
          return;
        }
        // Sort by numeric frontendQuestionId ascending, missing last
        const sorted = sortProblems(problems);

        // Paginated Quick Pick
        const cfg = vscode.workspace.getConfiguration('leetcodeHelper');
        const pageSize = Math.max(10, Math.min(500, cfg.get<number>('pageSize') ?? 15));
        let page = 0;
        let selected: any | undefined;
        const toItem = (p: ProblemListItem) => {
          const prefix = p.frontendQuestionId ? `${p.frontendQuestionId}. ` : '';
          return {
            label: `${prefix}${p.title}`,
            description: p.difficulty + (p.isPaidOnly ? ' (Paid)' : ''),
            detail: p.titleSlug,
            problem: p,
          } as vscode.QuickPickItem & { problem: ProblemListItem };
        };
        const allItems = sorted.map(toItem);
        while (true) {
          const start = page * pageSize;
          const pageItems = sorted.slice(start, start + pageSize);
          const items = pageItems.map(toItem);
          // Add global search affordance
          items.unshift({
            label: '🔎 Search all problems…',
            description: 'Type to filter across all questions',
            detail: '',
            problem: undefined as any,
          });
          if (start > 0)
            items.unshift({
              label: '◀ Previous Page',
              description: `Page ${page}`,
              detail: '',
              problem: undefined as any,
            });
          if (start + pageSize < sorted.length)
            items.push({
              label: 'Next Page ▶',
              description: `Page ${page + 2}`,
              detail: '',
              problem: undefined as any,
            });

          selected = await vscode.window.showQuickPick(items, {
            placeHolder: `Select a LeetCode problem (Page ${page + 1}/${Math.ceil(sorted.length / pageSize)})`,
            matchOnDescription: true,
            matchOnDetail: true,
          });
          if (!selected) return;
          if (selected.label.startsWith('🔎')) {
            const picked = await vscode.window.showQuickPick(allItems, {
              placeHolder: 'Search all problems (type a number or title to filter)',
              matchOnDescription: true,
              matchOnDetail: true,
            });
            if (!picked) {
              continue;
            }
            selected = picked;
            break;
          }
          if (selected.label.startsWith('◀')) {
            page = Math.max(0, page - 1);
            continue;
          }
          if (selected.label.endsWith('▶')) {
            page = page + 1;
            continue;
          }
          break;
        }

        const pick = selected;
        if (!pick) return;

        lastSelectedProblem = pick.problem;
        const detail = await fetchQuestionDetail(pick.problem.titleSlug);
        lastQuestionDetail = detail;

        ProblemPanel.show(
          context.extensionUri,
          {
            title: pick.problem.title,
            titleSlug: pick.problem.titleSlug,
            difficulty: pick.problem.difficulty,
            contentHtml: detail.content ?? '<p>No content available.</p>',
            sampleTestCase: detail.sampleTestCase ?? '',
            codeSnippets: detail.codeSnippets ?? [],
          },
          {
            onCreateBoilerplate: async (language) => {
              const fileUri = await ensureBoilerplate(
                pick.problem.titleSlug,
                pick.problem.title,
                detail,
                language,
              );
              vscode.window.showInformationMessage(`Created boilerplate: ${fileUri.fsPath}`);
              await vscode.window.showTextDocument(fileUri);
            },
            onRunSample: async (language) => {
              const output = await runSampleTests(
                pick.problem.titleSlug,
                pick.problem.title,
                detail,
                language,
              );
              const channel = vscode.window.createOutputChannel('LeetCode Helper');
              channel.clear();
              channel.appendLine(output);
              channel.show(true);
            },
          },
        );
      } catch (err: any) {
        vscode.window.showErrorMessage(`Failed: ${err?.message ?? String(err)}`);
      }
    }),

    vscode.commands.registerCommand('leetcode.generateBoilerplate', async () => {
      if (!lastSelectedProblem || !lastQuestionDetail) {
        vscode.window.showInformationMessage(
          'No problem selected. Use "LeetCode: Fetch Problems" first.',
        );
        return;
      }
      const language = getDefaultLanguage();
      const fileUri = await ensureBoilerplate(
        lastSelectedProblem.titleSlug,
        lastSelectedProblem.title,
        lastQuestionDetail,
        language,
      );
      vscode.window.showInformationMessage(`Created boilerplate: ${fileUri.fsPath}`);
      await vscode.window.showTextDocument(fileUri);
    }),

    vscode.commands.registerCommand('leetcode.runSampleTests', async () => {
      if (!lastSelectedProblem || !lastQuestionDetail) {
        vscode.window.showInformationMessage(
          'No problem selected. Use "LeetCode: Fetch Problems" first.',
        );
        return;
      }
      const language = getDefaultLanguage();
      const output = await runSampleTests(
        lastSelectedProblem.titleSlug,
        lastSelectedProblem.title,
        lastQuestionDetail,
        language,
      );
      const channel = vscode.window.createOutputChannel('LeetCode Helper');
      channel.clear();
      channel.appendLine(output);
      channel.show(true);
    }),
  );
}

function getDefaultLanguage(): 'javascript' | 'typescript' {
  const cfg = vscode.workspace.getConfiguration('leetcodeHelper');
  const lang = (cfg.get<string>('defaultLanguage') ?? 'javascript').toLowerCase();
  return lang === 'typescript' ? 'typescript' : 'javascript';
}

export function deactivate() {}
