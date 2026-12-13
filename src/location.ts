export const regionCities: Record<string, string[]> = {
  'İç Anadolu': ['Ankara','Eskişehir','Konya','Kayseri','Sivas','Kırıkkale','Kırşehir','Aksaray','Niğde','Nevşehir','Yozgat','Karaman','Çankırı'],
  'Marmara': ['İstanbul','Edirne','Kırklareli','Tekirdağ','Kocaeli','Sakarya','Bilecik','Bursa','Balıkesir','Çanakkale','Yalova'],
  'Ege': ['İzmir','Manisa','Aydın','Denizli','Muğla','Uşak','Kütahya','Afyonkarahisar'],
  'Akdeniz': ['Antalya','Burdur','Isparta','Mersin','Adana','Osmaniye','Hatay','Kahramanmaraş'],
  'Karadeniz': ['Bolu','Düzce','Zonguldak','Bartın','Karabük','Kastamonu','Sinop','Samsun','Amasya','Tokat','Çorum','Ordu','Giresun','Trabzon','Rize','Artvin','Gümüşhane','Bayburt'],
  'Doğu Anadolu': ['Erzurum','Erzincan','Kars','Ardahan','Iğdır','Ağrı','Van','Hakkari','Bitlis','Muş','Bingöl','Tunceli','Elazığ','Malatya'],
  'Güneydoğu Anadolu': ['Gaziantep','Kilis','Adıyaman','Şanlıurfa','Diyarbakır','Mardin','Batman','Siirt','Şırnak'],
}
const norm = (s: string) => s.toLocaleLowerCase('tr').normalize('NFKD').replace(/\p{Diacritic}/gu,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim()
const neutral = (s: string) => /^(hen[uü]z|bilmiyorum|karar vermedim|fark etmez|sinir yok|yok$)/.test(norm(s))
export function getLocationConstraint(answers: Record<string,string>) {
  let cities: string[] | null = null
  const labels: string[] = []
  let issue = ''
  const intersect = (next: string[], label: string) => {
    cities = cities === null ? next : cities.filter(city => next.includes(city))
    labels.push(label)
  }
  const region = answers['preferred-region']
  if (region && regionCities[region]) intersect(regionCities[region],region)
  const city = answers['preferred-city']
  if (city && !['Şehir fark etmez','Henüz karar vermedim'].includes(city)) intersect([city],city)
  const note = answers['location-boundary']?.trim()
  if (note && !neutral(note)) {
    const text = norm(note)
    // Negations, travel times and proximity cannot be safely inferred from province names.
    if (/istem|haric|disin|degil|olmasin|uzak|yakin|saat|dakika|\d/.test(text)) {
      issue = 'Konum notundaki olumsuzluk, yakınlık veya süre koşulunu otomatik doğrulayamıyoruz. Bölge/il seçimini netleştirip konum notuna yalnızca kabul ettiğin il veya bölgeleri yaz.'
    } else {
      const regions = Object.keys(regionCities).filter(name => new RegExp('(^| )'+norm(name)+'( |da|de|dan|den|yi|yu|nun|nin|$)').test(text))
      const namedCities = Object.values(regionCities).flat().filter(name => new RegExp('(^| )'+norm(name)+'( |da|de|ta|te|dan|den|nin|nun|$)').test(text))
      const found = [...new Set([...regions.flatMap(name => regionCities[name]),...namedCities])]
      if (found.length) intersect(found, note)
      else issue = 'Konum notunu bir il veya bölgeyle eşleştiremedik. Öneri almak için bölge/il seçimini ve konum notunu netleştir.'
    }
  }
  const resolvedCities = cities as string[] | null
  if (resolvedCities !== null && resolvedCities.length === 0) issue = 'Seçtiğin il, bölge ve konum notu birbiriyle çelişiyor. Yanıtlarını gözden geçir; bu sınırların dışından öneri gösterilmiyor.'
  return { cities: resolvedCities, labels, issue }
}

