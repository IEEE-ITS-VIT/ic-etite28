"use client";

import React, { useState, useTransition } from "react";
import type { CommitteeMemberRow } from "@/lib/committee/types";
import { Award, Camera, Upload, CheckCircle2, User, RefreshCw, X, Download } from "lucide-react";
import { memberUpdateCommitteePhotoAction } from "@/app/actions/committee";

interface CommitteePhotoCardProps {
  roles: CommitteeMemberRow[];
  userEmail: string;
}

export function CommitteePhotoCard({ roles, userEmail }: CommitteePhotoCardProps) {
  const primaryRole = roles[0];
  const [currentPhoto, setCurrentPhoto] = useState<string>(
    primaryRole?.photo_b64 || primaryRole?.photo_url || ""
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newPhotoB64, setNewPhotoB64] = useState<string>("");
  const [successMsg, setSuccessMsg] = useState<string>("");
  const [isPending, startTransition] = useTransition();

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const targetW = 360;
        const targetH = 480;
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d")!;
        const scale = Math.max(targetW / img.width, targetH / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        const x = (targetW - w) / 2;
        const y = (targetH - h) / 2;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, x, y, w, h);
        const comp = canvas.toDataURL("image/jpeg", 0.9);
        setNewPhotoB64(comp);
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSavePhoto = () => {
    if (!newPhotoB64) return;
    startTransition(async () => {
      const fd = new FormData();
      fd.set("photo_b64", newPhotoB64);
      try {
        await memberUpdateCommitteePhotoAction(fd);
        setCurrentPhoto(newPhotoB64);
        setIsModalOpen(false);
        setNewPhotoB64("");
        setSuccessMsg("Your official committee photo has been updated.");
        setTimeout(() => setSuccessMsg(""), 4000);
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : "Failed to update committee photo.");
      }
    });
  };

  if (!primaryRole) return null;

  return (
    <div className="rounded-2xl border border-amber-300/80 bg-gradient-to-br from-amber-50/50 via-white to-amber-50/30 p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200/60 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-amber-500/10 border border-amber-300 flex items-center justify-center text-amber-800">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
              Official Conference Designation
            </span>
            <h3 className="text-base font-black text-[#002147]">
              Conference Committee Member
            </h3>
          </div>
        </div>

        <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
          Faculty &amp; Organizing Body
        </span>
      </div>

      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {successMsg}
        </div>
      )}

      {/* Profile & Designation layout */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
        {/* Photo with Change Photo Trigger */}
        <div className="relative group shrink-0">
          <div className="h-32 w-24 rounded-2xl overflow-hidden border-2 border-[#002147] shadow-md bg-slate-100 flex items-center justify-center">
            {currentPhoto ? (
              <img src={currentPhoto} alt={primaryRole.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex flex-col items-center text-slate-400">
                <User className="h-8 w-8" />
                <span className="text-[8px] font-bold mt-1">NO PHOTO</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="absolute -bottom-2 -right-2 rounded-full bg-[#002147] text-white p-2 shadow-md hover:bg-[#002147]/90 transition-all border-2 border-white"
            title="Change official photo"
          >
            <Camera className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Roles & Positions held */}
        <div className="flex-1 space-y-3 text-center sm:text-left">
          <div className="space-y-1">
            <h4 className="text-lg font-black text-[#002147]">{primaryRole.name}</h4>
            <p className="text-xs text-slate-500 font-medium">{primaryRole.affiliation || "Vellore Institute of Technology"}</p>
          </div>

          {/* List of positions held */}
          <div className="space-y-2">
            {roles.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-amber-200 bg-white p-3 space-y-1 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-amber-900">{r.position_held}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                    {r.committee_name}
                  </span>
                </div>
                {r.department && (
                  <div className="text-[11px] text-slate-600">Department: {r.department}</div>
                )}
              </div>
            ))}
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all"
            >
              <Camera className="h-3.5 w-3.5 text-brand-primary" />
              Update Committee Photo
            </button>

            <a
              href={`/api/admin/id-cards?query=${encodeURIComponent(userEmail)}&download=pdf`}
              download="committee-id-badge.pdf"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#002147] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#002147]/90 transition-all"
            >
              <Download className="h-3.5 w-3.5" />
              Print Official ID Badge
            </a>
          </div>
        </div>
      </div>

      {/* ─── Photo Crop & Upload Modal ─── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl space-y-4 text-center">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Update Official Committee Photo</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Upload a clear, front-facing passport-style portrait. Your photo will be updated across committee listings and printed ID badges.
            </p>

            <div className="h-40 w-30 mx-auto rounded-xl overflow-hidden border-2 border-[#002147] shadow bg-slate-100 flex items-center justify-center">
              {newPhotoB64 || currentPhoto ? (
                <img
                  src={newPhotoB64 || currentPhoto}
                  alt="Preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-10 w-10 text-slate-400" />
              )}
            </div>

            <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
              <Upload className="h-3.5 w-3.5" />
              Select Photo from Device
              <input
                type="file"
                accept="image/jpeg,image/png"
                onChange={handlePhotoSelect}
                className="hidden"
              />
            </label>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePhoto}
                disabled={isPending || !newPhotoB64}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#002147] px-4 py-2 text-xs font-bold text-white hover:bg-[#002147]/90 disabled:opacity-50"
              >
                {isPending && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                Save Updated Photo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
