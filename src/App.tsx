import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastContainer } from './components/common/ToastContainer';
import { ChangePasswordModal } from './components/auth/ChangePasswordModal';
import { LoginView } from './components/auth/LoginView';
import { StudentPortal } from './components/student/StudentPortal';
import { Sidebar } from './components/layout/Sidebar';
import { Navbar } from './components/layout/Navbar';
import { OverviewView } from './components/dashboard/OverviewView';
import { StudentManagementView } from './components/dashboard/StudentManagementView';
import { CoachingView } from './components/dashboard/CoachingView';
import { EtutAppointmentsView } from './components/dashboard/EtutAppointmentsView';
import { AttendanceView } from './components/dashboard/AttendanceView';
import { ExamsView } from './components/dashboard/ExamsView';
import { FinanceView } from './components/dashboard/FinanceView';
import { SettingsView } from './components/dashboard/SettingsView';

const MainContent: React.FC = () => {
  const { currentUser, currentView, isMustChangePassword } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isNewStudentModalOpen, setIsNewStudentModalOpen] = useState(false);

  // If user is not authenticated or explicitly at login view, show Login Screen
  if (!currentUser || currentView === 'login') {
    return <LoginView />;
  }

  // Handle Force Password Change
  if (isMustChangePassword) {
    return <ChangePasswordModal />;
  }

  // Handle Student Self-Service Portal
  if (currentView === 'student-portal' || currentUser.role === 'student') {
    return <StudentPortal />;
  }

  // Admin & Coach Master Dashboard Layout
  return (
    <div className="flex h-screen bg-[#f8f9ff] overflow-hidden">
      {/* Navigation Sidebar (Responsive Drawer on Mobile, Fixed on Desktop) */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setIsMobileSidebarOpen(false);
        }}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Top Header Navbar */}
        <Navbar
          activeTab={activeTab}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
        />

        {/* Scrollable View Container with safe bottom padding for mobile bar */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-6 lg:p-8 pb-24 md:pb-8">
          <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
            {activeTab === 'overview' && (
              <OverviewView
                setActiveTab={setActiveTab}
              />
            )}
            {activeTab === 'students' && (
              <StudentManagementView
                isModalOpen={isNewStudentModalOpen}
                setIsModalOpen={setIsNewStudentModalOpen}
              />
            )}
            {activeTab === 'coaching' && <CoachingView />}
            {activeTab === 'etut' && <EtutAppointmentsView />}
            {activeTab === 'attendance' && <AttendanceView />}
            {activeTab === 'exams' && <ExamsView />}
            {activeTab === 'finance' && <FinanceView />}
            {activeTab === 'settings' && (
              currentUser.role === 'admin' ? (
                <SettingsView />
              ) : (
                <div className="p-12 bg-white rounded-3xl border border-slate-200 text-center max-w-md mx-auto my-8 shadow-xs">
                  <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
                    <span className="material-symbols-outlined text-3xl">admin_panel_settings</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">Yönetici Yetkisi Gerekli</h3>
                  <p className="text-xs text-slate-500 mt-1.5">
                    Sistem ayarları ve personel yönetimi sayfalarına yalnızca <strong>Yönetici (Admin)</strong> rolündeki hesaplar erişebilir.
                  </p>
                  <button
                    onClick={() => setActiveTab('overview')}
                    className="mt-4 px-4 py-2 bg-[#0058be] text-white text-xs font-bold rounded-xl transition hover:bg-[#00479e] cursor-pointer"
                  >
                    Ana Sayfaya Dön
                  </button>
                </div>
              )
            )}
          </div>
        </main>

        {/* Mobile Bottom Quick Navigation Bar (Visible only on mobile screens < 768px) */}
        <nav
          aria-label="Mobil Hızlı Menü"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#091426]/95 backdrop-blur-lg border-t border-slate-800 flex items-center justify-around px-2 py-2 text-white shadow-2xl no-print"
        >
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition ${
              activeTab === 'overview' ? 'text-blue-400 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span className="material-symbols-outlined text-xl">dashboard</span>
            <span className="text-[10px] leading-none">Özet</span>
          </button>

          <button
            onClick={() => setActiveTab('students')}
            className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition ${
              activeTab === 'students' ? 'text-blue-400 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span className="material-symbols-outlined text-xl">group</span>
            <span className="text-[10px] leading-none">Öğrenci</span>
          </button>

          <button
            onClick={() => setActiveTab('coaching')}
            className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition ${
              activeTab === 'coaching' ? 'text-blue-400 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span className="material-symbols-outlined text-xl">psychology</span>
            <span className="text-[10px] leading-none">Koçluk</span>
          </button>

          <button
            onClick={() => setActiveTab('attendance')}
            className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition ${
              activeTab === 'attendance' ? 'text-blue-400 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span className="material-symbols-outlined text-xl">fact_check</span>
            <span className="text-[10px] leading-none">Yoklama</span>
          </button>

          <button
            onClick={() => setActiveTab('exams')}
            className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition ${
              activeTab === 'exams' ? 'text-blue-400 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <span className="material-symbols-outlined text-xl">quiz</span>
            <span className="text-[10px] leading-none">Deneme</span>
          </button>

          <button
            onClick={() => setIsMobileSidebarOpen(true)}
            className="flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl text-slate-400 hover:text-white transition"
          >
            <span className="material-symbols-outlined text-xl">menu</span>
            <span className="text-[10px] leading-none">Tümü</span>
          </button>
        </nav>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <ToastContainer />
      <MainContent />
    </AuthProvider>
  );
}
