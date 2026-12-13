import { getLocationConstraint, regionCities } from './location'
import UniversityDetail from './UniversityDetail'

import CampusEvents from './CampusEvents'
import AccountPanel from './AccountPanel'
import Landing from './Landing'
import './styles/product.css'
import { useEffect, useMemo, useState } from 'react'
import { careerGuideSummary, departments, faqItems, universities, universityImages } from './data'
import { buildProgramKeywordRules, getProgramSearchTerms, normalizeSearchText, rankPrograms } from './matching'
import type { ProgramRecommendation } from './matching'
import type { Page, University } from './types'
import type { YokProgramSearchResponse } from './types'

const navigation: { id: Page; label: string }[] = [
  { id: 'home', label: 'Keşfet' },
  { id: 'universities', label: 'Üniversiteler' },
  { id: 'departments', label: 'Bölümler' },
  { id: 'events', label: 'Etkinlikler' },
  { id: 'dashboard', label: 'Tercih raporum' },
]

type InfoPageId = 'privacy' | 'purpose' | 'vision' | 'mission'
type InfoPageContent = {
  label: string
  title: string
  introduction: string
  sections: { title: string; body: string }[]
}

const infoPages: Record<InfoPageId, InfoPageContent> = {
  privacy: {
    label: 'GİZLİLİK',
    title: 'Bilgilerin sana ait.',
    introduction: 'ÜniRehber hesabı açmanı istemez. Tercihlerini değerlendirirken hangi verinin nerede saklandığını açıkça anlatır.',
    sections: [
      { title: 'Tarayıcında saklananlar', body: 'Tema seçimin, kaydettiğin üniversiteler ve tamamladığın tercih raporu bu cihazdaki tarayıcı depolamasında tutulur. Başka cihazlarla eşitlenmez; tarayıcı verilerini temizleyerek silebilirsin.' },
      { title: 'Asistan ve yazdıkların', body: 'Asistan şu anda otomatik bir sohbet hizmetine bağlı değildir. Yazdığın mesaj uygulama içinde gösterilir ve sunucuya gönderilmez; sayfayı kapatınca mesaj geçmişi silinir.' },
      { title: 'Dış bağlantılar ve görseller', body: 'Üniversitelerin resmî sitelerine ve Wikimedia Commons görsellerine bağlantı verilir. Bu sayfaları açtığında ilgili hizmet kendi gizlilik kurallarını uygular. Siteyi barındıran hizmet de temel erişim kayıtları tutabilir.' },
    ],
  },
  purpose: {
    label: 'PROJENİN AMACI',
    title: 'Karar verirken yalnız kalma.',
    introduction: 'ÜniRehber, üniversite ve bölüm seçeneklerini daha anlaşılır biçimde keşfetmen için hazırlanmış bağımsız bir öğrenci rehberidir.',
    sections: [
      { title: 'Seçenekleri anlaşılır kılmak', body: 'Üniversite ve bölüm bilgilerini sade bir dille sunar; şehir, kurum türü, eğitim dili ve kariyer alanları gibi ölçütleri karşılaştırmana yardımcı olur.' },
      { title: 'Daha bilinçli tercih yapmak', body: 'Kısa quiz ve karşılaştırma araçları hangi konuları araştırman gerektiğini fark ettirir. Son kararı sen ve ailene destek olan kişiler, güncel resmî bilgilere bakarak verirsiniz.' },
      { title: 'Sınırlarımızı açıkça söylemek', body: 'Buradaki örnekler kabul, başarı sırası, burs veya iş garantisi vermez. Program ve kontenjan bilgileri değişebileceği için resmî kaynakları kontrol etmek gerekir.' },
    ],
  },
  vision: {
    label: 'VİZYON',
    title: 'Her öğrenci için anlaşılır bir rehber.',
    introduction: 'Hayalimiz, nerede yaşarsa yaşasın her öğrencinin seçeneklerini korkmadan sorabildiği ve güvenilir bilgiyle karşılaştırabildiği bir rehber oluşturmak.',
    sections: [
      { title: 'Erişilebilir bilgi', body: 'Karmaşık görünen bölüm ve üniversite bilgilerini herkesin anlayabileceği bir dille sunmak istiyoruz.' },
      { title: 'Şeffaflık', body: 'Bilginin kaynağını ve eksik olduğu noktaları saklamadan göstermek; tahminleri kesin bilgi gibi sunmamak önceliğimiz.' },
      { title: 'Gelişen rehber', body: 'Zaman içinde daha fazla programı kapsayan, güncel kaynaklara dayanan ve öğrencilerin gerçek sorularına yanıt veren bir yapıya dönüşmesini hedefliyoruz.' },
    ],
  },
  mission: {
    label: 'MİSYON',
    title: 'Bilgiyi sadeleştir, seçimi destekle.',
    introduction: 'Misyonumuz, öğrencilere seçeneklerini araştırmaları için sade, tarafsız ve kaynakları görülebilen araçlar sunmak.',
    sections: [
      { title: 'Öğrencinin yanında olmak', body: 'Bölümleri günlük hayattan örneklerle anlatır, karşılaştırmayı kolaylaştırır ve yeni başlayanların da anlayacağı kelimeler kullanırız.' },
      { title: 'Kaynağa yönlendirmek', body: 'Güncel koşullar için üniversitelerin, YÖK Atlas’ın ve ilgili resmî kurumların kaynaklarına ulaşmanı sağlarız.' },
      { title: 'Güvenle geliştirmek', body: 'Kişisel tercihleri mümkün olduğunca cihazında tutar, doğrulayamadığımız bilgi için bunu açıkça söyleriz.' },
    ],
  },
}

type QuizAnswers = Record<string, string>
type QuizQuestion = {
  id: string
  section: string
  title: string
  description: string
  options?: string[]
  select?: boolean
  placeholder?: string
  minLength?: number
  condition?: (answers: QuizAnswers) => boolean
}
type QuizReport = {
  version: 1
  completedAt: string
  completeness: 100
  answered: number
  total: number
  answers: QuizAnswers
  summary: string[]
  openQuestions: string[]
}

const quizQuestionBank: QuizQuestion[] = [
  {
    id: 'motivation', section: 'Niyetin', title: 'Üniversiteye gitme kararının arkasında en çok ne var?',
    description: 'Tek bir cevap seç. Sonraki sorularda bu nedeni daha ayrıntılı açacağız.',
    options: ['İlgimi çeken bir alanda derinleşmek', 'Belirli bir meslek için eğitim almak', 'Daha fazla seçenek ve bağımsızlık kazanmak', 'Ailem veya çevrem üniversite bekliyor', 'Henüz neden istediğimden emin değilim'],
  },
  {
    id: 'why-this-matters', section: 'Niyetin', title: 'Bu karar senin için neden önemli? Kendi cümlelerinle anlat.',
    description: 'Bu cevap eşleştirme puanı üretmez; tercih gerekçeni rapora taşır.',
    placeholder: 'Örneğin: Bir şeyler tasarlamayı seviyorum ve bunu işimde sürdürmek istiyorum…',
    minLength: 25,
  },
  {
    id: 'career-direction', section: 'Gelecek', title: 'Bugün sana en yakın görünen çalışma alanı hangisi?',
    description: 'Meslek adını bilmiyorsan yapmak istediğin işi düşün; fikrinin değişmesi normal.',
    options: ['Bilim, araştırma ve keşif', 'Teknoloji, mühendislik ve üretim', 'Sağlık ve insanlara doğrudan destek', 'İletişim, tasarım ve yaratıcı üretim', 'İşletme, hukuk veya kamu', 'Henüz bir alan seçemedim'],
  },
  {
    id: 'work-style', section: 'Gelecek', title: 'Bir iş gününde hangi etkinlik sana daha çok enerji verir?',
    description: 'Ders adından çok, sık sık yapmaktan sıkılmayacağın işi seç.',
    options: ['Bir problemi araştırıp çözümlemek', 'Bir ürün, yazılım veya düzenek üretmek', 'İnsanlarla konuşup ihtiyaçlarını anlamak', 'Fikirleri görsel veya yazılı anlatmak', 'Planlamak, karar vermek ve sorumluluk almak', 'Henüz bilmiyorum; farklı şeyleri denemek istiyorum'],
  },
  {
    id: 'school-strength', section: 'Öğrenme biçimin', title: 'Şu an okulda hangi tür çalışmalarda daha rahat ilerliyorsun?',
    description: 'Notlarını değil, hangi çalışma biçiminin sana uyduğunu düşün.',
    options: ['Matematik ve analitik problem çözme', 'Fen, deney ve gözlem', 'Okuma, yazma ve tartışma', 'Tasarım, sanat veya proje üretimi', 'Organizasyon ve ekip çalışması', 'Henüz belirgin bir güçlü yanım yok'],
  },
  {
    id: 'learning-style', section: 'Öğrenme biçimin', title: 'Yeni bir konuyu en iyi nasıl öğrenirsin?',
    description: 'Üniversitelerde derslerin işleniş biçimi farklı olabilir.',
    options: ['Kuramı okuyup kendi başıma çalışarak', 'Uygulama, laboratuvar veya atölye yaparak', 'Tartışma, sunum ve ekip çalışmasıyla', 'Önce örnek görüp sonra deneyerek', 'Bunların dengeli karışımıyla'],
  },
  {
    id: 'study-load', section: 'Öğrenme biçimin', title: 'Yoğun ders ve sınav dönemleri hakkında beklentin ne?',
    description: 'Zorlanmamak değil, sürdürülebilir bir tempo seçmek önemli.',
    options: ['Yoğun tempoya hazırım; akademik derinlik önceliğim', 'Düzenli çalışırım ama dengeli bir program isterim', 'İş, aile veya sağlık koşullarım nedeniyle esnekliğe ihtiyacım var', 'Henüz üniversite temposunu kestiremiyorum'],
  },
  {
    id: 'practice', section: 'Öğrenme biçimin', title: 'Uygulamalı eğitim senin için ne kadar önemli?',
    description: 'Staj, proje, klinik, atölye ve laboratuvar gibi deneyimleri düşün.',
    options: ['Olmazsa olmaz; işi yaparak öğrenmek istiyorum', 'Teoriyle birlikte güçlü uygulama olsun', 'Teori ve araştırma benim için daha önemli', 'Bölüme göre değişir; şu an bilmiyorum'],
  },
  {
    id: 'institution-type', section: 'Üniversite ortamı', title: 'Üniversite türü konusunda şu anki yaklaşımın ne?',
    description: 'Bu tercih, tek başına üniversitenin sana uygunluğunu belirlemez.',
    options: ['Devlet üniversitesi önceliğim', 'Vakıf üniversitesini ancak burs ve ücret koşulları uygunsa düşünürüm', 'İki türü de karşılaştırabilirim', 'Henüz bilgi edinmedim'],
  },
  {
    id: 'budget-priority', section: 'Üniversite ortamı', title: 'Eğitim ve yaşam masrafı kararını nasıl etkiler?',
    description: 'Aile gelirini veya özel bir miktarı paylaşman gerekmiyor.',
    options: ['Düşük maliyet şart; ücretli seçenek uygun değil', 'Burs olmadan vakıf üniversitesi düşünemem', 'Burs ve toplam maliyete göre karar veririm', 'Masrafı ailemle birlikte daha sonra netleştireceğim'],
  },
  {
    id: 'scholarship-needs', section: 'Üniversite ortamı', title: 'Burs ararken hangi koşulu özellikle doğrulamak istersin?',
    description: 'Bursların kapsamı ve devam şartları kuruma göre değişir.',
    condition: (answers) => ['Vakıf üniversitesini ancak burs ve ücret koşulları uygunsa düşünürüm', 'Burs olmadan vakıf üniversitesi düşünemem', 'Burs ve toplam maliyete göre karar veririm'].includes(answers['institution-type']) || ['Burs olmadan vakıf üniversitesi düşünemem', 'Burs ve toplam maliyete göre karar veririm'].includes(answers['budget-priority']),
    options: ['Bursun kaç yıl sürdüğü ve hangi şartlarda kesildiği', 'Eğitim ücretinin dışında kalan masraflar', 'Bursun başarı veya devam şartları', 'Önce burs seçeneklerini öğrenmem gerekiyor'],
  },
  {
    id: 'city-preference', section: 'Şehir ve yaşam', title: 'Hangi şehir düzeni sana daha uygun geliyor?',
    description: 'Şehir seçimi; ulaşım, masraf, aileye yakınlık ve sosyal yaşamı etkiler.',
    options: ['Büyükşehir; daha çok imkân ve hareketlilik', 'Daha küçük ve sakin bir öğrenci şehri', 'Aileme veya yaşadığım yere yakın bir şehir', 'Şehirden çok bölüm ve kampüs önemli', 'Henüz şehir seçemiyorum'],
  },
  {
    id: 'preferred-region', section: 'Şehir ve yaşam', title: 'Hangi bölgede okumak istersin?',
    description: 'Seçtiğin bölgenin dışındaki programlar önerilere alınmaz. İl de seçersen iki koşul birlikte uygulanır.',
    options: ['Bölge fark etmez', ...Object.keys(regionCities)], select: true,
  },
  {
    id: 'preferred-city', section: 'Şehir ve yaşam', title: 'Özellikle okumak istediğin bir il var mı?',
    description: 'Bir il seçebilir, şehir fark etmez diyebilir veya henüz karar vermediğini belirtebilirsin.',
    options: ['Şehir fark etmez', 'Henüz karar vermedim', ...Array.from(new Set(universities.map((university) => university.city))).sort((a, b) => a.localeCompare(b, 'tr'))],
    select: true,
  },
  {
    id: 'relocation', section: 'Şehir ve yaşam', title: 'Üniversite için başka bir şehre taşınmaya ne kadar açıksın?',
    description: 'Taşınma kararında barınma ve masrafı ayrıca ele alacağız.',
    options: ['Evet; uygun bölüm için taşınabilirim', 'Belirli şehirlere veya koşullara bağlı', 'Mümkünse ailemin yanında kalmak istiyorum', 'Henüz bilmiyorum; koşulları görmem gerekir'],
  },
  {
    id: 'location-boundary', section: 'Şehir ve yaşam', title: 'Şehir konusunda hangi sınırın senin için önemli?',
    description: 'İl adı, bölge veya ulaşım süresi yazabilirsin. Bilmiyorsan “henüz karar vermedim” yaz.',
    condition: (answers) => ['Aileme veya yaşadığım yere yakın bir şehir', 'Mümkünse ailemin yanında kalmak istiyorum', 'Belirli şehirlere veya koşullara bağlı'].includes(answers['city-preference']) || ['Mümkünse ailemin yanında kalmak istiyorum', 'Belirli şehirlere veya koşullara bağlı'].includes(answers.relocation),
    placeholder: 'Örneğin: Ege Bölgesi; eve ulaşım 3 saati geçmesin…',
    minLength: 8,
  },
  {
    id: 'housing', section: 'Şehir ve yaşam', title: 'Barınma için şu an hangi seçenek gerçekçi görünüyor?',
    description: 'Yurt kapasitesi, ücret ve başvuru koşulları her yıl yeniden doğrulanmalı.',
    options: ['Ailemle kalacağım; taşınmayacağım', 'Üniversite veya KYK yurdu önceliğim', 'Özel yurt veya paylaşımlı ev olabilir', 'Burs/barınma desteği olmadan taşınmam zor', 'Henüz araştırmadım'],
  },
  {
    id: 'housing-followup', section: 'Şehir ve yaşam', title: 'Barınma seçeneğinde önce neyi güvenceye alman gerekiyor?',
    description: 'Bu not raporda kontrol listesi olarak saklanacak.',
    condition: (answers) => ['Burs/barınma desteği olmadan taşınmam zor', 'Üniversite veya KYK yurdu önceliğim', 'Henüz araştırmadım'].includes(answers.housing),
    options: ['Yurt çıkma olasılığı ve başvuru takvimi', 'Barınma ücretinin toplam bütçeye etkisi', 'Kampüs-yurt ulaşımı ve güvenlik', 'Önce şehir ve yurt seçeneklerini araştırmam gerekiyor'],
  },
  {
    id: 'language', section: 'Eğitim ve olanaklar', title: 'Eğitim dili konusunda hangi seçeneğe daha yakınsın?',
    description: 'Eğitim dili, hazırlık ve ders kaynakları bölümden bölüme değişebilir.',
    options: ['İngilizce eğitim istiyorum; hazırlığa da açığım', 'Türkçe eğitimde daha rahat ederim', 'İki dildeki programlara da açığım', 'Dilin bölüm bazında değiştiğini bilmiyordum'],
  },
  {
    id: 'international', section: 'Eğitim ve olanaklar', title: 'Yurt dışı deneyimi üniversite kararında ne kadar yer tutuyor?',
    description: 'Erasmus ve değişim koşulları için resmî başvuru şartları incelenmeli.',
    options: ['Çok önemli; değişim veya ortak program ararım', 'Olursa iyi; kararımı tek başına belirlemez', 'Staj veya araştırma için uluslararası bağlantı ararım', 'Şu an önceliğim değil', 'Henüz bilgim yok'],
  },
  {
    id: 'internship', section: 'Eğitim ve olanaklar', title: 'Staj ve iş deneyimi beklentin ne?',
    description: 'Stajların zorunlu olup olmadığı ve ücret durumu ayrıca doğrulanmalı.',
    options: ['Zorunlu staj ve sektör bağlantısı arıyorum', 'Ders sırasında proje ve uygulama fırsatı önemli', 'Araştırma veya akademik deneyim daha önemli', 'Önce hangi kariyere yöneleceğimi netleştirmeliyim'],
  },
  {
    id: 'campus-life', section: 'Günlük yaşam', title: 'Kampüs ve sosyal yaşam sana nasıl hissettirmeli?',
    description: 'Ders dışındaki günlük hayatını da tercih kararına kat.',
    options: ['Kulüpler, spor ve etkinlikler canlı olsun', 'Sakin, odaklanabileceğim bir ortam olsun', 'Kampüs şehir hayatının içinde olsun', 'Önemli olanaklar olsun ama önceliğim bölüm', 'Erişilebilirlik veya sağlık desteği benim için belirleyici'],
  },
  {
    id: 'commute', section: 'Günlük yaşam', title: 'Ulaşım konusunda hangi koşul senin için önemli?',
    description: 'Kampüs-yurt-şehir arası ulaşım günlük hayatı doğrudan etkiler.',
    options: ['Toplu taşımaya yakınlık önemli', 'Kampüs ve yurt birbirine yakın olmalı', 'Uzun yol sorun değil; bölüm buna değebilir', 'Ulaşım maliyeti veya erişilebilirlik kısıtım var', 'Henüz bilmiyorum'],
  },
  {
    id: 'dealbreakers', section: 'Karar ölçütlerin', title: 'Bir üniversiteyi senin için kesinlikle uygunsuz yapacak şey ne?',
    description: 'Bir veya birkaç konuyu yaz. Yoksa “henüz belirlemedim” yazabilirsin.',
    placeholder: 'Örneğin: Yurt garantisi olmaması, çok yüksek ücret veya ailemden çok uzak olması…',
    minLength: 8,
  },
  {
    id: 'tradeoff', section: 'Karar ölçütlerin', title: 'İki iyi seçenek farklı yönlerden güçlüyse hangisini öne alırsın?',
    description: 'Bu soru kararını neyin yönettiğini görünür kılar.',
    options: ['İstediğim bölüm, şehir tercihinden önce gelir', 'Uygun şehir ve yaşam koşulları, küçük bölüm farklarından önce gelir', 'Bütçe ve burs güvencesi önce gelir', 'İş/staj imkânı önce gelir', 'Şu an aralarında seçim yapamam'],
  },
  {
    id: 'final-reason', section: 'Karar ölçütlerin', title: 'Karar verirken kendine hatırlatmak istediğin en önemli şey ne?',
    description: 'Bu cümle, oluşturulan tercih yeterlilik raporunda yer alacak.',
    placeholder: 'Örneğin: Sırf adı popüler diye değil, günlük hayatıma uyduğu için seçmeliyim…',
    minLength: 20,
  },
]

function getQuizQuestions(answers: QuizAnswers) {
  return quizQuestionBank.filter((question) => !question.condition || question.condition(answers))
}

function isQuestionAnswered(question: QuizQuestion, answer: string | undefined) {
  if (!answer?.trim()) return false
  return question.minLength ? answer.trim().length >= question.minLength : true
}

function loadSavedQuizReport(): QuizReport | null {
  try {
    const saved = window.localStorage.getItem('unirehber-quiz-report')
    if (!saved) return null
    const report = JSON.parse(saved) as QuizReport
    return report.version === 1 && report.completeness === 100 ? report : null
  } catch {
    return null
  }
}

function createQuizReport(answers: QuizAnswers, questions: QuizQuestion[]): QuizReport {
  const summary = [
    `Tercih gerekçen: ${answers['why-this-matters']}`,
    `Üniversiteye gitme motivasyonun: ${answers.motivation}`,
    `Şu anki kariyer yönün: ${answers['career-direction']}`,
    `Öncelik verdiğin çalışma biçimi: ${answers['work-style']}`,
    `İl tercihin: ${answers['preferred-city']}`,
    `Kararındaki temel ödünleşim: ${answers.tradeoff}`,
    `Sana uygun olmayan koşul: ${answers.dealbreakers}`,
    `Kendine hatırlatmak istediğin: ${answers['final-reason']}`,
  ]
  const openQuestions = [
    ['career-direction', 'Kariyer alanın henüz net değil; birkaç alanı ders ve proje deneyimiyle araştır.'],
    ['city-preference', 'Şehir tercihin henüz net değil; ulaşım, barınma ve yaşam maliyetini karşılaştır.'],
    ['preferred-city', 'Henüz bir il seçmedin; şehirleri ulaşım, barınma ve bölüm seçenekleriyle karşılaştır.'],
    ['relocation', 'Taşınma kararın net değil; yurt ve bütçe koşulları netleşince yeniden değerlendir.'],
    ['institution-type', 'Üniversite türü tercihin net değil; devlet ve vakıf seçeneklerini aynı ölçütlerle karşılaştır.'],
    ['international', 'Uluslararası fırsatların önceliği net değil; bölümün değişim ve staj şartlarını incele.'],
  ].flatMap(([key, note]) => {
    const answer = answers[key]
    return answer?.includes('Henüz') || answer?.includes('bilmiyorum') || answer?.includes('netleştirmeliyim')
      ? [note]
      : []
  })

  return {
    version: 1,
    completedAt: new Date().toISOString(),
    completeness: 100,
    answered: questions.length,
    total: questions.length,
    answers,
    summary,
    openQuestions,
  }
}

function universityDisplayName(name: string) {
  const cleanName = (value: string) => normalizeSearchText(value.replace(/\s*\([^)]*\)/g, ' '))
  const directoryMatch = universities.find((university) => cleanName(university.name) === cleanName(name))
  if (directoryMatch) return directoryMatch.name
  return name.toLocaleLowerCase('tr').replace(/(^|\s)\p{L}/gu, (letter) => letter.toLocaleUpperCase('tr'))
}

function formatAdmissionScore(score: number | null) {
  return score === null ? 'Veri yok' : score.toLocaleString('tr-TR', { maximumFractionDigits: 5 })
}

function formatAdmissionRank(rank: number | null) {
  return rank === null ? 'Veri yok' : rank.toLocaleString('tr-TR')
}

function downloadQuizReport(
  report: QuizReport,
  questions: QuizQuestion[],
  recommendations: ProgramRecommendation[],
  searchResult: YokProgramSearchResponse | null,
  searchError: string,
) {
  const recommendationLines = recommendations.length
    ? recommendations.flatMap(({ program, reasons, caveats }, index) => [
      `${index + 1}. ${program.programName} — ${universityDisplayName(program.universityName)}, ${program.city}`,
      `Kurum türü / puan türü / dil: ${program.universityType} / ${program.scoreType} / ${program.language || 'Veri yok'}`,
      `Eşleşme gerekçeleri: ${reasons.join('; ')}`,
      ...(caveats.length ? [`Veri notu: ${caveats.join(' ')}`] : []),
      ...program.years.map((year) => `${year.year}: taban puan ${formatAdmissionScore(year.baseScore)}; başarı sırası ${formatAdmissionRank(year.successRank)}; kontenjan ${year.quota ?? 'Veri yok'}`),
      ...(program.minimumSuccessRank !== null || program.minimumSuccessRankCondition ? [
        `YÖK kılavuzundaki asgari başarı sırası: ${formatAdmissionRank(program.minimumSuccessRank)}`,
        ...(program.minimumSuccessRankCondition ? [program.minimumSuccessRankCondition] : []),
      ] : []),
      `Kaynak: ${program.sourceUrl}`,
      '',
    ])
    : ['Seçili anahtar kelimelerle eşleşen program bulunamadı. Bu, uygun bölüm olmadığı anlamına gelmez; anahtar kelimeleri veya alan tercihini gözden geçir.', '']
  const content = [
    'ÜNİREHBER — TERCİH RAPORU',
    `Hazırlanma tarihi: ${new Date(report.completedAt).toLocaleString('tr-TR')}`,
    `Profil yanıtları: ${report.answered}/${report.total}`,
    '',
    'TERCİH ÖZETİ',
    ...report.summary,
    '',
    'YANITLARIN',
    ...questions.flatMap((question) => [
      `${question.title}\r\n${report.answers[question.id] ?? 'Yanıt yok'}`,
      '',
    ]),
    ...(report.openQuestions.length ? ['KARAR ÖNCESİ NETLEŞTİRİLECEKLER', ...report.openQuestions, ''] : []),
    'ANAHTAR KELİMELERLE EŞLEŞEN PROGRAMLAR',
    ...recommendationLines,
    searchResult
      ? `Veri kaynağı: ${searchResult.source}, ${searchResult.dataYear} kılavuzu. Son sorgu: ${new Date(searchResult.retrievedAt).toLocaleString('tr-TR')}.`
      : `Veri kaynağı durumu: ${searchError || 'Bu profil için YÖK Atlas program sorgusu yapılmadı veya eşleşen program bulunamadı.'}`,
    'Not: Taban puanı, o yıl programa yerleşen son adayın puanıdır; gelecek yıl için baraj veya kabul garantisi değildir. Kontenjan ve puanlar program, yıl ve burs türüne göre değişir.',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'unirehber-tercih-raporu.txt'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <span aria-hidden="true" className="arrow">{diagonal ? '↗' : '→'}</span>
}

function BrandMark() {
  return <span aria-hidden="true" className="brand-mark">ü</span>
}

function UniversityMark({ university, index = 0 }: { university: University; index?: number }) {
  return (
    <span className={`university-mark mark-${index % 5}`} aria-hidden="true">
      {university.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
    </span>
  )
}

function App() {
  const [theme, setTheme] = useState<'midnight' | 'light' | 'warm'>(() => {
    try {
      const saved = window.localStorage.getItem('unirehber-theme')
      if (saved === 'midnight' || saved === 'light' || saved === 'warm') return saved
      return 'warm'
    } catch {
      return 'midnight'
    }
  })
  const [page, setPage] = useState<Page>('home')
  const [query, setQuery] = useState('')
  const [city, setCity] = useState('Tümü')
  const [kind, setKind] = useState('Tümü')
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem('unirehber-favorites')
      return saved ? JSON.parse(saved) as string[] : []
    } catch {
      return []
    }
  })
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [quizStep, setQuizStep] = useState(0)
  const [recommendationSlide, setRecommendationSlide] = useState(0)
  const [answers, setAnswers] = useState<QuizAnswers>({})
  const [programSearchResult, setProgramSearchResult] = useState<YokProgramSearchResponse | null>(null)
  const [programSearchStatus, setProgramSearchStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [programSearchError, setProgramSearchError] = useState('')
  const [programSearchAttempt, setProgramSearchAttempt] = useState(0)
  const [savedQuizReport, setSavedQuizReport] = useState<QuizReport | null>(loadSavedQuizReport)
  const [reportSaveError, setReportSaveError] = useState(false)
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [assistantView, setAssistantView] = useState<'faq' | 'chat'>('faq')
  const [assistantText, setAssistantText] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [departmentId, setDepartmentId] = useState('')
  const [universityId, setUniversityId] = useState('')
  const [language, setLanguage] = useState('')
  const [programId, setProgramId] = useState('')
  const [sortBy, setSortBy] = useState('directory')
  const [messages, setMessages] = useState<{ role: 'user' | 'bot'; text: string }[]>([
    { role: 'bot', text: 'Merhaba! Üniversite veya bölüm hakkında merak ettiğin konuyu yaz. Kesin bilgi için resmî kaynakları birlikte kontrol edelim.' },
  ])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme === 'midnight' ? 'dark' : 'light'
    try {
      window.localStorage.setItem('unirehber-theme', theme)
    } catch {
      // Keep the in-memory preference if browser storage is unavailable.
    }
  }, [theme])

  const filteredUniversities = useMemo(() => universities.filter((university) => (
    (city === 'Tümü' || university.city === city)
    && (kind === 'Tümü' || university.type === kind)
    && (!language || university.languages.includes(language))
    && (!programId || departments.find(d => d.id === programId)?.universityIds.includes(university.id))
    && university.name.toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr'))
  )).sort((a, b) => sortBy === 'name' ? a.name.localeCompare(b.name, 'tr') : 0), [city, kind, query, language, programId, sortBy])

  const toggleFavorite = (id: string) => {
    setFavorites((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
      window.localStorage.setItem('unirehber-favorites', JSON.stringify(next))
      return next
    })
  }

  const toggleCompare = (id: string) => {
    setCompareIds((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id)
      return current.length < 3 ? [...current, id] : current
    })
  }

  const goTo = (destination: Page) => {
    setPage(destination)
    setAssistantOpen(false)
    setDepartmentId('')
    setMobileMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const themeToggle = (mobile = false) => (
    <details className={'theme-select' + (mobile ? ' mobile-theme-toggle' : '')} onKeyDown={event => { if(event.key === 'Escape') { event.currentTarget.open = false; event.currentTarget.querySelector('summary')?.focus() } }}>
      <summary aria-label="Renk temasını seç"><span className={'theme-dot ' + theme}/><span>{theme === 'warm' ? 'Warm' : theme === 'light' ? 'Light' : 'Midnight'}</span><span className="theme-chevron" aria-hidden="true">⌄</span></summary>
      <div className="theme-options" role="group" aria-label="Renk temaları">
        {(['warm','midnight','light'] as const).map(value => <button key={value} aria-pressed={theme === value} onClick={event => { setTheme(value); event.currentTarget.closest('details')!.open = false }} type="button"><span className={'theme-dot ' + value}/><span>{value === 'warm' ? 'Warm · Editorial' : value === 'midnight' ? 'Midnight · Cinematic' : 'Light · Swiss Modern'}</span></button>)}
      </div>
    </details>
  )

  useEffect(() => {
    if (page !== 'quiz') return
    try {
      if (quizStep >= getQuizQuestions(answers).length) localStorage.removeItem('unirehber-draft')
      else localStorage.setItem('unirehber-draft', JSON.stringify({ answers, quizStep }))
    } catch { /* The current session remains usable without browser storage. */ }
  }, [answers, quizStep, page])

  const startQuiz = () => {
    setAnswers({})
    setQuizStep(0)
    setRecommendationSlide(0)
    setProgramSearchResult(null)
    setProgramSearchStatus('idle')
    setProgramSearchError('')
    setProgramSearchAttempt(0)
    setReportSaveError(false)
    try {
      const draft = JSON.parse(localStorage.getItem('unirehber-draft') || 'null')
      if (draft?.answers && typeof draft.answers === 'object' && Object.values(draft.answers).every(value => typeof value === 'string')) {
        const questions = getQuizQuestions(draft.answers)
        if (Number.isInteger(draft.quizStep) && draft.quizStep >= 0 && draft.quizStep < questions.length) {
          setAnswers(draft.answers)
          setQuizStep(draft.quizStep)
        }
      }
    } catch { /* Invalid or unavailable drafts start from the first question. */ }
    goTo('quiz')
  }

  const activeQuizQuestions = useMemo(() => getQuizQuestions(answers), [answers])
  const currentQuestion = activeQuizQuestions[quizStep]
  const quizComplete = !currentQuestion
    && activeQuizQuestions.length > 0
    && activeQuizQuestions.every((question) => isQuestionAnswered(question, answers[question.id]))
  const quizCoverage = activeQuizQuestions.length
    ? Math.round((activeQuizQuestions.filter((question) => isQuestionAnswered(question, answers[question.id])).length / activeQuizQuestions.length) * 100)
    : 0

  const submitQuizAnswer = (answer: string) => {
    if (!currentQuestion || !isQuestionAnswered(currentQuestion, answer)) return
    const rawAnswers = { ...answers, [currentQuestion.id]: answer.trim() }
    const nextQuestionIds = new Set(getQuizQuestions(rawAnswers).map((question) => question.id))
    const nextAnswers = Object.fromEntries(
      Object.entries(rawAnswers).filter(([id]) => nextQuestionIds.has(id)),
    )
    const nextQuestions = getQuizQuestions(nextAnswers)
    const currentIndex = nextQuestions.findIndex((question) => question.id === currentQuestion.id)
    const nextStep = currentIndex + 1
    setAnswers(nextAnswers)

    if (nextStep >= nextQuestions.length) {
      const report = createQuizReport(nextAnswers, nextQuestions)
      setQuizStep(nextQuestions.length)
      setRecommendationSlide(0)
      setProgramSearchResult(null)
      setProgramSearchError('')
      setProgramSearchStatus(buildProgramKeywordRules(nextAnswers).length > 0 ? 'loading' : 'ready')
      setSavedQuizReport(report)
      try {
        window.localStorage.setItem('unirehber-quiz-report', JSON.stringify(report))
        setReportSaveError(false)
      } catch {
        setReportSaveError(true)
      }
      return
    }

    setQuizStep(nextStep)
  }

  const goToPreviousQuizQuestion = () => {
    if (quizStep <= 0) return
    setQuizStep((step) => step - 1)
  }

  const locationConstraint = useMemo(() => getLocationConstraint(answers), [answers])
  const programKeywordRules = useMemo(() => buildProgramKeywordRules(answers), [answers])
  const programSearchTerms = useMemo(() => getProgramSearchTerms(programKeywordRules), [programKeywordRules])
  const programSearchUrl = useMemo(() => {
    if (programSearchTerms.length === 0) return null
    const params = new URLSearchParams()
    programSearchTerms.forEach((keyword) => params.append('keyword', keyword))
    locationConstraint.cities?.forEach(city => params.append('city', city))
    return `/api/yok-programs?${params.toString()}`
  }, [locationConstraint, programSearchTerms])

  useEffect(() => {
    if (!quizComplete) return
    const controller = new AbortController()
    let active = true

    setProgramSearchResult(null)
    setRecommendationSlide(0)
    setProgramSearchError('')
    if (locationConstraint.issue) {
      setProgramSearchError(locationConstraint.issue)
      setProgramSearchStatus('error')
      return () => controller.abort()
    }
    setProgramSearchStatus(programSearchUrl ? 'loading' : 'ready')
    if (!programSearchUrl) {
      return () => {
        active = false
        controller.abort()
      }
    }

    fetch(programSearchUrl, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json() as YokProgramSearchResponse & { error?: string }
        if (!response.ok) throw new Error(data.error ?? `Program verisi alınamadı (HTTP ${response.status}).`)
        if (!Array.isArray(data.programs)) throw new Error('YÖK Atlas yanıt biçimi beklenenden farklı.')
        return data
      })
      .then((data) => {
        if (!active) return
        setProgramSearchResult(data)
        setProgramSearchStatus('ready')
      })
      .catch((error: unknown) => {
        if (!active || (error instanceof DOMException && error.name === 'AbortError')) return
        setProgramSearchError(error instanceof Error ? error.message : 'Program verisi alınırken beklenmeyen bir hata oluştu.')
        setProgramSearchStatus('error')
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [quizComplete, programSearchUrl, programSearchAttempt, locationConstraint])

  const matchingPrograms = useMemo(
    () => rankPrograms(programSearchResult?.programs ?? [], programKeywordRules, answers),
    [programSearchResult, programKeywordRules, answers],
  )
  const activeRecommendation = matchingPrograms[recommendationSlide]

  const sendAssistant = () => replyToQuestion(assistantText.trim())

  const replyToQuestion = (text: string) => {
    if (!text) return
    setAssistantText('')
    setMessages((current) => [
      ...current,
      { role: 'user', text },
      { role: 'bot', text: faqItems.find(item => normalizeSearchText(item.question) === normalizeSearchText(text))?.answer ?? 'Bu konuda elimizde doğrulanmış, güncel bir yanıt yok. Üniversitenin resmî sayfasından veya YÖK Atlas’tan kontrol etmeni öneririm.' },
    ])
  }

  const renderUniversityCard = (university: University, index: number, detailed = false) => (
    <article className={detailed ? 'university-card detailed-card' : 'university-card'} key={university.id}>
      <div className={`university-card-image${universityImages[university.id] ? '' : ' no-image'}`}>
        {universityImages[university.id] && (
          <img
            alt={`${university.name} kampüsünden bir görünüm`}
            decoding="async"
            loading="lazy"
            src={universityImages[university.id].src}
          />
        )}
        <div className="university-card-top">
          <UniversityMark university={university} index={index} />
        <button
          aria-label={favorites.includes(university.id) ? `${university.name} favorilerden çıkar` : `${university.name} favorilere ekle`}
          aria-pressed={favorites.includes(university.id)}
          className={`save-button${favorites.includes(university.id) ? ' is-saved' : ''}`}
          onClick={() => toggleFavorite(university.id)}
          type="button"
        >
          {favorites.includes(university.id) ? '♥' : '♡'}
        </button>
        </div>
        {universityImages[university.id] && (
          <a
            className="image-credit"
            href={universityImages[university.id].sourceUrl}
            rel="noreferrer"
            target="_blank"
          >
            Fotoğraf: {universityImages[university.id].credit}
          </a>
        )}
      </div>
      <div className="university-card-copy">
        <div className="university-meta"><span>{university.city}</span><span className="meta-dot" />{university.type}</div>
        <h3><button className="university-name-link" onClick={() => {setUniversityId(university.id); goTo('university')}}>{university.name}</button></h3>
        <p>{university.languages.length ? `${university.languages.join(' · ')} eğitim seçenekleri` : 'Eğitim dili bölüm ve programa göre değişir'}</p>
      </div>
      {detailed && (
        <div className="card-details">
          <div><span>Kampüs</span><p>{university.campus}</p></div>
          <div><span>Barınma</span><p>{university.housing}</p></div><details><summary>Üniversite ayrıntıları</summary><p>{university.scholarship}</p><p>Kayıttaki bölümler: {departments.filter(d => d.universityIds.includes(university.id)).map(d => d.name).join(", ") || "Bilgi bekleniyor"}</p><p>Son kaynak kontrolü: {university.lastChecked}</p></details>
        </div>
      )}
      <div className="university-card-footer">
        <a href={university.sourceUrl} rel="noreferrer" target="_blank">Resmî kaynağı incele <Arrow diagonal /></a>
        {detailed && (
          <button
            aria-pressed={compareIds.includes(university.id)}
            className={`compare-toggle${compareIds.includes(university.id) ? ' selected' : ''}`}
            onClick={() => toggleCompare(university.id)}
            type="button"
          >
            {compareIds.includes(university.id) ? 'Seçildi' : 'Karşılaştır +'}
          </button>
        )}
      </div>
    </article>
  )

  const staticPage = page === 'privacy' || page === 'purpose' || page === 'vision' || page === 'mission'
    ? infoPages[page]
    : null

  return (
    <div className={page === 'quiz' ? 'site-shell quiz-shell' : 'site-shell'} data-theme={theme}>
      <header className="site-header">
        <div className="header-inner">
          <button aria-label="ÜniRehber ana sayfa" className="brand" onClick={() => goTo('home')} type="button">
            <BrandMark />
            <span>üni<span className="brand-light">rehber</span></span>
          </button>
          <button
            aria-controls="main-navigation" aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Menüyü kapat' : 'Menüyü aç'}
            className="menu-toggle"
            onClick={() => setMobileMenuOpen((open) => !open)}
            type="button"
          >
            <span /><span />
          </button>
          <nav id="main-navigation" aria-label="Ana navigasyon" className={mobileMenuOpen ? 'main-nav is-open' : 'main-nav'}>
            {navigation.map((item) => (
              <button
                className={page === item.id ? 'nav-link current' : 'nav-link'}
                aria-current={page === item.id ? 'page' : undefined}
                key={item.id}
                onClick={() => goTo(item.id)}
                type="button"
              >
                {item.label}
              </button>
            ))}
            <button className="nav-link mobile-theme-toggle" onClick={() => goTo('favorites')}>Kaydedilenler</button>{themeToggle(true)}
            <button className="nav-quiz mobile-quiz" onClick={startQuiz} type="button">Uyumunu keşfet</button>
          </nav>
          <div className="header-actions">
            <button className="header-favorites" onClick={() => goTo('favorites')} type="button">
              Kaydedilenler{favorites.length > 0 && <span>{favorites.length}</span>}
            </button>
            {themeToggle()}
            <button className="nav-quiz" onClick={startQuiz} type="button">Uyumunu keşfet</button>
          </div>
        </div>
      </header>

      <a className="skip-link" href="#main-content">İçeriğe geç</a>
      <main id="main-content" tabIndex={-1}>
        {page === 'home' && <Landing
          go={goTo}
          city={name => { setCity(name); setQuery(''); setKind('Tümü'); setLanguage(''); setProgramId(''); goTo('universities') }}
          department={id => { goTo('departments'); setDepartmentId(id) }}
          quiz={answer => { startQuiz(); if (answer) { setAnswers({ motivation: answer }); setQuizStep(1) } }}
          firstQuestion={quizQuestionBank[0]}
          ask={question => { replyToQuestion(question); setAssistantOpen(true); setAssistantView('chat') }}
        />}

        {page === 'university' && universities.filter(item => item.id === universityId).map(item => <UniversityDetail key={item.id} university={item} saved={favorites.includes(item.id)} compared={compareIds.includes(item.id)} compareFull={compareIds.length >= 3} back={() => goTo('universities')} save={() => toggleFavorite(item.id)} compare={() => toggleCompare(item.id)} department={id => {goTo('departments');setDepartmentId(id)}}/>)}

        {page === 'universities' && (
          <section className="directory-page section-wrap">
            <div className="page-intro"><span className="section-kicker">KEŞFET</span><h1>Üniversite dünyası<br /><em>bir tık uzağında.</em></h1><p>Şehrine, üniversite türüne veya adına göre araştırmana başla.</p><div className="directory-source-note"><strong>{universities.length} üniversite · {new Set(universities.map((university) => university.city)).size} il</strong><span>YÖK Atlas verileriyle hazırlanmış dizin. Güncel bölüm ve tercih bilgileri için her üniversitenin resmî kaynağını kontrol et.</span></div></div>
            <div className="directory-tools">
              <label className="search-field"><span aria-hidden="true">⌕</span><input aria-label="Üniversite ara" onChange={(event) => setQuery(event.target.value)} placeholder="Üniversite adı ara..." value={query} /></label>
              <label><span className="sr-only">Şehre göre filtrele</span><select onChange={(event) => setCity(event.target.value)} value={city}><option value="Tümü">Tüm şehirler</option>{[...new Set(universities.map((university) => university.city))].sort().map((item) => <option key={item}>{item}</option>)}</select></label>
              <label><span className="sr-only">Üniversite türüne göre filtrele</span><select onChange={(event) => setKind(event.target.value)} value={kind}><option value="Tümü">Tüm türler</option><option>Devlet</option><option>Vakıf</option></select></label>
              <label><span className="sr-only">Eğitim dili</span><select value={language} onChange={e => setLanguage(e.target.value)}><option value="">Tüm diller</option><option>Türkçe</option><option>İngilizce</option></select></label>
              <label><span className="sr-only">Bölüm</span><select value={programId} onChange={e => setProgramId(e.target.value)}><option value="">Tüm bölümler</option>{departments.map(d => <option value={d.id} key={d.id}>{d.name}</option>)}</select></label>
              <label><span className="sr-only">Sıralama</span><select value={sortBy} onChange={e => setSortBy(e.target.value)}><option value="directory">Dizin sırası</option><option value="name">Ada göre sırala</option></select></label>
              <span className="result-count">{filteredUniversities.length} sonuç</span>
            </div>
            <div className="directory-grid">{filteredUniversities.map((university, index) => renderUniversityCard(university, index, true))}</div>
            {filteredUniversities.length === 0 && <div className="empty-state"><span>⌕</span><h2>Aramana uygun sonuç bulamadık.</h2><p>Filtreleri değiştirmeyi veya başka bir isimle aramayı dene.</p><button className="button-text" onClick={() => { setQuery(''); setCity('Tümü'); setKind('Tümü'); setLanguage(''); setProgramId('') }} type="button">Filtreleri temizle <Arrow /></button></div>}
            {compareIds.length > 0 && <div className="compare-bar"><span><strong>{compareIds.length}</strong> üniversite karşılaştırma listende</span><button className="button-primary" onClick={() => goTo('compare')} type="button">Karşılaştırmayı aç <Arrow /></button></div>}
          </section>
        )}

        {page === 'departments' && (
          <section className="directory-page section-wrap">
            <div className="page-intro"><span className="section-kicker">BÖLÜM REHBERİ</span><h1>Merak ettiğin<br /><em>ne varsa, oradan başla.</em></h1><p>Farklı alanları tanı, mezuniyet sonrası olası kariyer yollarını incele.</p></div>
            <aside className="career-guide-note">
              <span>{careerGuideSummary.institution} · {careerGuideSummary.publicationYear}</span>
              <strong>Rehberde {careerGuideSummary.programCount} program var</strong>
              <p>Kitap; {careerGuideSummary.topics.join(', ').toLocaleLowerCase('tr')} hakkında bilgi sunar. Aşağıdaki kartlar şu an sistemde tanıtımı bulunan {departments.length} bölümü sade bir dille açıklar. Rehber 2021 basımı olduğu için güncel müfredat ve koşulları üniversitelerin resmî kaynaklarından doğrula.</p>
            </aside>
            <div className="department-directory">
              {departmentId && <button className="text-link" onClick={() => setDepartmentId('')}>Tüm bölümleri göster</button>}
              {departments.filter(d => !departmentId || d.id === departmentId).map((department, index) => (
                <article className="department-card" key={department.id}>
                  <div className="department-card-heading">
                    <span className={`department-symbol symbol-${index % 4}`}>{department.name.slice(0, 1)}</span>
                    <span className="section-kicker">{department.faculty}</span>
                  </div>
                  <h2>{department.name}</h2>
                  <p className="department-description">{department.description}</p>
                  {departmentId && <section className="offered-universities"><h3>Rehberdeki üniversite seçenekleri</h3>{universities.filter(u => department.universityIds.includes(u.id)).map(u => <button key={u.id} onClick={() => {setUniversityId(u.id);goTo('university')}}>{u.name}<span>{u.city}</span></button>)}</section>}
                  <div className="department-facts">{department.degree} <span>·</span> {department.duration} yıl <span>·</span> Eğitim dili: {department.language}</div>
                  <div className="department-careers">
                    <span>BU EĞİTİMLE NELER YAPABİLİRSİN?</span>
                    <p>{department.careers.join(' · ')}</p>
                  </div>
                  {!departmentId && <button className="text-link department-detail-button" onClick={() => {setDepartmentId(department.id);window.scrollTo({top:0,behavior:'instant'})}}>Bölümü keşfet</button>}<a className="department-source" href={department.sourceUrl} rel="noreferrer" target="_blank">Program kaynağını incele <Arrow diagonal /></a>
                </article>
              ))}
            </div>
          </section>
        )}

        {page === 'quiz' && (
          <section className="quiz-page quiz-focused section-wrap">
            <button aria-label="Keşfe dön" className="quiz-exit-link" onClick={() => goTo('home')} type="button">←</button>
            <div className="quiz-layout">
              <div className="quiz-main">
                <div className="quiz-progress-head"><span>PROFİL KAPSAMI · {quizCoverage}%</span><span>{quizComplete ? `${activeQuizQuestions.length} / ${activeQuizQuestions.length} TAMAMLANDI` : `${Math.min(quizStep + 1, activeQuizQuestions.length)} / ${activeQuizQuestions.length} SORU`}</span></div>
                <div aria-label={`Profil kapsamı yüzde ${quizCoverage}`} className="progress-track" role="progressbar" aria-valuenow={quizCoverage} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${quizCoverage}%` }} /></div>
                <span className="quiz-disclaimer">Yanıtların bu tarayıcıda saklanır. Kabul veya başarı tahmini değildir.</span>
                {!quizComplete && currentQuestion ? (
                  <div className="quiz-question" key={currentQuestion.id}>
                    <div className="quiz-question-heading"><span className="section-kicker">{currentQuestion.section}</span><span className="question-count">SORU {quizStep + 1}</span></div>
                    <h2>{currentQuestion.title}</h2>
                    <p className="quiz-description">{currentQuestion.description}</p>
                    {currentQuestion.select ? (
                      <div className="quiz-select-answer">
                        <label htmlFor="preferred-city-select">İl seç</label>
                        <select
                          id="preferred-city-select"
                          aria-label={currentQuestion.title}
                          onChange={(event) => setAnswers((current) => ({ ...current, [currentQuestion.id]: event.target.value }))}
                          value={answers[currentQuestion.id] ?? ''}
                        >
                          <option disabled value="">Bir seçenek belirle</option>
                          {currentQuestion.options?.map((option) => <option key={option} value={option}>{option}</option>)}
                        </select>
                        <button className="button-primary" disabled={!isQuestionAnswered(currentQuestion, answers[currentQuestion.id])} onClick={() => submitQuizAnswer(answers[currentQuestion.id] ?? '')} type="button">Yanıtla ve devam et <Arrow /></button>
                      </div>
                    ) : currentQuestion.options ? (
                      <div className="quiz-options">{currentQuestion.options.map((option, index) => <button aria-pressed={answers[currentQuestion.id] === option} className={answers[currentQuestion.id] === option ? 'chosen' : ''} key={option} onClick={() => submitQuizAnswer(option)} type="button"><span className="option-index">{String(index + 1).padStart(2, '0')}</span><span>{option}</span><Arrow /></button>)}</div>
                    ) : (
                      <div className="quiz-text-answer">
                        <textarea aria-label={currentQuestion.title} maxLength={500} onChange={(event) => setAnswers((current) => ({ ...current, [currentQuestion.id]: event.target.value }))} placeholder={currentQuestion.placeholder} value={answers[currentQuestion.id] ?? ''} />
                        <div className="answer-guidance"><span>En az {currentQuestion.minLength} karakter · Kişisel bilgi yazma</span><span>{(answers[currentQuestion.id] ?? '').trim().length}/{currentQuestion.minLength}</span></div>
                        <button className="button-primary" disabled={!isQuestionAnswered(currentQuestion, answers[currentQuestion.id])} onClick={() => submitQuizAnswer(answers[currentQuestion.id] ?? '')} type="button">Yanıtla ve devam et <Arrow /></button>
                      </div>
                    )}
                    <div className="quiz-navigation">
                      {quizStep > 0 && <button className="back-link" onClick={goToPreviousQuizQuestion} type="button">← Önceki soru</button>}
                      <span>{activeQuizQuestions.length - quizStep - 1} soru sonra raporun hazır</span>
                    </div>
                  </div>
                ) : quizComplete ? (
                  <div className="quiz-results">
                    <span className="section-kicker">TERCİH YETERLİLİK RAPORU</span>
                    <div className="report-complete"><strong>100%</strong><div><h2>Profil kapsamı tamamlandı.</h2><p>{activeQuizQuestions.length} sorunun tamamı yanıtlandı. Bu, tercih profilinin eksiksiz doldurulduğunu gösterir; sana %100 uygun üniversite bulunduğu anlamına gelmez.</p></div></div>
                    {reportSaveError && <p className="report-save-warning">Rapor bu oturumda hazır, ancak tarayıcıya kaydedilemedi. Bu sayfayı kapatmadan raporu incele.</p>}
                    <section className="report-section"><h3>Bu tercihin arkasındaki nedenler</h3>{createQuizReport(answers, activeQuizQuestions).summary.map((line) => <p className="report-line" key={line}>{line}</p>)}</section>
                    <details className="report-answers"><summary>Tüm yanıt dökümünü görüntüle <span>{activeQuizQuestions.length} yanıt</span></summary><dl>{activeQuizQuestions.map((question) => <div key={question.id}><dt>{question.title}</dt><dd>{answers[question.id]}</dd></div>)}</dl></details>
                    <section className="report-section"><h3>Tercihlerinden çıkan program eşleşmeleri</h3><p className="report-explainer">Kariyer alanı, çalışma biçimi ve okulda rahat ettiğin alan için açık anahtar kelimeler kullanılır; il ve bölge sınırların ile kesin burs koşulların önce uygulanır. Kurum türü, eğitim dili ve uygulamalı eğitim yanıtların kalan programları sıralar. Konaklama, ulaşım süresi ve sosyal yaşam gibi doğrulanmış verisi olmayan yanıtlar puanlanmaz; araştırma notu olarak kalır. İlk 12 sonuç farklı üniversitelerden seçilir. YÖK Atlas puanları ve kontenjanları program ve yıl bazındadır; taban puan geçmişte yerleşen son adayın puanıdır, gelecek yıl için baraj veya kabul garantisi değildir.</p>
                      {locationConstraint.labels.length > 0 && <p><strong>Uygulanan konum sınırı:</strong> {locationConstraint.labels.join(" · ")}. Bu sınırın dışından öneri gösterilmez.</p>}
                      {programSearchTerms.length > 0 && <p className="keyword-match-summary"><strong>Kullanılan anahtar kelimeler:</strong> {programSearchTerms.slice(0, 14).join(' · ')}{programSearchTerms.length > 14 ? ' · …' : ''}</p>}
                      {(programSearchStatus === 'loading' || programSearchStatus === 'idle') && <div aria-live="polite" className="program-search-status">YÖK Atlas program ve son yılların yerleşme verileri getiriliyor…</div>}
                      {programSearchStatus === 'error' && <div className="program-search-error" role="alert"><p>{programSearchError}</p><button className="button-secondary" onClick={() => { setProgramSearchError(''); setProgramSearchStatus('loading'); setProgramSearchAttempt((attempt) => attempt + 1) }} type="button">Yeniden dene</button></div>}
                      {programSearchResult && <p className="program-data-source">Kaynak: YÖK Atlas · {programSearchResult.dataYear} kılavuzu · Son sorgu: {new Date(programSearchResult.retrievedAt).toLocaleString('tr-TR')} · {programSearchResult.matchedProgramGroups.length} program grubu</p>}
                      {programSearchStatus === 'ready' && activeRecommendation ? (
                        <div aria-live="polite" className="recommendation-slideshow">
                          <article className="recommendation-slide">
                            <span className="section-kicker">PROGRAM ÖNERİSİ {String(recommendationSlide + 1).padStart(2, '0')} / {String(matchingPrograms.length).padStart(2, '0')}</span>
                            <div className="recommendation-heading"><div className="program-university-mark">{String(recommendationSlide + 1).padStart(2, '0')}</div><div><h4>{activeRecommendation.program.programName}</h4><p>{universityDisplayName(activeRecommendation.program.universityName)} · {activeRecommendation.program.city}</p><p>{activeRecommendation.program.universityType === 'DEVLET' ? 'Devlet' : activeRecommendation.program.universityType === 'VAKIF' ? 'Vakıf' : 'Diğer'} · {activeRecommendation.program.degreeType} · {activeRecommendation.program.scoreType} · {activeRecommendation.program.language || 'Dil verisi yok'} · {activeRecommendation.program.scholarship || 'Burs verisi yok'}</p></div></div>
                            <p>Ağırlıklı eşleşme puanı <strong>{activeRecommendation.score}</strong></p><h5>Bu program neden listede?</h5>
                            <ul>{activeRecommendation.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
                            {activeRecommendation.caveats.length > 0 && <p className="recommendation-caveats">{activeRecommendation.caveats.join(' ')}</p>}
                            <div className="admission-history">
                              <strong>Son üç yılın yerleşme verileri</strong>
                              <div className="admission-history-table">
                                <div className="admission-history-row admission-history-heading"><span>Yıl</span><span>Taban puan</span><span>Başarı sırası</span><span>Kontenjan</span></div>
                                {activeRecommendation.program.years.map((year) => <div className="admission-history-row" key={year.year}><span>{year.year}</span><span>{formatAdmissionScore(year.baseScore)}</span><span>{formatAdmissionRank(year.successRank)}</span><span>{year.quota === null ? 'Veri yok' : year.quota.toLocaleString('tr-TR')}</span></div>)}
                              </div>
                              {(activeRecommendation.program.minimumSuccessRank !== null || activeRecommendation.program.minimumSuccessRankCondition) && <details className="program-condition"><summary>YÖK kılavuzundaki asgari başarı sırası koşulu</summary>{activeRecommendation.program.minimumSuccessRank !== null && <p>Asgari başarı sırası: {formatAdmissionRank(activeRecommendation.program.minimumSuccessRank)}</p>}{activeRecommendation.program.minimumSuccessRankCondition && <p>{activeRecommendation.program.minimumSuccessRankCondition}</p>}</details>}
                              <small>Taban puan ve kontenjanlar program/yıl bazında değişir. Taban puanı gelecekteki yerleşme için garanti değildir.</small>
                            </div>
                            <a href={activeRecommendation.program.sourceUrl} rel="noreferrer" target="_blank">YÖK Atlas program sayfası <Arrow diagonal /></a>
                          </article>
                          <div className="recommendation-controls">
                            <button disabled={recommendationSlide === 0} onClick={() => setRecommendationSlide((slide) => slide - 1)} type="button">← Önceki</button>
                            <span>{recommendationSlide + 1} / {matchingPrograms.length}</span>
                            <button disabled={recommendationSlide >= matchingPrograms.length - 1} onClick={() => setRecommendationSlide((slide) => slide + 1)} type="button">Sonraki →</button>
                          </div>
                        </div>
                      ) : programSearchStatus === 'ready' ? <div className="report-no-match">Seçtiğin konum, bütçe ve ilgi koşullarını birlikte karşılayan program sorgulanan verilerde bulunamadı. Koşulların otomatik olarak gevşetilmedi. Bu, uygun bölüm olmadığı anlamına gelmez; anahtar kelime eşleşmesi tüm programların kapsamlı değerlendirmesi değildir. Program alanını veya diğer tercihlerini yeniden gözden geçir.</div> : null}
                    </section>
                    {createQuizReport(answers, activeQuizQuestions).openQuestions.length > 0 && <section className="report-section"><h3>Karar öncesi netleştirebileceklerin</h3>{createQuizReport(answers, activeQuizQuestions).openQuestions.map((item) => <p className="report-line report-open" key={item}>{item}</p>)}</section>}
                    <section className="report-section report-storage"><span>RAPOR KAYDI</span><p>{reportSaveError ? 'Tarayıcı bu raporu kalıcı olarak saklayamadı. Bu oturumda ekranda inceleyebilirsin; sayfayı kapatınca kaybolabilir.' : savedQuizReport?.completedAt ? `Bu profil raporu ${new Date(savedQuizReport.completedAt).toLocaleString('tr-TR')} tarihinde bu tarayıcıya kaydedildi.` : 'Rapor tamamlandığında bu tarayıcıya kaydedilir.'} Hesaplar arasında eşitlenmez.</p></section>
                    <div className="quiz-result-actions"><button className="button-primary" disabled={programSearchStatus === 'loading' || programSearchStatus === 'idle'} onClick={() => downloadQuizReport(createQuizReport(answers, activeQuizQuestions), activeQuizQuestions, matchingPrograms, programSearchResult, programSearchError)} type="button">Raporu indir</button><button className="button-secondary" onClick={() => window.print()} type="button">PDF olarak yazdır / kaydet</button><button className="button-primary" onClick={() => goTo('universities')} type="button">Üniversiteleri incele <Arrow /></button><button className="button-text" onClick={() => setQuizStep(0)} type="button">Yanıtları baştan gözden geçir</button></div>
                  </div>
                ) : (
                  <div className="quiz-results">
                    <span className="section-kicker">RAPOR HENÜZ HAZIR DEĞİL</span>
                    <h2>Eksik yanıtlar var.</h2>
                    <p className="report-explainer">Eksiksiz profil raporu için gerekli soruların tamamını yanıtlaman gerekiyor. Bu ekranda %100 yeterlilik gösterilmez.</p>
                    <button className="button-text" onClick={() => setQuizStep(0)} type="button">Eksik yanıtları tamamla <Arrow /></button>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {page === 'compare' && (
          <section className="directory-page section-wrap">
            <div className="page-intro"><span className="section-kicker">YAN YANA DÜŞÜN</span><h1>Seçeneklerini<br /><em>karşılaştır.</em></h1><p>Üniversiteleri seçip resmî kaynaklara giden bilgileri birlikte gör.</p></div>
            {compareIds.length ? <div className="compare-grid">{universities.filter((university) => compareIds.includes(university.id)).map((university, index) => <article className="compare-card" key={university.id}><div className="university-card-top"><UniversityMark index={index} university={university} /><button className="save-button" onClick={() => toggleCompare(university.id)} type="button" aria-label="Karşılaştırmadan çıkar">×</button></div><h2>{university.name}</h2><div className="compare-detail"><span>Şehir</span><strong>{university.city}</strong></div><div className="compare-detail"><span>Üniversite türü</span><strong>{university.type}</strong></div><div className="compare-detail"><span>Eğitim dili seçenekleri</span><strong>{university.languages.length ? university.languages.join(', ') : 'Programa göre değişir; resmî kaynaktan doğrula'}</strong></div><div className="compare-detail"><span>Burs</span><strong>{university.scholarship}</strong></div><div className="compare-detail"><span>Kampüs bilgisi</span><strong>{university.campus}</strong></div><div className="compare-detail"><span>Barınma bilgisi</span><strong>{university.housing}</strong></div><a href={university.sourceUrl} rel="noreferrer" target="_blank">Resmî kaynağı incele <Arrow diagonal /></a></article>)}</div> : <div className="empty-state"><span>⇄</span><h2>Karşılaştırma listen henüz boş.</h2><p>Üniversite keşfinde en fazla üç seçeneği karşılaştırmaya ekleyebilirsin.</p><button className="button-primary" onClick={() => goTo('universities')} type="button">Üniversitelere göz at <Arrow /></button></div>}
          </section>
        )}

        {page === 'favorites' && (
          <section className="directory-page section-wrap">
            <div className="page-intro"><span className="section-kicker">KAYDETTİKLERİN</span><h1>Aklındaki<br /><em>seçenekler.</em></h1><p>Beğendiğin üniversiteler burada, tekrar göz atmaya hazır.</p></div>
            {favorites.length ? <div className="directory-grid">{universities.filter((university) => favorites.includes(university.id)).map((university, index) => renderUniversityCard(university, index, true))}</div> : <div className="empty-state"><span>♡</span><h2>Henüz bir şey kaydetmedin.</h2><p>Üniversite kartlarındaki kalbe dokun, seçeneklerin burada biriksin.</p><button className="button-primary" onClick={() => goTo('universities')} type="button">Üniversiteleri keşfet <Arrow /></button></div>}
          </section>
        )}

        {page === 'dashboard' && (
          <section className="directory-page section-wrap">
            <div className="page-intro"><span className="section-kicker">SANA ÖZEL</span><h1>Keşif<br /><em>defterin.</em></h1><p>Bu tarayıcıda kaydettiğin tercihleri bir arada gör.</p></div>
            <AccountPanel favorites={favorites} summary={savedQuizReport?.summary ?? []}/><div className="dashboard-summary"><button onClick={() => goTo('favorites')} type="button"><span>Kaydedilen üniversite</span><strong>{favorites.length}</strong><span>Favorilerine git →</span></button><button onClick={() => goTo('compare')} type="button"><span>Karşılaştırma listesi</span><strong>{compareIds.length}</strong><span>Karşılaştırmayı aç →</span></button><button onClick={startQuiz} type="button"><span>Tercih yeterlilik raporu</span><strong>{savedQuizReport ? `${savedQuizReport.completeness}%` : '—'}</strong><span>{savedQuizReport ? 'Raporu yenile →' : 'Profilini tamamla →'}</span></button></div>
            {savedQuizReport && <section className="saved-report"><div><span className="section-kicker">SON KAYDEDİLEN RAPOR</span><h2>Tercih profilin hazır.</h2><p>{new Date(savedQuizReport.completedAt).toLocaleString('tr-TR')} tarihinde kaydedildi · {savedQuizReport.answered}/{savedQuizReport.total} gerekli yanıt tamamlandı</p></div><div className="saved-report-lines">{savedQuizReport.summary.slice(0, 4).map((line) => <p key={line}>{line}</p>)}</div><button className="button-text" onClick={() => { setAnswers(savedQuizReport.answers); setProgramSearchStatus(buildProgramKeywordRules(savedQuizReport.answers).length ? 'loading' : 'ready'); setQuizStep(getQuizQuestions(savedQuizReport.answers).length); goTo('quiz') }} type="button">Raporu aç <Arrow /></button></section>}

          </section>
        )}

        {page === 'events' && <CampusEvents/>}
        {staticPage && (
          <section className="info-page directory-page section-wrap">
            <button className="back-link" onClick={() => goTo('home')} type="button">← Keşfe dön</button>
            <div className="page-intro">
              <span className="section-kicker">{staticPage.label}</span>
              <h1>{staticPage.title}</h1>
              <p>{staticPage.introduction}</p>
            </div>
            <div className="info-page-grid">
              {staticPage.sections.map((section) => (
                <article className="info-page-card" key={section.title}>
                  <h2>{section.title}</h2>
                  <p>{section.body}</p>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand-column">
            <button className="brand footer-brand" onClick={() => goTo('home')} type="button"><BrandMark /><span>üni<span className="brand-light">rehber</span></span></button>
            <p>Geleceğini merakla keşfet.</p>
          </div>
          <div className="footer-link-group">
            <h2>Keşfet</h2>
            <button onClick={() => goTo('universities')} type="button">Üniversiteler</button>
            <button onClick={() => goTo('departments')} type="button">Bölümler</button>
            <button onClick={startQuiz} type="button">Uyum testi</button>
            <button onClick={() => goTo('events')} type="button">Etkinlikler</button>
          </div>
          <div className="footer-link-group">
            <h2>ÜniRehber</h2>
            <button onClick={() => goTo('purpose')} type="button">Projenin amacı</button>
            <button onClick={() => goTo('vision')} type="button">Vizyonumuz</button>
            <button onClick={() => goTo('mission')} type="button">Misyonumuz</button>
          </div>
          <div className="footer-link-group">
            <h2>Bilgi</h2>
            <button onClick={() => goTo('privacy')} type="button">Gizlilik</button>
            <a href="https://yokatlas.yok.gov.tr/" rel="noreferrer" target="_blank">YÖK Atlas <Arrow diagonal /></a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 ÜniRehber</span>
          <p>Bilgiler yol gösterme amaçlıdır; güncel koşulları resmî kaynaklardan doğrula.</p>
        </div>
      </footer>

      <button aria-label="Sık sorulanları ve soru alanını aç" className="assistant-launcher" onClick={() => { setAssistantView('faq'); setAssistantOpen(true) }} type="button">Asistana sor</button>
      {assistantOpen && (
        <section aria-label="Sık sorulan sorular ve keşif asistanı" className="assistant-panel">
          <header>
            <span className="assistant-logo">✳</span>
            <div><strong>Bir şey mi merak ettin?</strong><small>Sık sorulanlar ve kaynaklı yönlendirme</small></div>
            <button aria-label="Pencereyi kapat" onClick={() => setAssistantOpen(false)} type="button">×</button>
          </header>
          <nav aria-label="Yardım seçenekleri" className="assistant-tabs">
            <button aria-pressed={assistantView === 'faq'} className={assistantView === 'faq' ? 'active' : ''} onClick={() => setAssistantView('faq')} type="button">Sık sorulanlar</button>
            <button aria-pressed={assistantView === 'chat'} className={assistantView === 'chat' ? 'active' : ''} onClick={() => setAssistantView('chat')} type="button">Asistana sor</button>
          </nav>
          {assistantView === 'faq' ? (
            <div className="assistant-faq-list">
              {faqItems.map(({ question, answer }) => (
                <details key={question}>
                  <summary>{question}<span aria-hidden="true">+</span></summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          ) : (
            <>
              <div className="assistant-messages">{messages.map((message, index) => <div className={`assistant-message ${message.role}`} key={`${message.role}-${index}`}>{message.text}</div>)}</div>
              <div className="assistant-input"><input aria-label="Asistana mesaj yaz" onChange={(event) => setAssistantText(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') sendAssistant() }} placeholder="Aklındaki soruyu yaz..." value={assistantText} /><button aria-label="Mesajı gönder" onClick={sendAssistant} type="button"><Arrow /></button></div>
            </>
          )}
        </section>
      )}
    </div>
  )
}

export default App




