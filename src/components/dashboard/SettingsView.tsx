import React, { useState } from 'react';
import { db } from '../../lib/supabase';
import { showToast } from '../common/ToastContainer';

interface SystemSettings {
  // Institution
  institutionName: string;
  contactPhone: string;
  contactEmail: string;
  address: string;
  
  // Academic
  academicYear: string;
  activeTerm: string;
  workingDays: string[];
  workStartTime: string;
  workEndTime: string;

  // Coaching & Appointments
  maxWeeklyAppointmentsPerStudent: number;
  appointmentDurationMinutes: number;
  cancellationHoursLimit: number;
  allowStudentBooking: boolean;

  // Notifications
  smsSenderTitle: string;
  autoAttendanceNotification: boolean;
  autoExamResultNotification: boolean;
  autoPaymentReminder: boolean;
  autoHomeworkNotification: boolean;

  // Security & Portal
  phoneLoginEnabled: boolean;
  sessionTimeoutMinutes: number;
}

const DEFAULT_SETTINGS: SystemSettings = {
  institutionName: 'Pusula Kitabevi & Koçluk Merkezi',
  contactPhone: '0544 987 6543',
  contactEmail: 'iletisim@pusulakitabevi.com',
  address: 'Atatürk Cad. No:42 Kat:2, Çankaya / Ankara',
  
  academicYear: '2024 - 2025',
  activeTerm: '2. Dönem (YKS/LGS Hazırlık)',
  workingDays: ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],
  workStartTime: '09:00',
  workEndTime: '20:00',

  maxWeeklyAppointmentsPerStudent: 2,
  appointmentDurationMinutes: 40,
  cancellationHoursLimit: 2,
  allowStudentBooking: true,

  smsSenderTitle: 'PUSULA',
  autoAttendanceNotification: true,
  autoExamResultNotification: true,
  autoPaymentReminder: true,
  autoHomeworkNotification: true,

  phoneLoginEnabled: true,
  sessionTimeoutMinutes: 60,
};

export const SettingsView: React.FC = () => {
  const [settings, setSettings] = useState<SystemSettings>(() => {
    try {
      const saved = localStorage.getItem('pusula_system_settings');
      if (saved) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.error('Settings parse error', e);
    }
    return DEFAULT_SETTINGS;
  });

  const [activeSubTab, setActiveSubTab] = useState<'general' | 'academic' | 'coaching' | 'notifications' | 'maintenance'>('general');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('pusula_system_settings', JSON.stringify(settings));
    showToast('Sistem Ayarları Kaydedildi', 'Tüm kurumsal ve operasyonel parametreler güncellendi.', 'success');
  };

  const handleResetData = () => {
    if (window.confirm('Tüm veritabanı kayıtları ilk demo/fabrika verilerine sıfırlanacaktır. Devam etmek istiyor musunuz?')) {
      db.resetToInitial();
      showToast('Sistem Sıfırlandı', 'Tüm tablolar ve mock veriler başarıyla yenilendi.', 'info');
    }
  };

  const handleClearAllData = () => {
    if (window.confirm('DİKKAT: Tüm öğrenci, deneme, ödev, finans ve yoklama kayıtları kalıcı olarak temizlenecektir. Sistem canlı kullanıma hazır hale getirilecektir. Devam edilsin mi?')) {
      db.clearAllData();
      showToast('Canlı Veriler Temizlendi', 'Sistem temiz üretim ve gerçek veri girişine hazır.', 'success');
    }
  };

  const toggleWorkingDay = (day: string) => {
    setSettings(prev => {
      const exists = prev.workingDays.includes(day);
      return {
        ...prev,
        workingDays: exists 
          ? prev.workingDays.filter(d => d !== day)
          : [...prev.workingDays, day]
      };
    });
  };

  const allDays = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

  return (
    <div className="space-y-6 max-w-5xl">

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0058be] flex items-center justify-center font-bold">
            <span className="material-symbols-outlined text-2xl">tune</span>
          </div>
          <div>
            <h2 className="text-lg font-black text-[#091426]">Sistem ve Kurum Yapılandırması</h2>
            <p className="text-xs text-slate-500">Kurum bilgileri, randevu politikaları, akademik takvim ve bildirim tercihleri</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="px-5 py-2.5 bg-[#0058be] hover:bg-[#00479e] text-white rounded-xl text-xs font-bold transition shadow flex items-center justify-center gap-1.5 self-start sm:self-auto"
        >
          <span className="material-symbols-outlined text-base">save</span>
          Tüm Ayarları Kaydet
        </button>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveSubTab('general')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-2 ${
            activeSubTab === 'general'
              ? 'bg-[#0058be] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80'
          }`}
        >
          <span className="material-symbols-outlined text-base">apartment</span>
          Kurum & İletişim
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('academic')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-2 ${
            activeSubTab === 'academic'
              ? 'bg-[#0058be] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80'
          }`}
        >
          <span className="material-symbols-outlined text-base">school</span>
          Akademik & Çalışma Saatleri
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('coaching')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-2 ${
            activeSubTab === 'coaching'
              ? 'bg-[#0058be] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80'
          }`}
        >
          <span className="material-symbols-outlined text-base">calendar_month</span>
          Etüt & Randevu Kuralları
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('notifications')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-2 ${
            activeSubTab === 'notifications'
              ? 'bg-[#0058be] text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80'
          }`}
        >
          <span className="material-symbols-outlined text-base">mark_email_read</span>
          Bildirim & SMS Başlığı
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('maintenance')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-2 ${
            activeSubTab === 'maintenance'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'bg-white text-rose-600 hover:bg-rose-50 border border-rose-200/80'
          }`}
        >
          <span className="material-symbols-outlined text-base">cleaning_services</span>
          Veri Bakımı & Canlıya Geçiş
        </button>
      </div>

      {/* SUBTAB 1: Kurum & İletişim Bilgileri */}
      {activeSubTab === 'general' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6 animate-in fade-in">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0058be] flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-xl">corporate_fare</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-[#091426]">Kurum ve Şube Kimliği</h3>
              <p className="text-xs text-slate-400">Raporlarda, veli sözleşmelerinde ve öğrenci portalında görünen kurumsal bilgiler</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Kurum / Şube Resmi Adı *
              </label>
              <input
                type="text"
                value={settings.institutionName}
                onChange={e => setSettings({ ...settings, institutionName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#0058be]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Resmi İletişim & WhatsApp Hattı *
              </label>
              <input
                type="text"
                value={settings.contactPhone}
                onChange={e => setSettings({ ...settings, contactPhone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#0058be]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Kurumsal E-posta Adresi
              </label>
              <input
                type="email"
                value={settings.contactEmail}
                onChange={e => setSettings({ ...settings, contactEmail: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#0058be]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Oturum Zaman Aşımı (Dakika)
              </label>
              <select
                value={settings.sessionTimeoutMinutes}
                onChange={e => setSettings({ ...settings, sessionTimeoutMinutes: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#0058be]"
              >
                <option value={30}>30 Dakika (Yüksek Güvenlik)</option>
                <option value={60}>60 Dakika (Önerilen)</option>
                <option value={120}>2 Saat</option>
                <option value={0}>Zaman Aşımı Yok (Sürekli Açık)</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Kurum Açık Adresi
              </label>
              <textarea
                rows={2}
                value={settings.address}
                onChange={e => setSettings({ ...settings, address: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#0058be]"
              />
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: Akademik Takvim & Çalışma Saatleri */}
      {activeSubTab === 'academic' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6 animate-in fade-in">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-xl">calendar_today</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-[#091426]">Akademik Yıl ve Çalışma Saatleri</h3>
              <p className="text-xs text-slate-400">Aktif eğitim yılı, dönemler ve koçluk etüt çalışma aralıkları</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Aktif Eğitim - Öğretim Yılı
              </label>
              <input
                type="text"
                value={settings.academicYear}
                onChange={e => setSettings({ ...settings, academicYear: e.target.value })}
                placeholder="2024 - 2025"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#0058be]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Aktif Dönem / Kamp
              </label>
              <input
                type="text"
                value={settings.activeTerm}
                onChange={e => setSettings({ ...settings, activeTerm: e.target.value })}
                placeholder="2. Dönem (YKS/LGS)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#0058be]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Günlük Etüt Başlangıç Saati
              </label>
              <input
                type="time"
                value={settings.workStartTime}
                onChange={e => setSettings({ ...settings, workStartTime: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#0058be]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Günlük Etüt Bitiş Saati
              </label>
              <input
                type="time"
                value={settings.workEndTime}
                onChange={e => setSettings({ ...settings, workEndTime: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#0058be]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Haftalık Açık Çalışma Günleri
              </label>
              <div className="flex flex-wrap gap-2">
                {allDays.map(day => {
                  const isSelected = settings.workingDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleWorkingDay(day)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-blue-50 text-[#0058be] border-2 border-[#0058be]'
                          : 'bg-slate-50 text-slate-500 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span className="material-symbols-outlined text-sm">
                        {isSelected ? 'check_box' : 'check_box_outline_blank'}
                      </span>
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: Etüt & Randevu Kuralları */}
      {activeSubTab === 'coaching' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6 animate-in fade-in">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-xl">event_available</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-[#091426]">Birebir Koçluk & Etüt Randevu Kuralları</h3>
              <p className="text-xs text-slate-400">Öğrencilerin randevu alma kısıtlamaları ve seans süreleri</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Öğrenci Başına Haftalık Maksimum Etüt Hakkı
              </label>
              <select
                value={settings.maxWeeklyAppointmentsPerStudent}
                onChange={e => setSettings({ ...settings, maxWeeklyAppointmentsPerStudent: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#0058be]"
              >
                <option value={1}>Haftada 1 Seans</option>
                <option value={2}>Haftada 2 Seans (Önerilen)</option>
                <option value={3}>Haftada 3 Seans</option>
                <option value={4}>Haftada 4 Seans</option>
                <option value={99}>Limitsiz</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Standart Etüt Seans Süresi
              </label>
              <select
                value={settings.appointmentDurationMinutes}
                onChange={e => setSettings({ ...settings, appointmentDurationMinutes: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#0058be]"
              >
                <option value={30}>30 Dakika</option>
                <option value={40}>40 Dakika (Standart Ders)</option>
                <option value={45}>45 Dakika</option>
                <option value={60}>60 Dakika</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Randevu İptal Kuralı (En Geç Kaç Saat Önce?)
              </label>
              <select
                value={settings.cancellationHoursLimit}
                onChange={e => setSettings({ ...settings, cancellationHoursLimit: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#0058be]"
              >
                <option value={1}>1 Saat Önceye Kadar</option>
                <option value={2}>2 Saat Önceye Kadar</option>
                <option value={4}>4 Saat Önceye Kadar</option>
                <option value={24}>24 Saat (1 Gün) Önceye Kadar</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Öğrenci Portalından Randevu Alma
              </label>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, allowStudentBooking: !settings.allowStudentBooking })}
                  className={`w-12 h-6 rounded-full transition-colors relative ${
                    settings.allowStudentBooking ? 'bg-[#0058be]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                      settings.allowStudentBooking ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  />
                </button>
                <span className="text-xs font-bold text-slate-700">
                  {settings.allowStudentBooking ? 'Öğrenciler kendi randevusunu alabilir' : 'Yalnızca Koçlar/Yönetici randevu yazabilir'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: Bildirim & SMS Tercihleri */}
      {activeSubTab === 'notifications' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6 animate-in fade-in">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-xl">campaign</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-[#091426]">Otomatik Bildirim ve İletişim Tercihleri</h3>
              <p className="text-xs text-slate-400">Veli ve öğrencilere otomatik tetiklenen SMS & e-posta bilgilendirmeleri</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                SMS Gönderici Başlığı (Alfanumerik - Max 11 Karakter)
              </label>
              <input
                type="text"
                maxLength={11}
                value={settings.smsSenderTitle}
                onChange={e => setSettings({ ...settings, smsSenderTitle: e.target.value.toUpperCase() })}
                placeholder="PUSULA"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-bold uppercase focus:ring-2 focus:ring-[#0058be]"
              />
              <p className="text-[10px] text-slate-400 mt-1">Örn: PUSULA, AKADEMIK, KOÇLUK</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Telefonla Hızlı Öğrenci Portalı Girişi
              </label>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, phoneLoginEnabled: !settings.phoneLoginEnabled })}
                  className={`w-12 h-6 rounded-full transition-colors relative ${
                    settings.phoneLoginEnabled ? 'bg-[#0058be]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                      settings.phoneLoginEnabled ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  />
                </button>
                <span className="text-xs font-bold text-slate-700">
                  {settings.phoneLoginEnabled ? 'Telefonla şifresiz giriş aktif' : 'Telefonla giriş pasif'}
                </span>
              </div>
            </div>
          </div>

          {/* Automatic Triggers Switches */}
          <div className="pt-2 space-y-3 border-t border-slate-100">
            <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider block">
              Otomatik Bildirim Tetikleyicileri
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 cursor-pointer hover:bg-slate-100/80 transition">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Günlük Devamsızlık Bildirimi</span>
                  <span className="text-[11px] text-slate-500">Öğrenci 'GELMEDİ' işaretlendiğinde veliye anında iletilir.</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoAttendanceNotification}
                  onChange={e => setSettings({ ...settings, autoAttendanceNotification: e.target.checked })}
                  className="w-4 h-4 text-[#0058be] rounded border-slate-300 focus:ring-[#0058be]"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 cursor-pointer hover:bg-slate-100/80 transition">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Deneme Sınavı Sonuç Karnesi</span>
                  <span className="text-[11px] text-slate-500">Sınav netleri ve kurum derecesi veliye SMS ile iletilir.</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoExamResultNotification}
                  onChange={e => setSettings({ ...settings, autoExamResultNotification: e.target.checked })}
                  className="w-4 h-4 text-[#0058be] rounded border-slate-300 focus:ring-[#0058be]"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 cursor-pointer hover:bg-slate-100/80 transition">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Taksit & Ödeme Hatırlatması</span>
                  <span className="text-[11px] text-slate-500">Vadesi yaklaşan veya geciken taksitlerde otomatik uyarı.</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoPaymentReminder}
                  onChange={e => setSettings({ ...settings, autoPaymentReminder: e.target.checked })}
                  className="w-4 h-4 text-[#0058be] rounded border-slate-300 focus:ring-[#0058be]"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 cursor-pointer hover:bg-slate-100/80 transition">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Yeni Ödev & Koçluk Notu</span>
                  <span className="text-[11px] text-slate-500">Koç ödev tanımladığında öğrenci portalına bildirim düşer.</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoHomeworkNotification}
                  onChange={e => setSettings({ ...settings, autoHomeworkNotification: e.target.checked })}
                  className="w-4 h-4 text-[#0058be] rounded border-slate-300 focus:ring-[#0058be]"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 5: Veri Bakımı & Canlıya Geçiş */}
      {activeSubTab === 'maintenance' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6 animate-in fade-in">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-xl">database</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-[#091426]">Sistem Veri Bakımı ve Canlıya Hazırlık</h3>
              <p className="text-xs text-slate-400">Veritabanı temizleme, üretim ortamına sıfırlama ve demo verileri yönetimi</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Clean for Production */}
            <div className="p-5 rounded-2xl bg-rose-50/60 border border-rose-200/80 space-y-3">
              <div className="flex items-center gap-2 text-rose-700">
                <span className="material-symbols-outlined text-xl">delete_sweep</span>
                <h4 className="text-xs font-bold uppercase tracking-wider">Canlıya Geçiş (Tüm Öğrencileri Temizle)</h4>
              </div>
              <p className="text-xs text-rose-900/80">
                Sistemi gerçek öğrencilerle sıfırdan kullanmaya başlamak için tüm örnek öğrenci, ödev, yoklama, deneme ve finans kayıtlarını temizler. Müfredat konuları korunur.
              </p>
              <button
                type="button"
                onClick={handleClearAllData}
                className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">cleaning_services</span>
                Örnek Verileri Temizle & Canlıya Başla
              </button>
            </div>

            {/* Reset to Factory / Demo */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
              <div className="flex items-center gap-2 text-slate-700">
                <span className="material-symbols-outlined text-xl">restart_alt</span>
                <h4 className="text-xs font-bold uppercase tracking-wider">Fabrika Demo Verilerini Geri Yükle</h4>
              </div>
              <p className="text-xs text-slate-600">
                Sistemi ilk haline getirir; örnek öğrenci profilleri, koçlar, deneme sınavları ve finansal sözleşmeler yeniden yüklenir.
              </p>
              <button
                type="button"
                onClick={handleResetData}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">restore</span>
                Fabrika / Demo Verilerini Yükle
              </button>
            </div>

          </div>

          {/* Personnel Management & Delete Section */}
          <div className="pt-6 border-t border-slate-100 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-extrabold text-[#091426] flex items-center gap-2">
                  <span className="material-symbols-outlined text-blue-600 text-base">badge</span>
                  Yönetici & Personel Hesap Yönetimi
                </h4>
                <p className="text-xs text-slate-500">Sistemde kayıtlı aktif yönetici hesaplarını listeleyin ve yönetin</p>
              </div>
              <span className="px-2.5 py-1 bg-blue-50 text-[#0058be] rounded-lg text-xs font-bold">
                Kayıtlı: {db.profiles.filter(p => p.role === 'admin' || p.role === 'coach').length} Yönetici
              </span>
            </div>

            <div className="space-y-2">
              {db.profiles.filter(p => p.role === 'admin' || p.role === 'coach').map(staff => (
                <div key={staff.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm ${staff.role === 'admin' ? 'bg-purple-600' : 'bg-blue-600'}`}>
                      {staff.full_name.charAt(0)}
                    </div>
                    <div>
                      <span className="text-xs font-extrabold text-slate-800 block">{staff.full_name}</span>
                      <span className="text-[11px] text-slate-500">
                        {staff.email} • {staff.phone} ({staff.role === 'admin' ? 'Yönetici (Admin)' : 'Koç / Öğretmen'})
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const staffList = db.profiles.filter(p => p.role === 'admin' || p.role === 'coach');
                      if (staffList.length <= 1) {
                        alert('Sistemde en az 1 yönetici bulunmalıdır. Son yöneticiyi silemezsiniz!');
                        return;
                      }
                      if (window.confirm(`${staff.full_name} isimli personeli sistemden kalıcı olarak silmek istediğinize emin misiniz?`)) {
                        db.deleteStaffProfile(staff.id);
                        showToast('Personel Silindi', `${staff.full_name} kaydı kaldırıldı.`, 'info');
                      }
                    }}
                    className="px-3 py-1.5 bg-rose-50 hover:bg-rose-600 hover:text-white border border-rose-200 text-rose-700 rounded-xl text-xs font-bold transition flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">delete</span>
                    Yöneticiyi Sil
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
