// Territories, dependencies and far-away island groups that have their own name: the map
// labels them like countries and shows what they are when tapped. They are not among the
// 197 countries. Some are drawn as land of their own in Natural Earth (`feature`: its name
// there); others are part of the owner's outline (`box`: [[west, south], [east, north]],
// the owner's islands whose centre lies inside it), as French Guiana is part of France.
// Disputed places are described neutrally, as in the country files.
import type { Bounds } from './geo'

export interface Territory {
  en: string
  ru: string
  /** What it is, in a few words. */
  status: string
  /** The country it belongs to (or is administered by), linked from its label. */
  owner?: string
  feature?: string
  box?: Bounds
  /** [lon, lat] for one too small for the map's outlines: it gets a dot there. */
  at?: [number, number]
  /** Filled in below. */
  kind?: TerritoryKind
  /** For the country page: how it relates to the country, in a sentence or two. */
  about?: string
}

/**
 * part: governed as a normal part of the country, however far away (French Guiana, Hawaii).
 * dependency: belongs to it but runs its own affairs, with its own local government or laws.
 * associated: almost a country, with its own constitution and government (Greenland, Cook Islands).
 * disputed: not coloured with any country on the map, so the map takes no side.
 */
export type TerritoryKind = 'part' | 'dependency' | 'associated' | 'disputed'

const FR_REGION = 'Overseas region of France'
const FR_COLL = 'Overseas collectivity of France'
const UK_BOT = 'British overseas territory'
const UK_CROWN = 'British Crown dependency'
const US_TERR = 'United States territory'
const NL_COUNTRY = 'Country within the Kingdom of the Netherlands'
const NL_MUNI = 'Special municipality of the Netherlands'
const AU_EXT = 'External territory of Australia'

export const TERRITORIES: Territory[] = [
  // Part of the owner's outline.
  {
    en: 'French Guiana',
    ru: 'Французская Гвиана',
    status: FR_REGION,
    owner: 'FRA',
    box: [
      [-54.7, 2],
      [-51.5, 6],
    ],
  },
  {
    en: 'Guadeloupe',
    ru: 'Гваделупа',
    status: FR_REGION,
    owner: 'FRA',
    box: [
      [-61.9, 15.8],
      [-61, 16.6],
    ],
  },
  {
    en: 'Martinique',
    ru: 'Мартиника',
    status: FR_REGION,
    owner: 'FRA',
    box: [
      [-61.3, 14.3],
      [-60.8, 14.9],
    ],
  },
  {
    en: 'Réunion',
    ru: 'Реюньон',
    status: FR_REGION,
    owner: 'FRA',
    box: [
      [55.1, -21.5],
      [55.9, -20.8],
    ],
  },
  {
    en: 'Mayotte',
    ru: 'Майотта',
    status: FR_REGION,
    owner: 'FRA',
    box: [
      [44.9, -13.1],
      [45.4, -12.5],
    ],
  },
  {
    en: 'Svalbard',
    ru: 'Шпицберген',
    status: 'Arctic islands, part of Norway',
    owner: 'NOR',
    box: [
      [10, 76],
      [35, 81.5],
    ],
  },
  {
    en: 'Bonaire',
    ru: 'Бонайре',
    status: NL_MUNI,
    owner: 'NLD',
    box: [
      [-68.5, 11.9],
      [-68.1, 12.4],
    ],
  },
  {
    en: 'Saba',
    ru: 'Саба',
    status: NL_MUNI,
    owner: 'NLD',
    box: [
      [-63.3, 17.58],
      [-63.2, 17.7],
    ],
  },
  {
    en: 'Sint Eustatius',
    ru: 'Синт-Эстатиус',
    status: NL_MUNI,
    owner: 'NLD',
    box: [
      [-63.05, 17.4],
      [-62.9, 17.55],
    ],
  },
  {
    en: 'Tokelau',
    ru: 'Токелау',
    status: 'Territory of New Zealand',
    owner: 'NZL',
    box: [
      [-172.6, -9.5],
      [-171.1, -8.4],
    ],
  },
  {
    en: 'Canary Islands',
    ru: 'Канарские острова',
    status: 'Autonomous community of Spain',
    owner: 'ESP',
    box: [
      [-18.3, 27.5],
      [-13.3, 29.5],
    ],
  },
  {
    en: 'Azores',
    ru: 'Азорские острова',
    status: 'Autonomous region of Portugal',
    owner: 'PRT',
    box: [
      [-31.4, 36.8],
      [-24.9, 39.8],
    ],
  },
  {
    en: 'Madeira',
    ru: 'Мадейра',
    status: 'Autonomous region of Portugal',
    owner: 'PRT',
    box: [
      [-17.4, 32.3],
      [-16.2, 33.2],
    ],
  },
  {
    en: 'Hawaii',
    ru: 'Гавайи',
    status: 'A state of the United States',
    owner: 'USA',
    box: [
      [-160.5, 18.8],
      [-154.6, 22.4],
    ],
  },
  {
    en: 'Easter Island',
    ru: 'Остров Пасхи',
    status: 'Pacific island, part of Chile',
    owner: 'CHL',
    box: [
      [-109.5, -27.3],
      [-109.2, -27],
    ],
  },

  // Land of their own on the map.
  { en: 'Greenland', ru: 'Гренландия', status: 'Self-governing part of the Kingdom of Denmark', owner: 'DNK', feature: 'Greenland' },
  { en: 'Faroe Islands', ru: 'Фарерские острова', status: 'Self-governing part of the Kingdom of Denmark', owner: 'DNK', feature: 'Faeroe Is.' },
  { en: 'Åland', ru: 'Аландские острова', status: 'Autonomous region of Finland', owner: 'FIN', feature: 'Åland' },
  { en: 'Jersey', ru: 'Джерси', status: UK_CROWN, owner: 'GBR', feature: 'Jersey' },
  { en: 'Guernsey', ru: 'Гернси', status: UK_CROWN, owner: 'GBR', feature: 'Guernsey' },
  { en: 'Isle of Man', ru: 'Остров Мэн', status: UK_CROWN, owner: 'GBR', feature: 'Isle of Man' },
  { en: 'Bermuda', ru: 'Бермудские острова', status: UK_BOT, owner: 'GBR', feature: 'Bermuda' },
  { en: 'Cayman Islands', ru: 'Каймановы острова', status: UK_BOT, owner: 'GBR', feature: 'Cayman Is.' },
  { en: 'Turks and Caicos Islands', ru: 'Тёркс и Кайкос', status: UK_BOT, owner: 'GBR', feature: 'Turks and Caicos Is.' },
  { en: 'British Virgin Islands', ru: 'Британские Виргинские острова', status: UK_BOT, owner: 'GBR', feature: 'British Virgin Is.' },
  { en: 'Anguilla', ru: 'Ангилья', status: UK_BOT, owner: 'GBR', feature: 'Anguilla' },
  { en: 'Montserrat', ru: 'Монтсеррат', status: UK_BOT, owner: 'GBR', feature: 'Montserrat' },
  {
    en: 'Falkland Islands',
    ru: 'Фолклендские (Мальвинские) острова',
    status: 'British overseas territory, claimed by Argentina (as the Malvinas)',
    owner: 'GBR',
    feature: 'Falkland Is.',
  },
  {
    en: 'South Georgia and the South Sandwich Islands',
    ru: 'Южная Георгия и Южные Сандвичевы острова',
    status: UK_BOT,
    owner: 'GBR',
    feature: 'S. Geo. and the Is.',
  },
  {
    en: 'Saint Helena, Ascension and Tristan da Cunha',
    ru: 'Острова Святой Елены, Вознесения и Тристан-да-Кунья',
    status: UK_BOT,
    owner: 'GBR',
    feature: 'Saint Helena',
  },
  { en: 'Pitcairn Islands', ru: 'Острова Питкэрн', status: UK_BOT, owner: 'GBR', feature: 'Pitcairn Is.' },
  {
    en: 'Chagos Islands',
    ru: 'Острова Чагос',
    status: 'British Indian Ocean Territory; the UK agreed in 2025 to hand sovereignty to Mauritius',
    owner: 'GBR',
    feature: 'Br. Indian Ocean Ter.',
  },
  { en: 'Puerto Rico', ru: 'Пуэрто-Рико', status: US_TERR, owner: 'USA', feature: 'Puerto Rico' },
  { en: 'U.S. Virgin Islands', ru: 'Американские Виргинские острова', status: US_TERR, owner: 'USA', feature: 'U.S. Virgin Is.' },
  { en: 'Guam', ru: 'Гуам', status: US_TERR, owner: 'USA', feature: 'Guam' },
  { en: 'Northern Mariana Islands', ru: 'Северные Марианские острова', status: US_TERR, owner: 'USA', feature: 'N. Mariana Is.' },
  { en: 'American Samoa', ru: 'Американское Самоа', status: US_TERR, owner: 'USA', feature: 'American Samoa' },
  { en: 'Aruba', ru: 'Аруба', status: NL_COUNTRY, owner: 'NLD', feature: 'Aruba' },
  { en: 'Curaçao', ru: 'Кюрасао', status: NL_COUNTRY, owner: 'NLD', feature: 'Curaçao' },
  { en: 'Sint Maarten', ru: 'Синт-Мартен', status: NL_COUNTRY, owner: 'NLD', feature: 'Sint Maarten' },
  { en: 'Saint Martin', ru: 'Сен-Мартен', status: FR_COLL, owner: 'FRA', feature: 'St-Martin' },
  { en: 'Saint Barthélemy', ru: 'Сен-Бартелеми', status: FR_COLL, owner: 'FRA', feature: 'St-Barthélemy' },
  { en: 'Saint Pierre and Miquelon', ru: 'Сен-Пьер и Микелон', status: FR_COLL, owner: 'FRA', feature: 'St. Pierre and Miquelon' },
  { en: 'Wallis and Futuna', ru: 'Уоллис и Футуна', status: FR_COLL, owner: 'FRA', feature: 'Wallis and Futuna Is.' },
  { en: 'French Polynesia', ru: 'Французская Полинезия', status: FR_COLL, owner: 'FRA', feature: 'Fr. Polynesia' },
  { en: 'New Caledonia', ru: 'Новая Каледония', status: 'French territory with a special status', owner: 'FRA', feature: 'New Caledonia' },
  {
    en: 'French Southern and Antarctic Lands',
    ru: 'Французские Южные и Антарктические территории',
    status: 'French overseas territory',
    owner: 'FRA',
    feature: 'Fr. S. Antarctic Lands',
  },
  { en: 'Cook Islands', ru: 'Острова Кука', status: 'Self-governing, in free association with New Zealand', owner: 'NZL', feature: 'Cook Is.' },
  { en: 'Niue', ru: 'Ниуэ', status: 'Self-governing, in free association with New Zealand', owner: 'NZL', feature: 'Niue' },
  { en: 'Norfolk Island', ru: 'Остров Норфолк', status: AU_EXT, owner: 'AUS', feature: 'Norfolk Island' },
  { en: 'Christmas and Cocos Islands', ru: 'Остров Рождества и Кокосовые острова', status: AU_EXT, owner: 'AUS', feature: 'Indian Ocean Ter.' },
  { en: 'Heard and McDonald Islands', ru: 'Острова Херд и Макдональд', status: AU_EXT, owner: 'AUS', feature: 'Heard I. and McDonald Is.' },
  { en: 'Hong Kong', ru: 'Гонконг (Сянган)', status: 'Special administrative region of China', owner: 'CHN', feature: 'Hong Kong' },
  { en: 'Macao', ru: 'Макао (Аомэнь)', status: 'Special administrative region of China', owner: 'CHN', feature: 'Macao' },
  {
    en: 'Western Sahara',
    ru: 'Западная Сахара',
    status: 'Disputed: mostly administered by Morocco, claimed by the Sahrawi Republic',
    feature: 'W. Sahara',
  },
  {
    en: 'Northern Cyprus',
    ru: 'Северный Кипр',
    status: 'Administered by a Turkish Cypriot government recognised only by Turkey; the UN regards it as part of Cyprus',
    owner: 'CYP',
    feature: 'N. Cyprus',
  },
  {
    en: 'Somaliland',
    ru: 'Сомалиленд',
    status: 'Declared independence in 1991; the UN regards it as part of Somalia',
    owner: 'SOM',
    feature: 'Somaliland',
  },
  { en: 'Siachen Glacier', ru: 'Ледник Сиачен', status: 'Disputed: administered by India, claimed by Pakistan', feature: 'Siachen Glacier' },

  // Too small for the map's outlines: listed on the country page only.
  { en: 'Gibraltar', ru: 'Гибралтар', status: 'British overseas territory, claimed by Spain', owner: 'GBR', at: [-5.35, 36.14] },
  { en: 'Akrotiri and Dhekelia', ru: 'Акротири и Декелия', status: 'British military base areas on Cyprus', owner: 'GBR', at: [33.3, 34.75] },
  {
    en: 'Clipperton Island',
    ru: 'Остров Клиппертон',
    status: 'French island under the direct rule of the French government',
    owner: 'FRA',
    at: [-109.22, 10.3],
  },
]

// How each relates to its country (written for the country page).
const BOT = 'Has its own elected government for local affairs; a governor appointed by the King represents the UK, which handles defence and foreign affairs.'
const ABOUT: Record<string, string> = {
  'French Guiana':
    "On the north coast of South America. Governed like any French region: its people are French citizens, it is part of the EU and uses the euro. Europe's spaceport is at Kourou.",
  Guadeloupe: 'Caribbean islands governed as a French region; part of the EU, with the euro.',
  Martinique: 'A Caribbean island governed as a French region; part of the EU, with the euro.',
  Réunion: 'An Indian Ocean island east of Madagascar, governed as a French region; part of the EU, with the euro.',
  Mayotte: 'An island of the Comoros archipelago that voted to stay French; a French department since 2011 and part of the EU. The Comoros still claims it.',
  'Saint Martin':
    'The northern half of a Caribbean island shared with Sint Maarten (Netherlands). Its own elected council runs taxes and local affairs; part of the EU, with the euro.',
  'Saint Barthélemy': 'A small Caribbean island with its own council and tax rules. It uses the euro but left the EU in 2012.',
  'Saint Pierre and Miquelon':
    "Small islands off Newfoundland, Canada: the last piece of France's old North American empire. Its own council sets taxes; it uses the euro but is not in the EU.",
  'Wallis and Futuna':
    'Pacific islands where three traditional kings still have a role, alongside an elected assembly and an administrator sent by France. Uses the CFP franc; not in the EU.',
  'French Polynesia':
    'About 120 South Pacific islands, including Tahiti. It has its own president, government and assembly for most home affairs; France keeps defence, justice and foreign policy. Uses the CFP franc.',
  'New Caledonia':
    'Pacific islands with a special status: its own government, congress and many of its own laws. Three referendums (2018–2021) chose to stay French, though pro-independence parties boycotted the last; its future status is still being negotiated.',
  'French Southern and Antarctic Lands':
    "Remote islands in the southern Indian Ocean, plus France's claim in Antarctica (Adélie Land), which the Antarctic Treaty puts on hold. No permanent population: only scientists and military staff.",
  'Clipperton Island': 'An uninhabited coral atoll in the Pacific off Mexico, run directly by the French government.',
  Jersey:
    'An island near the French coast. Not part of the UK but a Crown dependency: it has its own parliament, laws and taxes; the UK handles defence and foreign affairs.',
  Guernsey:
    'Channel Islands near France (Guernsey, Alderney, Sark). Not part of the UK but a Crown dependency, with its own parliament, laws and taxes; the UK handles defence and foreign affairs.',
  'Isle of Man':
    'An island in the Irish Sea. Not part of the UK but a Crown dependency; its parliament, Tynwald, has met for over a thousand years. The UK handles defence and foreign affairs.',
  Bermuda: `Atlantic islands settled by the English in the early 1600s. ${BOT}`,
  'Cayman Islands': `Caribbean islands and a major financial centre. ${BOT}`,
  'Turks and Caicos Islands': `Caribbean islands south-east of the Bahamas. ${BOT}`,
  'British Virgin Islands': `Caribbean islands next to the U.S. Virgin Islands; they use the US dollar. ${BOT}`,
  Anguilla: `A small Caribbean island that chose British rule over joining St Kitts and Nevis (formally separated in 1980). ${BOT}`,
  Montserrat: `A Caribbean island whose volcano buried the capital, Plymouth, in 1997; much of the island is still closed. ${BOT}`,
  'Falkland Islands':
    'South Atlantic islands, also claimed by Argentina (as the Islas Malvinas). Argentina invaded in 1982 and Britain retook them. They have their own elected government; in a 2013 referendum 99.8% voted to stay British.',
  'South Georgia and the South Sandwich Islands':
    'Remote islands near Antarctica, also claimed by Argentina. No permanent population: only scientists and officials.',
  'Saint Helena, Ascension and Tristan da Cunha': `Remote South Atlantic islands. Napoleon was exiled to Saint Helena and died there; Tristan da Cunha is one of the most remote inhabited islands on Earth. ${BOT}`,
  'Pitcairn Islands': 'Pacific islands settled in 1790 by the mutineers of HMS Bounty; only a few dozen people live there, with a small island council.',
  'Chagos Islands':
    'Indian Ocean islands with the US–UK military base on Diego Garcia. The islanders were removed in 1967–73. In 2025 the UK agreed to hand sovereignty to Mauritius while keeping the base on a long lease.',
  Gibraltar: `A rocky peninsula at the southern tip of Spain, British since 1713 and claimed by Spain. ${BOT}`,
  'Akrotiri and Dhekelia': 'Two British military bases on Cyprus, kept when Cyprus became independent in 1960. Run by the military; they use the euro.',
}
for (const t of TERRITORIES) t.about = ABOUT[t.en]

const ASSOCIATED = new Set(['Greenland', 'Faroe Islands', 'Aruba', 'Curaçao', 'Sint Maarten', 'Cook Islands', 'Niue'])
const DISPUTED = new Set(['Western Sahara', 'Northern Cyprus', 'Somaliland', 'Siachen Glacier'])
const PART = new Set(['Åland'])
for (const t of TERRITORIES)
  t.kind = DISPUTED.has(t.en) ? 'disputed' : ASSOCIATED.has(t.en) ? 'associated' : PART.has(t.en) || (t.box && t.en !== 'Tokelau') ? 'part' : 'dependency'

export const territoryByFeature = new Map(TERRITORIES.filter((t) => t.feature).map((t) => [t.feature!, t]))
