# cube-swap

## Git

- **Immer direkt auf `main` arbeiten**, committen und pushen: keine eigenen Zweige, kein Pull Request, auch wenn eine Sitzung einen Branch vorschlägt (Wunsch des Besitzers; nur er und Claude arbeiten hier).
- Vor jedem Push den neuesten Stand holen (`git pull --rebase origin main`), nie Force-Push.
- Nur Getestetes pushen: Was auf `main` liegt, kann sofort live sein.

## Gehört zur Konsole
**Vertrag** (Konsole, `VERTRAG.md`, „Die Konsole und ihre Apps“): Diese App läuft auch allein, wird aber zuerst für die Konsole entworfen und geprüft. Fertig ist sie erst, wenn sie dort läuft.
**Daten ergänzen** (Texte, Bilder, Videos, Ton, Modelle, Aufnahmen): erst `DATEN.md` in der Konsole (`HolgerBuick/baukasten`) lesen. Dort stehen die Schritte, was in den anderen Apps nachzuziehen ist, und was noch fehlt.

Cube Swap ist auch eine App in der Konsole (Repo `holgerbuick/baukasten`, Vertrag dort in `VERTRAG.md`, „Fremde Seiten“ und „Gemeinsame Bedienung“). Das benutzt die Konsole; wer es ändert, prüft dort mit `python3 tests/bezuege.py`:

- `baukasten.json`: welches Ding welche Bilder hat, je Kennung eine Liste (`motiv` oder `motiv:teil`), das beste zuerst: Bilder, in denen das Teil anklickbar ist, vor ganzen Bildern ohne Namen. Nicht von Hand ändern: `js/parts.js` (Teile) oder die Tabelle in `tools/links.js` (ganze Bilder, Reihenfolge) ändern, dann `node tools/links.js`. Die Konsole hält eine Abschrift der Kennungen (`inhalte/cubeswap.json`, erzeugt von `inhalte/bau.py`).
- Neue Körpermodelle: nur `tools/bodies.txt` ergänzen (Name, Teile mit Kennungen; was es dazu zu erzählen gibt, steht im Buch im Regal, nicht hier), dann `tools/bodies.py`, das passende `tools/from_*.py`, `tools/thumbs.js` + `tools/sprite.py`, `sw.js` (`MODELS`) und `node tools/links.js`; siehe README „Names of the parts“. Wird eine Datei in `models/` ersetzt, in `sw.js` die Nummer von `SCANS` erhöhen.
- Hat ein Ding mehrere Bilder, zeigt Cube Swap sie oben als Auswahl (`js/baukasten.js`).
- **In der Konsole ist das Spiel aus** (nur ansehen: ganz, nicht gemischt, nichts fliegt ein, keine Züge, Sterne, Uhr), einschaltbar im Menü ⋯ und mit dem Puzzle-Knopf, der in der Konsole auch beim Spielen (leuchtend) bleibt und zurück zum Ansehen führt; allein geöffnet ist es an (`setViewing` in `index.html`). Neues vom Spiel dort mit ausblenden.
- Prüfen: `node tools/links.js --check`, `node tools/test_bricks.js` (jedes Teil ist im Bild, Antippen meldet, auch im Schnittmodus; in Vierteln `1 4` … `4 4`), `node tools/test_view.js` (nur ansehen, Liste der Teile) und `node tools/test.js` (schneller in vier Teilen zugleich: `node tools/test.js 1 4` … `4 4`).
- Adresse `#paket/kennung`, Nachrichten in `js/baukasten.js` (`bereit`, `gewaehlt`, `platz`).
- „Für unterwegs laden“ in der Konsole öffnet das Spiel verdeckt mit `?mitnehmen`; `js/pwa.js` holt dann alle Bilder und meldet `offline`.
- Alle Apps der Konsole sind ein System (dort „Gemeinsame Bedienung“): Konsolen-Knopf und ⋯ oben rechts, „Als App installieren“ im Menü, Hell/Dunkel im Menü
- `aussehen.js`, `menue.js`, `stand.js` werden nicht kopiert, sondern aus `/baukasten/` geladen (Tests: Ordner `../baukasten`). Was auf alle Geräte mitgeht, steht in `baukasten/stand.js` im Verzeichnis; jeden neuen `localStorage`-Schlüssel dort eintragen. Kommt etwas von außen, meldet das Fenster `hb-stand`: dann neu lesen.

## Suche
Die Lupe oben (`<hb-suche>` aus `menue.js`) und das Suchfeld der Konsole fragen beide `window.hbSuche` und finden dasselbe. Die Namen dafür baut `node tools/links.js` (`names.json`) aus den Büchern in `colab-knowledge-graph/buecher`; dort werden andere Namen gepflegt, nicht hier. Regeln: in der Konsole `VERTRAG.md`, „Ein Suchfeld für alles“.
