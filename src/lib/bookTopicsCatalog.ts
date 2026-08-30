import { Book, BookTopic, GradeLevel } from '../types';

export const POPULAR_PREP_BOOKS: Omit<Book, 'id'>[] = [
  // --- MATEMATİK ---
  {
    title: '3D TYT Matematik Soru Bankası',
    publisher: '3D Yayınları',
    subject: 'Matematik',
    grade_level: 'yks',
    total_pages: 384,
    topics: [
      { id: 'bt-3d-01', topic_name: 'Temel Kavramlar & Sayı Kümeleri', unit_name: 'Ünite 1: Sayılar', page_start: 1, page_end: 28, test_count: 7, question_count: 84 },
      { id: 'bt-3d-02', topic_name: 'Sayı Basamakları & Çözümleme', unit_name: 'Ünite 1: Sayılar', page_start: 29, page_end: 44, test_count: 4, question_count: 48 },
      { id: 'bt-3d-03', topic_name: 'Bölme ve Bölünebilme Kuralları', unit_name: 'Ünite 1: Sayılar', page_start: 45, page_end: 60, test_count: 4, question_count: 48 },
      { id: 'bt-3d-04', topic_name: 'Asal Çarpanlar & EBOB - EKOK', unit_name: 'Ünite 1: Sayılar', page_start: 61, page_end: 78, test_count: 5, question_count: 60 },
      { id: 'bt-3d-05', topic_name: 'Rasyonel ve Ondalık Sayılar', unit_name: 'Ünite 2: Temel Cebir', page_start: 79, page_end: 96, test_count: 5, question_count: 60 },
      { id: 'bt-3d-06', topic_name: 'Birinci Dereceden Eşitsizlikler', unit_name: 'Ünite 2: Temel Cebir', page_start: 97, page_end: 114, test_count: 4, question_count: 50 },
      { id: 'bt-3d-07', topic_name: 'Mutlak Değer ve Özellikleri', unit_name: 'Ünite 2: Temel Cebir', page_start: 115, page_end: 134, test_count: 5, question_count: 60 },
      { id: 'bt-3d-08', topic_name: 'Üslü İfadeler', unit_name: 'Ünite 2: Temel Cebir', page_start: 135, page_end: 156, test_count: 6, question_count: 72 },
      { id: 'bt-3d-09', topic_name: 'Köklü İfadeler', unit_name: 'Ünite 2: Temel Cebir', page_start: 157, page_end: 180, test_count: 6, question_count: 72 },
      { id: 'bt-3d-10', topic_name: 'Çarpanlara Ayırma & Özdeşlikler', unit_name: 'Ünite 3: İleri Cebir', page_start: 181, page_end: 204, test_count: 6, question_count: 75 },
      { id: 'bt-3d-11', topic_name: 'Oran - Orantı', unit_name: 'Ünite 4: Problemler', page_start: 205, page_end: 222, test_count: 4, question_count: 52 },
      { id: 'bt-3d-12', topic_name: 'Sayı ve Kesir Problemleri', unit_name: 'Ünite 4: Problemler', page_start: 223, page_end: 256, test_count: 8, question_count: 100 },
      { id: 'bt-3d-13', topic_name: 'Yaş ve İşçi Problemleri', unit_name: 'Ünite 4: Problemler', page_start: 257, page_end: 280, test_count: 6, question_count: 75 },
      { id: 'bt-3d-14', topic_name: 'Yüzde, Kâr-Zarar ve Karışım Problemleri', unit_name: 'Ünite 4: Problemler', page_start: 281, page_end: 310, test_count: 7, question_count: 90 },
      { id: 'bt-3d-15', topic_name: 'Hız ve Hareket Problemleri', unit_name: 'Ünite 4: Problemler', page_start: 311, page_end: 330, test_count: 5, question_count: 65 },
      { id: 'bt-3d-16', topic_name: 'Mantık ve Kümeler', unit_name: 'Ünite 5: Kümeler & Fonksiyonlar', page_start: 331, page_end: 350, test_count: 5, question_count: 60 },
      { id: 'bt-3d-17', topic_name: 'Fonksiyonlar (Tanım, Türler, Bileşke)', unit_name: 'Ünite 5: Kümeler & Fonksiyonlar', page_start: 351, page_end: 370, test_count: 5, question_count: 65 },
      { id: 'bt-3d-18', topic_name: 'Permütasyon, Kombinasyon, Binom & Olasılık', unit_name: 'Ünite 6: Sayma & Olasılık', page_start: 371, page_end: 384, test_count: 4, question_count: 50 },
    ]
  },
  {
    title: 'Apotemi Türev Fasikülü',
    publisher: 'Apotemi',
    subject: 'Matematik',
    grade_level: 'yks',
    total_pages: 160,
    topics: [
      { id: 'bt-apo-t-01', topic_name: 'Türev Tanımı & Süreklilik İlişkisi', unit_name: 'Bölüm 1', page_start: 1, page_end: 24, test_count: 6, question_count: 55 },
      { id: 'bt-apo-t-02', topic_name: 'Türev Alma Kuralları & Bileşke Fonksiyon Türevi', unit_name: 'Bölüm 2', page_start: 25, page_end: 54, test_count: 8, question_count: 75 },
      { id: 'bt-apo-t-03', topic_name: 'Türevin Geometrik Yorumu (Teğet - Normal Eğimleri)', unit_name: 'Bölüm 3', page_start: 55, page_end: 88, test_count: 8, question_count: 80 },
      { id: 'bt-apo-t-04', topic_name: 'Artan - Azalan Fonksiyonlar & Ekstremum Noktalar', unit_name: 'Bölüm 4', page_start: 89, page_end: 118, test_count: 8, question_count: 75 },
      { id: 'bt-apo-t-05', topic_name: 'Dönüm Noktası & Polinom Grafikleri Çizimi', unit_name: 'Bölüm 5', page_start: 119, page_end: 138, test_count: 5, question_count: 50 },
      { id: 'bt-apo-t-06', topic_name: 'Maksimum - Minimum Problemleri', unit_name: 'Bölüm 6', page_start: 139, page_end: 150, test_count: 4, question_count: 40 },
      { id: 'bt-apo-t-07', topic_name: 'Apotemi Maraton & ÖSYM Çıkmış Sorular', unit_name: 'Bölüm 7', page_start: 151, page_end: 160, test_count: 3, question_count: 35 },
    ]
  },
  {
    title: 'Apotemi İntegral Fasikülü',
    publisher: 'Apotemi',
    subject: 'Matematik',
    grade_level: 'yks',
    total_pages: 192,
    topics: [
      { id: 'bt-apo-i-01', topic_name: 'Belirsiz İntegral Tanımı ve Temel Kurallar', unit_name: 'Bölüm 1', page_start: 1, page_end: 30, test_count: 6, question_count: 60 },
      { id: 'bt-apo-i-02', topic_name: 'Değişken Değiştirme Yöntemi', unit_name: 'Bölüm 2', page_start: 31, page_end: 58, test_count: 7, question_count: 70 },
      { id: 'bt-apo-i-03', topic_name: 'Belirli İntegral & Riemann Toplamı', unit_name: 'Bölüm 3', page_start: 59, page_end: 94, test_count: 8, question_count: 80 },
      { id: 'bt-apo-i-04', topic_name: 'İntegral ile Eğri Altında Kalan Alan Hesabı', unit_name: 'Bölüm 4', page_start: 95, page_end: 138, test_count: 10, question_count: 105 },
      { id: 'bt-apo-i-05', topic_name: 'İki Fonksiyon Arasındaki Alan ve Simetri Özellikleri', unit_name: 'Bölüm 5', page_start: 139, page_end: 168, test_count: 6, question_count: 65 },
      { id: 'bt-apo-i-06', topic_name: 'Apotemi İntegral Maraton Testleri', unit_name: 'Bölüm 6', page_start: 169, page_end: 192, test_count: 5, question_count: 55 },
    ]
  },
  {
    title: 'Orijinal AYT Matematik Soru Bankası',
    publisher: 'Orijinal Yayınları',
    subject: 'Matematik',
    grade_level: 'yks',
    total_pages: 420,
    topics: [
      { id: 'bt-orj-01', topic_name: 'Polinomlar ve Çarpanlara Ayırma', unit_name: 'Ünite 1', page_start: 1, page_end: 32, test_count: 7, question_count: 80 },
      { id: 'bt-orj-02', topic_name: '2. Dereceden Denklemler & Karmaşık Sayılar', unit_name: 'Ünite 2', page_start: 33, page_end: 64, test_count: 6, question_count: 75 },
      { id: 'bt-orj-03', topic_name: '2. Dereceden Eşitsizlikler ve Sistemleri', unit_name: 'Ünite 3', page_start: 65, page_end: 104, test_count: 8, question_count: 90 },
      { id: 'bt-orj-04', topic_name: 'Parabol (İkinci Dereceden Fonksiyonlar)', unit_name: 'Ünite 4', page_start: 105, page_end: 136, test_count: 6, question_count: 75 },
      { id: 'bt-orj-05', topic_name: 'Trigonometri I (Açılar, Birim Çember, Bağıntılar)', unit_name: 'Ünite 5: Trigonometri', page_start: 137, page_end: 174, test_count: 8, question_count: 95 },
      { id: 'bt-orj-06', topic_name: 'Trigonometri II (Toplam-Fark, Yarım Açı, Denklemler)', unit_name: 'Ünite 5: Trigonometri', page_start: 175, page_end: 210, test_count: 8, question_count: 90 },
      { id: 'bt-orj-07', topic_name: 'Logaritma ve Üstel Fonksiyonlar', unit_name: 'Ünite 6', page_start: 211, page_end: 238, test_count: 6, question_count: 70 },
      { id: 'bt-orj-08', topic_name: 'Diziler (Aritmetik ve Geometrik Dizi)', unit_name: 'Ünite 7', page_start: 239, page_end: 260, test_count: 5, question_count: 60 },
      { id: 'bt-orj-09', topic_name: 'Limit ve Süreklilik', unit_name: 'Ünite 8: Analiz', page_start: 261, page_end: 298, test_count: 7, question_count: 85 },
      { id: 'bt-orj-10', topic_name: 'Türev ve Uygulamaları', unit_name: 'Ünite 8: Analiz', page_start: 299, page_end: 360, test_count: 12, question_count: 140 },
      { id: 'bt-orj-11', topic_name: 'İntegral ve Alan Hesabı', unit_name: 'Ünite 8: Analiz', page_start: 361, page_end: 420, test_count: 11, question_count: 130 },
    ]
  },

  // --- FİZİK ---
  {
    title: 'Bilgi Sarmal AYT Fizik Soru Bankası',
    publisher: 'Bilgi Sarmal',
    subject: 'Fizik',
    grade_level: 'yks',
    total_pages: 320,
    topics: [
      { id: 'bt-bs-fiz-01', topic_name: 'Vektörler ve Bağıl Hareket', unit_name: '11. Sınıf Mekanik', page_start: 1, page_end: 32, test_count: 6, question_count: 65 },
      { id: 'bt-bs-fiz-02', topic_name: 'Newton\'ın Hareket Yasaları & Dinamik', unit_name: '11. Sınıf Mekanik', page_start: 33, page_end: 62, test_count: 6, question_count: 60 },
      { id: 'bt-bs-fiz-03', topic_name: 'Bir Boyutta Sabit İvmeli Hareket', unit_name: '11. Sınıf Mekanik', page_start: 63, page_end: 90, test_count: 6, question_count: 60 },
      { id: 'bt-bs-fiz-04', topic_name: 'İki Boyutta Hareket (Atışlar)', unit_name: '11. Sınıf Mekanik', page_start: 91, page_end: 120, test_count: 6, question_count: 65 },
      { id: 'bt-bs-fiz-05', topic_name: 'İş, Güç ve Mekanik Enerji Korunumu', unit_name: '11. Sınıf Mekanik', page_start: 121, page_end: 150, test_count: 6, question_count: 65 },
      { id: 'bt-bs-fiz-06', topic_name: 'İtme ve Çizgisel Momentum Korunumu', unit_name: '11. Sınıf Mekanik', page_start: 151, page_end: 180, test_count: 6, question_count: 65 },
      { id: 'bt-bs-fiz-07', topic_name: 'Tork, Denge ve Kütle Merkezi', unit_name: '11. Sınıf Mekanik', page_start: 181, page_end: 212, test_count: 7, question_count: 75 },
      { id: 'bt-bs-fiz-08', topic_name: 'Basit Makineler', unit_name: '11. Sınıf Mekanik', page_start: 213, page_end: 236, test_count: 5, question_count: 50 },
      { id: 'bt-bs-fiz-09', topic_name: 'Elektrostatik ve Elektriksel Potansiyel', unit_name: '11. Sınıf Elektrik', page_start: 237, page_end: 268, test_count: 7, question_count: 75 },
      { id: 'bt-bs-fiz-10', topic_name: 'Manyetizma, Manyetik Alan & İndüksiyon', unit_name: '11. Sınıf Manyetizma', page_start: 269, page_end: 298, test_count: 7, question_count: 75 },
      { id: 'bt-bs-fiz-11', topic_name: 'Alternatif Akım ve Transformatörler', unit_name: '11. Sınıf Elektromanyetizma', page_start: 299, page_end: 320, test_count: 5, question_count: 50 },
    ]
  },

  // --- KİMYA ---
  {
    title: 'Karakök AYT Kimya Soru Bankası',
    publisher: 'Karakök',
    subject: 'Kimya',
    grade_level: 'yks',
    total_pages: 310,
    topics: [
      { id: 'bt-kk-kim-01', topic_name: 'Modern Atom Teorisi ve Kuantum Sayıları', unit_name: 'Ünite 1', page_start: 1, page_end: 40, test_count: 7, question_count: 80 },
      { id: 'bt-kk-kim-02', topic_name: 'Gazlar ve Gaz Yasaları', unit_name: 'Ünite 2', page_start: 41, page_end: 78, test_count: 7, question_count: 75 },
      { id: 'bt-kk-kim-03', topic_name: 'Sıvı Çözeltiler ve Koligatif Özellikler', unit_name: 'Ünite 3', page_start: 79, page_end: 116, test_count: 7, question_count: 75 },
      { id: 'bt-kk-kim-04', topic_name: 'Kimyasal Tepkimelerde Enerji (Entalpi & Hess)', unit_name: 'Ünite 4', page_start: 117, page_end: 148, test_count: 6, question_count: 65 },
      { id: 'bt-kk-kim-05', topic_name: 'Kimyasal Tepkimelerde Hız ve Çarpışma Teorisi', unit_name: 'Ünite 5', page_start: 149, page_end: 178, test_count: 6, question_count: 65 },
      { id: 'bt-kk-kim-06', topic_name: 'Kimyasal Denge ve Le Chatelier İlkesi', unit_name: 'Ünite 6', page_start: 179, page_end: 212, test_count: 7, question_count: 75 },
      { id: 'bt-kk-kim-07', topic_name: 'Sulu Çözelti Dengeleri (Asit - Baz Titrasyonu & pH)', unit_name: 'Ünite 7', page_start: 213, page_end: 248, test_count: 7, question_count: 75 },
      { id: 'bt-kk-kim-08', topic_name: 'Çözünürlük Dengesi (KÇÇ & Ortak İyon)', unit_name: 'Ünite 8', page_start: 249, page_end: 270, test_count: 5, question_count: 50 },
      { id: 'bt-kk-kim-09', topic_name: 'Kimya ve Elektrik (Galvanik Piller & Elektroliz)', unit_name: 'Ünite 9', page_start: 271, page_end: 295, test_count: 6, question_count: 65 },
      { id: 'bt-kk-kim-10', topic_name: 'Karbon Kimyasına Giriş & Hibritleşme', unit_name: 'Ünite 10', page_start: 296, page_end: 310, test_count: 3, question_count: 35 },
    ]
  },

  // --- BİYOLOJİ ---
  {
    title: 'Palme AYT Biyoloji Soru Bankası',
    publisher: 'Palme',
    subject: 'Biyoloji',
    grade_level: 'yks',
    total_pages: 290,
    topics: [
      { id: 'bt-pal-bio-01', topic_name: 'Sinir Sistemi ve Nöron İletimi', unit_name: 'İnsan Fizyolojisi', page_start: 1, page_end: 36, test_count: 6, question_count: 70 },
      { id: 'bt-pal-bio-02', topic_name: 'Duyu Organları (Göz, Kulak, Deri, Burun, Dil)', unit_name: 'İnsan Fizyolojisi', page_start: 37, page_end: 68, test_count: 6, question_count: 65 },
      { id: 'bt-pal-bio-03', topic_name: 'Endokrin Sistem ve Hormonlar', unit_name: 'İnsan Fizyolojisi', page_start: 69, page_end: 100, test_count: 6, question_count: 65 },
      { id: 'bt-pal-bio-04', topic_name: 'Destek ve Hareket Sistemi (Kemik, Kas Kasılması)', unit_name: 'İnsan Fizyolojisi', page_start: 101, page_end: 130, test_count: 6, question_count: 65 },
      { id: 'bt-pal-bio-05', topic_name: 'Sindirim Sistemi ve Enzimler', unit_name: 'İnsan Fizyolojisi', page_start: 131, page_end: 158, test_count: 5, question_count: 55 },
      { id: 'bt-pal-bio-06', topic_name: 'Dolaşım ve Bağışıklık Sistemi', unit_name: 'İnsan Fizyolojisi', page_start: 159, page_end: 192, test_count: 7, question_count: 75 },
      { id: 'bt-pal-bio-07', topic_name: 'Solunum ve Gaz Taşınması', unit_name: 'İnsan Fizyolojisi', page_start: 193, page_end: 220, test_count: 5, question_count: 55 },
      { id: 'bt-pal-bio-08', topic_name: 'Boşaltım (Üriner) Sistemi & Nefron Mekanizması', unit_name: 'İnsan Fizyolojisi', page_start: 221, page_end: 246, test_count: 5, question_count: 55 },
      { id: 'bt-pal-bio-09', topic_name: 'Nükleik Asitler, DNA Replikasyonu & Protein Sentezi', unit_name: 'Genden Proteine', page_start: 247, page_end: 270, test_count: 5, question_count: 50 },
      { id: 'bt-pal-bio-10', topic_name: 'Fotosentez, Kemosentez ve Hücresel Solunum', unit_name: 'Enerji Dönüşümleri', page_start: 271, page_end: 290, test_count: 4, question_count: 45 },
    ]
  },

  // --- TÜRKÇE & PARAGRAF ---
  {
    title: 'Limit Paragraf Soru Bankası',
    publisher: 'Limit',
    subject: 'Türkçe',
    grade_level: 'yks',
    total_pages: 260,
    topics: [
      { id: 'bt-lim-tur-01', topic_name: 'Sözcükte ve Cümlede Anlam Taktikleri', unit_name: 'Bölüm 1', page_start: 1, page_end: 40, test_count: 8, question_count: 85 },
      { id: 'bt-lim-tur-02', topic_name: 'Paragrafta Konu ve Ana Düşünce', unit_name: 'Bölüm 2', page_start: 41, page_end: 92, test_count: 10, question_count: 110 },
      { id: 'bt-lim-tur-03', topic_name: 'Paragrafta Yardımcı Düşünceler & Olumsuz Soru Kökleri', unit_name: 'Bölüm 3', page_start: 93, page_end: 148, test_count: 12, question_count: 130 },
      { id: 'bt-lim-tur-04', topic_name: 'Paragrafın Yapısı (İkiye Bölme, Akış Bozma, Cümle Yerleştirme)', unit_name: 'Bölüm 4', page_start: 149, page_end: 198, test_count: 10, question_count: 110 },
      { id: 'bt-lim-tur-05', topic_name: 'Anlatım Teknikleri ve Düşünceyi Geliştirme Yolları', unit_name: 'Bölüm 5', page_start: 199, page_end: 230, test_count: 6, question_count: 70 },
      { id: 'bt-lim-tur-06', topic_name: 'Kronometre Paragraf Deneme Kampları', unit_name: 'Bölüm 6', page_start: 231, page_end: 260, test_count: 6, question_count: 120 },
    ]
  },

  // --- TÜRK DİLİ VE EDEBİYATI ---
  {
    title: 'Limit AYT Türk Dili ve Edebiyatı Soru Bankası',
    publisher: 'Limit',
    subject: 'Türk Dili ve Edebiyatı',
    grade_level: 'yks',
    total_pages: 350,
    topics: [
      { id: 'bt-lim-edb-01', topic_name: 'Edebi Akımlar (Klasisizm, Romantizm, Realizm, Sembolizm)', unit_name: 'Giriş & Akımlar', page_start: 1, page_end: 28, test_count: 5, question_count: 50 },
      { id: 'bt-lim-edb-02', topic_name: 'Şiir Bilgisi, Nazım Biçimleri & Edebi Sanatlar', unit_name: 'Şiir Bilgisi', page_start: 29, page_end: 72, test_count: 8, question_count: 90 },
      { id: 'bt-lim-edb-03', topic_name: 'İslamiyet Öncesi ve Geçiş Dönemi Türk Edebiyatı', unit_name: 'Eski Türk Edebiyatı', page_start: 73, page_end: 104, test_count: 6, question_count: 65 },
      { id: 'bt-lim-edb-04', topic_name: 'Halk Edebiyatı (Anonim, Âşık, Tekke-Tasavvuf)', unit_name: 'Halk Edebiyatı', page_start: 105, page_end: 144, test_count: 7, question_count: 80 },
      { id: 'bt-lim-edb-05', topic_name: 'Divan Edebiyatı (Nazım Biçimleri, Nesir ve Temsilciler)', unit_name: 'Divan Edebiyatı', page_start: 145, page_end: 196, test_count: 9, question_count: 100 },
      { id: 'bt-lim-edb-06', topic_name: 'Tanzimat Dönemi Türk Edebiyatı (1. ve 2. Dönem)', unit_name: 'Tanzimat', page_start: 197, page_end: 236, test_count: 7, question_count: 80 },
      { id: 'bt-lim-edb-07', topic_name: 'Servet-i Fünûn ve Fecr-i Âti Edebiyatı', unit_name: 'Servet-i Fünun', page_start: 237, page_end: 268, test_count: 6, question_count: 70 },
      { id: 'bt-lim-edb-08', topic_name: 'Millî Edebiyat Dönemi ve Sanatçıları', unit_name: 'Milli Edebiyat', page_start: 269, page_end: 298, test_count: 6, question_count: 70 },
      { id: 'bt-lim-edb-09', topic_name: 'Cumhuriyet Dönemi Türk Şiiri (Toplumcu, Garip, İkinci Yeni)', unit_name: 'Cumhuriyet Şiiri', page_start: 299, page_end: 326, test_count: 6, question_count: 70 },
      { id: 'bt-lim-edb-10', topic_name: 'Cumhuriyet Dönemi Türk Romanı, Hikâyesi ve Tiyatrosu', unit_name: 'Cumhuriyet Nesri', page_start: 327, page_end: 350, test_count: 5, question_count: 60 },
    ]
  },

  // --- LGS 8. SINIF ---
  {
    title: 'Nitelik LGS Süper 8 Matematik',
    publisher: 'Nitelik',
    subject: 'Matematik',
    grade_level: 'lgs',
    total_pages: 240,
    topics: [
      { id: 'bt-nit-lgs-01', topic_name: 'Çarpanlar ve Katlar / EBOB - EKOK', unit_name: '1. Ünite', page_start: 1, page_end: 40, test_count: 6, question_count: 60 },
      { id: 'bt-nit-lgs-02', topic_name: 'Üslü İfadeler ve Bilimsel Gösterim', unit_name: '1. Ünite', page_start: 41, page_end: 78, test_count: 6, question_count: 60 },
      { id: 'bt-nit-lgs-03', topic_name: 'Kareköklü İfadeler ve Gerçek Sayılar', unit_name: '2. Ünite', page_start: 79, page_end: 120, test_count: 7, question_count: 70 },
      { id: 'bt-nit-lgs-04', topic_name: 'Veri Analizi ve Basit Olayların Olasılığı', unit_name: '2. Ünite', page_start: 121, page_end: 156, test_count: 6, question_count: 60 },
      { id: 'bt-nit-lgs-05', topic_name: 'Cebirsel İfadeler ve Özdeşlikler', unit_name: '3. Ünite', page_start: 157, page_end: 192, test_count: 6, question_count: 60 },
      { id: 'bt-nit-lgs-06', topic_name: 'Doğrusal Denklemler, Eğim ve Grafikler', unit_name: '4. Ünite', page_start: 193, page_end: 224, test_count: 5, question_count: 50 },
      { id: 'bt-nit-lgs-07', topic_name: 'Eşitsizlikler ve Üçgenler', unit_name: '5. Ünite', page_start: 225, page_end: 240, test_count: 3, question_count: 30 },
    ]
  }
];

// Standard curriculum topics by subject used to auto-generate book table of contents
export const STANDARD_CURRICULUM_CATALOG: Record<string, { topic: string; unit: string; weight: number }[]> = {
  Matematik: [
    { topic: 'Temel Kavramlar & Sayı Basamakları', unit: 'Temel Sayılar', weight: 1.2 },
    { topic: 'Bölme, Bölünebilme & EBOB-EKOK', unit: 'Temel Sayılar', weight: 1.0 },
    { topic: 'Rasyonel Sayılar & Basit Eşitsizlikler', unit: 'Cebirsel Temel', weight: 1.0 },
    { topic: 'Mutlak Değer & Özellikleri', unit: 'Cebirsel Temel', weight: 0.9 },
    { topic: 'Üslü ve Köklü İfadeler', unit: 'Cebirsel Temel', weight: 1.3 },
    { topic: 'Çarpanlara Ayırma & Özdeşlikler', unit: 'Cebir', weight: 1.1 },
    { topic: 'Oran-Orantı & Denklem Çözme', unit: 'Problemler', weight: 0.9 },
    { topic: 'Sayı, Kesir & Yaş Problemleri', unit: 'Problemler', weight: 1.5 },
    { topic: 'Yüzde, Kâr-Zarar, Karışım & Hız Problemleri', unit: 'Problemler', weight: 1.5 },
    { topic: 'Mantık & Kümeler', unit: 'Kümeler', weight: 0.8 },
    { topic: 'Fonksiyonlar ve Fonksiyon Grafikleri', unit: 'Fonksiyonlar', weight: 1.4 },
    { topic: 'Polinomlar & 2. Dereceden Denklemler', unit: 'İleri Cebir', weight: 1.2 },
    { topic: 'Trigonometri I & II', unit: 'Trigonometri', weight: 1.6 },
    { topic: 'Logaritma & Diziler', unit: 'Özel Fonksiyonlar', weight: 1.2 },
    { topic: 'Limit ve Süreklilik', unit: 'Analiz', weight: 1.0 },
    { topic: 'Türev ve Geometrik Yorumu', unit: 'Analiz', weight: 1.6 },
    { topic: 'İntegral ve Alan Hesabı', unit: 'Analiz', weight: 1.6 },
    { topic: 'Permütasyon, Kombinasyon & Olasılık', unit: 'Sayma & Olasılık', weight: 1.1 },
  ],
  Geometri: [
    { topic: 'Doğruda ve Üçgende Açılar', unit: 'Açılar', weight: 1.0 },
    { topic: 'Özel Üçgenler (Dik, İkizkenar, Eşkenar)', unit: 'Üçgenler', weight: 1.4 },
    { topic: 'Üçgende Açıortay ve Kenarortay Bağıntıları', unit: 'Üçgenler', weight: 1.1 },
    { topic: 'Üçgende Benzerlik ve Alan', unit: 'Üçgenler', weight: 1.5 },
    { topic: 'Çokgenler ve Dörtgenler', unit: 'Dörtgenler', weight: 1.2 },
    { topic: 'Paralelkenar, Eşkenar Dörtgen & Dikdörtgen', unit: 'Özel Dörtgenler', weight: 1.3 },
    { topic: 'Kare, Yamuk ve Deltoid', unit: 'Özel Dörtgenler', weight: 1.3 },
    { topic: 'Çemberde Açılar ve Uzunluk', unit: 'Çember & Daire', weight: 1.4 },
    { topic: 'Dairede Alan ve Çevre Hesabı', unit: 'Çember & Daire', weight: 1.1 },
    { topic: 'Noktanın ve Doğrunun Analitik İncelenmesi', unit: 'Analitik Geometri', weight: 1.5 },
    { topic: 'Çemberin Analitik İncelenmesi', unit: 'Analitik Geometri', weight: 1.1 },
    { topic: 'Katı Cisimler (Prizma, Piramit, Koni, Küre)', unit: 'Uzay Geometri', weight: 1.3 },
  ],
  Fizik: [
    { topic: 'Fizik Bilimine Giriş & Madde ve Özellikleri', unit: 'Giriş', weight: 0.8 },
    { topic: 'Vektörler ve Bağıl Hareket', unit: 'Kuvvet ve Hareket', weight: 1.1 },
    { topic: 'Newton\'ın Hareket Yasaları & Sürtünme', unit: 'Kuvvet ve Hareket', weight: 1.3 },
    { topic: 'Bir ve İki Boyutta Sabit İvmeli Hareket (Atışlar)', unit: 'Kuvvet ve Hareket', weight: 1.4 },
    { topic: 'İş, Güç ve Mekanik Enerji', unit: 'Enerji', weight: 1.2 },
    { topic: 'İtme ve Çizgisel Momentum Korunumu', unit: 'Momentum', weight: 1.2 },
    { topic: 'Tork, Denge ve Kütle Merkezi', unit: 'Statik', weight: 1.2 },
    { topic: 'Basit Makineler & Verim', unit: 'Mekanik', weight: 0.9 },
    { topic: 'Elektrik Akımı, Devreler & Manyetizma', unit: 'Elektromanyetizma', weight: 1.5 },
    { topic: 'Elektrostatik & Elektriksel Potansiyel', unit: 'Elektrostatik', weight: 1.3 },
    { topic: 'Manyetik Alan, Manyetik Kuvvet & İndüksiyon', unit: 'Manyetizma', weight: 1.4 },
    { topic: 'Basit Harmonik Hareket & Düzgün Çembersel Hareket', unit: 'Periyodik Hareketler', weight: 1.4 },
    { topic: 'Dalga Mekaniği (Kırınım, Girişim, Doppler)', unit: 'Dalgalar', weight: 1.2 },
    { topic: 'Atom Fiziğine Giriş ve Radyoaktivite', unit: 'Modern Fizik', weight: 1.1 },
    { topic: 'Modern Fizik ve Teknolojideki Uygulamaları', unit: 'Modern Fizik', weight: 1.1 },
  ],
  Kimya: [
    { topic: 'Kimya Bilimi & Periyodik Sistem', unit: 'Temel Kimya', weight: 1.0 },
    { topic: 'Kimyasal Türler Arası Etkileşimler', unit: 'Bağlar', weight: 1.2 },
    { topic: 'Maddenin Halleri & Karışımlar', unit: 'Maddenin Halleri', weight: 1.1 },
    { topic: 'Kimyasal Hesaplamalar ve Mol Kavramı', unit: 'Hesaplamalar', weight: 1.4 },
    { topic: 'Modern Atom Teorisi & Kuantum Sayıları', unit: 'Atom', weight: 1.2 },
    { topic: 'Gazlar ve Gaz Karışımları', unit: 'Gazlar', weight: 1.3 },
    { topic: 'Sıvı Çözeltiler ve Koligatif Özellikler', unit: 'Çözeltiler', weight: 1.3 },
    { topic: 'Kimyasal Tepkimelerde Enerji (Entalpi)', unit: 'Termodinamik', weight: 1.2 },
    { topic: 'Kimyasal Tepkimelerde Hız', unit: 'Kinetik', weight: 1.1 },
    { topic: 'Kimyasal Denge & Le Chatelier', unit: 'Denge', weight: 1.4 },
    { topic: 'Sulu Çözelti Dengeleri (Asit-Baz Titrasyonu & pH)', unit: 'Denge', weight: 1.5 },
    { topic: 'Çözünürlük Dengesi (KÇÇ)', unit: 'Denge', weight: 1.1 },
    { topic: 'Kimya ve Elektrik (Piller & Elektroliz)', unit: 'Elektrokimya', weight: 1.4 },
    { topic: 'Karbon Kimyasına Giriş & Organik Kimya', unit: 'Organik Kimya', weight: 1.6 },
  ],
  Biyoloji: [
    { topic: 'Yaşam Bilimi Biyoloji & Temel Bileşikler', unit: 'Hücre', weight: 1.0 },
    { topic: 'Hücre Yapısı, Organeller & Madde Geçişleri', unit: 'Hücre', weight: 1.2 },
    { topic: 'Hücre Bölünmeleri (Mitoz - Mayoz)', unit: 'Bölünmeler', weight: 1.1 },
    { topic: 'Kalıtım ve Genetik Çaprazlamalar', unit: 'Kalıtım', weight: 1.4 },
    { topic: 'Sinir Sistemi ve Duyu Organları', unit: 'Fizyoloji', weight: 1.4 },
    { topic: 'Endokrin Sistem ve Hormonlar', unit: 'Fizyoloji', weight: 1.2 },
    { topic: 'Destek ve Hareket Sistemi', unit: 'Fizyoloji', weight: 1.1 },
    { topic: 'Sindirim, Dolaşım ve Bağışıklık Sistemi', unit: 'Fizyoloji', weight: 1.6 },
    { topic: 'Solunum ve Boşaltım Sistemi', unit: 'Fizyoloji', weight: 1.3 },
    { topic: 'Genden Proteine (DNA, RNA, Protein Sentezi)', unit: 'Genetik', weight: 1.4 },
    { topic: 'Fotosentez, Kemosentez & Hücresel Solunum', unit: 'Enerji Dönüşümleri', weight: 1.5 },
    { topic: 'Bitki Biyolojisi (Doku, Organ, İletim, Üreme)', unit: 'Bitki', weight: 1.4 },
    { topic: 'Ekosistem Ekolojisi ve Çevre', unit: 'Ekoloji', weight: 1.0 },
  ],
  Türkçe: [
    { topic: 'Sözcükte ve Söz Öbeklerinde Anlam', unit: 'Anlam Bilgisi', weight: 1.1 },
    { topic: 'Cümlede Anlam ve Cümle Yorumu', unit: 'Anlam Bilgisi', weight: 1.2 },
    { topic: 'Paragrafta Konu, Ana Düşünce & Yardımcı Fikirler', unit: 'Paragraf', weight: 2.0 },
    { topic: 'Paragrafın Yapısı (İkiye Bölme, Akış Bozma)', unit: 'Paragraf', weight: 1.8 },
    { topic: 'Anlatım Teknikleri ve Düşünceyi Geliştirme Yolları', unit: 'Paragraf', weight: 1.2 },
    { topic: 'Ses Bilgisi Kuralları', unit: 'Dil Bilgisi', weight: 0.9 },
    { topic: 'Yazım Kuralları ve Noktalama İşaretleri', unit: 'Dil Bilgisi', weight: 1.4 },
    { topic: 'Sözcükte Yapı ve Ekler', unit: 'Dil Bilgisi', weight: 1.1 },
    { topic: 'İsim, Sıfat, Zamir, Zarf, Edat, Bağlaç', unit: 'Sözcük Türleri', weight: 1.4 },
    { topic: 'Fiiller, Ek Fiil & Fiilimsiler', unit: 'Fiiller', weight: 1.3 },
    { topic: 'Cümlenin Ögeleri & Cümle Türleri', unit: 'Cümle Bilgisi', weight: 1.3 },
    { topic: 'Anlatım Bozuklukları', unit: 'Dil Bilgisi', weight: 0.8 },
  ],
  Tarih: [
    { topic: 'Tarih ve Zaman / İlk Çağ Uygarlıkları', unit: 'İlk Dönemler', weight: 1.0 },
    { topic: 'İlk ve Orta Çağlarda Türk Dünyası', unit: 'Türk Tarihi', weight: 1.2 },
    { topic: 'İslam Medeniyetinin Doğuşu ve İlk İslam Devletleri', unit: 'İslam Tarihi', weight: 1.2 },
    { topic: 'Türklerin İslamiyeti Kabulü ve İlk Türk-İslam Devletleri', unit: 'Türk-İslam', weight: 1.3 },
    { topic: 'Beylikten Devlete Osmanlı Siyaseti (Kuruluş & Yükselme)', unit: 'Osmanlı Tarihi', weight: 1.6 },
    { topic: 'Değişim Çağında Avrupa ve Osmanlı', unit: 'Osmanlı Tarihi', weight: 1.2 },
    { topic: '20. Yüzyıl Başlarında Osmanlı ve I. Dünya Savaşı', unit: 'Milli Mücadele', weight: 1.5 },
    { topic: 'Milli Mücadele (Kongreler & Cepheler)', unit: 'Milli Mücadele', weight: 1.8 },
    { topic: 'Atatürkçülük ve Türk İnkılabı', unit: 'Cumhuriyet Dönemi', weight: 1.6 },
    { topic: 'İki Savaş Arasındaki Dönemde Dünya ve Türkiye', unit: 'Çağdaş Türk ve Dünya', weight: 1.2 },
  ],
  Coğrafya: [
    { topic: 'Doğa ve İnsan / Harita Bilgisi & Projeksiyonlar', unit: 'Fiziki Coğrafya', weight: 1.2 },
    { topic: 'Dünya\'nın Şekli ve Hareketleri / Yerel Saat', unit: 'Fiziki Coğrafya', weight: 1.4 },
    { topic: 'İklim Bilgisi (Sıcaklık, Basınç, Rüzgarlar, Nem & Yağış)', unit: 'İklim', weight: 1.8 },
    { topic: 'Türkiye\'nin İklimi ve Bitki Örtüsü', unit: 'Türkiye Coğrafyası', weight: 1.3 },
    { topic: 'İç ve Dış Kuvvetler (Yer Şekillerinin Oluşumu)', unit: 'Jeomorfoloji', weight: 1.6 },
    { topic: 'Nüfus, Yerleşme ve Göçler', unit: 'Beşeri Coğrafya', weight: 1.5 },
    { topic: 'Ekonomik Faaliyetler, Ulaşım ve Ticaret', unit: 'Ekonomik Coğrafya', weight: 1.3 },
    { topic: 'Bölgeler ve Ülkeler / Çevre ve Toplum', unit: 'Bölgesel Coğrafya', weight: 1.1 },
    { topic: 'Türkiye\'nin Jeopolitik Konumu & Doğal Afetler', unit: 'Türkiye & Afetler', weight: 1.2 },
  ],
  'Türk Dili ve Edebiyatı': [
    { topic: 'Edebi Akımlar (Klasisizm, Romantizm, Realizm, Sembolizm)', unit: 'Giriş', weight: 1.0 },
    { topic: 'Şiir Bilgisi, Nazım Biçimleri & Edebi Sanatlar', unit: 'Şiir', weight: 1.6 },
    { topic: 'İslamiyet Öncesi ve Geçiş Dönemi Türk Edebiyatı', unit: 'Eski Türk Edebiyatı', weight: 1.2 },
    { topic: 'Halk Edebiyatı (Anonim, Âşık, Tekke-Tasavvuf)', unit: 'Halk Edebiyatı', weight: 1.5 },
    { topic: 'Divan Edebiyatı (Nazım Biçimleri, Nesir ve Temsilciler)', unit: 'Divan Edebiyatı', weight: 1.8 },
    { topic: 'Tanzimat Dönemi Türk Edebiyatı (1. ve 2. Dönem)', unit: 'Tanzimat', weight: 1.4 },
    { topic: 'Servet-i Fünûn ve Fecr-i Âti Edebiyatı', unit: 'Servet-i Fünun', weight: 1.3 },
    { topic: 'Millî Edebiyat Dönemi ve Sanatçıları', unit: 'Milli Edebiyat', weight: 1.4 },
    { topic: 'Cumhuriyet Dönemi Türk Şiiri (Saf Şiir, Garip, İkinci Yeni, Toplumcu)', unit: 'Cumhuriyet Şiiri', weight: 1.8 },
    { topic: 'Cumhuriyet Dönemi Türk Romanı ve Hikâyesi', unit: 'Cumhuriyet Romanı', weight: 1.8 },
    { topic: 'Cumhuriyet Dönemi Tiyatrosu ve Öğretici Metinler', unit: 'Tiyatro & Nesir', weight: 1.2 },
  ],
  'Fen Bilimleri': [
    { topic: 'Mevsimler ve İklim / İklim ve Hava Hareketleri', unit: '1. Ünite', weight: 1.2 },
    { topic: 'DNA ve Genetik Kod / Kalıtım & Biyoteknoloji', unit: '2. Ünite', weight: 1.6 },
    { topic: 'Basınç (Katı, Sıvı, Gaz Basıncı ve Uygulamaları)', unit: '3. Ünite', weight: 1.5 },
    { topic: 'Madde ve Endüstri (Periyodik Sistem, Asit-Baz)', unit: '4. Ünite', weight: 1.6 },
    { topic: 'Basit Makineler (Kaldıraç, Makara, Eğik Düzlem)', unit: '5. Ünite', weight: 1.4 },
    { topic: 'Enerji Dönüşümleri ve Çevre Bilimi (Besin Zinciri)', unit: '6. Ünite', weight: 1.4 },
    { topic: 'Elektrik Yükleri ve Elektrik Enerjisi', unit: '7. Ünite', weight: 1.3 },
  ],
  'T.C. İnkılap Tarihi': [
    { topic: 'Bir Kahraman Doğuyor (Mustafa Kemal’in Hayatı)', unit: '1. Ünite', weight: 1.0 },
    { topic: 'Milli Uyanış: Bağımsızlık Yolunda Atılan Adımlar', unit: '2. Ünite', weight: 1.5 },
    { topic: 'Milli Bir Destan: Ya İstiklal Ya Ölüm! (Cepheler)', unit: '3. Ünite', weight: 1.8 },
    { topic: 'Atatürkçülük ve Çağdaşlaşan Türkiye (İnkılaplar)', unit: '4. Ünite', weight: 1.6 },
    { topic: 'Demokratikleşme Çabaları ve Dış Politika', unit: '5. Ünite', weight: 1.2 },
  ],
  'Vatandaşlık & Anayasa': [
    { topic: 'Temel Hukuk Kavramları (Hukukun Dalları ve Haklar)', unit: 'Hukuk', weight: 1.2 },
    { topic: 'Devlet Biçimleri ve Türk Anayasa Tarihi', unit: 'Anayasa', weight: 1.4 },
    { topic: '1982 Anayasası Temel İlkeleri ve Haklar', unit: 'Anayasa', weight: 1.4 },
    { topic: 'Yasama Organı (TBMM ve Kanun Yapımı)', unit: 'Yasama', weight: 1.5 },
    { topic: 'Yürütme Organı (Cumhurbaşkanı ve Bakanlıklar)', unit: 'Yürütme', weight: 1.5 },
    { topic: 'Yargı Organları ve Mahkemeler', unit: 'Yargı', weight: 1.2 },
    { topic: 'İdare Hukuku ve Türkiye’nin İdari Yapısı', unit: 'İdare', weight: 1.6 },
  ]
};

/**
 * Smart Topic Generator:
 * Takes a book title, publisher, subject, grade level, and total page count,
 * and automatically returns the rich chapter & topic contents with exact page intervals!
 */
export function getTopicsForBook(
  bookTitle: string,
  publisher: string,
  subject: string,
  gradeLevel: GradeLevel = 'yks',
  totalPages: number = 300
): BookTopic[] {
  const normTitle = (bookTitle || '').toLowerCase().trim();
  const normSubject = (subject || 'Matematik').trim();

  // 1. Try exact or fuzzy match in curated POPULAR_PREP_BOOKS
  const matchedBook = POPULAR_PREP_BOOKS.find(b => {
    const bTitleNorm = b.title.toLowerCase();
    return normTitle.includes(bTitleNorm) || bTitleNorm.includes(normTitle);
  });

  if (matchedBook && matchedBook.topics && matchedBook.topics.length > 0) {
    // Clone and scale page intervals if totalPages is different
    const ratio = totalPages && matchedBook.total_pages ? totalPages / matchedBook.total_pages : 1;
    return matchedBook.topics.map((t, index) => ({
      ...t,
      id: `bt-gen-${Date.now()}-${index}`,
      page_start: Math.max(1, Math.round(t.page_start * ratio)),
      page_end: Math.min(totalPages, Math.round(t.page_end * ratio)),
      question_count: t.question_count ? Math.round(t.question_count * (ratio > 1.3 || ratio < 0.7 ? ratio : 1)) : 40,
    }));
  }

  // 2. Fallback: Generate structured topics from Standard Curriculum Catalog
  const subjectTopics = STANDARD_CURRICULUM_CATALOG[normSubject] || STANDARD_CURRICULUM_CATALOG['Matematik'];
  const totalWeight = subjectTopics.reduce((acc, curr) => acc + curr.weight, 0);

  const safeTotalPages = Math.max(50, totalPages || 280);
  let runningPage = 1;

  const generatedTopics: BookTopic[] = subjectTopics.map((item, index) => {
    const topicPageSpan = Math.max(8, Math.round((item.weight / totalWeight) * safeTotalPages));
    const startPage = runningPage;
    const endPage = Math.min(safeTotalPages, runningPage + topicPageSpan - 1);
    runningPage = endPage + 1;

    const estimatedTests = Math.max(2, Math.round(topicPageSpan / 4));
    const estimatedQuestions = estimatedTests * 12;

    return {
      id: `bt-gen-${Date.now()}-${index}`,
      topic_name: item.topic,
      unit_name: item.unit,
      page_start: startPage,
      page_end: Math.max(startPage, endPage),
      test_count: estimatedTests,
      question_count: estimatedQuestions,
    };
  });

  // Ensure last topic closes at safeTotalPages
  if (generatedTopics.length > 0) {
    generatedTopics[generatedTopics.length - 1].page_end = safeTotalPages;
  }

  return generatedTopics;
}
