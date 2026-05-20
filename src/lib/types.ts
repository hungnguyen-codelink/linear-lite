export type Role = 'owner' | 'admin' | 'member' | 'viewer';
export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done';
export type Priority = 'low' | 'med' | 'high';
export type ActivityType = 'created' | 'status_changed' | 'assigned' | 'unassigned' | 'commented';

export interface AuthContext {
  userId: string;
}

export interface TenantContext extends AuthContext {
  workspaceId: string;
  role: Role;
}
