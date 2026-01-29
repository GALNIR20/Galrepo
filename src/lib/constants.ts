import { MilestoneConfig, PresetType } from './types';

export const DEFAULT_MILESTONES: MilestoneConfig[] = [
  { id: 'brief', phase: 'Concept Phase', name: 'Brief' },
  { id: 'pre-concept', phase: 'Concept Phase', name: 'Pre-Concept' },
  { id: 'concept', phase: 'Concept Phase', name: 'Concept' },
  { id: 'art-sketch', phase: 'Sketch Phase', name: 'Art Sketch' },
  { id: 'sketch', phase: 'Sketch Phase', name: 'Sketch' },
  { id: 'i-phase', phase: 'Development', name: 'I-Phase' }
];

export const PRESET_CONFIGS: Record<PresetType, Record<string, number>> = {
  Big: {
    brief: 14,
    'pre-concept': 21,
    concept: 42,
    'art-sketch': 7,
    sketch: 14,
    'i-phase': 14
  },
  Medium: {
    brief: 7,
    'pre-concept': 17,
    concept: 28,
    'art-sketch': 7,
    sketch: 7,
    'i-phase': 7
  },
  BLITZ: {
    brief: 5,
    'pre-concept': 10,
    concept: 14,
    'art-sketch': 3,
    sketch: 7,
    'i-phase': 7
  }
};

export const DEFAULT_SPRINT_DURATION = 14;
export const RFC_DURATION = 14;

export const MILESTONE_COLORS: Record<string, string> = {
  brief: 'bg-milestone-brief',
  'pre-concept': 'bg-milestone-pre-concept',
  concept: 'bg-milestone-concept',
  'art-sketch': 'bg-milestone-art-sketch',
  sketch: 'bg-milestone-sketch',
  'i-phase': 'bg-milestone-i-phase',
  sprint: 'bg-emerald-500'
};
