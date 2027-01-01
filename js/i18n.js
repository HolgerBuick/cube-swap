// The game speaks English and German. The English text is the key; a text without a translation stays as it is.
import { BODIES } from './bodies.js';
let stored = null; try { stored = localStorage.getItem('cubeswap-lang'); } catch {}
export const lang = stored === 'de' || stored === 'en' ? stored : /^de\b/i.test(navigator.language || '') ? 'de' : 'en';
export function setLang(l){ try { localStorage.setItem('cubeswap-lang', l); } catch {} }
export const missing = new Set();                       // texts that were asked for but have no translation (for the test)

const DE = {
  'Which puzzle?':'Welches Puzzle?', 'Cube puzzle':'Würfel-Puzzle', 'Mixed cubes: swap them back':'Gemischte Würfel zurücktauschen', 'Take it apart and put every part in its place':'Zerlegen und jedes Teil an seinen Platz setzen',
  'Working out: {name}':'Wird berechnet: {name}', 'Working out the surfaces':'Die Oberflächen werden berechnet', 'Putting together':'Wird zusammengesetzt',
  'Puzzle from the real parts':'Puzzle aus den echten Teilen', 'Take apart':'Zerlegen', 'Model':'Modell', 'Hint':'Tipp', 'Later':'Später', 'Put in':'Einsetzen', 'Turn it with your thumb':'Dreh es mit dem Daumen', 'Turned right ✓ Tap it, then drag it to its place.':'Richtig gedreht ✓ Antippen, dann an seinen Platz ziehen.', 'Tap the part briefly: then your thumb turns it in all directions. Tap it again to move it.':'Tippe kurz auf das Teil: Dann drehst du es mit dem Daumen in alle Richtungen. Noch einmal tippen: verschieben.',
  'Turned pieces':'Auch verdreht', 'Start over':'Von vorn', 'Take apart by hand':'Von Hand zerlegen', 'Pull it apart and put it together again':'Zieh es auseinander und setz es wieder zusammen', 'Done! Every part is in its place.':'Geschafft! Alle Teile sind an ihrem Platz.', 'Loading …':'Lädt …', 'Could not load. Is there a connection?':'Konnte nicht laden. Besteht eine Verbindung?',
  'Drag the part to its place.':'Zieh das Teil an seinen Platz.', 'Right place, but still turned.':'Richtiger Ort, aber noch verdreht.',
  'Lungs':'Lunge', 'Kidneys':'Nieren', 'Eye':'Auge', 'Names of the parts':'Namen der Teile', 'Tap a name or a part – while the names are shown, a tap does not swap':'Name oder Teil antippen – solange die Namen an sind, tauscht Tippen nicht',
  'Cerebrum':'Großhirn', 'Cerebellum':'Kleinhirn', 'Brainstem':'Hirnstamm', 'Corpus callosum':'Balken (Corpus callosum)', 'Thalamus':'Thalamus', 'Basal ganglia':'Basalganglien', 'Hippocampus':'Hippocampus',
  'Lateral ventricles':'Seitenventrikel', 'Third ventricle':'Dritter Ventrikel', 'Fourth ventricle':'Vierter Ventrikel',
  'Right upper lobe':'Rechter Oberlappen', 'Right middle lobe':'Rechter Mittellappen', 'Right lower lobe':'Rechter Unterlappen', 'Left upper lobe':'Linker Oberlappen', 'Left lower lobe':'Linker Unterlappen', 'Trachea':'Luftröhre', 'Bronchi':'Bronchien',
  'Kidney':'Niere', 'Renal pelvis':'Nierenbecken', 'Ureter':'Harnleiter', 'Adrenal gland':'Nebenniere', 'Renal artery':'Nierenarterie', 'Renal vein':'Nierenvene',
  'Cornea':'Hornhaut', 'Iris':'Regenbogenhaut', 'Lens':'Linse', 'Sclera':'Lederhaut', 'Retina':'Netzhaut', 'Optic nerve':'Sehnerv', 'Eye muscles':'Augenmuskeln',
  // body models, scans and their parts (js/parts.js)
  'Heart: chambers and vessels':'Herz: Kammern und Gefäße', 'Brain: lobes and inside':'Gehirn: Lappen und Inneres', 'Skull: every bone':'Schädel: jeder Knochen', 'Digestive organs':'Verdauungsorgane', 'Rib cage':'Brustkorb', 'Shoulder':'Schulter', 'Bones of the hand':'Handknochen', 'Knee':'Knie',
  'Bones of the foot':'Fußknochen', 'Pelvis':'Becken', 'Neck and spine':'Hals und Halswirbel', 'Face muscles':'Gesichtsmuskeln', 'Body models with names':'Körpermodelle mit Namen', 'CT slices (chest & belly)':'CT-Schnitte (Brust & Bauch)', 'CT slices (belly & pelvis)':'CT-Schnitte (Bauch & Becken)', 'CT slices (chest)':'CT-Schnitte (Brustkorb)', 'CT slices (pelvis)':'CT-Schnitte (Becken)', 'CT slices (lower spine)':'CT-Schnitte (Lendenwirbelsäule)', 'CT slices (knee)':'CT-Schnitte (Knie)', 'Pictures of this':'Bilder dazu',
  'Right atrium':'Rechter Vorhof', 'Left atrium':'Linker Vorhof', 'Right ventricle':'Rechte Herzkammer', 'Left ventricle':'Linke Herzkammer', 'Aorta':'Aorta', 'Pulmonary trunk':'Lungenstamm', 'Pulmonary veins':'Lungenvenen', 'Superior vena cava':'Obere Hohlvene',
  'Inferior vena cava':'Untere Hohlvene', 'Coronary arteries':'Herzkranzgefäße', 'Veins of the heart wall':'Herzvenen', 'Semilunar valves':'Taschenklappen', 'Frontal lobe':'Stirnlappen', 'Parietal lobe':'Scheitellappen', 'Temporal lobe':'Schläfenlappen', 'Occipital lobe':'Hinterhauptlappen',
  'Insula':'Inselrinde', 'Cingulate gyrus':'Gürtelwindung', 'Fornix':'Fornix (Gewölbe)', 'Amygdala':'Mandelkern', 'Hypothalamus':'Hypothalamus', 'Pituitary gland':'Hirnanhangdrüse', 'Midbrain':'Mittelhirn', 'Pons':'Brücke (Pons)',
  'Medulla oblongata':'Verlängertes Mark', 'Frontal bone':'Stirnbein', 'Parietal bone':'Scheitelbein', 'Temporal bone':'Schläfenbein', 'Occipital bone':'Hinterhauptbein', 'Sphenoid bone':'Keilbein', 'Ethmoid bone':'Siebbein', 'Cheekbone':'Jochbein',
  'Upper jaw':'Oberkiefer', 'Nasal bone':'Nasenbein', 'Lacrimal bone':'Tränenbein', 'Vomer':'Pflugscharbein', 'Palatine bone':'Gaumenbein', 'Inferior nasal concha':'Untere Nasenmuschel', 'Lower jaw':'Unterkiefer', 'Teeth':'Zähne',
  'Oesophagus':'Speiseröhre', 'Stomach':'Magen', 'Liver':'Leber', 'Gallbladder':'Gallenblase', 'Pancreas':'Bauchspeicheldrüse', 'Spleen':'Milz', 'Duodenum':'Zwölffingerdarm', 'Small intestine':'Dünndarm',
  'Large intestine':'Dickdarm', 'Ascending colon':'Aufsteigender Dickdarm', 'Transverse colon':'Querer Dickdarm', 'Descending colon':'Absteigender Dickdarm', 'Sigmoid colon':'Sigma', 'Appendix':'Wurmfortsatz', 'Breastbone':'Brustbein', 'Ribs':'Rippen',
  'Costal cartilage':'Rippenknorpel', 'Thoracic vertebrae':'Brustwirbel', 'Lumbar vertebrae':'Lendenwirbel', 'Cervical vertebrae':'Halswirbel', 'Intervertebral discs':'Bandscheiben', 'Diaphragm':'Zwerchfell', 'Collarbone':'Schlüsselbein', 'Shoulder blade':'Schulterblatt',
  'Upper arm bone':'Oberarmknochen', 'Supraspinatus':'Obergrätenmuskel', 'Infraspinatus':'Untergrätenmuskel', 'Subscapularis':'Unterschulterblattmuskel', 'Teres minor':'Kleiner Rundmuskel', 'Teres major':'Großer Rundmuskel', 'Biceps':'Bizeps', 'Triceps':'Trizeps',
  'Coracobrachialis':'Hakenarmmuskel', 'Ligaments of the shoulder joint':'Bänder des Schultergelenks', 'Radius':'Speiche', 'Ulna':'Elle', 'Scaphoid':'Kahnbein der Hand', 'Lunate':'Mondbein', 'Triquetrum':'Dreiecksbein', 'Pisiform':'Erbsenbein',
  'Trapezium':'Großes Vieleckbein', 'Trapezoid':'Kleines Vieleckbein', 'Capitate':'Kopfbein', 'Hamate':'Hakenbein', 'Metacarpal bones':'Mittelhandknochen', 'Finger bones':'Fingerknochen', 'Thigh bone':'Oberschenkelknochen', 'Shin bone':'Schienbein',
  'Fibula':'Wadenbein', 'Kneecap':'Kniescheibe', 'Anterior cruciate ligament':'Vorderes Kreuzband', 'Posterior cruciate ligament':'Hinteres Kreuzband', 'Inner collateral ligament':'Innenband', 'Outer collateral ligament':'Außenband', 'Inner meniscus':'Innenmeniskus', 'Outer meniscus':'Außenmeniskus',
  'Talus':'Sprungbein', 'Heel bone':'Fersenbein', 'Navicular':'Kahnbein des Fußes', 'Cuboid':'Würfelbein', 'Cuneiform bones':'Keilbeine', 'Metatarsal bones':'Mittelfußknochen', 'Toe bones':'Zehenknochen', 'Achilles tendon':'Achillessehne',
  'Plantar aponeurosis':'Sehnenplatte der Fußsohle', 'Hip bone':'Hüftbein', 'Sacrum':'Kreuzbein', 'Tailbone':'Steißbein', 'Pubic symphysis':'Schambeinfuge', 'Bladder':'Harnblase', 'Prostate':'Prostata', 'Pelvic floor (levator ani)':'Beckenboden',
  'Piriformis':'Birnenförmiger Muskel', 'Ligaments of the sacroiliac joint':'Bänder des Kreuz-Darmbein-Gelenks', 'Atlas':'Atlas', 'Axis':'Axis', 'Spinal cord':'Rückenmark', 'Vertebral artery':'Wirbelarterie', 'Hyoid bone':'Zungenbein', 'Longus colli':'Langer Halsmuskel',
  'Short neck muscles':'Kurze Nackenmuskeln', 'Forehead muscle (occipitofrontalis)':'Stirnmuskel', 'Ring muscle of the eye':'Ringmuskel des Auges', 'Ring muscle of the mouth':'Ringmuskel des Mundes', 'Nasalis':'Nasenmuskel', 'Laughing muscle (zygomaticus major)':'Großer Jochbeinmuskel (Lachen)', 'Upper lip lifter':'Oberlippenheber', 'Mouth corner depressor':'Mundwinkelsenker',
  'Cheek muscle (buccinator)':'Wangenmuskel', 'Chewing muscle (masseter)':'Kaumuskel', 'Temple muscle (temporalis)':'Schläfenmuskel', 'Digastric':'Zweibäuchiger Muskel', 'Head turner (sternocleidomastoid)':'Kopfwender', 'Back muscles':'Rückenstrecker', 'Hip flexor (iliopsoas)':'Hüftbeuger', 'Gluteus maximus':'Großer Gesäßmuskel',
  'Gluteus medius':'Mittlerer Gesäßmuskel', 'Gluteus minimus':'Kleiner Gesäßmuskel', 'Portal vein':'Pfortader', 'Iliac artery':'Beckenarterie', 'Iliac vein':'Beckenvene', 'Nasal cavity':'Nasenhöhle', 'Nasopharynx':'Nasenrachen', 'Oropharynx':'Mundrachen',
  'Laryngopharynx':'Kehlrachen', 'Soft palate':'Weicher Gaumen', 'Parotid gland':'Ohrspeicheldrüse', 'Submandibular gland':'Unterkieferspeicheldrüse', 'Ear canal':'Gehörgang', 'Internal carotid artery':'Innere Halsschlagader', 'Internal jugular vein':'Innere Drosselvene', 'Cell membrane':'Zellmembran',
  'Nucleus':'Zellkern', 'Endoplasmic reticulum':'Endoplasmatisches Retikulum', 'Nucleolus':'Kernkörperchen', 'DNA':'DNA', 'Mitochondrion':'Mitochondrium', 'Golgi apparatus':'Golgi-Apparat', 'Vesicles':'Bläschen (Vesikel)', 'Ribosomes':'Ribosomen',
  'Cytoskeleton':'Zellskelett', 'Membrane proteins':'Membranproteine', 'Red blood cell':'Rotes Blutkörperchen', 'Bacterium':'Bakterium',
  // Konsole and colours
  'Open in the Console':'In der Console öffnen', 'Colours':'Farben', 'Dark':'Dunkel', 'Light':'Hell', 'Like the phone':'Wie Handy', 'Read about it ›':'Dazu lesen ›', 'Show the text':'Text zeigen',
  // menu and buttons
  'Level':'Level', 'Easier':'Leichter', 'Harder':'Schwerer', 'New puzzle':'Neues Rätsel', 'Puzzle of the day':'Rätsel des Tages', 'Share':'Teilen',
  'Super Heavy: off':'Super Heavy: aus', 'Super Heavy: on':'Super Heavy: an', "Rubik's Cube: off":'Zauberwürfel: aus', "Rubik's Cube: on":'Zauberwürfel: an', 'Small cube 2×2×2: off':'Kleiner Würfel 2×2×2: aus', 'Small cube 2×2×2: on':'Kleiner Würfel 2×2×2: an',
  'Reset slice':'Schnitt zurücksetzen', 'Cut plane':'Schnittebene', 'Cut through a sphere':'Schnitt durch die Kugel', 'Views of the inside':'Blicke ins Innere', 'Sphere mode: turn as you like, the slider on the side moves the cut':'Kugel: frei drehen, der Regler an der Seite verschiebt den Schnitt', 'Tap the sphere: now you can move it inside the cube. Tap it again to turn it.':'Tippe kurz auf die Kugel: Dann kannst du sie im Würfel verschieben. Noch ein Tipp, und du drehst sie wieder.', 'Got it':'Verstanden', 'Move: drag the sphere. Tap it: turn again':'Verschieben: Kugel ziehen. Antippen: wieder drehen', 'Turn: drag to turn the sphere':'Drehen: ziehen dreht die Kugel', 'Depth of the cut':'Tiefe des Schnitts', 'Calculating the slice …':'Schnitt wird berechnet …', 'Cut mode: turn as you like, the slider on the side moves the cut':'Schnittebene: frei drehen, der Regler an der Seite verschiebt den Schnitt', 'Sound: on':'Ton: an', 'Sound: off':'Ton: aus', 'Language: English':'Sprache: Deutsch',
  'How to play':'Spielanleitung', 'Mouse & keyboard':'Maus & Tastatur', 'Mouse and keyboard':'Maus und Tastatur', 'Share puzzle':'Rätsel teilen', 'Open on its own and install':'Allein öffnen und installieren', 'Install as app':'Als App installieren', 'In the browser menu (⋮) choose “Install app” or “Add to home screen”.':'Im Menü des Browsers (⋮) „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.', 'Undo':'Rückgängig', 'Hint':'Tipp', 'Show wrongly turned cubes':'Falsch gedrehte Würfel zeigen',
  'Glass':'Glas', 'Glass on':'Glas an', 'Glass off':'Glas aus', 'Slice mode':'Schnittmodus', 'Pattern':'Motiv', 'Solve':'Lösen', 'Update':'Aktualisieren', 'Menu':'Menü',
  'Preview of the finished picture (tap to hide / show)':'Vorschau des fertigen Bildes (antippen zum Aus- und Einblenden)',
  'All pictures work offline ✓':'Alle Bilder auch offline ✓', 'Save all pictures for offline (93 MB)':'Alle Bilder offline speichern (93 MB)', 'Saving the pictures for offline use …':'Die Bilder werden gespeichert …', 'Saving … {k} of {n}':'Speichern … {k} von {n}', 'Not all pictures could be saved – try again later':'Nicht alle Bilder konnten gespeichert werden – später noch einmal versuchen',
  'Album':'Album', '{k} of {n}':'{k} von {n}', 'Play this picture':'Dieses Bild spielen', 'Back':'Zurück', 'Solve this picture to learn something about it.':'Löse dieses Bild, um etwas darüber zu erfahren.', 'Solved once':'Einmal gelöst', 'Solved {n} times':'{n}-mal gelöst', 'New in your album':'Neu im Album',
  'Your own':'Eigenes', 'My photo':'Mein Foto', 'Puzzle from my photo':'Rätsel aus meinem Foto', 'This picture could not be read':'Dieses Bild konnte nicht gelesen werden', 'Look straight at the front to see the whole photo':'Schau gerade von vorn, dann siehst du das ganze Foto',
  'Duel for two: off':'Duell zu zweit: aus', 'Duel for two: on':'Duell zu zweit: an', 'Player {n}: {k}':'Spieler {n}: {k}', 'Player {n} wins, {a} : {b}':'Spieler {n} gewinnt, {a} : {b}', 'A draw, {a} : {b}':'Unentschieden, {a} : {b}', 'Not in a duel':'Nicht im Duell', 'Take turns. A swap that brings a cube home scores – and you go again.':'Abwechselnd. Ein Tausch, der einen Würfel an seinen Platz bringt, gibt Punkte – und du bist nochmal dran.',
  'Relax: off':'Entspannen: aus', 'Relax: on':'Entspannen: an', 'Calm music, no clock, no stars':'Ruhige Musik, keine Uhr, keine Sterne',
  'Ways to play':'Spielarten', 'Settings':'Einstellungen',
  // mouse and keyboard
  'Turn the cube':'Würfel drehen', 'drag · arrow keys':'ziehen · Pfeiltasten', 'Roll':'Kippen', 'Q / E':'Q / E', 'Swap two cubes':'Zwei Würfel tauschen', 'click one, then the other':'erst den einen, dann den anderen anklicken',
  'Pull out a layer':'Schicht herausziehen', 'hold on the middle cube of a side or an edge, then drag · or right-drag · or Shift + drag':'auf dem mittleren Würfel einer Seite oder Kante halten, dann ziehen · oder rechts ziehen · oder Umschalt + ziehen',
  'Only a row / one cube':'Nur eine Reihe / ein Würfel', 'hold 2 / 1 while dragging':'beim Ziehen 2 / 1 halten', 'Put it back':'Zurücksetzen', 'right-click on it':'rechts anklicken',
  'Move the layer of the selected cube':'Schicht des gewählten Würfels schieben', 'Shift + arrow keys':'Umschalt + Pfeiltasten', 'Move everything':'Alles verschieben', 'right-drag beside the cube':'neben dem Würfel rechts ziehen',
  'Zoom':'Zoomen', 'wheel · + / −':'Mausrad · + / −', 'Pack together':'Zusammenpacken', 'space · double-click beside':'Leertaste · Doppelklick daneben', 'Z · Ctrl + Z':'Z · Strg + Z',
  'Hint · glass · new puzzle':'Tipp · Glas · neues Rätsel', 'H · G · N':'H · G · N', 'Next puzzle (when solved)':'Nächstes Rätsel (wenn gelöst)', 'Enter':'Eingabe', 'This list':'Diese Liste', '?':'?', 'OK':'OK',
  // install
  'Install on iPhone / iPad':'Auf iPhone / iPad installieren', 'In Safari tap':'In Safari auf', 'and then':'tippen und dann', '“Add to Home Screen”':'„Zum Home-Bildschirm“',
  'Installed – find Cube Swap on your home screen':'Installiert – Cube Swap liegt auf deinem Startbildschirm',
  // tour
  'Skip step':'Überspringen', 'Play':'Spielen', "You're ready":'Alles klar',
  'Bring every piece back to its place. Open ⋯ → How to play to see this tour again.':'Bring jedes Teil an seinen Platz. Unter ⋯ → Spielanleitung siehst du diese Einführung wieder.',
  'Drag with one finger.':'Mit einem Finger ziehen.', 'Tap one cube, then another one.':'Tippe einen Würfel an, dann einen anderen.', 'Now tap a second cube.':'Jetzt tippe einen zweiten Würfel an.',
  'Two fingers: pinch open or closed. Twist and move the cube at the same time.':'Zwei Finger: auseinander oder zusammen. Drehen und Verschieben geht gleichzeitig.', 'Two fingers: twist them around each other.':'Zwei Finger umeinander drehen.',
  'Move a side layer':'Seitenschicht verschieben', 'Move the middle layer':'Mittelschicht verschieben',
  'Hold one finger on a dot – the middle cube of a side – until its layer shimmers. Then slide it out.':'Halte einen Finger auf einen Punkt – den mittleren Würfel einer Seite –, bis seine Schicht schimmert. Dann schiebe sie heraus.',
  'Hold one finger on a dot – the middle cube of an edge – until the layer in between shimmers. Then slide it out. A finger on the seam between two cubes holds both layers.':'Halte einen Finger auf einen Punkt – den mittleren Würfel einer Kante –, bis die Schicht dazwischen schimmert. Dann schiebe sie heraus. Ein Finger auf der Fuge hält beide Schichten.',
  'That was a different part. Hold exactly on a dot.':'Das war ein anderes Teil. Halte genau auf einem Punkt.',
  'Join again':'Wieder zusammenfügen', 'Tap the moved part and its neighbour with two fingers at the same time.':'Tippe das verschobene Teil und seinen Nachbarn gleichzeitig mit zwei Fingern an.',
  'Double-tap beside the cube: everything goes back to its place.':'Doppelt neben den Würfel tippen: alles rückt an seinen Platz.',
  'Turn a layer':'Schicht drehen', "Rubik's Cube: drag across the cubes to turn a whole layer. Start beside the cube to turn the view.":'Zauberwürfel: über die Würfel ziehen dreht eine ganze Schicht. Neben dem Würfel beginnen dreht die Ansicht.',
  'Hold one finger on a dot until the layer of that side shimmers. Then slide it out.':'Halte einen Finger auf einen Punkt, bis die Schicht dieser Seite schimmert. Dann schiebe sie heraus.',
  'Hold the mouse button on a dot until the layer of that side shimmers, then drag. Or drag with the right button at once. A right-click puts it back.':'Halte die Maustaste auf einem Punkt, bis die Schicht dieser Seite schimmert, dann ziehen. Oder gleich mit der rechten Taste ziehen. Ein Rechtsklick setzt sie zurück.',
  'First pull a layer out: hold one finger on a cube, then slide. After that tap the layer and its neighbour with two fingers.':'Ziehe zuerst eine Schicht heraus: einen Finger auf einem Würfel halten, dann schieben. Danach die Schicht und ihren Nachbarn mit zwei Fingern antippen.',
  'Turn a cube':'Würfel in sich drehen', 'Super Heavy: tap a cube, then drag over it. It turns and clicks into place. The ⟳ button shows what is still turned wrong.':'Super Heavy: tippe einen Würfel an und ziehe darüber. Er dreht sich und rastet ein. Der Knopf ⟳ zeigt, was noch falsch gedreht ist.',
  'Undo takes back any step – swaps and moves.':'Rückgängig nimmt jeden Schritt zurück.',
  'Drag with the mouse.':'Mit der Maus ziehen.', 'Click one cube, then another one.':'Klicke einen Würfel an, dann einen anderen.', 'Now click a second cube.':'Jetzt klicke einen zweiten Würfel an.',
  'Hold the mouse button on a dot – the middle cube of a side – until its layer shimmers, then drag. Or drag with the right button at once. A right-click puts it back.':'Halte die Maustaste auf einem Punkt – dem mittleren Würfel einer Seite –, bis seine Schicht schimmert, dann ziehe. Oder ziehe gleich mit der rechten Taste. Ein Rechtsklick setzt zurück.',
  'Hold the mouse button on a dot – the middle cube of an edge – until the layer in between shimmers, then drag.':'Halte die Maustaste auf einem Punkt – dem mittleren Würfel einer Kante –, bis die Schicht dazwischen schimmert, dann ziehe.',
  'Turn the mouse wheel.':'Am Mausrad drehen.', 'Double-click beside the cube: everything goes back to its place.':'Doppelklick neben den Würfel: alles rückt an seinen Platz.',
  "Rubik's Cube: drag across the cubes to turn a layer.":'Zauberwürfel: über die Würfel ziehen dreht eine Schicht.', 'Super Heavy: click a cube, then drag over it.':'Super Heavy: Würfel anklicken, dann darüber ziehen.', 'Undo takes back any step.':'Rückgängig nimmt jeden Schritt zurück.',
  'First pull a layer out: hold one finger on the middle cube of a side, then slide. After that tap the layer and its neighbour with two fingers.':'Ziehe zuerst eine Schicht heraus: Finger auf den mittleren Würfel einer Seite halten, dann schieben. Danach Schicht und Nachbar mit zwei Fingern antippen.',
  // messages
  'zoom':'Zoom', 'roll':'Kippen', 'move all':'Verschieben',
  'solid slices':'feste Schnitte', 'see-through (dark clear)':'durchsichtig (Dunkles klar)', 'see-through (bright clear)':'durchsichtig (Helles klar)', 'solid, rainbow colours':'fest, Regenbogenfarben', 'see-through, rainbow (dark clear)':'durchsichtig, Regenbogen (Dunkles klar)', 'see-through, rainbow (bright clear)':'durchsichtig, Regenbogen (Helles klar)', 'your own settings':'eigene Einstellung', 'Change':'Ändern', 'Done':'Fertig', 'Saved for this scan':'Für diesen Scan gespeichert', 'Threshold':'Schwelle', 'Density':'Dichte', 'Hue':'Farbton', 'Colour':'Farbe', 'Threshold and density':'Schwelle und Dichte', 'Hue and colour':'Farbton und Farbe',
  'Scan view: {v}':'Scan-Ansicht: {v}', 'Slice mode: drag along the cube – the picture slides through':'Schnittmodus: am Würfel entlang ziehen verschiebt das Bild',
  'Loading scan':'Scan wird geladen', 'Loading scan – {mb} MB':'Scan wird geladen – {mb} MB', 'Designing the picture':'Das Bild entsteht', 'Cutting into 27 cubes':'Wird in 27 Würfel geschnitten', 'Cutting into 8 cubes':'Wird in 8 Würfel geschnitten',
  'Scan not available right now – showing pebbles instead':'Scan gerade nicht verfügbar – stattdessen Kiesel', 'That did not work – showing pebbles instead':'Das hat nicht geklappt – stattdessen Kiesel',
  'Start a new level in this mode?':'In diesem Modus neu beginnen?', 'Start a new puzzle at level {n}?':'Neues Rätsel in Level {n} beginnen?', 'Start a new puzzle?':'Neues Rätsel beginnen?', 'Start the puzzle of the day?':'Rätsel des Tages beginnen?',
  'Open the shared puzzle? The one you were playing is replaced.':'Das geteilte Rätsel öffnen? Dein laufendes wird ersetzt.',
  'Super Heavy: tap a cube, then drag over it to turn it':'Super Heavy: Würfel antippen, dann darüber ziehen zum Drehen', "Rubik's Cube: drag across the cubes to turn a layer":'Zauberwürfel: über die Würfel ziehen, um eine Schicht zu drehen', 'Normal mode':'Normaler Modus',
  'Click a cube first, then Shift + arrow moves its layer':'Erst einen Würfel anklicken, dann schiebt Umschalt + Pfeil seine Schicht',
  'A new version is ready – tap ⟳ at the bottom (or it loads after this level)':'Neue Version bereit – unten ⟳ antippen (sonst lädt sie nach diesem Level)',
  'Link copied – paste it anywhere to share':'Link kopiert – einfach irgendwo einfügen', 'Copy this link to share the game:':'Diesen Link kopieren und teilen:',
  'I solved this Cube Swap puzzle in {n} moves ({time}). Can you beat that?':'Ich habe dieses Cube-Swap-Rätsel in {n} Zügen gelöst ({time}). Schaffst du es besser?', 'Cube Swap: can you solve this puzzle?':'Cube Swap: Kannst du dieses Rätsel lösen?',
  'To beat: {n} moves':'Zu schlagen: {n} Züge', 'To beat: 1 move':'Zu schlagen: 1 Zug',
  'Solved':'Gelöst', 'Next puzzle ›':'Nächstes Rätsel ›', '{n} moves':'{n} Züge', '1 move':'1 Zug', 'fewest moves':'wenigste Züge', 'fastest time':'schnellste Zeit', ' and ':' und ', 'New record: {what}':'Neuer Rekord: {what}',
  'Puzzle of the day solved · {n} days in a row':'Rätsel des Tages gelöst · {n} Tage in Folge', 'Puzzle of the day solved · 1 day in a row':'Rätsel des Tages gelöst · 1. Tag in Folge', ' · {n} days':' · {n} Tage',
  '{k} of {n} solved':'{k} von {n} gelöst', '{name}, solved':'{name}, gelöst',
  // groups and motifs
  'Random':'Zufall', 'Stones & crystals':'Steine & Kristalle', 'Nature':'Natur', 'Built':'Gebautes', 'Moving pictures':'Bewegte Bilder', 'Math: curves & surfaces':'Mathe: Kurven & Flächen', 'Math: fractals & chaos':'Mathe: Fraktale & Chaos', 'Math in nature':'Mathe in der Natur', 'Art & Earth (real scans)':'Kunst & Erde (echte Scans)', 'Medical (real scans)':'Medizin (echte Scans)',
  'Mix':'Bunte Mischung', 'Mix: {name}':'Mischung: {name}', 'Pebbles':'Kiesel', 'Beads':'Perlen', 'Crystals':'Kristalle', 'Large crystals':'Große Kristalle', 'Space':'Weltraum', 'Planet':'Planet', 'Garden':'Garten', 'Fruit':'Obst', 'Forest':'Wald', 'Octopus':'Krake', 'Volcano & dinosaurs':'Vulkan & Dinos', 'Fish':'Fische', 'Coral reef':'Korallenriff', 'Living cell':'Lebende Zelle',
  'Lego':'Lego', 'Town':'Stadt', "Rubik's Cube":'Zauberwürfel', 'Sailing ship':'Segelschiff', 'Steam train':'Dampfzug', 'Clockwork':'Uhrwerk', 'Christmas village':'Weihnachtsdorf', 'Fun fair':'Jahrmarkt', 'Music':'Musik', 'Ancient Egypt':'Altes Ägypten', 'Farm':'Bauernhof', 'Ski mountain':'Skiberg', 'Japanese garden':'Japanischer Garten', 'Castle':'Burg', 'Voxel terrain':'Klötzchenwelt',
  'Living sea':'Lebendiges Meer', 'Marble run':'Murmelbahn', 'Moving planets':'Kreisende Planeten',
  'Minimal surface':'Minimalfläche', 'Klein bottle':'Kleinsche Flasche', 'Linked rings':'Verschlungene Ringe', 'Knots':'Knoten', "Kepler's solids":'Keplers Körper', 'Pipes':'Rohre', 'Romanesco':'Romanesco', 'Fractal tree':'Fraktalbaum', 'Strange attractor':'Seltsamer Attraktor', 'Hilbert snake':'Hilbert-Schlange',
  'Voronoi foam':'Voronoi-Schaum', 'Seashells':'Muscheln', 'Atomic orbitals':'Atomorbitale', 'Molecules':'Moleküle', 'Famous mountains':'Berühmte Berge', 'Canyons & craters':'Schluchten & Krater', 'Stanford dragon':'Stanford-Drache',
  'Brain':'Gehirn', 'Heart':'Herz', 'Skull':'Schädel', 'CT head':'CT Kopf', 'CT abdomen':'CT Bauch', 'CT body surface':'CT Körperoberfläche', 'Visible Human (colour)':'Visible Human (Farbe)', 'Visible Human':'Visible Human', 'Iguana (micro-CT)':'Leguan (Mikro-CT)', 'Iguana CT':'Leguan-CT',
  'MRI slices (head)':'MRT-Schnitte (Kopf)', 'CT slices (head)':'CT-Schnitte (Kopf)', 'MRI slices (brain)':'MRT-Schnitte (Gehirn)', 'MRI T2 slices (head)':'MRT-T2-Schnitte (Kopf)', 'MRI head surface':'MRT Kopfoberfläche', 'MRI brain surface':'MRT Hirnoberfläche',
  'CT slices':'CT-Schnitte', 'CT head slices':'CT-Kopfschnitte', 'MRI brain slices':'MRT-Hirnschnitte', 'MRI T2 slices':'MRT-T2-Schnitte', 'MRI slices':'MRT-Schnitte'
};

for (const b of Object.values(BODIES)) for (const [en, de] of [[b.en, b.de], ...b.parts.map(p => [p[1], p[2]])]) DE[en] ??= de;
Object.assign(DE, {'Organs':'Organe', 'Bones & joints':'Knochen & Gelenke', 'Muscles':'Muskeln', 'Vessels & nerves':'Gefäße & Nerven', 'Molecules of life':'Moleküle des Lebens'});
DE.Close = 'Schließen';
Object.assign(DE, {'Puzzle game: on':'Puzzeln: an', 'Puzzle game: off':'Puzzeln: aus (nur ansehen)', 'Play as a puzzle':'Als Puzzle spielen', 'Put together again':'Wieder zusammensetzen', 'Stop this puzzle?':'Dieses Rätsel beenden?',
  '{n} parts':'{n} Teile', 'Unselect':'Abwählen', 'Part colours':'Teilfarben', 'Scan view':'Scan-Ansicht', '{n} pictures':'{n} Bilder', 'Previous picture':'Voriges Bild', 'Next picture':'Nächstes Bild', 'Previous part':'Voriges Teil', 'Next part':'Nächstes Teil'});

export function t(text, vars){
  let out = text;
  if (lang === 'de'){ if (text in DE) out = DE[text]; else missing.add(text); }
  return vars ? out.replace(/\{(\w+)\}/g, (all, k) => k in vars ? vars[k] : all) : out;
}
// the texts that already stand in the page; a leading sign (✓) is not part of the text
export function translatePage(root){
  if (lang !== 'de') return;
  document.documentElement.lang = 'de';
  const one = text => {
    const core = text.trim(); if (!core || !/[A-Za-z]/.test(core)) return text;
    if (core in DE) return text.replace(core, () => DE[core]);
    const m = /^([^A-Za-z]+ )(.+)$/.exec(core); if (m && m[2] in DE) return text.replace(core, () => m[1] + DE[m[2]]);
    missing.add(core); return text;
  };
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode:n => /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName) || n.parentNode.closest('hb-menue, hb-suche, .hb-suchblatt, .hb-name, .hb-titel') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
  for (let n; (n = walk.nextNode());) n.nodeValue = one(n.nodeValue);
  for (const el of root.querySelectorAll('[aria-label]')) if (!el.closest('hb-menue, hb-suche, .hb-suchblatt')) el.setAttribute('aria-label', one(el.getAttribute('aria-label')));
  for (const el of root.querySelectorAll('optgroup')) el.label = one(el.label);
}
