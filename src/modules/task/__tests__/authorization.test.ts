import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '@/lib/prisma';
import * as taskSvc from '../service';

describe('task authorization — tenant isolation', () => {
  let ws1Id: string, ws2Id: string, proj1Id: string;
  let user1Id: string, user2Id: string, taskId: string;

  beforeAll(async () => {
    const ts = Date.now();
    const [u1, u2] = await Promise.all([
      prisma.user.create({ data: { email: `u1-${ts}@test.com`, passwordHash: 'x', name: 'U1' } }),
      prisma.user.create({ data: { email: `u2-${ts}@test.com`, passwordHash: 'x', name: 'U2' } }),
    ]);
    user1Id = u1.id; user2Id = u2.id;

    const [ws1, ws2] = await Promise.all([
      prisma.workspace.create({ data: { name: 'WS1', slug: `ws1-${ts}` } }),
      prisma.workspace.create({ data: { name: 'WS2', slug: `ws2-${ts}` } }),
    ]);
    ws1Id = ws1.id; ws2Id = ws2.id;

    await Promise.all([
      prisma.workspaceMember.create({ data: { userId: user1Id, workspaceId: ws1Id, role: 'member' } }),
      prisma.workspaceMember.create({ data: { userId: user2Id, workspaceId: ws2Id, role: 'member' } }),
    ]);

    const proj = await prisma.project.create({ data: { name: 'P1', slug: 'p1', workspaceId: ws1Id } });
    proj1Id = proj.id;
    const task = await prisma.task.create({ data: { title: 'T1', projectId: proj1Id, status: 'todo', priority: 'med', position: 1 } });
    taskId = task.id;
  });

  afterAll(async () => {
    await prisma.activityLog.deleteMany({ where: { taskId } });
    await prisma.task.deleteMany({ where: { projectId: proj1Id } });
    await prisma.project.delete({ where: { id: proj1Id } });
    await prisma.workspaceMember.deleteMany({ where: { workspaceId: { in: [ws1Id, ws2Id] } } });
    await prisma.workspace.deleteMany({ where: { id: { in: [ws1Id, ws2Id] } } });
    await prisma.user.deleteMany({ where: { id: { in: [user1Id, user2Id] } } });
  });

  it('rejects cross-workspace task read', async () => {
    await expect(
      taskSvc.getTask({ userId: user2Id, workspaceId: ws2Id, role: 'member' }, taskId),
    ).rejects.toThrow('forbidden');
  });

  it('allows same-workspace member to read', async () => {
    const task = await taskSvc.getTask({ userId: user1Id, workspaceId: ws1Id, role: 'member' }, taskId);
    expect(task.id).toBe(taskId);
  });

  it('rejects viewer from creating a task', async () => {
    await expect(
      taskSvc.createTask({ userId: user1Id, workspaceId: ws1Id, role: 'viewer' }, proj1Id, { title: 'X', priority: 'low' }),
    ).rejects.toThrow('forbidden');
  });

  it('rejects creating a task with assignee not in workspace', async () => {
    await expect(
      taskSvc.createTask({ userId: user1Id, workspaceId: ws1Id, role: 'member' }, proj1Id, { title: 'X', priority: 'low', assigneeId: user2Id }),
    ).rejects.toThrow('assignee_not_in_workspace');
  });

  it('rejects updating a task to assign to user not in workspace', async () => {
    await expect(
      taskSvc.updateTask({ userId: user1Id, workspaceId: ws1Id, role: 'member' }, taskId, { assigneeId: user2Id }),
    ).rejects.toThrow('assignee_not_in_workspace');
  });
});
