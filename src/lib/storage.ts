import { Project } from './types';

const PROJECTS_KEY = 'timeline-projects';
const ACTIVITY_KEY = 'timeline-project-activity';

export interface ProjectActivity {
  id: string;
  project_id: string;
  action: string;
  details: Record<string, unknown>;
  created_at: string;
}

export function loadProjects(): Project[] {
  const raw = localStorage.getItem(PROJECTS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Project[];
  } catch {
    return [];
  }
}

export function saveProjects(projects: Project[]) {
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
}

export function loadActivity(): ProjectActivity[] {
  const raw = localStorage.getItem(ACTIVITY_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as ProjectActivity[];
  } catch {
    return [];
  }
}

export function logActivity(activity: ProjectActivity) {
  const all = loadActivity();
  all.unshift(activity);
  localStorage.setItem(ACTIVITY_KEY, JSON.stringify(all.slice(0, 100)));
}

export function subscribeToProjectUpdates(callback: (projects: Project[]) => void) {
  const handler = (event: StorageEvent) => {
    if (event.key === PROJECTS_KEY && event.newValue) {
      try {
        callback(JSON.parse(event.newValue));
      } catch {
        callback([]);
      }
    }
  };
  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
}
