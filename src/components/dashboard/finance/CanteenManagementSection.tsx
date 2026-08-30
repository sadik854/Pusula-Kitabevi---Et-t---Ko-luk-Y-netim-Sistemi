import React, { useState } from 'react';
import { db } from '../../../lib/supabase';
import { CanteenTransaction, PaymentMethod } from '../../../types';
import { showToast } from '../../common/ToastContainer';
import { sanitizeInput } from '../../../lib/security';

export const CanteenManagementSection: React.FC = () => {
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    type: 'income' as 'income' | 'expense',
    amount: '',
    category: 'Atıştırmalık & Bisküvi',
    title: '',
    paymentMethod: 'cash' as PaymentMethod,
    date: new Date().toISOString().split('T')[0]
  });

  const transactions = db.canteenTransactions;

  // Financial Metrics Calculation
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const totalExpense = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const netProfit = totalIncome - totalExpense;
  const isProfit = netProfit >= 0;

  const todayStr = new Date().toISOString().split('T')[0];
  const todayIncome = transactions
    .filter(t => t.type === 'income' && t.date === todayStr)
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const todayExpense = transactions
    .filter(t => t.type === 'expense' && t.date === todayStr)
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const todayNet = todayIncome - todayExpense;

  // Filtered List
  const filteredTransactions = transactions.filter(t => {
    if (filterType !== 'all' && t.type !== filterType) return false;
    if (selectedCategory !== 'all' && t.category !== selectedCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (t.title || '').toLowerCase().includes(q);
      const matchCategory = (t.category || '').toLowerCase().includes(q);
      if (!matchTitle && !matchCategory) return false;
    }
    return true;
  });

  const handleOpenAddModal = (type: 'income' | 'expense') => {
    setFormData({
      type,
      amount: '',
      category: type === 'income' ? 'Atıştırmalık & Bisküvi' : 'Toptan Alım / Market',
      title: '',
      paymentMethod: 'cash',
      date: new Date().toISOString().split('T')[0]
    });
    setIsAddModalOpen(true);
  };

  const handleSaveTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(formData.amount);
    if (!amountNum || amountNum <= 0) {
      showToast('Eksik Bilgi', 'Lütfen geçerli bir tutar giriniz.', 'error');
      return;
    }

    const cleanTitle = sanitizeInput(formData.title).trim() || (formData.type === 'income' ? 'Abur Cubur & İçecek Satışı' : 'Kantin Malzeme Alımı');

    db.addCanteenTransaction({
      type: formData.type,
      amount: amountNum,
      category: formData.category,
      title: cleanTitle,
      paymentMethod: formData.paymentMethod,
      date: formData.date
    });

    showToast(
      formData.type === 'income' ? 'Satış Geliri Eklendi 🎉' : 'Gider Kaydı Eklendi 📋',
      `${amountNum.toLocaleString('tr-TR')} ₺ ${formData.type === 'income' ? 'gelir kasaya işlendi.' : 'harcama kaydedildi.'}`,
      'success'
    );

    setIsAddModalOpen(false);
  };

  const handleDelete = (id: string, title: string) => {
    if (window.confirm(`"${title}" işlemini silmek istediğinizden emin misiniz?`)) {
      db.deleteCanteenTransaction(id);
      showToast('İşlem Silindi', 'Kantin kaydı listeden kaldırıldı.', 'info');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Top Header & Actions */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200">
              <span className="material-symbols-outlined text-2xl">fastfood</span>
            </div>
            <div>
              <h2 className="text-lg font-black text-[#091426]">Kantin & Abur Cubur Kâr-Zarar Takibi</h2>
              <p className="text-xs text-slate-500">Atıştırmalık, çikolata, bisküvi ve içecek gelir-giderleri ile net kâr durumu</p>
            </div>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <button
            onClick={() => handleOpenAddModal('income')}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-base">add_circle</span>
            Satış / Gelir Ekle (+)
          </button>

          <button
            onClick={() => handleOpenAddModal('expense')}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-base">remove_circle</span>
            Alım / Gider Ekle (-)
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Income */}
        <div className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Toplam Satış Geliri</span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600 material-symbols-outlined text-sm">trending_up</span>
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-2">
            ₺{totalIncome.toLocaleString('tr-TR')}
          </div>
          <span className="text-[11px] text-slate-500 block mt-1">
            Abur cubur & içecek satışları
          </span>
        </div>

        {/* Total Expense */}
        <div className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Toplam Alım Gideri</span>
            <span className="p-2 rounded-xl bg-rose-50 text-rose-600 material-symbols-outlined text-sm">shopping_cart</span>
          </div>
          <div className="text-2xl font-black text-rose-600 mt-2">
            ₺{totalExpense.toLocaleString('tr-TR')}
          </div>
          <span className="text-[11px] text-slate-500 block mt-1">
            Toptancı & market malzeme alışları
          </span>
        </div>

        {/* Net Profit / Loss */}
        <div className={`p-5 rounded-3xl border shadow-xs ${
          isProfit ? 'bg-emerald-50/70 border-emerald-200' : 'bg-rose-50/70 border-rose-200'
        }`}>
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${
              isProfit ? 'text-emerald-800' : 'text-rose-800'
            }`}>
              Net Kantin Kâr / Zarar
            </span>
            <span className={`p-2 rounded-xl material-symbols-outlined text-sm ${
              isProfit ? 'bg-emerald-200/60 text-emerald-800' : 'bg-rose-200/60 text-rose-800'
            }`}>
              {isProfit ? 'savings' : 'warning'}
            </span>
          </div>
          <div className={`text-2xl font-black mt-2 ${
            isProfit ? 'text-emerald-700' : 'text-rose-700'
          }`}>
            {isProfit ? '+' : ''}₺{netProfit.toLocaleString('tr-TR')}
          </div>
          <span className={`text-[11px] font-bold block mt-1 ${
            isProfit ? 'text-emerald-800' : 'text-rose-800'
          }`}>
            {isProfit ? '✓ Net Kârda' : '⚠ Zarar Durumu'}
          </span>
        </div>

        {/* Today's Cashflow */}
        <div className="p-5 bg-blue-50/50 rounded-3xl border border-blue-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">Bugünkü Kasa Hareketi</span>
            <span className="p-2 rounded-xl bg-blue-100 text-[#0058be] material-symbols-outlined text-sm">today</span>
          </div>
          <div className="text-2xl font-black text-[#0058be] mt-2">
            ₺{todayNet.toLocaleString('tr-TR')}
          </div>
          <span className="text-[11px] text-blue-600/90 block mt-1">
            Bugün: ₺{todayIncome.toLocaleString('tr-TR')} Gelir / ₺{todayExpense.toLocaleString('tr-TR')} Gider
          </span>
        </div>

      </div>

      {/* Filter Bar & Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        
        {/* Filters */}
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            
            {/* Type Buttons */}
            <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1">
              <button
                onClick={() => setFilterType('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  filterType === 'all' ? 'bg-white text-[#091426] shadow-xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Tümü ({transactions.length})
              </button>
              <button
                onClick={() => setFilterType('income')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  filterType === 'income' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Gelirler (+)
              </button>
              <button
                onClick={() => setFilterType('expense')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  filterType === 'expense' ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Giderler (-)
              </button>
            </div>

            {/* Category Select */}
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-xs font-bold rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0058be] cursor-pointer"
            >
              <option value="all">Tüm Kategoriler</option>
              <option value="Atıştırmalık & Bisküvi">Atıştırmalık & Bisküvi</option>
              <option value="Soğuk & Sıcak İçecek">Soğuk & Sıcak İçecek</option>
              <option value="Çikolata & Şekerleme">Çikolata & Şekerleme</option>
              <option value="Toptan Alım / Market">Toptan Alım / Market</option>
              <option value="Diğer">Diğer</option>
            </select>
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-64">
            <span className="material-symbols-outlined absolute left-3 top-2 text-slate-400 text-base">search</span>
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Kayıtlarda ara..."
              className="w-full pl-9 pr-3.5 py-1.5 rounded-xl border border-slate-200 text-xs bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-[#0058be]"
            />
          </div>
        </div>

        {/* Transactions Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                <th className="py-3 px-5">Tarih</th>
                <th className="py-3 px-4">İşlem Türü</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Açıklama / Ürün</th>
                <th className="py-3 px-4">Ödeme Yöntemi</th>
                <th className="py-3 px-4 text-right">Tutar</th>
                <th className="py-3 px-4 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransactions.map(t => (
                <tr key={t.id} className="hover:bg-slate-50/70 transition">
                  <td className="py-3.5 px-5 font-mono text-slate-600">
                    {new Date(t.date).toLocaleDateString('tr-TR')}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-bold ${
                      t.type === 'income'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        t.type === 'income' ? 'bg-emerald-500' : 'bg-rose-500'
                      }`} />
                      {t.type === 'income' ? 'Satış Geliri' : 'Alım Gideri'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-800">
                    {t.category}
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 max-w-xs truncate">
                    {t.title}
                  </td>
                  <td className="py-3.5 px-4 text-slate-500">
                    <span className="capitalize">
                      {t.payment_method === 'cash' ? 'Nakit' : t.payment_method === 'credit_card' ? 'Kredi Kartı' : 'Havale / EFT'}
                    </span>
                  </td>
                  <td className={`py-3.5 px-4 text-right font-black font-mono text-sm ${
                    t.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                  }`}>
                    {t.type === 'income' ? '+' : '-'}₺{Number(t.amount).toLocaleString('tr-TR')}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => handleDelete(t.id, t.title)}
                      title="İşlemi Sil"
                      className="p-1 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-base">delete</span>
                    </button>
                  </td>
                </tr>
              ))}

              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-3xl text-slate-300">receipt_long</span>
                      <span>Henüz kayıtlı kantin işlemi bulunamadı.</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* Add Transaction Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className={`p-5 text-white flex justify-between items-center ${
              formData.type === 'income' ? 'bg-gradient-to-r from-[#0b1b36] to-emerald-700' : 'bg-gradient-to-r from-[#0b1b36] to-rose-700'
            }`}>
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-2xl">
                  {formData.type === 'income' ? 'add_circle' : 'remove_circle'}
                </span>
                <div>
                  <h3 className="text-base font-black text-white leading-tight">
                    {formData.type === 'income' ? 'Kantin Satış Geliri Ekle' : 'Kantin Alım Gideri Ekle'}
                  </h3>
                  <p className="text-[11px] text-white/80">Kasa hesabına anında yansır</p>
                </div>
              </div>

              <button
                onClick={() => setIsAddModalOpen(false)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSaveTransaction} className="p-6 space-y-4">
              
              {/* Type Switcher */}
              <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, type: 'income', category: 'Atıştırmalık & Bisküvi' }))}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                    formData.type === 'income' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Satış Geliri (+)
                </button>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, type: 'expense', category: 'Toptan Alım / Market' }))}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                    formData.type === 'expense' ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Alım Gideri (-)
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Tutar (₺) *
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-xs">₺</span>
                  <input
                    type="number"
                    step="any"
                    value={formData.amount}
                    onChange={e => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                    placeholder="Örn: 85"
                    className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-sm font-bold text-slate-900 bg-slate-50/50"
                    required
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Kategori
                </label>
                <select
                  value={formData.category}
                  onChange={e => setFormData(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs font-bold bg-slate-50/50 cursor-pointer"
                >
                  {formData.type === 'income' ? (
                    <>
                      <option value="Atıştırmalık & Bisküvi">Atıştırmalık & Bisküvi</option>
                      <option value="Soğuk & Sıcak İçecek">Soğuk & Sıcak İçecek</option>
                      <option value="Çikolata & Şekerleme">Çikolata & Şekerleme</option>
                      <option value="Kırtasiye & Fotokopi">Kırtasiye & Fotokopi</option>
                      <option value="Diğer">Diğer</option>
                    </>
                  ) : (
                    <>
                      <option value="Toptan Alım / Market">Toptan Alım / Market</option>
                      <option value="İçecek Tedariği">İçecek Tedariği</option>
                      <option value="Sarf Malzeme & Bardak">Sarf Malzeme & Bardak</option>
                      <option value="Diğer">Diğer</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Açıklama / Ürün Notu
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  placeholder={formData.type === 'income' ? 'Örn: 2x Çikolata, 1x Maden Suyu' : 'Örn: Metro Market Toptan Çikolata Alımı'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Ödeme Yolu
                  </label>
                  <select
                    value={formData.paymentMethod}
                    onChange={e => setFormData(prev => ({ ...prev, paymentMethod: e.target.value as PaymentMethod }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50 cursor-pointer"
                  >
                    <option value="cash">Nakit (Kasa)</option>
                    <option value="credit_card">Kredi Kartı / POS</option>
                    <option value="bank_transfer">Havale / FAST</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    İşlem Tarihi
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={e => setFormData(prev => ({ ...prev, date: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50"
                    required
                  />
                </div>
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
                  className={`px-5 py-2.5 text-white rounded-xl text-xs font-bold transition shadow flex items-center gap-1.5 cursor-pointer ${
                    formData.type === 'income' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">check</span>
                  {formData.type === 'income' ? 'Satışı Kaydet' : 'Gideri Kaydet'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};
