import { MilestoneState, Project } from './types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;

async function callEdgeFunction(path: string, body: unknown) {
  if (!SUPABASE_URL) {
    throw new Error('Supabase URL not configured.');
  }
  const response = await fetch(`${SUPABASE_URL}/functions/v1/${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Edge function error.');
  }
  return response.json();
}

export async function syncToMonday(
  project: Project,
  milestones: MilestoneState[]
) {
  return callEdgeFunction('sync-to-monday', {
    project,
    milestones
  });
}
