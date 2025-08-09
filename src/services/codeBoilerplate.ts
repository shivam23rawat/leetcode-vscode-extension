import * as vscode from 'vscode';
import { promises as fs } from 'fs';

export async function ensureBoilerplate(
  titleSlug: string,
  title: string,
  q: {
    codeSnippets?: { lang: string; langSlug: string; code: string }[];
    metaData?: string;
  },
  language: 'javascript' | 'typescript',
) {
  const ws = vscode.workspace.workspaceFolders?.[0];
  if (!ws) throw new Error('No workspace folder open.');
  const folder = vscode.Uri.joinPath(ws.uri, 'leetcode', titleSlug);
  await vscode.workspace.fs.createDirectory(folder);

  const meta = safeParseMeta(q.metaData);
  const functionName = meta?.name || 'solve';

  const snippet =
    pickSnippet(q.codeSnippets || [], language) || defaultSnippet(functionName, language);

  const exported = appendExport(snippet, functionName);

  const fileExt = language === 'typescript' ? 'ts' : 'js';
  const fileUri = vscode.Uri.joinPath(folder, `${titleSlug}.${fileExt}`);
  await fs.writeFile(fileUri.fsPath, exported, 'utf8');

  const readmeUri = vscode.Uri.joinPath(folder, `README.md`);
  const readme = `# ${title}\n\nLeetCode: https://leetcode.com/problems/${titleSlug}/\n`;
  await fs.writeFile(readmeUri.fsPath, readme, 'utf8');

  return fileUri;
}

function pickSnippet(
  snippets: { langSlug: string; code: string }[],
  language: 'javascript' | 'typescript',
) {
  const langSlug = language;
  const s =
    snippets.find((s) => s.langSlug === langSlug) ||
    snippets.find((s) => s.langSlug === 'javascript');
  return s?.code;
}

function defaultSnippet(functionName: string, language: 'javascript' | 'typescript') {
  if (language === 'typescript') {
    return `function ${functionName}(...args: any[]): any {\n  // TODO\n  return null;\n}\n`;
  }
  return `function ${functionName}(...args) {\n  // TODO\n  return null;\n}\n`;
}

function appendExport(code: string, functionName: string) {
  const exportLine = `\nmodule.exports = ${functionName};\n`;
  if (/module\.exports\s*=/.test(code)) return code;
  return code.trimEnd() + exportLine;
}

function safeParseMeta(meta?: string): any | null {
  try {
    return meta ? JSON.parse(meta) : null;
  } catch {
    return null;
  }
}
