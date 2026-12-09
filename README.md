# SłupŻB 1.9 – obliczenia słupów żelbetowych wg PN-EN 1992-1-1

Program analogiczny do BelkaŻB (ten sam układ, wygląd i sposób pracy), przeznaczony do wymiarowania i sprawdzania słupów żelbetowych.

Trzy postacie tej samej aplikacji (wspólny kod z katalogu `web/`):
- `SlupZB.exe` – program dla Windows 10/11 (jeden plik, bez instalacji, WebView2); projekty `*.slup`, autozapis w `%LOCALAPPDATA%\SlupZB`,
- `app/app.html` – plik do otwarcia w dowolnej przeglądarce (offline),
- `webapp/slupzb.html` – wersja do publikacji jako strona claude.ai (artefakt): „Moje projekty” na koncie, pobieranie projektu i raportu.

## Poprawki 1.9 – zbrojenie słupa, zestawienia i okna jak w BelkaŻB

Przegląd wszystkich klikalnych elementów BelkaŻB 2.18 zakładka po zakładce i ujednolicenie SłupŻB:

- **Okno „Wymiary pręta”** (klik w pręt na widoku słupa, w odnośnik albo w wiersz zestawienia – jak okno pręta w BelkaŻB):
  - **średnica** pręta (zmiana średnicy wszystkich prętów tej pozycji);
  - **odcinek prosty – długość osiowa** (auto z obliczeń; zmiana = przedłużenie / skrócenie wypustu);
  - **koniec dolny**: rodzaj oparcia (fundament / strop / wypusty), dla prętów startowych – **stopka** (auto, odgięcie, bez) i **zagłębienie w fundamencie**;
  - **koniec górny**: odgięcie 1:6 do słupa wyżej, pręt prosty, zakotwienie w stropie, długość odgięcia;
  - informacja **„✔ Długość rozwinięta … ≤ L<sub>max</sub>”**, przyciski **Przywróć automatyczne / Anuluj / Zastosuj**.
- **Przedłużenie / skrócenie wypustów** nad stropem i nad fundamentem: zakład rzeczywisty na rysunku, w DXF, 3D i raporcie (gwiazdka = zadany ręcznie, kolor czerwony gdy l < l<sub>0</sub>); nowy warunek **„Długość zakładu prętów – przedłużenie / skrócenie końca pręta zadane ręcznie” (8.7.3)** w Podsumowaniu z odnośnikiem „pokaż →” otwierającym okno pręta.
- **Widok zbrojenia słupa:** szerszy przekrój (skala pozioma powiększona, opisana pod tytułem), opisy fundamentu, stropu i słupa wyżej odsunięte od prętów, **legenda** (pręty główne, startowe, strzemiona, zakłady), przyciski **Tablica pól przekroju prętów** i **Przywróć automatyczne wymiary prętów**; odnośniki i pręty klikalne na całej długości.
- **Okno zakładu prętów** osobno dla zakładu nad fundamentem i nad stropem, z długością rzeczywistą i wymaganą oraz polem przedłużenia.
- **Zestawienie stali zbrojeniowej w formacie BelkaŻB:** kolumny mas dla każdej średnicy (i gatunku stali, gdy różne), wiersz **Razem**, **masa całkowita · objętość betonu · wskaźnik kg/m³**; wiersze klikalne (okno pręta albo strzemion).
- Nowe tabele pod widokiem: **„Zakotwienie prętów w fundamencie i w stropie”** oraz **„Długości zakotwienia i zakładów”** (warunki przyczepności, f<sub>bd</sub>, σ<sub>sd</sub>, l<sub>b,rqd</sub>, α, l<sub>bd</sub>, l<sub>0</sub> – jak w BelkaŻB).
- **Schemat w Danych:** łuki momentów rysowane po lewej stronie słupa i układane jeden pod drugim (nie nachodzą na siebie etykiety G/Q), wymiar L odsunięty.
- **Pusta zakładka „Zbrojenie słupa”** (nowy projekt bez prętów): zbrojenie wymagane i przycisk **„Dobierz zbrojenie wymagane”** jak w BelkaŻB.
- **Optymalizacja:** opcja **„Rozstaw strzemion dobierany automatycznie w każdym wariancie”** (wyłączona – warianty liczone z rozstawem zadanym w projekcie).
- **Podsumowanie:** odnośniki „pokaż →” dla zakładów, zakotwienia w fundamencie i długości prętów (L<sub>max</sub>) prowadzą do okna pręta albo podświetlają wyciąg.
- **Raport:** zakotwienie w fundamencie z rzeczywistego zagłębienia, zakłady zadane ręcznie, uwaga o skali rysunku, masy wg średnic i wskaźnik zbrojenia.
- **Okno „Przekrój”** z paska nad schematem (jak w BelkaŻB): pasek doboru zbrojenia, karta przekroju z klikalnymi bokami, otuliną i wymiarami, wymiary wpisywane w karcie.
- **Przekrój i zbrojenie:** tabela **„Charakterystyki SGU”** (α<sub>e</sub>, α<sub>e,t</sub>, przekrój zarysowany w kombinacjach SGU, naprężenia, rysy) jak w BelkaŻB; opis stanu odkształceń przy wykresie odkształceń.
- **Raport:** przełącznik **Raport pełny / Statyka / Raport własny** z opisami, metoda analizy II rzędu, największa odległość pręta od pręta utrzymanego (9.5.3(6)).
- Okna z podglądem (strefy strzemion, fundament, strop, zakład) nie pokazują już pustego pola podglądu po przeliczeniu.
- Test klikania: wszystkie przyciski i elementy klikalne we wszystkich 7 zakładkach (ok. 350 kliknięć) bez błędów skryptu; testy weryfikacyjne 114/114 (nowe: wypusty nad stropem i fundamentem).

## Poprawki 1.8 – nieparzysta liczba prętów, okna jak w BelkaŻB

- **Dobór zbrojenia i szpilki – bez „pajęczyny”:** przy boku ≥ 350 mm, gdy potrzebne są 4 pręty na boku, program **dodaje piąty pręt** i szpilką łączy **tylko pręt środkowy** (●○●○●) – zamiast szpilek do każdego pręta w obu kierunkach. Dobór daje nieparzyste liczby prętów na boku (2, 3, 5, 7…), przy boku ≥ 350 mm co najmniej 3.
  - zasada konstrukcyjna zmieniona z „co najmniej czterocięte” na: **przy boku ≥ 350 mm pręt pośredni utrzymany szpilką lub strzemieniem (strzemiona co najmniej trzycięte)**; dalej obowiązuje „pręty narożne i co drugi pręt pośredni” oraz 9.5.3(6) – pręt ≤ 150 mm od pręta utrzymanego;
  - gdy na boku jest parzysta liczba prętów (np. zadana ręcznie), utrzymane są pręty symetrycznie, z jak najmniejszą liczbą szpilek;
  - **przykład:** 8⌀20 (po 3 pręty na boku 400 × 400 mm), strzemię obwodowe + 2 szpilki przy prętach środkowych.
- **Wyczyść zbrojenie zostawia strzemię:** usuwa pręty podłużne (oraz szpilki i elementy zadane ręcznie), strzemię obwodowe z jego ⌀, rozstawem i hakami zostaje i jest rysowane na pustym przekroju (prostokąt, T, L, wielobok, koło, pierścień); klik w bok pustego przekroju dodaje pręty.
- **Okno zbrojenia boku jak strefa w BelkaŻB:**
  - **Warstwa 1** – wiersze n × ⌀ (przyciski wyboru), **„+ pręty innej średnicy w tej warstwie”** (np. 2⌀20 + 1⌀16), **Rozmieszczenie**: równomiernie, normowo od naroży (wolny środek na buławę), ręcznie (osie prętów pośrednich);
  - **„+ dodaj warstwę”** – **warstwa 2** przy boku: n × ⌀, położenie względem warstwy 1 (sparowane z prętami pośrednimi warstwy 1 albo równomiernie), **odstęp w świetle** między warstwami (domyślnie wg 8.2(2));
  - podgląd boku na żywo: A<sub>s</sub> boku, rozstaw i odstęp w świetle, prześwit na buławę, „✓ Odstępy prętów wg 8.2(2) spełnione” albo komunikat; przyciski **Anuluj / Zastosuj**, **Zastosuj do wszystkich boków**, **Zastosuj też do boku przeciwległego**;
  - pręty warstwy 2 liczone w nośności (N–M, ρ, A<sub>s</sub>), w zestawieniu stali, raporcie i DXF; w sprawdzeniu 9.5.3(6) – odległość od pręta utrzymanego.
- **Okno „Wymiary przekroju”** (klik w wymiar na rysunku): b, h (D, wymiary T, L, rury), kształt przekroju, sprawdzenie danych, **Anuluj / Zastosuj**.
- **Okno „Otulina zbrojenia (4.4.1)”** (klik w pas otuliny lub opis c<sub>nom</sub>): klasy ekspozycji i konstrukcji, Δc<sub>dev</sub>, c<sub>nom</sub>, oraz **otulina poszczególnych boków** (pole puste = „auto: c<sub>nom</sub>”), objaśnienie otuliny.
- **Zaznaczanie prętów:** klik – jeden pręt, Shift + klik – kolejne; pasek **„Zaznaczono n prętów … Usuń (Delete) / Anuluj”** pod przekrojem (jak w BelkaŻB); usuwanie działa także dla prętów warstwy 2 i prętów innej średnicy. Pręty narożne pozostają (9.5.2(4)).

## Poprawki 1.7 – zbrojenie jak w BelkaŻB, zasady konstrukcyjne strzemion

- **Schemat w zakładce Dane:** zbrojenie wymagane (n⌀ w płaszczyznach y i z) wypisane jak w belce – **na wykresie M**, przy przekroju o największym momencie; kliknięcie napisu otwiera wybór średnicy prętów (warianty n⌀ dla każdej średnicy). Usunięto osobną ramkę w narożniku schematu.
- **Zakładka Wykresy i interakcja N–M:** na górze wykresy na wysokości słupa (M, V, N, ugięcie) i reakcje, niżej krzywe interakcji N–M (wybór kombinacji, kontur obciążenia dwukierunkowego) i tablica kombinacji SGN.
- **Automatyczne szpilki i strzemiona – zasady konstrukcyjne** (jak w BelkaŻB):
  - **pręty narożne i co drugi pręt pośredni utrzymane** strzemieniem lub szpilką – np. przy 5 prętach na boku utrzymane są 2 narożne i środkowy (●○●○●), przy 7 – ●○●○●○●; nigdy dwa sąsiednie pręty nieutrzymane;
  - **strzemiona co najmniej czterocięte przy boku przekroju ≥ 350 mm** (min. 2 pręty pośrednie utrzymane na takim boku – szpilki, strzemię wewnętrzne albo romb); dobór zbrojenia przy boku ≥ 350 mm daje co najmniej 4 pręty na boku;
  - obie reguły działają razem z wymaganiem PN-EN 1992-1-1 9.5.3(6) (pręt narożny, odległość ≤ 150 mm); w przekrojach T, L i wielobokach liczone dla każdego boku każdego strzemienia z uwzględnieniem ramion innych strzemion;
  - nowe sprawdzenia w Podsumowaniu i raporcie (ostrzeżenia ⚠, klik → okno Strzemiona z podświetloną opcją); przy układzie ręcznym albo „bez szpilek” program ostrzega, nie zmienia zbrojenia;
  - reguły można wyłączyć w oknie **Strzemiona i szpilki** (PN-EN 1992-1-1 sama ich nie wymaga – są to zasady konstrukcyjne, jak w BelkaŻB).
- **Przykład:** 12⌀16 (po 4 pręty na boku 400 × 400 mm), strzemię obwodowe + szpilki – czterocięte w obu kierunkach.
- **Zakładka Przekrój i zbrojenie – sterowanie jak w BelkaŻB:**
  - pasek nad przekrojem: **Dobierz zbrojenie wymagane**, **Wyczyść zbrojenie**, tablica pól przekroju prętów, strzemiona (⌀, rozstaw, cięcie – klik otwiera okno Strzemiona), **Jedna średnica na boku**, buława wibratora;
  - **Wyczyść zbrojenie** czyści także strzemiona: elementy zadane ręcznie, szpilki, rodzaj i średnice wracają do ustawień domyślnych;
  - **dodawanie prętów jak w belce:** klik w bok, naroże, krawędź lub obwód otwiera okno z liczbą i średnicą prętów (przyciski wyboru), podglądem przekroju na żywo (osie prętów, rozstaw, odległość w świetle, które pręty są utrzymane ●/○), podpowiedzią zbrojenia wymaganego oraz przyciskami **Anuluj / Zastosuj**; na pustym przekroju – „+ zbrojenie wymagane” albo „+ pręty narożne”;
  - **Jedna średnica na boku** (domyślnie włączona) – wyłączona pozwala dobierać pręty pośrednie cieńsze od narożnych.
- Poprawka: w oknie boku górnego / dolnego wymiar boku to b (wcześniej h).

## Poprawki 1.6 – strzemiona i szpilki zadawane ręcznie

- **Okno „Strzemiona i szpilki”** (kliknięcie wnętrza przekroju, przycisk strzemion, wyciąg strzemienia, widok słupa, sprawdzenia w Podsumowaniu): obok parametrów przekrój z narzędziami **⟂ Szpilka** (klik w pręt – dodaj / usuń), **▭ Strzemię wewnętrzne** (klik w dwa pręty tego samego kierunku – boki górny / dolny albo lewy / prawy), **◇ Romb** (pręty środkowe czterech boków) i **✕ Usuń** (klik w element albo pręt). Pod rysunkiem lista elementów: rodzaj, pręty, **średnica** i **haki** każdego elementu (135°, 90°, 135° + 90°), usuwanie; kliknięcie elementu na rysunku zaznacza wiersz.
- **Układ automatyczny albo ręczny:** automatycznie elementy wynikają z **rodzaju strzemion** (obwodowe + szpilki, obwodowe + strzemiona wewnętrzne zamknięte – pary prętów, obwodowe + romb + szpilki) i opcji utrzymania prętów (gdzie wymagane wg 9.5.3(6), każdy pręt, brak). Pierwsza zmiana elementu kopiuje układ automatyczny i przełącza na ręczny; „Przywróć automatyczny” wraca do rodzaju. Elementy zadane przy prętach, których już nie ma, są pomijane z komunikatem; dobór zbrojenia i optymalizacja przywracają układ automatyczny.
- **Zakładka Przekrój:** szpilki, strzemiona wewnętrzne i romb są klikalne (okno z zaznaczonym elementem); na pasku zaznaczonych prętów przyciski **⟂ Szpilka (S)** i **▭ Strzemię wewnętrzne** (dla dwóch prętów tego samego kierunku), klawisz S – szpilki przy zaznaczonych prętach.
- **Parametry:** średnica szpilek (domyślnie jak strzemion), haki szpilek, długości prostych odcinków haków strzemion i szpilek (auto = max(10⌀; 75 mm) albo zadane) ze sprawdzeniem minimum wg rys. 8.5 (135° – max(5⌀; 50 mm), 90° – max(10⌀; 70 mm)); sprawdzenie średnicy szpilek i strzemion wewnętrznych wg 9.5.3(1).
- **Spirala w słupach okrągłych i pierścieniowych:** uzwojenie ciągłe o skoku równym rozstawowi strzemion w strefach, zwoje zamykające na końcach; w zestawieniu jeden pręt o długości Σ√((π·D<sub>t</sub>)² + s²) + 2 zwoje + haki; na widoku słupa, w 3D, na wyciągu i w DXF.
- **Ścinanie z rzeczywistego układu strzemion:** liczba ramion i A<sub>sw</sub> w każdej płaszczyźnie z elementów (szpilki i strzemiona wewnętrzne – własne średnice, romb – rzut ramion na kierunek siły).
- **Rysunki:** szpilki owinięte wokół prętów skrajnych (albo wokół strzemienia) z własnymi hakami, strzemiona wewnętrzne, romb z łukami wokół prętów i hakami; zestawienie stali i wyciągi (strzemiona wewnętrzne, romb, spirala, szpilki 135° + 90°), DXF (przekrój z elementami, wyciągi), widok 3D, raport (opis elementów, haki z minimum, A<sub>sw</sub> jako suma ramion).
- Przekroje T i L: jedna szpilka obejmuje pręty obu boków na tej samej linii; szpilki zadawane ręcznie klikiem w pręt.

## Poprawki 1.5 – funkcje z BelkaŻB 2.11–2.18

- **Obciążenia jak w BelkaŻB 2.18:** kafelki rodzajów (siła pionowa z mimośrodem, siła pozioma w głowicy, obciążenie rozłożone, trapezowe, trójkątne, moment skupiony, siły z analizy ramy, temperatura ΔT), okno obciążenia z podglądem geometrii na żywo, „Grupa obciążeń” jako pierwsze pole okna (rodzaj wynika z grupy), „Dodaj” zamyka okno.
- **Grupy obciążeń:** zmienne – jedno oddziaływanie (wspólne ψ, razem obecne lub nie, razem wiodące); stałe – opcja „osobne źródło” (PN-EN 1990, tabl. A1.2(B), uw. 3): obciążenia grupy z γ<sub>G,sup</sub> albo γ<sub>G,inf</sub> niezależnie od pozostałych. Informacja w raporcie.
- **Obwiednie i reakcje (zakładka Wykresy):** obwiednie SGN max/min – M<sub>Ed</sub> z efektami II rzędu, M<sub>0Ed</sub>, M<sub>k</sub>, V<sub>Ed</sub>, N<sub>Ed</sub>; wybór źródła: obwiednia, kombinacja albo pojedyncze obciążenie; tryb „bez kombinacji” – wykresy od poszczególnych obciążeń; reakcje podporowe (podstawa, głowica) – rysunek i tabela. Rozdział obwiedni i reakcji w raporcie.
- **Zakładka Optymalizacja:** zakres wariantów (b, h / D, klasy betonu, średnice prętów i strzemion), 11 celów (koszt, masa stali, objętość betonu, η, …), limit η, ceny jednostkowe; obliczenia w wątkach roboczych z postępem i przerwaniem, najlepszy wariant, ranking, tabela z sortowaniem, „Zastosuj” / „Przywróć poprzedni projekt”.
- **Osie konstrukcyjne i koty wysokościowe** (jak 2.12–2.13): przyciski „Osie” i „Kota i osie…” w zakładce Zbrojenie słupa; oś słupa w widoku (kółko z oznaczeniem), osie przez środek przekroju (np. B/3) z przerwami na opisach wymiarów; koty: góra fundamentu / stropu niższego, spód i góra stropu nad słupem – rzędne m n.p.m. i względem ±0,000. Na rysunkach, w raporcie i DXF (warstwy OSIE, KOTY).
- **Wyciągi prętów jak w programach zbrojarskich:** strzemię zamknięte z odchylonym ramieniem (oba haki widoczne osobno), wymiary zewnętrzne i długości haków opisane wzdłuż odcinków, φ<sub>m</sub> i rozwinięcie długości w osi; szpilki z hakami owiniętymi wokół prętów; strzemiona okrągłe; pręty startowe ze stopką (φ<sub>m</sub>) i pręty odgięte 1:6. Wyciągi także w DXF (pręty podłużne w skali widoku, strzemiona w skali przekroju).
- **Widok 3D – strzemiona jak w rzeczywistości:** jeden pręt dookoła przekroju, naroża zaokrąglone promieniem osi gięcia, oba końce owinięte wokół pręta narożnego o kąt haka (zakład haków – drugi przebieg przesunięty o ⌀); szpilki z hakami wokół prętów skrajnych; strzemiona okrągłe z zakładem końców; gięcia prętów startowych i odgięć w stropie z rzeczywistym promieniem.

## Poprawki 1.4 – schemat, zmienny przekrój, haki i odgięcia prętów

- **Schemat w Danych – zaznaczanie jak w BelkaŻB:** lewy przycisk zaznacza słup (podświetlenie, wiersz „Zaznaczony: … · obciążenia… · przekrój… · podparcie… · odznacz (Esc)”), dwuklik – dodanie obciążenia na klikniętej wysokości, prawy przycisk – menu. Klik nie otwiera już od razu okien.
- **Każde obciążenie osobno na schemacie:** siły pionowe w głowicy rysowane obok siebie (G1, Q1, … z wartością charakterystyczną, długość strzałki ~ wartość, mimośród e), siły poziome, obciążenia rozłożone i siły na wysokości (wspornik) – każde jako osobna strzałka / pasmo w kolorze z legendy, kliknięcie otwiera to obciążenie. N<sub>Ed</sub> kombinacji – w wierszu kombinacji pod schematem. Ciężar własny G₀ opisany przy podstawie (wyłączony – wyszarzony „pominięty”).
- **Schemat statyczny z obciążeniami w zakładce Wykresy** (obie płaszczyzny, obok wykresów na wysokości) – kliknięcie obciążenia / podpory jak w Danych.
- **Schematy typowe** (jak „wspornik”, „utwierdzony” w BelkaŻB): pole „Schemat statyczny” i okno „Schematy typowe…” z ikonami – przegub–przegub, wspornik, utwierdzony–przegub, utwierdzony obustronnie, utwierdzony z głowicą przesuwną, rama usztywniona i nieusztywniona (k₁, k₂), słup hali (wspornik / przegub ze stężeniem, l₀,b = 0,5·l), ostatnia kondygnacja (pręty kotwione w stropie).
- **Znaczniki ✔ / ✖ / ? przy wymiarach przekroju** w Danych (b, h, D, wymiary T, L, rury) – wynik doboru w tle: przekrój wystarczający, za mały (z propozycją – kliknięcie ✖ przyjmuje) albo w trakcie sprawdzania.
- **„+ zmienny przekrój na wysokości słupa”** pod wymiarami przekroju (jak „+ zmienny przekrój w tym przęśle”): odcinki od–do z innym b × h (⌀D), η odcinka przy wierszu. Obliczenia: M<sub>Ed</sub> ≤ M<sub>Rd</sub>(N<sub>Ed</sub>) przekroju odcinka w jego punktach, rozstaw prętów, strzemiona (najmniejszy wymiar), uwaga o smukłości odcinka. Rysunki: schemat (szerokość odcinka), widok słupa (uskoki, pręty z odgięciem 1:6), 3D.
- **Chip „słup smukły – II rząd”** przenosi do sprawdzenia smukłości w Podsumowaniu.
- **Haki strzemion i szpilek jak w BelkaŻB:** strzemię owinięte wokół prętów narożnych (łuk o promieniu φ<sub>m</sub>/2 + ⌀/2 wg tab. 8.1N), haki 135° owinięte wokół pręta z prostym odcinkiem skierowanym do wnętrza (90° – wzdłuż ramion); szpilki z hakami wokół prętów skrajnych – przekrój, okna przekroju, wyciągi.
- **Promienie gięcia w skali:** odgięcia prętów w stropie i stopki prętów startowych na widoku słupa – łuki φ<sub>m</sub> = 4⌀ / 7⌀ (tab. 8.1N) w skali rysunku; na wyciągach promienie w skali ramienia.
- **Pręty ściskane do słupa wyżej z odgięciem (butelkowanie):** pręty słupa dolnego przedłużone do słupa wyżej na długość zakładu l₀ i odgięte do wnętrza o e<sub>k</sub> = ⌀ (+ zmniejszenie przekroju słupa wyżej) z nachyleniem 1:6, odgięcie w grubości stropu (gdy dłuższe – dodatkowe strzemię w miejscu odgięcia); pręty słupa wyżej obok prętów odgiętych. Zmniejszenie przekroju > 75 mm – osobne pręty startowe słupa wyżej. Wyciąg (kształt odgięty a / l<sub>k</sub> / b), zestawienie stali, 3D, DXF, raport. Okno „Góra słupa” (klik w strop): odgięcie / proste, przekrój słupa wyżej (w modelu wielokondygnacyjnym – z kondygnacji wyżej).
- **Otulina na widokach przekrojów:** opis „c<sub>nom</sub> = … mm ✎” pod przekrojem (także w Danych, w oknie przekroju i przekroju na wysokości) – kliknięcie otwiera okno otuliny; znaczniki otuliny przy krawędziach.
- Siła poprzeczna na wykresach: I rząd z MES (bez sztucznych skoków od momentów skupionych N·e) + przyrost od II rzędu.

## Poprawki 1.3 – dalsze funkcje z BelkaŻB (do wersji 2.10.2)

- **Słup wielokondygnacyjny z różnymi przekrojami** – pole „słup wielokondygnacyjny” nad schematem: zakładki to kondygnacje (K1 – najniższa), „+” dodaje kondygnację na górze (kopia najwyższej). Każda kondygnacja ma własną wysokość, przekrój, zbrojenie, podparcie i obciążenia stropu; w głowicy dostaje siły N wszystkich obciążeń kondygnacji wyżej (jako osobne przypadki do kombinacji – łączone wg nazwy i rodzaju) oraz ciężar słupów wyżej. Widok całego słupa i zestawienie kondygnacji (przekrój, zbrojenie, N z góry, N<sub>Ed,max</sub>, η) – klik przenosi do kondygnacji. Dół kondygnacji wyżej – zakład nad stropem, góra niższej – pręty na zakład.
- **Siły na dowolnej wysokości słupa**: siła pionowa ściskająca **mimośrodowa** na wysokości z (np. belka na wsporniku – moment skupiony N·e, N poniżej rośnie) i siła pozioma H na wysokości z; rozkład M i V dla każdego schematu podparcia (pręt MES, sprawdzony z rozwiązaniami analitycznymi). W oknie obciążenia pola „wysokość przyłożenia”.
- **Kliknięcie słupa na schemacie w Danych** – okno dodania obciążenia w tym miejscu: siła pionowa mimośrodowa (w głowicy lub na wysokości kliknięcia), siła pozioma, obciążenie poziome na całej wysokości, moment końcowy; rodzaj obciążenia. Podpory – warunki podparcia.
- **Schemat w Danych jak w BelkaŻB 2.10**: przyciski nad schematem **Obciążenia** (lista z polami uwzględnij / pomiń), **Przekrój** (okno przekroju z klikalnymi strefami i doborem), **Podparcie**, **Wymiary** (pokaż / ukryj); **legenda z polami obciążeń** (ciężar własny wyłączony zostaje wyszarzony „pominięty” – można go od razu włączyć); **menu pod prawym przyciskiem** (dodaj obciążenie tu, obciążenia, przekrój, podparcie, przekrój i siły na tej wysokości, wymiary); przełącznik wykresu pod schematem; na słupie – klasa betonu i przekrój × wysokość.
- **Wykres M w Danych – tylko zbrojenie wymagane** (n⌀ z doboru, kliknięcie – wybór średnicy) i jego nośność M<sub>Rd</sub>; bez zbrojenia przyjętego.
- **Widok wyboczenia z wartościami**: e<sub>i</sub>, e<sub>2</sub> i e<sub>i</sub> + e<sub>2</sub> w miejscu największego ugięcia, l₀ (β), λ / λ<sub>lim</sub>, N<sub>B</sub>.
- **Bok przekroju – okno z zakładkami**: zbrojenie boku, **otulina boku** (auto lub zadana – np. większa na ścianie zewnętrznej; sprawdzana z wymaganą), **wymiar** (b lub h), **obciążenie na boku** (siła pionowa na krawędzi boku – mimośród w stronę boku, parcie q i siła H na bok). Pas otuliny każdego boku klikalny osobno; silnik, rysunki i DXF z otuliną zależną od boku.
- **Zbrojenie słupa – rysunek**: odnośniki pozycji z **półką poziomą i ukośną strzałką** trafiającą dokładnie w pręt, pręt startowy i strzemię (opisy w rzędach, bez nakładania); kliknięcie **fundamentu** – wysokość, szerokość, otulina dolna, zagłębienie i stopka prętów startowych; kliknięcie **stropu / belki** – grubość, szerokość, zakończenie prętów (zakład / odgięcie, długość odgięcia); kliknięcie końca pręta – zakład lub odgięcie; **uchwyty granic stref zagęszczenia strzemion** (przeciąganie co 50 mm); opisy stref pionowo przy linii wymiarowej.
- **Strefy zagęszczenia strzemion – automatycznie albo ręcznie**: rozstaw w strefach i długości stref także w Danych (Zbrojenie – strzemiona), w oknie „Strefy strzemion”, z wykresu V (klik strefy) i przeciąganiem na rysunku; kontrola z 9.5.3(4).
- **Klasa betonu „Auto”** (minimalna dla ekspozycji, podnoszona w doborze tylko gdy przy niższej nie da się spełnić warunków), **blokada klasy**, **tabela parametrów klas betonu** (tab. 3.1 – klik przyjmuje klasę); **kruszywo „Auto”** – największa frakcja 8 / 16 / 22 / 32 mm dopuszczona prześwitem prętów (8.2(2)).
- **„Dobierz zbrojenie” – gdy nie da się spełnić warunków**: okno z listą niespełnionych warunków i przyczyną, „Dobierz wszystko” albo „Przyjmij najlepsze zbrojenie mimo to”.
- **„Wyczyść zbrojenie”** zeruje też ustawienia strzemion, zakładów i zakończeń prętów (automatycznie).
- **Średnice gięcia wg tab. 8.1N** (4⌀ dla ⌀ ≤ 16, 7⌀ dla ⌀ > 16; strzemiona 4⌀) – łuki i opisy φ<sub>m</sub> na wyciągach.
- Raport: siły na wysokości, obciążenia z kondygnacji wyżej, otulina boków, kruszywo i klasa betonu „Auto”.

## Poprawki 1.2 – funkcje przeniesione z BelkaŻB

- **Szybkie sprawdzenia nad zakładkami → Podsumowanie.** Kliknięcie przycisku (SGN N + M, ścinanie, SGU, konstrukcja, pożar) przenosi do Podsumowania i wyróżnia wiersz warunku niespełnionego (albo z uwagą, albo decydującego).
- **„pokaż →” w Podsumowaniu** przy warunkach niespełnionych i z uwagami: przejście do miejsca, którego dotyczy warunek, z czerwonym podświetleniem tego, co zmienić (bok przekroju, strzemiona, otulina, warunki podparcia, wymiary, długość pręta, fundament, pożar). Niespełnione warunki są też zaznaczone na rysunku przekroju (pulsujące strefy, znikają po kliknięciu).
- **Znaczniki „sprawdzone” zmieniają się same:** warunek, który przestał być spełniony – odznaczany; który zaczął być spełniony – zaznaczany; w nowym projekcie spełnione warunki są zaznaczone. Klucze znaczników nie zależą od wartości w nazwie warunku.
- **Przekrój – edycja z rysunku:** kliknięcie **boku** (górny, dolny, lewy, prawy) – liczba i średnica prętów pośrednich tylko na tym boku (albo na boku przeciwległym / wszystkich bokach); **naroże** – średnica prętów narożnych; **wnętrze** – strzemiona i szpilki; **pas otuliny** – otulina c<sub>nom</sub> (z klasą ekspozycji i Δc<sub>dev</sub>); **wymiar** – wymiary przekroju. Przekroje T i L – kliknięcie **krawędzi** (liczba prętów pośrednich na krawędzi albo rozstaw automatyczny, średnica); okrągły i pierścieniowy – kliknięcie **obwodu** (zewnętrznego / wewnętrznego, osobna średnica warstwy wewnętrznej).
- **Zbrojenie niesymetryczne:** silnik liczy pręty osobno na każdym boku prostokąta (szpilki wspólne dla prętów naprzeciw siebie, utrzymanie prętów 9.5.3(6) na każdym boku, odstępy w świetle), nośność zależna od znaku momentu; tabela „Boki przekroju” (pręty, rozstaw osiowy, w świetle, warunek 8.2) – kliknięcie wiersza otwiera edycję boku; łańcuchy wymiarowe rozstawu na każdym boku, za mały odstęp w świetle – na czerwono.
- **Zaznaczanie i usuwanie prętów:** klik pręta – zaznaczenie (Ctrl/Shift – kilka), Delete – usunięcie (pozostałe pręty boku rozmieszczone równomiernie); pręty narożne i minimalna liczba prętów na obwodzie są chronione (9.5.2(4)).
- **Buława wibratora** (pasek zbrojenia, domyślnie wyłączona): sprawdzenie prześwitu ⌀ + 10 mm w polu między strzemieniem i szpilkami (8.2(4)). **Tablica pól przekroju prętów** (n × A<sub>s</sub>, masa 1 m).
- **Wykresy na wysokości słupa:** M<sub>y</sub>, M<sub>z</sub>, **V** (dM<sub>Ed</sub>/dx z II rzędem i I rząd), N oraz **mimośród e<sub>i</sub> + e<sub>2</sub>** (wygięcie); **kursor** pokazuje wartości na danej wysokości na wszystkich wykresach jednocześnie; **kliknięcie stawia znacznik** (do 8; kropki i wartości na wszystkich wykresach), kliknięcie przy znaczniku – usunięcie, **prawy przycisk – usunięcie wszystkich**, kliknięcie wartości – „jak obliczono”. Wykresy od **pojedynczych obciążeń** (wartości charakterystyczne).
- **Schemat w Danych:** widoki **M + pręty** (M<sub>Ed</sub>, nośność M<sub>Rd</sub>(N<sub>Ed</sub>(x)) zbrojenia przyjętego i wymaganego, opis „przyjęte / wymagane n⌀” – **zbrojenie wymagane z doboru w tle**; kliknięcie opisu – **wybór średnicy** z listą wariantów ⌀12–⌀32: liczba prętów, A<sub>s</sub>, masa, η, „od razu zastosuj”), **V + strzemiona** (V<sub>Ed</sub>, V<sub>Rd,c</sub>, strefy strzemion – klik zmienia strzemiona), N, **reakcje** (siły na fundament: z każdego obciążenia i z kombinacji decydujących, tabela pod schematem), wyboczenie, bez wykresu. Kliknięcie strzałki obciążenia – edycja obciążenia; kliknięcie wykresu – przekrój i siły na tej wysokości; podsumowanie obciążeń pod schematem (N<sub>k</sub>, N<sub>Ed,max/min</sub>).
- **Ocena wymiarów przekroju ✔ / ✖ / ?** (w tle, po każdej zmianie): ✖ – przekrój za mały (proponowany przekrój ze zbrojeniem, kliknięcie przyjmuje), ? – większy niż potrzeba (wystarczy …), ✔ – wystarczający.
- **Zbrojenie słupa – przełącznik 2D / 3D:** widok przestrzenny (beton półprzezroczysty, pręty, pręty startowe, strzemiona i szpilki; obrót, przesuw, powiększenie, dotyk). W 2D: **przekrój pod kursorem** (na wysokości kursora, w strefie zakładu z prętami startowymi), kliknięcie słupa – okno przekroju na wysokości z nawigacją ▲▼, siłami i M<sub>Rd</sub>; kliknięcie **strefy strzemion** – rozstaw w części środkowej i w strefach zagęszczenia oraz długości stref (auto lub zadane, sprawdzane z 9.5.3(4)); kliknięcie **wymiaru zakładu** – długość zakładu (auto lub zadana, sprawdzana z wymaganą 8.7.3) i udział prętów łączonych; kliknięcie wyciągu pręta – edycja.
- **„Jak obliczono” z zielonym wyróżnieniem** wzoru i wartości we fragmencie raportu – dla warunków z Podsumowania, wierszy tabel wyników (Przekrój, Wykresy, Zbrojenie słupa, reakcje, okna przekroju) i znaczników na wykresach; przycisk „Pokaż, co zmienić →”.
- **Numery normy klikalne w całym programie** (punkty, tablice, rysunki, wzory, PN-EN 1990, PN-EN 1992-1-2) – okno objaśnienia nad oknami dialogowymi; długie objaśnienia zwinięte pod „Objaśnienie”.
- **Powiększanie wszystkich rysunków:** Ctrl + kółko (względem kursora), przeciąganie – przesuw, dwuklik lub „✕” – 100%.
- **Raport bez odwołań do normy** (jak w BelkaŻB 2.9.11; zostają numery wzorów kombinacji PN-EN 1990) – z przełącznikiem „odnośniki do normy”; raport własny: „Wstaw raport pełny”, „Wstaw dane i kombinacje”, „Wstaw datę”.
- **Zbieranie obciążenia z pola** (okno obciążenia): N = w·A·n z q<sub>k</sub> wg kategorii PN-EN 1991-1-1 i redukcją α<sub>n</sub> = (2 + (n − 2)ψ<sub>0</sub>)/n (6.3.1.2(11)), przycisk „Przyjmij N”.
- **Odporność ogniowa – co zmienić** (otulina o Δ, wymiar, liczba prętów) i **przykłady klas ekspozycji** (okno z tabelą).

## Poprawki 1.1

- **Nowe przekroje: teowy (T), kątowy (L) i pierścieniowy (rura ⌀D × t)** – obok prostokątnego i okrągłego.
  - T: półka b<sub>f</sub> × h<sub>f</sub>, środnik b<sub>w</sub>, wysokość h; L: b × h, grubości ramion t<sub>h</sub> i t<sub>b</sub>; pierścień: D, t, jedna lub dwie warstwy prętów (obwód zewnętrzny i wewnętrzny), obręcze zewnętrzna i wewnętrzna.
  - Charakterystyki: pole, środek ciężkości, I<sub>y</sub>, I<sub>z</sub>, I<sub>yz</sub>, osie główne i i<sub>min</sub> (dla L – informacja o smukłości względem osi głównej najmniejszej bezwładności).
  - Zbrojenie T i L: pręty w narożach strzemion i w przecięciach ich obrysów (także przy narożach wewnętrznych), pręty pośrednie na ścianach co ≤ s<sub>max</sub> (równo między prętami utrzymanymi), osobne strzemię zamknięte dla każdego prostokąta składowego, szpilki z warunku 150 mm (9.5.3(6)); sprawdzenie pręta w każdym narożu wypukłym.
  - Nośność T i L w płaszczyźnie liczona metodą włókien z **osią obojętną obróconą tak, by moment w drugiej płaszczyźnie był zerowy** – dla przekroju niesymetrycznego oś równoległa do krawędzi zawyżałaby nośność (dla przykładowego L 600×600 o ok. 20%). Krzywe interakcji w zakładce Wykresy pokazują tę nośność.
  - Ścinanie: b<sub>w</sub> – najmniejsza szerokość w kierunku ścinania (pierścień: 2t); pożar: tablica 5.2a i wzór (5.7) jako ocena przybliżona (b = najmniejsza grubość ramienia, b′ = 4A<sub>c</sub>/u) z notą w raporcie.
  - Dobór zbrojenia (średnica × rozstaw prętów pośrednich; dla pierścienia jedna lub dwie warstwy) i przekroju (skalowanie wymiarów z zachowaniem proporcji), zestawienie stali ze strzemionami każdego obrysu, rysunki, DXF, raport.
- **Nowy projekt jest pusty** – bez obciążeń i bez zbrojenia (jak w BelkaŻB). W pustym zestawieniu obciążeń przycisk „wczytaj przykład”. W zakładce Przekrój i zbrojenie dla przekroju bez prętów program pokazuje **zbrojenie wymagane** (najmniejsza masa stali spełniająca wszystkie sprawdzenia przy zadanym wytężeniu) z przyciskiem „Przyjmij to zbrojenie”.

## Zakładki

- **Dane** – formularz (przekrój, wysokość, warunki podparcia i długość wyboczeniowa w obu płaszczyznach, materiały, otulina, obciążenia i kombinacje, efekty II rzędu, pełzanie i SGU, zbrojenie konstrukcyjne, odporność ogniowa, współczynniki krajowe), obok **schemat słupa w płaszczyznach h i b** z siłami obliczeniowymi i wykresem M<sub>Ed</sub> (I rząd, imperfekcja, II rząd), N lub postacią wyboczenia; podgląd przekroju; **zestawienie obciążeń** (kliknięcie wiersza – edycja), albo tabela **sił obliczeniowych wprost** (z programu statycznego, także „Wklej z arkusza”); kombinacje decydujące. Nad danymi: szybkie sprawdzenia oraz **Dobierz przekrój / Dobierz zbrojenie / Dobierz wszystko** z wytężeniem ≤ η. Kilka słupów w jednym projekcie (zakładki 1, 2, … nad schematem).
- **Przekrój i zbrojenie** – rysunek przekroju z klikalnymi strefami (każdy bok / krawędź / obwód – pręty tylko tam, naroża, wnętrze – strzemiona, pas otuliny, wymiary; pręty – zaznaczanie i usuwanie), tabele „wymagane / przyjęte” i „Boki przekroju”, stan odkształceń w stanie granicznym w obu płaszczyznach.
- **Wykresy i interakcja N–M** – krzywe interakcji N–M<sub>y</sub> i N–M<sub>z</sub> z punktami wszystkich kombinacji (klik – wybór kombinacji), wykresy M<sub>y</sub>, M<sub>z</sub>, V, N i e<sub>i</sub> + e<sub>2</sub> na wysokości (kursor z wartościami, znaczniki, wykresy od pojedynczych obciążeń), kontur nośności M<sub>y</sub>–M<sub>z</sub> (zginanie ukośne), tabela kombinacji.
- **Zbrojenie słupa** – widok 2D / 3D z prętami, prętami startowymi, zakładami, strefami zagęszczenia strzemion (klikalne) i odnośnikami pozycji, przekrój na wysokości kursora, wyciągi prętów, zestawienie stali, **eksport DXF** (AutoCAD R12).
- **Podsumowanie** – karty wyników i tabela wszystkich sprawdzeń z wykorzystaniem; klik numeru punktu normy – objaśnienie; klik warunku – „jak obliczono” (fragment raportu z wzorami).
- **Raport obliczeń** – raport pełny (wzory, podstawienia, wyniki, rysunki), raport skrócony (dane, obciążenia, kombinacje), raport własny (edytowalny); zapis HTML, .odt (LibreOffice / Word), druk / PDF.

## Zakres obliczeń

- **Przekroje**: prostokątne b × h (pręty narożne i pośrednie o różnych średnicach), okrągłe ⌀D, pierścieniowe ⌀D × t, teowe i kątowe; nośność metodą zgodności odkształceń (parabola-prostokąt lub prostokąt, 3.1.7; stal 3.2.7; przy ściskaniu osiowym ε<sub>c</sub> ≤ ε<sub>c2</sub>).
- **Statyka**: schemat podparcia osobno w płaszczyznach h i b (przegub–przegub, wspornik, utwierdzenie–przegub, utwierdzenie–utwierdzenie, utwierdzenie przesuwne); siła N w głowicy z mimośrodem, momenty końcowe z analizy ramy, siły poziome w głowicy, obciążenie poziome na wysokości; ciężar własny (N rośnie ku podstawie).
- **Kombinacje (PN-EN 1990)**: 6.10 lub 6.10a/6.10b, wszystkie warianty obciążeń zmiennych (obecne lub nie, kolejno wiodące), obciążenia dwukierunkowe (wiatr ±), γ<sub>G,sup</sub>/γ<sub>G,inf</sub>; charakterystyczne 6.14b i quasi-stałe 6.16b; albo siły obliczeniowe wprost.
- **Smukłość i efekty II rzędu (5.8)**: długość wyboczeniowa wg rys. 5.7, z β lub z podatności węzłów (5.15)/(5.16); imperfekcje 5.2 (θ<sub>i</sub>, e<sub>i</sub> = θ<sub>i</sub>l<sub>0</sub>/2 lub l<sub>0</sub>/400); λ<sub>lim</sub> = 20ABC/√n z A (φ<sub>ef</sub>), B (ω), C (r<sub>m</sub>); pełzanie efektywne φ<sub>ef</sub> (5.19) dla każdej kombinacji, φ(∞,t<sub>0</sub>) wg zał. B; metody: **nominalnej krzywizny** (5.8.8: M<sub>0e</sub>, K<sub>r</sub>, K<sub>φ</sub>, e<sub>2</sub>), **nominalnej sztywności** (5.8.7: EI z (5.21)–(5.22) lub (5.26), N<sub>B</sub>, β), **ogólna** (5.8.6: zależność M–κ z wykresu 3.1.5 z f<sub>cd</sub>, E<sub>cd</sub>, pełzanie przez (1 + φ<sub>ef</sub>), słup modelowy, iteracja ugięć); mimośród minimalny e<sub>0</sub> (6.1(4)); przekroje podstawy, strefy środkowej i głowicy z właściwym N.
- **Zginanie ukośne (5.8.9)**: kryteria (5.38a), (5.38b), warunek (5.39) z wykładnikiem a; imperfekcje tylko w jednym kierunku; dodatkowo kontur nośności M<sub>y</sub>–M<sub>z</sub> metodą włókien.
- **Ścinanie (6.2)**: V<sub>Rd,c</sub> z σ<sub>cp</sub>, V<sub>Rd,s</sub>, V<sub>Rd,max</sub> z α<sub>cw</sub>, dobór cot θ; V<sub>Ed</sub> z I rzędu i (opcjonalnie) π·M<sub>2</sub>/l<sub>0</sub>.
- **SGU**: naprężenia 7.2 (σ<sub>c</sub>, σ<sub>c,qp</sub> – liniowość pełzania, σ<sub>s</sub>) w przekroju zarysowanym przy zginaniu ukośnym, szerokość rys 7.3.4.
- **Konstrukcja**: otulina 4.4.1 (tab. 4.3N, 4.4N, zał. E), ⌀<sub>min</sub> = 12 mm, A<sub>s,min</sub>, A<sub>s,max</sub> (także w zakładach), pręt w każdym narożu, odstępy 8.2, strzemiona 9.5.3 (⌀<sub>t</sub>, s<sub>cl,tmax</sub>, strefy 0,6·s<sub>cl,tmax</sub> przy stropach i zakładach), szpilki z warunku 150 mm (9.5.3(6)); zakłady 8.7 (ściskanie/rozciąganie, α<sub>6</sub>) i zakotwienie prętów startowych w fundamencie 8.4.
- **Odporność ogniowa (PN-EN 1992-1-2, metoda A)**: tablica 5.2a (interpolacja μ<sub>fi</sub>, ekspozycja jedno- i wielostronna, warunek 8 prętów) i wzór (5.7), warunki stosowania (l<sub>0,fi</sub>, e<sub>max</sub>, A<sub>s</sub>/A<sub>c</sub>).
- **Dobór**: zbrojenia (najmniejsza masa stali spełniająca wszystkie sprawdzenia), przekroju (co 50 mm z zachowaniem proporcji) i obu jednocześnie; wytężenie docelowe η.

Parametry krajowe (ZK PL): γ<sub>c</sub> = 1,4, γ<sub>s</sub> = 1,15, γ<sub>cE</sub> = 1,2, α<sub>cc</sub> = 1,0, ⌀<sub>min</sub> = 12 mm; wartości można zmienić w grupie „Współczynniki i parametry krajowe”.

## Weryfikacja

`node tests/weryfikacja.js` – 73 porównania z obliczeniami niezależnymi: momenty w schematach podparcia (qL²/8, 9qL²/128, qL²/12, qL²/24, qL²/3, HL/2…), długości wyboczeniowe (rys. 5.7, wzory 5.15/5.16), nośność przekroju (N<sub>Rd</sub>, M<sub>Rd</sub> przy N = 0 – rachunek ręczny), pełny tok metody nominalnej krzywizny i nominalnej sztywności dla słupa wzorcowego (N<sub>Ed</sub>, e<sub>i</sub>, M<sub>0e</sub>, φ(∞,t<sub>0</sub>), φ<sub>ef</sub>, λ<sub>lim</sub>, e<sub>2</sub>, M<sub>Ed</sub>, EI, N<sub>B</sub>), wykładnik a (5.39), zakłady, wzór (5.7) i tablica 5.2a, wymagania 9.5, kombinacje, dobór zbrojenia i przekroju; przekroje T, L i pierścieniowe (pole, środek ciężkości, I<sub>y</sub>, I<sub>z</sub>, I<sub>yz</sub>, I<sub>min</sub>, N<sub>Rd</sub>, zgodność metody włókien z krzywą interakcji, pręty w narożach, dobór zbrojenia), pusty start projektu.

## Struktura źródeł

- `web/engine.js` – silnik obliczeń (czysty JavaScript, działa też w Node.js),
- `web/draw.js` – rysunki SVG (przekrój, schemat, krzywe interakcji, wykresy, rysunek zbrojenia),
- `web/ui.js`, `web/style.css`, `web/index.html` – interfejs,
- `web/report.js` – raport obliczeń, eksport .odt,
- `web/dxf.js` – eksport DXF, `web/norms.js` – objaśnienia punktów normy,
- `build_html.py` – skleja pliki w `app/app.html` i `webapp/slupzb.html`,
- `app/main.go` – okno Windows (WebView2), okna dialogowe plików, autozapis; `app/icon.ico`, `app/app.manifest`.

## Kompilacja

```
python3 build_html.py
cd app
go run github.com/akavel/rsrc@v0.10.2 -manifest app.manifest -ico icon.ico -o rsrc_windows_amd64.syso
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-H windowsgui -s -w" -o ../SlupZB.exe .
```

Program jest narzędziem pomocniczym – wyniki wymagają weryfikacji przez projektanta z uprawnieniami.
