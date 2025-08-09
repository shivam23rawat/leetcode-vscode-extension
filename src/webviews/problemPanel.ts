import * as vscode from 'vscode';

export type ProblemPanelData = {
  title: string;
  titleSlug: string;
  difficulty: string;
  contentHtml: string;
  sampleTestCase: string;
  codeSnippets: { lang: string; langSlug: string; code: string }[];
};

export class ProblemPanel {
  private static currentPanel: vscode.WebviewPanel | undefined;

  public static show(
    extensionUri: vscode.Uri,
    data: ProblemPanelData,
    handlers: {
      onCreateBoilerplate: (language: 'javascript' | 'typescript') => Promise<void> | void;
      onRunSample: (language: 'javascript' | 'typescript') => Promise<void> | void;
    },
  ) {
    const panel =
      ProblemPanel.currentPanel ??
      vscode.window.createWebviewPanel(
        'leetcodeProblem',
        `${data.title} — ${data.difficulty}`,
        vscode.ViewColumn.One,
        { enableScripts: true },
      );

    panel.title = `${data.title} — ${data.difficulty}`;
    panel.webview.html = ProblemPanel.getHtml(data);

    panel.webview.onDidReceiveMessage(async (msg: any) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.command === 'createBoilerplate') {
        await handlers.onCreateBoilerplate(
          msg.language === 'typescript' ? 'typescript' : 'javascript',
        );
      } else if (msg.command === 'runSample') {
        await handlers.onRunSample(msg.language === 'typescript' ? 'typescript' : 'javascript');
      }
    });

    panel.onDidDispose(() => {
      if (ProblemPanel.currentPanel === panel) ProblemPanel.currentPanel = undefined;
    });

    ProblemPanel.currentPanel = panel;
  }

  private static getHtml(data: ProblemPanelData) {
    const esc = (s: string) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const sample = esc(data.sampleTestCase || '');
    return `<!DOCTYPE html>
                <html>
                    <head>
                        <meta charset="UTF-8" />
                        <meta name="viewport" content="width=device-width, initial-scale=1" />
                        <style>
                            body { font-family: Segoe UI, sans-serif; padding: 16px; }
                            header { display:flex; justify-content:space-between; align-items:center; }
                            .buttons button { margin-right: 8px; }
                            pre { background:#1e1e1e; color:#ddd; padding:8px; border-radius:6px; overflow:auto; }
                        </style>
                    </head>
                    <body>
                        <header>
                            <h2>${esc(data.title)} <small style="font-weight:normal;opacity:.7">(${esc(data.difficulty)})</small></h2>
                            <div class="buttons">
                                <button onclick="create('javascript')">Create JS</button>
                                <button onclick="create('typescript')">Create TS</button>
                                <button onclick="run('javascript')">Run Sample (JS)</button>
                                <button onclick="run('typescript')">Run Sample (TS)</button>
                            </div>
                        </header>
                        <section>${data.contentHtml || '<p>No content.</p>'}</section>
                        <h3>Sample Test Case</h3>
                        <pre>${sample}</pre>
                        <script>
                            const vscode = acquireVsCodeApi();
                            function create(language){ vscode.postMessage({ command: 'createBoilerplate', language }); }
                            function run(language){ vscode.postMessage({ command: 'runSample', language }); }
                        </script>
                    </body>
                </html>`;
  }
}
