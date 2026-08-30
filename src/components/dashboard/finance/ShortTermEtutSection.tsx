import React, { useState } from 'react';
import { db } from '../../../lib/supabase';
import { ShortTermEtutRegistration, PaymentMethod } from '../../../types';
import { showToast } from '../../common/ToastContainer';
import { sanitizeInput } from '../../../lib/security';

const DEFAULT_DAILY_RATE = 200; // 200 TL per day (7 days = 1400 TL)

// Generate options from 1 to 30 days
const DAY_OPTIONS = Array.from({ length: 30 }, (_, i) => {
  const days = i + 1;
  let tag = `${days} Günlük`;
  if (days === 1) tag = '1 Günlük (Günübirlik)';
  else if (days === 7) tag = '7 Günlük (1 Hafta)';
  else if (days === 14) tag = '14 Günlük (2 Hafta)';
  else if (days === 21) tag = '21 Günlük (3 Hafta)';
  else if (days === 28) tag = '28 Günlük (4 Hafta)';
  else if (days === 29) tag = '29 Günlük';
  else if (days === 30) tag = '30 Günlük (1 Ay)';

  return {
    days,
    label: tag,
    price: days * DEFAULT_DAILY_RATE
  };
});

export const ShortTermEtutSection: React.FC = () => {
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form State
  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [durationDays, setDurationDays] = useState(1);
  const [dailyRate, setDailyRate] = useState(DEFAULT_DAILY_RATE);
  const [feePaid, setFeePaid] = useState(DEFAULT_DAILY_RATE);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [notes, setNotes] = useState('Bireysel Çalışma Masası');

  const registrations = db.shortTermRegistrations;

  // Recalculate end date and fee
  const updateDaysAndDates = (daysCount: number, baseStartDate: string, rate: number = dailyRate) => {
    const validDays = Math.max(1, daysCount);
    const start = new Date(baseStartDate);
    const end = new Date(start);
    end.setDate(end.getDate() + (validDays - 1));

    const computedEndDate = end.toISOString().split('T')[0];
    const computedFee = validDays * rate;

    setDurationDays(validDays);
    setStartDate(baseStartDate);
    setEndDate(computedEndDate);
    setFeePaid(computedFee);
  };

  const handleSelectDays = (daysCount: number) => {
    updateDaysAndDates(daysCount, startDate, dailyRate);
  };

  const handleStartDateChange = (newDate: string) => {
    updateDaysAndDates(durationDays, newDate, dailyRate);
  };

  const handleDailyRateChange = (newRate: number) => {
    setDailyRate(newRate);
    setFeePaid(durationDays * newRate);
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

  const handleOpenAddModal = (initialDays = 1) => {
    const start = new Date().toISOString().split('T')[0];
    setGuestName('');
    setPhone('');
    setDailyRate(DEFAULT_DAILY_RATE);
    setPaymentMethod('cash');
    setNotes('Bireysel Çalışma Masası');
    updateDaysAndDates(initialDays, start, DEFAULT_DAILY_RATE);
    setIsAddModalOpen(true);
  };

  const handleSaveRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeInput(guestName).trim();
    const cleanPhone = sanitizeInput(phone).trim();
    const fee = Number(feePaid);

    if (!cleanName) {
      showToast('Eksik Bilgi', 'Lütfen misafir / öğrenci adını giriniz.', 'error');
      return;
    }

    const packageLabel = `${durationDays} Günlük${durationDays === 1 ? ' (Günübirlik)' : durationDays === 7 ? ' (1 Hafta)' : durationDays === 14 ? ' (2 Hafta)' : durationDays === 21 ? ' (3 Hafta)' : ''}`;

    db.addShortTermRegistration({
      guestName: cleanName,
      phone: cleanPhone || '0500 000 0000',
      packageType: durationDays === 1 ? 'daily' : durationDays === 3 ? '3_days' : durationDays === 7 ? 'weekly' : durationDays === 15 ? '15_days' : 'monthly_guest',
      packageLabel: packageLabel,
      startDate: startDate,
      endDate: endDate,
      durationDays: durationDays,
      feePaid: fee,
      paymentMethod: paymentMethod,
      notes: sanitizeInput(notes)
    });

    showToast(
      'Günübirlik / Kısa Süreli Kayıt Açıldı 🎉',
      `${cleanName} için ${durationDays} Günlük kayıt (₺${fee.toLocaleString('tr-TR')}) başarıyla eklendi.`,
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
      showToast('Kayıt Silindi', 'Günübirlik etüt kaydı silindi.', 'info');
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
              <h2 className="text-lg font-black text-[#091426]">Günübirlik & Süreli Misafir Etüt Kayıtları (1 - 29 Gün)</h2>
              <p className="text-xs text-slate-500">1 günden 29 güne kadar misafir öğrenci kayıtları, süre bitişi ve tahsilat takibi</p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <button
            onClick={() => handleOpenAddModal(1)}
            className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-base">today</span>
            1 Günlük (Günübirlik) Kayıt Aç
          </button>

          <button
            onClick={() => handleOpenAddModal(7)}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-2xl bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-black transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-base">date_range</span>
            Süreli Kayıt Aç (1-29 Gün) (+)
          </button>
        </div>
      </div>

      {/* Quick Day Presets Bar */}
      <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <span className="material-symbols-outlined text-amber-500 text-base">flash_on</span>
          <span>Hızlı Gün Paketleri (Günlük ₺{DEFAULT_DAILY_RATE}):</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[1, 3, 5, 7, 10, 14, 21, 29].map(d => (
            <button
              key={d}
              onClick={() => handleOpenAddModal(d)}
              className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-blue-50 hover:text-[#0058be] border border-slate-200 text-xs font-bold text-slate-700 transition cursor-pointer flex items-center gap-1"
            >
              <span>{d === 1 ? '1 Gün (Günübirlik)' : d === 7 ? '7 Gün (1 Hafta)' : d === 14 ? '14 Gün (2 Hafta)' : d === 29 ? '29 Gün' : `${d} Gün`}</span>
              <span className="text-[10px] text-emerald-600 font-mono font-black">(₺{(d * DEFAULT_DAILY_RATE).toLocaleString('tr-TR')})</span>
            </button>
          ))}
        </div>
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
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Toplam Günübirlik / Süreli Gelir</span>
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
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">Birim Tarife</span>
            <span className="p-2 rounded-xl bg-amber-100 text-amber-700 material-symbols-outlined text-sm">calculate</span>
          </div>
          <div className="text-2xl font-black text-amber-800 mt-2">
            ₺{DEFAULT_DAILY_RATE} / Gün
          </div>
          <span className="text-[11px] text-amber-800 font-bold block mt-1">
            Örn: 7 Gün = ₺1.400 | 14 Gün = ₺2.800
          </span>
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
                <th className="py-3 px-4">Süre</th>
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
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-bold">
                        {r.duration_days ? `${r.duration_days} Gün` : r.package_label}
                      </span>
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
                      <span>Henüz kayıtlı günübirlik veya süreli etüt kaydı bulunamadı.</span>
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
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#0b1b36] to-[#0058be] p-5 text-white flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-2xl">event_available</span>
                <div>
                  <h3 className="text-base font-black text-white leading-tight">Günübirlik & Süreli Etüt Kaydı (1 - 29 Gün)</h3>
                  <p className="text-[11px] text-blue-100">Gün sayısını seçtiğinizde süre ve ücret otomatik hesaplanır</p>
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
                  value={guestName}
                  onChange={e => setGuestName(e.target.value)}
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
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="05xx xxx xx xx"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs font-mono bg-slate-50/50"
                />
              </div>

              {/* Day Selection (1 to 29/30 days dropdown + number input) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Gün Sayısı Seçiniz (1 - 29 Gün) *
                </label>
                
                <select
                  value={durationDays}
                  onChange={e => handleSelectDays(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs font-black text-[#0058be] bg-blue-50/50 cursor-pointer"
                >
                  {DAY_OPTIONS.map(opt => (
                    <option key={opt.days} value={opt.days}>
                      {opt.label} — ₺{(opt.days * dailyRate).toLocaleString('tr-TR')} (₺{dailyRate}/gün)
                    </option>
                  ))}
                </select>

                {/* Quick Day Chips */}
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  {[1, 3, 7, 14, 21, 29].map(d => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleSelectDays(d)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        durationDays === d
                          ? 'bg-[#0058be] text-white shadow-2xs'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {d === 1 ? '1 Gün (Günübirlik)' : d === 7 ? '7 Gün (₺1.400)' : `${d} Gün`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Başlangıç Tarihi
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={e => handleStartDateChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Bitiş Tarihi ({durationDays} Gün)
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    readOnly
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 font-mono text-xs text-slate-800 font-bold"
                    required
                  />
                </div>
              </div>

              {/* Fee and Payment Method */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Tahsil Edilen Ücret (₺) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-xs">₺</span>
                    <input
                      type="number"
                      value={feePaid}
                      onChange={e => setFeePaid(Number(e.target.value))}
                      className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs font-black text-emerald-700 bg-emerald-50/30"
                      required
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block font-mono">
                    {durationDays} gün x ₺{dailyRate} = ₺{(durationDays * dailyRate).toLocaleString('tr-TR')}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Ödeme Yöntemi
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50 cursor-pointer font-bold"
                  >
                    <option value="cash">Nakit (Kasa)</option>
                    <option value="credit_card">Kredi Kartı / POS</option>
                    <option value="bank_transfer">Havale / FAST</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Masa No & Notlar
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Örn: 1. Salon, 12 Nolu Masa"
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
                  {durationDays} Günlük Kaydı Başlat (₺{feePaid.toLocaleString('tr-TR')})
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};
