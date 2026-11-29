import { SITE, SITES, SITE_NAME } from "@/lib/site";
import Link from "next/link";
import { ArrowRight, Award, ClipboardCheck, Download, FileText, Settings2, Store, Ticket, Trophy } from "lucide-react";
import { all, first } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { formatMoney, getSettings } from "@/lib/settings";
import { registrationWindow, type EventRow } from "@/lib/portal/events";
import { logoutAction } from "@/app/actions/auth";
import { getVisaRequestForUser } from "@/lib/visa/server";
import { getCommitteeMembersForUser } from "@/lib/committee/server";
import { CommitteePhotoCard } from "@/components/portal/CommitteePhotoCard";
import PaymentCard from "@/components/portal/PaymentCard";
import { Badge, Card, Empty, Flash, PortalPage, StatusBadge, btnGold, btnPrimary, btnSecondary } from "@/components/portal/ui";
import { portalMetadata } from "@/lib/seo";

export const metadata = portalMetadata("Dashboard");

type SP = Promise<{ ok?: string; error?: string }>;

export default async function DashboardPage({ searchParams }: { searchParams: SP }) {
  const { ok, error } = await searchParams;
  const user = await requireUser("/dashboard");
  const settings = await getSettings();

  const [myEvents, openEvents, conference, booking, releasedCerts] = await Promise.all([
    all<EventRow & { team_name: string | null; member_role: string; payment_status: string }>(
      `SELECT e.*, t.name AS team_name, r.member_role, r.payment_status
         FROM registrations r JOIN events e ON e.id = r.event_id LEFT JOIN teams t ON t.id = r.team_id
        WHERE r.user_id = ? ORDER BY r.registered_at DESC`,
      [user.id]
    ),
    all<EventRow>(
      `SELECT * FROM events WHERE visibility = 'public' AND status = 'active'
         AND id NOT IN (SELECT event_id FROM registrations WHERE user_id = ?) ORDER BY starts_at`,
      [user.id]
    ),
    first<{ id: string; category_label: string; status: string; payment_status: string; payment_amount: number; payment_currency: string }>(
      "SELECT id, category_label, status, payment_status, payment_amount, payment_currency FROM conference_registrations WHERE user_id = ?",
      [user.id]
    ),
    first<{ id: string; organization_name: string; stall_type: string; status: string; payment_status: string; payment_amount: number; payment_currency: string }>(
      "SELECT id, organization_name, stall_type, status, payment_status, payment_amount, payment_currency FROM technext_bookings WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
      [user.id]
    ),
    all<{ scope: string; kind: string }>("SELECT scope, kind FROM certificate_templates WHERE released = 1 AND scope IN ('technext','conference')"),
  ]);
  // Certificates from admin Excel batches, matched to this login's (verified) email.
  const batchCerts = await all<{ id: string; batch_id: string; title: string; event_label: string | null }>(
    `SELECT r.id, r.batch_id, b.title, b.event_label FROM certificate_batch_recipients r
       JOIN certificate_batches b ON b.id = r.batch_id AND b.site = '${SITE}'
       JOIN certificate_templates t ON t.scope = 'batch:' || b.id AND t.released = 1
      WHERE r.email = ? ORDER BY b.created_at DESC`,
    [user.email]
  );
  const invoices = await all<{ id: string; number: string; amount: number; currency: string; issued_at: string; items: string }>(
    `SELECT id, number, amount, currency, issued_at, items FROM invoices WHERE user_id = ? AND purpose IN (${SITES[SITE].payments.map(() => "?").join(",")}) ORDER BY seq DESC`,
    [user.id, ...SITES[SITE].payments]
  );

  const certLinks = releasedCerts.filter(
    (c) =>
      (SITE === "icetite" && c.scope === "conference" && conference?.status === "confirmed") ||
      (SITE === "technext" && c.scope === "technext" && booking?.status === "approved")
  );
  const openToJoin = openEvents.filter((e) => registrationWindow(e) === "open");
  const visaRequest = SITE === "icetite" && conference ? await getVisaRequestForUser(user.id) : null;
  const committeeRoles = await getCommitteeMembersForUser(user.email);

  return (
    <PortalPage
      title={`Welcome, ${user.name.split(" ")[0]}`}
      subtitle={user.email}
      actions={
        <>
          {user.role === "admin" && (
            <Link href="/admin" className={btnPrimary}>
              <Settings2 className="h-4 w-4" /> Admin portal
            </Link>
          )}
          {SITE === "bolt" && (user.role === "evaluator" || user.role === "admin") && (
            <Link href="/evaluate" className={btnSecondary}>
              <ClipboardCheck className="h-4 w-4" /> Evaluate
            </Link>
          )}
          <Link href="/dashboard/profile" className={btnSecondary}>
            Profile
          </Link>
          <form action={logoutAction}>
            <button className={btnSecondary}>Log out</button>
          </form>
        </>
      }
    >
      <Flash ok={ok} error={error} />
      {committeeRoles.length > 0 && (
        <div className="mb-6">
          <CommitteePhotoCard roles={committeeRoles} userEmail={user.email} />
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Conference registration */}
        {SITE === "icetite" && (
          <Card title={<span className="flex items-center gap-2"><Ticket className="h-5 w-5 text-brand-secondary" /> ic-ETITE&apos;28 registration</span>}>
            {conference ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-800">{conference.category_label}</span>
                  <StatusBadge status={conference.status} />
                </div>
                <PaymentCard
                  purpose="conference"
                  refId={conference.id}
                  amount={conference.payment_amount}
                  currency={conference.payment_currency}
                  status={conference.payment_status}
                  back="/dashboard"
                />
                <Link href="/registration/apply" className="text-sm font-semibold text-brand-secondary hover:underline">
                  View or edit registration
                </Link>
              </div>
            ) : settings.visibility.conferenceRegistration ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-slate-600">Register as an author, delegate or participant.</p>
                <Link href="/registration/apply" className={btnGold}>
                  Register <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <Empty>Conference registration will open soon.</Empty>
            )}
          </Card>
        )}

        {/* Visa Invitation Letter */}
        {SITE === "icetite" && conference && (
          <Card
            title={
              <span className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-brand-primary" /> Visa Invitation Letter
              </span>
            }
          >
            <div className="space-y-3">
              {visaRequest ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800">Passport {visaRequest.passport_number}</span>
                    <StatusBadge status={visaRequest.status} />
                  </div>
                  {visaRequest.status === "approved" && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <a href="/api/visa-letter" className={btnPrimary} download>
                        <Download className="h-4 w-4" /> Download Visa Letter (PDF)
                      </a>
                      <Link href="/dashboard/visa" className={btnSecondary}>
                        View Details
                      </Link>
                    </div>
                  )}
                  {visaRequest.status === "pending" && (
                    <div className="space-y-2">
                      <p className="text-sm text-slate-600">Your visa letter request is under admin review.</p>
                      <Link href="/dashboard/visa" className="text-sm font-semibold text-brand-secondary hover:underline block">
                        View or update request particulars →
                      </Link>
                    </div>
                  )}
                  {visaRequest.status === "rejected" && (
                    <div className="space-y-2">
                      <p className="text-sm text-rose-600">
                        {visaRequest.admin_notes ? `Revision needed: ${visaRequest.admin_notes}` : "Your visa letter request was declined."}
                      </p>
                      <Link href="/dashboard/visa" className={btnSecondary}>
                        Update &amp; Resubmit Request
                      </Link>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-slate-600">
                    Traveling from abroad or need an official Indian Conference Visa facilitation letter?
                  </p>
                  <Link href="/dashboard/visa" className={btnSecondary}>
                    Request Visa Invitation Letter →
                  </Link>
                </div>
              )}
            </div>
          </Card>
        )}

        {/* The other two websites share this account */}
        {SITE === "icetite" && (settings.visibility.bolt || settings.visibility.technext) && (
          <Card title="BOLT 3.0 & TechNext '28">
            <p className="text-sm text-slate-600">These have their own websites. Log in there with this same email and password.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {settings.visibility.bolt && (
                <a href={settings.links.bolt} className={btnGold}>
                  BOLT 3.0 hackathon <ArrowRight className="h-4 w-4" />
                </a>
              )}
              {settings.visibility.technext && (
                <a href={settings.links.technext} className={btnSecondary}>
                  TechNext &apos;28 stalls <ArrowRight className="h-4 w-4" />
                </a>
              )}
            </div>
          </Card>
        )}

        {/* TechNext */}
        {SITE === "technext" && (
          <Card title={<span className="flex items-center gap-2"><Store className="h-5 w-5 text-[#F37021]" /> TechNext &apos;28 stall</span>}>
            {booking ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-800">{booking.organization_name}</span>
                  <StatusBadge status={booking.status} />
                </div>
                {booking.status === "pending" && <p className="text-sm text-slate-600">Under review — payment opens once approved.</p>}
                {booking.status === "approved" && (
                  <PaymentCard
                    purpose="technext"
                    refId={booking.id}
                    amount={booking.payment_amount}
                    currency={booking.payment_currency}
                    status={booking.payment_status}
                    back="/dashboard"
                  />
                )}
                <Link href="/register" className="text-sm font-semibold text-brand-secondary hover:underline">
                  View or edit booking
                </Link>
              </div>
            ) : settings.visibility.technextRegistration ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-slate-600">Exhibit your product or project at the industrial expo.</p>
                <Link href="/register" className={btnGold}>
                  Book a stall <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <Empty>Stall bookings will open soon.</Empty>
            )}
          </Card>
        )}

        {/* Events */}
        {SITE === "bolt" && (
          <Card title={<span className="flex items-center gap-2"><Trophy className="h-5 w-5 text-[#B45309]" /> My events</span>} className="lg:col-span-2">
            {myEvents.length === 0 ? (
              <Empty>You haven&apos;t registered for any events yet.</Empty>
            ) : (
              <ul className="divide-y divide-slate-100">
                {myEvents.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <Link href={`/events/${e.slug}`} className="font-bold text-brand-primary hover:underline">
                        {e.title}
                      </Link>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                        {e.participation === "team" ? (e.team_name ? <>Team {e.team_name}{e.member_role === "lead" && <Badge tone="navy">Lead</Badge>}</> : <Badge tone="amber">No team yet</Badge>) : "Individual"}
                        {(e.payment_status === "unpaid" || e.payment_status === "pending") && <StatusBadge status={e.payment_status} />}
                      </div>
                    </div>
                    <Link href={`/events/${e.slug}`} className={btnSecondary}>
                      Open <ArrowRight className="h-4 w-4" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {openToJoin.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">Open for registration</h3>
                <div className="flex flex-wrap gap-2">
                  {openToJoin.map((e) => (
                    <Link key={e.id} href={`/events/${e.slug}`} className={btnGold}>
                      {e.title} <ArrowRight className="h-4 w-4" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </Card>
        )}

        {invoices.length > 0 && (
          <Card title="Invoices" className="lg:col-span-2">
            <ul className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <li key={inv.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                  <div>
                    <div className="font-mono text-sm font-bold text-brand-primary">{inv.number}</div>
                    <div className="text-xs text-slate-500">
                      {(JSON.parse(inv.items) as { description: string }[]).map((i) => i.description).join("; ")} · {formatMoney(inv.amount, inv.currency)}
                    </div>
                  </div>
                  <a href={`/api/invoices?id=${inv.id}`} className={btnSecondary}>
                    Download PDF
                  </a>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {(certLinks.length > 0 || batchCerts.length > 0) && (
          <Card title={<span className="flex items-center gap-2"><Award className="h-5 w-5 text-[#B45309]" /> My certificates</span>} className="lg:col-span-2">
            <div className="flex flex-wrap gap-2">
              {certLinks.map((c) => (
                <a key={`${c.scope}-${c.kind}`} href={`/api/certificates?scope=${c.scope}&kind=${c.kind}`} className={btnPrimary}>
                  {SITE_NAME} {c.kind} certificate
                </a>
              ))}
              {batchCerts.map((c) => (
                <a key={c.id} href={`/api/certificates?scope=${encodeURIComponent(`batch:${c.batch_id}`)}&kind=participation&r=${c.id}`} className={btnPrimary}>
                  {c.event_label || c.title}
                </a>
              ))}
            </div>
            {SITE === "bolt" && <p className="mt-3 text-sm text-slate-500">Event certificates are on each event&apos;s page.</p>}
          </Card>
        )}

      </div>
    </PortalPage>
  );
}
