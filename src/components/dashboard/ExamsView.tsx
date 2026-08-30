import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { db } from '../../lib/supabase';
import { Exam, ExamType, ExamResult, Student, AcademicField, DetailedSubjectScores } from '../../types';
import { showToast } from '../common/ToastContainer';
import { OpticReaderModal } from './OpticReaderModal';
import { StudentDetailAnalysisModal } from './StudentDetailAnalysisModal';

export const ExamsView: React.FC = () => {
  const exams = db.exams;
  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || '');
  const [rankingTab, setRankingTab] = useState<'tyt' | 'ayt_say' | 'ayt_ea' | 'ayt_soz' | 'lgs' | 'kpss' | 'all'>('tyt');
  
  // Modals
  const [isOpticModalOpen, setIsOpticModalOpen] = useState(false);
  const [isNewExamModalOpen, setIsNewExamModalOpen] = useState(false);
  const [isScoreModalOpen, setIsScoreModalOpen] = useState(false);
  const [selectedStudentForScore, setSelectedStudentForScore] = useState<Student | null>(null);
  const [selectedStudentForAnalysis, setSelectedStudentForAnalysis] = useState<Student | null>(null);
  const [inspectingResult, setInspectingResult] = useState<ExamResult | null>(null);

  // New Exam Form
  const [newExamTitle, setNewExamTitle] = useState('');
  const [newExamType, setNewExamType] = useState<ExamType>('tyt');
  const [newExamDate, setNewExamDate] = useState(new Date().toISOString().split('T')[0]);

  // Manual Score Entry Form State
  const [scores, setScores] = useState<DetailedSubjectScores>({
    tr_t: 30, tr_f: 5,
    mat_t: 25, mat_f: 5,
    fen_t: 12, fen_f: 4,
    sos_t: 15, sos_f: 3,
    ayt_mat_t: 30, ayt_mat_f: 4,
    fiz_t: 10, fiz_f: 3,
    kim_t: 9, kim_f: 3,
    biy_t: 10, biy_f: 2,
    edb_t: 20, edb_f: 3,
    tar1_t: 8, tar1_f: 2,
    cog1_t: 5, cog1_f: 1,
    ink_t: 9, ink_f: 1,
    din_t: 10, din_f: 0,
    ing_t: 9, ing_f: 1,
    tar_kpss_t: 22, tar_kpss_f: 4,
    cog_kpss_t: 15, cog_kpss_f: 3,
    vat_t: 8, vat_f: 1,
    guncel_t: 5, guncel_f: 1
  });

  const selectedExam = exams.find(e => e.id === selectedExamId) || exams[0];
  const allExamResults = db.examResults.filter(r => r.exam_id === selectedExam?.id);

  const isLgsExam = selectedExam?.exam_type === 'lgs';
  const isKpssExam = selectedExam?.exam_type === 'kpss';

  // Filtered and Sorted list according to selected ranking tab
  let displayedResults: ExamResult[] = [];
  if (isLgsExam || rankingTab === 'lgs') {
    displayedResults = [...allExamResults].sort((a, b) => (b.lgs_net || b.net_score) - (a.lgs_net || a.net_score));
  } else if (isKpssExam || rankingTab === 'kpss') {
    displayedResults = [...allExamResults].sort((a, b) => (b.kpss_total_net || b.net_score) - (a.kpss_total_net || a.net_score));
  } else if (rankingTab === 'tyt') {
    displayedResults = [...allExamResults].sort((a, b) => (b.tyt_net || b.net_score) - (a.tyt_net || a.net_score));
  } else if (rankingTab === 'ayt_say') {
    displayedResults = [...allExamResults]
      .filter(r => (r.ayt_say_net || 0) > 0 || r.student_field === 'sayisal')
      .sort((a, b) => (b.ayt_say_net || 0) - (a.ayt_say_net || 0));
  } else if (rankingTab === 'ayt_ea') {
    displayedResults = [...allExamResults]
      .filter(r => (r.ayt_ea_net || 0) > 0 || r.student_field === 'esit_agirlik')
      .sort((a, b) => (b.ayt_ea_net || 0) - (a.ayt_ea_net || 0));
  } else if (rankingTab === 'ayt_soz') {
    displayedResults = [...allExamResults]
      .filter(r => (r.ayt_soz_net || 0) > 0 || r.student_field === 'sozel')
      .sort((a, b) => (b.ayt_soz_net || 0) - (a.ayt_soz_net || 0));
  } else {
    displayedResults = [...allExamResults].sort((a, b) => b.net_score - a.net_score);
  }

  // Auto-calculated class averages
  const count = allExamResults.length || 1;
  const avgTr = allExamResults.reduce((sum, r) => sum + Math.max(0, r.scores.tr_t - (isLgsExam ? r.scores.tr_f / 3 : r.scores.tr_f / 4)), 0) / count;
  const avgMat = allExamResults.reduce((sum, r) => sum + Math.max(0, r.scores.mat_t - (isLgsExam ? r.scores.mat_f / 3 : r.scores.mat_f / 4)), 0) / count;
  const avgFen = allExamResults.reduce((sum, r) => sum + Math.max(0, r.scores.fen_t - (isLgsExam ? r.scores.fen_f / 3 : r.scores.fen_f / 4)), 0) / count;
  const avgSos = allExamResults.reduce((sum, r) => sum + Math.max(0, r.scores.sos_t - r.scores.sos_f / 4), 0) / count;
  const avgTytNet = avgTr + avgMat + avgFen + avgSos;

  const avgAytSay = allExamResults.reduce((sum, r) => sum + (r.ayt_say_net || 0), 0) / (allExamResults.filter(r => (r.ayt_say_net || 0) > 0).length || 1);
  const avgAytEa = allExamResults.reduce((sum, r) => sum + (r.ayt_ea_net || 0), 0) / (allExamResults.filter(r => (r.ayt_ea_net || 0) > 0).length || 1);
  
  const avgLgsNet = allExamResults.reduce((sum, r) => sum + (r.lgs_net || r.net_score || 0), 0) / count;
  const avgLgsScore = allExamResults.reduce((sum, r) => sum + (r.total_score || 0), 0) / count;

  const avgKpssNet = allExamResults.reduce((sum, r) => sum + (r.kpss_total_net || r.net_score || 0), 0) / count;

  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExamTitle) return;

    const created = db.addExam({
      title: newExamTitle,
      exam_type: newExamType,
      date: newExamDate,
      total_participants: 60,
      average_net: newExamType === 'lgs' ? 62.5 : newExamType === 'kpss' ? 78.0 : 75.0
    });

    showToast('Deneme Tanımlandı', `${created.title} başarıyla oluşturuldu.`, 'success');
    setSelectedExamId(created.id);
    if (newExamType === 'lgs') setRankingTab('lgs');
    else if (newExamType === 'kpss') setRankingTab('kpss');
    else setRankingTab('tyt');
    setIsNewExamModalOpen(false);
    setNewExamTitle('');
  };

  const handleSaveScores = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentForScore || !selectedExam) return;

    db.addOrUpdateExamResult({
      exam_id: selectedExam.id,
      student_id: selectedStudentForScore.id,
      student_name: selectedStudentForScore.full_name,
      student_number: selectedStudentForScore.student_number,
      student_field: selectedStudentForScore.field,
      scores
    });

    showToast('Sonuç Kaydedildi', `${selectedStudentForScore.full_name} için deneme ve sıralama güncellendi.`, 'success');
    setIsScoreModalOpen(false);
  };

  const openScoreEditor = (student: Student) => {
    setSelectedStudentForScore(student);
    const existing = allExamResults.find(r => r.student_id === student.id);
    if (existing) {
      setScores(existing.scores);
    } else {
      setScores({
        tr_t: isLgsExam ? 18 : 28, tr_f: isLgsExam ? 2 : 6,
        mat_t: isLgsExam ? 16 : 20, mat_f: isLgsExam ? 3 : 5,
        fen_t: isLgsExam ? 17 : 10, fen_f: isLgsExam ? 2 : 4,
        sos_t: 14, sos_f: 4,
        ayt_mat_t: 25, ayt_mat_f: 5,
        fiz_t: 8, fiz_f: 3,
        kim_t: 8, kim_f: 2,
        biy_t: 9, biy_f: 2,
        edb_t: 18, edb_f: 4,
        tar1_t: 7, tar1_f: 2,
        cog1_t: 5, cog1_f: 1,
        ink_t: 9, ink_f: 1,
        din_t: 10, din_f: 0,
        ing_t: 9, ing_f: 1,
        tar_kpss_t: 22, tar_kpss_f: 4,
        cog_kpss_t: 15, cog_kpss_f: 3,
        vat_t: 8, vat_f: 1,
        guncel_t: 5, guncel_f: 1
      });
    }
    setIsScoreModalOpen(true);
  };

  const handleSendSingleSms = (res: ExamResult) => {
    const student = db.students.find(s => s.id === res.student_id);
    const phone = student?.parent_phone || '0532 000 0000';
    const parent = student?.parent_name || `${res.student_name} Velisi`;

    let smsText = '';
    if (isLgsExam) {
      smsText = `Sayın Velimiz, ${res.student_name} öğrencimizin "${selectedExam.title}" LGS denemesi: Net: ${res.lgs_net || res.net_score} Net (90 Soru), Puan: ${res.total_score} (Sıralama: #${res.rank_general || 1}). Detaylı karne öğrenci portalındadır.`;
    } else if (isKpssExam) {
      smsText = `Sayın ${parent}, "${selectedExam.title}" KPSS deneme sonucunuz: GY Net: ${res.kpss_gy_net || '-'}, GK Net: ${res.kpss_gk_net || '-'}, Toplam: ${res.kpss_total_net || res.net_score} Net, Puan: ${res.total_score} (Derece: #${res.rank_general || 1}).`;
    } else {
      smsText = `Sayın Velimiz, ${res.student_name} öğrencimizin "${selectedExam.title}" sınavı sonuçlanmıştır: TYT Net: ${res.tyt_net || res.net_score} (TYT Sıra: ${res.rank_tyt || res.rank_general}), AYT Net: ${res.student_field === 'esit_agirlik' ? (res.ayt_ea_net || 0) : (res.ayt_say_net || 0)} (Alan Sıra: ${res.student_field === 'esit_agirlik' ? (res.rank_ayt_ea || 1) : (res.rank_ayt_say || 1)}). Detaylı karne öğrenci portalındadır.`;
    }

    db.smsLogs.unshift({
      id: 'sms-' + Date.now(),
      recipient_name: `${parent} (${res.student_name})`,
      recipient_phone: phone,
      message: smsText,
      sent_at: new Date().toISOString(),
      type: 'general',
      status: 'delivered'
    });

    showToast('SMS İletildi 📱', `${res.student_name} velisine sınav karne SMS'i başarıyla gönderildi.`, 'success');
  };

  const handleExportRankingExcel = () => {
    let dataToExport: any[] = [];

    if (isLgsExam) {
      dataToExport = displayedResults.map((r, i) => ({
        "Genel Sıra": i + 1,
        "Öğrenci Adı": r.student_name,
        "Öğrenci No": r.student_number,
        "Türkçe D/Y": `${r.scores.tr_t}D / ${r.scores.tr_f}Y`,
        "Matematik D/Y": `${r.scores.mat_t}D / ${r.scores.mat_f}Y`,
        "Fen D/Y": `${r.scores.fen_t}D / ${r.scores.fen_f}Y`,
        "İnkılap D/Y": `${r.scores.ink_t || 0}D / ${r.scores.ink_f || 0}Y`,
        "Din D/Y": `${r.scores.din_t || 0}D / ${r.scores.din_f || 0}Y`,
        "İngilizce D/Y": `${r.scores.ing_t || 0}D / ${r.scores.ing_f || 0}Y`,
        "Toplam LGS Net": r.lgs_net || r.net_score,
        "LGS 500 Puanı": r.total_score,
        "Kurum Derecesi": r.rank_general || i + 1
      }));
    } else if (isKpssExam) {
      dataToExport = displayedResults.map((r, i) => ({
        "Genel Sıra": i + 1,
        "Öğrenci Adı": r.student_name,
        "Öğrenci No": r.student_number,
        "Türkçe D/Y": `${r.scores.tr_t}D / ${r.scores.tr_f}Y`,
        "Matematik D/Y": `${r.scores.mat_t}D / ${r.scores.mat_f}Y`,
        "Tarih D/Y": `${r.scores.tar_kpss_t || r.scores.tar1_t || 0}D / ${r.scores.tar_kpss_f || r.scores.tar1_f || 0}Y`,
        "Coğrafya D/Y": `${r.scores.cog_kpss_t || r.scores.cog1_t || 0}D / ${r.scores.cog_kpss_f || r.scores.cog1_f || 0}Y`,
        "Vatandaşlık D/Y": `${r.scores.vat_t || 0}D / ${r.scores.vat_f || 0}Y`,
        "Güncel Bilgiler D/Y": `${r.scores.guncel_t || 0}D / ${r.scores.guncel_f || 0}Y`,
        "KPSS GY Net": r.kpss_gy_net || '-',
        "KPSS GK Net": r.kpss_gk_net || '-',
        "Toplam KPSS Net": r.kpss_total_net || r.net_score,
        "KPSS Puanı": r.total_score,
        "Kurum Derecesi": r.rank_general || i + 1
      }));
    } else {
      dataToExport = displayedResults.map((r, i) => {
        const trNet = (r.scores.tr_t - r.scores.tr_f / 4).toFixed(2);
        const matNet = (r.scores.mat_t - r.scores.mat_f / 4).toFixed(2);
        const fenNet = (r.scores.fen_t - r.scores.fen_f / 4).toFixed(2);
        const sosNet = (r.scores.sos_t - r.scores.sos_f / 4).toFixed(2);

        return {
          "Genel Sıra": i + 1,
          "Öğrenci Adı": r.student_name,
          "Öğrenci No": r.student_number,
          "Alan": r.student_field?.toUpperCase() || 'SAYISAL',
          "TYT Türkçe Net": trNet,
          "TYT Mat Net": matNet,
          "TYT Fen Net": fenNet,
          "TYT Sosyal Net": sosNet,
          "Toplam TYT Net": r.tyt_net || r.net_score,
          "AYT Sayısal Net": r.ayt_say_net || '-',
          "AYT EA Net": r.ayt_ea_net || '-',
          "AYT Sözel Net": r.ayt_soz_net || '-',
          "Tahmini Puan": r.total_score,
          "TYT Sırası": r.rank_tyt || i + 1,
          "AYT SAY Sırası": r.rank_ayt_say || '-',
          "AYT EA Sırası": r.rank_ayt_ea || '-'
        };
      });
    }

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    const sheetName = isLgsExam ? 'LGS_Siralama' : isKpssExam ? 'KPSS_Siralama' : 'YKS_Siralama';
    
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    XLSX.writeFile(workbook, `${selectedExam.title.replace(/\s+/g, '_')}_${sheetName}.xlsx`);
    showToast('Excel İndirildi', 'Sıralama listesi Excel dosyası olarak indirildi.', 'info');
  };

  const handlePrintBatchReport = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      
      {/* Printable Multi-Student Report Cards (Rendered during Print) */}
      <div className="hidden print:block printable-area p-4 bg-white">
        <div className="text-center border-b-2 border-slate-900 pb-3 mb-6">
          <h1 className="text-lg font-black text-slate-900 uppercase tracking-wide">
            AKADEMİK MERKEZ — KURUMSAL DENEME SINAVI TOPLU SIRALAMA VE KARNE LİSTESİ
          </h1>
          <div className="flex justify-between text-xs font-bold text-slate-600 mt-1">
            <span>SINAV: {selectedExam?.title} ({selectedExam?.exam_type.toUpperCase()})</span>
            <span>TARİH: {selectedExam?.date}</span>
            <span>SIRALAMA KATEGORİSİ: {rankingTab.toUpperCase()}</span>
            <span>TOPLAM KATILIMCI: {allExamResults.length} Öğrenci</span>
          </div>
        </div>

        <table className="w-full text-left text-xs border border-slate-300">
          <thead className="bg-slate-100 font-bold uppercase text-[10px] border-b border-slate-300">
            {isLgsExam ? (
              <tr>
                <th className="p-2 border-r border-slate-300">Derece</th>
                <th className="p-2 border-r border-slate-300">Öğrenci Adı</th>
                <th className="p-2 border-r border-slate-300">No</th>
                <th className="p-2 border-r border-slate-300">Türkçe (20)</th>
                <th className="p-2 border-r border-slate-300">Matematik (20)</th>
                <th className="p-2 border-r border-slate-300">Fen (20)</th>
                <th className="p-2 border-r border-slate-300">İnkılap (10)</th>
                <th className="p-2 border-r border-slate-300">Din (10)</th>
                <th className="p-2 border-r border-slate-300">İngilizce (10)</th>
                <th className="p-2 border-r border-slate-300 bg-slate-200">LGS Toplam Net</th>
                <th className="p-2">500 Puanı</th>
              </tr>
            ) : isKpssExam ? (
              <tr>
                <th className="p-2 border-r border-slate-300">Derece</th>
                <th className="p-2 border-r border-slate-300">Öğrenci Adı</th>
                <th className="p-2 border-r border-slate-300">No</th>
                <th className="p-2 border-r border-slate-300">Türkçe (30)</th>
                <th className="p-2 border-r border-slate-300">Matematik (30)</th>
                <th className="p-2 border-r border-slate-300">Tarih (27)</th>
                <th className="p-2 border-r border-slate-300">Coğrafya (18)</th>
                <th className="p-2 border-r border-slate-300">GY Net</th>
                <th className="p-2 border-r border-slate-300">GK Net</th>
                <th className="p-2 border-r border-slate-300 bg-slate-200">Toplam Net</th>
                <th className="p-2">KPSS Puanı</th>
              </tr>
            ) : (
              <tr>
                <th className="p-2 border-r border-slate-300">Derece</th>
                <th className="p-2 border-r border-slate-300">Öğrenci Adı</th>
                <th className="p-2 border-r border-slate-300">No</th>
                <th className="p-2 border-r border-slate-300">Alan</th>
                <th className="p-2 border-r border-slate-300">TYT Türkçe</th>
                <th className="p-2 border-r border-slate-300">TYT Mat</th>
                <th className="p-2 border-r border-slate-300">TYT Fen</th>
                <th className="p-2 border-r border-slate-300">TYT Sosyal</th>
                <th className="p-2 border-r border-slate-300 bg-slate-200">TYT Net</th>
                <th className="p-2 border-r border-slate-300">AYT SAY Net</th>
                <th className="p-2 border-r border-slate-300">AYT EA Net</th>
                <th className="p-2">Toplam Puan</th>
              </tr>
            )}
          </thead>
          <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
            {displayedResults.map((r, i) => (
              <tr key={r.id} className="text-xs">
                <td className="p-2 border-r border-slate-300 font-black text-center">{i + 1}</td>
                <td className="p-2 border-r border-slate-300 font-sans font-bold">{r.student_name}</td>
                <td className="p-2 border-r border-slate-300">{r.student_number}</td>

                {isLgsExam ? (
                  <>
                    <td className="p-2 border-r border-slate-300">{r.scores.tr_t}D/{r.scores.tr_f}Y</td>
                    <td className="p-2 border-r border-slate-300">{r.scores.mat_t}D/{r.scores.mat_f}Y</td>
                    <td className="p-2 border-r border-slate-300">{r.scores.fen_t}D/{r.scores.fen_f}Y</td>
                    <td className="p-2 border-r border-slate-300">{r.scores.ink_t || 0}D/{r.scores.ink_f || 0}Y</td>
                    <td className="p-2 border-r border-slate-300">{r.scores.din_t || 0}D/{r.scores.din_f || 0}Y</td>
                    <td className="p-2 border-r border-slate-300">{r.scores.ing_t || 0}D/{r.scores.ing_f || 0}Y</td>
                    <td className="p-2 border-r border-slate-300 font-bold bg-slate-100">{r.lgs_net || r.net_score}</td>
                    <td className="p-2 font-bold">{r.total_score}</td>
                  </>
                ) : isKpssExam ? (
                  <>
                    <td className="p-2 border-r border-slate-300">{r.scores.tr_t}D/{r.scores.tr_f}Y</td>
                    <td className="p-2 border-r border-slate-300">{r.scores.mat_t}D/{r.scores.mat_f}Y</td>
                    <td className="p-2 border-r border-slate-300">{r.scores.tar_kpss_t || r.scores.tar1_t || 0}D/{r.scores.tar_kpss_f || r.scores.tar1_f || 0}Y</td>
                    <td className="p-2 border-r border-slate-300">{r.scores.cog_kpss_t || r.scores.cog1_t || 0}D/{r.scores.cog_kpss_f || r.scores.cog1_f || 0}Y</td>
                    <td className="p-2 border-r border-slate-300 font-bold">{r.kpss_gy_net || '-'}</td>
                    <td className="p-2 border-r border-slate-300 font-bold">{r.kpss_gk_net || '-'}</td>
                    <td className="p-2 border-r border-slate-300 font-bold bg-slate-100">{r.kpss_total_net || r.net_score}</td>
                    <td className="p-2 font-bold">{r.total_score}</td>
                  </>
                ) : (
                  <>
                    <td className="p-2 border-r border-slate-300 font-sans font-bold">{r.student_field?.toUpperCase()}</td>
                    <td className="p-2 border-r border-slate-300">{r.scores.tr_t}D/{r.scores.tr_f}Y</td>
                    <td className="p-2 border-r border-slate-300">{r.scores.mat_t}D/{r.scores.mat_f}Y</td>
                    <td className="p-2 border-r border-slate-300">{r.scores.fen_t}D/{r.scores.fen_f}Y</td>
                    <td className="p-2 border-r border-slate-300">{r.scores.sos_t}D/{r.scores.sos_f}Y</td>
                    <td className="p-2 border-r border-slate-300 font-bold bg-slate-100">{r.tyt_net || r.net_score}</td>
                    <td className="p-2 border-r border-slate-300 font-bold">{r.ayt_say_net || '-'}</td>
                    <td className="p-2 border-r border-slate-300 font-bold">{r.ayt_ea_net || '-'}</td>
                    <td className="p-2 font-bold">{r.total_score}</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-8 pt-4 border-t border-slate-300 flex justify-between text-xs text-slate-500">
          <span>Rapor Oluşturma: {new Date().toLocaleDateString('tr-TR')}</span>
          <span>Kurum Müdürü Onayı: ____________________</span>
        </div>
      </div>

      {/* Screen Interactive Header */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4 no-print">
        
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="w-full sm:w-auto">
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
              Aktif Deneme Sınavı
            </label>
            <select
              value={selectedExamId}
              onChange={e => {
                const exId = e.target.value;
                setSelectedExamId(exId);
                const found = exams.find(x => x.id === exId);
                if (found?.exam_type === 'lgs') setRankingTab('lgs');
                else if (found?.exam_type === 'kpss') setRankingTab('kpss');
                else setRankingTab('tyt');
              }}
              className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-[#091426] bg-[#f8f9ff] focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            >
              {exams.map(ex => (
                <option key={ex.id} value={ex.id}>{ex.title} ({ex.exam_type.toUpperCase()} - {ex.date})</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          
          {/* Main Optic Excel Import Button */}
          <button
            onClick={() => setIsOpticModalOpen(true)}
            className="col-span-2 sm:col-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-black transition shadow-md flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-lg">document_scanner</span>
            Optik / Excel Yükle & Net Hesapla
          </button>

          <button
            onClick={handleExportRankingExcel}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base text-emerald-600">table_view</span>
            Excel İndir
          </button>

          <button
            onClick={handlePrintBatchReport}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">print</span>
            Karne PDF
          </button>

          <button
            onClick={() => setIsNewExamModalOpen(true)}
            className="col-span-2 sm:col-auto px-3.5 py-2 rounded-xl bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-bold transition shadow-sm flex items-center justify-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">add</span>
            Yeni Sınav
          </button>
        </div>

      </div>

      {/* Averages & Leaderboard Banners */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3 no-print">
        {isLgsExam ? (
          <>
            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-[10px] font-bold uppercase text-slate-400">LGS Türkçe Net</span>
              <div className="text-xl font-black text-[#0058be] mt-0.5">{avgTr.toFixed(1)} / 20</div>
              <span className="text-[9px] text-slate-400">Genel Ortalama</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-[10px] font-bold uppercase text-slate-400">LGS Mat Net</span>
              <div className="text-xl font-black text-emerald-600 mt-0.5">{avgMat.toFixed(1)} / 20</div>
              <span className="text-[9px] text-slate-400">Genel Ortalama</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-[10px] font-bold uppercase text-slate-400">LGS Fen Net</span>
              <div className="text-xl font-black text-purple-600 mt-0.5">{avgFen.toFixed(1)} / 20</div>
              <span className="text-[9px] text-slate-400">Genel Ortalama</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-[10px] font-bold uppercase text-amber-600">LGS Ortalama Net</span>
              <div className="text-xl font-black text-amber-600 mt-0.5">{avgLgsNet.toFixed(1)} / 90</div>
              <span className="text-[9px] text-amber-600">3Y 1D Kuralı</span>
            </div>

            <div className="p-4 bg-gradient-to-tr from-[#091426] to-[#0058be] text-white rounded-2xl shadow-xs col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold uppercase text-blue-200">Ortalama 500 Puanı</span>
              <div className="text-xl font-black text-white mt-0.5">{avgLgsScore.toFixed(1)} P</div>
              <span className="text-[9px] text-blue-200">Toplam: {allExamResults.length} Öğrenci</span>
            </div>
          </>
        ) : isKpssExam ? (
          <>
            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-[10px] font-bold uppercase text-slate-400">KPSS Türkçe Net</span>
              <div className="text-xl font-black text-[#0058be] mt-0.5">{avgTr.toFixed(1)} / 30</div>
              <span className="text-[9px] text-slate-400">Genel Yetenek</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-[10px] font-bold uppercase text-slate-400">KPSS Mat Net</span>
              <div className="text-xl font-black text-emerald-600 mt-0.5">{avgMat.toFixed(1)} / 30</div>
              <span className="text-[9px] text-slate-400">Genel Yetenek</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-[10px] font-bold uppercase text-purple-700">Genel Kültür Ort.</span>
              <div className="text-xl font-black text-purple-700 mt-0.5">38.4 / 60</div>
              <span className="text-[9px] text-purple-600">Tarih + Coğ + Vat</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-[10px] font-bold uppercase text-amber-700">Toplam KPSS Net</span>
              <div className="text-xl font-black text-amber-700 mt-0.5">{avgKpssNet.toFixed(1)} / 120</div>
              <span className="text-[9px] text-amber-600">4Y 1D Kuralı</span>
            </div>

            <div className="p-4 bg-gradient-to-tr from-[#091426] to-[#0058be] text-white rounded-2xl shadow-xs col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold uppercase text-blue-200">Ortalama P93 Puanı</span>
              <div className="text-xl font-black text-white mt-0.5">82.4 P</div>
              <span className="text-[9px] text-blue-200">Toplam: {allExamResults.length} Aday</span>
            </div>
          </>
        ) : (
          <>
            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-[10px] font-bold uppercase text-slate-400">TYT Türkçe Net</span>
              <div className="text-xl font-black text-[#0058be] mt-0.5">{avgTr.toFixed(1)} / 40</div>
              <span className="text-[9px] text-slate-400">Genel Ortalama</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-[10px] font-bold uppercase text-slate-400">TYT Mat Net</span>
              <div className="text-xl font-black text-emerald-600 mt-0.5">{avgMat.toFixed(1)} / 40</div>
              <span className="text-[9px] text-slate-400">Genel Ortalama</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-[10px] font-bold uppercase text-emerald-700">AYT SAY Net Ort.</span>
              <div className="text-xl font-black text-emerald-700 mt-0.5">{avgAytSay.toFixed(1)} / 80</div>
              <span className="text-[9px] text-emerald-600">Mat + Fen Grubu</span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-[10px] font-bold uppercase text-purple-700">AYT EA Net Ort.</span>
              <div className="text-xl font-black text-purple-700 mt-0.5">{avgAytEa.toFixed(1)} / 80</div>
              <span className="text-[9px] text-purple-600">Mat + Edb-Sos1</span>
            </div>

            <div className="p-4 bg-gradient-to-tr from-[#091426] to-[#0058be] text-white rounded-2xl shadow-xs col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold uppercase text-blue-200">TYT Toplam Net</span>
              <div className="text-xl font-black text-white mt-0.5">{avgTytNet.toFixed(1)} NET</div>
              <span className="text-[9px] text-blue-200">Toplam: {allExamResults.length} Öğrenci</span>
            </div>
          </>
        )}
      </div>

      {/* Main Ranking Matrix & Leaderboards */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden no-print">
        
        {/* Ranking Segment Controls */}
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-b from-[#f8f9ff] to-white">
          <div>
            <h3 className="text-sm font-extrabold text-[#091426] flex items-center gap-2">
              <span className="material-symbols-outlined text-amber-500 text-xl">leaderboard</span>
              Genel Sıralama & Karne Listesi
            </h3>
            <p className="text-xs text-slate-400">
              {isLgsExam
                ? 'LGS 8. Sınıf deneme sonuçları 3 yanlış 1 doğru kuralı ve 500 taban puanına göre sıralanmaktadır.'
                : isKpssExam
                ? 'KPSS Lisans & Önlisans sonuçları Genel Yetenek ve Genel Kültür netlerine göre sıralanmaktadır.'
                : 'Optikten yüklenen sınavlar TYT genel ve AYT Sayısal / Eşit Ağırlık alanlarına göre otomatik sıralanır.'}
            </p>
          </div>

          {/* Ranking Category Tabs (Horizontally scrollable on mobile) */}
          <div className="flex overflow-x-auto no-scrollbar gap-1.5 p-1.5 bg-slate-100/90 rounded-2xl border border-slate-200/70 max-w-full">
            {isLgsExam ? (
              <>
                <button
                  onClick={() => setRankingTab('lgs')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5 ${
                    rankingTab === 'lgs'
                      ? 'bg-[#0058be] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>🎒</span>
                  LGS Sıralaması (500 Puan)
                </button>
                <button
                  onClick={() => setRankingTab('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5 ${
                    rankingTab === 'all'
                      ? 'bg-slate-800 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>📋</span>
                  Tüm Kayıtlar
                </button>
              </>
            ) : isKpssExam ? (
              <>
                <button
                  onClick={() => setRankingTab('kpss')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5 ${
                    rankingTab === 'kpss'
                      ? 'bg-[#0058be] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>🏛️</span>
                  KPSS Sıralaması (GY & GK)
                </button>
                <button
                  onClick={() => setRankingTab('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5 ${
                    rankingTab === 'all'
                      ? 'bg-slate-800 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>📋</span>
                  Tüm Kayıtlar
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setRankingTab('tyt')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5 ${
                    rankingTab === 'tyt'
                      ? 'bg-[#0058be] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>🏆</span>
                  TYT Genel Sıralama
                </button>

                <button
                  onClick={() => setRankingTab('ayt_say')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5 ${
                    rankingTab === 'ayt_say'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>🔬</span>
                  AYT Sayısal (SAY)
                </button>

                <button
                  onClick={() => setRankingTab('ayt_ea')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5 ${
                    rankingTab === 'ayt_ea'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>⚖️</span>
                  AYT Eşit Ağırlık (EA)
                </button>

                <button
                  onClick={() => setRankingTab('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5 ${
                    rankingTab === 'all'
                      ? 'bg-slate-800 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>📋</span>
                  Tüm Kayıtlar
                </button>
              </>
            )}
          </div>
        </div>

        {/* Results Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f8f9ff] text-slate-500 font-bold uppercase text-[10px] border-b border-slate-100">
              {isLgsExam ? (
                <tr>
                  <th className="py-3.5 px-4 text-center">Derece</th>
                  <th className="py-3.5 px-4">Öğrenci & No</th>
                  <th className="py-3.5 px-2 text-center">Türkçe (20)</th>
                  <th className="py-3.5 px-2 text-center">Matematik (20)</th>
                  <th className="py-3.5 px-2 text-center">Fen (20)</th>
                  <th className="py-3.5 px-2 text-center">İnkılap (10)</th>
                  <th className="py-3.5 px-2 text-center">Din (10)</th>
                  <th className="py-3.5 px-2 text-center">İngilizce (10)</th>
                  <th className="py-3.5 px-4 bg-blue-50/50 text-[#0058be] text-center">LGS Toplam Net (90)</th>
                  <th className="py-3.5 px-4 bg-emerald-50/50 text-emerald-700 text-center">500 Puanı</th>
                  <th className="py-3.5 px-4 text-right">İşlem & SMS</th>
                </tr>
              ) : isKpssExam ? (
                <tr>
                  <th className="py-3.5 px-4 text-center">Derece</th>
                  <th className="py-3.5 px-4">Aday & No</th>
                  <th className="py-3.5 px-2 text-center">Türkçe (30)</th>
                  <th className="py-3.5 px-2 text-center">Matematik (30)</th>
                  <th className="py-3.5 px-2 text-center">Tarih (27)</th>
                  <th className="py-3.5 px-2 text-center">Coğrafya (18)</th>
                  <th className="py-3.5 px-2 text-center">Vatandaşlık (9)</th>
                  <th className="py-3.5 px-3 bg-blue-50/50 text-[#0058be] text-center">GY Net</th>
                  <th className="py-3.5 px-3 bg-purple-50/50 text-purple-700 text-center">GK Net</th>
                  <th className="py-3.5 px-4 bg-emerald-50/50 text-emerald-700 text-center">Toplam Net & Puan</th>
                  <th className="py-3.5 px-4 text-right">İşlem & SMS</th>
                </tr>
              ) : (
                <tr>
                  <th className="py-3.5 px-4 text-center">Derece</th>
                  <th className="py-3.5 px-4">Öğrenci & No</th>
                  <th className="py-3.5 px-2 text-center">Alan</th>
                  <th className="py-3.5 px-3">TYT Türkçe</th>
                  <th className="py-3.5 px-3">TYT Mat</th>
                  <th className="py-3.5 px-3">TYT Fen</th>
                  <th className="py-3.5 px-3">TYT Sos</th>
                  <th className="py-3.5 px-4 bg-blue-50/50 text-[#0058be]">TYT Net</th>
                  
                  {/* AYT columns based on tab */}
                  {(rankingTab === 'ayt_say' || rankingTab === 'all' || rankingTab === 'tyt') && (
                    <th className="py-3.5 px-4 bg-emerald-50/50 text-emerald-700">AYT SAY Net</th>
                  )}
                  {(rankingTab === 'ayt_ea' || rankingTab === 'all' || rankingTab === 'tyt') && (
                    <th className="py-3.5 px-4 bg-purple-50/50 text-purple-700">AYT EA Net</th>
                  )}
                  
                  <th className="py-3.5 px-4">Tahmini Puan</th>
                  <th className="py-3.5 px-4 text-right">İşlem & SMS</th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedResults.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-400">
                    <span className="material-symbols-outlined text-4xl block mb-2 text-slate-300">inbox</span>
                    Bu sınavda henüz kayıtlı sonuç bulunamadı. "Optik / Excel Yükle" butonundan sonuçları aktarabilir veya manuel net girişi yapabilirsiniz.
                  </td>
                </tr>
              ) : (
                displayedResults.map((res, index) => {
                  const student = db.students.find(s => s.id === res.student_id);
                  const rankNum = index + 1;

                  return (
                    <tr key={res.id} className="hover:bg-slate-50/70 transition">
                      {/* Rank Medal / Badge */}
                      <td className="py-3.5 px-4 text-center">
                        {rankNum === 1 ? (
                          <span className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-amber-400 text-amber-950 font-black shadow-xs text-xs">
                            🥇 1
                          </span>
                        ) : rankNum === 2 ? (
                          <span className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-slate-300 text-slate-900 font-black shadow-xs text-xs">
                            🥈 2
                          </span>
                        ) : rankNum === 3 ? (
                          <span className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-amber-700/20 text-amber-900 font-black shadow-xs text-xs">
                            🥉 3
                          </span>
                        ) : (
                          <span className="w-6 h-6 rounded-full inline-flex items-center justify-center bg-slate-100 text-slate-600 font-bold text-[11px]">
                            {rankNum}
                          </span>
                        )}
                      </td>

                      {/* Student Info */}
                      <td className="py-3.5 px-4">
                        <div 
                          className="flex items-center gap-2.5 cursor-pointer group"
                          onClick={() => {
                            if (student) setSelectedStudentForAnalysis(student);
                          }}
                          title="Öğrencinin Bütün Deneme ve Ödev Geçmişini Gör"
                        >
                          <img
                            src={student?.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                            alt={res.student_name}
                            className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0 group-hover:border-blue-500 transition"
                          />
                          <div>
                            <span className="font-bold text-[#091426] block leading-tight group-hover:text-[#0058be] transition flex items-center gap-1">
                              {res.student_name}
                              <span className="material-symbols-outlined text-xs text-blue-500 opacity-0 group-hover:opacity-100 transition">trending_up</span>
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">No: {res.student_number}</span>
                          </div>
                        </div>
                      </td>

                      {isLgsExam ? (
                        <>
                          <td className="py-3.5 px-2 text-center font-mono text-[11px]">{res.scores.tr_t}D / {res.scores.tr_f}Y</td>
                          <td className="py-3.5 px-2 text-center font-mono text-[11px]">{res.scores.mat_t}D / {res.scores.mat_f}Y</td>
                          <td className="py-3.5 px-2 text-center font-mono text-[11px]">{res.scores.fen_t}D / {res.scores.fen_f}Y</td>
                          <td className="py-3.5 px-2 text-center font-mono text-[11px]">{res.scores.ink_t || 0}D / {res.scores.ink_f || 0}Y</td>
                          <td className="py-3.5 px-2 text-center font-mono text-[11px]">{res.scores.din_t || 0}D / {res.scores.din_f || 0}Y</td>
                          <td className="py-3.5 px-2 text-center font-mono text-[11px]">{res.scores.ing_t || 0}D / {res.scores.ing_f || 0}Y</td>
                          
                          <td className="py-3.5 px-4 bg-blue-50/30 font-bold text-[#0058be] text-center">
                            <span className="text-sm font-black">{res.lgs_net || res.net_score} Net</span>
                            <span className="text-[10px] text-slate-400 block font-normal">Sıra: #{rankNum}</span>
                          </td>

                          <td className="py-3.5 px-4 bg-emerald-50/30 font-bold text-emerald-700 text-center">
                            <span className="text-sm font-black">{res.total_score} P</span>
                            <span className="text-[10px] text-emerald-600 block font-normal">LGS Puanı</span>
                          </td>
                        </>
                      ) : isKpssExam ? (
                        <>
                          <td className="py-3.5 px-2 text-center font-mono text-[11px]">{res.scores.tr_t}D / {res.scores.tr_f}Y</td>
                          <td className="py-3.5 px-2 text-center font-mono text-[11px]">{res.scores.mat_t}D / {res.scores.mat_f}Y</td>
                          <td className="py-3.5 px-2 text-center font-mono text-[11px]">{res.scores.tar_kpss_t || res.scores.tar1_t || 0}D / {res.scores.tar_kpss_f || res.scores.tar1_f || 0}Y</td>
                          <td className="py-3.5 px-2 text-center font-mono text-[11px]">{res.scores.cog_kpss_t || res.scores.cog1_t || 0}D / {res.scores.cog_kpss_f || res.scores.cog1_f || 0}Y</td>
                          <td className="py-3.5 px-2 text-center font-mono text-[11px]">{res.scores.vat_t || 0}D / {res.scores.vat_f || 0}Y</td>
                          
                          <td className="py-3.5 px-3 bg-blue-50/30 font-bold text-[#0058be] text-center">
                            <span className="text-xs font-black">{res.kpss_gy_net || '-'}</span>
                          </td>

                          <td className="py-3.5 px-3 bg-purple-50/30 font-bold text-purple-700 text-center">
                            <span className="text-xs font-black">{res.kpss_gk_net || '-'}</span>
                          </td>

                          <td className="py-3.5 px-4 bg-emerald-50/30 font-bold text-emerald-700 text-center">
                            <span className="text-sm font-black">{res.kpss_total_net || res.net_score} Net</span>
                            <span className="text-[10px] text-slate-400 block font-normal">{res.total_score} Puan</span>
                          </td>
                        </>
                      ) : (
                        <>
                          {/* Field Tag */}
                          <td className="py-3.5 px-2 text-center">
                            <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${
                              res.student_field === 'sayisal' ? 'bg-emerald-100 text-emerald-800' :
                              res.student_field === 'esit_agirlik' ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-700'
                            }`}>
                              {res.student_field === 'sayisal' ? 'SAY' : res.student_field === 'esit_agirlik' ? 'EA' : 'SÖZ'}
                            </span>
                          </td>

                          {/* Subject D/Y */}
                          <td className="py-3.5 px-3 font-mono text-[11px]">
                            {res.scores.tr_t}D / {res.scores.tr_f}Y
                          </td>
                          <td className="py-3.5 px-3 font-mono text-[11px]">
                            {res.scores.mat_t}D / {res.scores.mat_f}Y
                          </td>
                          <td className="py-3.5 px-3 font-mono text-[11px]">
                            {res.scores.fen_t}D / {res.scores.fen_f}Y
                          </td>
                          <td className="py-3.5 px-3 font-mono text-[11px]">
                            {res.scores.sos_t}D / {res.scores.sos_f}Y
                          </td>

                          {/* TYT Net */}
                          <td className="py-3.5 px-4 bg-blue-50/30 font-bold text-[#0058be]">
                            <span className="text-sm font-black">{res.tyt_net || res.net_score}</span>
                            <span className="text-[10px] text-slate-400 block font-normal">Sıra: #{res.rank_tyt || rankNum}</span>
                          </td>

                          {/* AYT SAY Net */}
                          {(rankingTab === 'ayt_say' || rankingTab === 'all' || rankingTab === 'tyt') && (
                            <td className="py-3.5 px-4 bg-emerald-50/30 font-bold text-emerald-700">
                              {(res.ayt_say_net || 0) > 0 ? (
                                <>
                                  <span className="text-sm font-black">{res.ayt_say_net}</span>
                                  <span className="text-[10px] text-emerald-600 block font-normal">SAY Sıra: #{res.rank_ayt_say || '-'}</span>
                                </>
                              ) : (
                                <span className="text-slate-300">-</span>
                              )}
                            </td>
                          )}

                          {/* AYT EA Net */}
                          {(rankingTab === 'ayt_ea' || rankingTab === 'all' || rankingTab === 'tyt') && (
                            <td className="py-3.5 px-4 bg-purple-50/30 font-bold text-purple-700">
                              {(res.ayt_ea_net || 0) > 0 ? (
                                <>
                                  <span className="text-sm font-black">{res.ayt_ea_net}</span>
                                  <span className="text-[10px] text-purple-600 block font-normal">EA Sıra: #{res.rank_ayt_ea || '-'}</span>
                                </>
                              ) : (
                                <span className="text-slate-300">-</span>
                              )}
                            </td>
                          )}

                          {/* Estimated Score */}
                          <td className="py-3.5 px-4 font-bold text-slate-800">
                            <span className="text-sm font-black text-slate-900">{res.total_score}</span>
                            <span className="text-[10px] text-slate-400 block font-medium">ÖSYM Puanı</span>
                          </td>
                        </>
                      )}

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {student && (
                            <button
                              onClick={() => setSelectedStudentForAnalysis(student)}
                              title="Öğrencinin Net Yükseliş & Ödev Analizi"
                              className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-700 transition"
                            >
                              <span className="material-symbols-outlined text-base">insights</span>
                            </button>
                          )}

                          <button
                            onClick={() => setInspectingResult(res)}
                            title="Karne Detayı Görüntüle"
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                          >
                            <span className="material-symbols-outlined text-base">visibility</span>
                          </button>

                          <button
                            onClick={() => handleSendSingleSms(res)}
                            title="Veliye SMS İlet"
                            className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 transition"
                          >
                            <span className="material-symbols-outlined text-base">sms</span>
                          </button>

                          {student && (
                            <button
                              onClick={() => openScoreEditor(student)}
                              title="Netleri Düzenle"
                              className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-[#0058be] hover:text-white text-[#0058be] text-xs font-bold transition"
                            >
                              Düzenle
                            </button>
                          )}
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

      {/* Optical Reader Import Modal */}
      {isOpticModalOpen && selectedExam && (
        <OpticReaderModal
          exam={selectedExam}
          onClose={() => setIsOpticModalOpen(false)}
          onSuccess={() => {
            // Re-render
          }}
        />
      )}

      {/* Student Karne Detail Inspection Modal */}
      {inspectingResult && (
        <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-slate-100">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base font-extrabold text-[#091426]">{inspectingResult.student_name} — Sınav Karnesi</h3>
                <p className="text-xs text-slate-400">{selectedExam?.title} ({inspectingResult.student_field?.toUpperCase()})</p>
              </div>
              <button onClick={() => setInspectingResult(null)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <div className="space-y-4">
              {/* Ranking Badges Grid */}
              {isLgsExam ? (
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="p-3 rounded-2xl bg-blue-50 border border-blue-100">
                    <span className="text-[10px] font-bold text-blue-700 uppercase">LGS Kurum Sırası</span>
                    <div className="text-lg font-black text-[#0058be]">#{inspectingResult.rank_general || 1}</div>
                  </div>

                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase">LGS 500 Puanı</span>
                    <div className="text-lg font-black text-emerald-700">{inspectingResult.total_score}</div>
                  </div>
                </div>
              ) : isKpssExam ? (
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-3 rounded-2xl bg-blue-50 border border-blue-100">
                    <span className="text-[10px] font-bold text-blue-700 uppercase">GY Net</span>
                    <div className="text-lg font-black text-[#0058be]">{inspectingResult.kpss_gy_net || '-'}</div>
                  </div>

                  <div className="p-3 rounded-2xl bg-purple-50 border border-purple-100">
                    <span className="text-[10px] font-bold text-purple-700 uppercase">GK Net</span>
                    <div className="text-lg font-black text-purple-700">{inspectingResult.kpss_gk_net || '-'}</div>
                  </div>

                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase">Sıralama</span>
                    <div className="text-lg font-black text-emerald-700">#{inspectingResult.rank_general || 1}</div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-3 rounded-2xl bg-blue-50 border border-blue-100">
                    <span className="text-[10px] font-bold text-blue-700 uppercase">TYT Genel Sıra</span>
                    <div className="text-lg font-black text-[#0058be]">#{inspectingResult.rank_tyt || inspectingResult.rank_general}</div>
                  </div>

                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase">AYT SAY Sıra</span>
                    <div className="text-lg font-black text-emerald-700">#{inspectingResult.rank_ayt_say || '-'}</div>
                  </div>

                  <div className="p-3 rounded-2xl bg-purple-50 border border-purple-100">
                    <span className="text-[10px] font-bold text-purple-700 uppercase">AYT EA Sıra</span>
                    <div className="text-lg font-black text-purple-700">#{inspectingResult.rank_ayt_ea || '-'}</div>
                  </div>
                </div>
              )}

              {/* Subject Breakdown Card */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
                {isLgsExam ? (
                  <>
                    <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                      <span>Türkçe (20 Soru - 3Y 1D)</span>
                      <span className="font-mono">{inspectingResult.scores.tr_t}D / {inspectingResult.scores.tr_f}Y ({Math.max(0, inspectingResult.scores.tr_t - inspectingResult.scores.tr_f/3).toFixed(2)} Net)</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                      <span>Matematik (20 Soru - 3Y 1D)</span>
                      <span className="font-mono">{inspectingResult.scores.mat_t}D / {inspectingResult.scores.mat_f}Y ({Math.max(0, inspectingResult.scores.mat_t - inspectingResult.scores.mat_f/3).toFixed(2)} Net)</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                      <span>Fen Bilimleri (20 Soru - 3Y 1D)</span>
                      <span className="font-mono">{inspectingResult.scores.fen_t}D / {inspectingResult.scores.fen_f}Y ({Math.max(0, inspectingResult.scores.fen_t - inspectingResult.scores.fen_f/3).toFixed(2)} Net)</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                      <span>T.C. İnkılap Tarihi (10 Soru)</span>
                      <span className="font-mono">{inspectingResult.scores.ink_t || 0}D / {inspectingResult.scores.ink_f || 0}Y</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                      <span>Din Kültürü (10 Soru)</span>
                      <span className="font-mono">{inspectingResult.scores.din_t || 0}D / {inspectingResult.scores.din_f || 0}Y</span>
                    </div>
                    <div className="flex justify-between py-1 font-semibold">
                      <span>İngilizce (10 Soru)</span>
                      <span className="font-mono">{inspectingResult.scores.ing_t || 0}D / {inspectingResult.scores.ing_f || 0}Y</span>
                    </div>
                  </>
                ) : isKpssExam ? (
                  <>
                    <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                      <span>Türkçe (30 Soru)</span>
                      <span className="font-mono">{inspectingResult.scores.tr_t}D / {inspectingResult.scores.tr_f}Y</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                      <span>Matematik (30 Soru)</span>
                      <span className="font-mono">{inspectingResult.scores.mat_t}D / {inspectingResult.scores.mat_f}Y</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                      <span>Tarih (27 Soru)</span>
                      <span className="font-mono">{inspectingResult.scores.tar_kpss_t || inspectingResult.scores.tar1_t || 0}D / {inspectingResult.scores.tar_kpss_f || inspectingResult.scores.tar1_f || 0}Y</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                      <span>Coğrafya (18 Soru)</span>
                      <span className="font-mono">{inspectingResult.scores.cog_kpss_t || inspectingResult.scores.cog1_t || 0}D / {inspectingResult.scores.cog_kpss_f || inspectingResult.scores.cog1_f || 0}Y</span>
                    </div>
                    <div className="flex justify-between py-1 font-semibold">
                      <span>Vatandaşlık & Güncel (15 Soru)</span>
                      <span className="font-mono">{(inspectingResult.scores.vat_t || 0) + (inspectingResult.scores.guncel_t || 0)}D / {(inspectingResult.scores.vat_f || 0) + (inspectingResult.scores.guncel_f || 0)}Y</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                      <span>Türkçe (40 Soru)</span>
                      <span className="font-mono">{inspectingResult.scores.tr_t}D / {inspectingResult.scores.tr_f}Y ({Math.max(0, inspectingResult.scores.tr_t - inspectingResult.scores.tr_f/4).toFixed(2)} Net)</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                      <span>Temel Matematik (40 Soru)</span>
                      <span className="font-mono">{inspectingResult.scores.mat_t}D / {inspectingResult.scores.mat_f}Y ({Math.max(0, inspectingResult.scores.mat_t - inspectingResult.scores.mat_f/4).toFixed(2)} Net)</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                      <span>Fen Bilimleri (20 Soru)</span>
                      <span className="font-mono">{inspectingResult.scores.fen_t}D / {inspectingResult.scores.fen_f}Y ({Math.max(0, inspectingResult.scores.fen_t - inspectingResult.scores.fen_f/4).toFixed(2)} Net)</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold">
                      <span>Sosyal Bilimler (20 Soru)</span>
                      <span className="font-mono">{inspectingResult.scores.sos_t}D / {inspectingResult.scores.sos_f}Y ({Math.max(0, inspectingResult.scores.sos_t - inspectingResult.scores.sos_f/4).toFixed(2)} Net)</span>
                    </div>
                    {inspectingResult.scores.ayt_mat_t !== undefined && (
                      <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold text-emerald-700">
                        <span>AYT Matematik</span>
                        <span className="font-mono">{inspectingResult.scores.ayt_mat_t}D / {inspectingResult.scores.ayt_mat_f || 0}Y</span>
                      </div>
                    )}
                    {inspectingResult.scores.fiz_t !== undefined && (
                      <div className="flex justify-between py-1 border-b border-slate-200/60 font-semibold text-emerald-700">
                        <span>AYT Fizik / Kimya / Biyoloji</span>
                        <span className="font-mono">F:{inspectingResult.scores.fiz_t}D K:{inspectingResult.scores.kim_t || 0}D B:{inspectingResult.scores.biy_t || 0}D</span>
                      </div>
                    )}
                    {inspectingResult.scores.edb_t !== undefined && (
                      <div className="flex justify-between py-1 font-semibold text-purple-700">
                        <span>AYT Edebiyat - Sosyal-1</span>
                        <span className="font-mono">Edb:{inspectingResult.scores.edb_t}D Tar:{inspectingResult.scores.tar1_t || 0}D Cog:{inspectingResult.scores.cog1_t || 0}D</span>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Total Summary */}
              <div className="p-4 bg-gradient-to-r from-[#091426] to-[#0058be] text-white rounded-2xl flex justify-between items-center">
                <div>
                  <span className="text-[10px] text-blue-200 uppercase font-bold block">
                    {isLgsExam ? 'Toplam LGS Net' : isKpssExam ? 'Toplam KPSS Net' : 'Toplam TYT Net'}
                  </span>
                  <div className="text-xl font-black">
                    {isLgsExam ? (inspectingResult.lgs_net || inspectingResult.net_score) : isKpssExam ? (inspectingResult.kpss_total_net || inspectingResult.net_score) : (inspectingResult.tyt_net || inspectingResult.net_score)} NET
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-blue-200 uppercase font-bold block">
                    {isLgsExam ? 'LGS 500 Puanı' : isKpssExam ? 'KPSS Puanı' : 'Tahmini Puan'}
                  </span>
                  <div className="text-xl font-black">{inspectingResult.total_score} Puan</div>
                </div>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-100 flex justify-end gap-2">
              <button
                onClick={() => handleSendSingleSms(inspectingResult)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">sms</span>
                Veliye SMS İlet
              </button>
              <button
                onClick={() => setInspectingResult(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Exam Modal */}
      {isNewExamModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-slate-100">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-bold text-[#091426]">Yeni Deneme Sınavı Tanımla</h3>
              <button onClick={() => setIsNewExamModalOpen(false)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <form onSubmit={handleCreateExam} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sınav Başlığı *</label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Özdebir Türkiye Geneli #05 veya LGS Kurumsal #02"
                  value={newExamTitle}
                  onChange={e => setNewExamTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sınav Türü</label>
                  <select
                    value={newExamType}
                    onChange={e => setNewExamType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-bold"
                  >
                    <option value="tyt">TYT (Temel Yeterlilik)</option>
                    <option value="ayt">AYT (Alan Yeterlilik)</option>
                    <option value="lgs">LGS (Ortaokul - 8. Sınıf)</option>
                    <option value="kpss">KPSS (Genel Yetenek - Kültür)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Uygulama Tarihi</label>
                  <input
                    type="date"
                    value={newExamDate}
                    onChange={e => setNewExamDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewExamModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-bold transition shadow"
                >
                  Sınavı Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Enter / Edit Scores Modal */}
      {isScoreModalOpen && selectedStudentForScore && (
        <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-base font-bold text-[#091426]">{selectedStudentForScore.full_name}</h3>
                <p className="text-xs text-slate-400">{selectedExam?.title} ({selectedStudentForScore.field.toUpperCase()})</p>
              </div>
              <button onClick={() => setIsScoreModalOpen(false)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <form onSubmit={handleSaveScores} className="space-y-4">
              
              {/* Türkçe */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-slate-800">
                    {isLgsExam ? 'LGS Türkçe (20 Soru)' : isKpssExam ? 'KPSS Türkçe (30 Soru)' : 'TYT Türkçe (40 Soru)'}
                  </span>
                  <span className="text-xs font-black text-[#0058be]">
                    Net: {Math.max(0, scores.tr_t - (isLgsExam ? scores.tr_f / 3 : scores.tr_f / 4)).toFixed(2)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-500 font-bold mb-0.5">Doğru Sayısı</label>
                    <input
                      type="number"
                      max={40}
                      min={0}
                      value={scores.tr_t}
                      onChange={e => setScores({ ...scores, tr_t: Number(e.target.value) })}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 font-bold mb-0.5">Yanlış Sayısı</label>
                    <input
                      type="number"
                      max={40}
                      min={0}
                      value={scores.tr_f}
                      onChange={e => setScores({ ...scores, tr_f: Number(e.target.value) })}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600"
                    />
                  </div>
                </div>
              </div>

              {/* Matematik */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-slate-800">
                    {isLgsExam ? 'LGS Matematik (20 Soru)' : isKpssExam ? 'KPSS Matematik (30 Soru)' : 'TYT Temel Matematik (40 Soru)'}
                  </span>
                  <span className="text-xs font-black text-emerald-600">
                    Net: {Math.max(0, scores.mat_t - (isLgsExam ? scores.mat_f / 3 : scores.mat_f / 4)).toFixed(2)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-500 font-bold mb-0.5">Doğru Sayısı</label>
                    <input
                      type="number"
                      max={40}
                      min={0}
                      value={scores.mat_t}
                      onChange={e => setScores({ ...scores, mat_t: Number(e.target.value) })}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 font-bold mb-0.5">Yanlış Sayısı</label>
                    <input
                      type="number"
                      max={40}
                      min={0}
                      value={scores.mat_f}
                      onChange={e => setScores({ ...scores, mat_f: Number(e.target.value) })}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600"
                    />
                  </div>
                </div>
              </div>

              {isLgsExam ? (
                <>
                  {/* LGS Fen & İnkılap */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <span className="text-[11px] font-bold text-slate-800 block mb-1">Fen Bilimleri (20)</span>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="D"
                          value={scores.fen_t}
                          onChange={e => setScores({ ...scores, fen_t: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-center"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          value={scores.fen_f}
                          onChange={e => setScores({ ...scores, fen_f: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600 text-center"
                        />
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <span className="text-[11px] font-bold text-slate-800 block mb-1">İnkılap Tarihi (10)</span>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="D"
                          value={scores.ink_t || 0}
                          onChange={e => setScores({ ...scores, ink_t: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-center"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          value={scores.ink_f || 0}
                          onChange={e => setScores({ ...scores, ink_f: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600 text-center"
                        />
                      </div>
                    </div>
                  </div>

                  {/* LGS Din & İngilizce */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <span className="text-[11px] font-bold text-slate-800 block mb-1">Din Kültürü (10)</span>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="D"
                          value={scores.din_t || 0}
                          onChange={e => setScores({ ...scores, din_t: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-center"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          value={scores.din_f || 0}
                          onChange={e => setScores({ ...scores, din_f: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600 text-center"
                        />
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <span className="text-[11px] font-bold text-slate-800 block mb-1">İngilizce (10)</span>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="D"
                          value={scores.ing_t || 0}
                          onChange={e => setScores({ ...scores, ing_t: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-center"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          value={scores.ing_f || 0}
                          onChange={e => setScores({ ...scores, ing_f: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600 text-center"
                        />
                      </div>
                    </div>
                  </div>
                </>
              ) : isKpssExam ? (
                <>
                  {/* KPSS Tarih & Coğrafya */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <span className="text-[11px] font-bold text-slate-800 block mb-1">Tarih (27 Soru)</span>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="D"
                          value={scores.tar_kpss_t || scores.tar1_t || 0}
                          onChange={e => setScores({ ...scores, tar_kpss_t: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-center"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          value={scores.tar_kpss_f || scores.tar1_f || 0}
                          onChange={e => setScores({ ...scores, tar_kpss_f: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600 text-center"
                        />
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <span className="text-[11px] font-bold text-slate-800 block mb-1">Coğrafya (18 Soru)</span>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="D"
                          value={scores.cog_kpss_t || scores.cog1_t || 0}
                          onChange={e => setScores({ ...scores, cog_kpss_t: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-center"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          value={scores.cog_kpss_f || scores.cog1_f || 0}
                          onChange={e => setScores({ ...scores, cog_kpss_f: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600 text-center"
                        />
                      </div>
                    </div>
                  </div>

                  {/* KPSS Vatandaşlık & Güncel */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <span className="text-[11px] font-bold text-slate-800 block mb-1">Vatandaşlık (9 Soru)</span>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="D"
                          value={scores.vat_t || 0}
                          onChange={e => setScores({ ...scores, vat_t: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-center"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          value={scores.vat_f || 0}
                          onChange={e => setScores({ ...scores, vat_f: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600 text-center"
                        />
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <span className="text-[11px] font-bold text-slate-800 block mb-1">Güncel Bilgiler (6 Soru)</span>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="D"
                          value={scores.guncel_t || 0}
                          onChange={e => setScores({ ...scores, guncel_t: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-center"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          value={scores.guncel_f || 0}
                          onChange={e => setScores({ ...scores, guncel_f: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600 text-center"
                        />
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Fen & Sosyal */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[11px] font-bold text-slate-800">TYT Fen (20 Soru)</span>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="D"
                          value={scores.fen_t}
                          onChange={e => setScores({ ...scores, fen_t: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-center"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          value={scores.fen_f}
                          onChange={e => setScores({ ...scores, fen_f: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600 text-center"
                        />
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[11px] font-bold text-slate-800">TYT Sosyal (20 Soru)</span>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="D"
                          value={scores.sos_t}
                          onChange={e => setScores({ ...scores, sos_t: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-center"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          value={scores.sos_f}
                          onChange={e => setScores({ ...scores, sos_f: Number(e.target.value) })}
                          className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600 text-center"
                        />
                      </div>
                    </div>
                  </div>

                  {/* AYT Dersleri */}
                  <div className="p-3 bg-blue-50/50 rounded-2xl border border-blue-100">
                    <span className="text-xs font-bold text-[#0058be] block mb-2">AYT Alan Dersleri</span>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] text-slate-500 font-bold mb-0.5">AYT Mat (D / Y)</label>
                        <div className="flex gap-1.5">
                          <input
                            type="number"
                            placeholder="D"
                            value={scores.ayt_mat_t || 0}
                            onChange={e => setScores({ ...scores, ayt_mat_t: Number(e.target.value) })}
                            className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-center bg-white"
                          />
                          <input
                            type="number"
                            placeholder="Y"
                            value={scores.ayt_mat_f || 0}
                            onChange={e => setScores({ ...scores, ayt_mat_f: Number(e.target.value) })}
                            className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600 text-center bg-white"
                          />
                        </div>
                      </div>

                      {selectedStudentForScore.field === 'sayisal' ? (
                        <div>
                          <label className="block text-[10px] text-slate-500 font-bold mb-0.5">Fizik (D / Y)</label>
                          <div className="flex gap-1.5">
                            <input
                              type="number"
                              placeholder="D"
                              value={scores.fiz_t || 0}
                              onChange={e => setScores({ ...scores, fiz_t: Number(e.target.value) })}
                              className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-center bg-white"
                            />
                            <input
                              type="number"
                              placeholder="Y"
                              value={scores.fiz_f || 0}
                              onChange={e => setScores({ ...scores, fiz_f: Number(e.target.value) })}
                              className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600 text-center bg-white"
                            />
                          </div>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-[10px] text-slate-500 font-bold mb-0.5">Edebiyat (D / Y)</label>
                          <div className="flex gap-1.5">
                            <input
                              type="number"
                              placeholder="D"
                              value={scores.edb_t || 0}
                              onChange={e => setScores({ ...scores, edb_t: Number(e.target.value) })}
                              className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-center bg-white"
                            />
                            <input
                              type="number"
                              placeholder="Y"
                              value={scores.edb_f || 0}
                              onChange={e => setScores({ ...scores, edb_f: Number(e.target.value) })}
                              className="w-1/2 px-2 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-rose-600 text-center bg-white"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsScoreModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-bold transition shadow"
                >
                  Sonuçları Kaydet & Sıralamayı Hesapla
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Student Net Progression & Homework History Modal */}
      {selectedStudentForAnalysis && (
        <StudentDetailAnalysisModal
          student={selectedStudentForAnalysis}
          onClose={() => setSelectedStudentForAnalysis(null)}
        />
      )}

    </div>
  );
};
