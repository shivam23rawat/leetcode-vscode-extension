import * as path from 'path';
import { promises as fs } from 'fs';

export function createVscodeMock(opts: { config?: Record<string, any>; workspacePath: string }) {
  const cfg = opts.config || {};
  const output: string[] = [];

  const m = {
    window: {
      createOutputChannel: (name: string) => ({
        appendLine: (line: string) => {
          output.push(line);
        },
        clear: () => {},
        show: () => {},
      }),
    },
    workspace: {
      getConfiguration: (section?: string) => ({
        get: (key: string) => cfg[`${section ? section + '.' : ''}${key}`] ?? cfg[key],
      }),
      workspaceFolders: [{ uri: { fsPath: opts.workspacePath } }],
      fs: {
        createDirectory: async (uri: any) => {
          const p = uri.fsPath || String(uri);
          await fs.mkdir(p, { recursive: true });
        },
      },
    },
    Uri: {
      joinPath: (base: any, ...segments: string[]) => ({
        fsPath: path.join(base.uri?.fsPath || base.fsPath || base, ...segments),
      }),
    },
  } as any;

  return { vscode: m, output };
}
