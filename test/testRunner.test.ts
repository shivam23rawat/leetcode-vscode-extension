/// <reference types="mocha" />
import { expect } from 'chai';
import * as fs from 'fs';
import * as path from 'path';
import { createVscodeMock } from './helpers/vscodeMock';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const mockRequire = require('mock-require');

describe('testRunner.runSampleTests', () => {
  let tmp: string;
  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'lc-'));
  });
  afterEach(() => mockRequire.stopAll());

  it('runs JS solution and reports output', async () => {
    const { vscode } = createVscodeMock({ workspacePath: tmp });
    mockRequire('vscode', vscode);
    const solDir = path.join(tmp, 'leetcode', 'add');
    fs.mkdirSync(solDir, { recursive: true });
    fs.writeFileSync(
      path.join(solDir, 'add.js'),
      'function solve(a,b){return a+b;}\nmodule.exports = solve;\n',
    );

    const mod = require('../src/services/testRunner');
    const output: string = await mod.runSampleTests(
      'add',
      'Add',
      {
        sampleTestCase: 'a = 2\nb = 3',
        metaData: '{"name":"solve","params":[{"name":"a"},{"name":"b"}]}',
      },
      'javascript',
    );
    expect(output).to.include('Output: 5');
  });

  it('returns helpful message for TypeScript', async () => {
    const { vscode } = createVscodeMock({ workspacePath: tmp });
    mockRequire('vscode', vscode);
    const mod = require('../src/services/testRunner');
    const msg: string = await mod.runSampleTests(
      'x',
      'X',
      { sampleTestCase: '', metaData: '{}' },
      'typescript',
    );
    expect(msg).to.match(/TypeScript sample runs are not supported/);
  });

  it('throws when solution file is missing', async () => {
    const { vscode } = createVscodeMock({ workspacePath: tmp });
    mockRequire('vscode', vscode);
    const mod = require('../src/services/testRunner');
    try {
      await mod.runSampleTests(
        'missing',
        'Missing',
        { sampleTestCase: '', metaData: '{}' },
        'javascript',
      );
      throw new Error('should have thrown');
    } catch (err: any) {
      expect(String(err.message || err)).to.match(/Solution file not found/);
    }
  });
});
