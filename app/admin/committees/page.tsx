import { requireAdmin } from "@/lib/auth/session";
import { ensureCommitteeColumns, getAllCommitteeMembers } from "@/lib/committee/server";
import { CommitteeManager } from "@/components/admin/CommitteeManager";

export const metadata = {
  title: "Committees (Excel) | ic-ETITE'28 Admin",
};

export default async function AdminCommitteesPage() {
  await requireAdmin("/admin/committees");
  await ensureCommitteeColumns();

  const members = await getAllCommitteeMembers();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-[#002147]">
          Conference Committee Directory &amp; Excel Management
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Import and manage committee members via Excel (.xlsx) / CSV. Linked members can log in to view their position and update their official photo from their dashboard.
        </p>
      </div>

      <CommitteeManager initialMembers={members} />
    </div>
  );
}
