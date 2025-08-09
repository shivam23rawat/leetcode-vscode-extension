/// <reference types="mocha" />
import { expect } from 'chai';
import { sortProblems } from '../src/utils/sort';

describe('sortProblems', () => {
  it('sorts by frontendQuestionId ascending, missing last', () => {
    const input = [
      {
        title: 'C',
        titleSlug: 'c',
        difficulty: 'Easy',
        isPaidOnly: false,
        frontendQuestionId: '10',
      },
      {
        title: 'A',
        titleSlug: 'a',
        difficulty: 'Easy',
        isPaidOnly: false,
        frontendQuestionId: '2',
      },
      { title: 'B', titleSlug: 'b', difficulty: 'Easy', isPaidOnly: false },
    ];
    const out = sortProblems(input as any);
    expect(out.map((p) => p.titleSlug)).to.deep.equal(['a', 'c', 'b']);
  });

  it('falls back to slug when IDs equal or NaN', () => {
    const input = [
      {
        title: 'B',
        titleSlug: 'b',
        difficulty: 'Easy',
        isPaidOnly: false,
        frontendQuestionId: 'x',
      },
      {
        title: 'A',
        titleSlug: 'a',
        difficulty: 'Easy',
        isPaidOnly: false,
        frontendQuestionId: 'x',
      },
    ];
    const out = sortProblems(input as any);
    expect(out.map((p) => p.titleSlug)).to.deep.equal(['a', 'b']);
  });
});
