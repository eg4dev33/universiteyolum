import assert from 'node:assert/strict'
import test from 'node:test'
import { buildProgramKeywordRules, getProgramSearchTerms, rankPrograms } from '../src/matching.ts'

function program(programCode, universityId, universityName, programName, options = {}) {
  return {
    programCode,
    universityId,
    universityName,
    universityType: options.universityType ?? 'DEVLET',
    city: options.city ?? 'Ankara',
    programName,
    programGroup: options.programGroup ?? programName,
    scoreType: options.scoreType ?? 'SAY',
    degreeType: 'LISANS',
    language: options.language ?? 'Türkçe',
    scholarship: options.scholarship ?? '',
    appliedTraining: options.appliedTraining ?? null,
    years: [
      { year: 2026, baseScore: options.baseScore ?? 400, successRank: 10000, quota: 50, placed: 50 },
      { year: 2025, baseScore: 390, successRank: 12000, quota: 48, placed: 48 },
      { year: 2024, baseScore: 380, successRank: 14000, quota: 45, placed: 45 },
    ],
    sourceUrl: `https://example.test/${programCode}`,
  }
}

test('selected career answers produce explicit program keyword rules', () => {
  const answers = {
    'career-direction': 'Teknoloji, mühendislik ve üretim',
    'work-style': 'Bir ürün, yazılım veya düzenek üretmek',
    'school-strength': 'Matematik ve analitik problem çözme',
  }

  const rules = buildProgramKeywordRules(answers)
  const terms = getProgramSearchTerms(rules)

  assert.equal(rules.length, 3)
  assert.ok(terms.includes('bilgisayar'))
  assert.ok(terms.includes('yazilim'))
  assert.ok(terms.includes('matematik'))
})

test('different career answers change results without random assignments', () => {
  const programs = [
    program(1, 101, 'Ankara Teknik Üniversitesi', 'Bilgisayar Mühendisliği'),
    program(2, 102, 'İzmir Yazılım Üniversitesi', 'Yazılım Mühendisliği'),
    program(3, 103, 'Bursa Bilişim Üniversitesi', 'Bilgisayar Bilimleri'),
    program(4, 104, 'İstanbul Sağlık Üniversitesi', 'Tıp'),
    program(5, 105, 'Ege Psikoloji Üniversitesi', 'Psikoloji', { scoreType: 'EA' }),
  ]

  const technologyAnswers = {
    'career-direction': 'Teknoloji, mühendislik ve üretim',
    'work-style': 'Bir ürün, yazılım veya düzenek üretmek',
  }
  const healthAnswers = { 'career-direction': 'Sağlık ve insanlara doğrudan destek' }

  const technology = rankPrograms(programs, buildProgramKeywordRules(technologyAnswers), technologyAnswers)
  const health = rankPrograms(programs, buildProgramKeywordRules(healthAnswers), healthAnswers)
  const technologyAgain = rankPrograms(programs, buildProgramKeywordRules(technologyAnswers), technologyAnswers)

  assert.deepEqual(technology.map((item) => item.program.universityId), [101, 103, 102])
  assert.ok([104, 105].includes(health[0].program.universityId))
  assert.ok(health.every((item) => ![101, 102, 103].includes(item.program.universityId)))
  assert.deepEqual(technologyAgain, technology)
})

test('first three recommendations come from distinct universities', () => {
  const answers = { 'career-direction': 'Teknoloji, mühendislik ve üretim' }
  const recommendations = rankPrograms([
    program(1, 101, 'University 1', 'Bilgisayar Mühendisliği'),
    program(2, 101, 'University 1', 'Yazılım Mühendisliği'),
    program(3, 102, 'University 2', 'Yazılım Mühendisliği'),
    program(4, 103, 'University 3', 'Makine Mühendisliği'),
  ], buildProgramKeywordRules(answers), answers)

  assert.equal(new Set(recommendations.slice(0, 3).map((item) => item.program.universityId)).size, 3)
})

test('explicit city, institution type, language and budget choices affect ranking', () => {
  const answers = {
    'career-direction': 'Teknoloji, mühendislik ve üretim',
    'preferred-city': 'Bursa',
    'institution-type': 'Devlet üniversitesi önceliğim',
    'budget-priority': 'Düşük maliyet şart; ücretli seçenek uygun değil',
    language: 'İngilizce eğitim istiyorum; hazırlığa da açığım',
  }
  const recommendations = rankPrograms([
    program(1, 101, 'Ankara State', 'Bilgisayar Mühendisliği', { city: 'Ankara', language: 'İngilizce' }),
    program(2, 102, 'Bursa State', 'Bilgisayar Mühendisliği', { city: 'Bursa', language: 'İngilizce' }),
    program(3, 103, 'Bursa Private', 'Bilgisayar Mühendisliği', { city: 'Bursa', universityType: 'VAKIF', language: 'İngilizce' }),
  ], buildProgramKeywordRules(answers), answers)

  assert.equal(recommendations[0].program.universityId, 102)
  assert.ok(recommendations.every(item => item.program.city === 'Bursa' && item.program.universityId !== 103))
})

test('admission scores do not influence recommendation ranking', () => {
  const answers = { 'career-direction': 'Teknoloji, mühendislik ve üretim' }
  const recommendations = rankPrograms([
    program(1, 101, 'A Üniversitesi', 'Bilgisayar Mühendisliği', { baseScore: 250 }),
    program(2, 102, 'Z Üniversitesi', 'Bilgisayar Mühendisliği', { baseScore: 550 }),
  ], buildProgramKeywordRules(answers), answers)

  assert.deepEqual(recommendations.map((item) => item.program.universityId), [101, 102])
})

test('nonmatching program keywords are not converted into recommendations', () => {
  const answers = { 'career-direction': 'Teknoloji, mühendislik ve üretim' }
  const recommendations = rankPrograms([
    program(1, 101, 'A Üniversitesi', 'Tıp'),
  ], buildProgramKeywordRules(answers), answers)

  assert.deepEqual(recommendations, [])
})

test('Central Anatolia free text excludes eastern cities even with stronger keyword scores', () => {
  for (const note of ['İç Anadolu', 'iç anadoluda istiyorum', 'IC ANADOLU bölgesi']) {
    const answers = { 'career-direction': 'Teknoloji, mühendislik ve üretim', 'location-boundary': note }
    const result = rankPrograms([
      program(1, 1, 'Ankara', 'Bilgisayar Mühendisliği'),
      program(2, 2, 'Van', 'Bilgisayar Mühendisliği', { city: 'Van' }),
      program(3, 3, 'Kayseri', 'Yazılım Mühendisliği', { city: 'Kayseri' }),
    ], buildProgramKeywordRules(answers), answers)
    assert.deepEqual(new Set(result.map(r => r.program.city)), new Set(['Ankara', 'Kayseri']))
  }
})

test('structured region and city intersect, and conflicts never fall back', () => {
  const base = { 'career-direction': 'Teknoloji, mühendislik ve üretim', 'preferred-region': 'İç Anadolu' }
  const programs = [program(1, 1, 'Ankara', 'Bilgisayar Mühendisliği'), program(2, 2, 'Van', 'Bilgisayar Mühendisliği', { city:'Van' })]
  assert.equal(rankPrograms(programs, buildProgramKeywordRules(base), base).length, 1)
  assert.deepEqual(rankPrograms(programs, buildProgramKeywordRules(base), {...base, 'preferred-city':'Van'}), [])
})

test('unsupported travel and negative notes require clarification', () => {
  for (const note of ['İç Anadolu istemiyorum', 'eve 3 saat', 'aileme yakın']) {
    const answers = { 'career-direction': 'Teknoloji, mühendislik ve üretim', 'location-boundary':note }
    assert.deepEqual(rankPrograms([program(1,1,'Ankara','Bilgisayar Mühendisliği')],buildProgramKeywordRules(answers),answers), [])
  }
})

test('location and language points cannot recommend an unrelated academic field', () => {
  const answers = { 'career-direction':'Teknoloji, mühendislik ve üretim', 'preferred-city':'Ankara', language:'Türkçe eğitimde daha rahat ederim' }
  assert.deepEqual(rankPrograms([program(1,1,'Ankara','Tıp')],buildProgramKeywordRules(answers),answers), [])
})

test('strict budget rejects partial scholarships and preserves fully funded options', () => {
  const answers = { 'career-direction':'Teknoloji, mühendislik ve üretim', 'budget-priority':'Burs olmadan vakıf üniversitesi düşünemem' }
  const result = rankPrograms([
    program(1,1,'A','Bilgisayar Mühendisliği',{universityType:'VAKIF',scholarship:'%50 İndirimli'}),
    program(2,2,'B','Bilgisayar Mühendisliği',{universityType:'VAKIF',scholarship:'Burslu'}),
  ],buildProgramKeywordRules(answers),answers)
  assert.deepEqual(result.map(r=>r.program.universityId),[2])
})

