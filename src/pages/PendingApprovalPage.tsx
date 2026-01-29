import { useAuth } from '../hooks/useAuth';

export default function PendingApprovalPage() {
  const { user, logout } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="card w-full max-w-md space-y-4 text-center">
        <h1 className="text-xl font-semibold">Approval pending</h1>
        <p className="text-sm text-slate-400">
          Your account ({user?.email}) is waiting for admin approval.
        </p>
        <button className="btn btn-secondary w-full" onClick={logout}>
          Sign out
        </button>
      </div>
    </div>
  );
}
