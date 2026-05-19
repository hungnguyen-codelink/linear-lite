import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

export async function runNightlyDigest() {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(0, 0, 0, 0);

  const users = await prisma.user.findMany({
    include: {
      workspaceMembers: {
        include: { workspace: true },
      },
    },
  });

  for (const user of users) {
    const workspaceIds = user.workspaceMembers.map((m) => m.workspaceId);

    // Unread comments on tasks in user's workspaces (since yesterday)
    const newComments = await prisma.taskComment.count({
      where: {
        createdAt: { gte: yesterday },
        authorId: { not: user.id },
        task: { project: { workspaceId: { in: workspaceIds } } },
      },
    });

    // Status changes in user's workspaces (since yesterday)
    const statusChanges = await prisma.activityLog.count({
      where: {
        type: "status_changed",
        createdAt: { gte: yesterday },
        actorId: { not: user.id },
        task: { project: { workspaceId: { in: workspaceIds } } },
      },
    });

    if (newComments === 0 && statusChanges === 0) continue;

    const body = [
      `Daily Digest for ${user.name}`,
      "",
      `New comments on your tasks: ${newComments}`,
      `Status changes in your workspaces: ${statusChanges}`,
      "",
      `View your workspace: http://localhost:3000`,
    ].join("\n");

    sendEmail(user.email, "Your Daily Digest — Linear-lite", body);
  }
}