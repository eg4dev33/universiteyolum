import { getLocationConstraint } from './location.ts'
import type { YokProgram } from './types'

export type ProgramKeywordRule = {
  answerId: string
  selectedAnswer: string
  label: string
  keywords: string[]
  weight: number
}

export type ProgramRecommendation = {
  program: YokProgram
  score: number
  reasons: string[]
  caveats: string[]
}

const careerKeywords: Record<string, string[]> = {
  'Bilim, araştırma ve keşif': ['biyoloji', 'fizik', 'kimya', 'astronomi', 'matematik', 'istatistik', 'genetik', 'moleküler', 'arkeoloji', 'bilim'],
  'Teknoloji, mühendislik ve üretim': ['bilgisayar', 'yazılım', 'yapay zeka', 'veri bilimi', 'elektrik', 'elektronik', 'makine', 'endüstri', 'mekatronik', 'robotik', 'bilişim'],
  'Sağlık ve insanlara doğrudan destek': ['tıp', 'diş hekimliği', 'hemşirelik', 'eczacılık', 'fizyoterapi', 'beslenme', 'psikoloji', 'veteriner', 'dil ve konuşma terapisi', 'sosyal hizmet'],
  'İletişim, tasarım ve yaratıcı üretim': ['iletişim', 'tasarım', 'mimarlık', 'grafik', 'sinema', 'radyo', 'gazetecilik', 'görsel iletişim', 'müzik', 'edebiyat'],
  'İşletme, hukuk veya kamu': ['işletme', 'hukuk', 'kamu', 'siyaset', 'ekonomi', 'iktisat', 'finans', 'uluslararası ilişkiler', 'maliye', 'yönetim'],
}

const workStyleKeywords: Record<string, string[]> = {
  'Bir problemi araştırıp çözümlemek': ['araştırma', 'bilgisayar', 'mühendislik', 'istatistik', 'analiz', 'bilim'],
  'Bir ürün, yazılım veya düzenek üretmek': ['yazılım', 'bilgisayar', 'mühendislik', 'tasarım', 'üretim', 'robotik'],
  'İnsanlarla konuşup ihtiyaçlarını anlamak': ['psikoloji', 'sosyal hizmet', 'sağlık', 'danışmanlık', 'öğretmenlik', 'iletişim'],
  'Fikirleri görsel veya yazılı anlatmak': ['tasarım', 'grafik', 'mimarlık', 'iletişim', 'gazetecilik', 'edebiyat', 'sinema'],
  'Planlamak, karar vermek ve sorumluluk almak': ['işletme', 'yönetim', 'ekonomi', 'kamu', 'lojistik', 'finans'],
}

const schoolStrengthKeywords: Record<string, string[]> = {
  'Matematik ve analitik problem çözme': ['matematik', 'istatistik', 'aktüerya', 'bilgisayar', 'mühendislik', 'ekonomi'],
  'Fen, deney ve gözlem': ['biyoloji', 'fizik', 'kimya', 'tıp', 'eczacılık', 'mühendislik', 'laboratuvar'],
  'Okuma, yazma ve tartışma': ['hukuk', 'edebiyat', 'psikoloji', 'tarih', 'iletişim', 'felsefe', 'siyaset'],
  'Tasarım, sanat veya proje üretimi': ['tasarım', 'grafik', 'mimarlık', 'sanat', 'görsel iletişim', 'iç mimarlık'],
  'Organizasyon ve ekip çalışması': ['işletme', 'yönetim', 'lojistik', 'turizm', 'kamu', 'insan kaynakları'],
}

const majorCities = new Set(['İstanbul', 'Ankara', 'İzmir'])

export function normalizeSearchText(value: string) {
  return value
    .toLocaleLowerCase('tr')
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/ı/g, 'i')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function buildProgramKeywordRules(answers: Record<string, string>): ProgramKeywordRule[] {
  const rules: ProgramKeywordRule[] = []
  const addRule = (
    answerId: string,
    map: Record<string, string[]>,
    label: string,
    weight: number,
  ) => {
    const selectedAnswer = answers[answerId]
    const keywords = selectedAnswer ? map[selectedAnswer] : undefined
    if (!selectedAnswer || selectedAnswer.includes('Henüz') || !keywords?.length) return
    rules.push({ answerId, selectedAnswer, label, keywords, weight })
  }

  addRule('career-direction', careerKeywords, 'Kariyer alanı', 12)
  addRule('work-style', workStyleKeywords, 'Çalışma biçimi', 7)
  addRule('school-strength', schoolStrengthKeywords, 'Rahat ettiğin çalışma alanı', 4)
  return rules
}

export function getProgramSearchTerms(rules: ProgramKeywordRule[]) {
  return [...new Set(rules.flatMap((rule) => rule.keywords.map(normalizeSearchText)).filter(Boolean))]
}

export function rankPrograms(
  programs: YokProgram[],
  rules: ProgramKeywordRule[],
  answers: Record<string, string>,
): ProgramRecommendation[] {
  const location = getLocationConstraint(answers)
  if (location.issue) return []
  const preferredCity = answers['preferred-city']
  const cityPreference = answers['city-preference']
  const institutionPreference = answers['institution-type']
  const budgetPreference = answers['budget-priority']
  const languageAnswer = answers.language
  const exactCity = preferredCity && !['Şehir fark etmez', 'Henüz karar vermedim'].includes(preferredCity)
    ? normalizeSearchText(preferredCity)
    : undefined
  const careerFirst = answers.tradeoff === 'İstediğim bölüm, şehir tercihinden önce gelir'
  const cityFirst = answers.tradeoff === 'Uygun şehir ve yaşam koşulları, küçük bölüm farklarından önce gelir'
  const budgetFirst = answers.tradeoff === 'Bütçe ve burs güvencesi önce gelir'
  const internshipFirst = answers.tradeoff === 'İş/staj imkânı önce gelir'

  const ranked = programs
    .filter(program => {
      if (location.cities && !location.cities.some(city => normalizeSearchText(city) === normalizeSearchText(program.city))) return false
      const text = normalizeSearchText(program.programName + ' ' + program.programGroup)
      if (!rules.some(rule => rule.keywords.some(keyword => text.includes(normalizeSearchText(keyword))))) return false
      const strictBudget = ['Düşük maliyet şart; ücretli seçenek uygun değil', 'Burs olmadan vakıf üniversitesi düşünemem'].includes(budgetPreference)
      if (strictBudget && program.universityType !== 'DEVLET' && !['burslu', 'tam burslu'].includes(normalizeSearchText(program.scholarship))) return false
      return true
    })
    .map((program): ProgramRecommendation => {
      let score = 0
      const reasons: string[] = location.labels.length ? [`Konum koşulun karşılanıyor: ${location.labels.join(' · ')}; programın ili ${program.city}.`] : []
      const caveats: string[] = []
      const searchableProgram = normalizeSearchText(`${program.programName} ${program.programGroup}`)

      for (const rule of rules) {
        const matched = rule.keywords.filter((keyword) => searchableProgram.includes(normalizeSearchText(keyword)))
        if (matched.length) {
          score += rule.weight + (careerFirst && rule.answerId === 'career-direction' ? 3 : 0)
          reasons.push(`${rule.label} seçiminle eşleşen program sözcükleri: ${matched.slice(0, 3).join(', ')}.`)
        } else if (rule.answerId === 'career-direction') {
          caveats.push('Program adı seçtiğin kariyer alanıyla eşleşen anahtar sözcük içermiyor; bu, bölümün kesinlikle uygun olmadığı anlamına gelmez.')
        }
      }

      const cityMatches = exactCity === normalizeSearchText(program.city)
      if (cityMatches) {
        score += cityFirst ? 8 : 5
        reasons.push(`${program.city} ilini seçtin.`)
      } else if (cityPreference === 'Büyükşehir; daha çok imkân ve hareketlilik' && majorCities.has(program.city)) {
        score += 2
        reasons.push('Şehir tercihin büyükşehir düzeniyle örtüşüyor.')
      } else if (cityPreference === 'Daha küçük ve sakin bir öğrenci şehri' && !majorCities.has(program.city)) {
        score += 2
        reasons.push('Şehir tercihin İstanbul, Ankara ve İzmir dışındaki illerle örtüşüyor; yaşam koşullarını ayrıca araştır.')
      }

      if (institutionPreference === 'Devlet üniversitesi önceliğim') {
        if (program.universityType === 'DEVLET') {
          score += 3
          reasons.push('Devlet üniversitesi tercihinle örtüşüyor.')
        } else {
          score -= 2
          caveats.push('Devlet üniversitesi önceliğinle türü uyuşmuyor.')
        }
      } else if (institutionPreference === 'Vakıf üniversitesini ancak burs ve ücret koşulları uygunsa düşünürüm') {
        if (program.universityType === 'VAKIF' && normalizeSearchText(program.scholarship).includes('burslu')) {
          score += budgetFirst ? 6 : 4
          reasons.push('Program YÖK Atlas verisinde burslu olarak işaretlenmiş; burs devam koşullarını doğrula.')
        } else if (program.universityType === 'VAKIF') {
          score -= 2
          caveats.push('Vakıf programında burs koşulunun bütçene uyduğu doğrulanmadı.')
        }
      }

      const strictBudget = budgetPreference === 'Düşük maliyet şart; ücretli seçenek uygun değil'
        || budgetPreference === 'Burs olmadan vakıf üniversitesi düşünemem'
      if (strictBudget && program.universityType === 'DEVLET') {
        score += budgetFirst ? 4 : 2
        reasons.push('Devlet kurumu türü maliyet hassasiyetin için araştırmaya değer; bu düşük yaşam/öğrenim maliyeti garantisi değildir.')
      } else if (strictBudget && program.universityType === 'VAKIF') {
        if (normalizeSearchText(program.scholarship).includes('burslu')) {
          score += budgetFirst ? 3 : 1
          reasons.push('YÖK Atlas program kaydında burslu ibaresi var; devam şartlarını ve net ücreti doğrula.')
        } else {
          score -= budgetFirst ? 4 : 2
          caveats.push('Kayıtlı burs bilgisi katı bütçe koşulunu karşıladığını göstermiyor; net maliyeti üniversiteden doğrula.')
        }
      } else if (budgetPreference === 'Burs ve toplam maliyete göre karar veririm') {
        caveats.push('Net öğrenim ücreti, yaşam maliyeti ve burs devam koşulları bu eşleştirmede karşılaştırılmıyor.')
      }

      const requestedLanguage = languageAnswer?.startsWith('İngilizce') ? 'ingilizce'
        : languageAnswer?.startsWith('Türkçe') ? 'turkce'
          : undefined
      if (requestedLanguage) {
        const actualLanguage = normalizeSearchText(program.language)
        if (actualLanguage.includes(requestedLanguage)) {
          score += 3
          reasons.push(`${program.language} eğitim dili tercihinle örtüşüyor.`)
        } else if (actualLanguage) {
          score -= 1
          caveats.push(`Kayıtlı eğitim dili "${program.language}"; seçtiğin dili program sayfasından doğrula.`)
        } else {
          caveats.push('Programın eğitim dili bilgisi eksik.')
        }
      }

      const wantsApplied = answers.practice?.startsWith('Olmazsa olmaz')
        || answers.practice?.startsWith('Teoriyle birlikte güçlü uygulama')
        || answers.internship?.startsWith('Ders sırasında proje ve uygulama')
      if (wantsApplied) {
        if (program.appliedTraining) {
          score += internshipFirst ? 4 : 2
          reasons.push(`YÖK Atlas uygulamalı eğitim bilgisi: ${program.appliedTraining}.`)
        } else {
          caveats.push('Uygulamalı eğitim/staj bilgisi bu program için doğrulanmamış.')
        }
      }
      if (answers.internship && !program.appliedTraining) {
        caveats.push('Stajın zorunluluğu ve sektör bağlantıları için program düzeyinde veri mevcut değil.')
      }

      return { program, score, reasons, caveats: [...new Set(caveats)] }
    })
    .filter((recommendation) => recommendation.score > 0)
    .sort((a, b) =>
      b.score - a.score
      || b.reasons.length - a.reasons.length
      || a.program.universityName.localeCompare(b.program.universityName, 'tr')
      || a.program.programName.localeCompare(b.program.programName, 'tr')
      || a.program.programCode - b.program.programCode,
    )

  const seenUniversities = new Set<number>()
  return ranked.filter(({ program }) => {
    if (seenUniversities.has(program.universityId)) return false
    seenUniversities.add(program.universityId)
    return true
  }).slice(0, 12)
}
