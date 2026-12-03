"use client";

import { useState } from "react";
import { LogOut, X, Users, Sparkles, Menu, Lock, ScrollText } from "lucide-react";
import { HeaderBrand, HeaderIdentitas, HeaderTombol, HeaderPemisah } from "../_components/HeaderDashboard";
import DashboardAnalisis from "./DashboardAnalisis";
import AnalisisLog from "./AnalisisLog";
import ViewPilihSeminar from "./_components/ViewPilihSeminar";
import ViewSegeraHadir from "./_components/ViewSegeraHadir";
import ViewDaftarPeriode from "./_components/ViewDaftarPeriode";
import ViewPengaturanPeriode from "./_components/ViewPengaturanPeriode";
import ViewMasterData from "./_components/ViewMasterData";
import ViewManajemen from "./_components/ViewManajemen";
import ModalVerifikasi from "./_components/ModalVerifikasi";
import ModalHapusPeriode from "./_components/ModalHapusPeriode";
import ModalTambahData from "./_components/ModalTambahData";
import NotifikasiAdmin from "./_components/NotifikasiAdmin";
import ModalUbahPassword from "./_components/ModalUbahPassword";
import { AdminContext } from "./AdminContext";
import { useAdminDashboard } from "./useAdminDashboard";
import { useSession } from "@/lib/auth-client";
import { isAdminUtama } from "@/lib/admin-utama";

export default function AdminDashboard() {
  const admin = useAdminDashboard();
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  // Analisis Log (login and activity logs) is only for the first admin
  const { data: sessionData } = useSession();
  const bolehLihatLog = isAdminUtama(sessionData?.user as { role?: string; username?: string | null } | undefined);
  const {
    handleLogout, currentView, setCurrentView, setActivePeriodeId, isMobileMenuOpen, setIsMobileMenuOpen,
    selectedPendaftar, isVerifikasiModalOpen, showDeleteModal, showAddDataModal, activePeriode,
  } = admin;

  return (
    <AdminContext.Provider value={admin}>
      <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-[#06125C]/20 flex flex-col">
        {/* Navigation */}
        <nav className="w-full z-50 bg-[#06125C] text-white shadow-md sticky top-0">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
            <HeaderBrand portal="Portal Admin" onClick={() => setCurrentView("visual_awal")} />
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <div className="hidden sm:flex items-center gap-1 lg:gap-2">
                <HeaderTombol ikon={Users} label="Master" berbingkai aktif={currentView === "master"} labelDari="md"
                  onClick={() => { setCurrentView("master"); setActivePeriodeId(null); }} />
                <HeaderTombol ikon={Sparkles} label="Analisis" berbingkai aktif={currentView === "analisis"} labelDari="md"
                  onClick={() => { setCurrentView("analisis"); setActivePeriodeId(null); }} />
                {bolehLihatLog && (
                  <HeaderTombol ikon={ScrollText} label="Analisis Log" berbingkai aktif={currentView === "analisis_log"} labelDari="md"
                    onClick={() => { setCurrentView("analisis_log"); setActivePeriodeId(null); }} />
                )}
              </div>

              <HeaderPemisah />
              <NotifikasiAdmin onBuka={() => setIsMobileMenuOpen(false)} />

              {/* Mobile Menu Toggle */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="sm:hidden h-10 w-10 flex items-center justify-center hover:bg-white/10 rounded-lg transition-colors"
                aria-label="Menu"
              >
                {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>

              <HeaderIdentitas nama="Administrator" keterangan="Seminar AKN SV IPB" />
              <div className="hidden sm:flex h-10 w-10 rounded-full bg-blue-500 items-center justify-center text-white text-sm font-bold border-2 border-white shrink-0 mx-1">
                AD
              </div>
              <HeaderTombol ikon={Lock} label="Ubah Password" labelDari="xl" onClick={() => setShowPasswordModal(true)} />
              <HeaderTombol ikon={LogOut} label="Keluar" labelDari="xl" bahaya onClick={handleLogout} />
            </div>
          </div>

          {/* Mobile Dropdown Menu */}
          {isMobileMenuOpen && (
            <div className="sm:hidden bg-[#06125C] border-t border-white/10 px-4 py-4 flex flex-col gap-2 shadow-lg absolute w-full left-0 animate-in fade-in slide-in-from-top-2">
              <button
                onClick={() => { setCurrentView("master"); setActivePeriodeId(null); setIsMobileMenuOpen(false); }}
                className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-colors w-full ${currentView === "master" ? "bg-white/20" : "bg-white/10 hover:bg-white/20"}`}
              >
                <Users size={18} className="text-white" />
                <span className="text-white font-medium">Data Master</span>
              </button>
              <button
                onClick={() => { setCurrentView("analisis"); setActivePeriodeId(null); setIsMobileMenuOpen(false); }}
                className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-colors w-full ${currentView === "analisis" ? "bg-white/20" : "bg-white/10 hover:bg-white/20"}`}
              >
                <Sparkles size={18} className="text-white" />
                <span className="text-white font-medium">Analisis</span>
              </button>
              {bolehLihatLog && (
                <button
                  onClick={() => { setCurrentView("analisis_log"); setActivePeriodeId(null); setIsMobileMenuOpen(false); }}
                  className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-colors w-full ${currentView === "analisis_log" ? "bg-white/20" : "bg-white/10 hover:bg-white/20"}`}
                >
                  <ScrollText size={18} className="text-white" />
                  <span className="text-white font-medium">Analisis Log</span>
                </button>
              )}
            </div>
          )}
        </nav>

        {/* Main Content */}
        <main className="flex-grow flex flex-col max-w-7xl mx-auto w-full px-6 py-8 gap-8">

          {/* =======================================================
              VIEW 5: ANALISIS
              ======================================================= */}
          {currentView === "analisis" && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <DashboardAnalisis onBack={() => setCurrentView("visual_awal")} />
            </div>
          )}

          {/* VIEW 6: ANALISIS LOG */}
          {currentView === "analisis_log" && bolehLihatLog && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <AnalisisLog onBack={() => setCurrentView("visual_awal")} />
            </div>
          )}

          {/* =======================================================
              VIEW 0: VISUAL AWAL (SEMINAR TYPE SELECTION)
              ======================================================= */}
          {currentView === "visual_awal" && <ViewPilihSeminar />}

          {/* =======================================================
              VIEW 0.5: COMING SOON
              ======================================================= */}
          {currentView === "coming_soon" && <ViewSegeraHadir />}

          {/* =======================================================
              VIEW 1: LANDING PAGE (DAFTAR PERIODE)
              ======================================================= */}
          {currentView === "landing" && <ViewDaftarPeriode />}

          {/* =======================================================
              VIEW 2: PENGATURAN PERIODE
              ======================================================= */}
          {currentView === "pengaturan" && activePeriode && <ViewPengaturanPeriode />}

          {/* =======================================================
            VIEW 4: DATA PENGGUNA (MASTER)
            ======================================================= */}
          {currentView === "master" && <ViewMasterData />}

          {/* =======================================================
              VIEW 3: MANAJEMEN MAHASISWA
              ======================================================= */}
          {currentView === "manajemen" && activePeriode && <ViewManajemen />}

        {/* Modal Verifikasi Pendaftaran */}
        {isVerifikasiModalOpen && selectedPendaftar && <ModalVerifikasi />}

        {/* Modal Hapus Periode */}
        {showDeleteModal && activePeriode && <ModalHapusPeriode />}

        {/* Modal Input Data (Mahasiswa / Dosen) */}
        {showAddDataModal && <ModalTambahData />}
        </main>

        {/* Modal Ubah Password */}
        {showPasswordModal && <ModalUbahPassword onClose={() => setShowPasswordModal(false)} onBerhasil={() => admin.fetchData(true)} />}

        {/* Footer */}
        <footer className="bg-slate-100 border-t border-slate-200 py-6 mt-auto z-10 relative">
          <div className="max-w-7xl mx-auto px-6 flex justify-center items-center">
            <p className="text-slate-600 text-sm text-center">
              © {new Date().getFullYear()} Seminar Hub AKN SV IPB University. All rights reserved.
            </p>
          </div>
        </footer>
      </div>
    </AdminContext.Provider>
  );
}
