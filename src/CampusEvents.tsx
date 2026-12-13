import { useEffect, useState } from 'react'

const fairCalendar = 'https://www.ieu.edu.tr/aday/tr/fuar-takvimi'
const istanbulDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' })
const dateFormat = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul',
})

const events = [
  {
    title: 'Yapay zekâ çağında kişisel verilerin korunması',
    universityIds: ['yok-232846'],
    type: 'Sempozyum',
    start: '2026-12-07',
    end: '2026-12-08',
    place: 'Çevrim içi · ASBÜ canlı yayını',
    detail: 'Ankara Sosyal Bilimler Üniversitesinin duyurduğu program, yapay zekânın hukuk ve mahremiyetle kesiştiği konuları ele alıyor. Açılış 7 Aralık günü 09.15’te.',
    source: 'https://rruam.asbu.edu.tr/tr/duyuru/bilisim-uzay-ve-hukuk-sempozyumlari-i-yapay-zeka-caginda-kisisel-verilerin-korunmasi',
  },
  {
    title: 'Ankara’da üniversite tanıtım fuarı',
    universityIds: ['yok-116147', 'hacettepe'],
    type: 'Aday öğrenci buluşması',
    start: '2026-12-14',
    end: '2026-12-15',
    place: 'Ankara · Hacettepe Üniversitesi Beytepe Kongre Merkezi',
    detail: 'İzmir Ekonomi Üniversitesi bu fuarda standıyla yer alacağını duyurdu. Adaylar bölümler, burslar ve kampüste yaşam hakkında bilgi alabilir.',
    source: fairCalendar,
  },
  {
    title: '7. Havacılık ve Uzay Bilimleri Fakültesi Öğrenci Sempozyumu',
    universityIds: ['yok-109868'],
    type: 'Öğrenci sempozyumu',
    start: '2026-12-17',
    end: '2026-12-18',
    place: 'Kayseri · Erciyes Üniversitesi, HUBF B Blok Konferans Salonu',
    detail: 'Havacılık ve Uzay Bilimleri Fakültesi öğrenci çalışmalarına ev sahipliği yapıyor. Fakültenin takvimine göre oturum programı 11 Aralık’ta kesinleşecek.',
    source: 'https://havacilik.erciyes.edu.tr/tr/duyuru-detay/7-hubf-ogrenci-sempozyumu',
  },
  {
    title: 'İstanbul’da üniversite tanıtım fuarı',
    universityIds: ['yok-116147'],
    type: 'Aday öğrenci buluşması',
    start: '2027-02-11',
    end: '2027-02-11',
    place: 'İstanbul · Selectum City Ataşehir Hotel',
    detail: 'İzmir Ekonomi Üniversitesinin aday öğrenci takvimindeki İstanbul buluşması.',
    source: fairCalendar,
  },
]

function formatDates(start: string, end: string) {
  const first = new Date(start + 'T12:00:00+03:00')
  return start === end ? dateFormat.format(first) : dateFormat.formatRange(first, new Date(end + 'T12:00:00+03:00'))
}

export default function CampusEvents({ compact = false, universityId }: { compact?: boolean; universityId?: string }) {
  const [today, setToday] = useState(() => istanbulDay.format(new Date()))
  useEffect(() => {
    if (universityId && !events.some(event => event.universityIds.includes(universityId))) return
    const nextMidnight = Date.parse(today + 'T00:00:00+03:00') + 86_400_000
    const timer = window.setTimeout(() => setToday(istanbulDay.format(new Date())), Math.max(0, nextMidnight - Date.now()))
    return () => window.clearTimeout(timer)
  }, [today, universityId])
  const upcoming = events.filter(event => event.end >= today && (!universityId || event.universityIds.includes(universityId)))

  if (compact) {
    const event = upcoming[0]
    if (!event) return null
    return (
      <p className="department-facts">
        <strong>{formatDates(event.start, event.end)}</strong><br />
        <a href={event.source} target="_blank" rel="noreferrer">{event.title}</a>
      </p>
    )
  }

  return (
    <section className="directory-page section-wrap" aria-labelledby="campus-events-heading">
      <div className="page-intro">
        <span className="section-kicker">Etkinlik takvimi</span>
        <h1 id="campus-events-heading">Kampüste<br /><em>ne var?</em></h1>
        <p>Tanıtım fuarlarını ve öğrenci buluşmalarını incele. Katılım koşullarını ve son programı her etkinliğin resmî duyurusunda bulabilirsin.</p>
      </div>
      {upcoming.length ? (
        <div className="department-directory">
          {upcoming.map(event => (
            <article key={event.start + event.title} className="department-card">
              <span className="section-kicker">{event.type}</span>
              <h2>{event.title}</h2>
              <p><strong>{formatDates(event.start, event.end)}</strong><br />{event.place}</p>
              <p className="department-description">{event.detail}</p>
              <a className="department-source" href={event.source} target="_blank" rel="noreferrer" aria-label={event.title + ' — resmî duyuru'}>Resmî duyuruyu incele</a>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h2>Yaklaşan etkinlik kaydı bulunmuyor.</h2>
          <p>Yeni tarihler için üniversitenin aday öğrenci takvimini inceleyebilirsin.</p>
          <a href={fairCalendar} target="_blank" rel="noreferrer">İzmir Ekonomi Üniversitesi fuar takvimi</a>
        </div>
      )}
      <p className="department-facts">Duyuruların son kontrolü <time dateTime="2026-12-04">4 Aralık 2026</time>.</p>
    </section>
  )
}
