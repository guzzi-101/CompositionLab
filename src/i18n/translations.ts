export type Locale = 'en' | 'fr' | 'it';

export interface Translations {
  appTitle: string;
  // Learning toggles & top actions
  boomwhackerColors: string;
  boomwhackerShort: string;
  boomwhackerTooltip: string;
  noteNames: string;
  noteNamesTooltip: string;
  checkMyWork: string;
  checkShort: string;
  exportPdf: string;
  exportShort: string;
  exporting: string;
  // Rhythm & modes
  rhythmLabels: {
    h: string;
    q: string;
    '8': string;
    '16': string;
  };
  select: string;
  note: string;
  rest: string;
  eraser: string;
  selectTooltip: string;
  noteTooltip: string;
  restTooltip: string;
  eraserTooltip: string;
  undo: string;
  redo: string;
  // Transport
  play: string;
  pause: string;
  resume: string;
  stop: string;
  tempo: string;
  metronomeTooltip: string;
  // Page / view bar
  page: string;
  addPage: string;
  oneBar: string;
  pageView: string;
  loadExample: string;
  clearSheet: string;
  bar: string;
  beat: string;
  of: string;
  prev: string;
  next: string;
  bars: string;
  selectModeHint: string;
  tapStaffTo: {
    select: string;
    erase: string;
    rest: string;
    note: string;
  };
  // Sheet header
  titlePlaceholder: string;
  composerPlaceholder: string;
  classLabel: string;
  classPlaceholder: string;
  trebleClefMeta: string;
  trebleShortMeta: string;
  // Canvas badges
  eraseBadge: string;
  tooLong: string;
  restWord: string;
  // Piano
  piano: string;
  pianoRange: string;
  pianoSwitchHint: string;
  pianoKeysHint: string;
  spacePlay: string;
  noteSelectHint: string;
  // Toasts
  toastOverflow: (beatsText: string, barNum: number) => string;
  beatSingular: string;
  beatPlural: (n: number) => string;
  toastAddedPage: (pageNum: number) => string;
  toastCleared: string;
  toastLoadedSample: string;
  toastSaved: (filename: string) => string;
  toastExportError: string;
  // Rubric modal
  rubricKicker: string;
  rubricGoalsMet: (passed: number, total: number) => string;
  rubricPassBadge: string;
  rubricTipBadge: string;
  rubricWaitingBadge: string;
  jumpToBar: (barNum: number) => string;
  tryExample: string;
  rubricFooterTip: string;
  keepComposing: string;
  rubricHeadlines: {
    empty: string;
    all4: string;
    three: string;
    two: string;
    oneOrZero: string;
  };
  rubricMessages: {
    empty: string;
    all4: string;
    three: string;
    two: string;
    oneOrZero: string;
  };
  rubricItems: {
    startTitle: string;
    endTitle: string;
    rhythmTitle: string;
    completenessTitle: string;
    startEmptySummary: string;
    startEmptyDetail: string;
    startSummary: (pitch: string, barNum: number) => string;
    startPassDetail: (pitch: string) => string;
    startTipDetail: (pitch: string, barNum: number) => string;
    endEmptySummary: string;
    endEmptyDetail: string;
    endSummary: (pitch: string, barNum: number) => string;
    endPassDetail: (pitch: string) => string;
    endTipDetail: (pitch: string, barNum: number) => string;
    rhythmEmptySummary: string;
    rhythmEmptyDetail: string;
    rhythmPass3Summary: (count: number, names: string) => string;
    rhythmPass3Detail: string;
    rhythmPass2Summary: (names: string) => string;
    rhythmPass2Detail: string;
    rhythmTipSummary: (name: string) => string;
    rhythmTipDetail: (name: string) => string;
    compEmptySummary: (total: number) => string;
    compEmptyDetail: string;
    compPassSummary: (total: number) => string;
    compPassDetail: string;
    compTipSummary: (filled: number, total: number) => string;
    compTipDetail: (preview: string) => string;
    moreSuffix: (count: number) => string;
    durationNames: {
      h: string;
      q: string;
      '8': string;
      '16': string;
    };
  };
  // PDF defaults
  defaultTitle: string;
  defaultComposer: string;
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    appTitle: 'Composer Lab',
    boomwhackerColors: 'Boomwhacker Colors',
    boomwhackerShort: 'Boomwhacker',
    boomwhackerTooltip: 'Color noteheads and piano keys using classroom Boomwhacker colors',
    noteNames: 'Note Names',
    noteNamesTooltip: 'Show letter names (C, D, E, F, G, A, B) inside every notehead',
    checkMyWork: 'Check My Work',
    checkShort: 'Check',
    exportPdf: 'Export PDF',
    exportShort: 'PDF',
    exporting: 'Exporting…',
    rhythmLabels: {
      h: 'Half (1/2)',
      q: 'Quarter (1/4)',
      '8': 'Eighth (1/8)',
      '16': 'Sixteenth (1/16)',
    },
    select: 'Select',
    note: 'Note',
    rest: 'Rest',
    eraser: 'Eraser',
    selectTooltip: 'Select mode: click notes to edit, arrows to move pitch (N toggles Note/Select)',
    noteTooltip: 'Note entry mode (N toggles Note/Select)',
    restTooltip: 'Rest entry mode (Key X)',
    eraserTooltip: 'Eraser tool: replaces notes with equal rests (Backspace/Delete)',
    undo: 'Undo',
    redo: 'Redo',
    play: 'Play',
    pause: 'Pause',
    resume: 'Resume',
    stop: 'Stop',
    tempo: 'Tempo',
    metronomeTooltip: 'Always-on woodblock metronome (Beat 1 accented)',
    page: 'Page',
    addPage: 'Add Page',
    oneBar: '1 Bar',
    pageView: 'Page',
    loadExample: 'Load Example',
    clearSheet: 'Clear Sheet',
    bar: 'Bar',
    beat: 'Beat',
    of: 'of',
    prev: 'Prev',
    next: 'Next',
    bars: 'Bars',
    selectModeHint: 'Select mode · N to write',
    tapStaffTo: {
      select: 'Tap staff to select',
      erase: 'Tap staff to erase',
      rest: 'Tap staff to add rest',
      note: 'Tap staff to add note',
    },
    titlePlaceholder: 'Untitled Melody (Click to edit)',
    composerPlaceholder: 'Composer Name (Click to edit)',
    classLabel: 'Class',
    classPlaceholder: 'S2B',
    trebleClefMeta: '4/4 · Treble Clef',
    trebleShortMeta: '4/4 · Treble',
    eraseBadge: 'Erase',
    tooLong: 'Too long',
    restWord: 'rest',
    piano: 'Piano',
    pianoRange: 'Range C4–G5 (Treble Clef)',
    pianoSwitchHint: 'Pressing a key enters Note mode',
    pianoKeysHint: 'Keys: A–J (C4–B4) · Q–T (C5–G5)',
    spacePlay: 'Space: Play',
    noteSelectHint: 'N: Note/Select',
    toastOverflow: (beatsText, barNum) =>
      `Only ${beatsText} left in Bar ${barNum}—no notes can cross the barline! Try a shorter rhythm.`,
    beatSingular: '1 beat',
    beatPlural: (n) => `${n} beats`,
    toastAddedPage: (pageNum) => `Added Page ${pageNum} (16 new bars).`,
    toastCleared: 'Started a fresh blank melody sheet.',
    toastLoadedSample: 'Loaded "Morning Walk in C"—press Play to listen!',
    toastSaved: (filename) => `Saved ${filename}`,
    toastExportError: 'Could not export PDF. Please try again.',
    rubricKicker: 'Melody Feedback',
    rubricGoalsMet: (passed, total) => `${passed} of ${total} goals met`,
    rubricPassBadge: 'Passed',
    rubricTipBadge: 'Helpful Tip',
    rubricWaitingBadge: 'Waiting',
    jumpToBar: (barNum) => `Jump to Bar ${barNum}`,
    tryExample: 'Try an example melody',
    rubricFooterTip: 'Tip: C4 and C5 both count as resolving on C.',
    keepComposing: 'Keep Composing',
    rubricHeadlines: {
      empty: 'Ready to compose!',
      all4: 'Outstanding melody!',
      three: 'Almost there—great work!',
      two: 'Awesome progress so far!',
      oneOrZero: 'Great start—keep composing!',
    },
    rubricMessages: {
      empty: 'Click any piano key or click right onto the treble staff to place your very first note.',
      all4: 'You hit every Unit 6 melody goal. Play it back and listen—or export a clean PDF to share with your class.',
      three: 'Your melody is sounding strong. Check the one friendly tip below to take it to the finish line.',
      two: 'You have a solid musical idea taking shape. Try one or two tips below to make your melody feel even more complete.',
      oneOrZero: 'Every good song starts with a first phrase. Use the tips below as friendly ideas while you keep experimenting.',
    },
    rubricItems: {
      startTitle: 'Starting Note (C)',
      endTitle: 'Ending Note (C)',
      rhythmTitle: 'Rhythmic Variety',
      completenessTitle: 'Measure Completeness',
      startEmptySummary: 'No notes added yet',
      startEmptyDetail: 'Start your melody on Middle C (C4) or High C (C5) to give your piece a strong home base.',
      startSummary: (pitch, barNum) => `Starts on ${pitch} in Bar ${barNum}`,
      startPassDetail: (pitch) => `Awesome start! Beginning on ${pitch} immediately establishes the key of C major.`,
      startTipDetail: (pitch, barNum) =>
        `Tip: Melodies feel most grounded when they begin on C (C4 or C5). Try changing your first note in Bar ${barNum} from ${pitch} to C.`,
      endEmptySummary: 'No final note yet',
      endEmptyDetail: 'Finish your melody on C4 or C5 so your ending sounds settled and complete.',
      endSummary: (pitch, barNum) => `Ends on ${pitch} in Bar ${barNum}`,
      endPassDetail: (pitch) => `Nice resolution! Ending on ${pitch} gives your melody a smooth, finished feeling.`,
      endTipDetail: (pitch, barNum) =>
        `Tip: Melodies feel most complete when they resolve back to C—try changing your last note in Bar ${barNum} from ${pitch} to C.`,
      rhythmEmptySummary: 'Add notes to check rhythm',
      rhythmEmptyDetail: 'Try mixing at least 2 or 3 rhythmic values—such as half, quarter, and eighth notes—to keep your melody interesting.',
      rhythmPass3Summary: (count, names) => `${count} rhythmic values used (${names})`,
      rhythmPass3Detail: 'Great rhythmic variety! Mixing multiple note lengths gives your melody energy and natural phrasing.',
      rhythmPass2Summary: (names) => `2 rhythmic values used (${names})`,
      rhythmPass2Detail: 'Nice mix of rhythms! For an extra sparkle, try adding a third note length (like an eighth note or a half note).',
      rhythmTipSummary: (name) => `Only ${name} notes used`,
      rhythmTipDetail: (name) =>
        `Right now every note is a ${name} note. Try mixing in half (1/2) or eighth (1/8) notes so your melody flows with more variety.`,
      compEmptySummary: (total) => `0 of ${total} bars have notes`,
      compEmptyDetail: 'Use the piano below or click straight on the staff to start filling your measures.',
      compPassSummary: (total) => `All ${total} bars filled with music`,
      compPassDetail: 'Every single bar has notes in it—fantastic focus and follow-through!',
      compTipSummary: (filled, total) => `${filled} of ${total} bars have notes`,
      compTipDetail: (preview) =>
        `Bars ${preview} still contain only rests. Adding a few notes (or purposeful rests at the end of a phrase) will bring those bars to life.`,
      moreSuffix: (count) => `(+${count} more)`,
      durationNames: { h: 'half', q: 'quarter', '8': 'eighth', '16': 'sixteenth' },
    },
    defaultTitle: 'Untitled Melody',
    defaultComposer: 'Composer',
  },
  fr: {
    appTitle: 'Composer Lab',
    boomwhackerColors: 'Couleurs Boomwhacker',
    boomwhackerShort: 'Couleurs',
    boomwhackerTooltip: 'Colorer les têtes de notes et le piano avec les couleurs Boomwhacker',
    noteNames: 'Noms des notes',
    noteNamesTooltip: 'Afficher les lettres (C, D, E, F, G, A, B) dans chaque note',
    checkMyWork: 'Vérifier mon travail',
    checkShort: 'Vérifier',
    exportPdf: 'Exporter en PDF',
    exportShort: 'PDF',
    exporting: 'Export…',
    rhythmLabels: {
      h: 'Blanche (1/2)',
      q: 'Noire (1/4)',
      '8': 'Croche (1/8)',
      '16': 'Double-croche (1/16)',
    },
    select: 'Sélection',
    note: 'Note',
    rest: 'Silence',
    eraser: 'Gomme',
    selectTooltip: 'Mode sélection : cliquez pour modifier, flèches pour la hauteur (N bascule Note/Sélection)',
    noteTooltip: 'Mode saisie de note (N bascule Note/Sélection)',
    restTooltip: 'Mode silence (Touche X)',
    eraserTooltip: 'Gomme : remplace une note par un silence équivalent',
    undo: 'Annuler',
    redo: 'Rétablir',
    play: 'Lecture',
    pause: 'Pause',
    resume: 'Reprendre',
    stop: 'Arrêter',
    tempo: 'Tempo',
    metronomeTooltip: 'Métronome woodblock actif (temps 1 accentué)',
    page: 'Page',
    addPage: 'Ajouter page',
    oneBar: '1 mesure',
    pageView: 'Page',
    loadExample: 'Charger exemple',
    clearSheet: 'Effacer tout',
    bar: 'Mesure',
    beat: 'Temps',
    of: 'sur',
    prev: 'Préc.',
    next: 'Suiv.',
    bars: 'Mesures',
    selectModeHint: 'Mode sélection · N pour écrire',
    tapStaffTo: {
      select: 'Touchez pour sélectionner',
      erase: 'Touchez pour effacer',
      rest: 'Touchez pour un silence',
      note: 'Touchez pour ajouter une note',
    },
    titlePlaceholder: 'Mélodie sans titre (Cliquer pour modifier)',
    composerPlaceholder: 'Nom du compositeur (Cliquer pour modifier)',
    classLabel: 'Classe',
    classPlaceholder: 'S2B',
    trebleClefMeta: '4/4 · Clé de Sol',
    trebleShortMeta: '4/4 · Sol',
    eraseBadge: 'Effacer',
    tooLong: 'Trop long',
    restWord: 'silence',
    piano: 'Piano',
    pianoRange: 'Étendue C4–G5 (Clé de Sol)',
    pianoSwitchHint: 'Une touche active le mode Note',
    pianoKeysHint: 'Clavier : A–J (C4–B4) · Q–T (C5–G5)',
    spacePlay: 'Espace : Lecture',
    noteSelectHint: 'N : Note/Sélection',
    toastOverflow: (beatsText, barNum) =>
      `Il reste ${beatsText} dans la mesure ${barNum} — aucune note ne peut traverser la barre !`,
    beatSingular: '1 temps',
    beatPlural: (n) => `${n} temps`,
    toastAddedPage: (pageNum) => `Page ${pageNum} ajoutée (16 nouvelles mesures).`,
    toastCleared: 'Nouvelle partition vierge prête.',
    toastLoadedSample: 'Exemple « Morning Walk in C » chargé — appuyez sur Lecture !',
    toastSaved: (filename) => `Enregistré : ${filename}`,
    toastExportError: 'Impossible d’exporter le PDF. Réessayez.',
    rubricKicker: 'Bilan mélodique',
    rubricGoalsMet: (passed, total) => `${passed} objectif(s) sur ${total} atteint(s)`,
    rubricPassBadge: 'Réussi',
    rubricTipBadge: 'Conseil',
    rubricWaitingBadge: 'En attente',
    jumpToBar: (barNum) => `Aller à la mesure ${barNum}`,
    tryExample: 'Essayer une mélodie d’exemple',
    rubricFooterTip: 'Astuce : C4 et C5 comptent tous deux comme un Do final.',
    keepComposing: 'Continuer à composer',
    rubricHeadlines: {
      empty: 'Prêt à composer !',
      all4: 'Mélodie remarquable !',
      three: 'Presque parfait — bravo !',
      two: 'Très beaux progrès !',
      oneOrZero: 'Bon début — continue !',
    },
    rubricMessages: {
      empty: 'Cliquez sur une touche du piano ou directement sur la portée pour placer votre première note.',
      all4: 'Tous les objectifs sont remplis ! Écoutez votre morceau ou exportez un PDF propre.',
      three: 'Votre mélodie sonne déjà très bien. Lisez le petit conseil ci-dessous pour la peaufiner.',
      two: 'Une belle idée musicale prend forme. Essayez un ou deux conseils ci-dessous.',
      oneOrZero: 'Chaque chanson commence par une première phrase. Utilisez ces conseils pour explorer.',
    },
    rubricItems: {
      startTitle: 'Note de départ (C)',
      endTitle: 'Note finale (C)',
      rhythmTitle: 'Variété rythmique',
      completenessTitle: 'Mesures complètes',
      startEmptySummary: 'Aucune note pour l’instant',
      startEmptyDetail: 'Commencez sur Do (C4 ou C5) pour ancrer la tonalité.',
      startSummary: (pitch, barNum) => `Commence sur ${pitch} (mesure ${barNum})`,
      startPassDetail: (pitch) => `Super départ ! Commencer sur ${pitch} installe bien la tonalité de Do majeur.`,
      startTipDetail: (pitch, barNum) =>
        `Conseil : essayez de changer la première note de la mesure ${barNum} (${pitch}) par C (Do).`,
      endEmptySummary: 'Pas encore de note finale',
      endEmptyDetail: 'Terminez sur C4 ou C5 pour une conclusion stable et complète.',
      endSummary: (pitch, barNum) => `Termine sur ${pitch} (mesure ${barNum})`,
      endPassDetail: (pitch) => `Belle résolution ! Finir sur ${pitch} donne une sensation de morceau achevé.`,
      endTipDetail: (pitch, barNum) =>
        `Conseil : essayez de terminer sur C plutôt que ${pitch} à la mesure ${barNum}.`,
      rhythmEmptySummary: 'Ajoutez des notes pour vérifier le rythme',
      rhythmEmptyDetail: 'Mélangez au moins 2 ou 3 valeurs rythmiques (blanches, noires, croches).',
      rhythmPass3Summary: (count, names) => `${count} valeurs utilisées (${names})`,
      rhythmPass3Detail: 'Excellente variété rythmique ! Votre mélodie a beaucoup de vie.',
      rhythmPass2Summary: (names) => `2 valeurs utilisées (${names})`,
      rhythmPass2Detail: 'Joli mélange ! Vous pouvez ajouter une 3e valeur pour encore plus de relief.',
      rhythmTipSummary: (name) => `Uniquement des ${name}s utilisées`,
      rhythmTipDetail: (name) =>
        `Pour l’instant toutes vos notes sont des ${name}s. Essayez d’ajouter des blanches ou des croches.`,
      compEmptySummary: (total) => `0 mesure sur ${total} contient des notes`,
      compEmptyDetail: 'Utilisez le piano ou la portée pour remplir vos mesures.',
      compPassSummary: (total) => `Les ${total} mesures sont remplies`,
      compPassDetail: 'Chaque mesure contient de la musique — superbe travail !',
      compTipSummary: (filled, total) => `${filled} mesure(s) sur ${total} contiennent des notes`,
      compTipDetail: (preview) =>
        `Les mesures ${preview} ne contiennent que des silences. Ajoutez quelques notes pour les faire vivre.`,
      moreSuffix: (count) => `(+${count} autres)`,
      durationNames: { h: 'blanche', q: 'noire', '8': 'croche', '16': 'double-croche' },
    },
    defaultTitle: 'Mélodie sans titre',
    defaultComposer: 'Compositeur',
  },
  it: {
    appTitle: 'Composer Lab',
    boomwhackerColors: 'Colori Boomwhacker',
    boomwhackerShort: 'Colori',
    boomwhackerTooltip: 'Colora le teste delle note e il piano con i colori Boomwhacker',
    noteNames: 'Nomi delle note',
    noteNamesTooltip: 'Mostra le lettere (C, D, E, F, G, A, B) dentro ogni nota',
    checkMyWork: 'Controlla lavoro',
    checkShort: 'Controlla',
    exportPdf: 'Esporta PDF',
    exportShort: 'PDF',
    exporting: 'Esportazione…',
    rhythmLabels: {
      h: 'Minima (1/2)',
      q: 'Semiminima (1/4)',
      '8': 'Croma (1/8)',
      '16': 'Semicroma (1/16)',
    },
    select: 'Seleziona',
    note: 'Nota',
    rest: 'Pausa',
    eraser: 'Gomma',
    selectTooltip: 'Modalità selezione: clicca per modificare, frecce per altezza (N alterna Nota/Seleziona)',
    noteTooltip: 'Modalità inserimento note (N alterna Nota/Seleziona)',
    restTooltip: 'Modalità pausa (Tasto X)',
    eraserTooltip: 'Gomma: sostituisce una nota con una pausa equivalente',
    undo: 'Annulla',
    redo: 'Ripeti',
    play: 'Riproduci',
    pause: 'Pausa',
    resume: 'Riprendi',
    stop: 'Stop',
    tempo: 'Tempo',
    metronomeTooltip: 'Metronomo woodblock sempre attivo (accento sul 1° battito)',
    page: 'Pagina',
    addPage: 'Aggiungi pagina',
    oneBar: '1 battuta',
    pageView: 'Pagina',
    loadExample: 'Carica esempio',
    clearSheet: 'Cancella tutto',
    bar: 'Battuta',
    beat: 'Battito',
    of: 'di',
    prev: 'Prec.',
    next: 'Succ.',
    bars: 'Battute',
    selectModeHint: 'Selezione · N per scrivere',
    tapStaffTo: {
      select: 'Tocca per selezionare',
      erase: 'Tocca per cancellare',
      rest: 'Tocca per aggiungere pausa',
      note: 'Tocca per aggiungere nota',
    },
    titlePlaceholder: 'Melodia senza titolo (Clicca per modificare)',
    composerPlaceholder: 'Nome compositore (Clicca per modificare)',
    classLabel: 'Classe',
    classPlaceholder: 'S2B',
    trebleClefMeta: '4/4 · Chiave di Violino',
    trebleShortMeta: '4/4 · Violino',
    eraseBadge: 'Cancella',
    tooLong: 'Troppo lunga',
    restWord: 'pausa',
    piano: 'Pianoforte',
    pianoRange: 'Estensione C4–G5 (Chiave di Violino)',
    pianoSwitchHint: 'Premendo un tasto torni in modalità Nota',
    pianoKeysHint: 'Tasti: A–J (C4–B4) · Q–T (C5–G5)',
    spacePlay: 'Spazio: Play',
    noteSelectHint: 'N: Nota/Seleziona',
    toastOverflow: (beatsText, barNum) =>
      `Restano solo ${beatsText} nella battuta ${barNum} — nessuna nota può superare la stanghetta!`,
    beatSingular: '1 battito',
    beatPlural: (n) => `${n} battiti`,
    toastAddedPage: (pageNum) => `Aggiunta Pagina ${pageNum} (16 nuove battute).`,
    toastCleared: 'Creato un nuovo spartito vuoto.',
    toastLoadedSample: 'Caricato « Morning Walk in C » — premi Riproduci!',
    toastSaved: (filename) => `Salvato: ${filename}`,
    toastExportError: 'Impossibile esportare il PDF. Riprova.',
    rubricKicker: 'Verifica melodia',
    rubricGoalsMet: (passed, total) => `${passed} obiettivo/i su ${total} raggiunto/i`,
    rubricPassBadge: 'Superato',
    rubricTipBadge: 'Suggerimento',
    rubricWaitingBadge: 'In attesa',
    jumpToBar: (barNum) => `Vai alla battuta ${barNum}`,
    tryExample: 'Prova una melodia di esempio',
    rubricFooterTip: 'Suggerimento: sia C4 che C5 valgono come Do conclusivo.',
    keepComposing: 'Continua a comporre',
    rubricHeadlines: {
      empty: 'Pronto a comporre!',
      all4: 'Melodia fantastica!',
      three: 'Quasi perfetto — ottimo lavoro!',
      two: 'Ottimi progressi!',
      oneOrZero: 'Ottimo inizio — continua!',
    },
    rubricMessages: {
      empty: 'Clicca un tasto del piano o direttamente sul pentagramma per inserire la prima nota.',
      all4: 'Hai raggiunto tutti gli obiettivi! Ascolta il brano o esporta un PDF pulito.',
      three: 'La tua melodia suona molto bene. Guarda il consiglio qui sotto per completarla.',
      two: 'Una bella idea musicale sta prendendo forma. Prova uno o due suggerimenti qui sotto.',
      oneOrZero: 'Ogni brano inizia con una prima frase. Usa i consigli qui sotto per sperimentare.',
    },
    rubricItems: {
      startTitle: 'Nota iniziale (C)',
      endTitle: 'Nota finale (C)',
      rhythmTitle: 'Varietà ritmica',
      completenessTitle: 'Completezza battute',
      startEmptySummary: 'Nessuna nota inserita',
      startEmptyDetail: 'Inizia da Do (C4 o C5) per dare una base solida alla melodia.',
      startSummary: (pitch, barNum) => `Inizia su ${pitch} (battuta ${barNum})`,
      startPassDetail: (pitch) => `Ottimo inizio! Partire da ${pitch} stabilisce subito la tonalità di Do maggiore.`,
      startTipDetail: (pitch, barNum) =>
        `Consiglio: prova a cambiare la prima nota della battuta ${barNum} da ${pitch} a C.`,
      endEmptySummary: 'Nessuna nota finale ancora',
      endEmptyDetail: 'Concludi su C4 o C5 per un finale chiaro e completo.',
      endSummary: (pitch, barNum) => `Finisce su ${pitch} (battuta ${barNum})`,
      endPassDetail: (pitch) => `Bella risoluzione! Terminare su ${pitch} dà un senso di chiusura perfetto.`,
      endTipDetail: (pitch, barNum) =>
        `Consiglio: le melodie suonano più complete quando chiudono su C invece di ${pitch} (battuta ${barNum}).`,
      rhythmEmptySummary: 'Aggiungi note per controllare il ritmo',
      rhythmEmptyDetail: 'Mescola almeno 2 o 3 valori ritmici (minime, semiminime, crome).',
      rhythmPass3Summary: (count, names) => `${count} valori usati (${names})`,
      rhythmPass3Detail: 'Grande varietà ritmica! La tua melodia ha energia e scorrevolezza.',
      rhythmPass2Summary: (names) => `2 valori usati (${names})`,
      rhythmPass2Detail: 'Bel mix ritmico! Prova ad aggiungere un terzo valore per ancora più varietà.',
      rhythmTipSummary: (name) => `Usate solo ${name}`,
      rhythmTipDetail: (name) =>
        `Finora tutte le note sono ${name}. Prova ad aggiungere minime (1/2) o crome (1/8).`,
      compEmptySummary: (total) => `0 battute su ${total} hanno note`,
      compEmptyDetail: 'Usa il piano o tocca il pentagramma per riempire le battute.',
      compPassSummary: (total) => `Tutte le ${total} battute contengono musica`,
      compPassDetail: 'Ogni singola battuta ha note — ottimo impegno!',
      compTipSummary: (filled, total) => `${filled} battute su ${total} contengono note`,
      compTipDetail: (preview) =>
        `Le battute ${preview} contengono solo pause. Aggiungi qualche nota per renderle più vive.`,
      moreSuffix: (count) => `(+${count} altre)`,
      durationNames: { h: 'minima', q: 'semiminima', '8': 'croma', '16': 'semicroma' },
    },
    defaultTitle: 'Melodia senza titolo',
    defaultComposer: 'Compositore',
  },
};
