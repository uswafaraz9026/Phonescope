import { Check, Minus } from 'lucide-react';
import { DataPanel, SectionHeader, StatCard } from './AdminUI';

const MATRIX: { capability: string; admin: boolean; editor: boolean; user: boolean }[] = [
  { capability: 'Browse catalog, compare, and search', admin: true, editor: true, user: true },
  { capability: 'Save favorites, comparisons, and submit reviews', admin: true, editor: true, user: true },
  { capability: 'Post article comments', admin: true, editor: true, user: true },
  { capability: 'Access Admin Panel & Analytics', admin: true, editor: true, user: false },
  { capability: 'Create, edit, duplicate, publish & delete smartphones', admin: true, editor: true, user: false },
  { capability: 'Manage brands (create & edit)', admin: true, editor: true, user: false },
  { capability: 'Delete brands', admin: true, editor: false, user: false },
  { capability: 'Manage news, reviews, and buying guides', admin: true, editor: true, user: false },
  { capability: 'Moderate comments, owner reviews & reports', admin: true, editor: true, user: false },
  { capability: 'Upload media via signed Cloudinary requests', admin: true, editor: true, user: false },
  { capability: 'Manage SEO, ads & homepage customization', admin: true, editor: true, user: false },
  { capability: 'View redirects', admin: true, editor: true, user: false },
  { capability: 'Create, edit & delete redirects', admin: true, editor: false, user: false },
  { capability: 'View & export newsletter subscribers (CSV)', admin: true, editor: false, user: false },
  { capability: 'Manage user accounts & assign roles', admin: true, editor: false, user: false },
  { capability: 'Update global site configuration', admin: true, editor: false, user: false },
];

export function RolesModule({
  currentRole,
  registeredUsers,
}: {
  currentRole: string | undefined;
  registeredUsers: number;
}) {
  return (
    <div className="space-y-6">
      <SectionHeader
        title="Roles & Permissions"
        description="Server-enforced access control matrix applied on every protected Express API route."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Your Current Role" value={(currentRole || 'user').toUpperCase()} tone="accent" />
        <StatCard label="Total Registered Accounts" value={registeredUsers} />
        <StatCard label="Permission Tiers" value={3} meta="Admin · Editor · User" />
      </div>

      <DataPanel className="overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Enforcement Matrix
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Frontend visibility mirrors these rules; authorization is always verified server-side via Firebase ID tokens and PostgreSQL roles.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3 font-medium">Capability</th>
                <th className="px-4 py-3 text-center font-medium">Admin</th>
                <th className="px-4 py-3 text-center font-medium">Editor</th>
                <th className="px-4 py-3 text-center font-medium">User</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {MATRIX.map((row) => (
                <tr key={row.capability} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-3 font-medium text-slate-800 dark:text-slate-200">{row.capability}</td>
                  {[row.admin, row.editor, row.user].map((allowed, idx) => (
                    <td key={idx} className="px-4 py-3 text-center">
                      {allowed ? (
                        <Check className="mx-auto h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-label="Allowed" />
                      ) : (
                        <Minus className="mx-auto h-4 w-4 text-slate-300 dark:text-slate-600" aria-label="Restricted" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DataPanel>
    </div>
  );
}
