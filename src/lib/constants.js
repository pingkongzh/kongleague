

// ============================================================================
// KONSTANTEN
// ============================================================================

// Die Schlüssel behalten ihren alten Namen, damit bestehende Browserdaten weiter gelesen werden.
export const STORAGE_KEYS = {
  players: 'pingkong_connect_players_v1',
  seasons: 'pingkong_connect_seasons_v1',
  currentUserId: 'pingkong_connect_current_user_v1',
};

export const STT_LEVEL_OPTIONS = [
  { value: 'Hobby', label: 'Hobby (ohne Klassierung)', rank: 10 },
  { value: '≈ D-Niveau', label: '≈ D-Niveau (Selbsteinschätzung)', rank: 22 },
  { value: '≈ C-Niveau', label: '≈ C-Niveau (Selbsteinschätzung)', rank: 36 },
  { value: '≈ B-Niveau', label: '≈ B-Niveau (Selbsteinschätzung)', rank: 52 },
  { value: 'D1', label: 'D1', rank: 16 },
  { value: 'D2', label: 'D2', rank: 18 },
  { value: 'D3', label: 'D3', rank: 20 },
  { value: 'D4', label: 'D4', rank: 22 },
  { value: 'D5', label: 'D5', rank: 24 },
  { value: 'C6', label: 'C6', rank: 30 },
  { value: 'C7', label: 'C7', rank: 32 },
  { value: 'C8', label: 'C8', rank: 34 },
  { value: 'C9', label: 'C9', rank: 36 },
  { value: 'C10', label: 'C10', rank: 38 },
  { value: 'B11', label: 'B11', rank: 45 },
  { value: 'B12', label: 'B12', rank: 47 },
  { value: 'B13', label: 'B13', rank: 49 },
  { value: 'B14', label: 'B14', rank: 51 },
  { value: 'B15', label: 'B15', rank: 53 },
  { value: 'A16+', label: 'A16+', rank: 65 },
];

export const LANGUAGE_OPTIONS = [
  { value: 'Deutsch', label: 'Deutsch', shortLabel: 'DE' },
  { value: 'Englisch', label: 'Englisch', shortLabel: 'EN' },
  { value: 'Beides', label: 'Beides (DE & EN)', shortLabel: 'DE/EN' },
];

export const PLAYSTYLE_OPTIONS = [
  { value: 'Offensiv', label: 'Offensiv' },
  { value: 'Allround', label: 'Allround' },
  { value: 'Abwehr / Noppen', label: 'Abwehr / Noppen' },
];

export const GERMAN_MONTH_NAMES = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
];

export const DAYS_OF_WEEK = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export const HALL_TIME_SLOTS = [
  { id: 'Morgen', label: 'Morgen' },
  { id: 'Nachmittag', label: 'Nachmittag' },
  { id: 'Abend', label: 'Abend' },
];

export const FUNNY_NICKNAME_TEMPLATES = [
  'TopspinTorpedo',
  'NetzrollerKönig',
  'KantenballMagier',
  'SchmetterBär',
  'NoppenNinja',
  'ZelluloidZauberer',
  'RückhandRakete',
  'SpinDoctor',
  'BallonabwehrBoss',
  'PingPongPanda',
  'SchnittMeister',
  'FlummiFuchs',
  'TischFlüsterer',
  'BlockBuster',
  'SchupfSultan',
  'SidespinSamurai',
  'KellerKelle',
  'NetzKüsser',
];
