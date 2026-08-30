import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { db } from '../../lib/supabase';
import { Exam, DetailedSubjectScores, AcademicField, OpticExamTemplate } from '../../types';
import { showToast } from '../common/ToastContainer';

interface ParsedRow {
  studentNumber: string;
  studentName: string;
  field: AcademicField;
  scores: DetailedSubjectScores;
  // Computed Nets
  tytNet: number;
  aytSayNet: number;
  aytEaNet: number;
  aytSozNet: number;
  lgsNet: number;
  kpssGyNet: number;
  kpssGkNet: number;
  kpssTotalNet: number;
  // Calculated Score
  calculatedScore: number;
  isMatched: boolean;
}

interface OpticReaderModalProps {
  exam: Exam;
  onClose: () => void;
  onSuccess: () => void;
}

export const OpticReaderModal: React.FC<OpticReaderModalProps> = ({ exam, onClose, onSuccess }) => {
  // Determine initial template from exam.exam_type
  const getInitialTemplate = (): OpticExamTemplate => {
    if (exam.exam_type === 'lgs') return 'lgs';
    if (exam.exam_type === 'kpss') return 'kpss';
    if (exam.exam_type === 'ayt') return 'yks_ayt_say';
    if (exam.exam_type === 'tyt') return 'yks_tyt';
    return 'yks_full';
  };

  const [selectedTemplate, setSelectedTemplate] = useState<OpticExamTemplate>(getInitialTemplate());
  const [activeTab, setActiveTab] = useState<'upload' | 'paste' | 'preview'>('upload');
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [pasteContent, setPasteContent] = useState('');
  const [sendSms, setSendSms] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Template Information Config
  const templateConfigs: Record<OpticExamTemplate, {
    label: string;
    badge: string;
    penalty: string;
    description: string;
    subjects: string[];
  }> = {
    yks_full: {
      label: 'YKS: TYT + AYT Birleşik (Tam Paket)',
      badge: 'YKS (TYT + AYT)',
      penalty: '4 Yanlış 1 Doğruyu Götürür (0.25)',
      description: 'TYT (Türkçe, Mat, Fen, Sosyal) + AYT (Mat, Fizik, Kimya, Biyo, Edebiyat, Tarih-1, Coğrafya-1)',
      subjects: ['TYT Türkçe', 'TYT Mat', 'TYT Fen', 'TYT Sosyal', 'AYT Mat', 'Fizik', 'Kimya', 'Biyoloji', 'Edebiyat', 'Tarih-1', 'Coğrafya-1']
    },
    yks_tyt: {
      label: 'YKS: Yalnızca TYT (Temel Yeterlilik)',
      badge: 'TYT (120 Soru)',
      penalty: '4 Yanlış 1 Doğruyu Götürür (0.25)',
      description: 'Türkçe (40), Temel Matematik (40), Fen Bilimleri (20), Sosyal Bilimler (20)',
      subjects: ['Türkçe (40)', 'Temel Matematik (40)', 'Fen Bilimleri (20)', 'Sosyal Bilimler (20)']
    },
    yks_ayt_say: {
      label: 'YKS: AYT Sayısal (SAY)',
      badge: 'AYT SAY (80 Soru)',
      penalty: '4 Yanlış 1 Doğruyu Götürür (0.25)',
      description: 'AYT Matematik (40), Fizik (14), Kimya (13), Biyoloji (13)',
      subjects: ['AYT Matematik (40)', 'Fizik (14)', 'Kimya (13)', 'Biyoloji (13)']
    },
    yks_ayt_ea: {
      label: 'YKS: AYT Eşit Ağırlık (EA)',
      badge: 'AYT EA (80 Soru)',
      penalty: '4 Yanlış 1 Doğruyu Götürür (0.25)',
      description: 'AYT Matematik (40), Türk Dili ve Edebiyatı (24), Tarih-1 (10), Coğrafya-1 (6)',
      subjects: ['AYT Matematik (40)', 'Edebiyat (24)', 'Tarih-1 (10)', 'Coğrafya-1 (6)']
    },
    yks_ayt_soz: {
      label: 'YKS: AYT Sözel (SÖZ)',
      badge: 'AYT SÖZ (80 Soru)',
      penalty: '4 Yanlış 1 Doğruyu Götürür (0.25)',
      description: 'Türk Dili ve Edebiyatı (24), Tarih-1/2, Coğrafya-1/2, Felsefe Grubu, Din Kültürü',
      subjects: ['Edebiyat (24)', 'Tarih-1/2 (21)', 'Coğrafya-1/2 (17)', 'Felsefe & Din (18)']
    },
    lgs: {
      label: 'LGS (Liselere Geçiş Sınavı - 8. Sınıf)',
      badge: 'LGS (90 Soru - 3Y 1D)',
      penalty: '3 Yanlış 1 Doğruyu Götürür (0.33) • 500 Puan',
      description: 'Türkçe (20), Matematik (20), Fen Bilimleri (20), T.C. İnkılap Tarihi (10), Din Kültürü (10), İngilizce (10)',
      subjects: ['Türkçe (20)', 'Matematik (20)', 'Fen Bilimleri (20)', 'T.C. İnkılap (10)', 'Din Kültürü (10)', 'İngilizce (10)']
    },
    kpss: {
      label: 'KPSS (Genel Yetenek & Genel Kültür)',
      badge: 'KPSS (120 Soru - 4Y 1D)',
      penalty: '4 Yanlış 1 Doğruyu Götürür (0.25) • 100 Puan',
      description: 'Genel Yetenek (Türkçe 30, Mat 30) + Genel Kültür (Tarih 27, Coğrafya 18, Vatandaşlık 9, Güncel 6)',
      subjects: ['Türkçe (30)', 'Matematik (30)', 'Tarih (27)', 'Coğrafya (18)', 'Vatandaşlık (9)', 'Güncel Bilgiler (6)']
    }
  };

  // Helper to clean key
  const cleanKey = (k: string) => k.toLowerCase().replace(/[^a-z0-9]/g, '');

  // Download Sample Excel Template according to selected format
  const handleDownloadSampleTemplate = () => {
    let sampleData: any[] = [];

    if (selectedTemplate === 'lgs') {
      sampleData = [
        {
          "Ogrenci_No": "2024-L01", "Ad_Soyad": "Emir Arslan", "Alan": "LGS",
          "Turkce_D": 19, "Turkce_Y": 1,
          "Matematik_D": 18, "Matematik_Y": 2,
          "Fen_D": 19, "Fen_Y": 1,
          "Inkilap_D": 10, "Inkilap_Y": 0,
          "Din_D": 10, "Din_Y": 0,
          "Ingilizce_D": 10, "Ingilizce_Y": 0
        },
        {
          "Ogrenci_No": "2024-L02", "Ad_Soyad": "Elif Ceren Yıldız", "Alan": "LGS",
          "Turkce_D": 18, "Turkce_Y": 2,
          "Matematik_D": 16, "Matematik_Y": 3,
          "Fen_D": 17, "Fen_Y": 2,
          "Inkilap_D": 9, "Inkilap_Y": 1,
          "Din_D": 10, "Din_Y": 0,
          "Ingilizce_D": 9, "Ingilizce_Y": 1
        },
        {
          "Ogrenci_No": "2024-L03", "Ad_Soyad": "Mert Yağız", "Alan": "LGS",
          "Turkce_D": 16, "Turkce_Y": 4,
          "Matematik_D": 14, "Matematik_Y": 4,
          "Fen_D": 15, "Fen_Y": 4,
          "Inkilap_D": 8, "Inkilap_Y": 2,
          "Din_D": 9, "Din_Y": 1,
          "Ingilizce_D": 8, "Ingilizce_Y": 2
        }
      ];
    } else if (selectedTemplate === 'kpss') {
      sampleData = [
        {
          "Ogrenci_No": "2024-K01", "Ad_Soyad": "Mehmet Karaca", "Alan": "KPSS",
          "Turkce_D": 27, "Turkce_Y": 3,
          "Matematik_D": 26, "Matematik_Y": 3,
          "Tarih_D": 24, "Tarih_Y": 3,
          "Cografya_D": 16, "Cografya_Y": 2,
          "Vatandaslik_D": 8, "Vatandaslik_Y": 1,
          "Guncel_D": 5, "Guncel_Y": 1
        },
        {
          "Ogrenci_No": "2024-K02", "Ad_Soyad": "Ayşe Güler", "Alan": "KPSS",
          "Turkce_D": 25, "Turkce_Y": 5,
          "Matematik_D": 22, "Matematik_Y": 4,
          "Tarih_D": 22, "Tarih_Y": 4,
          "Cografya_D": 15, "Cografya_Y": 3,
          "Vatandaslik_D": 7, "Vatandaslik_Y": 2,
          "Guncel_D": 4, "Guncel_Y": 2
        }
      ];
    } else if (selectedTemplate === 'yks_ayt_say') {
      sampleData = [
        {
          "Ogrenci_No": "2024-042", "Ad_Soyad": "Ahmet Yılmaz", "Alan": "SAY",
          "AYT_Matematik_D": 36, "AYT_Matematik_Y": 2,
          "Fizik_D": 13, "Fizik_Y": 1,
          "Kimya_D": 12, "Kimya_Y": 1,
          "Biyoloji_D": 12, "Biyoloji_Y": 1
        },
        {
          "Ogrenci_No": "2024-043", "Ad_Soyad": "Zeynep Kaya", "Alan": "SAY",
          "AYT_Matematik_D": 32, "AYT_Matematik_Y": 4,
          "Fizik_D": 11, "Fizik_Y": 2,
          "Kimya_D": 10, "Kimya_Y": 2,
          "Biyoloji_D": 10, "Biyoloji_Y": 2
        }
      ];
    } else if (selectedTemplate === 'yks_ayt_ea') {
      sampleData = [
        {
          "Ogrenci_No": "2024-044", "Ad_Soyad": "Mert Öztürk", "Alan": "EA",
          "AYT_Matematik_D": 30, "AYT_Matematik_Y": 4,
          "Edebiyat_D": 22, "Edebiyat_Y": 2,
          "Tarih1_D": 9, "Tarih1_Y": 1,
          "Cografya1_D": 6, "Cografya1_Y": 0
        },
        {
          "Ogrenci_No": "2024-045", "Ad_Soyad": "Elif Demir", "Alan": "EA",
          "AYT_Matematik_D": 26, "AYT_Matematik_Y": 4,
          "Edebiyat_D": 20, "Edebiyat_Y": 3,
          "Tarih1_D": 8, "Tarih1_Y": 2,
          "Cografya1_D": 5, "Cografya1_Y": 1
        }
      ];
    } else if (selectedTemplate === 'yks_tyt') {
      sampleData = [
        {
          "Ogrenci_No": "2024-042", "Ad_Soyad": "Ahmet Yılmaz", "Alan": "SAY",
          "Turkce_D": 36, "Turkce_Y": 4,
          "Matematik_D": 35, "Matematik_Y": 3,
          "Fen_D": 18, "Fen_Y": 2,
          "Sosyal_D": 16, "Sosyal_Y": 4
        },
        {
          "Ogrenci_No": "2024-044", "Ad_Soyad": "Mert Öztürk", "Alan": "EA",
          "Turkce_D": 37, "Turkce_Y": 3,
          "Matematik_D": 28, "Matematik_Y": 4,
          "Fen_D": 9, "Fen_Y": 5,
          "Sosyal_D": 19, "Sosyal_Y": 1
        }
      ];
    } else {
      // yks_full
      sampleData = [
        {
          "Ogrenci_No": "2024-042", "Ad_Soyad": "Ahmet Yılmaz", "Alan": "SAY",
          "Turkce_D": 35, "Turkce_Y": 5,
          "Matematik_D": 34, "Matematik_Y": 3,
          "Fen_D": 17, "Fen_Y": 3,
          "Sosyal_D": 16, "Sosyal_Y": 4,
          "AYT_Matematik_D": 36, "AYT_Matematik_Y": 2,
          "Fizik_D": 12, "Fizik_Y": 2,
          "Kimya_D": 11, "Kimya_Y": 2,
          "Biyoloji_D": 11, "Biyoloji_Y": 2,
          "Edebiyat_D": 0, "Edebiyat_Y": 0, "Tarih1_D": 0, "Tarih1_Y": 0, "Cografya1_D": 0, "Cografya1_Y": 0
        },
        {
          "Ogrenci_No": "2024-044", "Ad_Soyad": "Mert Öztürk", "Alan": "EA",
          "Turkce_D": 36, "Turkce_Y": 4,
          "Matematik_D": 26, "Matematik_Y": 6,
          "Fen_D": 8, "Fen_Y": 6,
          "Sosyal_D": 18, "Sosyal_Y": 2,
          "AYT_Matematik_D": 28, "AYT_Matematik_Y": 4,
          "Fizik_D": 0, "Fizik_Y": 0, "Kimya_D": 0, "Kimya_Y": 0, "Biyoloji_D": 0, "Biyoloji_Y": 0,
          "Edebiyat_D": 22, "Edebiyat_Y": 2, "Tarih1_D": 9, "Tarih1_Y": 1, "Cografya1_D": 6, "Cografya1_Y": 0
        }
      ];
    }

    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    const workbook = XLSX.utils.book_new();
    const sheetName = selectedTemplate.toUpperCase();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    XLSX.writeFile(workbook, `Optik_Sablon_${selectedTemplate.toUpperCase()}_${exam.title.replace(/\s+/g, '_')}.xlsx`);
    showToast('Şablon İndirildi', `${templateConfigs[selectedTemplate].label} için özel Excel şablonu indirildi.`, 'info');
  };

  // Parse Raw JSON/Object Array from SheetJS
  const processRawData = (rows: any[]) => {
    if (!rows || rows.length === 0) {
      showToast('Hata', 'Yüklenen dosyada veri bulunamadı.', 'error');
      return;
    }

    const parsed: ParsedRow[] = [];
    const isLgs = selectedTemplate === 'lgs';
    const isKpss = selectedTemplate === 'kpss';

    rows.forEach(raw => {
      const keys = Object.keys(raw);
      const getVal = (...possibleKeys: string[]) => {
        for (const pk of possibleKeys) {
          const matched = keys.find(k => cleanKey(k) === cleanKey(pk));
          if (matched && raw[matched] !== undefined && raw[matched] !== '') {
            return raw[matched];
          }
        }
        return null;
      };

      const studentNumber = String(getVal('ogrencino', 'no', 'numara', 'okulno', 'tc') || `2024-${Math.floor(100 + Math.random() * 900)}`).trim();
      const studentName = String(getVal('adsoyad', 'ogrenciadi', 'ad_soyad', 'isim', 'ogrenci', 'ad') || 'İsimsiz Öğrenci').trim();
      
      const rawField = String(getVal('alan', 'bolum', 'grup', 'brans') || '').toUpperCase();
      let field: AcademicField = 'sayisal';
      if (isLgs || rawField.includes('LGS')) {
        field = 'lgs';
      } else if (isKpss || rawField.includes('KPSS')) {
        field = 'kpss';
      } else if (rawField.includes('EA') || rawField.includes('EŞİT') || rawField.includes('ESIT')) {
        field = 'esit_agirlik';
      } else if (rawField.includes('SÖZ') || rawField.includes('SOZ')) {
        field = 'sozel';
      } else if (rawField.includes('DİL') || rawField.includes('DIL')) {
        field = 'dil';
      }

      // Genel / TYT Dersleri
      const tr_t = Number(getVal('turkced', 'trd', 'turkcedogru', 'tr_t', 'tr_d') || 0);
      const tr_f = Number(getVal('turkcey', 'try', 'turkceyanlis', 'tr_f', 'tr_y') || 0);
      const mat_t = Number(getVal('matematikd', 'matd', 'matematikdogru', 'mat_t', 'mat_d', 'temelmatd') || 0);
      const mat_f = Number(getVal('matematiky', 'maty', 'matematikyanlis', 'mat_f', 'mat_y', 'temelmaty') || 0);
      const fen_t = Number(getVal('fend', 'fenbilimlerid', 'fendogru', 'fen_t', 'fen_d') || 0);
      const fen_f = Number(getVal('feny', 'fenbilimleriy', 'fenyanlis', 'fen_f', 'fen_y') || 0);
      const sos_t = Number(getVal('sosyald', 'sosd', 'sosyalbilimlerd', 'sosyaldogru', 'sos_t', 'sos_d') || 0);
      const sos_f = Number(getVal('sosyaly', 'sosy', 'sosyalbilimleri', 'sosyalyanlis', 'sos_f', 'sos_y') || 0);

      // AYT SAY
      const ayt_mat_t = Number(getVal('aytmatematikd', 'aytmatd', 'ayt_mat_t', 'ayt_mat_d', 'ayt_matd') || 0);
      const ayt_mat_f = Number(getVal('aytmatematiky', 'aytmaty', 'ayt_mat_f', 'ayt_mat_y', 'ayt_maty') || 0);
      const fiz_t = Number(getVal('fizikd', 'fizd', 'fizikdogru', 'fiz_t', 'fiz_d') || 0);
      const fiz_f = Number(getVal('fiziky', 'fizy', 'fizikyanlis', 'fiz_f', 'fiz_y') || 0);
      const kim_t = Number(getVal('kimyad', 'kimd', 'kimyadogru', 'kim_t', 'kim_d') || 0);
      const kim_f = Number(getVal('kimyay', 'kimy', 'kimyayanlis', 'kim_f', 'kim_y') || 0);
      const biy_t = Number(getVal('biyolojid', 'biyd', 'biyolojidogru', 'biy_t', 'biy_d') || 0);
      const biy_f = Number(getVal('biyolojiy', 'biyy', 'biyolojiyanlis', 'biy_f', 'biy_y') || 0);

      // AYT EA / SÖZ
      const edb_t = Number(getVal('edebiyatd', 'edbd', 'edebiyatdogru', 'edb_t', 'edb_d') || 0);
      const edb_f = Number(getVal('edebiyaty', 'edby', 'edebiyatyanlis', 'edb_f', 'edb_y') || 0);
      const tar1_t = Number(getVal('tarih1d', 'tar1d', 'tarih1dogru', 'tar1_t', 'tar1_d') || 0);
      const tar1_f = Number(getVal('tarih1y', 'tar1y', 'tarih1yanlis', 'tar1_f', 'tar1_y') || 0);
      const cog1_t = Number(getVal('cografya1d', 'cog1d', 'cografya1dogru', 'cog1_t', 'cog1_d') || 0);
      const cog1_f = Number(getVal('cografya1y', 'cog1y', 'cografya1yanlis', 'cog1_f', 'cog1_y') || 0);

      // LGS Dersleri
      const ink_t = Number(getVal('inkilapd', 'inkilaptarihid', 'inkd', 'ink_t', 'ink_d') || 0);
      const ink_f = Number(getVal('inkilapy', 'inkilaptarihiy', 'inky', 'ink_f', 'ink_y') || 0);
      const din_t = Number(getVal('dind', 'dinkulturud', 'din_t', 'din_d') || 0);
      const din_f = Number(getVal('diny', 'dinkulturuy', 'din_f', 'din_y') || 0);
      const ing_t = Number(getVal('ingilizced', 'ingd', 'yabancidild', 'ing_t', 'ing_d') || 0);
      const ing_f = Number(getVal('ingilizcey', 'ingy', 'yabancidily', 'ing_f', 'ing_y') || 0);

      // KPSS Dersleri
      const tar_kpss_t = Number(getVal('tarihd', 'tarihkpssd', 'kpsstarihd', 'tar_d') || tar1_t || 0);
      const tar_kpss_f = Number(getVal('tarihy', 'tarihkpssy', 'kpsstarihy', 'tar_y') || tar1_f || 0);
      const cog_kpss_t = Number(getVal('cografyad', 'cografyakpssd', 'kpsscografyad', 'cog_d') || cog1_t || 0);
      const cog_kpss_f = Number(getVal('cografyay', 'cografyakpssy', 'kpsscografyay', 'cog_y') || cog1_f || 0);
      const vat_t = Number(getVal('vatandaslikd', 'vatd', 'vatandaslikdogru', 'vat_t', 'vat_d') || 0);
      const vat_f = Number(getVal('vatandasliky', 'vaty', 'vatandaslikyanlis', 'vat_f', 'vat_y') || 0);
      const guncel_t = Number(getVal('gunceld', 'guncelbilgilerd', 'gund', 'gun_t', 'gun_d') || 0);
      const guncel_f = Number(getVal('guncely', 'guncelbilgilery', 'guny', 'gun_f', 'gun_y') || 0);

      let tytNet = 0;
      let aytSayNet = 0;
      let aytEaNet = 0;
      let aytSozNet = 0;
      let lgsNet = 0;
      let kpssGyNet = 0;
      let kpssGkNet = 0;
      let kpssTotalNet = 0;
      let calculatedScore = 0;

      if (isLgs) {
        // LGS: 3 Yanlış 1 Doğruyu Götürür
        const trNet = Math.max(0, tr_t - (tr_f / 3));
        const matNet = Math.max(0, mat_t - (mat_f / 3));
        const fenNet = Math.max(0, fen_t - (fen_f / 3));
        const inkNet = Math.max(0, ink_t - (ink_f / 3));
        const dinNet = Math.max(0, din_t - (din_f / 3));
        const ingNet = Math.max(0, ing_t - (ing_f / 3));
        lgsNet = Number((trNet + matNet + fenNet + inkNet + dinNet + ingNet).toFixed(2));
        calculatedScore = Number((100 + (trNet * 4.341) + (matNet * 4.254) + (fenNet * 4.103) + (inkNet * 1.666) + (dinNet * 1.666) + (ingNet * 1.666)).toFixed(3));
      } else if (isKpss) {
        // KPSS: 4 Yanlış 1 Doğruyu Götürür
        const trNet = Math.max(0, tr_t - (tr_f / 4));
        const matNet = Math.max(0, mat_t - (mat_f / 4));
        kpssGyNet = Number((trNet + matNet).toFixed(2));

        const tarNet = Math.max(0, tar_kpss_t - (tar_kpss_f / 4));
        const cogNet = Math.max(0, cog_kpss_t - (cog_kpss_f / 4));
        const vatNet = Math.max(0, vat_t - (vat_f / 4));
        const gunNet = Math.max(0, guncel_t - (guncel_f / 4));
        kpssGkNet = Number((tarNet + cogNet + vatNet + gunNet).toFixed(2));
        kpssTotalNet = Number((kpssGyNet + kpssGkNet).toFixed(2));
        calculatedScore = Number((40 + (kpssGyNet * 0.5) + (kpssGkNet * 0.5)).toFixed(2));
      } else {
        // YKS / TYT / AYT (4 Yanlış 1 Doğru)
        const trNet = Math.max(0, tr_t - (tr_f / 4));
        const matNet = Math.max(0, mat_t - (mat_f / 4));
        const fenNet = Math.max(0, fen_t - (fen_f / 4));
        const sosNet = Math.max(0, sos_t - (sos_f / 4));
        tytNet = Number((trNet + matNet + fenNet + sosNet).toFixed(2));

        const aytMatNet = Math.max(0, ayt_mat_t - (ayt_mat_f / 4));
        const fizNet = Math.max(0, fiz_t - (fiz_f / 4));
        const kimNet = Math.max(0, kim_t - (kim_f / 4));
        const biyNet = Math.max(0, biy_t - (biy_f / 4));
        aytSayNet = Number((aytMatNet + fizNet + kimNet + biyNet).toFixed(2));

        const edbNet = Math.max(0, edb_t - (edb_f / 4));
        const tar1Net = Math.max(0, tar1_t - (tar1_f / 4));
        const cog1Net = Math.max(0, cog1_t - (cog1_f / 4));
        aytEaNet = Number((aytMatNet + edbNet + tar1Net + cog1Net).toFixed(2));

        if (field === 'esit_agirlik') {
          calculatedScore = Number((100 + (tytNet * 1.33) + (aytEaNet * 3.0)).toFixed(1));
        } else if (field === 'sayisal') {
          calculatedScore = Number((100 + (tytNet * 1.33) + (aytSayNet * 3.0)).toFixed(1));
        } else {
          calculatedScore = Number((100 + (tytNet * 3.33)).toFixed(1));
        }
      }

      // Match check with system students
      const isMatched = db.students.some(s => 
        s.student_number.toLowerCase() === studentNumber.toLowerCase() ||
        s.full_name.toLowerCase() === studentName.toLowerCase()
      );

      parsed.push({
        studentNumber,
        studentName,
        field,
        scores: {
          tr_t, tr_f, mat_t, mat_f, fen_t, fen_f, sos_t, sos_f,
          ayt_mat_t, ayt_mat_f, fiz_t, fiz_f, kim_t, kim_f, biy_t, biy_f,
          edb_t, edb_f, tar1_t, tar1_f, cog1_t, cog1_f,
          ink_t, ink_f, din_t, din_f, ing_t, ing_f,
          tar_kpss_t, tar_kpss_f, cog_kpss_t, cog_kpss_f, vat_t, vat_f, guncel_t, guncel_f
        },
        tytNet,
        aytSayNet,
        aytEaNet,
        aytSozNet,
        lgsNet,
        kpssGyNet,
        kpssGkNet,
        kpssTotalNet,
        calculatedScore,
        isMatched
      });
    });

    setParsedRows(parsed);
    setActiveTab('preview');
    showToast('Dosya Okundu', `${parsed.length} öğrencinin ${templateConfigs[selectedTemplate].label} sonuçları ayrıştırıldı.`, 'success');
  };

  // Handle File Read
  const handleFileUpload = (file: File) => {
    setIsProcessing(true);
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const json = XLSX.utils.sheet_to_json(worksheet);
        processRawData(json);
      } catch {
        showToast('Okuma Hatası', 'Excel / Optik dosyası ayrıştırılamadı. Lütfen şablonu kontrol edin.', 'error');
      } finally {
        setIsProcessing(false);
      }
    };

    reader.readAsArrayBuffer(file);
  };

  // Handle Drag & Drop
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  // Handle Pasted Text (TSV/CSV)
  const handleParsePastedText = () => {
    if (!pasteContent.trim()) {
      showToast('Uyarı', 'Lütfen Excel veya Optik çıktısı metnini yapıştırın.', 'info');
      return;
    }

    try {
      const workbook = XLSX.read(pasteContent, { type: 'string' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const json = XLSX.utils.sheet_to_json(worksheet);
      processRawData(json);
    } catch {
      // Fallback simple line-by-line parser
      const lines = pasteContent.trim().split('\n');
      if (lines.length <= 1) {
        showToast('Hata', 'Geçersiz veri formatı.', 'error');
        return;
      }
      const headers = lines[0].split(/\t|,|;/).map(h => h.trim());
      const rows = lines.slice(1).map(line => {
        const parts = line.split(/\t|,|;/).map(p => p.trim());
        const rowObj: any = {};
        headers.forEach((h, i) => {
          rowObj[h] = parts[i] || '';
        });
        return rowObj;
      });
      processRawData(rows);
    }
  };

  // Quick Demo Seed (1-Click Test for selected template)
  const handleLoadDemoOpticData = () => {
    let demoData: any[] = [];

    if (selectedTemplate === 'lgs') {
      demoData = [
        {
          Ogrenci_No: '2024-L01', Ad_Soyad: 'Emir Arslan', Alan: 'LGS',
          Turkce_D: 20, Turkce_Y: 0, Matematik_D: 19, Matematik_Y: 1, Fen_D: 20, Fen_Y: 0,
          Inkilap_D: 10, Inkilap_Y: 0, Din_D: 10, Din_Y: 0, Ingilizce_D: 10, Ingilizce_Y: 0
        },
        {
          Ogrenci_No: '2024-L02', Ad_Soyad: 'Elif Ceren Yıldız', Alan: 'LGS',
          Turkce_D: 18, Turkce_Y: 2, Matematik_D: 17, Matematik_Y: 3, Fen_D: 18, Fen_Y: 2,
          Inkilap_D: 9, Inkilap_Y: 1, Din_D: 10, Din_Y: 0, Ingilizce_D: 9, Ingilizce_Y: 1
        },
        {
          Ogrenci_No: '2024-L03', Ad_Soyad: 'Mert Yağız', Alan: 'LGS',
          Turkce_D: 16, Turkce_Y: 4, Matematik_D: 15, Matematik_Y: 5, Fen_D: 16, Fen_Y: 3,
          Inkilap_D: 8, Inkilap_Y: 2, Din_D: 9, Din_Y: 1, Ingilizce_D: 8, Ingilizce_Y: 2
        },
        {
          Ogrenci_No: '2024-L04', Ad_Soyad: 'Zeynep Su Kaya', Alan: 'LGS',
          Turkce_D: 17, Turkce_Y: 3, Matematik_D: 14, Matematik_Y: 4, Fen_D: 15, Fen_Y: 4,
          Inkilap_D: 9, Inkilap_Y: 1, Din_D: 8, Din_Y: 2, Ingilizce_D: 9, Ingilizce_Y: 1
        },
        {
          Ogrenci_No: '2024-L05', Ad_Soyad: 'Burak Demirtaş', Alan: 'LGS',
          Turkce_D: 14, Turkce_Y: 5, Matematik_D: 12, Matematik_Y: 6, Fen_D: 13, Fen_Y: 5,
          Inkilap_D: 7, Inkilap_Y: 3, Din_D: 7, Din_Y: 3, Ingilizce_D: 6, Ingilizce_Y: 3
        }
      ];
    } else if (selectedTemplate === 'kpss') {
      demoData = [
        {
          Ogrenci_No: '2024-K01', Ad_Soyad: 'Mehmet Karaca', Alan: 'KPSS',
          Turkce_D: 28, Turkce_Y: 2, Matematik_D: 27, Matematik_Y: 3,
          Tarih_D: 25, Tarih_Y: 2, Cografya_D: 17, Cografya_Y: 1,
          Vatandaslik_D: 9, Vatandaslik_Y: 0, Guncel_D: 6, Guncel_Y: 0
        },
        {
          Ogrenci_No: '2024-K02', Ad_Soyad: 'Ayşe Güler', Alan: 'KPSS',
          Turkce_D: 26, Turkce_Y: 4, Matematik_D: 24, Matematik_Y: 5,
          Tarih_D: 23, Tarih_Y: 4, Cografya_D: 15, Cografya_Y: 3,
          Vatandaslik_D: 8, Vatandaslik_Y: 1, Guncel_D: 4, Guncel_Y: 2
        },
        {
          Ogrenci_No: '2024-K03', Ad_Soyad: 'Ali Rıza Koç', Alan: 'KPSS',
          Turkce_D: 24, Turkce_Y: 5, Matematik_D: 20, Matematik_Y: 6,
          Tarih_D: 20, Tarih_Y: 5, Cografya_D: 13, Cografya_Y: 4,
          Vatandaslik_D: 7, Vatandaslik_Y: 2, Guncel_D: 4, Guncel_Y: 2
        }
      ];
    } else if (selectedTemplate === 'yks_ayt_say') {
      demoData = [
        {
          Ogrenci_No: '2024-042', Ad_Soyad: 'Ahmet Yılmaz', Alan: 'SAY',
          AYT_Matematik_D: 38, AYT_Matematik_Y: 1, Fizik_D: 13, Fizik_Y: 1, Kimya_D: 12, Kimya_Y: 1, Biyoloji_D: 12, Biyoloji_Y: 1
        },
        {
          Ogrenci_No: '2024-043', Ad_Soyad: 'Zeynep Kaya', Alan: 'SAY',
          AYT_Matematik_D: 33, AYT_Matematik_Y: 3, Fizik_D: 11, Fizik_Y: 2, Kimya_D: 10, Kimya_Y: 2, Biyoloji_D: 11, Biyoloji_Y: 1
        },
        {
          Ogrenci_No: '2024-046', Ad_Soyad: 'Burak Şahin', Alan: 'SAY',
          AYT_Matematik_D: 34, AYT_Matematik_Y: 3, Fizik_D: 12, Fizik_Y: 2, Kimya_D: 11, Kimya_Y: 2, Biyoloji_D: 10, Biyoloji_Y: 2
        }
      ];
    } else if (selectedTemplate === 'yks_ayt_ea') {
      demoData = [
        {
          Ogrenci_No: '2024-044', Ad_Soyad: 'Mert Öztürk', Alan: 'EA',
          AYT_Matematik_D: 30, AYT_Matematik_Y: 4, Edebiyat_D: 23, Edebiyat_Y: 1, Tarih1_D: 9, Tarih1_Y: 1, Cografya1_D: 6, Cografya1_Y: 0
        },
        {
          Ogrenci_No: '2024-045', Ad_Soyad: 'Elif Demir', Alan: 'EA',
          AYT_Matematik_D: 27, AYT_Matematik_Y: 3, Edebiyat_D: 21, Edebiyat_Y: 2, Tarih1_D: 8, Tarih1_Y: 2, Cografya1_D: 5, Cografya1_Y: 1
        },
        {
          Ogrenci_No: '2024-047', Ad_Soyad: 'Selin Aydın', Alan: 'EA',
          AYT_Matematik_D: 26, AYT_Matematik_Y: 4, Edebiyat_D: 22, Edebiyat_Y: 2, Tarih1_D: 9, Tarih1_Y: 1, Cografya1_D: 5, Cografya1_Y: 1
        }
      ];
    } else if (selectedTemplate === 'yks_tyt') {
      demoData = [
        {
          Ogrenci_No: '2024-042', Ad_Soyad: 'Ahmet Yılmaz', Alan: 'SAY',
          Turkce_D: 36, Turkce_Y: 4, Matematik_D: 37, Matematik_Y: 2, Fen_D: 18, Fen_Y: 2, Sosyal_D: 16, Sosyal_Y: 4
        },
        {
          Ogrenci_No: '2024-043', Ad_Soyad: 'Zeynep Kaya', Alan: 'SAY',
          Turkce_D: 34, Turkce_Y: 5, Matematik_D: 31, Matematik_Y: 4, Fen_D: 15, Fen_Y: 3, Sosyal_D: 16, Sosyal_Y: 3
        },
        {
          Ogrenci_No: '2024-044', Ad_Soyad: 'Mert Öztürk', Alan: 'EA',
          Turkce_D: 37, Turkce_Y: 3, Matematik_D: 28, Matematik_Y: 4, Fen_D: 8, Fen_Y: 5, Sosyal_D: 19, Sosyal_Y: 1
        }
      ];
    } else {
      // yks_full
      demoData = [
        {
          Ogrenci_No: '2024-042', Ad_Soyad: 'Ahmet Yılmaz', Alan: 'SAY',
          Turkce_D: 36, Turkce_Y: 4, Matematik_D: 37, Matematik_Y: 2, Fen_D: 18, Fen_Y: 2, Sosyal_D: 16, Sosyal_Y: 4,
          AYT_Matematik_D: 38, AYT_Matematik_Y: 1, Fizik_D: 13, Fizik_Y: 1, Kimya_D: 12, Kimya_Y: 1, Biyoloji_D: 12, Biyoloji_Y: 1,
          Edebiyat_D: 0, Edebiyat_Y: 0, Tarih1_D: 0, Tarih1_Y: 0, Cografya1_D: 0, Cografya1_Y: 0
        },
        {
          Ogrenci_No: '2024-043', Ad_Soyad: 'Zeynep Kaya', Alan: 'SAY',
          Turkce_D: 34, Turkce_Y: 5, Matematik_D: 31, Matematik_Y: 4, Fen_D: 15, Fen_Y: 3, Sosyal_D: 16, Sosyal_Y: 3,
          AYT_Matematik_D: 33, AYT_Matematik_Y: 3, Fizik_D: 11, Fizik_Y: 2, Kimya_D: 10, Kimya_Y: 2, Biyoloji_D: 11, Biyoloji_Y: 1,
          Edebiyat_D: 0, Edebiyat_Y: 0, Tarih1_D: 0, Tarih1_Y: 0, Cografya1_D: 0, Cografya1_Y: 0
        },
        {
          Ogrenci_No: '2024-044', Ad_Soyad: 'Mert Öztürk', Alan: 'EA',
          Turkce_D: 37, Turkce_Y: 3, Matematik_D: 28, Matematik_Y: 4, Fen_D: 8, Fen_Y: 5, Sosyal_D: 19, Sosyal_Y: 1,
          AYT_Matematik_D: 30, AYT_Matematik_Y: 4, Fizik_D: 0, Fizik_Y: 0, Kimya_D: 0, Kimya_Y: 0, Biyoloji_D: 0, Biyoloji_Y: 0,
          Edebiyat_D: 23, Edebiyat_Y: 1, Tarih1_D: 9, Tarih1_Y: 1, Cografya1_D: 6, Cografya1_Y: 0
        },
        {
          Ogrenci_No: '2024-045', Ad_Soyad: 'Elif Demir', Alan: 'EA',
          Turkce_D: 35, Turkce_Y: 4, Matematik_D: 27, Matematik_Y: 5, Fen_D: 7, Fen_Y: 4, Sosyal_D: 18, Sosyal_Y: 2,
          AYT_Matematik_D: 27, AYT_Matematik_Y: 3, Fizik_D: 0, Fizik_Y: 0, Kimya_D: 0, Kimya_Y: 0, Biyoloji_D: 0, Biyoloji_Y: 0,
          Edebiyat_D: 21, Edebiyat_Y: 2, Tarih1_D: 8, Tarih1_Y: 2, Cografya1_D: 5, Cografya1_Y: 1
        },
        {
          Ogrenci_No: '2024-046', Ad_Soyad: 'Burak Şahin', Alan: 'SAY',
          Turkce_D: 33, Turkce_Y: 6, Matematik_D: 33, Matematik_Y: 4, Fen_D: 16, Fen_Y: 3, Sosyal_D: 14, Sosyal_Y: 5,
          AYT_Matematik_D: 34, AYT_Matematik_Y: 3, Fizik_D: 12, Fizik_Y: 2, Kimya_D: 11, Kimya_Y: 2, Biyoloji_D: 10, Biyoloji_Y: 2,
          Edebiyat_D: 0, Edebiyat_Y: 0, Tarih1_D: 0, Tarih1_Y: 0, Cografya1_D: 0, Cografya1_Y: 0
        }
      ];
    }

    processRawData(demoData);
  };

  // Final Commit to Database & Send SMS
  const handleCommitResults = () => {
    if (parsedRows.length === 0) return;

    const records = parsedRows.map(r => ({
      studentNumber: r.studentNumber,
      studentName: r.studentName,
      field: r.field,
      scores: r.scores
    }));

    const result = db.importBatchOpticResults({
      examId: exam.id,
      examTemplate: selectedTemplate,
      records,
      sendNotifications: sendSms
    });

    const isLgs = selectedTemplate === 'lgs';
    const isKpss = selectedTemplate === 'kpss';

    let summaryDetail = '';
    if (isLgs) {
      summaryDetail = 'LGS (90 Soru, 3Y 1D kuralı ile 500 puan) sıralaması hesaplandı.';
    } else if (isKpss) {
      summaryDetail = 'KPSS (Genel Yetenek & Genel Kültür 100 puan) sıralaması hesaplandı.';
    } else {
      summaryDetail = 'TYT, SAY ve EA genel sıralamaları güncellendi.';
    }

    showToast(
      'Sınav Sonuçları İşlendi! 🚀',
      `${result.importedCount} öğrencinin netleri sisteme aktarıldı. ${sendSms ? `${result.smsSentCount} veliye ve öğrenciye SMS iletildi.` : ''} ${summaryDetail}`,
      'success'
    );

    onSuccess();
    onClose();
  };

  const currentCfg = templateConfigs[selectedTemplate];

  return (
    <div className="fixed inset-0 z-50 bg-[#091426]/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl max-w-5xl w-full max-h-[94vh] flex flex-col border border-slate-100 overflow-hidden">
        
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-slate-900 via-[#0058be] to-[#00479e] text-white">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur-md shrink-0">
              <span className="material-symbols-outlined text-xl sm:text-2xl text-blue-200">document_scanner</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-sm sm:text-base font-black tracking-tight truncate">Optik Okuyucu & Excel Yükleme</h3>
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-md shrink-0">
                  {currentCfg.badge}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-blue-100/90 font-medium mt-0.5 truncate">
                {exam.title} — {currentCfg.penalty}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Kapat"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition shrink-0 ml-2"
          >
            ✕
          </button>
        </div>

        {/* STEP 1: EXAM TEMPLATE & SUBJECT MATRIX SELECTOR */}
        <div className="bg-slate-50 p-3.5 sm:p-4 border-b border-slate-200">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-[#0058be] text-white flex items-center justify-center text-xs font-black shadow-xs shrink-0">
                1
              </span>
              <div>
                <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                  Yüklenecek Sınav Formatını Seçin:
                </span>
                <p className="text-[11px] text-slate-500 hidden sm:block">
                  Her sınavın (LGS, KPSS, AYT, TYT) soru sayısı ve ders dağılımı farklıdır.
                </p>
              </div>
            </div>

            {/* Template Selector Dropdown / Pills */}
            <div className="flex flex-wrap items-center gap-1 w-full lg:w-auto">
              {(Object.keys(templateConfigs) as OpticExamTemplate[]).map((key) => {
                const cfg = templateConfigs[key];
                const isSelected = selectedTemplate === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setSelectedTemplate(key);
                      setParsedRows([]); // Reset preview when switching template
                      if (activeTab === 'preview') setActiveTab('upload');
                    }}
                    className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition flex items-center gap-1 ${
                      isSelected
                        ? 'bg-[#0058be] text-white shadow-sm ring-2 ring-blue-400/40'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {key.includes('lgs') && <span className="material-symbols-outlined text-xs">school</span>}
                    {key.includes('kpss') && <span className="material-symbols-outlined text-xs">account_balance</span>}
                    {key.includes('ayt') && <span className="material-symbols-outlined text-xs">science</span>}
                    {key.includes('tyt') && <span className="material-symbols-outlined text-xs">menu_book</span>}
                    {key === 'yks_full' && <span className="material-symbols-outlined text-xs">apps</span>}
                    <span>{cfg.label.split(':')[0]}</span>
                    {cfg.label.includes(':') && (
                      <span className={`text-[10px] hidden sm:inline ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                        {cfg.label.split(':')[1]}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Template Subject Badges */}
          <div className="mt-2.5 pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] sm:text-[11px] font-bold text-slate-500">Ders Sütunları:</span>
              {currentCfg.subjects.map((sub, idx) => (
                <span key={idx} className="px-1.5 py-0.5 rounded-md bg-blue-100/70 text-[#0058be] text-[10px] font-bold">
                  {sub}
                </span>
              ))}
            </div>

            <span className="text-[10px] sm:text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">check</span>
              {currentCfg.penalty}
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-3 sm:px-6 pt-2 sm:pt-3 border-b border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between bg-white gap-2">
          <div className="flex gap-1 sm:gap-2 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab('upload')}
              className={`px-3 sm:px-4 py-2 text-xs font-bold rounded-t-xl transition border-b-2 flex items-center gap-1.5 shrink-0 ${
                activeTab === 'upload'
                  ? 'border-[#0058be] text-[#0058be] bg-blue-50/40'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <span className="material-symbols-outlined text-base">upload_file</span>
              Dosya Yükle
            </button>

            <button
              onClick={() => setActiveTab('paste')}
              className={`px-3 sm:px-4 py-2 text-xs font-bold rounded-t-xl transition border-b-2 flex items-center gap-1.5 shrink-0 ${
                activeTab === 'paste'
                  ? 'border-[#0058be] text-[#0058be] bg-blue-50/40'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <span className="material-symbols-outlined text-base">content_paste</span>
              Metin Yapıştır
            </button>

            {parsedRows.length > 0 && (
              <button
                onClick={() => setActiveTab('preview')}
                className={`px-3 sm:px-4 py-2 text-xs font-bold rounded-t-xl transition border-b-2 flex items-center gap-1.5 shrink-0 ${
                  activeTab === 'preview'
                    ? 'border-[#0058be] text-[#0058be] bg-blue-50/40'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <span className="material-symbols-outlined text-base">preview</span>
                Önizleme ({parsedRows.length})
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 pb-2">
            <button
              onClick={handleDownloadSampleTemplate}
              className="flex-1 sm:flex-none px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-bold transition flex items-center justify-center gap-1 shadow-2xs"
            >
              <span className="material-symbols-outlined text-sm text-[#0058be]">download</span>
              Boş Excel Şablonu (.xlsx)
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div className="p-3.5 sm:p-6 overflow-y-auto flex-1 space-y-4 sm:space-y-6">
          
          {/* TAB 1: FILE UPLOAD */}
          {activeTab === 'upload' && (
            <div className="space-y-4">
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-3xl p-8 text-center cursor-pointer transition flex flex-col items-center justify-center gap-3 ${
                  dragOver
                    ? 'border-[#0058be] bg-blue-50/50 scale-[1.01]'
                    : 'border-slate-300 hover:border-[#0058be] bg-[#f8f9ff]/50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv, .txt"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileUpload(e.target.files[0]);
                    }
                  }}
                />

                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#0058be] flex items-center justify-center shadow-xs">
                  <span className="material-symbols-outlined text-3xl">upload_file</span>
                </div>

                <div>
                  <h4 className="text-sm font-extrabold text-[#091426]">
                    {currentCfg.label} Dosyasını Sürükleyin veya Seçin
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-lg">
                    Desteklenen formatlar: <strong className="text-slate-700">.xlsx, .xls, .csv, .txt</strong>.
                    Sistem seçtiğiniz formattaki tüm ders sütunlarını otomatik olarak tanır ve netleri hesaplar.
                  </p>
                </div>

                <div className="flex items-center gap-2 mt-2">
                  <span className="px-4 py-2 rounded-xl bg-[#0058be] text-white text-xs font-bold shadow-xs">
                    Dosya Seçin
                  </span>
                  <span className="text-[11px] text-slate-400">veya buraya bırakın</span>
                </div>
              </div>

              {/* Supported Optic Brands banner */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/70 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#0058be] text-base">check_circle</span>
                  <span className="text-slate-600 font-medium">Bilsa, Okulistik, K12 Uyumlu</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-emerald-600 text-base">calculate</span>
                  <span className="text-slate-600 font-medium">{currentCfg.penalty}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-purple-600 text-base">military_tech</span>
                  <span className="text-slate-600 font-medium">Otomatik Alan & Branş Sıralaması</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PASTE TEXT */}
          {activeTab === 'paste' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {currentCfg.label} Excel / Optik Metnini Buraya Yapıştırın:
                </label>
                <textarea
                  rows={8}
                  value={pasteContent}
                  onChange={(e) => setPasteContent(e.target.value)}
                  placeholder={
                    selectedTemplate === 'lgs'
                      ? `Ogrenci_No\tAd_Soyad\tAlan\tTurkce_D\tTurkce_Y\tMatematik_D\tMatematik_Y\tFen_D\tFen_Y\tInkilap_D\tInkilap_Y\tDin_D\tDin_Y\tIngilizce_D\tIngilizce_Y\n2024-L01\tEmir Arslan\tLGS\t19\t1\t18\t2\t19\t1\t10\t0\t10\t0\t10\t0`
                      : selectedTemplate === 'kpss'
                      ? `Ogrenci_No\tAd_Soyad\tAlan\tTurkce_D\tTurkce_Y\tMatematik_D\tMatematik_Y\tTarih_D\tTarih_Y\tCografya_D\tCografya_Y\tVatandaslik_D\tVatandaslik_Y\tGuncel_D\tGuncel_Y\n2024-K01\tMehmet Karaca\tKPSS\t27\t3\t26\t3\t24\t3\t16\t2\t8\t1\t5\t1`
                      : `Ogrenci_No\tAd_Soyad\tAlan\tTurkce_D\tTurkce_Y\tMatematik_D\tMatematik_Y\tAYT_Matematik_D\tAYT_Matematik_Y\tFizik_D\tFizik_Y\tEdebiyat_D\tEdebiyat_Y\n2024-042\tAhmet Yılmaz\tSAY\t35\t5\t34\t3\t36\t2\t12\t2\t0\t0`
                  }
                  className="w-full p-4 rounded-2xl border border-slate-200 text-xs font-mono bg-[#f8f9ff] focus:bg-white transition"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPasteContent('')}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold"
                >
                  Temizle
                </button>
                <button
                  type="button"
                  onClick={handleParsePastedText}
                  className="px-5 py-2 rounded-xl bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-bold transition shadow"
                >
                  Metni Ayrıştır ve Önizle
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: PREVIEW TABLE */}
          {activeTab === 'preview' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 bg-blue-50/60 p-4 rounded-2xl border border-blue-100">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-extrabold text-[#0058be] uppercase tracking-wide">
                      {currentCfg.label} Önizlemesi ({parsedRows.length} Öğrenci)
                    </h4>
                    <span className="px-2 py-0.5 bg-blue-100 text-[#0058be] text-[10px] font-extrabold rounded-full">
                      {currentCfg.penalty}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Netler ve puanlar seçilen sınav formatının standart kurallarına göre anında hesaplanmıştır.
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-slate-700 block">
                    {parsedRows.filter(r => r.isMatched).length} / {parsedRows.length} Öğrenci Sistemde Eşleşti
                  </span>
                  <span className="text-[10px] text-emerald-600 font-semibold">Tüm netler ve puanlar hazır</span>
                </div>
              </div>

              {/* Table rendering based on template */}
              <div className="border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
                <div className="overflow-x-auto max-h-72">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#f8f9ff] text-slate-500 font-bold uppercase text-[10px] sticky top-0 border-b border-slate-100">
                      {selectedTemplate === 'lgs' ? (
                        <tr>
                          <th className="py-2.5 px-3">No / Öğrenci</th>
                          <th className="py-2.5 px-2 text-center">Türkçe (20)</th>
                          <th className="py-2.5 px-2 text-center">Matematik (20)</th>
                          <th className="py-2.5 px-2 text-center">Fen (20)</th>
                          <th className="py-2.5 px-2 text-center">İnkılap (10)</th>
                          <th className="py-2.5 px-2 text-center">Din (10)</th>
                          <th className="py-2.5 px-2 text-center">İngilizce (10)</th>
                          <th className="py-2.5 px-3 text-center bg-blue-50/70 text-[#0058be]">LGS Net (90)</th>
                          <th className="py-2.5 px-3 text-center bg-emerald-50/70 text-emerald-700">LGS 500 Puanı</th>
                        </tr>
                      ) : selectedTemplate === 'kpss' ? (
                        <tr>
                          <th className="py-2.5 px-3">No / Öğrenci</th>
                          <th className="py-2.5 px-2 text-center">Türkçe (30)</th>
                          <th className="py-2.5 px-2 text-center">Matematik (30)</th>
                          <th className="py-2.5 px-2 text-center">Tarih (27)</th>
                          <th className="py-2.5 px-2 text-center">Coğrafya (18)</th>
                          <th className="py-2.5 px-2 text-center">Vatandaşlık (9)</th>
                          <th className="py-2.5 px-2 text-center">Güncel (6)</th>
                          <th className="py-2.5 px-3 text-center bg-blue-50/70 text-[#0058be]">KPSS GY Net</th>
                          <th className="py-2.5 px-3 text-center bg-purple-50/70 text-purple-700">KPSS GK Net</th>
                          <th className="py-2.5 px-3 text-center bg-emerald-50/70 text-emerald-700">Toplam & Puan</th>
                        </tr>
                      ) : (
                        <tr>
                          <th className="py-2.5 px-3">No / Öğrenci</th>
                          <th className="py-2.5 px-2 text-center">Alan</th>
                          <th className="py-2.5 px-2 text-center">TYT Türkçe</th>
                          <th className="py-2.5 px-2 text-center">TYT Mat</th>
                          <th className="py-2.5 px-2 text-center">TYT Fen</th>
                          <th className="py-2.5 px-2 text-center">TYT Sos</th>
                          <th className="py-2.5 px-3 text-center bg-blue-50/70 text-[#0058be]">TYT Net</th>
                          <th className="py-2.5 px-3 text-center bg-emerald-50/70 text-emerald-700">AYT SAY Net</th>
                          <th className="py-2.5 px-3 text-center bg-purple-50/70 text-purple-700">AYT EA Net</th>
                          <th className="py-2.5 px-3 text-center bg-amber-50/70 text-amber-700">Tahmini Puan</th>
                        </tr>
                      )}
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                      {parsedRows.map((r, i) => (
                        <tr key={i} className="hover:bg-slate-50/70 transition">
                          <td className="py-2.5 px-3 font-sans">
                            <div className="font-bold text-[#091426] leading-tight">{r.studentName}</div>
                            <div className="text-[10px] text-slate-400">{r.studentNumber}</div>
                          </td>

                          {selectedTemplate === 'lgs' ? (
                            <>
                              <td className="py-2.5 px-2 text-center">{r.scores.tr_t}D/{r.scores.tr_f}Y</td>
                              <td className="py-2.5 px-2 text-center">{r.scores.mat_t}D/{r.scores.mat_f}Y</td>
                              <td className="py-2.5 px-2 text-center">{r.scores.fen_t}D/{r.scores.fen_f}Y</td>
                              <td className="py-2.5 px-2 text-center">{r.scores.ink_t || 0}D/{r.scores.ink_f || 0}Y</td>
                              <td className="py-2.5 px-2 text-center">{r.scores.din_t || 0}D/{r.scores.din_f || 0}Y</td>
                              <td className="py-2.5 px-2 text-center">{r.scores.ing_t || 0}D/{r.scores.ing_f || 0}Y</td>
                              <td className="py-2.5 px-3 text-center font-bold bg-blue-50/30 text-[#0058be] font-sans">
                                {r.lgsNet} Net
                              </td>
                              <td className="py-2.5 px-3 text-center font-extrabold bg-emerald-50/30 text-emerald-700 font-sans">
                                {r.calculatedScore}
                              </td>
                            </>
                          ) : selectedTemplate === 'kpss' ? (
                            <>
                              <td className="py-2.5 px-2 text-center">{r.scores.tr_t}D/{r.scores.tr_f}Y</td>
                              <td className="py-2.5 px-2 text-center">{r.scores.mat_t}D/{r.scores.mat_f}Y</td>
                              <td className="py-2.5 px-2 text-center">{r.scores.tar_kpss_t || r.scores.tar1_t || 0}D/{r.scores.tar_kpss_f || r.scores.tar1_f || 0}Y</td>
                              <td className="py-2.5 px-2 text-center">{r.scores.cog_kpss_t || r.scores.cog1_t || 0}D/{r.scores.cog_kpss_f || r.scores.cog1_f || 0}Y</td>
                              <td className="py-2.5 px-2 text-center">{r.scores.vat_t || 0}D/{r.scores.vat_f || 0}Y</td>
                              <td className="py-2.5 px-2 text-center">{r.scores.guncel_t || 0}D/{r.scores.guncel_f || 0}Y</td>
                              <td className="py-2.5 px-3 text-center font-bold bg-blue-50/30 text-[#0058be] font-sans">
                                {r.kpssGyNet} Net
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold bg-purple-50/30 text-purple-700 font-sans">
                                {r.kpssGkNet} Net
                              </td>
                              <td className="py-2.5 px-3 text-center font-extrabold bg-emerald-50/30 text-emerald-700 font-sans">
                                {r.kpssTotalNet} Net ({r.calculatedScore} P)
                              </td>
                            </>
                          ) : (
                            <>
                              <td className="py-2.5 px-2 text-center font-sans">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  r.field === 'sayisal' ? 'bg-emerald-100 text-emerald-800' :
                                  r.field === 'esit_agirlik' ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-700'
                                }`}>
                                  {r.field === 'sayisal' ? 'SAY' : r.field === 'esit_agirlik' ? 'EA' : 'SÖZ'}
                                </span>
                              </td>
                              <td className="py-2.5 px-2 text-center">{r.scores.tr_t}D/{r.scores.tr_f}Y</td>
                              <td className="py-2.5 px-2 text-center">{r.scores.mat_t}D/{r.scores.mat_f}Y</td>
                              <td className="py-2.5 px-2 text-center">{r.scores.fen_t}D/{r.scores.fen_f}Y</td>
                              <td className="py-2.5 px-2 text-center">{r.scores.sos_t}D/{r.scores.sos_f}Y</td>
                              <td className="py-2.5 px-3 text-center font-bold bg-blue-50/30 text-[#0058be]">
                                {r.tytNet}
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold bg-emerald-50/30 text-emerald-700">
                                {r.aytSayNet > 0 ? r.aytSayNet : '-'}
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold bg-purple-50/30 text-purple-700">
                                {r.aytEaNet > 0 ? r.aytEaNet : '-'}
                              </td>
                              <td className="py-2.5 px-3 text-center font-extrabold bg-amber-50/30 text-amber-800">
                                {r.calculatedScore}
                              </td>
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* SMS Notification Toggle */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <span className="material-symbols-outlined text-lg">sms</span>
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900">Öğrenci & Veliye Otomatik SMS Bildirimi</h5>
                    <p className="text-[10px] text-slate-500">
                      Her öğrenciye ve velisine {currentCfg.badge} netleri, sınav derecesi ve karne linki SMS olarak iletilir.
                    </p>
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sendSms}
                    onChange={(e) => setSendSms(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                </label>
              </div>

            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-3.5 sm:p-5 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 transition order-2 sm:order-1"
          >
            İptal
          </button>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 order-1 sm:order-2">
            {activeTab !== 'upload' && (
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl bg-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-300 transition"
              >
                Farklı Format / Dosya
              </button>
            )}

            {parsedRows.length > 0 && (
              <button
                type="button"
                onClick={handleCommitResults}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-bold transition shadow-md flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-base">publish</span>
                <span>Netleri Kaydet & Sıralamayı Hesapla ({parsedRows.length})</span>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
