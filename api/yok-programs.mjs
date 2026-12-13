const API_ROOT = 'https://yokatlas.yok.gov.tr/api/tercih-kilavuz'
const CACHE_CONTROL = 'public, s-maxage=1800, stale-while-revalidate=3600'
const PAGE_SIZE = 100
const MAX_KEYWORDS = 48
const MAX_GROUPS = 80

let referenceData
let referenceDataExpiresAt = 0

function normalizeText(value) {
  return String(value ?? '')
    .toLocaleLowerCase('tr')
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/ı/g, 'i')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

async function fetchJson(url, init) {
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      Origin: 'https://yokatlas.yok.gov.tr',
      Referer: 'https://yokatlas.yok.gov.tr/',
      ...init?.headers,
    },
    signal: AbortSignal.timeout(15000),
  })

  if (!response.ok) {
    throw new Error(`YÖK Atlas returned HTTP ${response.status}`)
  }

  return response.json()
}

async function getReferenceData() {
  if (referenceData && referenceDataExpiresAt > Date.now()) return referenceData

  const [groups, provinces] = await Promise.all([
    fetchJson(`${API_ROOT}/universite-programlar`),
    fetchJson(`${API_ROOT}/universite-iller`),
  ])
  if (!Array.isArray(groups) || !Array.isArray(provinces)) {
    throw new Error('YÖK Atlas reference data has an unexpected format')
  }

  referenceData = { groups, provinces }
  referenceDataExpiresAt = Date.now() + 60 * 60 * 1000
  return referenceData
}

function matchedGroups(groups, keywords) {
  const candidates = groups.flatMap((group) => {
    const name = normalizeText(group.birimGrupAdi)
    const matchedKeywords = keywords.filter((keyword) => name.includes(normalizeText(keyword)))
    if (matchedKeywords.length === 0) return []
    return [{
      id: Number(group.birimGrupId),
      name: String(group.birimGrupAdi),
      matchCount: matchedKeywords.length,
      longestMatch: Math.max(...matchedKeywords.map((keyword) => normalizeText(keyword).length)),
    }]
  })

  const unique = new Map()
  for (const group of candidates) {
    const current = unique.get(group.id)
    if (!current || group.matchCount > current.matchCount || (group.matchCount === current.matchCount && group.longestMatch > current.longestMatch)) {
      unique.set(group.id, group)
    }
  }

  return [...unique.values()]
    .sort((a, b) => b.matchCount - a.matchCount || b.longestMatch - a.longestMatch || a.id - b.id)
    .slice(0, MAX_GROUPS)
}

async function searchPage(groupIds, page, options = {}) {
  const filters = {
    puanTuru: null,
    universiteId: null,
    birimGrupId: groupIds,
    ilKodu: options.cityCode ? [options.cityCode] : null,
    birimTuruId: null,
    universiteTuru: options.universityType ?? null,
    bursOraniId: null,
    ogrenimTuruId: null,
    kilavuzKodu: null,
    minBasariSirasi: null,
    maxBasariSirasi: null,
  }

  return fetchJson(`${API_ROOT}/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filters,
      page,
      size: PAGE_SIZE,
      sortBy: 'basariSirasi',
      direction: 'ASC',
    }),
  })
}

async function stratifiedSearch(groupIds, options) {
  const first = await searchPage(groupIds, 0, options)
  const lastPage = Number(first.totalPages) - 1
  const pages = [...new Set([Math.floor(lastPage / 2), lastPage].filter((page) => page > 0))]
  const rest = await Promise.all(pages.map((page) => searchPage(groupIds, page, options)))
  return [first, ...rest]
}

function positiveNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : null
}

function quotaNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : null
}

function mapProgram(row, dataYear) {
  const currentYear = Number(row.yil ?? dataYear)
  const years = [0, 1, 2].map((offset) => {
    const suffix = offset === 0 ? '' : String(offset)
    return {
      year: currentYear - offset,
      baseScore: positiveNumber(row[`minPuan${suffix}`]),
      successRank: positiveNumber(row[`basariSirasi${suffix}`]),
      quota: quotaNumber(offset === 0 ? row.kontenjan : row[`gk${suffix}`]),
    }
  })
  const programCode = positiveNumber(row.kilavuzKodu)
  const isAssociate = Number(row.birimTuruId) === 47
  const type = String(row.universiteTuru ?? '').toUpperCase()

  return {
    programCode,
    universityId: Number(row.universiteId),
    universityName: String(row.universiteAdi ?? ''),
    universityType: type === 'DEVLET' || type === 'VAKIF' ? type : 'OTHER',
    city: String(row.ilAdi ?? row.uniIlAdi ?? ''),
    programName: String(row.birimAdi ?? ''),
    programGroup: String(row.birimGrupAdi ?? ''),
    scoreType: String(row.puanTuru ?? ''),
    degreeType: String(row.birimTuruAdi ?? ''),
    language: String(row.ogrenimDiliAdi ?? ''),
    scholarship: String(row.bursOraniAdi ?? ''),
    appliedTraining: row.uygulamaliEgitimModeli ? String(row.uygulamaliEgitimModeli) : null,
    minimumSuccessRank: positiveNumber(row.minBasariSirasi),
    minimumSuccessRankCondition: row.minBasariSirasiKosul ? String(row.minBasariSirasiKosul) : null,
    years,
    sourceUrl: `https://yokatlas.yok.gov.tr/${isAssociate ? 'onlisans.php' : 'lisans.php'}?y=${programCode}`,
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    res.setHeader('Cache-Control', 'no-store')
    return res.status(405).json({ error: 'Only GET is supported' })
  }

  try {
    const url = new URL(req.url ?? '/', `https://${req.headers.host ?? 'unirehber.vercel.app'}`)
    const keywords = [...new Set(url.searchParams.getAll('keyword').map((word) => word.trim()).filter((word) => word.length >= 3))]
    if (keywords.length === 0 || keywords.length > MAX_KEYWORDS) {
      res.setHeader('Cache-Control', 'no-store')
      return res.status(400).json({ error: `Send between 1 and ${MAX_KEYWORDS} program keywords` })
    }

    const { groups, provinces } = await getReferenceData()
    const groupsFound = matchedGroups(groups, keywords)
    if (groupsFound.length === 0) {
      res.setHeader('Cache-Control', CACHE_CONTROL)
      return res.status(200).json({
        source: 'YÖK Atlas',
        dataYear: new Date().getFullYear(),
        retrievedAt: new Date().toISOString(),
        matchedProgramGroups: [],
        programs: [],
      })
    }

    const groupIds = groupsFound.map((group) => group.id)
    const requestedCities = [...new Set(url.searchParams.getAll('city').map(normalizeText))]
    if (requestedCities.length > 81) return res.status(400).json({ error: 'Too many cities' })
    const cityCodes = requestedCities.map(city => Number(provinces.find(province => normalizeText(province.ilAdi) === city)?.ilKodu))
    if (cityCodes.some(code => !code)) return res.status(400).json({ error: 'The selected province is not in YÖK Atlas data' })
    const preferredType = url.searchParams.get('type')
    const universityType = ['DEVLET','VAKIF'].includes(preferredType) ? preferredType : undefined
    const searches = cityCodes.length
      ? cityCodes.map(cityCode => stratifiedSearch(groupIds, { cityCode, universityType }))
      : [stratifiedSearch(groupIds, { universityType })]
    const pages = await Promise.all(searches)
    const rows = new Map()
    for (const page of pages.flat()) {
      for (const row of page.content ?? []) {
        const provinceCode = Number(row.uniIlKodu ?? row.ilKodu)
        const universityType = String(row.universiteTuru ?? '').toUpperCase()
        const universityId = Number(row.universiteId)
        if (
          row.kilavuzKodu
          && (!cityCodes.length || cityCodes.includes(provinceCode))
          && (!preferredType || universityType === preferredType)
          && provinceCode >= 1 && provinceCode <= 81
          && Number.isInteger(universityId) && universityId > 0
          && (universityType === 'DEVLET' || universityType === 'VAKIF')
          && /ÜNİVERSİTE|UNIVERSITE/i.test(String(row.universiteAdi ?? ''))
        ) {
          rows.set(Number(row.kilavuzKodu), mapProgram(row, Number(page.yil)))
        }
      }
    }

    res.setHeader('Cache-Control', CACHE_CONTROL)
    return res.status(200).json({
      source: 'YÖK Atlas',
      dataYear: Number(pages[0][0].yil ?? new Date().getFullYear()),
      retrievedAt: new Date().toISOString(),
      matchedProgramGroups: groupsFound.map((group) => group.name),
      programs: [...rows.values()],
    })
  } catch (error) {
    console.error('YÖK Atlas program search failed:', error)
    res.setHeader('Cache-Control', 'no-store')
    return res.status(502).json({ error: 'YÖK Atlas verisine şu anda ulaşılamıyor. Lütfen daha sonra tekrar dene.' })
  }
}
