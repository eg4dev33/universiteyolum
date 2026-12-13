import { additionalDepartments } from './additional-departments'
import type { CareerInterest, Department, University } from './types'
import { yokUniversityDirectory } from './yok-universities'

export const careerInterests: CareerInterest[] = [
  { label: 'Doğa Bilimleri', percentage: 72 },
  { label: 'Sosyal Bilimler', percentage: 25 },
  { label: 'Sosyal Etkileşim', percentage: 43 },
  { label: 'Yabancı Dil', percentage: 32 },
  { label: 'Ticaret', percentage: 81 },
  { label: 'Mekanik Uğraşlar', percentage: 91 },
  { label: 'İş Ayrıntıları', percentage: 33 },
  { label: 'Edebiyat', percentage: 25 },
  { label: 'Güzel Sanatlar', percentage: 32 },
  { label: 'Müzik', percentage: 36 },
  { label: 'Sosyal Destek', percentage: 25 },
]

export const careerGuideSummary = {
  institution: 'KTO Karatay Üniversitesi',
  publicationYear: 2021,
  programCount: 43,
  topics: ['Program tanıtımları', 'Temel dersler', 'Kariyer olanakları'],
}

const featuredUniversities: University[] = [
  { id:'bogazici', name:'Boğaziçi Üniversitesi', city:'İstanbul', type:'Devlet', founded:1863, website:'https://www.bogazici.edu.tr', languages:['İngilizce'], campus:'İki kıtada 6 kampüs; Bebek, Hisar ve Kuzey kampüsleri', housing:'Öğrenci yurtları ve başvuru sistemi; kontenjanlar yılda değişebilir', scholarship:'Devlet üniversitesi; kurum/özel burslar için resmi duyurular gerekir', studentCount:null, verified:true, lastChecked:'2026-12-03', sourceUrl:'https://www.bogazici.edu.tr/tr-TR/Content/Universite/Hakkinda' },
  { id:'odtu', name:'Orta Doğu Teknik Üniversitesi', city:'Ankara', type:'Devlet', founded:1956, website:'https://www.metu.edu.tr', languages:['İngilizce'], campus:'Ankara’nın batısında 12.000 dönümün üzerinde kampüs', housing:'Kredi ve Yurtlar Kurumu ve üniversite yurt seçenekleri', scholarship:'Devlet üniversitesi; akademik ve sosyal destekler için resmi kaynak kontrolü', studentCount:null, verified:true, lastChecked:'2026-12-03', sourceUrl:'https://www.metu.edu.tr/about' },
  { id:'itu', name:'İstanbul Teknik Üniversitesi', city:'İstanbul', type:'Devlet', founded:1773, website:'https://www.itu.edu.tr', languages:['Türkçe','İngilizce'], campus:'Ayazağa, Maçka, Taşkışla ve Gümüşsuyu kampüsleri', housing:'KYK ve özel yurt seçenekleri', scholarship:'Devlet üniversitesi; öğrenci destekleri kurum kaynaklarından doğrulanmalıdır', studentCount:null, verified:true, lastChecked:'2026-12-03', sourceUrl:'https://www.itu.edu.tr/hakkinda' },
  { id:'hacettepe', name:'Hacettepe Üniversitesi', city:'Ankara', type:'Devlet', founded:1967, website:'https://www.hacettepe.edu.tr', languages:['Türkçe','İngilizce'], campus:'Beytepe ve Sıhhiye kampüsleri', housing:'KYK ve üniversiteye bağlı konaklama seçenekleri', scholarship:'Devlet üniversitesi; burslar resmi duyurularda yayımlanır', studentCount:null, verified:true, lastChecked:'2026-12-03', sourceUrl:'https://www.hacettepe.edu.tr/' },
  { id:'ege', name:'Ege Üniversitesi', city:'İzmir', type:'Devlet', founded:1955, website:'https://www.ege.edu.tr', languages:['Türkçe','İngilizce'], campus:'Bornova’da geniş kampüs', housing:'KYK yurtları ve özel konaklama seçenekleri', scholarship:'Devlet üniversitesi; vakıf destekleri ve burslar değişken', studentCount:null, verified:true, lastChecked:'2026-12-03', sourceUrl:'https://ege.edu.tr/' },
  { id:'koc', name:'Koç Üniversitesi', city:'İstanbul', type:'Vakıf', founded:1993, website:'https://www.ku.edu.tr', languages:['İngilizce'], campus:'Rumelifeneri’nde kapalı kampüs', housing:'Kampüste yurt seçenekleri; ücretler ve burs şartları güncel duyurularda', scholarship:'Merit ve ihtiyaç temelli burs seçenekleri olabilir', studentCount:null, verified:true, lastChecked:'2026-12-03', sourceUrl:'https://www.ku.edu.tr/hakkinda/' },
  { id:'sabanci', name:'Sabancı Üniversitesi', city:'İstanbul', type:'Vakıf', founded:1996, website:'https://www.sabanciuniv.edu', languages:['İngilizce'], campus:'Tuzla’da kampüs', housing:'Kampüste yurt ve barınma seçenekleri', scholarship:'Lisans öğrencileri için burs seçenekleri olabilir', studentCount:null, verified:true, lastChecked:'2026-12-03', sourceUrl:'https://www.sabanciuniv.edu/tr/hakkinda' },
  { id:'bilkent', name:'Bilkent Üniversitesi', city:'Ankara', type:'Vakıf', founded:1984, website:'https://www.bilkent.edu.tr', languages:['İngilizce'], campus:'Ankara’da kampüs', housing:'Bilkent yurt ve kampüs hizmetleri', scholarship:'Çeşitli lisans bursları; oran ve şartlar duyurulan programa göre değişir', studentCount:null, verified:true, lastChecked:'2026-12-03', sourceUrl:'https://www.bilkent.edu.tr/bilkent-tr/hakkinda/' },
  { id:'yildiz', name:'Yıldız Teknik Üniversitesi', city:'İstanbul', type:'Devlet', founded:1911, website:'https://www.yildiz.edu.tr', languages:['Türkçe','İngilizce'], campus:'Beşiktaş Davutpaşa ve Esenler kampüsleri', housing:'KYK ve özel yurt seçenekleri', scholarship:'Devlet üniversitesi; destek ve burslar resmi kaynaklardan kontrol edilir', studentCount:null, verified:true, lastChecked:'2026-12-03', sourceUrl:'https://www.yildiz.edu.tr/hakkinda' },
  { id:'istanbul', name:'İstanbul Üniversitesi', city:'İstanbul', type:'Devlet', founded:1453, website:'https://www.istanbul.edu.tr', languages:['Türkçe','İngilizce'], campus:'Birden fazla kampüs ve yerleşke', housing:'KYK ve özel konaklama seçenekleri', scholarship:'Devlet üniversitesi; akademik/ sosyal burslar kurumsal duyurularda', studentCount:null, verified:true, lastChecked:'2026-12-03', sourceUrl:'https://www.istanbul.edu.tr/tr/content/universitemiz' }
]

const directoryUniversities: University[] = yokUniversityDirectory.map((university) => ({
  id: `yok-${university.yokId}`,
  name: university.name,
  city: university.city,
  type: university.type,
  founded: null,
  languages: [],
  campus: 'Kampüs bilgisi üniversitenin resmî kaynaklarından doğrulanmalı.',
  housing: 'Yurt bilgisi üniversitenin güncel duyurularından kontrol edilmeli.',
  scholarship: 'Burs ve ücret bilgilerini güncel resmî kaynaktan kontrol et.',
  studentCount: null,
  verified: true,
  lastChecked: '2026-12-04',
  sourceUrl: `https://yokatlas.yok.gov.tr/lisans-univ.php?u=${university.yokId}`,
}))

export const universities: University[] = [...featuredUniversities, ...directoryUniversities]

export const universityImages: Record<string, { src: string; sourceUrl: string; credit: string }> = {
  bogazici: {
    src: '/campus/bogazici-640.webp',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Bo%C4%9Fazi%C3%A7i_University_North_Campus_Pyramid_at_Night.jpg',
    credit: 'Denizmiş · CC BY 4.0',
  },
  itu: {
    src: '/campus/itu-640.webp',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Main_gate_of_the_Istanbul_Technical_University_campus.jpg',
    credit: 'Kurmanbek · CC BY-SA 4.0',
  },
  hacettepe: {
    src: '/campus/hacettepe-640.webp',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Montage_of_Hacettepe_University_Beytepe_Campus.png',
    credit: 'Gargarapalvin · CC BY 4.0',
  },
  ege: {
    src: '/campus/ege-640.webp',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Ege_%C3%9Cniversitesi_Ana_Giri%C5%9F_Kap%C4%B1s%C4%B1-Bilim_Me%C5%9Falesi.jpg',
    credit: 'Conquers · Kamu malı',
  },
  koc: {
    src: '/campus/koc-640.webp',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Ko%C3%A7_University_Rumelifeneri_Campus.jpg',
    credit: 'Delphic Ephemera · CC0',
  },
  bilkent: {
    src: '/campus/bilkent-640.webp',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Bilkent-University.jpg',
    credit: 'Bilkent University · CC BY 2.5',
  },
  istanbul: {
    src: '/campus/istanbul-640.webp',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Istanbul_University_cropped.JPG',
    credit: 'Danbury · Dsmurat · CC BY-SA 3.0',
  },
  yildiz: {
    src: '/campus/yildiz-640.webp',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Y%C4%B1ld%C4%B1z_Technical_University_Davutpa%C5%9Fa_campus_gate.jpg',
    credit: 'Kurmanbek · CC BY-SA 4.0',
  },
}

export const departments: Department[] = [...additionalDepartments,
  {
    id: 'bilgisayar',
    name: 'Bilgisayar Mühendisliği',
    faculty: 'Mühendislik',
    description: 'Bilgisayarların ve uygulamaların nasıl çalıştığını öğrenir; yeni programlar ve akıllı çözümler geliştirirsin.',
    duration: 4,
    language: 'Değişir',
    degree: 'Lisans',
    universityIds: ['odtu', 'itu', 'bogazici', 'koc', 'sabanci', 'bilkent', 'yildiz', 'ege'],
    careers: ['Yazılım geliştirme', 'Yapay zekâ', 'Veri bilimi', 'Siber güvenlik'],
    sourceUrl: 'https://yokatlas.yok.gov.tr/',
  },
  {
    id: 'yazilim',
    name: 'Yazılım Mühendisliği',
    faculty: 'Mühendislik',
    description: 'Telefon ve bilgisayar uygulamalarını planlar, yapar ve hatalarını bulup düzeltirsin.',
    duration: 4,
    language: 'Değişir',
    degree: 'Lisans',
    universityIds: ['itu', 'yildiz', 'ege'],
    careers: ['Yazılım ürün geliştirme', 'DevOps', 'Test mühendisliği', 'Teknik yönetim'],
    sourceUrl: 'https://yokatlas.yok.gov.tr/',
  },
  {
    id: 'makine',
    name: 'Makine Mühendisliği',
    faculty: 'Mühendislik',
    description: 'Arabalar, robotlar ve üretim makineleri gibi araçların nasıl tasarlanıp çalıştığını incelersin.',
    duration: 4,
    language: 'Değişir',
    degree: 'Lisans',
    universityIds: ['odtu', 'itu', 'bogazici', 'koc', 'sabanci', 'yildiz'],
    careers: ['Üretim', 'Otomotiv', 'Araştırma ve geliştirme', 'Enerji'],
    sourceUrl: 'https://yokatlas.yok.gov.tr/',
  },
  {
    id: 'tip',
    name: 'Tıp',
    faculty: 'Tıp Fakültesi',
    description: 'İnsan bedenini ve hastalıkları öğrenir; insanların sağlığını korumak ve hastalandıklarında iyileşmelerine yardım etmek için eğitim alırsın.',
    duration: 6,
    language: 'Değişir',
    degree: 'Lisans',
    universityIds: ['hacettepe', 'koc', 'ege', 'istanbul'],
    careers: ['Uzmanlık eğitimi', 'Klinik', 'Araştırma', 'Acil sağlık'],
    sourceUrl: 'https://yokatlas.yok.gov.tr/',
  },
  {
    id: 'isletme',
    name: 'İşletme',
    faculty: 'İktisadi ve İdari Bilimler',
    description: 'Şirketlerin ve kurumların işlerini nasıl planladığını; para, ekip ve ürünleri nasıl yönettiğini öğrenirsin.',
    duration: 4,
    language: 'Değişir',
    degree: 'Lisans',
    universityIds: ['bogazici', 'odtu', 'koc', 'sabanci', 'bilkent', 'ege', 'istanbul'],
    careers: ['Strateji', 'Finans', 'Pazarlama', 'İnsan kaynakları'],
    sourceUrl: 'https://yokatlas.yok.gov.tr/',
  },
  {
    id: 'mimarlik',
    name: 'Mimarlık',
    faculty: 'Mimarlık ve Tasarım',
    description: 'Ev, okul ve başka yapılar tasarlarsın; bu yerlerin kullanışlı, güvenli ve güzel olmasına çalışırsın.',
    duration: 4,
    language: 'Değişir',
    degree: 'Lisans',
    universityIds: ['itu', 'odtu', 'hacettepe', 'ege', 'yildiz'],
    careers: ['Mimarlık ofisi', 'Kentsel tasarım', 'Kamu projeleri', 'Araştırma'],
    sourceUrl: 'https://yokatlas.yok.gov.tr/',
  },
  {
    id: 'psikoloji',
    name: 'Psikoloji',
    faculty: 'Edebiyat / Fen-Edebiyat',
    description: 'İnsanların nasıl düşündüğünü, hissettiğini ve davrandığını bilimsel yöntemlerle anlamaya çalışırsın.',
    duration: 4,
    language: 'Değişir',
    degree: 'Lisans',
    universityIds: ['hacettepe', 'bogazici', 'koc', 'bilkent', 'ege', 'istanbul'],
    careers: ['Lisansüstü eğitim', 'Araştırma', 'İnsan kaynakları', 'Psikososyal alanlar'],
    sourceUrl: 'https://yokatlas.yok.gov.tr/',
  },
  {
    id: 'ekonomi',
    name: 'Ekonomi',
    faculty: 'İktisadi ve İdari Bilimler',
    description: 'İnsanların ve ülkelerin para, ürün ve kaynaklarla ilgili seçimlerini; fiyatların ve işlerin nasıl değiştiğini incelersin.',
    duration: 4,
    language: 'Değişir',
    degree: 'Lisans',
    universityIds: ['bogazici', 'odtu', 'koc', 'sabanci', 'bilkent'],
    careers: ['Ekonomi analizi', 'Finans', 'Danışmanlık', 'Akademi'],
    sourceUrl: 'https://yokatlas.yok.gov.tr/',
  },
]

export const faqItems = [
  {
    question: 'Bu üniversitede okumak için şehir değiştirmeye değer mi?',
    answer: 'Bu; seçtiğin bölüm, ulaşım, barınma masrafı ve ailene yakınlık gibi konulara bağlı. Önce bu ölçütleri karşılaştır, sonra üniversitenin resmî sayfasındaki bilgileri kontrol et.',
  },
  {
    question: 'Kampüs şehir merkezine ne kadar uzak?',
    answer: 'Uzaklık üniversitenin kampüsüne ve şehir içindeki başlangıç noktasına göre değişir. Üniversitenin ulaşım sayfasını ve güncel harita bilgisini birlikte incele.',
  },
  {
    question: 'Üniversitenin yurt imkânları yeterli mi?',
    answer: 'Yurt kapasitesi, ücret ve başvuru koşulları her yıl değişebilir. Üniversitenin ve KYK’nin güncel duyurularını kontrol etmeden kesin karar verme.',
  },
  {
    question: 'Öğrenciler aylık ortalama ne kadar harcıyor?',
    answer: 'Şehir, barınma biçimi ve kişisel ihtiyaçlar bu tutarı çok değiştirir. Burada doğrulanmış güncel bir ortalama bulunmuyor; kira, ulaşım ve yemek masraflarını ayrı ayrı araştır.',
  },
  {
    question: 'Bölüm mezunları hangi işlerde çalışabilir?',
    answer: 'Bölüm kartlarında örnek kariyer alanları yer alıyor. Bunlar iş garantisi değildir; mezunların çalışabileceği alanlar eğitimine, deneyimine ve ek koşullara göre değişir.',
  },
  {
    question: 'Üniversitenin staj imkânları nasıl?',
    answer: 'Zorunlu staj olup olmadığı ve staj desteği bölüme göre değişir. Bölümün ders planını, staj yönergesini ve kariyer merkezi duyurularını kontrol et.',
  },
  {
    question: 'Eğitim ne kadar uygulamalı?',
    answer: 'Ders, laboratuvar, atölye ve stajların oranı üniversiteye ve programa göre farklıdır. En doğru bilgi için güncel ders planına bak.',
  },
  {
    question: 'Öğrenci kulüpleri aktif mi?',
    answer: 'Kulüpler ve etkinlikler dönemden döneme değişebilir. Üniversitenin öğrenci toplulukları sayfası ve güncel sosyal medya duyuruları iyi bir başlangıçtır.',
  },
  {
    question: 'Uluslararası öğrencilere hangi imkânlar sunuluyor?',
    answer: 'Başvuru, danışmanlık ve değişim programları üniversiteye göre değişir. Üniversitenin uluslararası öğrenci ofisinin güncel bilgilerini incele.',
  },
  {
    question: 'Şehirde öğrenci olarak yaşamak kolay mı?',
    answer: 'Ulaşım, konaklama, günlük masraflar ve sosyal imkânları birlikte düşün. Mümkünse güncel öğrenci yorumlarını resmî ve farklı kaynaklarla karşılaştır.',
  },
]
