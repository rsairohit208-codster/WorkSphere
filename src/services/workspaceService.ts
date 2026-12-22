import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  createSafeId,
  FIELD_LIMITS,
  GENERATED_ASSETS,
  sanitizeProjectCode,
  sanitizeStr,
  sanitizeUrl,
  todayIso,
  type DocCategory,
  type Milestone,
  type MilestoneStatus,
  type NotificationType,
  type Project,
  type ProjectDocument,
  type ProjectHealth,
  type ProjectStatus,
  type ProjectTemplate,
  type Role,
  type TargetType,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type UserWorkspaceLink,
  type Workspace,
  type WorkspaceInvite,
  type WorkspaceMember,
} from '../types';

export async function ensureUserProfile(user: User, preferredTheme: 'light' | 'dark' = 'light'): Promise<void> {
  const publicPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/profile`;

  try {
    const pubRef = doc(db, 'users', user.uid);
    const pubSnap = await getDoc(pubRef);
    if (!pubSnap.exists()) {
      await setDoc(pubRef, {
        userId: user.uid,
        displayName: sanitizeStr(user.displayName || 'Workspace Member', FIELD_LIMITS.displayName) || 'Workspace Member',
        photoURL: sanitizeUrl(user.photoURL || ''),
        title: 'Product Lead',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, publicPath);
  }

  try {
    const privRef = doc(db, 'users', user.uid, 'private', 'profile');
    const privSnap = await getDoc(privRef);
    if (!privSnap.exists()) {
      await setDoc(privRef, {
        userId: user.uid,
        email: sanitizeStr(user.email || 'user@worksphere.app', FIELD_LIMITS.email),
        defaultWorkspaceId: '',
        theme: preferredTheme,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }
}

export async function updateUserThemePreference(userId: string, theme: 'light' | 'dark'): Promise<void> {
  const path = `users/${userId}/private/profile`;
  try {
    await updateDoc(doc(db, 'users', userId, 'private', 'profile'), {
      theme,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserWorkspaceLinks(userId: string): Promise<UserWorkspaceLink[]> {
  const path = `users/${userId}/memberships`;
  try {
    const q = query(collection(db, path), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserWorkspaceLink);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchWorkspace(workspaceId: string): Promise<Workspace | null> {
  const path = `workspaces/${workspaceId}`;
  try {
    const snap = await getDoc(doc(db, 'workspaces', workspaceId));
    return snap.exists() ? (snap.data() as Workspace) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createWorkspace(
  user: User,
  input: { name: string; description: string; industry: string; title?: string }
): Promise<string> {
  const workspaceId = createSafeId('ws');
  const safeName = sanitizeStr(input.name, FIELD_LIMITS.wsName);
  const safeDesc = sanitizeStr(input.description, FIELD_LIMITS.wsDesc);
  const safeIndustry = sanitizeStr(input.industry, FIELD_LIMITS.industry);
  const displayName = sanitizeStr(user.displayName || 'Workspace Owner', FIELD_LIMITS.displayName) || 'Workspace Owner';

  try {
    // Step 1: Create workspace root
    await setDoc(doc(db, 'workspaces', workspaceId), {
      workspaceId,
      name: safeName,
      description: safeDesc,
      industry: safeIndustry,
      ownerId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}`);
  }

  try {
    // Step 2: Create owner membership record (rule verifies workspace.ownerId == uid)
    await setDoc(doc(db, 'workspaces', workspaceId, 'members', user.uid), {
      memberId: user.uid,
      workspaceId,
      userId: user.uid,
      displayName,
      photoURL: sanitizeUrl(user.photoURL || ''),
      role: 'owner',
      title: sanitizeStr(input.title || 'Workspace Owner', FIELD_LIMITS.title),
      department: 'Leadership',
      weeklyCapacityHours: 40,
      status: 'active',
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/members/${user.uid}`);
  }

  try {
    // Step 3: Index workspace under user memberships & record creation activity
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', user.uid, 'memberships', workspaceId), {
      workspaceId,
      workspaceName: safeName,
      role: 'owner',
      joinedAt: serverTimestamp(),
    });
    const actId = createSafeId('act');
    batch.set(doc(db, 'workspaces', workspaceId, 'activities', actId), {
      activityId: actId,
      workspaceId,
      projectId: '',
      actorId: user.uid,
      actorName: displayName,
      action: 'created workspace',
      targetType: 'workspace',
      targetTitle: safeName,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return workspaceId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/memberships/${workspaceId}`);
  }
}

export async function updateWorkspaceDetails(
  workspaceId: string,
  user: User,
  input: { name: string; description: string; industry: string }
): Promise<void> {
  const path = `workspaces/${workspaceId}`;
  const safeName = sanitizeStr(input.name, FIELD_LIMITS.wsName);
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId), {
      name: safeName,
      description: sanitizeStr(input.description, FIELD_LIMITS.wsDesc),
      industry: sanitizeStr(input.industry, FIELD_LIMITS.industry),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', user.uid, 'memberships', workspaceId), {
      workspaceName: safeName,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function logActivity(
  workspaceId: string,
  actor: { uid: string; name: string },
  projectId: string,
  action: string,
  targetType: TargetType,
  targetTitle: string
): Promise<void> {
  const activityId = createSafeId('act');
  const path = `workspaces/${workspaceId}/activities/${activityId}`;
  try {
    await setDoc(doc(db, 'workspaces', workspaceId, 'activities', activityId), {
      activityId,
      workspaceId,
      projectId: sanitizeStr(projectId, FIELD_LIMITS.id),
      actorId: actor.uid,
      actorName: sanitizeStr(actor.name, FIELD_LIMITS.displayName),
      action: sanitizeStr(action, FIELD_LIMITS.activityAction),
      targetType,
      targetTitle: sanitizeStr(targetTitle, FIELD_LIMITS.activityTarget),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function pushNotification(
  workspaceId: string,
  input: {
    recipientId: string;
    actorName: string;
    title: string;
    message: string;
    type: NotificationType;
    linkView: string;
  }
): Promise<void> {
  const notificationId = createSafeId('ntf');
  const path = `workspaces/${workspaceId}/notifications/${notificationId}`;
  try {
    await setDoc(doc(db, 'workspaces', workspaceId, 'notifications', notificationId), {
      notificationId,
      workspaceId,
      recipientId: input.recipientId,
      actorName: sanitizeStr(input.actorName, FIELD_LIMITS.displayName),
      title: sanitizeStr(input.title, FIELD_LIMITS.notifTitle),
      message: sanitizeStr(input.message, FIELD_LIMITS.notifMessage),
      type: input.type,
      read: false,
      linkView: sanitizeStr(input.linkView, 60),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markNotificationRead(workspaceId: string, notificationId: string): Promise<void> {
  const path = `workspaces/${workspaceId}/notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId, 'notifications', notificationId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsRead(workspaceId: string, notificationIds: string[]): Promise<void> {
  if (notificationIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    notificationIds.slice(0, 40).forEach((id) => {
      batch.update(doc(db, 'workspaces', workspaceId, 'notifications', id), {
        read: true,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}/notifications`);
  }
}

// ---- Team Members & Invites ----
export async function addRosterMember(
  workspaceId: string,
  actor: { uid: string; name: string },
  input: {
    displayName: string;
    role: Exclude<Role, 'owner'>;
    title: string;
    department: string;
    weeklyCapacityHours: number;
    photoURL?: string;
  }
): Promise<string> {
  const memberId = createSafeId('roster');
  const path = `workspaces/${workspaceId}/members/${memberId}`;
  try {
    await setDoc(doc(db, 'workspaces', workspaceId, 'members', memberId), {
      memberId,
      workspaceId,
      userId: memberId,
      displayName: sanitizeStr(input.displayName, FIELD_LIMITS.displayName),
      photoURL: sanitizeUrl(input.photoURL || ''),
      role: input.role,
      title: sanitizeStr(input.title, FIELD_LIMITS.title),
      department: sanitizeStr(input.department, FIELD_LIMITS.department),
      weeklyCapacityHours: Math.max(0, Math.min(80, Number(input.weeklyCapacityHours) || 40)),
      status: 'active',
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(workspaceId, actor, '', 'added team member', 'member', input.displayName);
    return memberId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMemberRoleAndProfile(
  workspaceId: string,
  memberId: string,
  updates: {
    role?: Exclude<Role, 'owner'>;
    title?: string;
    department?: string;
    weeklyCapacityHours?: number;
    displayName?: string;
  }
): Promise<void> {
  const path = `workspaces/${workspaceId}/members/${memberId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.role) payload.role = updates.role;
  if (updates.title !== undefined) payload.title = sanitizeStr(updates.title, FIELD_LIMITS.title);
  if (updates.department !== undefined) payload.department = sanitizeStr(updates.department, FIELD_LIMITS.department);
  if (updates.weeklyCapacityHours !== undefined) {
    payload.weeklyCapacityHours = Math.max(0, Math.min(80, Number(updates.weeklyCapacityHours) || 40));
  }
  if (updates.displayName !== undefined) {
    payload.displayName = sanitizeStr(updates.displayName, FIELD_LIMITS.displayName);
  }
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId, 'members', memberId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeWorkspaceMember(workspaceId: string, memberId: string): Promise<void> {
  const path = `workspaces/${workspaceId}/members/${memberId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'members', memberId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createWorkspaceInvite(
  workspaceId: string,
  actor: { uid: string; name: string },
  input: { email: string; role: Exclude<Role, 'owner'> }
): Promise<string> {
  const inviteId = createSafeId('inv');
  const path = `workspaces/${workspaceId}/invites/${inviteId}`;
  try {
    await setDoc(doc(db, 'workspaces', workspaceId, 'invites', inviteId), {
      inviteId,
      workspaceId,
      email: sanitizeStr(input.email.toLowerCase(), FIELD_LIMITS.email),
      role: input.role,
      invitedBy: actor.uid,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(workspaceId, actor, '', `invited ${input.role}`, 'member', 'Pending invitation');
    return inviteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function revokeWorkspaceInvite(workspaceId: string, inviteId: string): Promise<void> {
  const path = `workspaces/${workspaceId}/invites/${inviteId}`;
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId, 'invites', inviteId), {
      status: 'revoked',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---- Projects ----
export async function createProject(
  workspaceId: string,
  actor: { uid: string; name: string },
  input: {
    name: string;
    code: string;
    description: string;
    status: ProjectStatus;
    health: ProjectHealth;
    clientName: string;
    clientVisible: boolean;
    startDate: string;
    dueDate: string;
    budgetHours: number;
  }
): Promise<string> {
  const projectId = createSafeId('prj');
  const safeName = sanitizeStr(input.name, FIELD_LIMITS.projectName);
  const path = `workspaces/${workspaceId}/projects/${projectId}`;
  try {
    await setDoc(doc(db, 'workspaces', workspaceId, 'projects', projectId), {
      projectId,
      workspaceId,
      name: safeName,
      code: sanitizeProjectCode(input.code),
      description: sanitizeStr(input.description, FIELD_LIMITS.projectDesc),
      status: input.status,
      health: input.health,
      clientName: sanitizeStr(input.clientName, FIELD_LIMITS.clientName),
      clientVisible: Boolean(input.clientVisible),
      ownerId: actor.uid,
      ownerName: sanitizeStr(actor.name, FIELD_LIMITS.displayName),
      startDate: input.startDate || todayIso(),
      dueDate: input.dueDate || todayIso(30),
      budgetHours: Math.max(0, Math.min(100000, Number(input.budgetHours) || 0)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(workspaceId, actor, projectId, 'created project', 'project', safeName);
    await pushNotification(workspaceId, {
      recipientId: actor.uid,
      actorName: actor.name,
      title: 'Project launched',
      message: `${safeName} is ready for task planning and milestones.`,
      type: 'project',
      linkView: 'projects',
    });
    return projectId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProject(
  workspaceId: string,
  projectId: string,
  updates: Partial<{
    name: string;
    code: string;
    description: string;
    status: ProjectStatus;
    health: ProjectHealth;
    clientName: string;
    clientVisible: boolean;
    startDate: string;
    dueDate: string;
    budgetHours: number;
    ownerId: string;
    ownerName: string;
  }>
): Promise<void> {
  const path = `workspaces/${workspaceId}/projects/${projectId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.name !== undefined) payload.name = sanitizeStr(updates.name, FIELD_LIMITS.projectName);
  if (updates.code !== undefined) payload.code = sanitizeProjectCode(updates.code);
  if (updates.description !== undefined) payload.description = sanitizeStr(updates.description, FIELD_LIMITS.projectDesc);
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.health !== undefined) payload.health = updates.health;
  if (updates.clientName !== undefined) payload.clientName = sanitizeStr(updates.clientName, FIELD_LIMITS.clientName);
  if (updates.clientVisible !== undefined) payload.clientVisible = Boolean(updates.clientVisible);
  if (updates.startDate !== undefined) payload.startDate = updates.startDate;
  if (updates.dueDate !== undefined) payload.dueDate = updates.dueDate;
  if (updates.budgetHours !== undefined) payload.budgetHours = Math.max(0, Math.min(100000, Number(updates.budgetHours) || 0));
  if (updates.ownerId !== undefined) payload.ownerId = updates.ownerId;
  if (updates.ownerName !== undefined) payload.ownerName = sanitizeStr(updates.ownerName, FIELD_LIMITS.displayName);

  try {
    await updateDoc(doc(db, 'workspaces', workspaceId, 'projects', projectId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProject(workspaceId: string, projectId: string): Promise<void> {
  const path = `workspaces/${workspaceId}/projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Tasks ----
export async function createTask(
  workspaceId: string,
  actor: { uid: string; name: string },
  input: {
    projectId: string;
    projectCode: string;
    taskNumber: number;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    assigneeId: string;
    assigneeName: string;
    startDate: string;
    dueDate: string;
    estimatedHours: number;
    clientVisible: boolean;
    tags: string[];
  }
): Promise<string> {
  const taskId = createSafeId('tsk');
  const code = sanitizeStr(`${sanitizeProjectCode(input.projectCode)}-${input.taskNumber}`, FIELD_LIMITS.taskCode);
  const safeTitle = sanitizeStr(input.title, FIELD_LIMITS.taskTitle);
  const safeTags = input.tags
    .map((t) => sanitizeStr(t, FIELD_LIMITS.tagLen))
    .filter(Boolean)
    .slice(0, FIELD_LIMITS.tagsMax);
  const path = `workspaces/${workspaceId}/tasks/${taskId}`;
  try {
    await setDoc(doc(db, 'workspaces', workspaceId, 'tasks', taskId), {
      taskId,
      workspaceId,
      projectId: input.projectId,
      code,
      title: safeTitle,
      description: sanitizeStr(input.description, FIELD_LIMITS.taskDesc),
      status: input.status,
      priority: input.priority,
      assigneeId: sanitizeStr(input.assigneeId, FIELD_LIMITS.id),
      assigneeName: sanitizeStr(input.assigneeName, FIELD_LIMITS.displayName),
      creatorId: actor.uid,
      startDate: input.startDate || todayIso(),
      dueDate: input.dueDate || todayIso(7),
      estimatedHours: Math.max(0, Math.min(5000, Number(input.estimatedHours) || 0)),
      clientVisible: Boolean(input.clientVisible),
      tags: safeTags,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(workspaceId, actor, input.projectId, `created task ${code}`, 'task', safeTitle);
    return taskId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTask(
  workspaceId: string,
  taskId: string,
  updates: Partial<{
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    assigneeId: string;
    assigneeName: string;
    startDate: string;
    dueDate: string;
    estimatedHours: number;
    clientVisible: boolean;
    tags: string[];
  }>,
  canToggleClientVisible = true
): Promise<void> {
  const path = `workspaces/${workspaceId}/tasks/${taskId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.title !== undefined) payload.title = sanitizeStr(updates.title, FIELD_LIMITS.taskTitle);
  if (updates.description !== undefined) payload.description = sanitizeStr(updates.description, FIELD_LIMITS.taskDesc);
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.priority !== undefined) payload.priority = updates.priority;
  if (updates.assigneeId !== undefined) payload.assigneeId = sanitizeStr(updates.assigneeId, FIELD_LIMITS.id);
  if (updates.assigneeName !== undefined) payload.assigneeName = sanitizeStr(updates.assigneeName, FIELD_LIMITS.displayName);
  if (updates.startDate !== undefined) payload.startDate = updates.startDate;
  if (updates.dueDate !== undefined) payload.dueDate = updates.dueDate;
  if (updates.estimatedHours !== undefined) payload.estimatedHours = Math.max(0, Math.min(5000, Number(updates.estimatedHours) || 0));
  if (updates.clientVisible !== undefined && canToggleClientVisible) payload.clientVisible = Boolean(updates.clientVisible);
  if (updates.tags !== undefined) {
    payload.tags = updates.tags
      .map((t) => sanitizeStr(t, FIELD_LIMITS.tagLen))
      .filter(Boolean)
      .slice(0, FIELD_LIMITS.tagsMax);
  }

  try {
    await updateDoc(doc(db, 'workspaces', workspaceId, 'tasks', taskId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTask(workspaceId: string, taskId: string): Promise<void> {
  const path = `workspaces/${workspaceId}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Milestones ----
export async function createMilestone(
  workspaceId: string,
  actor: { uid: string; name: string },
  input: {
    projectId: string;
    title: string;
    description: string;
    dueDate: string;
    status: MilestoneStatus;
    clientVisible: boolean;
  }
): Promise<string> {
  const milestoneId = createSafeId('ms');
  const safeTitle = sanitizeStr(input.title, FIELD_LIMITS.milestoneTitle);
  const path = `workspaces/${workspaceId}/milestones/${milestoneId}`;
  try {
    await setDoc(doc(db, 'workspaces', workspaceId, 'milestones', milestoneId), {
      milestoneId,
      workspaceId,
      projectId: input.projectId,
      title: safeTitle,
      description: sanitizeStr(input.description, FIELD_LIMITS.milestoneDesc),
      dueDate: input.dueDate || todayIso(14),
      status: input.status,
      clientVisible: Boolean(input.clientVisible),
      ownerId: actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(workspaceId, actor, input.projectId, 'added milestone', 'milestone', safeTitle);
    return milestoneId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMilestone(
  workspaceId: string,
  milestoneId: string,
  updates: Partial<{
    title: string;
    description: string;
    dueDate: string;
    status: MilestoneStatus;
    clientVisible: boolean;
  }>,
  canToggleClientVisible = true
): Promise<void> {
  const path = `workspaces/${workspaceId}/milestones/${milestoneId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.title !== undefined) payload.title = sanitizeStr(updates.title, FIELD_LIMITS.milestoneTitle);
  if (updates.description !== undefined) payload.description = sanitizeStr(updates.description, FIELD_LIMITS.milestoneDesc);
  if (updates.dueDate !== undefined) payload.dueDate = updates.dueDate;
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.clientVisible !== undefined && canToggleClientVisible) payload.clientVisible = Boolean(updates.clientVisible);
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId, 'milestones', milestoneId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMilestone(workspaceId: string, milestoneId: string): Promise<void> {
  const path = `workspaces/${workspaceId}/milestones/${milestoneId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'milestones', milestoneId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Documents ----
export async function createDocument(
  workspaceId: string,
  actor: { uid: string; name: string },
  input: {
    projectId: string;
    title: string;
    category: DocCategory;
    content: string;
    externalUrl: string;
    clientVisible: boolean;
  }
): Promise<string> {
  const documentId = createSafeId('doc');
  const safeTitle = sanitizeStr(input.title, FIELD_LIMITS.docTitle);
  const path = `workspaces/${workspaceId}/documents/${documentId}`;
  try {
    await setDoc(doc(db, 'workspaces', workspaceId, 'documents', documentId), {
      documentId,
      workspaceId,
      projectId: input.projectId,
      title: safeTitle,
      category: input.category,
      content: sanitizeStr(input.content, FIELD_LIMITS.docContent),
      externalUrl: sanitizeUrl(input.externalUrl),
      authorId: actor.uid,
      authorName: sanitizeStr(actor.name, FIELD_LIMITS.displayName),
      clientVisible: Boolean(input.clientVisible),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(workspaceId, actor, input.projectId, 'shared document', 'document', safeTitle);
    return documentId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDocument(
  workspaceId: string,
  documentId: string,
  updates: Partial<{
    title: string;
    category: DocCategory;
    content: string;
    externalUrl: string;
    clientVisible: boolean;
  }>,
  canToggleClientVisible = true
): Promise<void> {
  const path = `workspaces/${workspaceId}/documents/${documentId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.title !== undefined) payload.title = sanitizeStr(updates.title, FIELD_LIMITS.docTitle);
  if (updates.category !== undefined) payload.category = updates.category;
  if (updates.content !== undefined) payload.content = sanitizeStr(updates.content, FIELD_LIMITS.docContent);
  if (updates.externalUrl !== undefined) payload.externalUrl = sanitizeUrl(updates.externalUrl);
  if (updates.clientVisible !== undefined && canToggleClientVisible) payload.clientVisible = Boolean(updates.clientVisible);
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId, 'documents', documentId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDocument(workspaceId: string, documentId: string): Promise<void> {
  const path = `workspaces/${workspaceId}/documents/${documentId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'documents', documentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Messages ----
export async function postMessage(
  workspaceId: string,
  actor: { uid: string; name: string; role: Role },
  input: { projectId: string; taskId?: string; body: string; clientVisible: boolean }
): Promise<string> {
  const messageId = createSafeId('msg');
  const path = `workspaces/${workspaceId}/messages/${messageId}`;
  try {
    await setDoc(doc(db, 'workspaces', workspaceId, 'messages', messageId), {
      messageId,
      workspaceId,
      projectId: input.projectId,
      taskId: sanitizeStr(input.taskId || '', FIELD_LIMITS.id),
      authorId: actor.uid,
      authorName: sanitizeStr(actor.name, FIELD_LIMITS.displayName),
      authorRole: actor.role,
      body: sanitizeStr(input.body, FIELD_LIMITS.messageBody),
      clientVisible: actor.role === 'client' ? true : Boolean(input.clientVisible),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return messageId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMessage(workspaceId: string, messageId: string): Promise<void> {
  const path = `workspaces/${workspaceId}/messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Templates ----
export async function createTemplate(
  workspaceId: string,
  actor: { uid: string; name: string },
  input: {
    name: string;
    category: string;
    description: string;
    defaultDurationDays: number;
    taskTitles: string[];
    milestoneTitles: string[];
  }
): Promise<string> {
  const templateId = createSafeId('tpl');
  const taskTitles = input.taskTitles.map((t) => sanitizeStr(t, 160)).filter(Boolean).slice(0, FIELD_LIMITS.templateTasksMax);
  const milestoneTitles = input.milestoneTitles.map((t) => sanitizeStr(t, 160)).filter(Boolean).slice(0, FIELD_LIMITS.templateMilestonesMax);
  const path = `workspaces/${workspaceId}/templates/${templateId}`;
  try {
    await setDoc(doc(db, 'workspaces', workspaceId, 'templates', templateId), {
      templateId,
      workspaceId,
      name: sanitizeStr(input.name, FIELD_LIMITS.templateName),
      category: sanitizeStr(input.category, FIELD_LIMITS.templateCategory),
      description: sanitizeStr(input.description, FIELD_LIMITS.templateDesc),
      defaultDurationDays: Math.max(1, Math.min(730, Number(input.defaultDurationDays) || 30)),
      taskCount: taskTitles.length,
      milestoneCount: milestoneTitles.length,
      taskTitles,
      milestoneTitles,
      creatorId: actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(workspaceId, actor, '', 'created template', 'template', input.name);
    return templateId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTemplate(workspaceId: string, templateId: string): Promise<void> {
  const path = `workspaces/${workspaceId}/templates/${templateId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'templates', templateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createProjectFromTemplate(
  workspaceId: string,
  actor: { uid: string; name: string },
  template: ProjectTemplate,
  input: { name: string; code: string; clientName: string; clientVisible: boolean; startDate: string }
): Promise<string> {
  const projectId = createSafeId('prj');
  const code = sanitizeProjectCode(input.code);
  const start = input.startDate || todayIso();
  const baseDate = new Date(start + 'T12:00:00');
  const addDays = (days: number) => {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const due = addDays(template.defaultDurationDays);
  const safeName = sanitizeStr(input.name, FIELD_LIMITS.projectName);

  try {
    // Commit parent project document first so child task/milestone rules pass plain exists()
    await setDoc(doc(db, 'workspaces', workspaceId, 'projects', projectId), {
      projectId,
      workspaceId,
      name: safeName,
      code,
      description: sanitizeStr(template.description, FIELD_LIMITS.projectDesc),
      status: 'active',
      health: 'on_track',
      clientName: sanitizeStr(input.clientName, FIELD_LIMITS.clientName),
      clientVisible: Boolean(input.clientVisible),
      ownerId: actor.uid,
      ownerName: sanitizeStr(actor.name, FIELD_LIMITS.displayName),
      startDate: start,
      dueDate: due,
      budgetHours: Math.max(40, template.taskTitles.length * 10),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const batch = writeBatch(db);

    const stepDays = Math.max(2, Math.floor(template.defaultDurationDays / Math.max(1, template.taskTitles.length)));
    template.taskTitles.forEach((title, idx) => {
      const taskId = createSafeId('tsk');
      batch.set(doc(db, 'workspaces', workspaceId, 'tasks', taskId), {
        taskId,
        workspaceId,
        projectId,
        code: `${code}-${idx + 1}`,
        title: sanitizeStr(title, FIELD_LIMITS.taskTitle),
        description: `Created from template "${template.name}".`,
        status: idx === 0 ? 'in_progress' : 'todo',
        priority: idx < 2 ? 'high' : 'medium',
        assigneeId: actor.uid,
        assigneeName: sanitizeStr(actor.name, FIELD_LIMITS.displayName),
        creatorId: actor.uid,
        startDate: addDays(idx * stepDays),
        dueDate: addDays(Math.min(template.defaultDurationDays, (idx + 1) * stepDays + 1)),
        estimatedHours: 8,
        clientVisible: Boolean(input.clientVisible),
        tags: [sanitizeStr(template.category, 40)],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const msStep = Math.max(5, Math.floor(template.defaultDurationDays / Math.max(1, template.milestoneTitles.length)));
    template.milestoneTitles.forEach((title, idx) => {
      const msId = createSafeId('ms');
      batch.set(doc(db, 'workspaces', workspaceId, 'milestones', msId), {
        milestoneId: msId,
        workspaceId,
        projectId,
        title: sanitizeStr(title, FIELD_LIMITS.milestoneTitle),
        description: `Key phase gate from "${template.name}" blueprint.`,
        dueDate: addDays(Math.min(template.defaultDurationDays, (idx + 1) * msStep)),
        status: idx === 0 ? 'in_progress' : 'planned',
        clientVisible: Boolean(input.clientVisible),
        ownerId: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const actId = createSafeId('act');
    batch.set(doc(db, 'workspaces', workspaceId, 'activities', actId), {
      activityId: actId,
      workspaceId,
      projectId,
      actorId: actor.uid,
      actorName: sanitizeStr(actor.name, FIELD_LIMITS.displayName),
      action: `launched from ${template.name}`,
      targetType: 'project',
      targetTitle: safeName,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return projectId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${workspaceId}/projects/${projectId}`);
  }
}

// ---- Explicit One-Click Sample Workspace Setup (User-Initiated Only) ----
export async function createSampleWorkspace(user: User): Promise<string> {
  const workspaceId = createSafeId('ws');
  const displayName = sanitizeStr(user.displayName || 'Alex Patel', FIELD_LIMITS.displayName) || 'Alex Patel';

  // Step 1: Create workspace root
  try {
    await setDoc(doc(db, 'workspaces', workspaceId), {
      workspaceId,
      name: 'Northstar Digital',
      description: 'Centralized operations hub for client launches, product engineering, and brand engagements.',
      industry: 'Digital Agency',
      ownerId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}`);
  }

  // Step 2: Create owner membership record (rule verifies workspace.ownerId == uid)
  try {
    await setDoc(doc(db, 'workspaces', workspaceId, 'members', user.uid), {
      memberId: user.uid,
      workspaceId,
      userId: user.uid,
      displayName,
      photoURL: sanitizeUrl(user.photoURL || GENERATED_ASSETS.avatarAlex),
      role: 'owner',
      title: 'Workspace Director',
      department: 'Operations',
      weeklyCapacityHours: 40,
      status: 'active',
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/members/${user.uid}`);
  }

  // Step 3: Index workspace membership for the user
  try {
    await setDoc(doc(db, 'users', user.uid, 'memberships', workspaceId), {
      workspaceId,
      workspaceName: 'Northstar Digital',
      role: 'owner',
      joinedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/memberships/${workspaceId}`);
  }

  // Second atomic batch: realistic team roster, projects, tasks, milestones, docs, templates
  try {
    const seedBatch = writeBatch(db);
    const mayaId = 'roster_maya_lin';
    const liamId = 'roster_liam_hart';
    const elenaId = 'roster_elena_ruiz';

    const rosterMembers: Omit<WorkspaceMember, 'joinedAt' | 'updatedAt'>[] = [
      {
        memberId: mayaId,
        workspaceId,
        userId: mayaId,
        displayName: 'Maya Lin',
        photoURL: GENERATED_ASSETS.avatarMaya,
        role: 'manager',
        title: 'Engineering Lead',
        department: 'Engineering',
        weeklyCapacityHours: 40,
        status: 'active',
      },
      {
        memberId: liamId,
        workspaceId,
        userId: liamId,
        displayName: 'Liam Hart',
        photoURL: GENERATED_ASSETS.avatarLiam,
        role: 'member',
        title: 'Principal Designer',
        department: 'Design',
        weeklyCapacityHours: 36,
        status: 'active',
      },
      {
        memberId: elenaId,
        workspaceId,
        userId: elenaId,
        displayName: 'Elena Ruiz',
        photoURL: GENERATED_ASSETS.avatarElena,
        role: 'client',
        title: 'VP of Operations',
        department: 'Meridian Logistics',
        weeklyCapacityHours: 0,
        status: 'active',
      },
    ];
    rosterMembers.forEach((m) => {
      seedBatch.set(doc(db, 'workspaces', workspaceId, 'members', m.memberId), {
        ...m,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const p1Id = 'prj_meridian_portal';
    const p2Id = 'prj_atlas_mobile';
    const p3Id = 'prj_q1_ops_audit';

    const projects: Omit<Project, 'createdAt' | 'updatedAt'>[] = [
      {
        projectId: p1Id,
        workspaceId,
        name: 'Meridian Client Portal',
        code: 'MRD',
        description: 'Self-service shipment tracking, invoice approval, and real-time SLA reporting portal for Meridian enterprise accounts.',
        status: 'active',
        health: 'on_track',
        clientName: 'Meridian Logistics',
        clientVisible: true,
        ownerId: user.uid,
        ownerName: displayName,
        startDate: todayIso(-12),
        dueDate: todayIso(24),
        budgetHours: 160,
      },
      {
        projectId: p2Id,
        workspaceId,
        name: 'Atlas Web Platform v2',
        code: 'ATL',
        description: 'Architecture refresh, billing workflow automation, and executive analytics dashboard rollout for internal operations.',
        status: 'active',
        health: 'at_risk',
        clientName: 'Internal Product',
        clientVisible: false,
        ownerId: user.uid,
        ownerName: displayName,
        startDate: todayIso(-18),
        dueDate: todayIso(16),
        budgetHours: 220,
      },
      {
        projectId: p3Id,
        workspaceId,
        name: 'Helios Brand Redesign',
        code: 'HLS',
        description: 'Visual system overhaul, component documentation, and marketing launch microsite for Helios Energy.',
        status: 'planning',
        health: 'on_track',
        clientName: 'Helios Energy',
        clientVisible: true,
        ownerId: user.uid,
        ownerName: displayName,
        startDate: todayIso(-2),
        dueDate: todayIso(42),
        budgetHours: 110,
      },
    ];
    const projectsBatch = writeBatch(db);
    projects.forEach((p) => {
      projectsBatch.set(doc(db, 'workspaces', workspaceId, 'projects', p.projectId), {
        ...p,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await projectsBatch.commit();

    const tasks: Omit<Task, 'createdAt' | 'updatedAt'>[] = [
      {
        taskId: 'tsk_mrd_1',
        workspaceId,
        projectId: p1Id,
        code: 'MRD-1',
        title: 'Finalize shipment status API schema',
        description: 'Align carrier webhook events with customer-facing milestone statuses and SLA alerts.',
        status: 'done',
        priority: 'high',
        assigneeId: mayaId,
        assigneeName: 'Maya Lin',
        creatorId: user.uid,
        startDate: todayIso(-12),
        dueDate: todayIso(-5),
        estimatedHours: 14,
        clientVisible: true,
        tags: ['Backend', 'API'],
      },
      {
        taskId: 'tsk_mrd_2',
        workspaceId,
        projectId: p1Id,
        code: 'MRD-2',
        title: 'Interactive delivery timeline wireframes',
        description: 'Design compact multi-stop route timeline with exception badges and document download panel.',
        status: 'in_review',
        priority: 'high',
        assigneeId: liamId,
        assigneeName: 'Liam Hart',
        creatorId: user.uid,
        startDate: todayIso(-7),
        dueDate: todayIso(2),
        estimatedHours: 18,
        clientVisible: true,
        tags: ['Design', 'UX'],
      },
      {
        taskId: 'tsk_mrd_3',
        workspaceId,
        projectId: p1Id,
        code: 'MRD-3',
        title: 'Role-based invoice approval workflow',
        description: 'Implement finance approver queue with audit trail timestamps and PDF receipt preview links.',
        status: 'in_progress',
        priority: 'medium',
        assigneeId: mayaId,
        assigneeName: 'Maya Lin',
        creatorId: user.uid,
        startDate: todayIso(-3),
        dueDate: todayIso(9),
        estimatedHours: 22,
        clientVisible: true,
        tags: ['Frontend', 'Security'],
      },
      {
        taskId: 'tsk_mrd_4',
        workspaceId,
        projectId: p1Id,
        code: 'MRD-4',
        title: 'Client UAT walkthrough and sign-off',
        description: 'Schedule staging demo with Meridian operations leads and record acceptance feedback.',
        status: 'todo',
        priority: 'medium',
        assigneeId: user.uid,
        assigneeName: displayName,
        creatorId: user.uid,
        startDate: todayIso(12),
        dueDate: todayIso(20),
        estimatedHours: 8,
        clientVisible: true,
        tags: ['Client', 'QA'],
      },
      {
        taskId: 'tsk_atl_1',
        workspaceId,
        projectId: p2Id,
        code: 'ATL-1',
        title: 'Optimize cohort retention query index',
        description: 'Reduce dashboard load time under 400ms across 12-month enterprise accounts.',
        status: 'in_progress',
        priority: 'urgent',
        assigneeId: mayaId,
        assigneeName: 'Maya Lin',
        creatorId: user.uid,
        startDate: todayIso(-10),
        dueDate: todayIso(-1),
        estimatedHours: 16,
        clientVisible: false,
        tags: ['Performance'],
      },
      {
        taskId: 'tsk_atl_2',
        workspaceId,
        projectId: p2Id,
        code: 'ATL-2',
        title: 'Design billing seat upgrade drawer',
        description: 'Clarify prorated charges, annual billing toggle, and confirmation states.',
        status: 'in_review',
        priority: 'high',
        assigneeId: liamId,
        assigneeName: 'Liam Hart',
        creatorId: user.uid,
        startDate: todayIso(-6),
        dueDate: todayIso(3),
        estimatedHours: 12,
        clientVisible: false,
        tags: ['Design', 'Billing'],
      },
      {
        taskId: 'tsk_atl_3',
        workspaceId,
        projectId: p2Id,
        code: 'ATL-3',
        title: 'Migrate legacy webhook retry queue',
        description: 'Move outbound notifications to exponential backoff queue with dead-letter visibility.',
        status: 'todo',
        priority: 'high',
        assigneeId: user.uid,
        assigneeName: displayName,
        creatorId: user.uid,
        startDate: todayIso(2),
        dueDate: todayIso(11),
        estimatedHours: 14,
        clientVisible: false,
        tags: ['Infrastructure'],
      },
      {
        taskId: 'tsk_hls_1',
        workspaceId,
        projectId: p3Id,
        code: 'HLS-1',
        title: 'Discovery workshop and typography audit',
        description: 'Compile stakeholder goals, brand benchmarks, and accessible type scale recommendations.',
        status: 'in_progress',
        priority: 'medium',
        assigneeId: liamId,
        assigneeName: 'Liam Hart',
        creatorId: user.uid,
        startDate: todayIso(-2),
        dueDate: todayIso(8),
        estimatedHours: 12,
        clientVisible: true,
        tags: ['Brand', 'Strategy'],
      },
    ];
    tasks.forEach((t) => {
      seedBatch.set(doc(db, 'workspaces', workspaceId, 'tasks', t.taskId), {
        ...t,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const milestones: Omit<Milestone, 'createdAt' | 'updatedAt'>[] = [
      {
        milestoneId: 'ms_mrd_1',
        workspaceId,
        projectId: p1Id,
        title: 'Design System Sign-off',
        description: 'Stakeholder approval on shipment tracking UX and reporting tables.',
        dueDate: todayIso(4),
        status: 'in_progress',
        clientVisible: true,
        ownerId: user.uid,
      },
      {
        milestoneId: 'ms_mrd_2',
        workspaceId,
        projectId: p1Id,
        title: 'Production Beta Release',
        description: 'Limited rollout to 15 Meridian logistics coordinators for live feedback.',
        dueDate: todayIso(22),
        status: 'planned',
        clientVisible: true,
        ownerId: user.uid,
      },
      {
        milestoneId: 'ms_atl_1',
        workspaceId,
        projectId: p2Id,
        title: 'Performance SLA Benchmark',
        description: 'All executive reporting views loading reliably under 500ms p95.',
        dueDate: todayIso(6),
        status: 'delayed',
        clientVisible: false,
        ownerId: user.uid,
      },
      {
        milestoneId: 'ms_hls_1',
        workspaceId,
        projectId: p3Id,
        title: 'Brand Direction Presentation',
        description: 'Present two visual identity directions to Helios executive committee.',
        dueDate: todayIso(15),
        status: 'planned',
        clientVisible: true,
        ownerId: user.uid,
      },
    ];
    milestones.forEach((ms) => {
      seedBatch.set(doc(db, 'workspaces', workspaceId, 'milestones', ms.milestoneId), {
        ...ms,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const docs: Omit<ProjectDocument, 'createdAt' | 'updatedAt'>[] = [
      {
        documentId: 'doc_mrd_brief',
        workspaceId,
        projectId: p1Id,
        title: 'Meridian Portal Architecture Brief',
        category: 'brief',
        content:
          'Objective\nDeliver a unified customer portal eliminating manual status emails for freight accounts.\n\nScope Highlights\n- Real-time milestone tracking across air, sea, and ground legs\n- Role-restricted invoice approvals and downloadable statements\n- Automated SLA warning escalation to assigned account managers',
        externalUrl: '',
        authorId: user.uid,
        authorName: displayName,
        clientVisible: true,
      },
      {
        documentId: 'doc_atl_notes',
        workspaceId,
        projectId: p2Id,
        title: 'Weekly Engineering Sync Notes',
        category: 'meeting_notes',
        content:
          'Attendees: Alex, Maya, Liam\n\nDecisions\n- Prioritize cohort query optimization ahead of seat billing release.\n- Freeze schema migrations during final staging UAT week.',
        externalUrl: '',
        authorId: user.uid,
        authorName: displayName,
        clientVisible: false,
      },
    ];
    docs.forEach((d) => {
      seedBatch.set(doc(db, 'workspaces', workspaceId, 'documents', d.documentId), {
        ...d,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const templates: Omit<ProjectTemplate, 'createdAt' | 'updatedAt'>[] = [
      {
        templateId: 'tpl_client_web',
        workspaceId,
        name: 'Client Portal Delivery',
        category: 'Agency',
        description: 'Structured 6-week engagement covering discovery, UX architecture, implementation, client UAT, and launch.',
        defaultDurationDays: 42,
        taskCount: 6,
        milestoneCount: 3,
        taskTitles: [
          'Kickoff workshop & scope alignment',
          'Information architecture & wireframes',
          'Design system & interactive prototype',
          'Core frontend & API integration',
          'Client UAT feedback cycle',
          'Production cutover & handoff guide',
        ],
        milestoneTitles: ['Discovery Approved', 'Staging Ready', 'Go-Live Launch'],
        creatorId: user.uid,
      },
      {
        templateId: 'tpl_product_launch',
        workspaceId,
        name: 'SaaS Product Launch',
        category: 'Product',
        description: 'Cross-functional release playbook syncing engineering readiness, documentation, enablement, and launch comms.',
        defaultDurationDays: 28,
        taskCount: 5,
        milestoneCount: 2,
        taskTitles: [
          'Finalize release checklist & metrics',
          'QA regression & security sweep',
          'Publish customer help center guides',
          'Prepare launch announcement & notes',
          'Post-launch telemetry & feedback review',
        ],
        milestoneTitles: ['Code Freeze', 'General Availability'],
        creatorId: user.uid,
      },
    ];
    templates.forEach((tpl) => {
      seedBatch.set(doc(db, 'workspaces', workspaceId, 'templates', tpl.templateId), {
        ...tpl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    seedBatch.set(doc(db, 'workspaces', workspaceId, 'messages', 'msg_mrd_welcome'), {
      messageId: 'msg_mrd_welcome',
      workspaceId,
      projectId: p1Id,
      taskId: '',
      authorId: user.uid,
      authorName: displayName,
      authorRole: 'owner',
      body: 'Welcome to the Meridian Client Portal workspace. Wireframe revisions are queued for review ahead of Friday sign-off.',
      clientVisible: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    seedBatch.set(doc(db, 'workspaces', workspaceId, 'notifications', 'ntf_welcome'), {
      notificationId: 'ntf_welcome',
      workspaceId,
      recipientId: user.uid,
      actorName: 'WorkSphere',
      title: 'Workspace ready',
      message: 'Northstar Digital is configured with active projects, milestones, templates, and team capacity data.',
      type: 'project',
      read: false,
      linkView: 'dashboard',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    seedBatch.set(doc(db, 'workspaces', workspaceId, 'activities', 'act_init'), {
      activityId: 'act_init',
      workspaceId,
      projectId: p1Id,
      actorId: user.uid,
      actorName: displayName,
      action: 'initialized workspace',
      targetType: 'workspace',
      targetTitle: 'Northstar Digital',
      createdAt: serverTimestamp(),
    });

    await seedBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${workspaceId}/seed`);
  }

  return workspaceId;
}

// ---- CSV Export ----
export function exportTasksCsv(workspaceName: string, projects: Project[], tasks: Task[]): void {
  const projectMap = new Map(projects.map((p) => [p.projectId, p.name]));
  const escapeCsv = (value: string | number | boolean) => {
    const str = String(value);
    return `"${str.replace(/"/g, '""')}"`;
  };
  const headers = ['Code', 'Title', 'Project', 'Status', 'Priority', 'Assignee', 'Start Date', 'Due Date', 'Est. Hours', 'Client Visible'];
  const rows = tasks.map((t) =>
    [
      t.code,
      t.title,
      projectMap.get(t.projectId) || 'Unknown',
      t.status,
      t.priority,
      t.assigneeName || 'Unassigned',
      t.startDate,
      t.dueDate,
      t.estimatedHours,
      t.clientVisible ? 'Yes' : 'No',
    ]
      .map(escapeCsv)
      .join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${workspaceName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-tasks-report.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export type { WorkspaceInvite };
