import React, { useState } from 'react';
import { db } from '../../../lib/supabase';
import { ShortTermEtutRegistration, PaymentMethod } from '../../../types';
import { showToast } from '../../common/ToastContainer';
import { sanitizeInput, validatePhone } from '../../../lib/security';

const PACKAGE_PRESETS: {
  type: 'daily' | '3_days' | 'weekly' | '15_days' | 'monthly_guest';
  label: string;
  days: number;
  suggestedPrice: number;
}[] = [
  { type: 'daily', label: 'Günübirlik (1 Gün)', days: 1, suggestedPrice: 150 },
  { type: '3_days', label: '3 Günlük Paket', days: 3, suggestedPrice: 400 },
  { type: 'weekly', label: '1 Haftalık (7 Gün)', days: 7, suggestedPrice: 850 },
  { type: '15_days', label: '15 Günlük Paket', days: 15, suggestedPrice: 1600 },
  { type: 'monthly_guest', label: '1 Aylık Misafir Etüt', days: 30, suggestedPrice: 2800 },
];

export const ShortTermEtutSection: React.FC = () => {
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    guestName: '',
    phone: '',
    packageType: 'daily' as 'daily' | '3_days' | 'weekly' | '15_days' | 'monthly_guest',
    packageLabel: 'Günübirlik (1 Gün)',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    durationDays: 1,
    feePaid: 150,
    paymentMethod: 'cash' as PaymentMethod,
    notes: 'Kütüphane & Bireysel Çalışma Masası'
  });

  const registrations = db.shortTermRegistrations;

  // Auto-calculate end date when package or start date changes
  const handlePackageChange = (packageType: any) => {
    const found = PACKAGE_PRESETS.find(p => p.type === packageType);
    if (found) {
      const start = new Date(formData.startDate);
      const end = new Date(start);
      end.setDate(end.getDate() + (found.days - 1));

      setFormData(prev => ({
        ...prev,
        packageType: found.type,
        packageLabel: found.label,
        durationDays: found.days,
        feePaid: found.suggestedPrice,
        endDate: end.toISOString().split('T')[0]
      }));
    }
  };

  const handleStartDateChange = (newStartDate: string) => {
    const start = new Date(newStartDate);
    const end = new Date(start);
    end.setDate(end.getDate() + (formData.durationDays - 1));

    setFormData(prev => ({
      ...prev,
      startDate: newStartDate,
      endDate: end.toISOString().split('T')[0]
    }));
  };

  // Metrics
  const todayStr = new Date().toISOString().split('T')[0];
  const today = new Date(todayStr);

  const activeRegistrations = registrations.filter(r => {
    if (r.status === 'completed' || r.status === 'cancelled') return false;
    const end = new Date(r.end_date);
    return end >= today;
  });

  const totalFeeCollected = registrations.reduce((sum, r) => sum + Number(r.fee_paid || 0), 0);

  // Filtered List
  const filteredRegistrations = registrations.filter(r => {
    const isCurrentlyActive = new Date(r.end_date) >= today && r.status !== 'completed' && r.status !== 'cancelled';
    if (filterStatus === 'active' && !isCurrentlyActive) return false;
    if (filterStatus === 'completed' && isCurrentlyActive) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = (r.guest_name || '').toLowerCase().includes(q);
      const matchPhone = (r.phone || '').toLowerCase().includes(q);
      const matchNotes = (r.notes || '').toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchNotes) return false;
    }
    return true;
  });

  const handleSaveRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeInput(formData.guestName).trim();
    const cleanPhone = sanitizeInput(formData.phone).trim();
    const fee = Number(formData.feePaid);

    if (!cleanName) {
      showToast('Eksik Bilgi', 'Lütfen misafir / öğrenci adını giriniz.', 'error');
      return;
    }

    db.addShortTermRegistration({
      guestName: cleanName,
      phone: cleanPhone || '0500 000 0000',
      packageType: formData.packageType,
      packageLabel: formData.packageLabel,
      startDate: formData.startDate,
      endDate: formData.endDate,
      durationDays: formData.durationDays,
      feePaid: fee,
      paymentMethod: formData.paymentMethod,
      notes: sanitizeInput(formData.notes)
    });

    showToast(
      'Kısa Süreli Kayıt Açıldı 🎉',
      `${cleanName} için ${formData.packageLabel} kaydı (₺${fee.toLocaleString('tr-TR')}) sisteme işlendi.`,
      'success'
    );

    setIsAddModalOpen(false);
  };

  const handleToggleComplete = (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'completed' : 'active';
    db.updateShortTermRegistration(id, { status: newStatus as any });
    showToast('Durum Güncellendi', `Kayıt durumu ${newStatus === 'completed' ? 'Tamamlandı' : 'Aktif'} olarak güncellendi.`, 'info');
  };

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`"${name}" misafir kaydını silmek istediğinizden emin misiniz?`)) {
      db.deleteShortTermRegistration(id);
      showToast('Kayıt Silindi', 'Kısa süreli etüt kaydı silindi.', 'info');
    }
  };

  const getDaysRemainingText = (endDateStr: string, status: string) => {
    if (status === 'completed') return { text: 'Tamamlandı', color: 'bg-slate-100 text-slate-600' };
    const end = new Date(endDateStr);
    const diffTime = end.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return { text: 'Süresi Doldu', color: 'bg-rose-50 text-rose-700 border border-rose-200' };
    }
    if (diffDays === 0) {
      return { text: 'Bugün Son Gün', color: 'bg-amber-50 text-amber-800 border border-amber-300 font-bold animate-pulse' };
    }
    return { text: `${diffDays} Gün Kaldı`, color: 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold' };
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Header & Actions */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-[#0058be] flex items-center justify-center border border-indigo-100">
              <span className="material-symbols-outlined text-2xl">timer</span>
            </div>
            <div>
              <h2 className="text-lg font-black text-[#091426]">Günübirlik & Haftalık Misafir Etüt Kayıtları</h2>
              <p className="text-xs text-slate-500">Kısa süreli, günübirlik, 3 günlük ve haftalık salon/çalışma kayıtlarının süre ve ücret takibi</p>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={() => {
            setFormData({
              guestName: '',
              phone: '',
              packageType: 'daily',
              packageLabel: 'Günübirlik (1 Gün)',
              startDate: new Date().toISOString().split('T')[0],
              endDate: new Date().toISOString().split('T')[0],
              durationDays: 1,
              feePaid: 150,
              paymentMethod: 'cash',
              notes: 'Bireysel Masa & Kütüphane'
            });
            setIsAddModalOpen(true);
          }}
          className="px-4 py-2.5 rounded-2xl bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-black transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
        >
          <span className="material-symbols-outlined text-base">person_add</span>
          Yeni Misafir / Günübirlik Kayıt Aç (+)
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        <div className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Aktif Misafir Öğrenci</span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600 material-symbols-outlined text-sm">schedule</span>
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-2">
            {activeRegistrations.length} Öğrenci
          </div>
          <span className="text-[11px] text-slate-500 block mt-1">
            Şu an süresi devam edenler
          </span>
        </div>

        <div className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Toplam Kısa Süreli Gelir</span>
            <span className="p-2 rounded-xl bg-indigo-50 text-[#0058be] material-symbols-outlined text-sm">payments</span>
          </div>
          <div className="text-2xl font-black text-[#0058be] mt-2">
            ₺{totalFeeCollected.toLocaleString('tr-TR')}
          </div>
          <span className="text-[11px] text-slate-500 block mt-1">
            {registrations.length} toplam misafir kaydından
          </span>
        </div>

        <div className="p-5 bg-amber-50/60 rounded-3xl border border-amber-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">Paket Seçenekleri</span>
            <span className="p-2 rounded-xl bg-amber-100 text-amber-700 material-symbols-outlined text-sm">stars</span>
          </div>
          <div className="text-xs font-bold text-amber-900 mt-2 space-y-1">
            <span>• 1 Günlük: ₺150 | • 3 Günlük: ₺400</span>
            <span className="block">• 1 Haftalık: ₺850 | • 15 Günlük: ₺1.600</span>
          </div>
        </div>

      </div>

      {/* Table Container */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        
        {/* Filters */}
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                filterStatus === 'all' ? 'bg-[#0058be] text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Tümü ({registrations.length})
            </button>
            <button
              onClick={() => setFilterStatus('active')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                filterStatus === 'active' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Aktif Devam Edenler ({activeRegistrations.length})
            </button>
            <button
              onClick={() => setFilterStatus('completed')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                filterStatus === 'completed' ? 'bg-slate-800 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Süresi Dolanlar
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <span className="material-symbols-outlined absolute left-3 top-2 text-slate-400 text-base">search</span>
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Misafir adı veya tel ara..."
              className="w-full pl-9 pr-3.5 py-1.5 rounded-xl border border-slate-200 text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-[#0058be]"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                <th className="py-3 px-5">Öğrenci / Misafir</th>
                <th className="py-3 px-4">Paket Süresi</th>
                <th className="py-3 px-4">Tarih Aralığı</th>
                <th className="py-3 px-4">Kalan Süre / Durum</th>
                <th className="py-3 px-4">Ödenen Ücret</th>
                <th className="py-3 px-4">Notlar</th>
                <th className="py-3 px-4 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRegistrations.map(r => {
                const statusBadge = getDaysRemainingText(r.end_date, r.status);
                return (
                  <tr key={r.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-blue-50 text-[#0058be] font-bold flex items-center justify-center text-xs border border-blue-200">
                          {r.guest_name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <strong className="block font-bold text-slate-900 leading-tight">{r.guest_name}</strong>
                          <span className="text-[10px] text-blue-600 font-mono flex items-center gap-0.5">
                            <span className="material-symbols-outlined text-xs">phone</span>
                            {r.phone}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-bold text-slate-800">
                      {r.package_label || `${r.duration_days} Günlük`}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {new Date(r.start_date).toLocaleDateString('tr-TR')} - {new Date(r.end_date).toLocaleDateString('tr-TR')}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] ${statusBadge.color}`}>
                        {statusBadge.text}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-black font-mono text-emerald-700 text-xs block">
                        ₺{Number(r.fee_paid).toLocaleString('tr-TR')}
                      </span>
                      <span className="text-[10px] text-slate-400 capitalize">
                        {r.payment_method === 'cash' ? 'Nakit' : r.payment_method === 'credit_card' ? 'Kredi Kartı' : 'Havale'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-slate-500 max-w-xs truncate">
                      {r.notes || '-'}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleToggleComplete(r.id, r.status)}
                          title={r.status === 'active' ? 'Tamamlandı Olarak İşaretle' : 'Yeniden Aktif Et'}
                          className="p-1.5 text-slate-400 hover:text-emerald-600 transition cursor-pointer rounded-lg hover:bg-emerald-50"
                        >
                          <span className="material-symbols-outlined text-base">
                            {r.status === 'active' ? 'check_circle' : 'replay'}
                          </span>
                        </button>

                        <button
                          onClick={() => handleDelete(r.id, r.guest_name)}
                          title="Kaydı Sil"
                          className="p-1.5 text-slate-400 hover:text-rose-600 transition cursor-pointer rounded-lg hover:bg-rose-50"
                        >
                          <span className="material-symbols-outlined text-base">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredRegistrations.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-3xl text-slate-300">history_edu</span>
                      <span>Henüz kayıtlı kısa süreli misafir etüt bulunamadı.</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* Add Short Term Study Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#0b1b36] to-[#0058be] p-5 text-white flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-2xl">person_add</span>
                <div>
                  <h3 className="text-base font-black text-white leading-tight">Günübirlik & Haftalık Etüt Kaydı</h3>
                  <p className="text-[11px] text-blue-100">Kısa süreli misafir öğrenci salon kaydı</p>
                </div>
              </div>

              <button
                onClick={() => setIsAddModalOpen(false)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveRegistration} className="p-6 space-y-4">
              
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Öğrenci / Misafir Adı Soyadı *
                </label>
                <input
                  type="text"
                  value={formData.guestName}
                  onChange={e => setFormData(prev => ({ ...prev, guestName: e.target.value }))}
                  placeholder="Örn: Burak Kaya"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs font-medium bg-slate-50/50"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  İletişim / Cep Telefonu
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={e => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="05xx xxx xx xx"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs font-mono bg-slate-50/50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Paket Süresi Seçiniz
                </label>
                <select
                  value={formData.packageType}
                  onChange={e => handlePackageChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs font-bold bg-slate-50/50 cursor-pointer"
                >
                  {PACKAGE_PRESETS.map(preset => (
                    <option key={preset.type} value={preset.type}>
                      {preset.label} (Önerilen: ₺{preset.suggestedPrice})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Başlangıç Tarihi
                  </label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={e => handleStartDateChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Bitiş Tarihi (Otomatik)
                  </label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={e => setFormData(prev => ({ ...prev, endDate: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-100 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Tahsil Edilen Ücret (₺) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-xs">₺</span>
                    <input
                      type="number"
                      value={formData.feePaid}
                      onChange={e => setFormData(prev => ({ ...prev, feePaid: Number(e.target.value) }))}
                      className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs font-bold text-slate-900 bg-slate-50/50"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Ödeme Yöntemi
                  </label>
                  <select
                    value={formData.paymentMethod}
                    onChange={e => setFormData(prev => ({ ...prev, paymentMethod: e.target.value as PaymentMethod }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50 cursor-pointer"
                  >
                    <option value="cash">Nakit</option>
                    <option value="credit_card">Kredi Kartı</option>
                    <option value="bank_transfer">Havale / FAST</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Masa No & Açıklama
                </label>
                <input
                  type="text"
                  value={formData.notes}
                  onChange={e => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Örn: Salon 1, 14 Nolu Masa"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  Vazgeç
                </button>

                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#0058be] hover:bg-[#00479e] text-white rounded-xl text-xs font-bold transition shadow flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">check</span>
                  Kaydı Başlat
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};
