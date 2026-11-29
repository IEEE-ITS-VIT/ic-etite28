import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { pageMetadata } from "@/lib/seo";
import { Shield, Lock, Eye, Database, FileCheck, UserCheck, HelpCircle, Building } from "lucide-react";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = pageMetadata("/privacy", {
  title: "Privacy Policy | ic-ETITE'28, BOLT 3.0 & TechNext '28",
  description:
    "Official Privacy Policy detailing data collection, identity verification, photo badging, and data protection practices across ic-ETITE'28, BOLT 3.0, and TechNext '28 at VIT Vellore.",
});

export default async function PrivacyPage() {
  const { legalContent } = await getSettings();

  if (legalContent?.privacyHtml && legalContent.privacyHtml.trim()) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-800">
        <PageHeader
          badge="Data Protection & Governance"
          title="Privacy Policy"
          subtitle="Institutional data protection practices and compliance governing personal identification, portrait photography, academic submissions, and credentials across ic-ETITE'28, BOLT 3.0, and TechNext '28 at Vellore Institute of Technology."
          breadcrumb="Privacy Policy"
          bgImage="/images/frame_.webp"
        />

        <main className="container-x py-12 sm:py-16">
          <div className="mx-auto max-w-4xl space-y-8">
            {legalContent.privacyUpdated && (
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Last Updated: {legalContent.privacyUpdated}
              </div>
            )}
            <div
              className="prose prose-slate max-w-none rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm leading-relaxed"
              dangerouslySetInnerHTML={{ __html: legalContent.privacyHtml }}
            />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <PageHeader
        badge="Data Protection & Governance"
        title="Privacy Policy"
        subtitle="Institutional data protection practices and compliance governing personal identification, portrait photography, academic submissions, and credentials across ic-ETITE'28, BOLT 3.0, and TechNext '28 at Vellore Institute of Technology."
        breadcrumb="Privacy Policy"
        bgImage="/images/frame_.webp"
      />

      <main className="container-x py-12 sm:py-16">
        <div className="mx-auto max-w-4xl space-y-10">
          {/* Institutional Compliance Notice */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 sm:p-6 shadow-sm">
            <div className="flex items-start gap-3.5">
              <Shield className="mt-0.5 h-6 w-6 shrink-0 text-emerald-800" />
              <div className="space-y-1 text-sm text-slate-700">
                <p className="font-bold text-emerald-950">
                  Institutional Data Protection Statement · VIT Vellore &amp; IEEE Technical Co-Sponsorship
                </p>
                <p className="text-xs leading-relaxed text-slate-600">
                  This Privacy Policy delineates the standards and procedures under which personal information, biometric portrait photographs, and identity verification credentials are collected, securely processed, and managed by Vellore Institute of Technology (VIT), Vellore, Tamil Nadu, India, in alignment with India&apos;s Digital Personal Data Protection (DPDP) Act and IEEE Data Privacy Standards.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Navigation Pills */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4 text-xs font-semibold text-slate-600">
            <span className="text-slate-400">Sections:</span>
            <a href="#data-collected" className="rounded-full bg-white px-3 py-1 border border-slate-200 hover:border-[#002147] hover:text-[#002147] transition-colors">1. Data Collected</a>
            <a href="#purpose" className="rounded-full bg-white px-3 py-1 border border-slate-200 hover:border-[#002147] hover:text-[#002147] transition-colors">2. Purpose of Processing</a>
            <a href="#photo-identity" className="rounded-full bg-white px-3 py-1 border border-slate-200 hover:border-[#002147] hover:text-[#002147] transition-colors">3. Photo &amp; ID Badging</a>
            <a href="#tri-portal" className="rounded-full bg-white px-3 py-1 border border-slate-200 hover:border-[#002147] hover:text-[#002147] transition-colors">4. Tri-Portal Architecture</a>
            <a href="#security" className="rounded-full bg-white px-3 py-1 border border-slate-200 hover:border-[#002147] hover:text-[#002147] transition-colors">5. Storage &amp; Security</a>
            <a href="#retention" className="rounded-full bg-white px-3 py-1 border border-slate-200 hover:border-[#002147] hover:text-[#002147] transition-colors">6. Data Retention</a>
            <a href="#rights" className="rounded-full bg-white px-3 py-1 border border-slate-200 hover:border-[#002147] hover:text-[#002147] transition-colors">7. Participant Rights</a>
          </div>

          {/* Section 1 */}
          <section id="data-collected" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4 scroll-mt-28">
            <div className="flex items-center gap-2.5 text-base font-bold text-[#002147]">
              <Eye className="h-5 w-5 text-brand-primary" />
              <h2>1. Personal Information We Collect</h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600">
              <p>
                To administer registration, paper evaluation, campus security clearance, and official credential generation, we collect:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Contact &amp; Account Profiles:</strong> Full legal name, verified institutional or academic email address, telephone number, city, and country of residence.
                </li>
                <li>
                  <strong>Academic &amp; Institutional Credentials:</strong> Affiliation (university, college, research laboratory, or company), designation, academic department/school, year of study, and institutional student roll number or employee ID.
                </li>
                <li>
                  <strong>Statutory Identification Proof:</strong> In compliance with security standards on the VIT Vellore campus, Indian delegates submit national identity proof numbers (Aadhaar or Government ID), while foreign delegates submit valid Passport numbers.
                </li>
                <li>
                  <strong>Portrait Photographs:</strong> High-resolution front-facing portrait photographs uploaded by participants or committee members for official ID card badge rendering and security verification.
                </li>
                <li>
                  <strong>Scholarly &amp; Event Metadata:</strong> Microsoft CMT Paper IDs, submitted paper titles, co-author affiliations, hackathon team affiliations, project descriptions, and stall booking specifications.
                </li>
                <li>
                  <strong>Financial Transaction References:</strong> Bank transaction reference numbers (UTR), payment dates, and billing addresses required for issuing statutory tax invoices and verifying fee remittances.
                </li>
              </ul>
            </div>
          </section>

          {/* Section 2 */}
          <section id="purpose" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4 scroll-mt-28">
            <div className="flex items-center gap-2.5 text-base font-bold text-[#002147]">
              <FileCheck className="h-5 w-5 text-brand-primary" />
              <h2>2. Purpose &amp; Legal Basis of Processing</h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600">
              <p>We process your personal information strictly for the following educational and organizational purposes:</p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Event Administration &amp; Identity Verification:</strong> Validating delegate eligibility, verifying student or IEEE member discounted rates, and coordinating on-campus access.
                </li>
                <li>
                  <strong>Credential Badging &amp; Scannable Barcodes:</strong> Generating personalized laminated security ID badges embedded with unique alphanumeric numbers and scannable verification barcodes for campus security checkpoints, technical session halls, and dining facilities.
                </li>
                <li>
                  <strong>Conference Proceedings &amp; Indexing:</strong> Author details and metadata associated with accepted conference papers are processed for inclusion in official conference proceedings and technical transmission to IEEE Xplore.
                </li>
                <li>
                  <strong>Statutory Invoicing &amp; Certificates:</strong> Issuing formal institutional tax invoices/receipts and generating verifiable participation, presentation, and merit certificates.
                </li>
                <li>
                  <strong>Visa Invitation Support:</strong> Processing verified identity details to issue official institutional invitation letters for international delegates requiring Indian conference visas.
                </li>
              </ul>
            </div>
          </section>

          {/* Section 3 */}
          <section id="photo-identity" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4 scroll-mt-28">
            <div className="flex items-center gap-2.5 text-base font-bold text-[#002147]">
              <UserCheck className="h-5 w-5 text-brand-primary" />
              <h2>3. Photograph Uploads &amp; ID Card Badge Verification</h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600">
              <p>
                The security protocol of ic-ETITE&apos;28, BOLT 3.0, and TechNext &apos;28 requires photo-verified access to ensure attendee safety and institutional compliance:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  Uploaded photographs are processed directly through an in-browser cropping and centering canvas tool, converting the image into a standardized 3:4 portrait format.
                </li>
                <li>
                  Photographs are stored securely in encrypted binary formats and are rendered exclusively onto official attendee badges, committee member credentials, and internal administrative check-in consoles.
                </li>
                <li>
                  Under no circumstances are attendee photographs shared with third-party advertising networks or commercial brokers.
                </li>
              </ul>
            </div>
          </section>

          {/* Section 4 */}
          <section id="tri-portal" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4 scroll-mt-28">
            <div className="flex items-center gap-2.5 text-base font-bold text-[#002147]">
              <Database className="h-5 w-5 text-brand-primary" />
              <h2>4. Tri-Portal Architecture &amp; Data Integration</h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600">
              <p>
                To provide a unified attendee experience, <strong>ic-ETITE&apos;28</strong>, <strong>BOLT 3.0</strong>, and <strong>TechNext &apos;28</strong> share a centralized user identity database hosted on secure Cloudflare D1 distributed infrastructure.
              </p>
              <p>
                When you create an account on any of the three websites, your profile allows seamless authentication across all three platforms without requiring separate logins. Administrative access is governed by strict Role-Based Access Control (RBAC), ensuring that only authorized academic organizers and faculty coordinators have access to delegate records.
              </p>
            </div>
          </section>

          {/* Section 5 */}
          <section id="security" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4 scroll-mt-28">
            <div className="flex items-center gap-2.5 text-base font-bold text-[#002147]">
              <Lock className="h-5 w-5 text-brand-primary" />
              <h2>5. Data Storage, Encryption &amp; Security Standards</h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600">
              <p>
                We employ comprehensive institutional security protocols to prevent unauthorized access, alteration, or disclosure:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Cryptographic Hashing:</strong> Passwords are encrypted using robust salted one-way hashing algorithms. We do not store plaintext passwords.
                </li>
                <li>
                  <strong>Transport Layer Security:</strong> All data transmitted between your browser and our servers is secured with TLS 1.3 encryption.
                </li>
                <li>
                  <strong>Database Gateway Security:</strong> Cloudflare D1 database instances are isolated and accessible only via authenticated internal API gateways with strict token verification.
                </li>
                <li>
                  <strong>Audit Logging:</strong> Administrative actions, status updates, and refund approvals are tracked with non-repudiation audit trails recording administrator identities and timestamps.
                </li>
              </ul>
            </div>
          </section>

          {/* Section 6 */}
          <section id="retention" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4 scroll-mt-28">
            <div className="flex items-center gap-2.5 text-base font-bold text-[#002147]">
              <Building className="h-5 w-5 text-brand-primary" />
              <h2>6. Data Retention Policy</h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600">
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Security Badges &amp; Identity Proofs:</strong> Statutory identity proof numbers and badge photographs are archived following the completion of post-event administrative audits.
                </li>
                <li>
                  <strong>Academic &amp; Publication Records:</strong> Conference paper citations, author names, and publication metadata are retained permanently as part of the scholarly scientific record in compliance with IEEE publishing archives.
                </li>
                <li>
                  <strong>Financial &amp; Invoicing Records:</strong> Transaction histories and invoices are retained for the statutory period mandated by Indian tax and accounting regulations.
                </li>
              </ul>
            </div>
          </section>

          {/* Section 7 */}
          <section id="rights" className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4 scroll-mt-28">
            <div className="flex items-center gap-2.5 text-base font-bold text-[#002147]">
              <Shield className="h-5 w-5 text-brand-primary" />
              <h2>7. Participant Rights &amp; Grievance Redressal</h2>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600">
              <p>
                In accordance with applicable data protection legislation, you are entitled to:
              </p>
              <ul className="list-disc pl-5 space-y-2">
                <li>Access and review the personal information associated with your profile via your portal dashboard.</li>
                <li>Request rectification of inaccurate affiliation, designation, or identity records prior to badge printing.</li>
                <li>Request deletion of your account (subject to academic publication obligations and financial audit retention laws).</li>
              </ul>
            </div>
          </section>

          {/* Contact & Grievance Officer */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-brand-primary" />
                Data Protection &amp; Privacy Inquiries
              </h3>
              <p className="text-xs text-slate-500">
                School of Computer Science Engineering and Information Systems (SCORE), Vellore Institute of Technology, Katpadi, Vellore 632014, Tamil Nadu, India.
              </p>
            </div>
            <a
              href="mailto:icetiteconference@vit.ac.in"
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#002147] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#002147]/90 transition-all"
            >
              Contact Data Protection Officer
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
