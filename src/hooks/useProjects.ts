import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_MILESTONES } from '../lib/constants';
import { debounce } from '../lib/utils';
import { Project } from '../lib/types';
import { addDaysToDate, toDateString } from '../lib/date';
import { buildMilestoneList, sumDaysBeforeIPhase } from '../lib/timeline';
import { isLocalMode, supabase } from '../lib/supabaseClient';

const SAVE_DELAY = 1000;
const LOCAL_PROJECTS_PREFIX = 'local_projects_';

function localProjectsKey(userId: string) {
  return `${LOCAL_PROJECTS_PREFIX}${userId}`;
}

function readLocalProjects(userId: string): Project[] {
  const raw = localStorage.getItem(localProjectsKey(userId));
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Project[];
  } catch {
    return [];
  }
}

function writeLocalProjects(userId: string, projects: Project[]) {
  localStorage.setItem(localProjectsKey(userId), JSON.stringify(projects));
}

function upsertLocalProject(userId: string, project: Project) {
  const existing = readLocalProjects(userId);
  const next = existing.some((item) => item.id === project.id)
    ? existing.map((item) => (item.id === project.id ? project : item))
    : [project, ...existing];
  writeLocalProjects(userId, next);
}

function newProject(userId: string): Project {
  const today = toDateString(new Date());
  return {
    id: crypto.randomUUID(),
    feature_name: 'Untitled Project',
    project_start: today,
    preset: 'Medium',
    show_detailed: false,
    overrides: {},
    hidden_milestones: [],
    locked_dev_start: null,
    sprints: [],
    created_at: today,
    updated_at: today,
    user_id: userId
  };
}

export function useProjects(userId: string | null, canAccess = true) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProjects = useCallback(async () => {
    if (!userId || !canAccess) {
      setProjects([]);
      setLoading(false);
      return;
    }
    if (isLocalMode) {
      setProjects(readLocalProjects(userId));
      setLoading(false);
      return;
    }
    if (!supabase) {
      setProjects([]);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    setProjects((data ?? []) as Project[]);
    setLoading(false);
  }, [userId, canAccess]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (!userId || !canAccess || !supabase) return;
    const channel = supabase
      .channel(`projects-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'projects', filter: `user_id=eq.${userId}` },
        () => {
          loadProjects();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, canAccess, loadProjects]);

  const saveProject = useMemo(
    () =>
      debounce(async (project: Project) => {
        if (isLocalMode) {
          if (!userId) return;
          upsertLocalProject(userId, project);
          return;
        }
        if (!supabase) return;
        await supabase.from('projects').upsert(project, { onConflict: 'id' });
      }, SAVE_DELAY),
    [userId]
  );

  const createProject = useCallback(async () => {
    if (!userId || !canAccess) return undefined;
    const project = newProject(userId);
    setProjects((prev) => [project, ...prev]);
    if (isLocalMode) {
      writeLocalProjects(userId, [project, ...readLocalProjects(userId)]);
      return project;
    }
    if (!supabase) return project;
    await supabase.from('projects').insert(project);
    return project;
  }, [userId, canAccess]);

  const deleteProject = useCallback(
    async (projectId: string) => {
      setProjects((prev) => prev.filter((project) => project.id !== projectId));
      if (isLocalMode) {
        if (!userId) return;
        writeLocalProjects(
          userId,
          readLocalProjects(userId).filter((project) => project.id !== projectId)
        );
        return;
      }
      if (!supabase) return;
      await supabase.from('projects').delete().eq('id', projectId);
    },
    [userId]
  );

  const updateProject = useCallback(
    (projectId: string, updates: Partial<Project>) => {
      setProjects((prev) =>
        prev.map((project) => {
          if (project.id !== projectId) return project;
          const updated = { ...project, ...updates, updated_at: new Date().toISOString() };
          if (updated.locked_dev_start) {
            const configs = buildMilestoneList(updated, DEFAULT_MILESTONES);
            const preDevDays = sumDaysBeforeIPhase(
              configs,
              updated.overrides,
              updated.preset,
              updated.sprints
            );
            updated.project_start = addDaysToDate(updated.locked_dev_start, -preDevDays);
          }
          saveProject(updated);
          return updated;
        })
      );
    },
    [saveProject]
  );

  return {
    projects,
    loading,
    createProject,
    updateProject,
    deleteProject,
    setProjects
  };
}
