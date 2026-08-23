import { Badge, Card, StatusBadge } from "@adera/ui/primitives";
import { listUsers } from "@/server/services/admin.service";
import { UserRowActions } from "./user-row-actions";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; status?: string }> }) {
  const sp = await searchParams;
  const users = await listUsers(sp);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-pine-950">Users</h1>
        <p className="mt-1 text-sm text-pine-900/55">Suspend abusive accounts instantly — sessions are revoked on suspension.</p>
      </header>

      <Card className="p-4">
        <form method="get" className="flex flex-wrap gap-2">
          <input
            name="q"
            defaultValue={sp.q ?? ""}
            placeholder="Search name or email…"
            className="h-10 min-w-48 flex-1 rounded-xl border border-pine-900/15 bg-white/80 px-3.5 text-sm focus:outline-none focus:border-pine-600"
          />
          <select name="role" defaultValue={sp.role ?? ""} className="h-10 rounded-xl border border-pine-900/15 bg-white px-3 text-sm">
            <option value="">All roles</option>
            <option value="PARENT">Parents</option>
            <option value="CAREGIVER">Caregivers</option>
            <option value="ADMIN">Admins</option>
          </select>
          <select name="status" defaultValue={sp.status ?? ""} className="h-10 rounded-xl border border-pine-900/15 bg-white px-3 text-sm">
            <option value="">Any status</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
          <button type="submit" className="h-10 rounded-xl bg-pine-900 px-5 text-sm font-medium text-cream-50 hover:bg-pine-800">Filter</button>
        </form>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-pine-900/10 bg-cream-100/60 text-left text-xs uppercase tracking-wide text-pine-900/55">
                <th className="px-5 py-3 font-semibold">User</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Activity</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-pine-900/8">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-cream-100/40">
                  <td className="px-5 py-3">
                    <span className="block font-medium text-pine-950">{u.firstName} {u.lastName}</span>
                    <span className="block text-xs text-pine-900/50">{u.email}</span>
                  </td>
                  <td className="px-4 py-3"><Badge tone={u.role === "ADMIN" ? "violet" : u.role === "CAREGIVER" ? "green" : "blue"}>{u.role}</Badge></td>
                  <td className="px-4 py-3"><StatusBadge status={u.status} /></td>
                  <td className="px-4 py-3 text-xs text-pine-900/60">
                    {u.role === "PARENT" && `${u._count.bookingsAsParent} bookings`}
                    {u.role === "CAREGIVER" &&
                      `${u.caregiverProfile?.completedBookings ?? 0} sessions · ${u.caregiverProfile?.verification.toLowerCase() ?? "no profile"}`}
                    {u.role === "ADMIN" && "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-pine-900/55">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    {u.role !== "ADMIN" && (
                      <UserRowActions userId={u.id} suspended={u.status === "SUSPENDED"} />
                    )}
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-pine-900/50">No users match.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
