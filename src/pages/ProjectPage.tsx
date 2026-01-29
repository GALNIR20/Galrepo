import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { DEFAULT_MILESTONES, DEFAULT_SPRINT_DURATION } from '../lib/constants';
import { useAuth } from '../hooks/useAuth';
import { useProjects } from '../hooks/useProjects';
import { buildTimelineForProject, formatDuration } from '../lib/timeline';
import { MilestoneState, Project } from '../lib/types';
import { downloadJson } from '../lib/utils';

export default function ProjectPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { projects, updateProject } = useProjects(
    user?.id ?? null,
    Boolean(profile?.approved)
  );
  const project = projects.find((item) => item.id === projectId);
  const [showTimeline, setShowTimeline] = useState(true);
  const [useWorkDays, setUseWorkDays] = useState(false);

  if (!project) {
    return (
      <div className="card space-y-3">
        <p className="text-sm text-slate-500">Project not found.</p>
        <button className="btn btn-secondary" onClick={() => navigate('/')}>
          Back to projects
        </button>
      </div>
    );
  }

  const timeline = buildTimelineForProject(project);
  const hiddenConfigs = DEFAULT_MILESTONES.filter((m) =>
    project.hidden_milestones.includes(m.id)
  );
  const hiddenSprints = project.sprints.filter((s) =>
    project.hidden_milestones.includes(s.id)
  );

  const handleOverrideChange = (milestoneId: string, value: string) => {
    const next = value.trim() === '' ? null : Math.max(0, Number(value));
    if (milestoneId.startsWith('sprint-')) {
      updateProject(project.id, {
        sprints: project.sprints.map((sprint) =>
          sprint.id === milestoneId
            ? {
                ...sprint,
                durationDays:
                  next === null || Number.isNaN(next)
                    ? sprint.durationDays
                    : next
              }
            : sprint
        )
      });
      return;
    }
    updateProject(project.id, {
      overrides: {
        ...project.overrides,
        [milestoneId]: Number.isNaN(next) ? null : next
      }
    });
  };

  const adjustDays = (milestoneId: string, delta: number, current: number) => {
    const nextValue = Math.max(0, current + delta);
    if (milestoneId.startsWith('sprint-')) {
      updateProject(project.id, {
        sprints: project.sprints.map((sprint) =>
          sprint.id === milestoneId
            ? { ...sprint, durationDays: nextValue }
            : sprint
        )
      });
      return;
    }
    updateProject(project.id, {
      overrides: { ...project.overrides, [milestoneId]: nextValue }
    });
  };

  const handleHide = (milestoneId: string) => {
    if (project.hidden_milestones.includes(milestoneId)) return;
    updateProject(project.id, {
      hidden_milestones: [...project.hidden_milestones, milestoneId]
    });
  };

  const handleRestore = (milestoneId: string) => {
    updateProject(project.id, {
      hidden_milestones: project.hidden_milestones.filter((id) => id !== milestoneId)
    });
  };

  const handleAddSprint = () => {
    const nextIndex = project.sprints.length + 1;
    updateProject(project.id, {
      sprints: [
        ...project.sprints,
        {
          id: `sprint-${crypto.randomUUID()}`,
          name: `Sprint ${nextIndex}`,
          durationDays: DEFAULT_SPRINT_DURATION
        }
      ]
    });
  };

  const handleSprintRename = (sprintId: string, name: string) => {
    updateProject(project.id, {
      sprints: project.sprints.map((sprint) =>
        sprint.id === sprintId ? { ...sprint, name } : sprint
      )
    });
  };

  const handleProjectStartChange = (value: string) => {
    if (project.locked_dev_start) return;
    updateProject(project.id, { project_start: value });
  };

  const handleDevStartChange = (value: string) => {
    updateProject(project.id, { locked_dev_start: value });
  };

  const handleExport = () => {
    const payload = buildExport(project, timeline.milestones, timeline.projectStart, timeline.devStart, timeline.totalDays, timeline.projectedEnd);
    downloadJson(`${project.feature_name || 'timeline'}.json`, payload);
  };

  const handleReset = () => {
    updateProject(project.id, {
      overrides: {},
      hidden_milestones: [],
      sprints: [],
      locked_dev_start: null
    });
  };

  const daysToStart = differenceInCalendarDays(
    parseISO(timeline.projectStart),
    new Date()
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">PREDICTOR</h1>
        <p className="text-sm text-slate-400">
          Plan your product lifecycle with flexible milestone durations
        </p>
      </div>

      <section className="card space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="card-title">Configuration</h2>
          <button className="btn btn-ghost text-xs">Edit</button>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <label className="text-xs text-slate-400">Feature Name</label>
            <input
              className="input"
              value={project.feature_name}
              onChange={(event) =>
                updateProject(project.id, { feature_name: event.target.value })
              }
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs text-slate-400">Timeline Preset</label>
            <select
              className="input"
              value={project.preset}
              onChange={(event) =>
                updateProject(project.id, {
                  preset: event.target.value as Project['preset']
                })
              }
            >
              <option value="Big">Big PLC</option>
              <option value="Medium">Medium PLC</option>
              <option value="BLITZ">BLITZ</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <label className="text-xs text-slate-400">
              Development Start (I-Phase)
            </label>
            <input
              className="input"
              type="date"
              value={project.locked_dev_start ?? timeline.devStart}
              onChange={(event) => handleDevStartChange(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs text-slate-400">Project Start Date</label>
            <input
              className="input"
              type="date"
              value={timeline.projectStart}
              onChange={(event) => handleProjectStartChange(event.target.value)}
              disabled={Boolean(project.locked_dev_start)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={project.show_detailed}
                onChange={(event) =>
                  updateProject(project.id, { show_detailed: event.target.checked })
                }
              />
              Show months/weeks/days
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={useWorkDays}
                onChange={(event) => setUseWorkDays(event.target.checked)}
              />
              Work days (5/week)
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn btn-secondary" onClick={() => navigate('/compare')}>
              Compare
            </button>
            <button
              className={`btn btn-secondary ${
                showTimeline ? 'border-blue-500 text-blue-200' : ''
              }`}
              onClick={() => setShowTimeline((prev) => !prev)}
            >
              Timeline
            </button>
            <button className="btn btn-secondary" onClick={handleExport}>
              Save
            </button>
            <button className="btn btn-secondary" onClick={handleReset}>
              Reset
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-5">
        <SummaryCard
          label="Total Duration"
          value={formatDuration(timeline.totalDays, project.show_detailed)}
          unitLabel="days"
          icon={<ClockIcon />}
        />
        <SummaryCard
          label="To I-Phase"
          value={formatDuration(timeline.preDevTotal, project.show_detailed)}
          unitLabel="days"
          subtitle={`days (${format(parseISO(timeline.devStart), 'MMM d, yyyy')})`}
          icon={<FlagIcon />}
        />
        <SummaryCard
          label="Dev time"
          value={formatDuration(timeline.devTotal, project.show_detailed)}
          unitLabel="days"
          icon={<BoltIcon />}
        />
        <SummaryCard
          label="Days to start"
          value={`${daysToStart}`}
          unitLabel="days"
          icon={<CalendarIcon />}
        />
        <SummaryCard
          label="RFC estimation"
          value={format(parseISO(timeline.rfcDate), 'MMM d, yyyy')}
          icon={<RocketIcon />}
        />
      </section>

      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="card-title">Milestones</h2>
            <p className="text-xs text-slate-500">
              Each milestone begins when the previous ends.
            </p>
          </div>
          <button className="btn btn-secondary" onClick={handleAddSprint}>
            Add sprint
          </button>
        </div>

        <div className="overflow-auto rounded-xl border border-slate-900">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header text-left">
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Milestone</th>
                <th className="px-2 py-4"></th>
                <th className="px-6 py-4">Days</th>
                <th className="px-2 py-4"></th>
                <th className="px-6 py-4">Next milestone</th>
                <th className="px-6 py-4">Phase</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody>
              {timeline.milestones.map((milestone, index) => (
                <tr key={milestone.id} className="table-row">
                  <td className="px-6 py-4 text-slate-500">
                    {format(parseISO(milestone.start), 'MMM d, yyyy')}
                  </td>
                  <td className="px-6 py-4 font-semibold text-slate-100">
                    {milestone.id.startsWith('sprint-') ? (
                      <input
                        className="input w-full"
                        value={milestone.name}
                        onChange={(event) =>
                          handleSprintRename(milestone.id, event.target.value)
                        }
                      />
                    ) : (
                      <div className="flex items-center gap-2">
                        <span>{milestone.name}</span>
                        <ChevronDownIcon />
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-4 text-center">
                    <ChevronDownIcon />
                  </td>
                  <td>
                      <input
                        className="days-pill"
                        type="number"
                        min={0}
                        value={milestone.overrideDays ?? milestone.durationDays}
                        onChange={(event) =>
                          handleOverrideChange(milestone.id, event.target.value)
                        }
                      />
                  </td>
                  <td className="px-2 py-4 text-center text-slate-500">
                    <CloseIcon />
                  </td>
                  <td className="px-6 py-4 text-slate-500">
                    {timeline.milestones[index + 1]?.name ?? '—'}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`phase-pill ${phaseClass(milestone.phase)}`}>
                      {milestone.phase}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      className="btn btn-ghost"
                      onClick={() => handleHide(milestone.id)}
                      title="Remove"
                    >
                      <TrashIcon />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {(hiddenConfigs.length > 0 || hiddenSprints.length > 0) && (
          <div className="rounded-lg border border-dashed border-slate-800 p-3 text-sm">
            <p className="text-xs uppercase text-slate-500">Hidden milestones</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {hiddenConfigs.map((milestone) => (
                <button
                  key={milestone.id}
                  className="badge"
                  onClick={() => handleRestore(milestone.id)}
                >
                  Restore {milestone.name}
                </button>
              ))}
              {hiddenSprints.map((sprint) => (
                <button
                  key={sprint.id}
                  className="badge"
                  onClick={() => handleRestore(sprint.id)}
                >
                  Restore {sprint.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="card flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-200">
            Sprint Management
          </h3>
          <p className="text-xs text-slate-400">
            Each sprint = {DEFAULT_SPRINT_DURATION} days
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm text-slate-300">
          <span>Sprints: {project.sprints.length}</span>
          <button className="btn btn-secondary" onClick={handleAddSprint}>
            +
          </button>
        </div>
      </section>

      {showTimeline && (
        <section className="card">
          <TimelineView project={project} milestones={timeline.milestones} />
        </section>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  subtitle,
  icon,
  unitLabel
}: {
  label: string;
  value: string;
  subtitle?: string;
  icon: React.ReactNode;
  unitLabel?: string;
}) {
  return (
    <div className="summary-card">
      <div className="summary-icon">{icon}</div>
      <div className="space-y-1">
        <p className="text-[10px] uppercase tracking-wider text-slate-500">
          {label}
        </p>
        <div className="flex items-baseline gap-2">
          <p className="text-xl font-semibold text-white">{value}</p>
          {unitLabel && <span className="text-sm text-slate-500">{unitLabel}</span>}
        </div>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
    </div>
  );
}

function phaseClass(phase: string) {
  if (phase === 'Concept Phase') return 'phase-pill-concept';
  if (phase === 'Sketch Phase') return 'phase-pill-sketch';
  return 'phase-pill-development';
}

function ChevronDownIcon() {
  return (
    <svg
      className="h-4 w-4 text-slate-500"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 8l4 4 4-4" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      className="h-4 w-4 text-slate-500"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 6l8 8M14 6l-8 8" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      className="h-5 w-5 text-slate-500"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg
      className="h-6 w-6"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function FlagIcon() {
  return (
    <svg
      className="h-6 w-6"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 3v18" />
      <path d="M5 4h11l-2 4 2 4H5" />
    </svg>
  );
}

function BoltIcon() {
  return (
    <svg
      className="h-6 w-6"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg
      className="h-6 w-6"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}

function RocketIcon() {
  return (
    <svg
      className="h-6 w-6"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 15c0-4 5-9 9-9l3 3c0 4-5 9-9 9l-3-3z" />
      <path d="M8 20l3-3" />
      <path d="M15 5l3-3" />
      <circle cx="14" cy="10" r="1.5" />
    </svg>
  );
}

function TimelineView({
  project,
  milestones
}: {
  project: Project;
  milestones: MilestoneState[];
}) {
  const [viewMode, setViewMode] = useState('Weeks');

  const totalDays = milestones.reduce(
    (sum, milestone) => sum + milestone.durationDays,
    0
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Timeline view</h2>
          <p className="text-sm text-slate-500">
            {project.feature_name} · {totalDays} days
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {['Days', 'Weeks', 'Months', 'Quarters', 'Milestones'].map((mode) => (
            <button
              key={mode}
              className={`btn btn-secondary ${
                viewMode === mode ? 'border-blue-500 text-blue-200' : ''
              }`}
              onClick={() => setViewMode(mode)}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-3">
        {milestones.map((milestone) => {
          const width = totalDays === 0 ? 0 : (milestone.durationDays / totalDays) * 100;
          return (
            <div key={milestone.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{milestone.name}</span>
                <span>
                  {milestone.start} → {milestone.end}
                </span>
              </div>
              <div className="h-3 rounded-full bg-slate-800">
                <div
                  className="h-3 rounded-full bg-blue-500"
                  style={{ width: `${width}%` }}
                  title={`${milestone.durationDays} days (${viewMode})`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function buildExport(
  project: Project,
  milestones: MilestoneState[],
  projectStart: string,
  devStart: string,
  totalDays: number,
  projectedEnd: string
) {
  return {
    featureName: project.feature_name,
    projectStart,
    devStart,
    preset: project.preset,
    totalDays,
    projectedEnd,
    milestones: milestones.map((milestone) => ({
      id: milestone.id,
      phase: milestone.phase,
      name: milestone.name,
      durationDays: milestone.durationDays,
      date: milestone.end
    }))
  };
}
