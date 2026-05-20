interface DigestComment {
  taskTitle: string;
  authorName: string;
  body: string;
}

interface DigestStatusChange {
  taskTitle: string;
  oldStatus: string;
  newStatus: string;
  actorName: string;
}

interface DigestInput {
  userId: string;
  comments: DigestComment[];
  statusChanges: DigestStatusChange[];
}

export function composeDigest({ userId, comments, statusChanges }: DigestInput): string {
  if (comments.length === 0 && statusChanges.length === 0) {
    return `Digest for ${userId}: No new activity since last digest.`;
  }

  const lines: string[] = ['Nightly Digest', ''];

  if (comments.length > 0) {
    lines.push('=== New Comments ===');
    for (const c of comments) {
      lines.push(`[${c.taskTitle}] ${c.authorName}: ${c.body}`);
    }
    lines.push('');
  }

  if (statusChanges.length > 0) {
    lines.push('=== Status Changes ===');
    for (const s of statusChanges) {
      lines.push(`[${s.taskTitle}] ${s.actorName}: ${s.oldStatus} → ${s.newStatus}`);
    }
  }

  return lines.join('\n');
}
