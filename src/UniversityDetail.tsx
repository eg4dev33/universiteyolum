import { departments, faqItems, universityImages } from "./data";
import type { University } from "./types";
import CampusEvents from "./CampusEvents";

type Props = {
  university: University;
  saved: boolean;
  compared: boolean;
  compareFull: boolean;
  back: () => void;
  save: () => void;
  compare: () => void;
  department: (id: string) => void;
};
export default function UniversityDetail({
  university,
  saved,
  compared,
  compareFull,
  back,
  save,
  compare,
  department,
}: Props) {
  const photo = universityImages[university.id];
  const offered = departments.filter((item) =>
    item.universityIds.includes(university.id),
  );
  return (
    <article className="university-profile section-wrap">
      <button className="back-link" onClick={back}>
        Üniversitelere dön
      </button>
      <header className="profile-heading">
        <div>
          <p className="overline">
            {university.city} · {university.type}
          </p>
          <h1>{university.name}</h1>
        </div>
        <div className="profile-actions">
          <button
            className="button-primary"
            aria-pressed={saved}
            onClick={save}
          >
            {saved ? "Kaydedildi" : "Üniversiteyi kaydet"}
          </button>
          <button
            className="button-secondary"
            disabled={!compared && compareFull}
            aria-pressed={compared}
            onClick={compare}
          >
            {compared
              ? "Karşılaştırmada"
              : compareFull
                ? "3 üniversite seçildi"
                : "Karşılaştırmaya ekle"}
          </button>
        </div>
      </header>
      {photo && (
        <figure className="profile-photo">
          <img
            src={photo.src}
            width={1200}
            height={600}
            alt={university.name + " kampüsünden görünüm"}
          />
          <figcaption>
            <a href={photo.sourceUrl} target="_blank" rel="noreferrer">
              {photo.credit}
            </a>
          </figcaption>
        </figure>
      )}
      <div className="profile-layout">
        <div>
          <section>
            <h2>Üniversiteye yakından bak</h2>
            <dl className="profile-facts">
              <div>
                <dt>Kampüs</dt>
                <dd>{university.campus}</dd>
              </div>
              <div>
                <dt>Eğitim dili</dt>
                <dd>
                  {university.languages.join(" · ") ||
                    "Programa göre değişir. Program sayfasından doğrulanmalı."}
                </dd>
              </div>
              <div>
                <dt>Barınma</dt>
                <dd>{university.housing}</dd>
              </div>
              <div>
                <dt>Burs olanakları</dt>
                <dd>{university.scholarship}</dd>
              </div>
            </dl>
          </section>
          <section>
            <h2>Bölümleri keşfet</h2>
            {offered.length ? (
              <div className="profile-programs">
                {offered.map((item) => (
                  <button key={item.id} onClick={() => department(item.id)}>
                    <span>{item.name}</span>
                    <small>
                      {item.degree} · {item.duration} yıl
                    </small>
                  </button>
                ))}
              </div>
            ) : (
              <p>
                Bu üniversitenin bölüm tanıtımları henüz rehbere eklenmedi.
                Güncel program listesini resmî kaynaktan inceleyebilirsin.
              </p>
            )}
          </section>
          <section>
            <h2>Araştırmana yardımcı sorular</h2>
            <div className="profile-faq">
              {faqItems.slice(1, 4).map((item) => (
                <details key={item.question}>
                  <summary>{item.question}</summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
          <CampusEvents compact universityId={university.id} />
        </div>
        <aside className="profile-source">
          <p className="overline">Bilgi kaynağı</p>
          <h2>Kararını güncel bilgiyle ver.</h2>
          <p>
            Ücretler, yurt başvuruları ve program koşulları için üniversitenin
            güncel duyurularını incele.
          </p>
          <a href={university.sourceUrl} target="_blank" rel="noreferrer">
            Resmî kaynağı aç
          </a>
          <p className="source-date">
            Kayıttaki son kontrol
            <br />
            <time dateTime={university.lastChecked}>
              {new Date(
                university.lastChecked + "T12:00:00",
              ).toLocaleDateString("tr-TR")}
            </time>
          </p>
        </aside>
      </div>
    </article>
  );
}
