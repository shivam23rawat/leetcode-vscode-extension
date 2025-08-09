/// <reference types="mocha" />
import { expect } from 'chai';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { createVscodeMock } from './helpers/vscodeMock';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const mockRequire = require('mock-require');

const GRAPHQL_URL = 'https://leetcode.com/graphql';

describe('leetcodeApi', () => {
  let tmp: string;
  beforeEach(async () => {
    tmp = require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'lc-'));
  });

  afterEach(() => {
    mockRequire.stopAll();
  });

  it('fetchProblems: REST maps and sorts ascending with limit', async () => {
    const { vscode } = createVscodeMock({
      workspacePath: tmp,
      config: {
        'leetcodeHelper.pageSize': 15,
        'leetcodeHelper.preferGraphql': false,
        'leetcodeHelper.maxProblems': 3,
      },
    });
    mockRequire('vscode', vscode);

    const mock = new MockAdapter(axios);
    mock.onGet('https://leetcode.com/api/problems/all/').reply(200, {
      stat_status_pairs: [
        {
          stat: { question__title: 'B', question__title_slug: 'b', frontend_question_id: 2 },
          difficulty: { level: 1 },
          paid_only: false,
        },
        {
          stat: { question__title: 'A', question__title_slug: 'a', frontend_question_id: 1 },
          difficulty: { level: 2 },
          paid_only: true,
        },
        {
          stat: { question__title: 'C', question__title_slug: 'c', frontend_question_id: 10 },
          difficulty: { level: 3 },
          paid_only: false,
        },
      ],
    });

    const api = require('../src/services/leetcodeApi');
    const list = await api.fetchProblems();
    expect(list.map((p: any) => p.titleSlug)).to.deep.equal(['a', 'b', 'c']);
    expect(list[0]).to.include({
      title: 'A',
      titleSlug: 'a',
      isPaidOnly: true,
      difficulty: 'Medium',
    });
  });

  it('fetchProblems: GraphQL preferred and used when enabled', async () => {
    const { vscode } = createVscodeMock({
      workspacePath: tmp,
      config: { 'leetcodeHelper.preferGraphql': true, 'leetcodeHelper.maxProblems': 2 },
    });
    mockRequire('vscode', vscode);

    const mock = new MockAdapter(axios);
    let calls = 0;
    mock.onPost(GRAPHQL_URL).reply(() => {
      calls++;
      if (calls === 1)
        return [
          200,
          {
            data: {
              problemsetQuestionList: {
                questions: [{ title: 'X', titleSlug: 'x', difficulty: 'Easy', paidOnly: false }],
              },
            },
          },
        ];
      if (calls === 2)
        return [
          200,
          {
            data: {
              problemsetQuestionList: {
                questions: [{ title: 'Y', titleSlug: 'y', difficulty: 'Hard', paidOnly: true }],
              },
            },
          },
        ];
      return [200, { data: { problemsetQuestionList: { questions: [] } } }];
    });

    const api = require('../src/services/leetcodeApi');
    const list = await api.fetchProblems(5);
    expect(list.length).to.equal(2);
    expect(list[0]).to.include({ titleSlug: 'x' });
    expect(list[1]).to.include({ titleSlug: 'y' });
  });

  it('fetchProblems: GraphQL failure falls back to REST', async () => {
    const { vscode } = createVscodeMock({
      workspacePath: tmp,
      config: { 'leetcodeHelper.preferGraphql': true, 'leetcodeHelper.maxProblems': 1 },
    });
    mockRequire('vscode', vscode);

    const mock = new MockAdapter(axios);
    mock.onPost(GRAPHQL_URL).reply(400, { error: 'bad request' });
    mock.onGet('https://leetcode.com/api/problems/all/').reply(200, {
      stat_status_pairs: [
        {
          stat: { question__title: 'A', question__title_slug: 'a', frontend_question_id: 1 },
          difficulty: { level: 1 },
          paid_only: false,
        },
      ],
    });

    const api = require('../src/services/leetcodeApi');
    const list = await api.fetchProblems();
    expect(list[0].titleSlug).to.equal('a');
  });

  it('fetchQuestionDetail returns question data', async () => {
    const { vscode } = createVscodeMock({ workspacePath: tmp });
    mockRequire('vscode', vscode);
    const mock = new MockAdapter(axios);
    mock.onPost(GRAPHQL_URL).reply(200, {
      data: {
        question: {
          title: 'T',
          titleSlug: 't',
          content: '<p>Hi</p>',
          difficulty: 'Easy',
          codeSnippets: [],
          sampleTestCase: 'x=1',
          exampleTestcases: 'x=1',
          metaData: '{}',
        },
      },
    });

    const api = require('../src/services/leetcodeApi');
    const q = await api.fetchQuestionDetail('t');
    expect(q.titleSlug).to.equal('t');
    expect(q.content).to.include('Hi');
  });
});
