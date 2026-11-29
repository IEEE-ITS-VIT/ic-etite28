"use client";

import { useRef, useState } from "react";
import type { EarlyBird } from "@/lib/pricing";
import { isEarlyBird, priceNow } from "@/lib/pricing";
import SubmitButton from "@/components/portal/SubmitButton";
import { Field, inputCls, labelCls } from "@/components/portal/ui";
import { ShieldCheck, Award, Building, FileText, Camera, Check, Upload, User, Sparkles } from "lucide-react";
import { PhotoCropperModal } from "./PhotoCropperModal";

export interface FeeTier {
  key: string;
  category: string;
  inr: number | null;
  usd: number | null;
  earlyInr?: number | null;
  earlyUsd?: number | null;
  isIeeeDiscount?: boolean;
}

export interface RegData {
  id: string;
  category_key: string;
  residency: string;
  ieee_member: number;
  ieee_number: string | null;
  affiliation: string;
  designation: string | null;
  country: string;
  paper_ids: string | null;
  paper_titles: string | null;
  presenting_author: number;
  status: string;
  payment_status: string;
  payment_amount: number;
  payment_currency: string;
  identity_proof_type?: string | null;
  identity_proof_number?: string | null;
  institution_id_number?: string | null;
  department?: string | null;
  badge_number?: string | null;
  photo_b64?: string | null;
  photo_media_id?: string | null;
}

interface RegistrationFormProps {
  user: {
    name: string;
    email: string;
    institution?: string | null;
    department?: string | null;
  };
  fees: FeeTier[];
  reg?: RegData | null;
  locked: boolean;
  open: boolean;
  earlyBird: EarlyBird;
  action: (formData: FormData) => Promise<void>;
}

function formatInr(amount: number | null | undefined): string {
  if (amount == null) return "—";
  return `INR ${amount.toLocaleString("en-IN")}`;
}

function formatUsd(amount: number | null | undefined): string {
  if (amount == null) return "—";
  return `USD ${amount.toLocaleString("en-US")}`;
}

export function RegistrationForm({ user, fees, reg, locked, open, earlyBird, action }: RegistrationFormProps) {
  const [residency, setResidency] = useState<"indian" | "foreign">(
    (reg?.residency as "indian" | "foreign") || "indian"
  );
  const [categoryKey, setCategoryKey] = useState<string>(
    reg?.category_key || fees[0]?.key || "tier-1"
  );
  const [presentingAuthor, setPresentingAuthor] = useState<"yes" | "no">(
    reg ? (reg.presenting_author === 1 ? "yes" : "no") : "yes"
  );

  // Photo Upload & Live ID Card preview states
  const [photoB64, setPhotoB64] = useState<string>(reg?.photo_b64 || "");
  const [photoPreview, setPhotoPreview] = useState<string>(
    reg?.photo_b64 || (reg?.photo_media_id ? `/api/media/${reg.photo_media_id}` : "")
  );
  const [affiliationVal, setAffiliationVal] = useState<string>(
    reg?.affiliation ?? user.institution ?? ""
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedTier = fees.find((f) => f.key === categoryKey) || fees[0];
  const isIeee = Boolean(
    selectedTier?.isIeeeDiscount ||
      /ieee/i.test(selectedTier?.category || "") ||
      categoryKey.toLowerCase().includes("ieee")
  );
  const isVit = Boolean(
    /vit/i.test(selectedTier?.category || "") ||
      categoryKey.toLowerCase().includes("vit")
  );
  const isStudent = Boolean(
    /student|scholar/i.test(selectedTier?.category || "")
  );
  const isFaculty = Boolean(
    /faculty|academician/i.test(selectedTier?.category || "")
  );
  const isIndustry = Boolean(
    /industry/i.test(selectedTier?.category || "")
  );

  const displayBadgeNum = reg?.badge_number || "ICE28-XXXXX";

  const [rawCropSrc, setRawCropSrc] = useState<string | null>(null);

  // Handles photo selection and opens interactive drag/zoom cropper
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload a portrait image file (JPEG or PNG).");
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      setRawCropSrc(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  return (
    <form action={action} className="space-y-7">
      <fieldset disabled={locked || !open} className="space-y-7">
        {/* ─── Photo Upload & Live ID Card Preview ─── */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Camera className="h-5 w-5 text-brand-primary" />
              <h3 className="text-base font-bold text-slate-800">Identity Card Photo &amp; Badge Preview</h3>
            </div>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              Required for Credential Badge
            </span>
          </div>

          <p className="text-xs text-slate-600">
            Upload a clear, front-facing passport-style portrait. Your face should be visible and centered. The live badge preview shows how your official ID card will be printed for event entry.
          </p>

          <input type="hidden" name="photo_b64" value={photoB64} />

          <div className="grid gap-6 md:grid-cols-2 items-center">
            {/* Upload Control & Guidelines */}
            <div className="space-y-3">
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`relative flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-2xl cursor-pointer transition-all ${
                  photoPreview
                    ? "border-emerald-300 bg-emerald-50/20 hover:border-emerald-400"
                    : "border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-brand-primary"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />

                {photoPreview ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="relative h-32 w-24 rounded-xl overflow-hidden shadow-md border-2 border-emerald-500">
                      <img src={photoPreview} alt="Uploaded face" className="h-full w-full object-cover" />
                      <div className="absolute top-1 right-1 bg-emerald-600 text-white rounded-full p-0.5 shadow">
                        <Check className="h-3.5 w-3.5" />
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-700">Photo Loaded · Click to Change</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-center text-slate-500">
                    <div className="p-3 rounded-full bg-slate-200/80 text-slate-700">
                      <Upload className="h-6 w-6" />
                    </div>
                    <span className="text-sm font-bold text-slate-800">Upload Portrait Photograph</span>
                    <span className="text-xs text-slate-500">JPEG, PNG or WebP (Centered face portrait)</span>
                  </div>
                )}
              </div>

              {/* Face Visibility Checklist */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-[11px] text-slate-600 space-y-1">
                <div className="font-bold text-slate-700 flex items-center gap-1.5 mb-1">
                  <Sparkles className="h-3.5 w-3.5 text-brand-primary" />
                  <span>ID Card Photo Criteria</span>
                </div>
                <div>• Face clearly illuminated with plain or light background</div>
                <div>• Frontal view, head and shoulders visible</div>
                <div>• No sunglasses, glare, or heavy filters</div>
              </div>
            </div>

            {/* Live ID Card Preview Card */}
            <div className="flex flex-col items-center">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Live Badge Preview (How it prints)
              </span>

              <div className="w-64 rounded-2xl border-2 border-slate-300 bg-white shadow-xl overflow-hidden text-center relative flex flex-col justify-between">
                {/* Header banner */}
                <div className="bg-[#002147] text-white py-2 px-3">
                  <div className="text-[11px] font-extrabold tracking-wider">ic-ETITE&apos;28 · VIT VELLORE</div>
                  <div className="text-[9px] text-slate-300">Official Conference Badge</div>
                </div>
                <div className="h-1 bg-[#FFB81C]" />

                {/* Badge Body */}
                <div className="p-3.5 space-y-2.5 flex-1 flex flex-col items-center justify-center">
                  {/* Photo Frame with oval guide */}
                  <div className="relative h-24 w-20 rounded-xl overflow-hidden border-2 border-[#002147] shadow-sm bg-slate-100 flex items-center justify-center">
                    {photoPreview ? (
                      <img src={photoPreview} alt="Badge photo" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center text-slate-400">
                        <User className="h-8 w-8" />
                        <span className="text-[8px] font-semibold mt-0.5">YOUR PHOTO</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="text-sm font-extrabold text-[#002147] line-clamp-1 leading-tight">
                      {user.name || "Delegate Name"}
                    </div>
                    <div className="text-[10px] font-bold text-amber-700 mt-0.5 uppercase tracking-wide">
                      {selectedTier?.category || "Conference Delegate"}
                    </div>
                    <div className="text-[10px] text-slate-600 line-clamp-1 mt-0.5">
                      {affiliationVal || "Vellore Institute of Technology"}
                    </div>
                  </div>

                  {/* Registered Event Tag */}
                  <div className="inline-flex items-center gap-1 rounded-full border border-sky-300 bg-sky-50 px-2.5 py-0.5 text-[10px] font-bold text-sky-800">
                    ic-ETITE&apos;28
                  </div>
                </div>

                {/* Barcode & Unique ID Footer */}
                <div className="bg-slate-50 border-t border-slate-200 p-2.5 space-y-1">
                  {/* Simulated barcode bars */}
                  <div className="h-6 w-44 mx-auto flex items-center justify-center gap-[2px] opacity-85">
                    {Array.from({ length: 36 }).map((_, i) => (
                      <div
                        key={i}
                        className={`bg-slate-900 h-full ${
                          i % 4 === 0 ? "w-1" : i % 3 === 0 ? "w-0.5" : "w-[1.5px]"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="text-[9px] font-mono font-bold text-slate-700 tracking-wider">
                    {displayBadgeNum}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ─── Profile & Residency Section ─── */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <ShieldCheck className="h-5 w-5 text-brand-primary" />
            <h3 className="text-base font-bold text-slate-800">Delegate Profile &amp; Verification</h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Registering as">
              <input value={`${user.name} (${user.email})`} disabled className={inputCls} />
            </Field>

            <Field label="Delegate type *">
              <select
                name="residency"
                value={residency}
                onChange={(e) => setResidency(e.target.value as "indian" | "foreign")}
                className={inputCls}
                required
              >
                <option value="indian">Indian delegate (INR)</option>
                <option value="foreign">Foreign delegate (USD)</option>
              </select>
            </Field>
          </div>

          {/* Dynamic Identity Proof Input */}
          <input
            type="hidden"
            name="identity_proof_type"
            value={residency === "indian" ? "Indian Identity (Aadhaar / Govt ID)" : "Passport"}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            {residency === "indian" ? (
              <Field
                label="Identity proof (Aadhaar / Voter ID / Govt ID number) *"
                hint="Mandatory Indian identity proof verification"
              >
                <input
                  name="identity_proof_number"
                  required
                  defaultValue={reg?.identity_proof_number ?? ""}
                  placeholder="e.g. 12-digit Aadhaar number or Govt ID number"
                  className={inputCls}
                />
              </Field>
            ) : (
              <Field
                label="Passport number (Identity proof) *"
                hint="Mandatory foreign passport verification"
              >
                <input
                  name="identity_proof_number"
                  required
                  defaultValue={reg?.identity_proof_number ?? ""}
                  placeholder="e.g. Valid passport number"
                  className={inputCls}
                />
              </Field>
            )}

            <Field label="Country *">
              <input
                name="country"
                required
                defaultValue={reg?.country ?? (residency === "indian" ? "India" : "")}
                placeholder="Country of residence"
                className={inputCls}
              />
            </Field>
          </div>
        </div>

        {/* ─── Category Selection Section ─── */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Award className="h-5 w-5 text-brand-primary" />
            <h3 className="text-base font-bold text-slate-800">Registration Category</h3>
          </div>

          <div className="space-y-2">
            {fees.map((f) => {
              const checked = categoryKey === f.key;
              const inrPrice = priceNow(f.inr, f.earlyInr, earlyBird);
              const usdPrice = priceNow(f.usd, f.earlyUsd, earlyBird);
              const tierIsIeee = Boolean(f.isIeeeDiscount || /ieee/i.test(f.category));

              return (
                <label
                  key={f.key}
                  className={`flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl border p-4 transition-all ${
                    checked
                      ? "border-brand-primary bg-brand-primary/5 ring-2 ring-brand-primary/20 shadow-sm"
                      : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="category"
                      value={f.key}
                      checked={checked}
                      onChange={() => setCategoryKey(f.key)}
                      required
                      className="h-4 w-4 accent-brand-primary cursor-pointer"
                    />
                    <div>
                      <div className="font-semibold text-slate-900">{f.category}</div>
                      {tierIsIeee && (
                        <span className="inline-block mt-0.5 rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                          IEEE Member Discounted Rate
                        </span>
                      )}
                      {f.category.includes("VIT") && (
                        <span className="inline-block mt-0.5 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                          VIT Internal Delegate Rate
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right text-sm font-bold text-brand-primary">
                    {residency === "indian" ? (
                      <div>
                        {inrPrice.early && (
                          <span className="mr-1.5 text-xs text-slate-400 line-through">
                            {formatInr(f.inr)}
                          </span>
                        )}
                        <span className={inrPrice.early ? "text-emerald-700" : ""}>
                          {formatInr(inrPrice.amount)}
                        </span>
                      </div>
                    ) : (
                      <div>
                        {usdPrice.early && (
                          <span className="mr-1.5 text-xs text-slate-400 line-through">
                            {formatUsd(f.usd)}
                          </span>
                        )}
                        <span className={usdPrice.early ? "text-emerald-700" : ""}>
                          {formatUsd(usdPrice.amount)}
                        </span>
                      </div>
                    )}
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* ─── Institutional Details & Identity Requirements ─── */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building className="h-5 w-5 text-brand-primary" />
            <h3 className="text-base font-bold text-slate-800">Institutional &amp; Membership Identification</h3>
          </div>

          {/* Automatic IEEE Membership field if IEEE member category selected - NO CHECKBOX */}
          <input type="hidden" name="ieee_member" value={isIeee ? "1" : "0"} />
          {isIeee && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-2">
              <Field
                label="IEEE membership number / ID *"
                hint="6 to 12-digit IEEE membership number required for member discount"
              >
                <input
                  name="ieee_number"
                  required
                  defaultValue={reg?.ieee_number ?? ""}
                  placeholder="e.g. 9XXXXXXXX (6-12 digits)"
                  inputMode="numeric"
                  className={inputCls}
                />
              </Field>
            </div>
          )}

          {/* Dynamic Institutional ID / VIT Branch Fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            {isVit ? (
              <>
                <Field
                  label="VIT Branch / School / Department *"
                  hint="Specify your VIT school (e.g. SCOPE, SENSE, SELECT, SMEC, SAS)"
                >
                  <input
                    name="department"
                    required
                    defaultValue={reg?.department ?? user.department ?? ""}
                    placeholder="e.g. SCOPE, SENSE, SELECT"
                    className={inputCls}
                  />
                </Field>
                <Field
                  label="VIT Employee ID / Registration number *"
                  hint="VIT staff employee ID or student registration number"
                >
                  <input
                    name="institution_id_number"
                    required
                    defaultValue={reg?.institution_id_number ?? ""}
                    placeholder="e.g. 5XXXX (Emp ID) or 21BCE0001 (Reg No.)"
                    className={inputCls}
                  />
                </Field>
              </>
            ) : (
              <>
                <Field
                  label={
                    isStudent
                      ? "College roll no. / Student registration number *"
                      : isFaculty
                      ? "Faculty employee ID / Institutional ID *"
                      : isIndustry
                      ? "Corporate employee ID / Work ID *"
                      : "College roll no. / Employee ID / Institutional ID *"
                  }
                  hint="Mandatory identification number for delegate credentials"
                >
                  <input
                    name="institution_id_number"
                    required
                    defaultValue={reg?.institution_id_number ?? ""}
                    placeholder={
                      isStudent
                        ? "e.g. 21BCE1234 or College Roll Number"
                        : "e.g. Employee ID or Institutional Reg No."
                    }
                    className={inputCls}
                  />
                </Field>

                <Field label="Department / Specialization (optional)">
                  <input
                    name="department"
                    defaultValue={reg?.department ?? user.department ?? ""}
                    placeholder="e.g. Computer Science, Electronics, AI"
                    className={inputCls}
                  />
                </Field>
              </>
            )}

            <Field label="Affiliation (institution / organisation) *">
              <input
                name="affiliation"
                required
                value={affiliationVal}
                onChange={(e) => setAffiliationVal(e.target.value)}
                placeholder="University, College, or Company name"
                className={inputCls}
              />
            </Field>

            <Field label="Designation">
              <input
                name="designation"
                defaultValue={reg?.designation ?? ""}
                placeholder="Professor / Research Scholar / Student / Engineer"
                className={inputCls}
              />
            </Field>
          </div>
        </div>

        {/* ─── Paper & Presentation Details (No Checkboxes) ─── */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <FileText className="h-5 w-5 text-brand-primary" />
            <h3 className="text-base font-bold text-slate-800">Conference Paper &amp; Presentation</h3>
          </div>

          <div>
            <span className={labelCls}>Are you the presenting author? *</span>
            <div className="grid gap-3 sm:grid-cols-2 mt-1.5">
              <label
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition-all ${
                  presentingAuthor === "yes"
                    ? "border-brand-primary bg-brand-primary/5 text-brand-primary font-bold ring-2 ring-brand-primary/20"
                    : "border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="presenting_author_choice"
                  value="yes"
                  checked={presentingAuthor === "yes"}
                  onChange={() => setPresentingAuthor("yes")}
                  className="h-4 w-4 accent-brand-primary cursor-pointer"
                />
                <span className="text-sm">Yes, I am the presenting author</span>
              </label>

              <label
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition-all ${
                  presentingAuthor === "no"
                    ? "border-brand-primary bg-brand-primary/5 text-brand-primary font-bold ring-2 ring-brand-primary/20"
                    : "border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="presenting_author_choice"
                  value="no"
                  checked={presentingAuthor === "no"}
                  onChange={() => setPresentingAuthor("no")}
                  className="h-4 w-4 accent-brand-primary cursor-pointer"
                />
                <span className="text-sm">No, co-author / participant delegate</span>
              </label>
            </div>
            <input type="hidden" name="presenting_author" value={presentingAuthor === "yes" ? "1" : "0"} />
          </div>

          <Field
            label={`CMT paper ID(s) ${presentingAuthor === "yes" ? "*" : "(optional)"}`}
            hint={
              presentingAuthor === "yes"
                ? "Comma-separated, e.g. 123, 456 (Required for presenting authors)"
                : "Optional for co-authors or non-presenting participants"
            }
          >
            <input
              name="paper_ids"
              required={presentingAuthor === "yes"}
              defaultValue={reg?.paper_ids ?? ""}
              placeholder="e.g. 123, 456"
              className={inputCls}
            />
          </Field>

          <Field label="Paper title(s)">
            <textarea
              name="paper_titles"
              rows={2}
              defaultValue={reg?.paper_titles ?? ""}
              placeholder="Title of submitted conference paper(s)"
              className={inputCls}
            />
          </Field>
        </div>
      </fieldset>

      {!locked && open && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              name="agree_terms"
              required={!reg}
              defaultChecked={Boolean(reg)}
              className="mt-0.5 h-4 w-4 rounded accent-brand-primary cursor-pointer"
            />
            <span>
              I confirm that all submitted details and identity credentials are true and accurate, and I agree to the{" "}
              <a href="/terms" target="_blank" rel="noopener noreferrer" className="font-bold text-brand-primary underline hover:text-brand-accent">
                Terms &amp; Conditions
              </a>{" "}
              and{" "}
              <a href="/privacy" target="_blank" rel="noopener noreferrer" className="font-bold text-brand-primary underline hover:text-brand-accent">
                Privacy Policy
              </a>{" "}
              governing ic-ETITE&apos;28, BOLT 3.0, and TechNext &apos;28.
            </span>
          </label>
        </div>
      )}

      {!locked && open && (
        <SubmitButton pendingText="Saving…">
          {reg ? "Update registration" : "Register"}
        </SubmitButton>
      )}

      {locked && (
        <p className="text-sm font-medium text-slate-600 bg-slate-100 p-3 rounded-xl text-center">
          Your registration is confirmed. Contact the secretariat for any modifications.
        </p>
      )}

      {rawCropSrc && (
        <PhotoCropperModal
          imageSrc={rawCropSrc}
          title="Crop & Adjust Delegate Badge Photo"
          onCrop={(cropped) => {
            setPhotoB64(cropped);
            setPhotoPreview(cropped);
            setRawCropSrc(null);
          }}
          onClose={() => setRawCropSrc(null)}
        />
      )}
    </form>
  );
}
