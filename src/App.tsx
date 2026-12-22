import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  addRosterMember,
  createDocument,
  createMilestone,
  createProject,
  createProjectFromTemplate,
  createSampleWorkspace,
  createTask,
  createTemplate,
  createWorkspace,
  createWorkspaceInvite,
  deleteDocument,
  deleteMessage,
  deleteMilestone,
  deleteProject,
  deleteTask,
  deleteTemplate,
  ensureUserProfile,
  fetchUserWorkspaceLinks,
  fetchWorkspace,
  logActivity,
  markAllNotificationsRead,
  markNotificationRead,
  postMessage,
  removeWorkspaceMember,
  revokeWorkspaceInvite,
  updateMemberRoleAndProfile,
  updateMilestone,
  updateProject,
  updateTask,
  updateUserThemePreference,
  updateWorkspaceDetails,
} from './services/workspaceService';
import {
  canManageAdmin,
  canManageProjects,
  type Activity,
  type Milestone,
  type MilestoneStatus,
  type NavView,
  type NotificationItem,
  type Project,
  type ProjectDocument,
  type ProjectTemplate,
  type Role,
  type Task,
  type TaskStatus,
  type UserWorkspaceLink,
  type Workspace,
  type WorkspaceInvite,
  type WorkspaceMember,
} from './types';
import { SignInView } from './components/SignInView';
import { OnboardingView } from './components/OnboardingView';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { ProjectsDirectoryView } from './components/ProjectsDirectoryView';
import { ProjectDetailView } from './components/ProjectDetailView';
import { MyTasksView } from './components/MyTasksView';
import { WorkloadView } from './components/WorkloadView';
import { ReportsView } from './components/ReportsView';
import { TemplatesView } from './components/TemplatesView';
import { TeamAccessView } from './components/TeamAccessView';
import { ActivityView } from './components/ActivityView';
import { TaskDrawer } from './components/TaskDrawer';
import {
  AddRosterMemberModal,
  InviteMemberModal,
  NewDocumentModal,
  NewMilestoneModal,
  NewProjectModal,
  NewTaskModal,
  NewTemplateModal,
  NewWorkspaceModal,
} from './components/Modals';

type ModalState =
  | { type: 'none' }
  | { type: 'new_workspace' }
  | { type: 'new_project'; template?: ProjectTemplate | null }
  | { type: 'new_task'; defaultStatus?: TaskStatus; defaultDueDate?: string }
  | { type: 'new_milestone' }
  | { type: 'new_document' }
  | { type: 'new_template' }
  | { type: 'add_roster' }
  | { type: 'invite' };

function WorkspaceSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-7 w-52 bg-slate-200 dark:bg-slate-800 rounded-md" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 h-72 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl" />
        <div className="lg:col-span-5 h-72 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl" />
      </div>
    </div>
  );
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = window.localStorage.getItem('worksphere_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  // Workspace selection state
  const [wsLoading, setWsLoading] = useState(false);
  const [workspaceLinks, setWorkspaceLinks] = useState<UserWorkspaceLink[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace | null>(null);
  const [dataReady, setDataReady] = useState(false);

  // Live workspace collections
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [invites, setInvites] = useState<WorkspaceInvite[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [templates, setTemplates] = useState<ProjectTemplate[]>([]);

  // Navigation & UI state
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [clientPreview, setClientPreview] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modal, setModal] = useState<ModalState>({ type: 'none' });
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3000);
  }, []);

  // Sync Tailwind v4 dark class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem('worksphere_theme', theme);
  }, [theme]);

  // Subscribe to Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setWsLoading(true);
        try {
          await ensureUserProfile(nextUser, theme);
          const links = await fetchUserWorkspaceLinks(nextUser.uid);
          setWorkspaceLinks(links);
          if (links.length > 0) {
            const savedWs = window.localStorage.getItem('worksphere_active_ws');
            const chosen = links.find((l) => l.workspaceId === savedWs) || links[0];
            setActiveWorkspaceId(chosen.workspaceId);
          } else {
            setActiveWorkspaceId(null);
            setActiveWorkspace(null);
          }
        } catch (err) {
          console.error(err);
        } finally {
          setWsLoading(false);
        }
      } else {
        setWorkspaceLinks([]);
        setActiveWorkspaceId(null);
        setActiveWorkspace(null);
        setMembers([]);
        setProjects([]);
        setTasks([]);
        setMilestones([]);
        setDocuments([]);
        setActivities([]);
        setNotifications([]);
        setTemplates([]);
        setInvites([]);
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch active workspace root doc & persist choice
  useEffect(() => {
    if (!authReady || !user || !activeWorkspaceId) return;
    window.localStorage.setItem('worksphere_active_ws', activeWorkspaceId);
    setDataReady(false);
    let cancelled = false;
    fetchWorkspace(activeWorkspaceId)
      .then((ws) => {
        if (!cancelled) setActiveWorkspace(ws);
      })
      .catch((err) => console.error(err));
    return () => {
      cancelled = true;
    };
  }, [authReady, user, activeWorkspaceId]);

  const currentRole: Role = useMemo(() => {
    if (!user) return 'member';
    const me = members.find((m) => m.memberId === user.uid);
    if (me) return me.role;
    const link = workspaceLinks.find((l) => l.workspaceId === activeWorkspaceId);
    return link?.role || 'member';
  }, [user, members, workspaceLinks, activeWorkspaceId]);

  const isClientMode = currentRole === 'client' || clientPreview;
  const actor = useMemo(
    () => ({
      uid: user?.uid || '',
      name: user?.displayName || 'Workspace Member',
      role: currentRole,
    }),
    [user?.uid, user?.displayName, currentRole]
  );

  // Live bounded listeners for active workspace
  useEffect(() => {
    if (!authReady || !user || !activeWorkspaceId) return;

    const uid = user.uid;
    const roleIsClient = currentRole === 'client';
    const unsubs: Array<() => void> = [];
    let settledCount = 0;
    const markSettled = () => {
      settledCount += 1;
      if (settledCount >= 3) setDataReady(true);
    };

    // Members
    unsubs.push(
      onSnapshot(
        query(collection(db, `workspaces/${activeWorkspaceId}/members`), limit(60)),
        (snap) => {
          setMembers(snap.docs.map((d) => d.data() as WorkspaceMember));
          markSettled();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `workspaces/${activeWorkspaceId}/members`)
      )
    );

    // Projects
    unsubs.push(
      onSnapshot(
        query(
          collection(db, `workspaces/${activeWorkspaceId}/projects`),
          ...(roleIsClient ? [where('clientVisible', '==', true)] : []),
          limit(50)
        ),
        (snap) => {
          setProjects(snap.docs.map((d) => d.data() as Project));
          markSettled();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `workspaces/${activeWorkspaceId}/projects`)
      )
    );

    // Tasks
    unsubs.push(
      onSnapshot(
        query(
          collection(db, `workspaces/${activeWorkspaceId}/tasks`),
          ...(roleIsClient ? [where('clientVisible', '==', true)] : []),
          limit(150)
        ),
        (snap) => {
          setTasks(snap.docs.map((d) => d.data() as Task));
          markSettled();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `workspaces/${activeWorkspaceId}/tasks`)
      )
    );

    // Milestones
    unsubs.push(
      onSnapshot(
        query(
          collection(db, `workspaces/${activeWorkspaceId}/milestones`),
          ...(roleIsClient ? [where('clientVisible', '==', true)] : []),
          limit(80)
        ),
        (snap) => setMilestones(snap.docs.map((d) => d.data() as Milestone)),
        (err) => handleFirestoreError(err, OperationType.LIST, `workspaces/${activeWorkspaceId}/milestones`)
      )
    );

    // Documents
    unsubs.push(
      onSnapshot(
        query(
          collection(db, `workspaces/${activeWorkspaceId}/documents`),
          ...(roleIsClient ? [where('clientVisible', '==', true)] : []),
          limit(80)
        ),
        (snap) => setDocuments(snap.docs.map((d) => d.data() as ProjectDocument)),
        (err) => handleFirestoreError(err, OperationType.LIST, `workspaces/${activeWorkspaceId}/documents`)
      )
    );

    // Notifications (scoped strictly to current user; sorted client-side to avoid composite index requirement)
    unsubs.push(
      onSnapshot(
        query(
          collection(db, `workspaces/${activeWorkspaceId}/notifications`),
          where('recipientId', '==', uid),
          limit(30)
        ),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as NotificationItem);
          list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
          setNotifications(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `workspaces/${activeWorkspaceId}/notifications`)
      )
    );

    // Internal-only streams
    if (!roleIsClient) {
      unsubs.push(
        onSnapshot(
          query(
            collection(db, `workspaces/${activeWorkspaceId}/activities`),
            orderBy('createdAt', 'desc'),
            limit(40)
          ),
          (snap) => setActivities(snap.docs.map((d) => d.data() as Activity)),
          (err) => handleFirestoreError(err, OperationType.LIST, `workspaces/${activeWorkspaceId}/activities`)
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, `workspaces/${activeWorkspaceId}/templates`), limit(40)),
          (snap) => setTemplates(snap.docs.map((d) => d.data() as ProjectTemplate)),
          (err) => handleFirestoreError(err, OperationType.LIST, `workspaces/${activeWorkspaceId}/templates`)
        )
      );
    }

    // Owner/Admin-only invites (PII emails)
    if (canManageAdmin(currentRole)) {
      unsubs.push(
        onSnapshot(
          query(collection(db, `workspaces/${activeWorkspaceId}/invites`), limit(40)),
          (snap) => setInvites(snap.docs.map((d) => d.data() as WorkspaceInvite)),
          (err) => handleFirestoreError(err, OperationType.LIST, `workspaces/${activeWorkspaceId}/invites`)
        )
      );
    } else {
      setInvites([]);
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, user, activeWorkspaceId, currentRole]);

  // Client Preview filtering (on top of Firestore role enforcement)
  const visibleProjects = useMemo(
    () => (isClientMode ? projects.filter((p) => p.clientVisible) : projects),
    [projects, isClientMode]
  );
  const visibleTasks = useMemo(() => {
    if (!isClientMode) return tasks;
    const sharedIds = new Set(visibleProjects.map((p) => p.projectId));
    return tasks.filter((t) => t.clientVisible && sharedIds.has(t.projectId));
  }, [tasks, visibleProjects, isClientMode]);
  const visibleMilestones = useMemo(() => {
    if (!isClientMode) return milestones;
    const sharedIds = new Set(visibleProjects.map((p) => p.projectId));
    return milestones.filter((m) => m.clientVisible && sharedIds.has(m.projectId));
  }, [milestones, visibleProjects, isClientMode]);
  const visibleDocuments = useMemo(() => {
    if (!isClientMode) return documents;
    const sharedIds = new Set(visibleProjects.map((p) => p.projectId));
    return documents.filter((d) => d.clientVisible && sharedIds.has(d.projectId));
  }, [documents, visibleProjects, isClientMode]);

  const selectedProject = useMemo(
    () => visibleProjects.find((p) => p.projectId === selectedProjectId) || null,
    [visibleProjects, selectedProjectId]
  );
  const selectedTask = useMemo(
    () => visibleTasks.find((t) => t.taskId === selectedTaskId) || null,
    [visibleTasks, selectedTaskId]
  );

  // Handlers
  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setClientPreview(false);
    setActiveView('dashboard');
  };

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (user) {
      void updateUserThemePreference(user.uid, next).catch(() => undefined);
    }
  };

  const refreshWorkspacesAndSelect = async (newWsId: string) => {
    if (!user) return;
    const links = await fetchUserWorkspaceLinks(user.uid);
    setWorkspaceLinks(links);
    setActiveWorkspaceId(newWsId);
    setActiveView('dashboard');
    setSelectedProjectId(null);
    setSelectedTaskId(null);
    setClientPreview(false);
  };

  const handleCreateBlankWorkspace = async (input: { name: string; description: string; industry: string }) => {
    if (!user) return;
    const wsId = await createWorkspace(user, input);
    await refreshWorkspacesAndSelect(wsId);
    showToast(`Workspace "${input.name}" created.`);
  };

  const handleCreateSampleWorkspace = async () => {
    if (!user) return;
    const wsId = await createSampleWorkspace(user);
    await refreshWorkspacesAndSelect(wsId);
    showToast('Northstar Digital sample workspace ready.');
  };

  const handleToggleTaskDone = async (task: Task) => {
    if (!activeWorkspaceId || isClientMode) return;
    const nextStatus: TaskStatus = task.status === 'done' ? 'in_progress' : 'done';
    await updateTask(activeWorkspaceId, task.taskId, { status: nextStatus }, canManageProjects(currentRole));
    await logActivity(activeWorkspaceId, actor, task.projectId, nextStatus === 'done' ? 'completed task' : 'reopened task', 'task', task.title);
  };

  const handleMoveTaskStatus = async (task: Task, status: TaskStatus) => {
    if (!activeWorkspaceId || isClientMode) return;
    await updateTask(activeWorkspaceId, task.taskId, { status }, canManageProjects(currentRole));
    await logActivity(activeWorkspaceId, actor, task.projectId, `moved to ${status.replace('_', ' ')}`, 'task', task.title);
  };

  // Auth loading state
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F7F9] dark:bg-[#0B1120] text-sm text-slate-500 dark:text-slate-400">
        Loading WorkSphere...
      </div>
    );
  }

  // Unauthenticated -> Sign-In Screen
  if (!user) {
    return <SignInView onSignIn={handleSignIn} errorMessage={authError} />;
  }

  // Loading workspace index
  if (wsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F7F9] dark:bg-[#0B1120] text-sm text-slate-500 dark:text-slate-400">
        Opening your workspaces...
      </div>
    );
  }

  // First-time user with no workspace yet -> Onboarding
  if (!activeWorkspaceId || (!activeWorkspace && workspaceLinks.length === 0)) {
    return (
      <OnboardingView
        user={user}
        onCreateBlank={handleCreateBlankWorkspace}
        onCreateSample={handleCreateSampleWorkspace}
        onSignOut={handleSignOut}
      />
    );
  }

  const wsObj: Workspace = activeWorkspace || {
    workspaceId: activeWorkspaceId,
    name: workspaceLinks.find((l) => l.workspaceId === activeWorkspaceId)?.workspaceName || 'Workspace',
    description: '',
    industry: '',
    ownerId: user.uid,
  };

  const breadcrumb = (() => {
    if (activeView === 'project_detail' && selectedProject) {
      return [wsObj.name, 'Projects', selectedProject.name];
    }
    const labels: Record<NavView, string> = {
      dashboard: 'Dashboard',
      projects: 'Projects',
      project_detail: 'Project',
      my_tasks: isClientMode ? 'Deliverables' : 'My Tasks',
      workload: 'Workload',
      reports: 'Reports',
      templates: 'Templates',
      team: 'Team & Access',
      activity: 'Activity',
    };
    return [wsObj.name, labels[activeView]];
  })();

  const openTasksCount = visibleTasks.filter((t) => t.status !== 'done' && (isClientMode || t.assigneeId === user.uid)).length;
  const primaryActionIsProject = activeView === 'projects' || (activeView === 'dashboard' && visibleProjects.length === 0);

  return (
    <div className="min-h-screen flex bg-[#F6F7F9] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9]">
      <Sidebar
        workspace={wsObj}
        workspaces={workspaceLinks}
        activeView={activeView}
        currentRole={currentRole}
        userDisplayName={user.displayName || 'Workspace Member'}
        userPhotoURL={user.photoURL || ''}
        clientPreview={clientPreview}
        mobileOpen={mobileMenuOpen}
        openTasksCount={openTasksCount}
        onSelectView={(view) => {
          setActiveView(view);
          if (view !== 'project_detail') setSelectedProjectId(null);
        }}
        onSelectWorkspace={(wsId) => {
          setActiveWorkspaceId(wsId);
          setActiveView('dashboard');
          setSelectedProjectId(null);
          setSelectedTaskId(null);
        }}
        onOpenNewWorkspace={() => setModal({ type: 'new_workspace' })}
        onToggleClientPreview={() => {
          setClientPreview((prev) => {
            const next = !prev;
            if (next && ['workload', 'reports', 'templates', 'team', 'activity'].includes(activeView)) {
              setActiveView('dashboard');
            }
            return next;
          });
        }}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSignOut={() => void handleSignOut()}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header
          breadcrumb={breadcrumb}
          searchQuery={searchQuery}
          theme={theme}
          notifications={notifications}
          primaryActionLabel={primaryActionIsProject ? 'New Project' : 'New Task'}
          showPrimaryAction={!isClientMode && (primaryActionIsProject ? canManageProjects(currentRole) : visibleProjects.length > 0)}
          clientPreview={clientPreview}
          onSearchChange={setSearchQuery}
          onToggleTheme={handleToggleTheme}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onPrimaryAction={() =>
            primaryActionIsProject
              ? setModal({ type: 'new_project' })
              : setModal({ type: 'new_task', defaultStatus: 'todo' })
          }
          onMarkNotificationRead={(id) => void markNotificationRead(activeWorkspaceId, id)}
          onMarkAllRead={() =>
            void markAllNotificationsRead(
              activeWorkspaceId,
              notifications.filter((n) => !n.read).map((n) => n.notificationId)
            )
          }
          onNavigateFromNotification={(v) => setActiveView(v)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {!dataReady ? (
            <WorkspaceSkeleton />
          ) : (
            <>
              {activeView === 'dashboard' && (
                <DashboardView
                  projects={visibleProjects}
                  tasks={visibleTasks}
                  milestones={visibleMilestones}
                  activities={activities}
                  members={members}
                  currentUserId={user.uid}
                  isClientMode={isClientMode}
                  onSelectProject={(pId) => {
                    setSelectedProjectId(pId);
                    setActiveView('project_detail');
                  }}
                  onSelectTask={(t) => setSelectedTaskId(t.taskId)}
                  onToggleTaskDone={(t) => void handleToggleTaskDone(t)}
                  onViewAllProjects={() => setActiveView('projects')}
                  onCreateProject={() => setModal({ type: 'new_project' })}
                />
              )}

              {activeView === 'projects' && (
                <ProjectsDirectoryView
                  projects={visibleProjects}
                  tasks={visibleTasks}
                  searchQuery={searchQuery}
                  isClientMode={isClientMode}
                  canCreate={canManageProjects(currentRole)}
                  canDelete={canManageAdmin(currentRole)}
                  onSelectProject={(pId) => {
                    setSelectedProjectId(pId);
                    setActiveView('project_detail');
                  }}
                  onOpenNewProject={() => setModal({ type: 'new_project' })}
                  onOpenTemplates={() => setActiveView('templates')}
                  onDeleteProject={(pId) => {
                    void deleteProject(activeWorkspaceId, pId).then(() => {
                      if (selectedProjectId === pId) setSelectedProjectId(null);
                      showToast('Project deleted.');
                    });
                  }}
                />
              )}

              {activeView === 'project_detail' && selectedProject && (
                <ProjectDetailView
                  workspaceId={activeWorkspaceId}
                  project={selectedProject}
                  tasks={visibleTasks}
                  milestones={visibleMilestones}
                  documents={visibleDocuments}
                  members={members}
                  currentUserId={user.uid}
                  currentUserName={user.displayName || 'Workspace Member'}
                  currentRole={currentRole}
                  isClientMode={isClientMode}
                  canManageProject={canManageProjects(currentRole)}
                  searchQuery={searchQuery}
                  onBack={() => setActiveView('projects')}
                  onUpdateProject={(updates) => {
                    void updateProject(activeWorkspaceId, selectedProject.projectId, updates).then(() =>
                      showToast('Project updated.')
                    );
                  }}
                  onOpenNewTask={(defaultStatus, defaultDueDate) =>
                    setModal({ type: 'new_task', defaultStatus, defaultDueDate })
                  }
                  onSelectTask={(t) => setSelectedTaskId(t.taskId)}
                  onMoveTaskStatus={(t, st) => void handleMoveTaskStatus(t, st)}
                  onOpenNewMilestone={() => setModal({ type: 'new_milestone' })}
                  onUpdateMilestoneStatus={(ms: Milestone, status: MilestoneStatus) => {
                    void updateMilestone(activeWorkspaceId, ms.milestoneId, { status }, canManageProjects(currentRole));
                  }}
                  onDeleteMilestone={(msId) => {
                    void deleteMilestone(activeWorkspaceId, msId).then(() => showToast('Milestone removed.'));
                  }}
                  onOpenNewDocument={() => setModal({ type: 'new_document' })}
                  onDeleteDocument={(docId) => {
                    void deleteDocument(activeWorkspaceId, docId).then(() => showToast('Document deleted.'));
                  }}
                  onPostMessage={async (body, clientVisible) => {
                    await postMessage(activeWorkspaceId, actor, {
                      projectId: selectedProject.projectId,
                      body,
                      clientVisible,
                    });
                  }}
                  onDeleteMessage={(msgId) => void deleteMessage(activeWorkspaceId, msgId)}
                />
              )}

              {activeView === 'my_tasks' && (
                <MyTasksView
                  tasks={visibleTasks}
                  projects={visibleProjects}
                  currentUserId={user.uid}
                  isClientMode={isClientMode}
                  searchQuery={searchQuery}
                  onSelectTask={(t) => setSelectedTaskId(t.taskId)}
                  onToggleDone={(t) => void handleToggleTaskDone(t)}
                />
              )}

              {activeView === 'workload' && !isClientMode && (
                <WorkloadView
                  members={members}
                  tasks={tasks}
                  onSelectTask={(t) => setSelectedTaskId(t.taskId)}
                />
              )}

              {activeView === 'reports' && !isClientMode && (
                <ReportsView
                  workspaceName={wsObj.name}
                  projects={projects}
                  tasks={tasks}
                  milestones={milestones}
                  members={members}
                />
              )}

              {activeView === 'templates' && !isClientMode && (
                <TemplatesView
                  templates={templates}
                  canManage={canManageProjects(currentRole)}
                  canDelete={canManageAdmin(currentRole)}
                  onOpenNewTemplate={() => setModal({ type: 'new_template' })}
                  onUseTemplate={(tpl) => setModal({ type: 'new_project', template: tpl })}
                  onDeleteTemplate={(id) => {
                    void deleteTemplate(activeWorkspaceId, id).then(() => showToast('Template deleted.'));
                  }}
                />
              )}

              {activeView === 'activity' && !isClientMode && (
                <ActivityView activities={activities} projects={projects} />
              )}

              {activeView === 'team' && !isClientMode && (
                <TeamAccessView
                  workspace={wsObj}
                  members={members}
                  invites={invites}
                  currentUserId={user.uid}
                  canAdmin={canManageAdmin(currentRole)}
                  onUpdateWorkspace={async (input) => {
                    await updateWorkspaceDetails(activeWorkspaceId, user, input);
                    const refreshed = await fetchWorkspace(activeWorkspaceId);
                    setActiveWorkspace(refreshed);
                    const links = await fetchUserWorkspaceLinks(user.uid);
                    setWorkspaceLinks(links);
                    showToast('Workspace settings saved.');
                  }}
                  onUpdateMemberRole={async (memberId, role) => {
                    await updateMemberRoleAndProfile(activeWorkspaceId, memberId, { role });
                    showToast('Member role updated.');
                  }}
                  onRemoveMember={async (memberId) => {
                    await removeWorkspaceMember(activeWorkspaceId, memberId);
                    showToast('Member removed.');
                  }}
                  onOpenAddRoster={() => setModal({ type: 'add_roster' })}
                  onOpenInvite={() => setModal({ type: 'invite' })}
                  onRevokeInvite={async (invId) => {
                    await revokeWorkspaceInvite(activeWorkspaceId, invId);
                    showToast('Invitation revoked.');
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Task Inspector Drawer */}
      {selectedTask && (
        <TaskDrawer
          workspaceId={activeWorkspaceId}
          task={selectedTask}
          members={members}
          currentRole={currentRole}
          isClientMode={isClientMode}
          canToggleClientVisible={canManageProjects(currentRole)}
          canDelete={canManageProjects(currentRole) || selectedTask.creatorId === user.uid}
          onClose={() => setSelectedTaskId(null)}
          onSave={async (updates) => {
            await updateTask(activeWorkspaceId, selectedTask.taskId, updates, canManageProjects(currentRole));
            await logActivity(activeWorkspaceId, actor, selectedTask.projectId, 'updated task', 'task', updates.title || selectedTask.title);
            showToast('Task saved.');
          }}
          onDelete={async () => {
            await deleteTask(activeWorkspaceId, selectedTask.taskId);
            setSelectedTaskId(null);
            showToast('Task deleted.');
          }}
          onPostComment={async (body, clientVisible) => {
            await postMessage(activeWorkspaceId, actor, {
              projectId: selectedTask.projectId,
              taskId: selectedTask.taskId,
              body,
              clientVisible,
            });
          }}
        />
      )}

      {/* Modals */}
      {modal.type === 'new_workspace' && (
        <NewWorkspaceModal
          onClose={() => setModal({ type: 'none' })}
          onSubmit={handleCreateBlankWorkspace}
        />
      )}

      {modal.type === 'new_project' && (
        <NewProjectModal
          template={modal.template}
          onClose={() => setModal({ type: 'none' })}
          onSubmit={async (input) => {
            if (modal.template) {
              const pId = await createProjectFromTemplate(activeWorkspaceId, actor, modal.template, input);
              setSelectedProjectId(pId);
              setActiveView('project_detail');
              showToast(`Launched "${input.name}" from template.`);
            } else {
              const pId = await createProject(activeWorkspaceId, actor, input);
              setSelectedProjectId(pId);
              setActiveView('project_detail');
              showToast(`Project "${input.name}" created.`);
            }
          }}
        />
      )}

      {modal.type === 'new_task' && (
        <NewTaskModal
          projects={projects}
          members={members}
          defaultProjectId={selectedProject?.projectId}
          defaultStatus={modal.defaultStatus}
          defaultDueDate={modal.defaultDueDate}
          onClose={() => setModal({ type: 'none' })}
          onSubmit={async (input) => {
            const prj = projects.find((p) => p.projectId === input.projectId);
            const prjTasks = tasks.filter((t) => t.projectId === input.projectId);
            const assignee = members.find((m) => m.memberId === input.assigneeId);
            await createTask(activeWorkspaceId, actor, {
              ...input,
              projectCode: prj?.code || 'PRJ',
              taskNumber: prjTasks.length + 1,
              assigneeName: assignee?.displayName || '',
            });
            showToast('Task created.');
          }}
        />
      )}

      {modal.type === 'new_milestone' && selectedProject && (
        <NewMilestoneModal
          onClose={() => setModal({ type: 'none' })}
          onSubmit={async (input) => {
            await createMilestone(activeWorkspaceId, actor, {
              ...input,
              projectId: selectedProject.projectId,
            });
            showToast('Milestone added.');
          }}
        />
      )}

      {modal.type === 'new_document' && selectedProject && (
        <NewDocumentModal
          onClose={() => setModal({ type: 'none' })}
          onSubmit={async (input) => {
            await createDocument(activeWorkspaceId, actor, {
              ...input,
              projectId: selectedProject.projectId,
            });
            showToast('Document shared.');
          }}
        />
      )}

      {modal.type === 'new_template' && (
        <NewTemplateModal
          onClose={() => setModal({ type: 'none' })}
          onSubmit={async (input) => {
            await createTemplate(activeWorkspaceId, actor, input);
            showToast('Template saved.');
          }}
        />
      )}

      {modal.type === 'add_roster' && (
        <AddRosterMemberModal
          onClose={() => setModal({ type: 'none' })}
          onSubmit={async (input) => {
            await addRosterMember(activeWorkspaceId, actor, input);
            showToast(`Added ${input.displayName}.`);
          }}
        />
      )}

      {modal.type === 'invite' && (
        <InviteMemberModal
          onClose={() => setModal({ type: 'none' })}
          onSubmit={async (input) => {
            await createWorkspaceInvite(activeWorkspaceId, actor, input);
            showToast(`Invitation recorded for ${input.email}.`);
          }}
        />
      )}

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
