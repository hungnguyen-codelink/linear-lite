import PgBoss from 'pg-boss';
import { prisma } from '@/lib/prisma';
import { sendEmail } from '@/lib/email';
import { composeDigest } from './service';

const JOB_NAME = 'nightly-digest';

export async function startDigestWorker(boss: PgBoss) {
  await boss.schedule(JOB_NAME, '0 8 * * *');
  await boss.work(JOB_NAME, async () => {
    const users = await prisma.user.findMany({ select: { id: true, email: true } });
    for (const user of users) {
      const state = await prisma.digestState.findUnique({ where: { userId: user.id } });
      const since = state?.lastSentAt ?? new Date(0);

      const [rawComments, rawChanges] = await Promise.all([
        prisma.taskComment.findMany({
          where: { createdAt: { gt: since }, authorId: { not: user.id } },
          include: { task: { select: { title: true } }, author: { select: { name: true } } },
        }),
        prisma.activityLog.findMany({
          where: { type: 'status_changed', createdAt: { gt: since }, actorId: { not: user.id } },
          include: { task: { select: { title: true } }, actor: { select: { name: true } } },
        }),
      ]);

      const body = composeDigest({
        userId: user.id,
        comments: rawComments.map(c => ({ taskTitle: c.task.title, authorName: c.author.name, body: c.body })),
        statusChanges: rawChanges.map(s => ({
          taskTitle: s.task.title,
          oldStatus: (s.metadata as Record<string, string>).oldStatus,
          newStatus: (s.metadata as Record<string, string>).newStatus,
          actorName: s.actor.name,
        })),
      });

      sendEmail(user.email, 'Your nightly digest', body);
      await prisma.digestState.upsert({
        where: { userId: user.id },
        update: { lastSentAt: new Date() },
        create: { userId: user.id, lastSentAt: new Date() },
      });
    }
  });
}
