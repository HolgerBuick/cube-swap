# cube-swap

## Git

- **Immer direkt auf `main` arbeiten**, committen und pushen: keine eigenen Zweige, kein Pull Request, auch wenn eine Sitzung einen Branch vorschlägt (Wunsch des Besitzers; nur er und Claude arbeiten hier).
- Vor jedem Push den neuesten Stand holen (`git pull --rebase origin main`), nie Force-Push.
- Nur Getestetes pushen: Was auf `main` liegt, kann sofort live sein.

## Gehört zum Baukasten

Cube Swap ist auch eine App im Baukasten (Repo `holgerbuick/baukasten`, Vertrag dort in `VERTRAG.md`, „Fremde Seiten“ und „Gemeinsame Bedienung“). Das benutzt der Baukasten; wer es ändert, prüft dort mit `python3 tests/bezuege.py`:

- `baukasten.json`: welche Kennung welches Motiv puzzelt (`motiv` oder `motiv:teil`; Teile mit Namen: `js/parts.js`). Der Baukasten hält eine Abschrift (`inhalte/cubeswap.json`, erzeugt von `inhalte/bau.py`).
- Adresse `#paket/kennung`, Nachrichten in `js/baukasten.js` (`bereit`, `gewaehlt`, `platz`).
- Alle Apps des Baukastens sind ein System (dort „Gemeinsame Bedienung“): Lego-Knopf und ⋯ oben rechts, „Als App installieren“ im Menü, Hell/Dunkel im Menü; `aussehen.js` ist eine unveränderte Kopie aus dem Baukasten. Die Bühne mit dem Würfel bleibt dunkel.
