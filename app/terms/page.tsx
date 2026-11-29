import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { pageMetadata } from "@/lib/seo";
import { ShieldCheck, Scale, FileText, CheckCircle2, AlertCircle, Building2, HelpCircle } from "lucide-react";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = pageMetadata("/terms", {
  title: "Terms and Conditions | ic-ETITE'28, BOLT 3.0 & TechNext '28",
  description:
    "Official Terms and Conditions governing participation, registration, submissions, and attendance across ic-ETITE'28, BOLT 3.0 Hackathon, and TechNext '28 Expo at VIT Vellore.",
});

export default async function TermsPage() {
  const { legalContent } = await getSettings();

  if (legalContent?.termsHtml && legalContent.termsHtml.trim()) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-800">
        <PageHeader
          badge="Institutional Legal Framework"
          title="Terms & Conditions"
          subtitle="Official policies governing delegate registrations, author submissions, hackathon participation, and exhibition stalls across ic-ETITE'28, BOLT 3.0, and TechNext '28 at Vellore Institute of Technology."
          breadcrumb="Terms & Conditions"
          bgImage="/images/frame_.webp"
        />

        <main className="container-x py-12 sm:py-16">
          <div className="mx-auto max-w-4xl space-y-8">
            {legalContent.termsUpdated && (
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Last Updated: {legalContent.termsUpdated}
              </div>
            )}
            <div
              className="prose prose-slate max-w-none rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm leading-relaxed"
              dangerouslySetInnerHTML={{ __html: legalContent.termsHtml }}
            />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <PageHeader
        badge="Institutional Legal Framework"
        title="Terms & Conditions"
        subtitle="Official policies governing delegate registrations, author submissions, hackathon participation, and exhibition stalls across ic-ETITE'28, BOLT 3.0, and TechNext '28 at Vellore Institute of Technology."
        breadcrumb="Terms & Conditions"
        bgImage="/images/frame_.webp"
      />

      <main className="container-x py-12 sm:py-16">
        <div className="mx-auto max-w-4xl space-y-10">
          {/* Institutional Banner */}
          <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-5 sm:p-6 shadow-sm">
            <div className="flex items-start gap-3.5">
              <Building2 className="mt-0.5 h-6 w-6 shrink-0 text-[#002147]" />
              <div className="space-y-1 text-sm text-slate-700">
                <p className="font-bold text-[#002147]">
                  Unified Institutional Portal · Vellore Institute of Technology (VIT), Vellore
                </p>
                <p className="text-xs leading-relaxed text-slate-600">
                  These Terms and Conditions constitute a legally binding agreement between you (the &ldquo;Participant&rdquo;, &ldquo;Author&rdquo;, &ldquo;Delegate&rdquo;, or &ldquo;Exhibitor&rdquo;) and the organizing bodies under the School of Computer Science Engineering and Information Systems (SCORE), Vellore Institute of Technology, Vellore, Tamil Nadu, India, technically co-sponsored by IEEE.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Navigation Pills */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4 text-xs font-semibold text-slate-600">
            <span className="text-slate-400">Sections:</span>
            <a href="#unified-system" className="rounded-full bg-white px-3 py-1 border border-slate-200 hover:border-[#002147] hover:text-[#002147] transition-colors">1. Unified Identity</a>
            <a href="#conference-rules" className="rounded-full bg-white px-3 py-1 border border-slate-200 hover:border-[#002147] hover:text-[#002147] transition-colors">2. Conference Papers</a>
            <a href="#credentials" className="rounded-full bg-white px-3 py-1 border border-slate-200 hover:border-[#002147] hover:text-[#002147] transition-colors">3. Identity Credentials</a>
            <a href="#bolt-rules" className="rounded-full bg-white px-3 py-1 border border-slate-200 hover:border-[#002147] hover:text-[#002147] transition-colors">4. BOLT 3.0 Hackathon</a>
            <a href="#technext-rules" className="rounded-full bg-white px-3 py-1 border border-slate-200 hover:border-[#002147] hover:text-[#002147] transition-colors">5. TechNext Expo</a>
            <a href="#payments" className="rounded-full bg-white px-3 py-1 border border-slate-200 hover:border-[#002147] hover:text-[#002147] transition-colors">6. Payments &amp; Refunds</a>
            <a href="#conduct" className="rounded-full bg-white px-3 py-1 border border-slate-200 hover:border-[#002147] hover:text-[#002147] transition-colors">7. Code of Conduct</a>
          </div>

          {/* Section 1 */}
          <section id="unified-system" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4 scroll-mt-28">
            <div className="flex items-center gap-2.5 text-base font-bold text-[#002147]">
              <Scale className="h-5 w-5 text-brand-primary" />
              <h2>1. Unified Account &amp; Single Sign-On Infrastructure</h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600">
              <p>
                A single unified account operates across all three official portals: <strong>ic-ETITE&apos;28</strong> (International Conference), <strong>BOLT 3.0</strong> (National Flagship Hackathon), and <strong>TechNext &apos;28</strong> (National Industrial Expo). By creating an account or logging in on any of these platforms, you agree that your login credentials, profile data, and event participation statuses are accessible across the three affiliated event environments.
              </p>
              <p>
                You are responsible for maintaining the confidentiality of your login credentials and are solely liable for all activities performed under your registered email. Sharing account access or submitting falsified credentials will result in immediate disqualification and revocation of event credentials without refund.
              </p>
            </div>
          </section>

          {/* Section 2 */}
          <section id="conference-rules" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4 scroll-mt-28">
            <div className="flex items-center gap-2.5 text-base font-bold text-[#002147]">
              <FileText className="h-5 w-5 text-brand-primary" />
              <h2>2. ic-ETITE&apos;28 Conference Submissions &amp; Author Obligations</h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600">
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Originality &amp; Plagiarism:</strong> All manuscripts submitted to ic-ETITE&apos;28 via Microsoft CMT must represent original, unpublished scholarly research. Any manuscript exhibiting plagiarism exceeding IEEE permissible thresholds or dual submission will be rejected summarily.
                </li>
                <li>
                  <strong>Mandatory Author Registration:</strong> For an accepted paper to be included in the conference proceedings and submitted to IEEE Xplore, at least one author must complete full registration at the applicable author fee tier before the published camera-ready deadline.
                </li>
                <li>
                  <strong>Oral Presentation Requirement:</strong> Accepted papers must be formally presented in-person by an author during their designated technical session. Papers with no designated presenter (&ldquo;No-Show&rdquo;) will be excluded from IEEE Xplore submission under standard IEEE policy.
                </li>
                <li>
                  <strong>IEEE Compliance:</strong> Authors are obligated to execute the electronic IEEE Copyright Form (eCF) and conform strictly to the IEEE conference format and styling specifications.
                </li>
              </ul>
            </div>
          </section>

          {/* Section 3 */}
          <section id="credentials" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4 scroll-mt-28">
            <div className="flex items-center gap-2.5 text-base font-bold text-[#002147]">
              <ShieldCheck className="h-5 w-5 text-brand-primary" />
              <h2>3. Identification Verification &amp; Security Badge Issuance</h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600">
              <p>
                In compliance with campus security regulations and institutional credentialing protocols at Vellore Institute of Technology:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Identity Documentation:</strong> Indian delegates must supply a valid national identity number (Aadhaar, Voter ID, or Government-issued photo ID). International delegates must provide their valid Passport number.
                </li>
                <li>
                  <strong>Institutional Affiliation:</strong> Participants registering under student, scholar, faculty, or VIT internal discount categories must provide their verifiable institutional Roll Number, Employee ID, and Department. Falsification of category will require fee rectification to the standard industry rate or cancellation.
                </li>
                <li>
                  <strong>Portrait Photograph for ID Badges:</strong> Every attendee is required to upload a front-facing portrait photograph that is cropped, centered, and rendered onto their official security ID badge. The badge contains an encrypted scannable barcode used for on-campus verification, session entry, dining hall access, and certificate distribution.
                </li>
              </ul>
            </div>
          </section>

          {/* Section 4 */}
          <section id="bolt-rules" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4 scroll-mt-28">
            <div className="flex items-center gap-2.5 text-base font-bold text-[#002147]">
              <CheckCircle2 className="h-5 w-5 text-brand-primary" />
              <h2>4. BOLT 3.0 Hackathon Participation &amp; Intellectual Property</h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600">
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Team Formation &amp; Code of Fair Play:</strong> Teams must adhere to published size limits (2 to 4 members). All code, design, and models submitted during BOLT 3.0 must be authored during the active hackathon duration. Pre-existing proprietary codebases or third-party work passed off as original effort will result in immediate disqualification.
                </li>
                <li>
                  <strong>Intellectual Property:</strong> Participants retain 100% intellectual property ownership of projects developed during BOLT 3.0. By participating, you grant the organizers a non-exclusive license to showcase, record, photograph, and demonstrate your prototype for non-commercial educational and reporting purposes.
                </li>
                <li>
                  <strong>Jury Decisions:</strong> All decisions rendered by the judging panel and evaluation committee are final and binding.
                </li>
              </ul>
            </div>
          </section>

          {/* Section 5 */}
          <section id="technext-rules" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4 scroll-mt-28">
            <div className="flex items-center gap-2.5 text-base font-bold text-[#002147]">
              <Building2 className="h-5 w-5 text-brand-primary" />
              <h2>5. TechNext &apos;28 Industrial Expo &amp; Stall Allocation</h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600">
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Stall Occupancy &amp; Safety:</strong> Exhibitors must ensure that all demonstrated equipment, hardware prototypes, and industrial apparatus conform strictly to institutional electrical and environmental safety regulations. Open flames, hazardous chemicals, or unauthorized radio interference equipment are strictly prohibited.
                </li>
                <li>
                  <strong>Designated Representatives:</strong> Only credentialed representatives wearing official TechNext badges may staff exhibition booths. Stalls must be manned during all public expo exhibition hours.
                </li>
                <li>
                  <strong>Subletting:</strong> Subletting, sharing, or reassigning allocated stall space to third parties without prior written approval from the Organizing Secretariat is prohibited.
                </li>
              </ul>
            </div>
          </section>

          {/* Section 6 */}
          <section id="payments" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4 scroll-mt-28">
            <div className="flex items-center gap-2.5 text-base font-bold text-[#002147]">
              <AlertCircle className="h-5 w-5 text-brand-primary" />
              <h2>6. Registration Fees, Invoices &amp; Refund Policy</h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600">
              <p>
                All registration and stall booking transactions are processed under official institutional accounting guidelines:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Official Invoices:</strong> Every successful transaction generates an official institutional receipt/invoice carrying a unique identifier and cryptographic verification barcode.
                </li>
                <li>
                  <strong>Non-Refundable Policy for Conference Authors:</strong> Once a paper has been accepted and registered, fees paid for author registrations are non-refundable, as proceedings allocation and editorial scheduling commence immediately upon confirmation.
                </li>
                <li>
                  <strong>Refund Requests for Non-Author Attendees:</strong> Participant or attendee cancellations submitted in writing at least 21 calendar days prior to February 10, 2028, may be eligible for a refund subject to a 20% institutional administrative processing deduction. No refund requests will be accepted after the cutoff deadline.
                </li>
                <li>
                  <strong>Processing Mode:</strong> All approved refunds will be executed via bank transfer back to the source account after the conclusion of the event cycle.
                </li>
              </ul>
            </div>
          </section>

          {/* Section 7 */}
          <section id="conduct" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4 scroll-mt-28">
            <div className="flex items-center gap-2.5 text-base font-bold text-[#002147]">
              <Scale className="h-5 w-5 text-brand-primary" />
              <h2>7. Code of Conduct &amp; Governing Jurisdiction</h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600">
              <p>
                All attendees, speakers, delegates, judges, and exhibitors must adhere to the <strong>IEEE Code of Ethics</strong> and the campus regulations of Vellore Institute of Technology. Harassment, disruptive behavior, academic dishonesty, or damage to university property will result in immediate expulsion from campus without recourse.
              </p>
              <p>
                These Terms and Conditions shall be governed by and construed in accordance with the laws of the Republic of India. Any legal dispute, proceeding, or arbitration arising out of or in connection with these events shall fall under the exclusive jurisdiction of the competent courts in <strong>Vellore, Tamil Nadu, India</strong>.
              </p>
            </div>
          </section>

          {/* Secretariat Contact Box */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-brand-primary" />
                Questions regarding Terms &amp; Conditions?
              </h3>
              <p className="text-xs text-slate-500">
                Contact the Organizing Secretariat at the School of Computer Science Engineering and Information Systems (SCORE), VIT Vellore.
              </p>
            </div>
            <a
              href="mailto:icetiteconference@vit.ac.in"
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#002147] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#002147]/90 transition-all"
            >
              Contact Secretariat
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
