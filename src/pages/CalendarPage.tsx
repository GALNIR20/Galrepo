import { useMemo, useState } from 'react';
import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek
} from 'date-fns';
import { useAuth } from '../hooks/useAuth';
import { useProjects } from '../hooks/useProjects';
import { buildTimelineForProject } from '../lib/timeline';

export default function CalendarPage() {
  const { user, profile } = useAuth();
  const { projects } = useProjects(user?.id ?? null, Boolean(profile?.approved));
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());

  const milestones = useMemo(() => {
    return projects.flatMap((project) =>
      buildTimelineForProject(project).milestones.map((milestone) => ({
        project,
        milestone
      }))
    );
  }, [projects]);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days: Date[] = [];
  for (let day = gridStart; day <= gridEnd; day = addDays(day, 1)) {
    days.push(day);
  }

  const milestonesByDate = useMemo(() => {
    const map = new Map<string, typeof milestones>();
    milestones.forEach((item) => {
      const key = item.milestone.end;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    });
    return map;
  }, [milestones]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Calendar view</h1>
          <p className="text-sm text-slate-500">
            Monthly milestone overview across projects.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="btn btn-secondary"
            onClick={() => setCurrentMonth(addDays(monthStart, -1))}
          >
            Prev
          </button>
          <span className="text-sm font-semibold">
            {format(currentMonth, 'MMMM yyyy')}
          </span>
          <button
            className="btn btn-secondary"
            onClick={() => setCurrentMonth(addDays(monthEnd, 1))}
          >
            Next
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2 text-xs uppercase text-slate-500">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
          <div key={day} className="text-center">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2">
        {days.map((day) => {
          const key = format(day, 'yyyy-MM-dd');
          const items = milestonesByDate.get(key) ?? [];
          return (
            <div
              key={key}
              className={`min-h-[90px] rounded-lg border border-slate-200 p-2 text-xs dark:border-slate-800 ${
                isSameMonth(day, monthStart)
                  ? 'bg-white dark:bg-slate-900'
                  : 'bg-slate-100 text-slate-400 dark:bg-slate-950'
              }`}
            >
              <div className="flex items-center justify-between">
                <span>{format(day, 'd')}</span>
                {items.length > 0 && (
                  <span className="badge">{items.length}</span>
                )}
              </div>
              <div className="mt-2 space-y-1">
                {items.slice(0, 3).map((item) => (
                  <div key={`${item.project.id}-${item.milestone.id}`}>
                    <span className="inline-block h-2 w-2 rounded-full bg-slate-900 dark:bg-slate-100" />{' '}
                    {item.project.feature_name}
                  </div>
                ))}
                {items.length > 3 && (
                  <div className="text-[10px] text-slate-400">
                    +{items.length - 3} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <h2 className="text-lg font-semibold">Milestones this month</h2>
        <div className="mt-3 grid gap-2 text-sm">
          {days
            .filter((day) => isSameMonth(day, monthStart))
            .map((day) => {
              const key = format(day, 'yyyy-MM-dd');
              const items = milestonesByDate.get(key) ?? [];
              if (items.length === 0) return null;
              return (
                <div key={key} className="flex items-center gap-3">
                  <span className="badge">{format(day, 'MMM d')}</span>
                  <div className="flex flex-wrap gap-2">
                    {items.map((item) => (
                      <span key={`${item.project.id}-${item.milestone.id}`}>
                        {item.project.feature_name}: {item.milestone.name}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
