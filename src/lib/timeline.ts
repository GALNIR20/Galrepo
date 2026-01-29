import { addDays, format, parseISO } from 'date-fns';
import { DEFAULT_MILESTONES, PRESET_CONFIGS, RFC_DURATION } from './constants';
import {
  MilestoneConfig,
  MilestoneState,
  PresetType,
  Project,
  SprintConfig
} from './types';

export function formatDuration(days: number, showDetailed: boolean): string {
  if (!showDetailed) return `${days}`;

  const months = Math.floor(days / 30);
  const weeks = Math.floor((days % 30) / 7);
  const remainingDays = days % 7;

  const parts: string[] = [];
  if (months > 0) parts.push(`${months}m`);
  if (weeks > 0) parts.push(`${weeks}w`);
  if (remainingDays > 0) parts.push(`${remainingDays}d`);

  return `${days} (${parts.join(' ')})`;
}

export function buildMilestoneList(
  project: Project,
  configs: MilestoneConfig[] = DEFAULT_MILESTONES
) {
  const hidden = new Set(project.hidden_milestones);
  const base = configs.filter((config) => !hidden.has(config.id));
  const sprints = project.sprints
    .filter((sprint) => !hidden.has(sprint.id))
    .map((sprint) => ({
      id: sprint.id,
      phase: 'Development' as const,
      name: sprint.name
    }));
  return [...base, ...sprints];
}

export function calculateTimeline(
  configs: MilestoneConfig[],
  overrides: Record<string, number | null>,
  projectStart: string,
  preset: PresetType,
  sprintConfigs: SprintConfig[] = []
) {
  let currentDate = parseISO(projectStart);
  const sprintMap = new Map(sprintConfigs.map((s) => [s.id, s.durationDays]));

  return configs.map((config) => {
    const overrideDays = overrides[config.id] ?? null;
    const defaultDays =
      sprintMap.get(config.id) ?? PRESET_CONFIGS[preset][config.id] ?? 0;
    const durationDays = overrideDays !== null ? overrideDays : defaultDays;

    const start = format(currentDate, 'yyyy-MM-dd');
    currentDate = addDays(currentDate, durationDays);
    const end = format(currentDate, 'yyyy-MM-dd');

    return { ...config, defaultDays, overrideDays, durationDays, start, end };
  });
}

export function getDevStartDate(milestones: MilestoneState[]) {
  const iPhase = milestones.find((milestone) => milestone.id === 'i-phase');
  return iPhase ? iPhase.start : milestones.at(-1)?.end ?? '';
}

export function sumDaysBeforeIPhase(
  configs: MilestoneConfig[],
  overrides: Record<string, number | null>,
  preset: PresetType,
  sprintConfigs: SprintConfig[] = []
) {
  const iPhaseIndex = configs.findIndex((m) => m.id === 'i-phase');
  if (iPhaseIndex === -1) return 0;
  const sprintMap = new Map(sprintConfigs.map((s) => [s.id, s.durationDays]));

  return configs.slice(0, iPhaseIndex).reduce((sum, config) => {
    const overrideDays = overrides[config.id] ?? null;
    const defaultDays =
      sprintMap.get(config.id) ?? PRESET_CONFIGS[preset][config.id] ?? 0;
    const durationDays = overrideDays !== null ? overrideDays : defaultDays;
    return sum + durationDays;
  }, 0);
}

export function applyDevStartLock(
  project: Project,
  configs: MilestoneConfig[]
) {
  if (!project.locked_dev_start) return project.project_start;
  const preDevDays = sumDaysBeforeIPhase(
    configs,
    project.overrides,
    project.preset,
    project.sprints
  );
  const lockedDate = parseISO(project.locked_dev_start);
  return format(addDays(lockedDate, -preDevDays), 'yyyy-MM-dd');
}

export function buildTimelineForProject(project: Project) {
  const configs = buildMilestoneList(project);
  const projectStart = applyDevStartLock(project, configs);
  const milestones = calculateTimeline(
    configs,
    project.overrides,
    projectStart,
    project.preset,
    project.sprints
  );
  const devStart = getDevStartDate(milestones);
  const totalDays = milestones.reduce((sum, m) => sum + m.durationDays, 0);
  const devStartIndex = milestones.findIndex((m) => m.id === 'i-phase');
  const preDevTotal = milestones
    .slice(0, Math.max(devStartIndex, 0))
    .reduce((sum, m) => sum + m.durationDays, 0);
  const devTotal = milestones
    .slice(Math.max(devStartIndex, 0))
    .reduce((sum, m) => sum + m.durationDays, 0);
  const projectedEnd =
    milestones.at(-1)?.end ?? project.project_start ?? '';
  const rfcDate = format(
    addDays(parseISO(projectedEnd), RFC_DURATION),
    'yyyy-MM-dd'
  );

  return {
    configs,
    milestones,
    projectStart,
    devStart,
    totalDays,
    preDevTotal,
    devTotal,
    projectedEnd,
    rfcDate
  };
}
