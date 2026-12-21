import { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { AdminApiError, adminApi, isSuperAdmin } from '../../lib/adminApi';
import { formatDate } from '../../lib/format';
import type { AdminUser, UserRole } from '../../types/admin';
import {
  BTN_SECONDARY,
  DataPanel,
  EmptyPanel,
  ErrorPanel,
  PermissionNotice,
  SectionHeader,
  TableSkeleton,
} from './AdminUI';

export function UsersModule({
  currentUserId,
  userRole,
  globalSearch,
  onReloadOverview,
  onToast,
}: {
  currentUserId: number | undefined;
  userRole: string | undefined;
  globalSearch: string;
  onReloadOverview: () => Promise<void>;
  onToast: (kind: 'success' | 'error' | 'info', text: string) => void;
}) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(!isSuperAdmin(userRole));
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const load = async () => {
    if (!isSuperAdmin(userRole)) {
      setForbidden(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    setForbidden(false);
    try {
      const res = await adminApi.getUsers();
      setUsers(res.items);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 403) {
        setForbidden(true);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load users.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [userRole]);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, globalSearch]);

  const handleRoleChange = async (user: AdminUser, role: UserRole) => {
    setUpdatingId(user.id);
    try {
      await adminApi.updateUserRole(user.id, role);
      onToast('success', `Updated ${user.displayName}'s role to ${role}.`);
      await Promise.all([load(), onReloadOverview()]);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to update role.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="User Management"
        description="Inspect registered accounts and manage server-enforced administrator and editor roles."
        actions={
          !forbidden && (
            <button type="button" onClick={load} className={BTN_SECONDARY}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          )
        }
      />

      {forbidden ? (
        <PermissionNotice description="User and role administration is restricted to full Administrators." />
      ) : loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorPanel message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyPanel title="No users found" description="Accounts created via Firebase sign-in will appear here." />
      ) : (
        <DataPanel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-3 py-3 font-medium">Joined</th>
                  <th className="px-3 py-3 font-medium">Last Active</th>
                  <th className="px-4 py-3 text-right font-medium">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((u) => {
                  const isSelf = u.id === currentUserId;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {u.avatarUrl ? (
                            <img src={u.avatarUrl} alt={u.displayName} referrerPolicy="no-referrer" className="h-8 w-8 rounded-full object-cover" />
                          ) : (
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                              {u.displayName.slice(0, 1).toUpperCase()}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                              {u.displayName} {isSelf ? '(You)' : ''}
                            </p>
                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 font-mono tabular-nums text-slate-500 whitespace-nowrap">{formatDate(u.createdAt)}</td>
                      <td className="px-3 py-3 font-mono tabular-nums text-slate-500 whitespace-nowrap">{formatDate(u.updatedAt)}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <select
                          value={u.role}
                          disabled={updatingId === u.id || isSelf}
                          onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                          aria-label={`Role for ${u.displayName}`}
                          className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        >
                          <option value="user">User</option>
                          <option value="editor">Editor</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </DataPanel>
      )}
    </div>
  );
}
