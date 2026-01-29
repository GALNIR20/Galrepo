import { useMemo } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useProjects } from '../hooks/useProjects';
import { buildTimelineForProject } from '../lib/timeline';
import { daysBetween } from '../lib/date';

export default function ComparePage() {
  const { user, profile } = useAuth();
  const { projects } = useProjects(user?.id ?? null, Boolean(profile?.approved));

  const timelines = useMemo(
    () =>
      projects.map((project) => ({
        project,
        timeline: buildTimelineForProject(project)
      })),
    [projects]
  );

  const [minStart, maxEnd] = useMemo(() => {
    if (timelines.length === 0) return ['', ''];
    const starts = timelines.map((t) => t.timeline.projectStart);
    const ends = timelines.map((t) => t.timeline.projectedEnd);
    return [starts.sort()[0], ends.sort().at(-1) ?? ''];
  }, [timelines]);

  if (projects.length === 0) {
    return (
      <div className="card text-sm text-slate-500">
        Add projects to compare timelines.
      </div>
    );
  }

  const totalRange = minStart && maxEnd ? daysBetween(minStart, maxEnd) : 0;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Compare timelines</h1>
        <p className="text-sm text-slate-500">
          Milestones are aligned against the earliest start date.
        </p>
      </div>
      <div className="space-y-4">
        {timelines.map(({ project, timeline }) => {
          const offset = daysBetween(minStart, timeline.projectStart);
          const width = totalRange
            ? (timeline.totalDays / totalRange) * 100
            : 0;
          const left = totalRange ? (offset / totalRange) * 100 : 0;

          return (
            <div key={project.id} className="card space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">{project.feature_name}</h2>
                <span className="badge">{project.preset}</span>
              </div>
              <div className="relative h-12 rounded-lg bg-slate-100 dark:bg-slate-800">
                <div
                  className="absolute top-2 h-8 rounded-lg bg-slate-900 dark:bg-slate-100"
                  style={{ left: `${left}%`, width: `${width}%` }}
                />
                {timeline.milestones.map((milestone, index) => {
                  const milestoneOffset = daysBetween(
                    minStart,
                    milestone.end
                  );
                  const markerLeft = totalRange
                    ? (milestoneOffset / totalRange) * 100
                    : 0;
                  return (
                    <div
                      key={milestone.id}
                      className="absolute top-0 flex h-12 flex-col items-center justify-center text-[10px] text-slate-500"
                      style={{ left: `${markerLeft}%` }}
                    >
                      <div className="h-3 w-3 rounded-full border border-slate-300 bg-white text-center leading-3 dark:border-slate-600 dark:bg-slate-900">
                        {index + 1}
                      </div>
                      <span className="mt-1">{milestone.name}</span>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{timeline.projectStart}</span>
                <span>{timeline.rfcDate}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
