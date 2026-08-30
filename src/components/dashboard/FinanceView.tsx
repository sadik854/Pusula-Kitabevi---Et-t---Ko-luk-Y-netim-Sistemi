import React, { useState, useEffect } from 'react';
import { db } from '../../lib/supabase';
import { Installment, InstallmentStatus, CallResult, PaymentMethod, FinancialContract, Student } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { showToast } from '../common/ToastContainer';
import { CanteenManagementSection } from './finance/CanteenManagementSection';
import { ShortTermEtutSection } from './finance/ShortTermEtutSection';

export const FinanceView: React.FC = () => {
  const { currentUser } = useAuth();
  const [, setTick] = useState(0);

  // Top-level Finance Tab: 'contracts' | 'canteen' | 'short_term'
  const [activeFinanceTab, setActiveFinanceTab] = useState<'contracts' | 'canteen' | 'short_term'>('contracts');

  // Subscribe to db updates
  useEffect(() => {
    const unsub = db.subscribe(() => {
      setTick(t => t + 1);
    });
    return unsub;
  }, []);

  // Filter & Search State
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedStudentFilter, setSelectedStudentFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [dateRangeFilter, setDateRangeFilter] = useState<string>('all'); // all, this_month, next_month, overdue

  // Modal States
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [isDirectPayModalOpen, setIsDirectPayModalOpen] = useState(false);
  const [selectedInstallmentForPay, setSelectedInstallmentForPay] = useState<Installment | null>(null);
  const [selectedInstallmentForCall, setSelectedInstallmentForCall] = useState<Installment | null>(null);
  const [selectedInstallmentForEdit, setSelectedInstallmentForEdit] = useState<Installment | null>(null);
  const [selectedReceiptInstallment, setSelectedReceiptInstallment] = useState<Installment | null>(null);

  // Contract / Installment Plan Form State
  const [contractForm, setContractForm] = useState({
    studentId: '',
    studentName: '',
    parentName: '',
    parentPhone: '',
    totalAmount: 48000,
    discountAmount: 0,
    downPayment: 8000,
    installmentCount: 6,
    startDate: new Date().toISOString().split('T')[0],
    notes: '2024-2025 Eğitim Dönemi Kayıt Sözleşmesi'
  });

  // Custom preview installments inside Contract Modal
  const [previewInstallments, setPreviewInstallments] = useState<
    { installment_number: number; amount: number; due_date: string; notes?: string }[]
  >([]);

  // Direct / Manual Payment Form State
  const [directPayForm, setDirectPayForm] = useState({
    studentId: '',
    studentName: '',
    parentName: '',
    parentPhone: '',
    amount: 5000,
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'bank_transfer' as PaymentMethod,
    notes: 'Kurs Ücreti Ara Ödeme',
    sendSms: true,
    installmentId: ''
  });

  // Single Installment Quick Pay State
  const [quickPayData, setQuickPayData] = useState({
    paymentMethod: 'bank_transfer' as PaymentMethod,
    paidDate: new Date().toISOString().split('T')[0],
    notes: ''
  });

  // Single Installment Edit State
  const [editFormData, setEditFormData] = useState({
    studentName: '',
    parentName: '',
    parentPhone: '',
    amount: 0,
    dueDate: '',
    notes: '',
    status: 'pending' as InstallmentStatus
  });

  // Call Modal State
  const [callResult, setCallResult] = useState<CallResult>('promise');
  const [promisedDate, setPromisedDate] = useState<string>(
    new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]
  );
  const [callNotes, setCallNotes] = useState<string>('');

  const installments = db.installments;
  const students = db.students;
  const contracts = db.financialContracts;

  // Auto-generate preview installments whenever contract form changes
  useEffect(() => {
    const finalAmount = Math.max(0, contractForm.totalAmount - (contractForm.discountAmount || 0));
    const remaining = Math.max(0, finalAmount - (contractForm.downPayment || 0));
    const count = Math.max(1, contractForm.installmentCount || 1);
    const monthly = Math.round(remaining / count);
    const baseDate = contractForm.startDate ? new Date(contractForm.startDate) : new Date();

    const list: { installment_number: number; amount: number; due_date: string; notes?: string }[] = [];
    for (let i = 1; i <= count; i++) {
      const d = new Date(baseDate);
      d.setMonth(d.getMonth() + (i - 1));
      list.push({
        installment_number: i,
        amount: i === count ? (remaining - (monthly * (count - 1))) : monthly,
        due_date: d.toISOString().split('T')[0],
        notes: `${i}. Taksit`
      });
    }
    setPreviewInstallments(list);
  }, [
    contractForm.totalAmount,
    contractForm.discountAmount,
    contractForm.downPayment,
    contractForm.installmentCount,
    contractForm.startDate
  ]);

  // Handle student selection in contract modal
  const handleStudentSelectInContract = (studentId: string) => {
    if (studentId === 'custom') {
      setContractForm(prev => ({
        ...prev,
        studentId: '',
        studentName: '',
        parentName: '',
        parentPhone: ''
      }));
      return;
    }
    const stu = students.find(s => s.id === studentId);
    if (stu) {
      setContractForm(prev => ({
        ...prev,
        studentId: stu.id,
        studentName: stu.full_name,
        parentName: stu.parent_name,
        parentPhone: stu.parent_phone
      }));
    }
  };

  // Handle student selection in direct pay modal
  const handleStudentSelectInDirectPay = (studentId: string) => {
    if (studentId === 'custom') {
      setDirectPayForm(prev => ({
        ...prev,
        studentId: '',
        studentName: '',
        parentName: '',
        parentPhone: '',
        installmentId: ''
      }));
      return;
    }
    const stu = students.find(s => s.id === studentId);
    if (stu) {
      // check if student has pending installment
      const pendingInst = installments.find(i => i.student_id === stu.id && i.status !== 'paid');
      setDirectPayForm(prev => ({
        ...prev,
        studentId: stu.id,
        studentName: stu.full_name,
        parentName: stu.parent_name,
        parentPhone: stu.parent_phone,
        amount: pendingInst ? pendingInst.amount : 5000,
        installmentId: pendingInst ? pendingInst.id : ''
      }));
    }
  };

  // Save Contract and Installments
  const handleSaveContract = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contractForm.studentName) {
      showToast('Eksik Bilgi', 'Lütfen öğrenci adını giriniz veya listeden seçiniz.', 'error');
      return;
    }

    db.createFinancialContract({
      studentId: contractForm.studentId || ('stu-ext-' + Date.now()),
      studentName: contractForm.studentName,
      parentName: contractForm.parentName,
      parentPhone: contractForm.parentPhone,
      totalAmount: Number(contractForm.totalAmount),
      discountAmount: Number(contractForm.discountAmount),
      downPayment: Number(contractForm.downPayment),
      installmentCount: Number(contractForm.installmentCount),
      startDate: contractForm.startDate,
      notes: contractForm.notes,
      customInstallments: previewInstallments
    });

    showToast(
      'Sözleşme ve Taksitler Oluşturuldu',
      `${contractForm.studentName} için ${contractForm.installmentCount} taksitli plan başarıyla kaydedildi.`,
      'success'
    );
    setIsContractModalOpen(false);
  };

  // Save Direct / Manual Payment
  const handleSaveDirectPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!directPayForm.studentName || directPayForm.amount <= 0) {
      showToast('Eksik Bilgi', 'Öğrenci adı ve geçerli bir ödeme tutarı giriniz.', 'error');
      return;
    }

    db.recordDirectPayment({
      studentId: directPayForm.studentId,
      studentName: directPayForm.studentName,
      parentName: directPayForm.parentName,
      parentPhone: directPayForm.parentPhone,
      amount: Number(directPayForm.amount),
      paymentDate: directPayForm.paymentDate,
      paymentMethod: directPayForm.paymentMethod,
      notes: directPayForm.notes,
      installmentId: directPayForm.installmentId || undefined,
      sendSms: directPayForm.sendSms
    });

    showToast(
      'Ödeme Girişi Kaydedildi',
      `${directPayForm.studentName} adına ${directPayForm.amount.toLocaleString('tr-TR')} ₺ tahsilat sisteme işlendi.`,
      'success'
    );
    setIsDirectPayModalOpen(false);
  };

  // Handle Quick Pay for existing installment
  const handleConfirmQuickPay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInstallmentForPay) return;

    db.payInstallment(
      selectedInstallmentForPay.id,
      quickPayData.paymentMethod,
      quickPayData.paidDate
    );

    if (quickPayData.notes) {
      db.updateInstallment(selectedInstallmentForPay.id, {
        notes: selectedInstallmentForPay.notes
          ? `${selectedInstallmentForPay.notes} | ${quickPayData.notes}`
          : quickPayData.notes
      });
    }

    showToast(
      'Tahsilat Kaydedildi',
      `${selectedInstallmentForPay.student_name} için ${selectedInstallmentForPay.amount.toLocaleString('tr-TR')} ₺ ödendi.`,
      'success'
    );
    setSelectedInstallmentForPay(null);
  };

  // Handle Edit Installment
  const handleSaveEditInstallment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInstallmentForEdit) return;

    db.updateInstallment(selectedInstallmentForEdit.id, {
      student_name: editFormData.studentName,
      parent_name: editFormData.parentName,
      parent_phone: editFormData.parentPhone,
      amount: Number(editFormData.amount),
      due_date: editFormData.dueDate,
      notes: editFormData.notes,
      status: editFormData.status
    });

    showToast('Taksit Güncellendi', 'Taksit bilgileri başarıyla güncellendi.', 'success');
    setSelectedInstallmentForEdit(null);
  };

  // Handle Delete Installment
  const handleDeleteInstallment = (inst: Installment) => {
    if (window.confirm(`${inst.student_name} öğrencisinin ${inst.installment_number}. taksitini silmek istediğinize emin misiniz?`)) {
      db.deleteInstallment(inst.id);
      showToast('Taksit Silindi', 'Taksit kaydı listeden kaldırıldı.', 'info');
    }
  };

  // Handle Log Call
  const handleLogCall = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInstallmentForCall) return;

    db.logParentCall({
      student_id: selectedInstallmentForCall.student_id,
      caller_id: currentUser?.id || 'prof-admin-01',
      caller_name: currentUser?.full_name || 'Yönetici',
      result: callResult,
      promised_payment_date: callResult === 'promise' ? promisedDate : undefined,
      notes: callNotes
    });

    showToast('Görüşme Kaydedildi', `Veli araması CRM sistemine işlendi ve SMS simülasyonu tetiklendi.`, 'success');
    setSelectedInstallmentForCall(null);
    setCallNotes('');
  };

  // KPIs
  const totalAmount = installments.reduce((acc, i) => acc + i.amount, 0);
  const totalCollected = installments.filter(i => i.status === 'paid').reduce((acc, i) => acc + i.amount, 0);
  const totalOverdue = installments.filter(i => i.status === 'overdue').reduce((acc, i) => acc + i.amount, 0);
  const totalPending = installments.filter(i => i.status === 'pending').reduce((acc, i) => acc + i.amount, 0);
  const collectionPercent = totalAmount > 0 ? Math.round((totalCollected / totalAmount) * 100) : 0;

  // Filtered List
  const nowStr = new Date().toISOString().split('T')[0];
  const currentMonthStr = nowStr.substring(0, 7);

  const filteredInstallments = installments.filter(inst => {
    // Status filter
    if (filterStatus !== 'all' && inst.status !== filterStatus) return false;

    // Student filter
    if (selectedStudentFilter !== 'all' && inst.student_id !== selectedStudentFilter) return false;

    // Search query (Student Name, Parent Name, Phone, Notes)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchStu = (inst.student_name || '').toLowerCase().includes(q);
      const matchParent = (inst.parent_name || '').toLowerCase().includes(q);
      const matchPhone = (inst.parent_phone || '').toLowerCase().includes(q);
      const matchNotes = (inst.notes || '').toLowerCase().includes(q);
      if (!matchStu && !matchParent && !matchPhone && !matchNotes) return false;
    }

    // Date Range Filter
    if (dateRangeFilter === 'this_month') {
      if (!inst.due_date.startsWith(currentMonthStr)) return false;
    } else if (dateRangeFilter === 'overdue') {
      if (inst.status !== 'overdue') return false;
    }

    return true;
  });

  return (
    <div className="space-y-6">
      
      {/* Top Level Section Tabs: Ana Muhasebe / Kantin Kâr-Zarar / Günübirlik Etüt */}
      <div className="bg-slate-200/80 p-1.5 rounded-2xl flex flex-wrap items-center gap-1.5 shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveFinanceTab('contracts')}
          className={`flex-1 sm:flex-initial px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
            activeFinanceTab === 'contracts'
              ? 'bg-white text-[#0058be] shadow-xs border border-slate-200/80'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span className="material-symbols-outlined text-lg">account_balance_wallet</span>
          <span>Sözleşme & Taksitler (Ana Muhasebe)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveFinanceTab('canteen')}
          className={`flex-1 sm:flex-initial px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
            activeFinanceTab === 'canteen'
              ? 'bg-white text-amber-700 shadow-xs border border-slate-200/80'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span className="material-symbols-outlined text-lg text-amber-600">fastfood</span>
          <span>Kantin & Abur Cubur (Kâr-Zarar)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveFinanceTab('short_term')}
          className={`flex-1 sm:flex-initial px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
            activeFinanceTab === 'short_term'
              ? 'bg-white text-[#0058be] shadow-xs border border-slate-200/80'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span className="material-symbols-outlined text-lg text-indigo-600">timer</span>
          <span>Günübirlik & Haftalık Etüt Kayıtları</span>
        </button>
      </div>

      {activeFinanceTab === 'canteen' && <CanteenManagementSection />}
      {activeFinanceTab === 'short_term' && <ShortTermEtutSection />}

      {activeFinanceTab === 'contracts' && (
        <div className="space-y-6">
          {/* Top Action & Management Bar */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-[#0058be] flex items-center justify-center">
                  <span className="material-symbols-outlined text-2xl">account_balance_wallet</span>
                </div>
                <div>
                  <h2 className="text-lg font-black text-[#091426]">Muhasebe & Taksit Yönetim Merkezi</h2>
                  <p className="text-xs text-slate-500">Ödeme alma, taksit sözleşmesi oluşturma, vade takibi ve veli tahsilat yönetimi</p>
                </div>
              </div>
            </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <button
            id="btn-direct-pay-modal"
            onClick={() => {
              setDirectPayForm({
                studentId: '',
                studentName: '',
                parentName: '',
                parentPhone: '',
                amount: 5000,
                paymentDate: new Date().toISOString().split('T')[0],
                paymentMethod: 'bank_transfer',
                notes: 'Ödeme / Tahsilat',
                sendSms: true,
                installmentId: ''
              });
              setIsDirectPayModalOpen(true);
            }}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-base">payments</span>
            Ödeme / Tahsilat Gir
          </button>

          <button
            id="btn-new-contract-modal"
            onClick={() => {
              setContractForm({
                studentId: '',
                studentName: '',
                parentName: '',
                parentPhone: '',
                totalAmount: 48000,
                discountAmount: 0,
                downPayment: 8000,
                installmentCount: 6,
                startDate: new Date().toISOString().split('T')[0],
                notes: '2024-2025 Eğitim Dönemi Kayıt Sözleşmesi'
              });
              setIsContractModalOpen(true);
            }}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-2xl bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-black transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-base">post_add</span>
            Yeni Taksitlendirme & Sözleşme Yap
          </button>
        </div>
      </div>

      {/* Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Toplam Sözleşme Hacmi</span>
            <span className="p-2 rounded-xl bg-slate-100 text-slate-600 material-symbols-outlined text-sm">contract</span>
          </div>
          <div className="text-2xl font-black text-[#091426] mt-2">
            {totalAmount.toLocaleString('tr-TR')} ₺
          </div>
          <span className="text-[11px] text-slate-500 block mt-1">
            {contracts.length} Sözleşme • {installments.length} Toplam Taksit
          </span>
        </div>

        <div className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tahsil Edilen Tutar</span>
            <span className="text-xs font-black text-emerald-600">%{collectionPercent}</span>
          </div>
          <div className="text-2xl font-black text-emerald-600">
            {totalCollected.toLocaleString('tr-TR')} ₺
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div className="bg-emerald-500 h-full transition-all" style={{ width: `${collectionPercent}%` }} />
          </div>
        </div>

        <div className="p-5 bg-amber-50/60 rounded-3xl border border-amber-200/80 shadow-xs">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Bekleyen Tahsilat</span>
            <span className="material-symbols-outlined text-amber-600 text-lg">hourglass_top</span>
          </div>
          <div className="text-2xl font-black text-amber-700 mt-2">
            {totalPending.toLocaleString('tr-TR')} ₺
          </div>
          <span className="text-[11px] text-amber-700 font-medium block mt-1">
            {installments.filter(i => i.status === 'pending').length} Taksit Vadesini Bekliyor
          </span>
        </div>

        <div className="p-5 bg-rose-50/70 rounded-3xl border border-rose-200/80 shadow-xs">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">Geciken Tahsilatlar</span>
            <span className="material-symbols-outlined text-rose-600 text-lg">error</span>
          </div>
          <div className="text-2xl font-black text-rose-700 mt-2">
            {totalOverdue.toLocaleString('tr-TR')} ₺
          </div>
          <span className="text-[11px] text-rose-600 font-medium block mt-1">
            {installments.filter(i => i.status === 'overdue').length} Taksit Vadesi Geçti
          </span>
        </div>

      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 space-y-4">
        
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          
          {/* Search Box */}
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">
              search
            </span>
            <input
              id="input-finance-search"
              type="text"
              placeholder="Öğrenci Adı Soyadı, Veli Adı veya Telefon ile ara..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#f8f9ff] border border-slate-200/80 text-xs font-semibold text-[#091426] placeholder:text-slate-400 focus:outline-none focus:border-[#0058be] focus:ring-1 focus:ring-[#0058be]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* Student Filter Dropdown */}
          <div className="min-w-[200px]">
            <select
              id="select-finance-student-filter"
              value={selectedStudentFilter}
              onChange={e => setSelectedStudentFilter(e.target.value)}
              className="w-full px-3 py-2.5 rounded-2xl bg-[#f8f9ff] border border-slate-200/80 text-xs font-bold text-slate-700 focus:outline-none focus:border-[#0058be]"
            >
              <option value="all">Tüm Öğrenciler ({students.length})</option>
              {students.map(s => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.student_number})
                </option>
              ))}
            </select>
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-2xl overflow-x-auto">
            {[
              { id: 'all', label: 'Tümü' },
              { id: 'overdue', label: '⚠️ Gecikenler' },
              { id: 'pending', label: '⏳ Bekleyenler' },
              { id: 'paid', label: '✅ Ödenenler' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilterStatus(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  filterStatus === tab.id
                    ? 'bg-white text-[#091426] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

        </div>

        {/* Date Filter Badges */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 text-xs">
          <span className="text-[11px] font-bold text-slate-400">Vade Dönemi:</span>
          {[
            { id: 'all', label: 'Tüm Dönemler' },
            { id: 'this_month', label: '📅 Bu Ayki Vadeler' },
            { id: 'overdue', label: '🚨 Vadesi Dolanlar' }
          ].map(df => (
            <button
              key={df.id}
              onClick={() => setDateRangeFilter(df.id)}
              className={`px-3 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                dateRangeFilter === df.id
                  ? 'bg-indigo-50 text-[#0058be] border border-indigo-200'
                  : 'bg-slate-50 text-slate-600 border border-slate-100 hover:bg-slate-100'
              }`}
            >
              {df.label}
            </button>
          ))}
          <div className="ml-auto text-[11px] text-slate-400 font-medium">
            Listelenen: <strong className="text-[#091426]">{filteredInstallments.length}</strong> taksit kaydı
          </div>
        </div>

      </div>

      {/* Installments Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        
        <div className="p-5 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h3 className="text-sm font-extrabold text-[#091426]">
              Ödeme & Taksit Tablosu
            </h3>
            <p className="text-xs text-slate-400">Taksit detaylarını inceleyebilir, anında tahsilat alabilir veya taksit düzenleyebilirsiniz.</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f8f9ff] text-slate-500 font-bold uppercase text-[10px] border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-5">Öğrenci Adı Soyadı & Veli</th>
                <th className="py-3.5 px-4">Taksit No</th>
                <th className="py-3.5 px-4">Tutar</th>
                <th className="py-3.5 px-4">Vade Tarihi</th>
                <th className="py-3.5 px-4">Ödeme Tarihi / Yöntem</th>
                <th className="py-3.5 px-4">Durum</th>
                <th className="py-3.5 px-4">Açıklama / Not</th>
                <th className="py-3.5 px-5 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInstallments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <span className="material-symbols-outlined text-4xl block text-slate-300 mb-2">payments</span>
                    Aradığınız kriterlere uygun taksit kaydı bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredInstallments.map(inst => {
                  const isOverdue = inst.status === 'overdue';
                  const isPaid = inst.status === 'paid';

                  return (
                    <tr key={inst.id} className={`hover:bg-slate-50/80 transition ${isOverdue ? 'bg-rose-50/20' : ''}`}>
                      
                      {/* Öğrenci & Veli */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-xl bg-slate-100 text-[#091426] flex items-center justify-center font-bold text-xs">
                            {(inst.student_name || 'Ö')[0]}
                          </div>
                          <div>
                            <span className="font-bold text-[#091426] block leading-tight">
                              {inst.student_name || 'İsimsiz Öğrenci'}
                            </span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">
                              Veli: {inst.parent_name || '-'} {inst.parent_phone ? `(${inst.parent_phone})` : ''}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Taksit No */}
                      <td className="py-3.5 px-4 font-bold text-slate-700 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-black">
                          {inst.installment_number}. Taksit
                        </span>
                      </td>

                      {/* Tutar */}
                      <td className="py-3.5 px-4 font-black text-sm text-[#091426] whitespace-nowrap">
                        {inst.amount.toLocaleString('tr-TR')} ₺
                      </td>

                      {/* Vade Tarihi */}
                      <td className="py-3.5 px-4 font-mono text-slate-700 whitespace-nowrap">
                        <span className="font-bold">{inst.due_date}</span>
                        {isOverdue && (
                          <span className="block text-[10px] text-rose-600 font-bold">Vadesi Geçti</span>
                        )}
                      </td>

                      {/* Ödeme Tarihi / Yöntem */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isPaid ? (
                          <div>
                            <span className="font-bold text-emerald-700 block text-[11px]">{inst.paid_date || inst.due_date}</span>
                            <span className="text-[10px] text-slate-400 uppercase">
                              {inst.payment_method === 'credit_card' ? 'Kredi Kartı' : inst.payment_method === 'bank_transfer' ? 'Havale/EFT' : 'Nakit'}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">-</span>
                        )}
                      </td>

                      {/* Durum */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isOverdue ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 font-bold text-[10px]">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span> Gecikmede
                          </span>
                        ) : isPaid ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span> Ödendi
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-bold text-[10px]">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span> Bekliyor
                          </span>
                        )}
                      </td>

                      {/* Açıklama / Not */}
                      <td className="py-3.5 px-4 text-slate-500 text-[11px] max-w-[180px] truncate" title={inst.notes}>
                        {inst.notes || (isPaid ? 'Tahsilat tamamlandı' : 'Vade bekleniyor')}
                      </td>

                      {/* Aksiyonlar */}
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {!isPaid ? (
                            <>
                              <button
                                onClick={() => setSelectedInstallmentForCall(inst)}
                                title="Veli Ara & CRM Kaydet"
                                className="p-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 transition flex items-center gap-1 text-xs font-bold cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-sm">phone_in_talk</span>
                                <span className="hidden sm:inline">Veli Ara</span>
                              </button>

                              <button
                                onClick={() => {
                                  setSelectedInstallmentForPay(inst);
                                  setQuickPayData({
                                    paymentMethod: 'bank_transfer',
                                    paidDate: new Date().toISOString().split('T')[0],
                                    notes: ''
                                  });
                                }}
                                title="Tahsil Et"
                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs cursor-pointer flex items-center gap-1"
                              >
                                <span className="material-symbols-outlined text-sm">payments</span>
                                Tahsil Et
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => setSelectedReceiptInstallment(inst)}
                              title="Tahsilat Makbuzu Görüntüle / Yazdır"
                              className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-sm text-[#0058be]">receipt_long</span>
                              Makbuz
                            </button>
                          )}

                          {/* Edit Installment */}
                          <button
                            onClick={() => {
                              setSelectedInstallmentForEdit(inst);
                              setEditFormData({
                                studentName: inst.student_name || '',
                                parentName: inst.parent_name || '',
                                parentPhone: inst.parent_phone || '',
                                amount: inst.amount,
                                dueDate: inst.due_date,
                                notes: inst.notes || '',
                                status: inst.status
                              });
                            }}
                            title="Taksit Bilgilerini Düzenle"
                            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-sm">edit</span>
                          </button>

                          {/* Delete Installment */}
                          <button
                            onClick={() => handleDeleteInstallment(inst)}
                            title="Taksiti Sil"
                            className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-sm">delete</span>
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* CRM Recent Calls Log Card */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-extrabold text-[#091426]">
            Son Veli Görüşme ve Arama Kayıtları (CRM)
          </h3>
          <span className="text-xs text-slate-400">{db.parentCalls.length} Arama Kaydı</span>
        </div>
        
        <div className="space-y-2.5">
          {db.parentCalls.slice(0, 5).map(call => (
            <div key={call.id} className="p-4 rounded-2xl bg-[#f8f9ff] border border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xs text-[#091426]">{call.student_name || 'Öğrenci Velisi'}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                    call.result === 'promise' ? 'bg-emerald-100 text-emerald-800' :
                    call.result === 'unreachable' ? 'bg-rose-100 text-rose-800' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {call.result === 'promise' ? 'Ödeme Sözü Alındı' : call.result === 'unreachable' ? 'Ulaşılamadı' : call.result}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-snug">{call.notes}</p>
                {call.promised_payment_date && (
                  <span className="text-[10px] font-bold text-[#0058be] block">
                    🎯 Söz Verilen Tarih: {call.promised_payment_date}
                  </span>
                )}
              </div>

              <div className="text-right text-[10px] text-slate-400 shrink-0">
                <span>Arayan: {call.caller_name}</span>
                <span className="block">{new Date(call.call_date).toLocaleString('tr-TR')}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )}

      {/* ========================================================================= */}
      {/* 1. YENİ TAKSİTLENDİRME & SÖZLEŞME MODALI */}
      {/* ========================================================================= */}
      {isContractModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 border border-slate-100 my-8 max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-center pb-4 border-b border-slate-100 mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-[#0058be] flex items-center justify-center">
                  <span className="material-symbols-outlined text-2xl">post_add</span>
                </div>
                <div>
                  <h3 className="text-base font-black text-[#091426]">Yeni Taksitlendirme & Sözleşme Oluştur</h3>
                  <p className="text-xs text-slate-500">Öğrenci adı, tutar, peşinat, taksit sayısı ve vade tarihlerini belirleyin.</p>
                </div>
              </div>
              <button
                onClick={() => setIsContractModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveContract} className="space-y-5">
              
              {/* Öğrenci Seçimi veya Manuel Ad Soyad */}
              <div className="bg-[#f8f9ff] p-4 rounded-2xl border border-slate-200/70 space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-black text-[#091426]">1. Öğrenci & Veli Bilgileri</label>
                  <span className="text-[11px] text-slate-500">Sistemden seçin veya el ile yazın</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Kayıtlı Öğrenci Seç</label>
                    <select
                      id="contract-select-student"
                      value={contractForm.studentId || 'custom'}
                      onChange={e => handleStudentSelectInContract(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-bold text-[#091426]"
                    >
                      <option value="custom">-- Serbest / El ile İsim Gir --</option>
                      {students.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.full_name} ({s.student_number})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Öğrenci Adı Soyadı *</label>
                    <input
                      id="contract-input-student-name"
                      type="text"
                      required
                      placeholder="Örn: Ahmet Yılmaz"
                      value={contractForm.studentName}
                      onChange={e => setContractForm(prev => ({ ...prev, studentName: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#091426] bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Veli Adı Soyadı</label>
                    <input
                      type="text"
                      placeholder="Örn: Mehmet Yılmaz (Baba)"
                      value={contractForm.parentName}
                      onChange={e => setContractForm(prev => ({ ...prev, parentName: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Veli Telefon Numarası</label>
                    <input
                      type="tel"
                      placeholder="0532 000 00 00"
                      value={contractForm.parentPhone}
                      onChange={e => setContractForm(prev => ({ ...prev, parentPhone: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Tutar, İndirim, Peşinat ve Taksit Sayısı */}
              <div className="bg-[#f8f9ff] p-4 rounded-2xl border border-slate-200/70 space-y-3">
                <label className="text-xs font-black text-[#091426]">2. Tutar ve Taksitlendirme Detayları</label>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Toplam Sözleşme Tutarı (₺) *</label>
                    <input
                      id="contract-input-total-amount"
                      type="number"
                      required
                      min={100}
                      step={100}
                      value={contractForm.totalAmount}
                      onChange={e => setContractForm(prev => ({ ...prev, totalAmount: Number(e.target.value) }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-black text-[#091426] bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">İndirim Tutarı (₺)</label>
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={contractForm.discountAmount}
                      onChange={e => setContractForm(prev => ({ ...prev, discountAmount: Number(e.target.value) }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Peşinat / Peşin Ödenen (₺)</label>
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={contractForm.downPayment}
                      onChange={e => setContractForm(prev => ({ ...prev, downPayment: Number(e.target.value) }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-emerald-700 font-bold bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Taksit Sayısı *</label>
                    <select
                      id="contract-select-installment-count"
                      value={contractForm.installmentCount}
                      onChange={e => setContractForm(prev => ({ ...prev, installmentCount: Number(e.target.value) }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-black text-[#0058be] bg-white"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(num => (
                        <option key={num} value={num}>
                          {num} Taksit
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">İlk Taksit Vade Başlangıç Tarihi *</label>
                    <input
                      id="contract-input-start-date"
                      type="date"
                      required
                      value={contractForm.startDate}
                      onChange={e => setContractForm(prev => ({ ...prev, startDate: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#0058be] bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Sözleşme / Kayıt Notu</label>
                    <input
                      type="text"
                      placeholder="Örn: Peşinat elden alındı, kalan 6 taksit"
                      value={contractForm.notes}
                      onChange={e => setContractForm(prev => ({ ...prev, notes: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Otomatik Hesaplanmış Taksit Önizleme & Düzenleme Tablosu */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-black text-[#091426]">
                    3. Taksit Dağılımı ve Vade Tarihleri Önizlemesi ({previewInstallments.length} Taksit)
                  </label>
                  <span className="text-[11px] font-bold text-emerald-700">
                    Kalan Taksitlendirilen: {Math.max(0, (contractForm.totalAmount - contractForm.discountAmount) - contractForm.downPayment).toLocaleString('tr-TR')} ₺
                  </span>
                </div>

                <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#f8f9ff] text-slate-500 font-bold text-[10px] border-b border-slate-100 sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Taksit No</th>
                        <th className="py-2 px-3">Vade Tarihi</th>
                        <th className="py-2 px-3">Tutar (₺)</th>
                        <th className="py-2 px-3">Açıklama</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {previewInstallments.map((pi, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-bold text-slate-700">{pi.installment_number}. Taksit</td>
                          <td className="py-1 px-3">
                            <input
                              type="date"
                              value={pi.due_date}
                              onChange={e => {
                                const newDate = e.target.value;
                                setPreviewInstallments(prev =>
                                  prev.map((item, i) => (i === idx ? { ...item, due_date: newDate } : item))
                                );
                              }}
                              className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-mono font-bold text-[#0058be]"
                            />
                          </td>
                          <td className="py-1 px-3">
                            <input
                              type="number"
                              value={pi.amount}
                              onChange={e => {
                                const newAmount = Number(e.target.value);
                                setPreviewInstallments(prev =>
                                  prev.map((item, i) => (i === idx ? { ...item, amount: newAmount } : item))
                                );
                              }}
                              className="w-28 px-2 py-1 rounded-lg border border-slate-200 text-xs font-black text-[#091426]"
                            />
                          </td>
                          <td className="py-1 px-3">
                            <input
                              type="text"
                              value={pi.notes || ''}
                              onChange={e => {
                                const newNote = e.target.value;
                                setPreviewInstallments(prev =>
                                  prev.map((item, i) => (i === idx ? { ...item, notes: newNote } : item))
                                );
                              }}
                              className="w-full px-2 py-1 rounded-lg border border-slate-200 text-xs text-slate-600"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsContractModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  id="btn-confirm-save-contract"
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-black transition shadow cursor-pointer flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-base">check_circle</span>
                  Sözleşmeyi ve Taksitleri Onayla & Kaydet
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. YENİ ÖDEME / TAHSİLAT GİRİŞİ MODALI */}
      {/* ========================================================================= */}
      {isDirectPayModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 my-8">
            
            <div className="flex justify-between items-center pb-4 border-b border-slate-100 mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <span className="material-symbols-outlined text-2xl">payments</span>
                </div>
                <div>
                  <h3 className="text-base font-black text-[#091426]">Yeni Ödeme & Tahsilat Girişi</h3>
                  <p className="text-xs text-slate-500">Öğrenci adı, tutar, ödeme tarihi ve yöntemi ile tahsilat kaydedin.</p>
                </div>
              </div>
              <button
                onClick={() => setIsDirectPayModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveDirectPayment} className="space-y-4">
              
              {/* Öğrenci Seçimi */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Kayıtlı Öğrenci Seç (İsteğe Bağlı)</label>
                <select
                  id="direct-pay-select-student"
                  value={directPayForm.studentId || 'custom'}
                  onChange={e => handleStudentSelectInDirectPay(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-[#091426] bg-[#f8f9ff]"
                >
                  <option value="custom">-- Serbest / El ile İsim Gir --</option>
                  {students.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} ({s.student_number})
                    </option>
                  ))}
                </select>
              </div>

              {/* Öğrenci Adı & Veli Bilgileri */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Öğrenci Adı Soyadı *</label>
                  <input
                    id="direct-pay-student-name"
                    type="text"
                    required
                    placeholder="Ad Soyad"
                    value={directPayForm.studentName}
                    onChange={e => setDirectPayForm(prev => ({ ...prev, studentName: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-[#091426]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Veli Adı & Telefon</label>
                  <input
                    type="text"
                    placeholder="Veli Adı / Tel"
                    value={directPayForm.parentName ? `${directPayForm.parentName} (${directPayForm.parentPhone})` : directPayForm.parentPhone}
                    onChange={e => setDirectPayForm(prev => ({ ...prev, parentPhone: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              {/* Tutar & Tarih */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tahsil Edilen Tutar (₺) *</label>
                  <input
                    id="direct-pay-amount"
                    type="number"
                    required
                    min={1}
                    value={directPayForm.amount}
                    onChange={e => setDirectPayForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-black text-emerald-700 bg-emerald-50/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Ödeme Tarihi *</label>
                  <input
                    id="direct-pay-date"
                    type="date"
                    required
                    value={directPayForm.paymentDate}
                    onChange={e => setDirectPayForm(prev => ({ ...prev, paymentDate: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-[#0058be]"
                  />
                </div>
              </div>

              {/* Ödeme Yöntemi */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Ödeme Yöntemi *</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'bank_transfer', label: 'Banka / Havale', icon: 'account_balance' },
                    { id: 'credit_card', label: 'Kredi Kartı', icon: 'credit_card' },
                    { id: 'cash', label: 'Nakit / Elden', icon: 'payments' },
                  ].map(m => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setDirectPayForm(prev => ({ ...prev, paymentMethod: m.id as PaymentMethod }))}
                      className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition cursor-pointer ${
                        directPayForm.paymentMethod === m.id
                          ? 'border-[#0058be] bg-indigo-50/50 text-[#0058be]'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className="material-symbols-outlined text-base">{m.icon}</span>
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Not & Açıklama */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Açıklama / Makbuz / Dekont No</label>
                <input
                  type="text"
                  placeholder="Örn: 2. Taksit EFT ödemesi veya Dekont #4819"
                  value={directPayForm.notes}
                  onChange={e => setDirectPayForm(prev => ({ ...prev, notes: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              {/* SMS Gönderim Checkbox */}
              <label className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={directPayForm.sendSms}
                  onChange={e => setDirectPayForm(prev => ({ ...prev, sendSms: e.target.checked }))}
                  className="rounded text-[#0058be] focus:ring-0 w-4 h-4"
                />
                <span className="text-xs font-semibold text-slate-700">
                  Veliye otomatik SMS bilgilendirmesi gönderilsin
                </span>
              </label>

              {/* Actions */}
              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsDirectPayModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  İptal
                </button>
                <button
                  id="btn-confirm-direct-pay"
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition shadow cursor-pointer flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-base">check_circle</span>
                  Tahsilatı Kaydet
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. TEKİL TAKSİT HIZLI TAHSİLAT MODALI */}
      {/* ========================================================================= */}
      {selectedInstallmentForPay && (
        <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 border border-slate-100">
            <h3 className="text-base font-black text-[#091426] mb-1">Taksit Tahsilatı Al</h3>
            <div className="p-3 bg-[#f8f9ff] rounded-2xl border border-slate-100 mb-4">
              <span className="text-xs font-bold text-[#091426] block">{selectedInstallmentForPay.student_name}</span>
              <span className="text-[11px] text-slate-500 block">
                {selectedInstallmentForPay.installment_number}. Taksit • Vade: {selectedInstallmentForPay.due_date}
              </span>
              <span className="text-base font-black text-emerald-600 block mt-1">
                {selectedInstallmentForPay.amount.toLocaleString('tr-TR')} ₺
              </span>
            </div>

            <form onSubmit={handleConfirmQuickPay} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ödeme Tarihi</label>
                <input
                  type="date"
                  required
                  value={quickPayData.paidDate}
                  onChange={e => setQuickPayData(prev => ({ ...prev, paidDate: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#0058be]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ödeme Yöntemi</label>
                <select
                  value={quickPayData.paymentMethod}
                  onChange={e => setQuickPayData(prev => ({ ...prev, paymentMethod: e.target.value as PaymentMethod }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-bold"
                >
                  <option value="bank_transfer">Banka Havalesi / EFT</option>
                  <option value="credit_card">Kredi Kartı / POS</option>
                  <option value="cash">Nakit / Elden</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tahsilat Notu / Dekont No</label>
                <input
                  type="text"
                  placeholder="İsteğe bağlı not..."
                  value={quickPayData.notes}
                  onChange={e => setQuickPayData(prev => ({ ...prev, notes: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedInstallmentForPay(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow cursor-pointer"
                >
                  Tahsilatı Onayla
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. TAKSİT DÜZENLEME MODALI */}
      {/* ========================================================================= */}
      {selectedInstallmentForEdit && (
        <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-slate-100">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-black text-[#091426]">Taksit Bilgilerini Düzenle</h3>
              <button onClick={() => setSelectedInstallmentForEdit(null)} className="text-slate-400">✕</button>
            </div>

            <form onSubmit={handleSaveEditInstallment} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Öğrenci Adı Soyadı</label>
                <input
                  type="text"
                  required
                  value={editFormData.studentName}
                  onChange={e => setEditFormData(prev => ({ ...prev, studentName: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tutar (₺)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editFormData.amount}
                    onChange={e => setEditFormData(prev => ({ ...prev, amount: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-black text-[#091426]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Vade Tarihi</label>
                  <input
                    type="date"
                    required
                    value={editFormData.dueDate}
                    onChange={e => setEditFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#0058be]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Veli Adı</label>
                  <input
                    type="text"
                    value={editFormData.parentName}
                    onChange={e => setEditFormData(prev => ({ ...prev, parentName: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Veli Telefonu</label>
                  <input
                    type="text"
                    value={editFormData.parentPhone}
                    onChange={e => setEditFormData(prev => ({ ...prev, parentPhone: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Durum</label>
                <select
                  value={editFormData.status}
                  onChange={e => setEditFormData(prev => ({ ...prev, status: e.target.value as InstallmentStatus }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                >
                  <option value="pending">⏳ Bekliyor</option>
                  <option value="paid">✅ Ödendi</option>
                  <option value="overdue">⚠️ Gecikmede</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Not / Açıklama</label>
                <input
                  type="text"
                  value={editFormData.notes}
                  onChange={e => setEditFormData(prev => ({ ...prev, notes: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedInstallmentForEdit(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-bold transition shadow cursor-pointer"
                >
                  Güncellemeyi Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. RESMİ TAHSİLAT MAKBUZU MODALI (YAZDIR / GÖRÜNTÜLE) */}
      {/* ========================================================================= */}
      {selectedReceiptInstallment && (
        <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-8 border border-slate-200 text-[#091426]">
            
            {/* Makbuz Başlığı */}
            <div className="flex justify-between items-start border-b border-slate-200 pb-4 mb-4">
              <div>
                <h2 className="text-base font-black tracking-tight text-[#0058be]">AKADEMİK PLUS KOÇLUK MERKEZİ</h2>
                <p className="text-[10px] text-slate-500">Resmi Tahsilat Makbuzu (Dekont)</p>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-mono font-bold text-slate-700 block">
                  Makbuz No: #{selectedReceiptInstallment.id.substring(0, 8).toUpperCase()}
                </span>
                <span className="text-[10px] text-slate-400">
                  Tarih: {selectedReceiptInstallment.paid_date || selectedReceiptInstallment.due_date}
                </span>
              </div>
            </div>

            {/* Makbuz Detayları */}
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Öğrenci Adı Soyadı:</span>
                  <strong className="text-[#091426]">{selectedReceiptInstallment.student_name}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Veli / Ödeyen:</span>
                  <span className="font-semibold">{selectedReceiptInstallment.parent_name || 'Veli'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">İletişim:</span>
                  <span className="font-mono">{selectedReceiptInstallment.parent_phone || '-'}</span>
                </div>
              </div>

              <div className="p-3 bg-indigo-50/50 rounded-xl space-y-1.5 border border-indigo-100">
                <div className="flex justify-between">
                  <span className="text-slate-600 font-medium">Ödeme Kalemi:</span>
                  <span className="font-bold">{selectedReceiptInstallment.installment_number}. Dönem Taksiti</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 font-medium">Ödeme Şekli:</span>
                  <span className="font-bold uppercase">
                    {selectedReceiptInstallment.payment_method === 'credit_card' ? 'Kredi Kartı / POS' : selectedReceiptInstallment.payment_method === 'bank_transfer' ? 'Banka Havalesi / EFT' : 'Nakit'}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-indigo-200/60">
                  <span className="text-sm font-black text-slate-900">Tahsil Edilen Tutar:</span>
                  <span className="text-lg font-black text-emerald-600">
                    {selectedReceiptInstallment.amount.toLocaleString('tr-TR')} ₺
                  </span>
                </div>
              </div>

              {selectedReceiptInstallment.notes && (
                <div className="text-[11px] text-slate-500 italic">
                  Not: {selectedReceiptInstallment.notes}
                </div>
              )}
            </div>

            {/* Alt İmza Alanı */}
            <div className="mt-8 pt-4 border-t border-dashed border-slate-300 flex justify-between items-end text-center text-[10px] text-slate-500">
              <div>
                <span className="block mb-6">Tahsil Eden Yetkili</span>
                <span className="font-bold text-slate-800">Akademik Plus Muhasebe</span>
              </div>
              <div>
                <span className="block mb-6">Ödeyen İmza</span>
                <span className="font-bold text-slate-800">{selectedReceiptInstallment.parent_name || 'Veli'}</span>
              </div>
            </div>

            {/* Makbuz Butonları */}
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setSelectedReceiptInstallment(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Kapat
              </button>
              <button
                onClick={() => {
                  window.print();
                  showToast('Yazdırılıyor', 'Tahsilat makbuzu yazdırma ekranına gönderildi.', 'info');
                }}
                className="px-5 py-2 rounded-xl bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-black transition flex items-center gap-1.5 cursor-pointer shadow"
              >
                <span className="material-symbols-outlined text-sm">print</span>
                Makbuzu Yazdır
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. CALL CRM MODAL */}
      {/* ========================================================================= */}
      {selectedInstallmentForCall && (
        <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-slate-100">
            <div className="flex justify-between items-center mb-3">
              <div>
                <h3 className="text-base font-bold text-[#091426]">Veli Arama & CRM Kaydı</h3>
                <p className="text-xs text-slate-500">
                  {selectedInstallmentForCall.parent_name} ({selectedInstallmentForCall.parent_phone})
                </p>
              </div>
              <button onClick={() => setSelectedInstallmentForCall(null)} className="text-slate-400">✕</button>
            </div>

            <form onSubmit={handleLogCall} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Görüşme Sonucu</label>
                <select
                  value={callResult}
                  onChange={e => setCallResult(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-bold"
                >
                  <option value="promise">Ödeme Sözü Alındı (Söz Tarihi Belirle)</option>
                  <option value="unreachable">Ulaşılamadı (Cevap Vermedi)</option>
                  <option value="wrong_number">Yanlış Numara</option>
                  <option value="paid">Zaten Ödendiğini Belirtti (Dekont İstenecek)</option>
                  <option value="other">Diğer / Özel Durum</option>
                </select>
              </div>

              {callResult === 'promise' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Söz Verilen Ödeme Tarihi</label>
                  <input
                    type="date"
                    value={promisedDate}
                    onChange={e => setPromisedDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#0058be]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Görüşme Notu</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Görüşülen kişi ve konuşulan detayları yazınız..."
                  value={callNotes}
                  onChange={e => setCallNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedInstallmentForCall(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-bold transition shadow cursor-pointer"
                >
                  Görüşmeyi Kaydet & SMS Gönder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
