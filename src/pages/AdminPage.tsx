import { useEffect, useState } from 'react';
import { isLocalMode, isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { Profile, Project } from '../lib/types';
import { useAuth } from '../hooks/useAuth';

export default function AdminPage() {
  const { profile } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    if (!supabase) return;
    setLoading(true);
    const { data: profileData } = await supabase.from('profiles').select('*');
    const { data: projectData } = await supabase.from('projects').select('*');
    setProfiles((profileData ?? []) as Profile[]);
    setProjects((projectData ?? []) as Project[]);
    setLoading(false);
  };

  useEffect(() => {
    if (profile?.role === 'admin') {
      loadData();
    }
  }, [profile?.role]);

  const handleApprove = async (userId: string) => {
    await supabase.from('profiles').update({ approved: true }).eq('id', userId);
    loadData();
  };

  if (isLocalMode || !isSupabaseConfigured) {
    return (
      <div className="card text-sm text-slate-400">
        Admin tools are disabled in local mode.
      </div>
    );
  }

  if (profile?.role !== 'admin') {
    return (
      <div className="card text-sm text-slate-400">
        You do not have access to this page.
      </div>
    );
  }

  const pending = profiles.filter((item) => !item.approved);
  const approved = profiles.filter((item) => item.approved);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Admin dashboard</h1>
        <p className="text-sm text-slate-400">
          Approve users and review project activity.
        </p>
      </div>

      {loading ? (
        <div className="card text-sm text-slate-400">Loading admin data...</div>
      ) : (
        <>
          <section className="card space-y-3">
            <h2 className="card-title">Pending approvals</h2>
            {pending.length === 0 ? (
              <p className="text-sm text-slate-500">No pending users.</p>
            ) : (
              <div className="space-y-2">
                {pending.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between text-sm"
                  >
                    <span>{user.email}</span>
                    <button className="btn btn-secondary" onClick={() => handleApprove(user.id)}>
                      Approve
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card space-y-3">
            <h2 className="card-title">Approved users</h2>
            {approved.length === 0 ? (
              <p className="text-sm text-slate-500">No approved users.</p>
            ) : (
              <div className="space-y-2 text-sm text-slate-300">
                {approved.map((user) => (
                  <div key={user.id} className="flex items-center justify-between">
                    <span>{user.email}</span>
                    <span className="badge">{user.role}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card space-y-3">
            <h2 className="card-title">All projects</h2>
            {projects.length === 0 ? (
              <p className="text-sm text-slate-500">No projects found.</p>
            ) : (
              <div className="space-y-2 text-sm text-slate-300">
                {projects.map((project) => (
                  <div
                    key={project.id}
                    className="flex items-center justify-between"
                  >
                    <span>{project.feature_name}</span>
                    <span className="text-xs text-slate-500">{project.user_id}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
