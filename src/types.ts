export type University = {
  id: string
  name: string
  city: string
  type: 'Devlet' | 'Vakıf'
  founded: number | null
  website?: string
  languages: string[]
  campus: string
  housing: string
  scholarship: string
  studentCount: number | null
  verified: boolean
  lastChecked: string
  sourceUrl: string
}

export type Department = {
  id: string
  name: string
  faculty: string
  description: string
  duration: number
  language: string
  degree: 'Lisans' | 'Önlisans'
  universityIds: string[]
  careers: string[]
  sourceUrl: string
}

export type ProgramAdmissionYear = {
  year: number
  baseScore: number | null
  successRank: number | null
  quota: number | null
}

export type YokProgram = {
  programCode: number
  universityId: number
  universityName: string
  universityType: 'DEVLET' | 'VAKIF' | 'OTHER'
  city: string
  programName: string
  programGroup: string
  scoreType: string
  degreeType: string
  language: string
  scholarship: string
  appliedTraining: string | null
  minimumSuccessRank: number | null
  minimumSuccessRankCondition: string | null
  years: ProgramAdmissionYear[]
  sourceUrl: string
}

export type YokProgramSearchResponse = {
  source: 'YÖK Atlas'
  dataYear: number
  retrievedAt: string
  matchedProgramGroups: string[]
  programs: YokProgram[]
}

export type CareerInterest = {
  label: string
  percentage: number
}

export type MatchAnswer = string | number
export type Page = 'university' | 'home' | 'universities' | 'departments' | 'quiz' | 'compare' | 'favorites' | 'dashboard' | 'assistant' | 'events' | 'privacy' | 'purpose' | 'vision' | 'mission'
