import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useProjects } from '../hooks/useProjects';
import { buildTimelineForProject } from '../lib/timeline';

export default function ProjectsPage() {
  const { user, profile } = useAuth();
  const { projects, createProject, deleteProject, loading } = useProjects(
    user?.id ?? null,
    Boolean(profile?.approved)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Projects</h1>
          <p className="text-sm text-slate-500">
            Create and manage feature timelines. Changes auto-save within 1
            second.
          </p>
        </div>
        <button className="btn" onClick={createProject}>
          New project
        </button>
      </div>

      {loading ? (
        <div className="card text-sm text-slate-500">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="card text-sm text-slate-500">
          No projects yet. Create a new project to get started.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((project) => {
            const timeline = buildTimelineForProject(project);
            return (
              <div key={project.id} className="card space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {project.feature_name}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Preset: {project.preset}
                    </p>
                  </div>
                  <button
                    className="btn btn-ghost"
                    onClick={() => deleteProject(project.id)}
                  >
                    Delete
                  </button>
                </div>
                <div className="grid gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <div className="flex items-center justify-between">
                    <span>Total days</span>
                    <span className="font-medium">{timeline.totalDays}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>I-Phase start</span>
                    <span className="font-medium">{timeline.devStart}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>RFC date</span>
                    <span className="font-medium">{timeline.rfcDate}</span>
                  </div>
                </div>
                <Link className="btn btn-secondary w-full" to={`/projects/${project.id}`}>
                  Open timeline
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
