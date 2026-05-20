import { describe, it, expect } from 'vitest';
import { validateTransition } from '../service';

describe('state machine', () => {
  it.each([
    ['todo', 'in_progress'],
    ['in_progress', 'in_review'],
    ['in_review', 'done'],
    ['done', 'in_progress'],
  ] as const)('allows %s → %s', (from, to) => {
    expect(() => validateTransition(from, to)).not.toThrow();
  });

  it.each([
    ['todo', 'done'],
    ['todo', 'in_review'],
    ['in_progress', 'todo'],
    ['in_review', 'in_progress'],
    ['in_review', 'todo'],
    ['done', 'todo'],
    ['done', 'in_review'],
  ] as const)('rejects %s → %s', (from, to) => {
    expect(() => validateTransition(from, to)).toThrow('invalid_transition');
  });
});
