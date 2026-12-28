# MATH-PAC · Organizacja pracy studia

Gra uczy dzieci porównywania liczb, liczenia, dodawania i odejmowania. Dziecko ma wiedzieć, dokąd iść, co zrobić i dlaczego odpowiedź jest poprawna. Po błędzie ma okazję spróbować ponownie.

## Kto podejmuje decyzje

Właściciel projektu ustala priorytety i decyduje o publikacji. Prowadzący produkcję koordynuje prace nad wersją, uzgadnia wspólne zasady gry, rozstrzyga kolizje między modułami i składa całość. QA niezależnie sprawdza wynik. Poniższe role opisują odpowiedzialność w projekcie. Jedna osoba lub jeden agent może pełnić kilka funkcji.

```text
Właściciel projektu
└── Prowadzący produkcję
    ├── Reżyseria i produkcja
    │   ├── Creative Director + Game Director
    │   └── Producer + Project Manager
    ├── Projektowanie gry
    │   ├── Lead Game Designer + System Designer
    │   └── Level Designer + Narrative Designer + UI/UX Designer
    ├── Programowanie
    │   ├── Technical Director + Gameplay Programmer
    │   └── Engine Programmer + AI Programmer
    ├── Grafika i animacja
    │   ├── Art Director + Concept Artist + 3D Artist
    │   └── Animator + VFX Artist + Technical Artist
    ├── Dźwięk
    │   └── Audio Director + Sound Designer
    └── Kontrola jakości
        └── QA Lead + QA Tester
```

W tej wersji gra działa w przeglądarce i zapisuje profil lokalnie. Odpowiedzialność za zapis należy do programistów rozgrywki. Stanowiska programisty serwerów i kompozytora pozostają do obsadzenia, gdy pojawi się zakres dla tych ról.

## Podział pracy przy kampanii 500 etapów

| Zespół | Odpowiedzialność | Główne pliki |
| --- | --- | --- |
| Produkcja i integracja | Kierunek gry, priorytety, zgodność modułów, sterowanie, kamera, HUD, decyzja o gotowości do testów | `game.js`, `modes.js`, `controls.js`, `camera.js`, `hero.js`, `navigation.js`, `play.css` |
| Kampania i UX | Kolejność przygód, mapa, wybór trybu, krótkie zadania i tłumaczenia | `stages.js`, `lessons.js`, `i18n.js`, `locales/`, `index.html`, `map.css` |
| Rozgrywka i AI | Potworki, porównywanie liczb, zachowanie pościgu, bezpieczeństwo po odrodzeniu | `monsters.js`, `monster-art.js`, `checkpoints.js` |
| Rzeka i transport | Łódka, odnogi i nurt rzeki, śluzy, ruch po wybranej trasie, pociąg i rakieta | `river*.js`, `express.js`, `rail-logic.js`, `rocket-course.js` |
| Projektowanie plansz | Rafa, wspinaczka, zjazd, bramy zamkowe, otwarte światy i platformy | `exploration*.js`, `course.js`, `open-land.js`, `worlds.js` |
| Grafika i jazda | Modele, krajobraz, animacje, czytelność obiektów na telefonie, gokarty i sanki | `atlas*.js`, `racer*.js`, `blocks.js`, `animals.js` |
| Dźwięk | Kolejność wypowiedzi, wyciszenie, efekty i współpraca z autorami tekstów | `lessons.js`, `effects-audio.js`, `assets/sounds/` |
| QA | Testy tras, języków, arytmetyki, odpowiedzi, powrotów i portali | `tests/smoke.html`, `tests/smoke.js`, `tests/campaign.js` |

## Nowy zespół pierwszej planszy

Po zakończeniu prac nad kampanią poprzedni zespół zakończył zadania. Do przebudowy pierwszego etapu powołano sześciu nowych agentów. Prowadzący odpowiadał za mechanikę ruchu, animację pilota, model medalu, fizykę trasy, kamerę i integrację. Zespół działał w trakcie tej sesji.

| Funkcja | Wynik |
| --- | --- |
| Dyrekcja artystyczna | Unoszące się wyspy z drzewami i ścieżkami w `sky-art.js` |
| Projekt otoczenia | Niebo, chmury, zamek i balony w `sky-horizon.js` |
| Programowanie grafiki | Mosty, stopnie i zjeżdżalnia w `sky-crossings.js` |
| Projekt mapy | Nowy ekran wyboru wyspy w `map.css` i `sky-atlas.svg` |
| Projekt interfejsu | Brama z kluczami i ekran gry w `sky-ui.css` |
| Niezależne QA | Przejście trasy z asystą i bez niej, powrót po upadku i kontrola portalu w `tests/campaign.js` |

Przy odbiorze pierwszej wyspy sprawdzamy trzy osobne widoki w Chrome. Na [mapie](docs/mapa-przygod.jpg) można rozpoznać etap po balonie. Zagadka wskazuje liczbę na bramie. [Po wejściu do ogrodów](docs/podniebne-ogrody.jpg) widać pilota, pierwszy medal, ścieżkę i wiatrak. Po zebraniu dziesiątki portal przenosi do Ekspresu liczb.

## Od pomysłu do grywalnej wersji

1. **Produkcja** opisuje cel dziecka, prosty przykład zadania, sposób wygranej i powrotu po błędzie. Wyznacza właściciela modułu i osobę testującą.
2. **Projektanci** uzgadniają sterowanie dotykowe i klawiaturę, balans, tekst oraz odczyt. Wybór liczby musi mieć jednoznaczne objaśnienie.
3. **Programiści i artyści** przygotowują grywalny fragment. Plansza zarządza ruchem i światem. Wspólny kod obsługuje postęp, głos, pauzę i przejście do kolejnego etapu. Jeden moduł ma jednego autora w danym momencie.
4. **Przegląd techniczny** obejmuje ponowne wejście, zmianę rozmiaru okna, wielokrotne kliknięcie, odrodzenie i sprzątanie poprzedniej sceny.
5. **QA** odtwarza błąd na konkretnym etapie, zapisuje tryb, język, rozmiar, sterowanie, kroki, wynik oczekiwany i faktyczny. Autor poprawia kod, QA ponawia próbę.
6. **Prowadzący** uruchamia pełne testy, ogląda grę na ekranie komputera i w widoku telefonu, raportuje ograniczenia i przekazuje wersję właścicielowi.

## Kiedy etap jest gotowy

- Na mapie, w poleceniu i na planszy widnieje ten sam rodzaj przygody.
- Istnieje droga od startu przez wszystkie dziesięć celów do portalu. Portal działa tylko raz.
- Na zwrotnicach i przy śluzach zły wybór pozwala spróbować ponownie. Potworki z równą liczbą odbijają się. Większy przeciwnik cofa do ostatniej flagi i daje trzy sekundy ochrony.
- Powrót zachowuje uratowane zwierzęta. Gra nie wydaje dwa razy tej samej nagrody w ramach przejazdu.
- Napisy i objaśnienia działają po polsku, angielsku, niemiecku i francusku. Z wyciszonym głosem dziecko nadal widzi instrukcję.
- Sterowanie jest dostępne bez myszy. Tabliczki są czytelne także przy liczbach czterocyfrowych.
- Testy w [lokalnej przeglądarce](http://127.0.0.1:8765/tests/smoke.html) kończą się wynikiem OK. Osobno sprawdzamy wygląd i sterowanie w działającej grze.
