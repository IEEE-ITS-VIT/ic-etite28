import Link from "next/link";
import { all } from "@/lib/db";
import { formatMoney, getSettings } from "@/lib/settings";
import { fmtIst } from "@/lib/portal/actions";
import { PAYMENT_STATUSES } from "@/lib/payments";
import { deleteConferenceRegistrationAction, processRefundAction, updateConferenceRegistrationAction } from "@/app/actions/admin-records";
import { ensureIdCardColumns } from "@/lib/id-card-template/server";
import ScopeTools from "@/components/admin/ScopeTools";
import SubmitButton from "@/components/portal/SubmitButton";
import { Card, Empty, Flash, PortalPage, Stat, StatusBadge, Table, Td, btnSecondary, inputCls } from "@/components/portal/ui";

const small = `${inputCls} !py-1.5 !text-sm`;

export default async function AdminConferencePage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; q?: string }> }) {
  const { ok, error, q } = await searchParams;
  const settings = await getSettings();
  const like = q ? `%${q}%` : null;
  const rows = await all<{
    id: string;
    name: string;
    email: string;
    phone: string | null;
    category_label: string;
    residency: string;
    ieee_member: number;
    ieee_number: string | null;
    affiliation: string;
    country: string;
    paper_ids: string | null;
    presenting_author: number;
    status: string;
    payment_status: string;
    payment_amount: number;
    payment_currency: string;
    payment_ref: string | null;
    payment_link: string | null;
    identity_proof_type?: string | null;
    identity_proof_number?: string | null;
    institution_id_number?: string | null;
    department?: string | null;
    badge_number?: string | null;
    photo_b64?: string | null;
    photo_media_id?: string | null;
    admin_notes: string | null;
    created_at: string;
  }>(
    `SELECT c.*, u.name, u.email, u.phone FROM conference_registrations c JOIN users u ON u.id = c.user_id
      ${like ? "WHERE u.name LIKE ? OR u.email LIKE ? OR c.paper_ids LIKE ? OR c.affiliation LIKE ?" : ""} ORDER BY c.created_at DESC`,
    like ? [like, like, like, like] : []
  );
  await ensureIdCardColumns();
  const totals = await all<{ status: string; payment_status: string; n: number }>("SELECT status, payment_status, COUNT(*) AS n FROM conference_registrations GROUP BY status, payment_status");
  const sum = (f: (t: (typeof totals)[number]) => boolean) => totals.filter(f).reduce((a, t) => a + t.n, 0);

  return (
    <PortalPage title="Conference registrations" subtitle="Confirm delegates once payment is reconciled." width="max-w-7xl">
      <Flash ok={ok} error={error} />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Registrations" value={sum(() => true)} />
        <Stat label="Confirmed" value={sum((t) => t.status === "confirmed")} />
        <Stat label="Payment due" value={sum((t) => t.payment_status === "unpaid" || t.payment_status === "pending")} />
        <Stat label="Paid" value={sum((t) => t.payment_status === "paid")} />
      </div>
      <Card
        title="Registrations"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/visa"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Visa letters →
            </Link>
            <a
              href="/api/admin/export?scope=conference&format=xlsx"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export Excel (.xlsx)
            </a>
            <form className="flex gap-2">
              <input name="q" defaultValue={q} placeholder="Name, email, paper ID, affiliation" className={`${small} !w-72`} />
              <button className={btnSecondary}>Search</button>
            </form>
          </div>
        }
      >
        {rows.length === 0 ? (
          <Empty>No registrations{q ? " match that search" : " yet"}.</Empty>
        ) : (
          <Table head={["Delegate", "Category", "Paper", "Amount", "Update"]}>
            {rows.map((r) => {
              const cleanNote = (r.admin_notes ?? "").replace(/\s*\[ID:[\s\S]*?(?:\]|$)/gi, "").trim();

              // Extract identity metadata if columns were not populated
              let parsedIdProofType = r.identity_proof_type;
              let parsedIdProofNum = r.identity_proof_number;
              let parsedInstId = r.institution_id_number;
              let parsedDept = r.department;

              if (!parsedIdProofNum && r.admin_notes) {
                const matchMeta = /\[ID:\s*([^0-9|]+)?\s*([0-9a-zA-Z\-_/]+)(?:\s*\|\s*Reg\/Emp:\s*([^|\]]+))?(?:\s*\|\s*Dept:\s*([^\]]*))?\]?/i.exec(r.admin_notes);
                if (matchMeta) {
                  parsedIdProofType = matchMeta[1]?.trim() || parsedIdProofType || "Identity Proof";
                  parsedIdProofNum = matchMeta[2]?.trim() || parsedIdProofNum;
                  parsedInstId = matchMeta[3]?.trim() || parsedInstId;
                  parsedDept = matchMeta[4]?.trim() || parsedDept;
                }
              }

              return (
              <tr key={r.id} id={`r-${r.id}`} className="scroll-mt-28">
                <Td>
                  <div className="flex items-start gap-2.5">
                    <div className="h-10 w-8 shrink-0 rounded overflow-hidden border border-slate-300 bg-slate-100 flex items-center justify-center">
                      {r.photo_b64 || r.photo_media_id ? (
                        <img
                          src={r.photo_b64 || `/api/media/${r.photo_media_id}`}
                          alt={r.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="text-[8px] font-bold text-slate-400 text-center">NO PIC</div>
                      )}
                    </div>
                    <div>
                      <div className="font-semibold text-slate-800">{r.name}</div>
                      <div className="text-xs text-slate-500">
                        {r.email}
                        {r.phone && ` · ${r.phone}`}
                      </div>
                      <div className="text-xs text-slate-500">
                        {r.affiliation}, {r.country}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                        <span>{fmtIst(r.created_at)}</span>
                        {r.badge_number && (
                          <span className="font-mono text-[10px] font-bold text-[#002147] bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                            {r.badge_number}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Td>
                <Td>
                  <div className="font-semibold text-slate-800">{r.category_label}</div>
                  <div className="text-xs text-slate-500">
                    {r.residency === "foreign" ? "Foreign delegate (USD)" : "Indian delegate (INR)"}
                    {r.ieee_member ? ` · IEEE ${r.ieee_number ?? ""}` : ""}
                  </div>
                  {(parsedIdProofNum || parsedInstId) && (
                    <div className="mt-1.5 space-y-1 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-700 border border-slate-200">
                      {parsedIdProofNum && (
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider">
                            {parsedIdProofType || (r.residency === "foreign" ? "Passport" : "Govt ID")}:
                          </span>
                          <span className="font-mono font-bold text-slate-900 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                            {parsedIdProofNum}
                          </span>
                        </div>
                      )}
                      {parsedInstId && (
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider">Reg / Emp ID:</span>
                          <span className="font-mono font-bold text-slate-800 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                            {parsedInstId}
                          </span>
                          {parsedDept && (
                            <span className="text-[10px] text-slate-500 font-medium">({parsedDept})</span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </Td>
                <Td>
                  {r.paper_ids ?? "—"}
                  {r.presenting_author ? <div className="text-xs text-slate-500">Presenting author</div> : null}
                </Td>
                <Td className="whitespace-nowrap font-semibold">{formatMoney(r.payment_amount, r.payment_currency)}</Td>
                <Td>
                  <form action={updateConferenceRegistrationAction} className="grid min-w-[300px] grid-cols-2 gap-1.5">
                    <input type="hidden" name="id" value={r.id} />
                    <select name="status" defaultValue={r.status} className={small} aria-label="Registration status">
                      {["pending", "confirmed", "cancelled"].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    {r.payment_status === "paid" ? (
                      <div className="flex flex-col gap-1">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold bg-green-100 text-green-800 border border-green-200">
                          ✓ Paid (Locked)
                        </span>
                        <input type="hidden" name="payment_status" value="paid" />
                      </div>
                    ) : r.payment_status === "refunded" ? (
                      <div className="flex flex-col gap-1">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200">
                          Refunded
                        </span>
                        <input type="hidden" name="payment_status" value="refunded" />
                      </div>
                    ) : (
                      <select name="payment_status" defaultValue={r.payment_status} className={small} aria-label="Payment status">
                        {PAYMENT_STATUSES.filter((s) => s !== "paid" || settings.payments.provider !== "vit").map((s) => (
                          <option key={s} value={s}>
                            {s.replace("_", " ")}
                          </option>
                        ))}
                      </select>
                    )}
                    <input name="payment_ref" defaultValue={r.payment_ref ?? ""} placeholder="Ref / UTR" className={small} />
                    <input name="payment_link" type="url" defaultValue={r.payment_link ?? ""} placeholder="Payment link" className={small} />
                    <input name="admin_notes" defaultValue={cleanNote} placeholder="Internal note" className={`${small} col-span-2`} />
                    <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        <SubmitButton className={btnSecondary} pendingText="…">
                          Save
                        </SubmitButton>
                        <StatusBadge status={r.status} />
                        <StatusBadge status={r.payment_status} />
                      </div>

                      <a
                        href={`/api/admin/id-cards?id=${r.id}&download=pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#002147] hover:underline bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg border border-blue-200 transition-colors"
                      >
                        Print ID Card (PDF)
                      </a>
                    </div>
                  </form>

                  {r.payment_status === "paid" && (
                    <details className="mt-2 rounded-lg border border-rose-200 bg-rose-50/60 p-2.5">
                      <summary className="cursor-pointer text-xs font-bold text-rose-700 hover:text-rose-800 flex items-center justify-between">
                        <span>Refund Registration</span>
                        <span className="text-[10px] font-normal text-rose-600">ieeeitsvitscore Password</span>
                      </summary>
                      <form action={processRefundAction} className="mt-2 space-y-2 pt-2 border-t border-rose-200/80">
                        <input type="hidden" name="purpose" value="conference" />
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="back" value={`/admin/conference#r-${r.id}`} />
                        <input name="refund_password" type="password" required className={`${small} !bg-white`} placeholder="Refund authorization password" />
                        <input name="refund_reason" type="text" className={`${small} !bg-white`} placeholder="Refund reason (optional)" />
                        <SubmitButton
                          className="!bg-rose-600 hover:!bg-rose-700 text-white !py-1 !px-2.5 !text-xs font-bold rounded"
                          pendingText="Refunding…"
                          confirm={`Refund ${formatMoney(r.payment_amount, r.payment_currency)} to ${r.name}?`}
                        >
                          Confirm Refund
                        </SubmitButton>
                      </form>
                    </details>
                  )}

                  {r.payment_status === "refunded" && (
                    <div className="mt-2.5 rounded-xl border border-red-200 bg-red-50/80 p-2.5">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-red-900">Registration Refunded</span>
                          <span className="text-[10px] font-semibold text-red-700 bg-red-100 px-1.5 py-0.5 rounded border border-red-200">
                            Eligible for Deletion
                          </span>
                        </div>
                        <p className="text-[11px] text-red-700 leading-tight">
                          Delete this refunded record to allow the delegate to submit a fresh registration.
                        </p>
                        <form action={deleteConferenceRegistrationAction} className="pt-1">
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="back" value="/admin/conference" />
                          <SubmitButton
                            className="w-full !bg-red-700 hover:!bg-red-800 !text-white !py-1.5 !px-3 !text-xs font-bold rounded-lg shadow-sm"
                            pendingText="Deleting…"
                            confirm={`Permanently delete refunded registration for ${r.name} (${r.email})? This action cannot be undone and will allow the user to register again.`}
                          >
                            Delete &amp; Allow Re-registration
                          </SubmitButton>
                        </form>
                      </div>
                    </div>
                  )}
                </Td>
              </tr>
              );
            })}
          </Table>
        )}
      </Card>
      <ScopeTools scope="conference" back="/admin/conference" label="delegates" />
    </PortalPage>
  );
}
