import { GradeLevel } from '../types';

export interface SubjectTopics {
  subject: string;
  topics: string[];
}

export const GRADE_LABELS: Record<string, string> = {
  lgs: 'LGS (8. Sınıf)',
  '9': '9. Sınıf',
  '10': '10. Sınıf',
  '11': '11. Sınıf',
  '12': '12. Sınıf',
  yks: 'YKS / Mezun (TYT - AYT)',
  kpss: 'KPSS (Genel Yetenek & Kültür)',
};

export function getGradeLabel(grade: string): string {
  return GRADE_LABELS[grade?.toLowerCase()] || grade?.toUpperCase() || 'YKS';
}

export const CURRICULUM_CATALOG: Record<string, SubjectTopics[]> = {
  // ==========================================
  // 1. LGS (8. SINIF)
  // ==========================================
  lgs: [
    {
      subject: 'Türkçe',
      topics: [
        'Sözcükte ve Söz Öbeklerinde Anlam',
        'Cümlede Anlam ve Yorumlama',
        'Paragrafta Ana Düşünce ve Yardımcı Düşünceler',
        'Paragrafta Yapı ve Sözel Mantık - Muhakeme',
        'Anlatım Biçimleri ve Düşünceyi Geliştirme Yolları',
        'Fiilimsiler (İsim-Fiil, Sıfat-Fiil, Zarf-Fiil)',
        'Cümlenin Ögeleri (Yüklem, Özne, Nesne, Tümleçler)',
        'Fiilde Çatı (Öznesine ve Nesnesine Göre Fiiller)',
        'Cümle Türleri (Anlamına, Yüklemin Türüne ve Yapısına Göre)',
        'Yazım Kuralları ve Noktalama İşaretleri',
        'Metin Türleri ve Söz Sanatları',
        'Anlatım Bozuklukları',
      ]
    },
    {
      subject: 'Matematik',
      topics: [
        'Çarpanlar ve Katlar / EBOB - EKOK Problemleri',
        'Üslü İfadeler ve Bilimsel Gösterim',
        'Kareköklü İfadeler ve Gerçek Sayılar',
        'Veri Analizi (Çizgi, Sütun ve Daire Grafiği)',
        'Basit Olayların Olma Olasılığı',
        'Cebirsel İfadeler ve Özdeşlikler',
        'Doğrusal Denklemler, Koordinat Sistemi ve Eğim',
        'Birinci Dereceden Bir Bilinmeyenli Eşitsizlikler',
        'Üçgenler (Kenarortay, Açıortay, Yükseklik, Pisagor Teoremi)',
        'Eşlik ve Benzerlik / Benzerlik Oranı',
        'Dönüşüm Geometrisi (Öteleme, Yansıma, Dönme)',
        'Geometrik Cisimler (Prizmalar, Silindir, Piramit, Koni)',
      ]
    },
    {
      subject: 'Fen Bilimleri',
      topics: [
        'Mevsimlerin Oluşumu ve İklim / Hava Olayları',
        'DNA ve Genetik Kod / Nükleotid Dizilimleri',
        'Kalıtım ve Çaprazlamalar (Mendel İlkeleri)',
        'Mutasyon, Modifikasyon, Adaptasyon ve Biyoteknoloji',
        'Basınç (Katı, Durgun Sıvı ve Gaz Basıncı)',
        'Periyodik Sistem ve Elementlerin Sınıflandırılması',
        'Fiziksel ve Kimyasal Değişimler / Kimyasal Tepkimeler',
        'Asitler, Bazlar ve Tuzlar / pH Kavramı',
        'Maddenin Isı ile Etkileşimi ve Hal Değişimleri',
        'Basit Makineler (Kaldıraç, Makara, Palanga, Eğik Düzlem, Çıkrık)',
        'Besin Zinciri ve Enerji Akışı / Fotosentez ve Solunum',
        'Madde Döngüleri ve Sürdürülebilir Kalkınma',
        'Elektrik Yükleri ve Elektrik Enerjisi Dönüşümü',
      ]
    },
    {
      subject: 'T.C. İnkılap Tarihi',
      topics: [
        'Bir Kahraman Doğuyor (Mustafa Kemal’in Hayatı ve Fikir Dünyası)',
        'Milli Uyanış: Bağımsızlık Yolunda Atılan Adımlar (I. Dünya Savaşı ve Mondros)',
        'Milli Bir Destan: Ya İstiklal Ya Ölüm! (Kurtuluş Savaşı Cepheleri)',
        'Atatürkçülük ve Çağdaşlaşan Türkiye (Siyasi, Hukuki, Sosyal İnkılaplar)',
        'Demokratikleşme Çabaları ve Çok Partili Hayata Geçiş',
        'Atatürk Dönemi Türk Dış Politikası (Lozan, Hatay, Boğazlar)',
        'Atatürk’ün Ölümü ve Sonrası / II. Dünya Savaşı’nın Etkileri',
      ]
    },
    {
      subject: 'Din Kültürü',
      topics: [
        'Kader ve Kaza İnancı / İnsanın İradesi ve Kader',
        'Zekat, Sadaka ve İnfak İbadeti',
        'Din ve Hayat (Dinin Temel Gayesi ve Can, Mal, Akıl Emniyeti)',
        'Hz. Muhammed’in (s.a.v.) Örnekliği ve İstişareye Verdiği Önem',
        'Kur’an-ı Kerim ve Özellikleri / Ayet ve Sureler',
      ]
    },
    {
      subject: 'İngilizce',
      topics: [
        'Unit 1: Friendship & Personal Qualities',
        'Unit 2: Teen Life & Daily Routines',
        'Unit 3: In The Kitchen & Cooking Processes',
        'Unit 4: On The Phone & Communication Ways',
        'Unit 5: The Internet & Online Habits',
        'Unit 6: Adventures & Extreme Sports',
        'Unit 7: Tourism & Vacation Experiences',
        'Unit 8: Chores & Household Responsibilities',
        'Unit 9: Science & Inventions',
        'Unit 10: Natural Forces & Disasters',
      ]
    }
  ],

  // ==========================================
  // 2. 9. SINIF
  // ==========================================
  '9': [
    {
      subject: 'Türk Dili ve Edebiyatı',
      topics: [
        'Edebiyatın Tanımı, Güzel Sanatlar İçindeki Yeri ve Bilimlerle İlişkisi',
        'İletişim Unsurları, Dilin İşlevleri ve Metinlerin Sınıflandırılması',
        'Hikâye (Olay ve Durum Hikâyesi) & İsimler (Adlar)',
        'Şiir Bilgisi (Nazım Birimi, Ölçü, Uyak, Redif, Söz Sanatları) & Sıfatlar',
        'Masal ve Fabl Türü & Zamirler (Adıllar)',
        'Roman Türü, Yapı Unsurları ve Anlatıcı Bakış Açıları & Zarflar',
        'Tiyatro Türü (Trajedi, Komedi, Dram) & Edat, Bağlaç, Ünlem',
        'Biyografi, Otobiyografi, Monografi, Portre & Fiiller (Eylemler)',
        'Mektup, E-posta, Günlük (Günce), Blog & Fiilde Çatı',
      ]
    },
    {
      subject: 'Matematik',
      topics: [
        'Mantık (Önermeler, Bileşik Önermeler, Koşullu Önerme, Açık Önermeler)',
        'Kümeler (Küme Kavramı, Kümelerde İşlemler, Kartezyen Çarpım)',
        'Sayı Kümeleri, Bölünebilme Kuralları, EBOB - EKOK',
        'Birinci Dereceden Bir Bilinmeyenli Denklem ve Eşitsizlikler',
        'Mutlak Değer Kavramı ve Mutlak Değerli Eşitsizlikler',
        'Üslü İfadeler ve Denklemler',
        'Köklü İfadeler ve Denklemler',
        'Oran - Orantı ve Problemler (Sayı, Kesir, Yaş, Yüzde, Hız, Karışım)',
        'Üçgenlerde Temel Kavramlar ve Açılar',
        'Üçgenlerde Eşlik ve Benzerlik',
        'Üçgende Açıortay, Kenarortay ve Yükseklik Bağıntıları',
        'Dik Üçgen, Pisagor - Öklid Bağıntıları ve Trigonometriye Giriş',
        'Üçgenin Alanı ve Alan Parçalama',
        'Veri (Merkezi Eğilim ve Yayılım Ölçüleri, Grafikler)',
      ]
    },
    {
      subject: 'Fizik',
      topics: [
        'Fizik Bilimine Giriş ve Fiziğin Alt Dalları',
        'Madde ve Özellikleri (Kütle, Hacim, Özkütle, Dayanıklılık)',
        'Adezyon, Kohezyon, Yüzey Gerilimi ve Kılcallık Olayı',
        'Hareket ve Kuvvet (Konum, Hız, İvme, Düzgün Doğrusal Hareket)',
        'Newton’ın Hareket Yasaları ve Sürtünme Kuvveti',
        'İş, Güç, Mekanik Enerji ve Enerjinin Korunumu',
        'Isı, Sıcaklık, Termometreler ve Özgül Isı',
        'Hal Değişimi, Isıl Denge ve Genleşme',
        'Elektrostatik (Elektrik Yükleri, Coulomb Yasası, Elektroskop)',
      ]
    },
    {
      subject: 'Kimya',
      topics: [
        'Kimya Bilimi (Simyadan Kimyaya, Kimyanın Alt Disiplinleri)',
        'Kimya Laboratuvarında Güvenlik ve Sembolik Dil',
        'Atom Modelleri (Dalton, Thomson, Rutherford, Bohr)',
        'Atomun Yapısı (Proton, Nötron, Elektron, İzotop, İzoelektronik)',
        'Periyodik Sistem ve Periyodik Özelliklerin Değişimi',
        'Kimyasal Türler Arası Etkileşimler (İyonik, Kovalent, Metalik Bağ)',
        'Zayıf Etkileşimler (Van der Waals ve Hidrojen Bağı)',
        'Maddenin Halleri (Katı Türleri, Sıvılarda Buhar Basıncı, Viskozite)',
        'Gazlar ve Plazma Hali',
        'Çevre Kimyası ve Su Tasarrufu',
      ]
    },
    {
      subject: 'Biyoloji',
      topics: [
        'Biyoloji Bilimi ve Canlıların Ortak Özellikleri',
        'İnorganik Bileşikler (Su, Mineraller, Asitler, Bazlar, Tuzlar)',
        'Organik Bileşikler (Karbonhidratlar, Yağlar, Proteinler)',
        'Enzimler, Vitaminler, Nükleik Asitler (DNA, RNA) ve ATP',
        'Hücre Teorisi, Sitoplazma ve Hücre Organelleri',
        'Hücre Zarının Yapısı ve Madde Geçişleri (Difüzyon, Osmoz, Aktif Taşıma)',
        'Canlıların Çeşitliliği ve Sınıflandırma İlkeleri',
        'Canlılar Âlemi (Bakteriler, Arkeler, Protistler, Mantarlar, Bitkiler, Hayvanlar)',
        'Virüsler ve Biyolojik Özellikleri',
      ]
    },
    {
      subject: 'Tarih',
      topics: [
        'Tarih ve Zaman / Tarih Yazıcılığı',
        'İnsanlığın İlk Dönemleri (İlk Çağ Medeniyetleri)',
        'Orta Çağ’da Dünya (Feodalizm, İmparatorluklar)',
        'İlk ve Orta Çağlarda Türk Dünyası (Kültür ve Teşkilatlanma)',
        'İslam Medeniyetinin Doğuşu ve Dört Halife Dönemi',
        'Türklerin İslamiyeti Kabulü ve İlk Türk-İslam Devletleri',
      ]
    },
    {
      subject: 'Coğrafya',
      topics: [
        'Doğa ve İnsan, Coğrafyanın Konusu ve Bölümleri',
        'Dünya’nın Şekli ve Hareketleri (Günlük ve Yıllık Hareketler)',
        'Harita Bilgisi, Ölçekler, Projeksiyonlar ve İzohipsler',
        'Coğrafi Konum (Matematik ve Özel Konum, Yerel Saat Hesapları)',
        'Atmosfer ve İklim Elemanları (Sıcaklık, Basınç, Rüzgarlar, Nem, Yağış)',
        'Büyük İklim Tipleri ve Türkiye’nin İklimi',
      ]
    }
  ],

  // ==========================================
  // 3. 10. SINIF
  // ==========================================
  '10': [
    {
      subject: 'Türk Dili ve Edebiyatı',
      topics: [
        'Türk Edebiyatının Tarihî Dönemleri ve Dilin Tarihsel Gelişimi',
        'Dede Korkut Hikâyeleri, Halk Hikâyesi, Mesnevi & Cümle Bilgisi',
        'İslamiyet Öncesi ve Geçiş Dönemi Türk Edebiyatı (Kutadgu Bilig, Divanü Lugati\'t-Türk)',
        'Halk Şiiri (Anonim, Âşık, Dini-Tasavvufi) & Divan Şiiri (Gazel, Kaside) & İsim Tamlamaları',
        'Destan ve Efsane Türü & Sıfat Tamlamaları',
        'Tanzimat ve Servet-i Fünun Dönemi Romanı & Cümlenin Ögeleri',
        'Geleneksel Türk Tiyatrosu (Karagöz, Orta Oyunu, Meddah) & Cümle Türleri',
        'Anı (Hatıra), Gezi Yazısı (Seyahatname), Haber Metni & Yazım-Noktalama',
      ]
    },
    {
      subject: 'Matematik',
      topics: [
        'Sayma Yöntemleri ve Faktöriyel Kavramı',
        'Permütasyon (Dizilim) ve Kombinasyon (Seçim)',
        'Binom Açılımı ve Özellikleri',
        'Basit ve Koşullu Olasılık Hesaplamaları',
        'Fonksiyonlar (Tanım, Değer Kümesi, Fonksiyon Grafikleri)',
        'Bileşke Fonksiyon ve Fonksiyonun Tersi',
        'Polinomlar (Tanım, Derece, Polinomlarda Dört İşlem, Kalan Bulma)',
        'Polinomların Çarpanlara Ayrılması ve Sadeleştirme',
        'İkinci Dereceden Bir Bilinmeyenli Denklemler ve Kök-Katsayı İlişkileri',
        'Karmaşık Sayılar Kavramı',
        'Çokgenler ve Özel Dörtgenler (Yamuk, Paralelkenar, Eşkenar Dörtgen)',
        'Dikdörtgen, Kare ve Deltoid Özellikleri ve Alan Hesapları',
        'Katı Cisimler (Prizmalar ve Piramitlerin Alan ve Hacimleri)',
      ]
    },
    {
      subject: 'Fizik',
      topics: [
        'Elektrik Akımı, Potansiyel Farkı ve Direnç (Ohm Kanunu)',
        'Dirençlerin Bağlanması, Devre Çözümlemeleri ve Üreteçler',
        'Elektriksel Enerji ve Güç Hesaplamaları',
        'Mıknatıs, Manyetik Alan ve Akımın Manyetik Etkisi',
        'Katı ve Durgun Sıvı Basıncı, Pascal Prensibi',
        'Gaz Basıncı, Açık Hava Basıncı ve Manometreler',
        'Sıvıların Kaldırma Kuvveti (Arşimet Prensibi)',
        'Dalgalar (Dalgaların Temel Değişkenleri, Yay Dalgaları)',
        'Su Dalgaları, Ses Dalgaları ve Deprem Dalgaları',
        'Optik (Işık Şiddeti, Aydınlanma, Gölge-Yarı Gölge)',
        'Düzlem Ayna ve Küresel Aynalar (Çukur, Tümsek Ayna)',
        'Işığın Kırılması, Tam Yansıma, Mercekler ve Prizmalar',
      ]
    },
    {
      subject: 'Kimya',
      topics: [
        'Kimyanın Temel Kanunları (Kütlenin Korunumu, Sabit Oranlar, Katlı Oranlar)',
        'Mol Kavramı ve Avogadro Sayısı Hesaplamaları',
        'Kimyasal Tepkimeler ve Denkleştirme',
        'Kimyasal Hesaplamalar ve Sınırlayıcı Bileşen Problemleri',
        'Karışımların Sınıflandırılması (Homojen, Heterojen Karışımlar)',
        'Çözünme Süreci, Kütlece ve Hacimce Yüzde Derişim, ppm',
        'Koligatif Özellikler (Kaynama Noktası Yükselmesi, Donma Noktası Alçalması)',
        'Karışımların Ayrılması (Süzme, Damıtma, Ayrımsal Damıtma, Ayırma Hunisi)',
        'Asitler ve Bazların Genel Özellikleri, İndikatörler ve pH Kavramı',
        'Asit-Baz Tepkimeleri ve Nötralleşme',
        'Tuzların Özellikleri ve Kullanım Alanları',
        'Kimya Her Yerde (Temizlik Maddeleri, Polimerler, Kozmetikler, İlaçlar)',
      ]
    },
    {
      subject: 'Biyoloji',
      topics: [
        'Hücre Bölünmesine Giriş ve Hücre Döngüsü',
        'Mitoz Bölünme ve Eşeysiz Üreme Çeşitleri',
        'Mayoz Bölünme ve Eşeyli Üreme',
        'Kalıtımın Temel Esasları ve Mendel Genetiği',
        'Monohibrit, Dihibrit Çaprazlama ve Kontrol Çaprazlaması',
        'Eş Baskınlık, Çok Alellilik ve Kan Grupları Kalıtımı',
        'Eşey Tayini ve Cinsiyete Bağlı Kalıtım (Hemofili, Renk Körlüğü)',
        'Soyağaçları ve Genetik Hastalıklar',
        'Ekosistem Ekolojisi (Besin Zinciri, Enerji Piramidi, Biyokütle)',
        'Madde Döngüleri (Karbon, Azot, Su Döngüsü)',
        'Güncel Çevre Sorunları, Biyolojik Çeşitlilik ve Korunması',
      ]
    },
    {
      subject: 'Tarih',
      topics: [
        'Yerleşme ve Devletleşme Sürecinde Selçuklu Türkiyesi',
        'Beylikten Devlete Osmanlı Siyaseti (1302-1453)',
        'Devletleşme Sürecinde Savaşçılar ve Askerler (Yeniçeri Ocağı, Tımar Sistemi)',
        'Beylikten Devlete Osmanlı Medeniyeti',
        'Dünya Gücü Osmanlı (1453-1595 / Fatih, Yavuz, Kanuni Dönemleri)',
        'Sultan ve Osmanlı Merkez Teşkilatı / Topkapı Sarayı',
        'Klasik Çağda Osmanlı Toplum Düzeni ve Şehir Hayatı',
      ]
    },
    {
      subject: 'Coğrafya',
      topics: [
        'Dünya’nın Tektonik Yapısı ve Jeolojik Zamanlar',
        'İç Kuvvetler (Orojenez, Epirojenez, Volkanizma, Depremler)',
        'Kayaçlar ve Yeryüzü Şekilleri',
        'Dış Kuvvetler (Akarsular, Rüzgarlar, Buzullar, Dalga ve Akıntılar)',
        'Türkiye’nin Yer Şekilleri ve Dağ-Plato-Ova Dağılışı',
        'Su Varlığı (Dünya ve Türkiye’de Akarsular, Göller, Yer Altı Suları)',
        'Toprak Türleri ve Türkiye’de Toprak Varlığı',
        'Bitki Toplulukları (Orman, Çalı, Ot Formasyonları)',
        'Nüfusun Gelişimi, Dağılışı ve Nüfus Piramitleri',
        'Türkiye’de Nüfus, Göçler ve Ekonomik Faaliyetler',
        'Doğal Afetler ve Afet Yönetimi',
      ]
    },
    {
      subject: 'Felsefe',
      topics: [
        'Felsefeyi Tanıma ve Felsefi Düşüncenin Özellikleri',
        'Felsefe ile Düşünme ve Akıl Yürütme',
        'Varlık Felsefesi (Ontoloji)',
        'Bilgi Felsefesi (Epistemoloji)',
        'Ahlak Felsefesi (Etik)',
        'Sanat Felsefesi (Estetik)',
        'Din Felsefesi ve Siyaset Felsefesi',
      ]
    }
  ],

  // ==========================================
  // 4. 11. SINIF
  // ==========================================
  '11': [
    {
      subject: 'Türk Dili ve Edebiyatı',
      topics: [
        'Edebiyat ve Toplum İlişkisi / Edebî Akımlar (Klasisizm, Romantizm, Realizm vb.)',
        'Tanzimat’tan Cumhuriyet’e Hikâye & Cümlenin Ögeleri',
        'Tanzimat, Servet-i Fünun, Fecr-i Âti ve Millî Edebiyat Şiiri & Anlatım Bozuklukları',
        'Tanzimat’tan Millî Edebiyat’a Roman & Yazım-Noktalama',
        'Cumhuriyet Dönemi Tiyatrosu (1923-1980) & Cümle Türleri',
        'Makale, Fıkra (Köşe Yazısı), Sohbet, Deneme ve Eleştiri Türleri',
        'Mülakat (Röportaj) ve Söylev (Hitabet) Türleri',
      ]
    },
    {
      subject: 'Matematik',
      topics: [
        'Yönlü Açılar, Birim Çember ve Trigonometrik Fonksiyonlar',
        'Trigonometrik Değerler, Bölgeler ve İndirgeme Formülleri',
        'Sinüs ve Kosinüs Teoremleri / Trigonometrik Fonksiyon Periyotları ve Grafikler',
        'Ters Trigonometrik Fonksiyonlar (Arcsin, Arccos, Arctan)',
        'Noktanın ve Doğrunun Analitik İncelenmesi (Eğim, Doğru Denklemleri, Noktanın Doğruya Uzaklığı)',
        'Fonksiyonlarda Uygulamalar (Artan-Azalanlık, Ortalama Değişim Hızı)',
        'İkinci Dereceden Fonksiyonlar (Parabol Tepe Noktası, Grafikler ve Uygulamalar)',
        'Fonksiyon Dönüşümleri (Öteleme, Simetri, Katsayı Etkisi)',
        'İkinci Dereceden İki Bilinmeyenli Denklem Sistemleri',
        'İkinci Dereceden Bir Bilinmeyenli Eşitsizlikler ve Eşitsizlik Sistemleri',
        'Çemberde Açılar, Teğet-Kiriş Özellikleri ve Kirişler Dörtgeni',
        'Dairenin Çevresi ve Daire Diliminin Alanı',
        'Uzay Geometri (Küre, Koni ve Silindirin Alan ve Hacimleri)',
        'Koşullu Olasılık, Bağımlı-Bağımsız Olaylar ve Bileşik Olasılık',
      ]
    },
    {
      subject: 'Fizik',
      topics: [
        'Vektörler ve İki-Üç Boyutlu Vektörlerin Bileşkesi',
        'Bağıl Hareket ve Nehir Problemleri',
        'Newton’ın Hareket Yasaları (Sürtünmeli Sistemler, Eğik Düzlem, Üst Üste Cisimler)',
        'Bir Boyutta Sabit İvmeli Hareket ve Serbest Düşme',
        'İki Boyutta Hareket (Yatay ve Eğik Atış Hareketleri)',
        'İş, Güç, Kinetik ve Potansiyel Enerji Korunumu / Sürtünmeli Sistemlerde Enerji',
        'İtme ve Çizgisel Momentum Korunumu (Esnek ve Esnek Olmayan Çarpışmalar)',
        'Tork, Denge Şartları ve Kütle - Ağırlık Merkezi',
        'Basit Makineler (Kaldıraç, Makara, Eğik Düzlem, Vida, Dişli, Kasnak)',
        'Elektriksel Kuvvet (Coulomb Kanunu) ve Elektriksel Alan',
        'Elektriksel Potansiyel Enerji, Potansiyel ve İş',
        'Düzgün Elektrik Alan ve Sığaçlar (Kondansatörler)',
        'Manyetizma, Manyetik Alan, Manyetik Kuvvet ve İndüksiyon Akımı (Faraday Yasası)',
        'Alternatif Akım Devreleri ve Transformatörler',
      ]
    },
    {
      subject: 'Kimya',
      topics: [
        'Modern Atom Teorisi (Orbital Türleri, Aufbau, Pauli, Hund Kuralları, Kuantum Sayıları)',
        'Gazlar (Gaz Yasaları, İdeal Gaz Denklemi, Kinetik Teori, Gaz Karışımları)',
        'Sıvı Çözeltiler ve Derişim Birimleri (Molarite, Molalite, ppm, Çözünürlük)',
        'Koligatif Özellikler (Buhar Basıncı Düşmesi, Ozmotik Basınç)',
        'Kimyasal Tepkimelerde Enerji (Oluşum Entalpisi, Bağ Enerjileri, Hess Yasası)',
        'Kimyasal Tepkimelerde Hız (Çarpışma Teorisi, Hız Bağıntısı, Hıza Etki Eden Faktörler)',
        'Kimyasal Denge (Denge Bağıntısı, Denge Sabiti Kc ve Kp, Le Chatelier İlkesi)',
        'Sulu Çözelti Dengeleri (Asit-Baz Tanımları, Suyun Otoiyonizasyonu, pH ve pOH)',
        'Kuvvetli ve Zayıf Asit-Bazlar, Tampon Çözeltiler, Hidroliz ve Titrasyon',
        'Çözünürlük Dengesi (KÇÇ Hesaplamaları, Ortak İyon Etkisi, Çökelme Şartı)',
      ]
    },
    {
      subject: 'Biyoloji',
      topics: [
        'Denetleyici ve Düzenleyici Sistem (Nöron Yapısı, İmpuls Oluşumu ve İletimi)',
        'Merkezi ve Çevresel Sinir Sistemi (Beyin, Omurilik, Refleks Yayı)',
        'Endokrin Sistem (Hipofiz, Tiroid, Paratiroid, Böbrek Üstü, Pankreas, Eşeysel Bezler)',
        'Duyu Organları (Göz, Kulak, Burun, Dil, Deri ve Mekanizmaları)',
        'Destek ve Hareket Sistemi (Kemik, Kıkırdak, Eklem Yapısı ve Çizgili Kas Kasılması)',
        'Sindirim Sistemi (Sindirim Kanalı Organları, Enzimler ve Emilim Mekanizmaları)',
        'Dolaşım Sistemi (Kalp Yapısı ve Çalışması, Kan Damarları, Kan Grupları)',
        'Lenf Dolaşımı ve Bağışıklık Sistemi (Hümoral ve Hücresel Bağışıklık)',
        'Solunum Sistemi (Solunum Organları, Akciğer Hacimleri, Gazların Taşınması)',
        'Üriner Sistem (Böbreğin Yapısı, Nefron İşleyişi, İdrar Oluşumu ve Homeostazi)',
        'İnsanda Üreme Sistemi, Menstrüal Döngü ve Embriyonik Gelişim',
        'Komünite ve Popülasyon Ekolojisi (Tür İçi ve Türler Arası İlişkiler, Taşıma Kapasitesi)',
      ]
    },
    {
      subject: 'Tarih',
      topics: [
        'Değişen Dünya Dengeleri Karşısında Osmanlı Siyaseti (1595-1774)',
        'Değişim Çağında Avrupa ve Osmanlı (Rönesans, Reform, Aydınlanma Çağı)',
        'Uluslararası İlişkilerde Denge Stratejisi (1774-1914)',
        'Devrimler Çağında Değişen Devlet-Toplum İlişkileri (Fransız İhtilali, Sanayi Devrimi)',
        'Sermaye ve Emek / Osmanlı Devleti’nde Sanayileşme Çabaları',
        '19. Yüzyılda Osmanlı Devleti’nde Modernleşme ve Islahatlar',
      ]
    },
    {
      subject: 'Coğrafya',
      topics: [
        'Biyoçeşitlilik, Biyomlar ve Ekosistemin Unsurları',
        'Madde Döngüleri (Karbon, Azot, Oksijen) ve Enerji Akışı',
        'Nüfus Politikaları ve Şehirlerin Fonksiyonel Özellikleri',
        'Türkiye’de Şehirleşme, Kırsal Yerleşmeler ve Sakin Şehirler (Cittaslow)',
        'Türkiye’de Tarım, Hayvancılık, Ormancılık ve Madencilik Faaliyetleri',
        'Türkiye’de Enerji Kaynakları, Sanayi Kolları ve Sanayinin Dağılışı',
        'Uluslararası Ticaret, Ulaşım Ağları ve Küresel Turizm',
        'Bölgeler ve Bölgesel Kalkınma Projeleri (GAP, DOKAP, KOP, ZBK)',
      ]
    }
  ],

  // ==========================================
  // 5. 12. SINIF & MEZUN (YKS: TYT - AYT)
  // ==========================================
  yks: [
    {
      subject: 'Türk Dili ve Edebiyatı',
      topics: [
        'Edebi Akımlar (Klasisizm, Romantizm, Realizm, Naturalizm, Parnasizm, Sembolizm vb.)',
        'Şiir Bilgisi (Nazım Şekilleri, Nazım Türleri, Ahenk Unsurları, Edebi Sanatlar)',
        'İslamiyet Öncesi Türk Edebiyatı (Koşuk, Sagu, Sav, Destanlar)',
        'Geçiş Dönemi Eserleri (Kutadgu Bilig, Atabetü’l-Hakayık, Dîvânu Lugâti’t-Türk, Divan-ı Hikmet)',
        'Halk Edebiyatı (Anonim, Âşık Edebiyatı, Tekke-Tasavvuf Edebiyatı ve Temsilcileri)',
        'Divan Edebiyatı (Nazım Biçimleri: Gazel, Kaside, Mesnevi, Rubai, Şarkı; Divan Nesri ve Temsilcileri)',
        'Tanzimat Dönemi Türk Edebiyatı (1. ve 2. Dönem Şiir, Roman, Tiyatro ve Sanatçıları)',
        'Servet-i Fünûn ve Fecr-i Âti Edebiyatı (Sanat Anlayışı, Türler ve Temsilciler)',
        'Millî Edebiyat Dönemi (Genç Kalemler, Sade Türkçe, Millî Roman, Şiir ve Temsilciler)',
        'Cumhuriyet Dönemi Türk Şiiri (Saf Şiir, Yedi Meşaleciler, Toplumcu Şiir, Garipçiler, İkinci Yeni, Dini Değerler)',
        'Cumhuriyet Dönemi Türk Romanı ve Hikâyesi (Toplumcu Gerçekçiler, Bireyin İç Dünyası, Millî-Dini Duyarlık, Postmodern Roman)',
        'Cumhuriyet Dönemi Tiyatrosu ve Öğretici Metinler (Deneme, Eleştiri, Fıkra, Gezi, Anı)',
      ]
    },
    {
      subject: 'Türkçe',
      topics: [
        'Sözcükte ve Söz Öbeklerinde Anlam',
        'Cümlede Anlam, Cümle Yorumu ve Anlatım Özellikleri',
        'Paragrafta Konu, Ana Düşünce ve Başlık',
        'Paragrafta Yardımcı Düşünceler ve Olumsuz Soru Kökleri',
        'Paragrafta Yapı (İkiye Bölme, Akış Bozma, Cümle Yerleştirme)',
        'Anlatım Teknikleri ve Düşünceyi Geliştirme Yolları',
        'Ses Bilgisi Kuralları',
        'Yazım Kuralları (Büyük Harfler, Birleşik Kelimeler, Eklerin Yazımı)',
        'Noktalama İşaretleri',
        'Sözcükte Yapı ve Ekler (Kök, Yapım ve Çekim Ekleri)',
        'Sözcük Türleri (İsim, Sıfat, Zamir, Zarf, Edat, Bağlaç, Ünlem)',
        'Fiiller, Ek-Fiil, Fiilimsiler ve Fiilde Çatı',
        'Cümlenin Ögeleri ve Cümle Türleri',
        'Anlatım Bozuklukları',
      ]
    },
    {
      subject: 'Matematik',
      topics: [
        'Temel Kavramlar, Sayı Kümeleri ve Sayı Basamakları',
        'Bölme, Bölünebilme Kuralları ve Asal Çarpanlar',
        'EBOB - EKOK ve Periyodik Problemler',
        'Rasyonel ve Ondalık Sayılar, Basit Eşitsizlikler',
        'Mutlak Değer ve Özellikleri',
        'Üslü ve Köklü İfadeler',
        'Çarpanlara Ayırma ve Özdeşlikler',
        'Oran - Orantı ve Denklem Çözme',
        'Problemler (Sayı, Kesir, Yaş, İşçi, Yüzde, Kâr-Zarar, Karışım, Hız, Grafik)',
        'Mantık ve Kümeler',
        'Fonksiyonlar (Tanım, Grafikler, Bileşke ve Ters Fonksiyon)',
        'Polinomlar ve İkinci Dereceden Denklemler',
        'İkinci Dereceden Eşitsizlikler ve Grafikleri (Parabol)',
        'Trigonometri I & II (Toplam-Fark, Yarım Açı, Trigonometrik Denklemler)',
        'Logaritma ve Üstel Fonksiyonlar',
        'Diziler (Aritmetik ve Geometrik Diziler)',
        'Limit ve Süreklilik (0/0 Belirsizliği, Sağ-Sol Limit)',
        'Türev (Türev Alma Kuralları, Geometrik Yorum, Ekstremum Noktalar, Max-Min Problemleri)',
        'İntegral (Belirsiz ve Belirli İntegral, Değişken Değiştirme, Alan Hesabı)',
        'Sayma, Permütasyon, Kombinasyon, Binom ve Olasılık',
      ]
    },
    {
      subject: 'Geometri',
      topics: [
        'Doğruda ve Üçgende Açılar',
        'Özel Üçgenler (Dik, İkizkenar, Eşkenar Üçgen)',
        'Üçgende Açıortay, Kenarortay ve Kenar Bağıntıları',
        'Üçgende Benzerlik ve Alan Parçalama',
        'Çokgenler ve Özel Dörtgenler (Paralelkenar, Eşkenar Dörtgen, Dikdörtgen, Kare, Yamuk, Deltoid)',
        'Çemberde Açılar, Uzunluk ve Teğet-Kiriş Özellikleri',
        'Dairede Alan ve Çevre Hesabı',
        'Noktanın ve Doğrunun Analitik İncelenmesi',
        'Çemberin Analitik İncelenmesi',
        'Dönüşümlerle Geometri (Öteleme, Yansıma, Dönme)',
        'Katı Cisimler (Prizma, Piramit, Koni, Küre Alan ve Hacimleri)',
      ]
    },
    {
      subject: 'Fizik',
      topics: [
        'Fizik Bilimine Giriş, Madde ve Özellikleri',
        'Kuvvet, Hareket ve Newton’ın Hareket Yasaları',
        'İş, Güç, Enerji ve Mekanik Enerjinin Korunumu',
        'Isı, Sıcaklık, Genleşme ve Elektrostatik',
        'Elektrik Akımı, Devreler, Mıknatıslar ve Manyetizma',
        'Basınç ve Sıvıların Kaldırma Kuvveti',
        'Dalgalar (Yay, Su, Ses, Deprem) ve Optik',
        'Vektörler, Bağıl Hareket ve İki Boyutta Sabit İvmeli Hareket (Atışlar)',
        'İtme ve Çizgisel Momentum Korunumu / Tork ve Denge',
        'Düzgün Çembersel Hareket ve Dönerek Öteleme Hareketi',
        'Basit Harmonik Hareket ve Sarkaçlar',
        'Dalga Mekaniği (Işıkta Kırınım, Girişim, Doppler Olayı)',
        'Atom Modelleri, Fotoelektrik Olayı ve Compton Saçılması',
        'Özel Görelilik ve Modern Fiziğin Teknolojideki Uygulamaları',
      ]
    },
    {
      subject: 'Kimya',
      topics: [
        'Kimya Bilimi, Atom ve Periyodik Sistem',
        'Kimyasal Türler Arası Etkileşimler ve Maddenin Halleri',
        'Kimyanın Temel Kanunları, Mol Kavramı ve Kimyasal Hesaplamalar',
        'Karışımlar, Asitler, Bazlar, Tuzlar ve Kimya Her Yerde',
        'Modern Atom Teorisi ve Kuantum Sayıları',
        'Gazlar ve Gaz Karışımları',
        'Sıvı Çözeltiler, Derişim Birimleri ve Koligatif Özellikler',
        'Kimyasal Tepkimelerde Enerji ve Entalpi (Hess Yasası)',
        'Kimyasal Tepkimelerde Hız ve Kimyasal Denge',
        'Sulu Çözelti Dengeleri (Asit-Baz Dengeleri, Tampon, KÇÇ)',
        'Kimya ve Elektrik (Galvanik Piller, Derişim Pilleri, Elektroliz)',
        'Karbon Kimyasına Giriş, Hibritleşme ve Molekül Geometrisi',
        'Organik Kimya (Hidrokarbonlar: Alkan, Alken, Alkin; Fonksiyonel Gruplar, Alkoller, Eterler, Karboniller)',
      ]
    },
    {
      subject: 'Biyoloji',
      topics: [
        'Canlıların Ortak Özellikleri ve Temel Bileşikler',
        'Hücrenin Yapısı, Organeller ve Hücre Zarından Madde Geçişleri',
        'Canlılar Âlemi ve Sınıflandırma',
        'Hücre Bölünmeleri (Mitoz ve Mayoz) / Kalıtım ve Soyağaçları',
        'Ekosistem Ekolojisi ve Güncel Çevre Sorunları',
        'İnsan Fizyolojisi (Sinir, Endokrin, Duyu, Destek, Sindirim, Dolaşım, Solunum, Boşaltım, Üreme Sistemleri)',
        'Komünite ve Popülasyon Ekolojisi',
        'Genden Proteine (DNA Replikasyonu, Transkripsiyon, Translasyon, Protein Sentezi)',
        'Canlılarda Enerji Dönüşümleri (Fotosentez, Kemosentez, Hücresel Solunum)',
        'Bitki Biyolojisi (Bitkisel Dokular, Organlar, Madde Taşınması ve Bitkide Üreme)',
        'Canlılar ve Çevre (Mutasyon, Doğal Seçilim, Adaptasyon)',
      ]
    },
    {
      subject: 'Tarih',
      topics: [
        'Tarih Bilimi, İlk Çağ Medeniyetleri ve İlk Türk Devletleri',
        'İslam Tarihi ve İlk Türk-İslam Devletleri',
        'Türkiye Tarihi ve Selçuklu Devleti',
        'Osmanlı Devleti Kuruluş, Yükselme, Duraklama ve Gerileme Dönemleri',
        'Osmanlı Kültür ve Medeniyeti (Divan, Ordu, Toplum, Sanat)',
        '20. Yüzyıl Başlarında Osmanlı Devleti, I. Dünya Savaşı ve Mondros',
        'Kurtuluş Savaşı Hazırlık Dönemi (Genelgeler ve Kongreler)',
        'I. TBMM Dönemi, Kurtuluş Savaşı Cepheleri ve Lozan Barış Antlaşması',
        'Atatürk İnkılapları, Atatürk İlkeleri ve Türk Dış Politikası',
        'Çağdaş Türk ve Dünya Tarihi (II. Dünya Savaşı, Soğuk Savaş Dönemi)',
      ]
    },
    {
      subject: 'Coğrafya',
      topics: [
        'Doğa ve İnsan, Harita Bilgisi ve Coğrafi Konum',
        'Dünya’nın Şekli, Hareketleri ve İklim Bilgisi (Sıcaklık, Basınç, Rüzgar, Yağış)',
        'Türkiye’nin İklimi, Yer Şekilleri, İç ve Dış Kuvvetler',
        'Nüfus, Yerleşme, Göçler ve Ekonomik Faaliyetler',
        'Ekosistemler, Biyoçeşitlilik ve Madde Döngüleri',
        'Şehirlerin Fonksiyonları, Türkiye’de Tarım, Hayvancılık, Madencilik ve Sanayi',
        'Türkiye’de Ulaşım, Ticaret, Turizm ve Bölgesel Kalkınma Projeleri',
        'Küresel Ticaret, Ham Madde, Üretim ve Pazar Alanları',
        'Çevre Sorunları, Doğal Afetler ve Sürdürülebilirlik',
      ]
    },
    {
      subject: 'Felsefe & Din Kültürü',
      topics: [
        'Felsefeyi Tanıma, Varlık, Bilgi, Ahlak, Sanat, Din ve Siyaset Felsefesi',
        'Klasik Felsefe Tarihi (Antik Çağ, Orta Çağ, 18-19. Yüzyıl Felsefesi)',
        'Mantık (Kavramlar, Önermeler, Akıl Yürütme Yolları)',
        'Psikoloji ve Sosyoloji Temel Kavramları',
        'İslam Düşüncesinde İtikat ve Amel',
        'Kur’an’a Göre Hz. Muhammed (s.a.v.) ve Sahabe Dönemi',
        'İslam ve Bilim / Anadolu’da İslam ve Tasavvufi Yorumlar',
      ]
    }
  ],

  // 12. Sınıf uses same catalog as YKS
  '12': [],

  // ==========================================
  // 6. KPSS (GENEL YETENEK & GENEL KÜLTÜR)
  // ==========================================
  kpss: [
    {
      subject: 'Türkçe',
      topics: [
        'Sözcükte ve Söz Öbeklerinde Anlam',
        'Cümlede Anlam ve Anlatım Özellikleri',
        'Paragrafta Ana Düşünce ve Yardımcı Düşünceler',
        'Paragrafta Yapı ve Paragraf Tamamlama',
        'Sözel Mantık ve Muhakeme (Sıralama, Eşleştirme, Tablo Oluşturma)',
        'Dil Bilgisi (Sözcük Türleri, İsim, Sıfat, Zamir, Zarf, Edat-Bağlaç)',
        'Fiiller, Ek-Fiil, Fiilimsiler ve Fiilde Çatı',
        'Cümlenin Ögeleri ve Cümle Türleri',
        'Ses Bilgisi, Yazım Kuralları ve Noktalama İşaretleri',
        'Anlatım Bozuklukları',
      ]
    },
    {
      subject: 'Matematik & Geometri',
      topics: [
        'Temel Kavramlar, Sayı Sistemleri ve Sayı Basamakları',
        'Bölme - Bölünebilme Kuralları, Asal Çarpanlar ve EBOB - EKOK',
        'Rasyonel ve Ondalık Sayılar, Basit Eşitsizlikler',
        'Mutlak Değer, Üslü ve Köklü Sayılar',
        'Çarpanlara Ayırma ve Sadeleştirme',
        'Oran - Orantı ve Denklem Çözme',
        'Sayı, Kesir, Yaş ve İşçi-Havuz Problemleri',
        'Yüzde, Kâr-Zarar, Faiz, Karışım ve Hız Problemleri',
        'Kümeler, Fonksiyonlar ve İşlem-Modüler Aritmetik',
        'Sayma, Permütasyon, Kombinasyon ve Olasılık',
        'Sayısal Mantık ve Şekil-Grafik Yorumlama Tabloları',
        'Doğruda ve Üçgende Açılar, Özel Üçgenler, Üçgende Alan',
        'Çokgenler, Dörtgenler, Çember ve Dairede Alan',
        'Analitik Geometri ve Katı Cisimler',
      ]
    },
    {
      subject: 'Tarih',
      topics: [
        'İslamiyet Öncesi Türk Tarihi, Devlet Yönetimi ve Kültür-Medeniyet',
        'İlk Türk-İslam Devletleri (Karahanlı, Gazneli, Büyük Selçuklu)',
        'Anadolu Selçuklu Devleti ve Beylikler Dönemi Kültür-Medeniyeti',
        'Osmanlı Devleti Kuruluş ve Yükselme Dönemleri Siyasi Olayları',
        'Osmanlı Devleti Kültür ve Medeniyeti (Divan, Taşra, Ordu, Hukuk, Toprak)',
        '17. ve 18. Yüzyıl Osmanlı Devleti Islahatları ve Siyasi Gelişmeleri',
        '19. Yüzyıl Osmanlı Devleti (Tanzimat, Islahat, Meşrutiyet Dönemleri)',
        '20. Yüzyıl Başlarında Osmanlı (Trablusgarp, Balkan Savaşları, I. Dünya Savaşı)',
        'Millî Mücadele Hazırlık Dönemi (Genelgeler, Kongreler, Misak-ı Millî)',
        'I. TBMM Dönemi, Sevr Antlaşması ve Ayaklanmalar',
        'Kurtuluş Savaşı Muharebeler Dönemi (Doğu, Güney, Batı Cepheleri, Mudanya, Lozan)',
        'Atatürk İnkılapları (Siyasi, Hukuki, Sosyal, Ekonomik, Kültürel)',
        'Atatürk İlkeleri ve Bütünleyici İlkeler',
        'Atatürk Dönemi Türk Dış Politikası ve İç Olaylar',
        'Çağdaş Türk ve Dünya Tarihi (II. Dünya Savaşı, Soğuk Savaş, Yumuşama Dönemi, Küreselleşen Dünya)',
      ]
    },
    {
      subject: 'Türkiye Coğrafyası',
      topics: [
        'Türkiye’nin Coğrafi Konumu, Matematik-Özel Konum ve Jeopolitiği',
        'Türkiye’nin Fiziki Coğrafyası (Dağlar, Platolar, Ovalar)',
        'Türkiye’nin Akarsuları, Gölleri, Yer Altı Suları ve Kıyı Tipleri',
        'Türkiye’nin İklimi, Sıcaklık, Rüzgarlar, Nem ve Yağış Özellikleri',
        'Türkiye’nin Toprak Tipleri, Bitki Örtüsü ve Su Varlığı',
        'Türkiye’nin Jeolojik Yapısı ve Doğal Afetler (Deprem, Erozyon, Heyelan)',
        'Türkiye’de Nüfusun Dağılışı, Nüfus Politikaları ve Göç Hareketleri',
        'Türkiye’de Yerleşmeler ve Kentsel Fonksiyonlar',
        'Türkiye’de Tarım, Tarım Ürünleri ve Hayvancılık Faaliyetleri',
        'Türkiye’de Madenler ve Enerji Kaynakları',
        'Türkiye’de Sanayi Kolları, Ulaşım, Ticaret ve Turizm',
        'Türkiye’nin Coğrafi Bölgeleri ve Bölgesel Kalkınma Projeleri (GAP, DOKAP, ZBK, KOP)',
      ]
    },
    {
      subject: 'Vatandaşlık & Anayasa',
      topics: [
        'Temel Hukuk Kavramları (Hukukun Dalları, Haklar, Hak Ehliyeti ve Fiil Ehliyeti)',
        'Devlet Biçimleri, Demokrasi ve Hükümet Sistemleri',
        'Türk Anayasa Tarihi (1876 Kanun-i Esasi, 1921, 1924, 1961, 1982 Anayasaları)',
        '1982 Anayasasının Temel İlkeleri, Devletin Nitelikleri',
        'Temel Hak ve Hürriyetler (Kişi Hakları, Sosyal Haklar, Siyasi Haklar)',
        'Yasama Organı (TBMM Üyeliği, Görev ve Yetkileri, Kanun Yapım Süreci)',
        'Yürütme Organı (Cumhurbaşkanı Seçimi, Görevleri, Kararnameler, Bakanlıklar, MGK)',
        'Yargı Organı (Anayasa Mahkemesi, Yargıtay, Danıştay, HSK, Uyuşmazlık Mahkemesi)',
        'İdare Hukuku ve Türkiye’nin İdari Teşkilat Yapısı (Merkezden ve Yerinden Yönetim, Mahalli İdareler)',
      ]
    },
    {
      subject: 'Güncel Bilgiler',
      topics: [
        'Türkiye ve Dünya Gündemindeki Önemli Gelişmeler',
        'Uluslararası Örgütler ve Kuruluşlar (BM, NATO, AB, Türk Devletleri Teşkilatı, ŞİÖ)',
        'Kültür, Sanat, Edebiyat ve Ödüller (Nobel, UNESCO Miras Listesi)',
        'Önemli Tarihi Şahsiyetler, Eserler ve Cumhuriyet Dönemi Değerleri',
        'Bilim, Uzay, Teknoloji ve Spor Alanındaki Tarihi Başarılar',
      ]
    }
  ]
};

// 12. Sınıf maps to YKS
CURRICULUM_CATALOG['12'] = CURRICULUM_CATALOG['yks'];

/**
 * Get available subject list for a specific student grade level
 */
export function getSubjectsForGrade(gradeLevel?: string): string[] {
  const normGrade = (gradeLevel || 'yks').toLowerCase().trim();
  const catalog = CURRICULUM_CATALOG[normGrade] || CURRICULUM_CATALOG['yks'];
  return catalog.map(item => item.subject);
}

/**
 * Get topics for a specific grade level and subject
 */
export function getTopicsForGradeAndSubject(gradeLevel?: string, subject?: string): string[] {
  const normGrade = (gradeLevel || 'yks').toLowerCase().trim();
  const catalog = CURRICULUM_CATALOG[normGrade] || CURRICULUM_CATALOG['yks'];
  
  if (!subject) {
    return catalog[0]?.topics || [];
  }

  const normSubject = subject.toLowerCase().trim();
  const found = catalog.find(item => 
    item.subject.toLowerCase() === normSubject ||
    normSubject.includes(item.subject.toLowerCase()) ||
    item.subject.toLowerCase().includes(normSubject)
  );

  return found?.topics || catalog[0]?.topics || [];
}
