import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { departments, faqItems, universities, universityImages } from "./data";
import type { Page } from "./types";
import CampusEvents from "./CampusEvents";
import "./styles/story.css";

const chapters = [
  "Başlangıç",
  "Türkiye senin kampüsün",
  "Bölümünü bul",
  "Seni tanıyalım",
  "Sana uygun seçenekler",
  "Karşılaştır",
  "Kampüs yaşamı",
  "Öğrenci asistanı",
  "Yolunu seç",
];
const number = (value: number) => String(value + 1).padStart(2, "0");
const cities = [
  {
    name: "İstanbul",
    id: "istanbul",
    description: "Şehrin içinde, hayatın merkezinde.",
    campus: "İstanbul Üniversitesi",
  },
  {
    name: "Ankara",
    id: "bilkent",
    description: "Yeni fikirlerin buluştuğu başkent.",
    campus: "Bilkent Üniversitesi",
  },
  {
    name: "İzmir",
    id: "ege",
    description: "Ege’de kendine bir yer aç.",
    campus: "Ege Üniversitesi",
  },
];
const fields = [
  ["Mühendislik ve teknoloji", "Bilgisayar Mühendisliği", "bilgisayar"],
  ["Sağlık bilimleri", "Tıp", "tip"],
  ["Hukuk", "Hukuk", "hukuk"],
  ["Eğitim", "Matematik Öğretmenliği", "matematik-ogretmenligi"],
  ["Sanat ve tasarım", "Mimarlık", "mimarlik"],
  ["Sosyal bilimler", "Psikoloji", "psikoloji"],
  ["Fen bilimleri", "Fizik", "fizik"],
  ["İşletme ve ekonomi", "Ekonomi", "ekonomi"],
];
const examples = ["bogazici", "bilkent"].map((id) =>
  universities.find((item) => item.id === id)!,
);
type Props = {
  go: (page: Page) => void;
  city: (name: string) => void;
  department: (id: string) => void;
  quiz: (answer?: string) => void;
  ask: (question: string) => void;
  firstQuestion: { title: string; options?: string[] };
};
function Photograph({
  campus,
  hero = false,
}: {
  campus: "bilkent" | "bogazici";
  hero?: boolean;
}) {
  const photo = universityImages[campus];
  return (
    <figure className="campus-photo">
      <img
        src={photo.src}
        srcSet={photo.src + " 640w, /campus/" + campus + "-1200.webp 1200w"}
        sizes={hero ? "(max-width:760px) 100vw, 48vw" : "100vw"}
        width={1200}
        height={758}
        fetchPriority={hero ? "high" : undefined}
        loading={hero ? "eager" : "lazy"}
        decoding="async"
        alt={
          campus === "bilkent"
            ? "Bilkent Üniversitesi ana kampüs meydanı ve yeşil yürüyüş yolları"
            : "Boğaziçi Üniversitesi Kuzey Kampüs Piramidi gece aydınlatması"
        }
      />
      <figcaption>
        <span>
          {campus === "bilkent"
            ? "Bilkent Üniversitesi · Ankara"
            : "Boğaziçi Üniversitesi · İstanbul"}
        </span>
        <a href={photo.sourceUrl} target="_blank" rel="noreferrer">
          {photo.credit}
        </a>
      </figcaption>
    </figure>
  );
}
export default function Landing({
  go,
  city,
  department,
  quiz,
  ask,
  firstQuestion,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [navigationOpen, setNavigationOpen] = useState(false);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const sections = [...element.querySelectorAll<HTMLElement>(".chapter")];
    let positions: number[] = [];
    let start = 0;
    let distance = 1;
    let frame = 0;
    function update() {
      frame = 0;
      const position = window.scrollY + window.innerHeight * 0.4;
      setActive(
        Math.max(
          0,
          positions.findLastIndex((top) => top <= position),
        ),
      );
      const amount = Math.min(
        1,
        Math.max(0, (window.scrollY - start) / distance),
      );
      progress.current?.style.setProperty("--progress", String(amount));
    }
    function measure() {
      positions = sections.map(
        (section) => section.getBoundingClientRect().top + window.scrollY,
      );
      start = positions[0];
      distance = Math.max(1, element!.offsetHeight - window.innerHeight);
      update();
    }
    function scroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const resize = new ResizeObserver(measure);
    resize.observe(element);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", measure);
    measure();
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", measure);
    };
  }, []);
  function jump(index: number) {
    root.current
      ?.querySelectorAll<HTMLElement>(".chapter")
      [index]?.scrollIntoView({
        block: "start",
        behavior: window.matchMedia("(prefers-reduced-motion:reduce)").matches
          ? "instant"
          : "smooth",
      });
    setNavigationOpen(false);
  }
  function section(index: number, children: ReactNode) {
    return (
      <section
        className={"chapter chapter-" + index}
        data-index={index}
        aria-labelledby={"heading-" + index}
      >
        {children}
      </section>
    );
  }
  const actions = (
    <div className="story-actions">
      <button className="button-primary" onClick={() => quiz()}>
        Uyumunu keşfet
      </button>
      <button className="text-link" onClick={() => go("universities")}>
        Üniversitelere göz at
      </button>
    </div>
  );
  return (
    <div className="story" ref={root}>
      <div className="reading-progress" ref={progress} aria-hidden="true" />
      <nav className="chapter-nav" aria-label="Ana sayfa bölümleri">
        <button
          disabled={!active}
          onClick={() => jump(active - 1)}
          aria-label="Önceki bölüm"
        >
          ‹
        </button>
        <button
          className="chapter-current"
          aria-expanded={navigationOpen}
          aria-controls="chapter-menu"
          onClick={() => setNavigationOpen(!navigationOpen)}
        >
          <b>{number(active)}</b>
          <span> / 09</span>
          <span className="chapter-current-name">{chapters[active]}</span>
        </button>
        <button
          disabled={active === 8}
          onClick={() => jump(active + 1)}
          aria-label="Sonraki bölüm"
        >
          ›
        </button>
        {navigationOpen && (
          <div
            id="chapter-menu"
            className="chapter-menu"
            onKeyDown={(event) => {
              if (event.key === "Escape") setNavigationOpen(false);
            }}
          >
            {chapters.map((name, index) => (
              <button
                key={name}
                aria-current={active === index ? "step" : undefined}
                onClick={() => jump(index)}
              >
                <span>{number(index)}</span>
                {name}
              </button>
            ))}
          </div>
        )}
      </nav>
      {section(
        0,
        <>
          <div className="opening-copy">
            <p className="overline">Kendine giden yolu keşfet</p>
            <h1 id="heading-0">
              Geleceğini
              <br />
              keşfet.
              <br />
              <em>Kendi yolunu seç.</em>
            </h1>
            <p className="opening-description">
              Bir bölümden, bir şehirden, bir hayalden başla.
              <br className="desktop-break" /> Sana uygun üniversite hayatını
              birlikte bulalım.
            </p>
            {actions}
          </div>
          <div className="opening-photography">
            <Photograph campus="bilkent" hero />
          </div>
          <div className="opening-bottom">
            <button className="scroll-cue" onClick={() => jump(1)}>
              <span aria-hidden="true">↓</span> Hikâyeni keşfetmek için kaydır
            </button>
            <span>Senin ilgin. Senin önceliklerin. Senin tercihin.</span>
          </div>
        </>,
      )}
      {section(
        1,
        <>
          <div className="section-topline">
            <p className="overline">Üniversite keşfi</p>
            <span>
              {universities.length} üniversite ·{" "}
              {new Set(universities.map((u) => u.city)).size} il
            </span>
          </div>
          <div className="chapter-heading">
            <h2 id="heading-1">
              Türkiye senin <em>kampüsün.</em>
            </h2>
            <p>
              Her şehrin başka bir ritmi var.
              <br />
              Senin hayatına uyanı bul.
            </p>
          </div>
          <div className="story-list city-photos">
            {cities.map(({ name, id, description, campus }) => (
              <article className="city-photo-row" key={id}>
                <button
                  onClick={() => city(name)}
                  aria-label={name + " üniversitelerini incele"}
                >
                  <div className="city-image">
                    <img
                      src={universityImages[id].src}
                      alt={campus + " kampüsünden görünüm"}
                      width={640}
                      height={440}
                      loading="lazy"
                    />
                    <span>
                      {universities.filter((u) => u.city === name).length}{" "}
                      üniversite
                    </span>
                  </div>
                  <strong>{name}</strong>
                  <p>{description}</p>
                </button>
                <a
                  className="photo-attribution"
                  href={universityImages[id].sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  {campus} · {universityImages[id].credit}
                </a>
              </article>
            ))}
          </div>
          <button
            className="text-link section-bottom-link"
            onClick={() => go("universities")}
          >
            Bütün şehirleri ve üniversiteleri keşfet
          </button>
        </>,
      )}
      {section(
        2,
        <>
          <div className="field-intro">
            <p className="overline">Bölüm keşfi</p>
            <h2 id="heading-2">
              Merakın
              <br />
              <em>nereye götürüyor?</em>
            </h2>
            <p>
              Yapmaktan keyif aldığın şeylerin bir bölümde karşılığı olabilir.
              İlk adımı ilgini çeken alandan at.
            </p>
            <button className="text-link" onClick={() => go("departments")}>
              {departments.length} bölüm tanıtımını incele
            </button>
          </div>
          <div className="program-index">
            {fields.map(([title, sample, id]) => (
              <button key={id} onClick={() => department(id)}>
                <strong>{title}</strong>
                <span>{sample}</span>
              </button>
            ))}
          </div>
        </>,
      )}
      {section(
        3,
        <>
          <div className="quiz-intro">
            <p className="overline">Biraz senden konuşalım</p>
            <h2 id="heading-3">
              İyi bir tercih,
              <br />
              <em>seni tanımakla başlar.</em>
            </h2>
            <p>
              Önce ne istediğini keşfedelim. İlgi alanların, yaşam beklentin ve
              önceliklerin bir araya gelsin.
            </p>
            <div className="quiz-topics">
              <span>İlgi alanların</span>
              <span>Şehir tercihin</span>
              <span>Yaşam koşulların</span>
            </div>
          </div>
          <fieldset className="sample-question">
            <legend className="sr-only">{firstQuestion.title}</legend>
            <p className="overline">İlk adım · Niyetin</p>
            <h3 aria-hidden="true">{firstQuestion.title}</h3>
            <div className="sample-options">
              {firstQuestion.options?.map((answer) => (
                <button key={answer} onClick={() => quiz(answer)}>
                  <span className="radio-mark" aria-hidden="true" />
                  {answer}
                </button>
              ))}
            </div>
            <p className="question-footnote">
              Yanıtınla birlikte teste devam et.
            </p>
          </fieldset>
        </>,
      )}
      {section(
        4,
        <>
          <div className="match-intro">
            <p className="overline">Kişisel tercih raporu</p>
            <h2 id="heading-4">
              Sıralamanın
              <br />
              <em>ötesine bak.</em>
            </h2>
            <p>
              Bir üniversitenin sana uygunluğu, senin için önemli olanlarla
              başlar. Önerilerin hangi tercihlerine dayandığını gör.
            </p>
            <button className="button-primary" onClick={() => go("dashboard")}>
              Tercih raporumu aç
            </button>
          </div>
          <div className="criteria">
            <p className="criteria-caption">
              Raporda değerlendirebileceğin ölçütler
            </p>
            {[
              [
                "Akademik ilgi",
                "Hangi alanları merak ediyorsun?",
                "Seçtiğin çalışma alanları ve program içerikleri.",
              ],
              [
                "Şehir ve yaşam",
                "Nasıl bir yerde yaşamak istersin?",
                "Şehir, ulaşım ve barınma beklentilerin.",
              ],
              [
                "Ekonomik koşullar",
                "Hangi seçenekler senin için mümkün?",
                "Kurum türü ve araştırman gereken burs koşulları.",
              ],
              [
                "Eğitim deneyimi",
                "Nasıl öğrenmek istersin?",
                "Eğitim dili, uygulama ve staj beklentilerin.",
              ],
            ].map(([label, title, description]) => (
              <article key={label}>
                <span className="criteria-label">{label}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </>,
      )}
      {section(
        5,
        <>
          <div className="section-topline">
            <p className="overline">Karşılaştır ve karar ver</p>
            <button className="text-link" onClick={() => go("compare")}>
              Karşılaştırmamı aç
            </button>
          </div>
          <div className="chapter-heading">
            <h2 id="heading-5">
              Aynı masada.
              <br />
              <em>Farklı ihtimaller.</em>
            </h2>
            <p>
              Eğitim dili, şehir, barınma ve burs.
              <br />
              Seçeneklerin arasındaki farkları gör.
            </p>
          </div>
          <div className="comparison-preview">
            <table>
              <caption>İki üniversiteden karşılaştırma örneği</caption>
              <thead>
                <tr>
                  <th scope="col">Karşılaştırma ölçütü</th>
                  {examples.map((u) => (
                    <th scope="col" key={u.id}>
                      {u.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Şehir</th>
                  {examples.map((u) => (
                    <td key={u.id}>{u.city}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Kurum türü</th>
                  {examples.map((u) => (
                    <td key={u.id}>{u.type}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Eğitim dili</th>
                  {examples.map((u) => (
                    <td key={u.id}>{u.languages.join(", ")}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Bilgi kaynağı</th>
                  {examples.map((u) => (
                    <td key={u.id}>
                      <a href={u.sourceUrl} target="_blank" rel="noreferrer">
                        Üniversitenin resmî sayfası
                      </a>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <button
            className="button-primary section-bottom-link"
            onClick={() => go("universities")}
          >
            Kendi seçeneklerini ekle
          </button>
        </>,
      )}
      {section(
        6,
        <>
          <Photograph campus="bogazici" />
          <div className="campus-story">
            <p className="overline">Kampüs yaşamı</p>
            <h2 id="heading-6">
              Bir kampüs.
              <br />
              <em>Bin yeni hikâye.</em>
            </h2>
            <p>
              Bir topluluk, bir sohbet, bir ilk deneyim.
              <br />
              Üniversite hayatının derslerden sonraki hâli.
            </p>
            <button className="button-primary" onClick={() => go("events")}>
              Kampüsteki etkinlikleri keşfet
            </button>
            <div className="campus-event">
              <CampusEvents compact />
            </div>
          </div>
        </>,
      )}
      {section(
        7,
        <>
          <div className="assistant-intro">
            <p className="overline">Öğrenci asistanı</p>
            <h2 id="heading-7">
              Soruların varsa,
              <br />
              <em>buradan başlayalım.</em>
            </h2>
            <p>
              Barınma, ulaşım, bütçe… Tercih döneminde aklına takılanları
              birlikte araştır.
            </p>
          </div>
          <div className="story-list question-list">
            {faqItems.slice(0, 4).map((item) => (
              <button key={item.question} onClick={() => ask(item.question)}>
                <span>{item.question}</span>
                <span className="question-plus" aria-hidden="true">
                  +
                </span>
              </button>
            ))}
          </div>
          <p className="assistant-source-note">
            Öğrenci rehberindeki yanıtlar ve resmî kaynak yönlendirmeleriyle.
          </p>
        </>,
      )}
      {section(
        8,
        <>
          <p className="overline">Şimdi sıra sende</p>
          <h2 id="heading-8">
            Geleceğin tek bir
            <br />
            tercihten <em>ibaret değil.</em>
          </h2>
          <p>Keşfet. Kendini tanı. Kendi yolunu seç.</p>
          {actions}
        </>,
      )}
    </div>
  );
}
