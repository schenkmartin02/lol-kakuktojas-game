# 🥚 LoL Kakukktojás

**Melyik bajnok lóg ki a sorból?** — Napi League of Legends kvízjáték modern,
üveghatású (glassmorphism) felülettel, mindig friss patch-adatokkal.

## ✨ Funkciók

- **📅 Napi kihívás** — minden nap 5 kör, egyre nehezebb feladványokkal. A
  feladványsor a dátumból származó seeddel készül, így a világon mindenki
  ugyanazt kapja. Eredménymegosztás emoji-ráccsal (🟩🟥), 🔥 napi sorozat,
  visszaszámláló a következő kihívásig.
- **🎯 Gyakorló mód** — végtelen körök 3 élettel, pontokkal és
  sorozatbónusszal, nehézségenként mentett rekorddal.
- **3 nehézségi szint**
  - **Könnyű:** jól ismert bajnokok, 4 kártya, egyértelmű kategóriák
    (szerepkör, mana/energia, közelharci–távolsági)
  - **Közepes:** teljes bajnoklista, rejtettebb kategóriák (másodlagos
    szerepkör, sebzéstípus, bármilyen erőforrás)
  - **Nehéz:** 5 kártya és trükkös kategóriák (alap mozgási sebesség,
    Riot-féle nehézségi besorolás), változatos csoportokkal álcázva
- **🧠 Mindig egyértelmű megoldás** — a generátor minden feladványt
  leellenőriz: az adott szinten látható egyetlen kategória szerint sem lehet
  másik bajnok az egyedüli kilógó.
- **💡 Tipp-rendszer** — elárulja, melyik kategóriát figyeld (napi módban
  naponta 1×, gyakorlásban 50 pontért).
- **🔄 Mindig friss adatok** — az oldal betöltéskor a
  [Riot Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon)
  API-ból kéri le a **legfrissebb patch** bajnokait magyar lokalizációval.
  Új patch = automatikusan új adatok, kód módosítása nélkül. Ha a CDN nem
  érhető el, korábbi gyorsítótárból vagy beépített tartalék-adatcsomagból
  játszhatsz tovább.
- **Reszponzív, akadálymentes** — mobilon és asztali gépen is szép,
  billentyűzettel is játszható (1–5: választás, Enter: következő kör),
  tiszteletben tartja a `prefers-reduced-motion` beállítást.

## 🚀 Futtatás

Nincs build lépés, nincs függőség — statikus oldal. ES-modulokat használ,
ezért egyszerű HTTP-szerver kell alá (a `file://` nem elég):

```bash
# Python
python3 -m http.server 8080

# vagy Node
npx serve .
```

Ezután nyisd meg: <http://localhost:8080>

## 🌍 Publikálás GitHub Pagesre

1. Repó → **Settings → Pages**
2. Source: **Deploy from a branch**, branch: `main` (root)
3. Kész — az oldal a `https://<felhasznalónév>.github.io/<repó>/` címen fut.

## 🗂 Felépítés

```
index.html              — a teljes UI váza (képernyők, modal)
assets/css/style.css    — glassmorphism design, animációk, reszponzív szabályok
assets/js/data.js       — Data Dragon betöltés (élő → gyorsítótár → tartalék)
assets/js/puzzle.js     — feladványgenerátor: kategóriák, seedelt véletlen,
                          egyértelműség-ellenőrzés, napi terv
assets/js/main.js       — képernyők, játékmenet, mentések, megosztás, konfetti
assets/js/fallback-data.js — offline tartalék-adatcsomag
```

## ⚖️ Jogi megjegyzés

A *LoL Kakukktojás* nem hivatalos rajongói projekt, amelyet a Riot Games nem
támogat és nem hagyott jóvá. A League of Legends és a bajnokképek a Riot
Games, Inc. védjegyei, illetve tulajdona; az adatok és képek a nyilvános
Data Dragon szolgáltatásból származnak.
