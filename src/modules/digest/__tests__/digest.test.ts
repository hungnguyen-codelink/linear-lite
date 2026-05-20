import { describe, it, expect } from 'vitest';
import { composeDigest } from '../service';

describe('digest composition', () => {
  it('includes unread comment with task title and author', () => {
    const out = composeDigest({
      userId: 'u1',
      comments: [{ taskTitle: 'Fix bug', authorName: 'Alice', body: 'LGTM' }],
      statusChanges: [],
    });
    expect(out).toContain('Fix bug');
    expect(out).toContain('Alice');
    expect(out).toContain('LGTM');
  });

  it('includes status change with task title and actors', () => {
    const out = composeDigest({
      userId: 'u1',
      comments: [],
      statusChanges: [{ taskTitle: 'Deploy', oldStatus: 'in_progress', newStatus: 'done', actorName: 'Bob' }],
    });
    expect(out).toContain('Deploy');
    expect(out).toContain('in_progress');
    expect(out).toContain('done');
    expect(out).toContain('Bob');
  });

  it('returns empty message when no activity', () => {
    const out = composeDigest({ userId: 'u1', comments: [], statusChanges: [] });
    expect(out).toContain('No new activity');
  });
});
