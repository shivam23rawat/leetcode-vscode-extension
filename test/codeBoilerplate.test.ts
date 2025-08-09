/// <reference types="mocha" />
import { expect } from 'chai';
import * as fs from 'fs';
import * as path from 'path';
import { createVscodeMock } from './helpers/vscodeMock';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const mockRequire = require('mock-require');

describe('codeBoilerplate.ensureBoilerplate', () => {
  let tmp: string;
  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'lc-'));
  });
  afterEach(() => mockRequire.stopAll());

  it('generates JS boilerplate using snippet and appends module.exports', async () => {
    const { vscode } = createVscodeMock({ workspacePath: tmp });
    mockRequire('vscode', vscode);
    const mod = require('../src/services/codeBoilerplate');
    const fileUri = await mod.ensureBoilerplate(
      'two-sum',
      'Two Sum',
      {
        codeSnippets: [
          { lang: 'JavaScript', langSlug: 'javascript', code: 'function twoSum(a,b){return a+b;}' },
        ],
        metaData: '{"name":"twoSum"}',
      },
      'javascript',
    );
    const content = fs.readFileSync(fileUri.fsPath, 'utf8');
    expect(content).to.match(/function twoSum/);
    expect(content).to.match(/module\.exports\s*=\s*twoSum/);
    const readme = fs.readFileSync(path.join(tmp, 'leetcode', 'two-sum', 'README.md'), 'utf8');
    expect(readme).to.include('Two Sum');
  });

  it('falls back to default when no snippet provided', async () => {
    const { vscode } = createVscodeMock({ workspacePath: tmp });
    mockRequire('vscode', vscode);
    const mod = require('../src/services/codeBoilerplate');
    const fileUri = await mod.ensureBoilerplate(
      'no-snippet',
      'No Snippet',
      { codeSnippets: [], metaData: '{"name":"solve"}' },
      'javascript',
    );
    const content = fs.readFileSync(fileUri.fsPath, 'utf8');
    expect(content).to.match(/function solve/);
  });

  it('supports TypeScript boilerplate', async () => {
    const { vscode } = createVscodeMock({ workspacePath: tmp });
    mockRequire('vscode', vscode);
    const mod = require('../src/services/codeBoilerplate');
    const fileUri = await mod.ensureBoilerplate(
      'ts-prob',
      'TS Prob',
      {
        codeSnippets: [
          {
            lang: 'TypeScript',
            langSlug: 'typescript',
            code: 'function solve(x:number){return x}',
          },
        ],
        metaData: '{"name":"solve"}',
      },
      'typescript',
    );
    expect(fileUri.fsPath.endsWith('.ts')).to.be.true;
  });
});
