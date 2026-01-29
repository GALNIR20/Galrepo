import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import { useAuth } from '../hooks/useAuth';
import { useProjects } from '../hooks/useProjects';
import { useState } from 'react';

const navItems = [
  { to: '/', label: 'Project', icon: FolderIcon },
  { to: '/calendar', label: 'Calendar', icon: CalendarIcon },
  { to: '/settings', label: 'Settings', icon: SettingsIcon }
];

export default function Layout() {
  const { user, logout, profile } = useAuth();
  const { createProject, projects, deleteProject } = useProjects(
    user?.id ?? null,
    Boolean(profile?.approved)
  );
  const navigate = useNavigate();
  const location = useLocation();
  const [projectsOpen, setProjectsOpen] = useState(true);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="flex min-h-screen">
        <aside className="flex w-64 flex-col border-r border-slate-900 bg-slate-950 px-4 py-5">
          <div className="mb-6 flex items-center gap-2 text-lg font-semibold">
            <span className="rounded-lg bg-blue-600 px-2 py-1 text-xs">P</span>
            <span>PREDICTOR</span>
          </div>
          <button
            className="btn w-full"
            onClick={async () => {
              const project = await createProject();
              if (project) {
                navigate(`/projects/${project.id}`);
              }
            }}
          >
            + Create Project
          </button>
          <div className="mt-6 space-y-2">
            <p className="sidebar-section-title">Navigation</p>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
                  }
                  end={item.to === '/'}
                >
                  <Icon />
                  {item.label}
                </NavLink>
              );
            })}
            {profile?.role === 'admin' && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
                }
              >
                <ShieldIcon />
                Admin
              </NavLink>
            )}
          </div>
          <div className="mt-6 space-y-2">
            <button
              className="flex w-full items-center justify-between text-left"
              onClick={() => setProjectsOpen((prev) => !prev)}
            >
              <span className="flex items-center gap-2 text-sm text-slate-300">
                <FolderIcon />
                Project
              </span>
              <span className="text-slate-500">{projectsOpen ? '▾' : '▸'}</span>
            </button>
            {projectsOpen && (
              <div className="space-y-1 border-l border-slate-800 pl-3">
                {projects.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-800 p-3 text-xs text-slate-500">
                    No projects yet
                  </div>
                ) : (
                  projects.map((project) => {
                    const isActive = location.pathname.includes(project.id);
                    return (
                      <div
                        key={project.id}
                        className={`sidebar-link group justify-between ${isActive ? 'sidebar-link-active' : ''}`}
                      >
                        <NavLink
                          to={`/projects/${project.id}`}
                          className="flex min-w-0 flex-1 items-center gap-2"
                        >
                          <span className="truncate">{project.feature_name}</span>
                        </NavLink>
                        <button
                          className="text-slate-500 opacity-0 transition group-hover:opacity-100 hover:text-slate-200"
                          title="Delete project"
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            deleteProject(project.id);
                          }}
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
          <div className="mt-auto flex flex-col gap-3 pt-6 text-sm text-slate-400">
            {user && <span>{user.email}</span>}
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button className="btn btn-secondary" onClick={logout}>
                Sign out
              </button>
            </div>
          </div>
        </aside>

        <div className="flex-1">
          <header className="border-b border-slate-900 bg-slate-950">
            <div className="mx-auto flex max-w-6xl items-center justify-center px-6 py-4">
              <div className="text-sm uppercase tracking-[0.2em] text-slate-400">
                Predictor
              </div>
            </div>
          </header>
          <main className="mx-auto max-w-6xl px-6 py-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

function FolderIcon() {
  return (
    <svg
      className="h-5 w-5 text-slate-400"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg
      className="h-5 w-5 text-slate-400"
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

function SettingsIcon() {
  return (
    <svg
      className="h-5 w-5 text-slate-400"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V22a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H2a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0A1.7 1.7 0 0 0 10 2.2V2a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H22a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg
      className="h-5 w-5 text-slate-400"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3l7 4v6c0 5-3 7-7 8-4-1-7-3-7-8V7l7-4z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      className="h-4 w-4"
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
