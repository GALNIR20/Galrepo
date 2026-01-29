export type PhaseType = 'Concept Phase' | 'Sketch Phase' | 'Development';
export type PresetType = 'Big' | 'Medium' | 'BLITZ';

export interface MilestoneConfig {
  id: string;
  phase: PhaseType;
  name: string;
}

export interface MilestoneState extends MilestoneConfig {
  defaultDays: number;
  overrideDays: number | null;
  durationDays: number;
  start: string;
  end: string;
}

export interface SprintConfig {
  id: string;
  name: string;
  durationDays: number;
}

export interface Project {
  id: string;
  feature_name: string;
  project_start: string;
  preset: PresetType;
  show_detailed: boolean;
  overrides: Record<string, number | null>;
  hidden_milestones: string[];
  locked_dev_start: string | null;
  sprints: SprintConfig[];
  created_at: string;
  updated_at: string;
  user_id: string;
}

export interface Profile {
  id: string;
  email: string;
  role: 'admin' | 'user';
  approved: boolean;
  created_at: string;
}

export interface TimelineExport {
  featureName?: string;
  projectStart: string;
  devStart: string;
  preset: PresetType;
  totalDays: number;
  projectedEnd: string;
  milestones: Array<{
    id: string;
    phase: string;
    name: string;
    durationDays: number;
    date: string;
  }>;
}
