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
  /** Filled in below. */
  kind?: TerritoryKind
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
  { en: 'Saint Helena', ru: 'Остров Святой Елены', status: UK_BOT, owner: 'GBR', feature: 'Saint Helena' },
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
]

const ASSOCIATED = new Set(['Greenland', 'Faroe Islands', 'Aruba', 'Curaçao', 'Sint Maarten', 'Cook Islands', 'Niue'])
const DISPUTED = new Set(['Western Sahara', 'Northern Cyprus', 'Somaliland', 'Siachen Glacier'])
const PART = new Set(['Åland'])
for (const t of TERRITORIES)
  t.kind = DISPUTED.has(t.en) ? 'disputed' : ASSOCIATED.has(t.en) ? 'associated' : PART.has(t.en) || (t.box && t.en !== 'Tokelau') ? 'part' : 'dependency'

export const territoryByFeature = new Map(TERRITORIES.filter((t) => t.feature).map((t) => [t.feature!, t]))
