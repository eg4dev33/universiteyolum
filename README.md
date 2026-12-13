# Üniversite Yolum · ÜniRehber

**Üniversite tercihini ilgi alanların ve yaşam koşulların üzerinden keşfet.**

[Canlı uygulama](https://universiteyolum.vercel.app/) · [Hata bildir](https://github.com/eg4dev33/universiteyolum/issues)

Türkiye’de üniversite adayları için açık kaynak keşif ve karar destek uygulaması. React, TypeScript ve Vite ile geliştirilir; Vercel üzerinde yayınlanır.

## Özellikler

- Üniversite ve bölüm keşfi, favoriler ve karşılaştırma.
- Yanıtlara göre ilerleyen tercih testi ve indirilebilir rapor.
- Bölge, şehir ve burs sınırlarına uyan, gerekçeli program önerileri.
- YÖK Atlas program verileri ve resmî kaynak bağlantıları.
- Mobil uyum, dokuz bölümlü ana sayfa ve üç tema.

## Eşleştirme

Kariyer ilgisi, çalışma biçimi ve güçlü alan yanıtları program anahtar kelimelerine dönüşür. Bölge/il koşulları ve kesin burs sınırları önce uygulanır. Eğitim dili, kurum türü ve uygulamalı eğitim kalan adayları sıralar. Sonuç bulunamazsa koşullar sessizce gevşetilmez.

Motor deterministiktir; LLM analizi veya uydurma uygunluk yüzdesi kullanmaz. Her öneri gerekçeler ve eksik veri notlarıyla sunulur. Yerleşme garantisi vermez.

## Kurulum

Node.js 24 ve npm gereklidir.

```sh
git clone https://github.com/eg4dev33/universiteyolum.git
cd universiteyolum
npm ci
npm run dev
```

Canlı program sorguları internet ve YÖK Atlas erişimi gerektirir; API anahtarı gerekmez.

```sh
npm run test:matching
node --test tests/program-api.test.mjs
npm run lint
npm run build
npm run preview
```

## Kod yapısı

| Dosya | Görev |
| --- | --- |
| src/App.tsx | Test, rapor ve ürün akışları |
| src/Landing.tsx | Ana sayfa |
| src/matching.ts | Açıklanabilir sıralama |
| src/location.ts | Bölge ve il sınırları |
| api/yok-programs.mjs | YÖK Atlas sorguları |
| tests/ | Eşleştirme ve API regresyon testleri |
| server/store.mjs | Deneysel yerel hesap deposu |

## Durum ve yol haritası

Aktif geliştirme aşamasındadır. Program sorguları örneklemeli sayfalama kullanır; tüm programların tarandığı iddia edilmez. Bölüm tanıtımlarının kapsamı sınırlıdır. Ulaşım süresi, yurt garantisi ve net yaşam maliyeti gibi doğrulanamayan bilgiler puanlanmaz.

Hesap altyapısı deneysel ve yereldir; Vercel yayınında kapalıdır. Favoriler ve raporlar tarayıcıda saklanır. Tam erişilebilirlik ve saha performansı denetimi beklemektedir.

Öncelikler: veri kapsamı, erişilebilirlik, gelişmiş konum çözümleme, kapsamlı program taraması ve kalıcı hesap depolaması.

## Katkı

Hata bildirimlerine beklenen/gerçekleşen davranışı ve kişisel bilgi içermeyen örnek yanıtları ekle. Eşleştirme değişikliklerine regresyon testi ekleyerek küçük pull request gönder. Gerçek kullanıcı kayıtlarını, şifreleri veya API anahtarlarını depoya yükleme.

## Lisans ve kaynaklar

Özgün proje kodu [MIT](LICENSE) lisanslıdır. Fotoğraflar, yazı tipleri ve dış veri kaynakları kendi lisans ve kullanım koşullarına tabidir. Fotoğraf atıfları uygulamada ve kaynak kodundaki görsel kayıtlarında, yazı tipi lisansları public/fonts altında bulunur. MIT lisansı üçüncü taraf haklarını değiştirmez.

Geliştirme sürecinde Codex kullanılmıştır. Proje herhangi bir destek programına kabul edildiği veya resmî kurumlarla bağlantılı olduğu iddiasında bulunmaz.
