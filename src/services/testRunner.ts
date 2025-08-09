import * as vscode from 'vscode';
import * as path from 'path';
import { promises as fs } from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';

const pexec = promisify(execFile);

export async function runSampleTests(
  titleSlug: string,
  title: string,
  q: {
    sampleTestCase?: string;
    metaData?: string;
    codeSnippets?: { lang: string; langSlug: string; code: string }[];
  },
  language: 'javascript' | 'typescript',
) {
  if (language !== 'javascript' && language !== 'typescript') {
    return 'Only JavaScript sample runs are supported.';
  }

  if (language === 'typescript') {
    return 'TypeScript sample runs are not supported yet. Please generate JavaScript boilerplate or set leetcodeHelper.defaultLanguage to "javascript".';
  }

  const ws = vscode.workspace.workspaceFolders?.[0];
  if (!ws) throw new Error('No workspace folder open.');
  const solutionPath = path.join(ws.uri.fsPath, 'leetcode', titleSlug, `${titleSlug}.js`);

  try {
    await fs.access(solutionPath);
  } catch {
    throw new Error(`Solution file not found. Generate boilerplate first.`);
  }

  const meta = safeParse(q.metaData);
  const fnName: string = meta?.name || 'solve';
  const paramList: { name: string }[] = Array.isArray(meta?.params) ? meta!.params : [];

  const inputs = parseSampleInputs(q.sampleTestCase || '', paramList);

  const runnerDir = path.join(ws.uri.fsPath, '.leetcode-runner');
  await fs.mkdir(runnerDir, { recursive: true });
  const runnerPath = path.join(runnerDir, `${titleSlug}.runner.js`);
  const runner = `
        (async () => {
            const fn = require(${JSON.stringify(solutionPath)});
            const args = ${JSON.stringify(inputs)};
            const res = await (typeof fn === 'function' ? fn.apply(null, args) : fn);
            const out = (typeof res === 'string') ? res : JSON.stringify(res);
            console.log(out);
        })().catch(err => { console.error('Runtime error:', err && err.stack || err); process.exit(1); });
    `;
  await fs.writeFile(runnerPath, runner, 'utf8');

  try {
    const { stdout, stderr } = await pexec(process.execPath, [runnerPath], { timeout: 20000 });
    return [
      `Problem: ${title} (${titleSlug})`,
      `Function: ${fnName}(${paramList.map((p) => p.name).join(', ')})`,
      `Args: ${JSON.stringify(inputs)}`,
      `Output: ${stdout.trim()}`,
      stderr.trim() ? `Stderr: ${stderr.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  } catch (err: any) {
    return `Execution failed: ${err?.stderr || err?.message || String(err)}`;
  }
}

function safeParse(s?: string) {
  if (!s) return null;
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

function parseSampleInputs(sample: string, params: { name: string }[]) {
  const lines = sample
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const map: Record<string, any> = {};
  for (const line of lines) {
    const m = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.+)$/);
    if (!m) continue;
    const [, key, val] = m;
    map[key] = evalLoose(val);
  }

  if (params.length && Object.keys(map).length >= params.length) {
    return params.map((p) => map[p.name]);
  }

  if (lines.length) {
    return lines.map((l) => {
      const eq = l.indexOf('=');
      return eq >= 0 ? evalLoose(l.slice(eq + 1)) : evalLoose(l);
    });
  }

  return [];
}

function evalLoose(expr: string): any {
  const cleaned = expr
    .replace(/null/g, 'null')
    .replace(/true|false/g, (m) => m)
    .replace(/(\w+)\s*:\s*/g, '"$1": ');
  try {
    return Function(`"use strict"; return (${cleaned});`)();
  } catch {
    return cleaned;
  }
}
