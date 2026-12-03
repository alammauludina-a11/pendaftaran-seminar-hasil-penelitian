"use client";

import { useState } from "react";
import { Lock, XCircle, CheckCircle2 } from "lucide-react";
import { changePassword } from "../../../../lib/auth-client";

// Modal ubah password untuk admin, sama dengan milik mahasiswa dan dosen.
export default function ModalUbahPassword({ onClose, onBerhasil }: { onClose: () => void; onBerhasil?: () => void }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [passwordError, setPasswordError] = useState("");

  const terkunci = passwordStatus === "loading" || passwordStatus === "success";
  const tutup = () => { if (!terkunci) onClose(); };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 4) {
      setPasswordStatus("error");
      setPasswordError("Password baru minimal 4 karakter.");
      return;
    }
    setPasswordStatus("loading");
    try {
      const res = await changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });
      if (res.error) {
        setPasswordStatus("error");
        setPasswordError(res.error.message || "Gagal mengubah password.");
      } else {
        await fetch("/api/user/save-plain-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plainPassword: newPassword }),
        });
        setPasswordStatus("success");
        // Muat ulang data agar Data Master langsung menampilkan password baru
        onBerhasil?.();
        setTimeout(onClose, 2000);
      }
    } catch (err: unknown) {
      setPasswordStatus("error");
      setPasswordError(err instanceof Error ? err.message : "Gagal mengubah password.");
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={tutup}></div>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden relative z-10 animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-[#06125C] px-6 py-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Lock size={20} />
            Ubah Password
          </h3>
          <button
            onClick={tutup}
            disabled={terkunci}
            className="text-white/70 hover:text-white transition-colors"
          >
            <XCircle size={24} />
          </button>
        </div>

        {passwordStatus === "success" ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={32} />
            </div>
            <h4 className="text-lg font-bold text-slate-800 mb-2">Berhasil!</h4>
            <p className="text-slate-600">Password Anda berhasil diperbarui.</p>
          </div>
        ) : (
          <form onSubmit={handleUpdatePassword} className="p-6 space-y-4">
            {passwordStatus === "error" && (
              <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm border border-red-100 flex items-start gap-3">
                <XCircle size={18} className="shrink-0 mt-0.5" />
                <span>{passwordError}</span>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password Saat Ini</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#06125C]/20 outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password Baru</label>
              <input
                type="password"
                required
                minLength={4}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 4 karakter"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#06125C]/20 outline-none transition-all"
              />
            </div>

            <div className="pt-4 flex gap-3">
              <button
                type="button"
                onClick={tutup}
                disabled={passwordStatus === "loading"}
                className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-bold transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={passwordStatus === "loading"}
                className="flex-1 px-4 py-2.5 bg-[#06125C] hover:bg-[#06125C]/90 text-white rounded-xl text-sm font-bold transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {passwordStatus === "loading" ? "Menyimpan..." : "Simpan Password"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
