// Optional learner profile, asked for by the coordinator for the project's
// reporting to the Erasmus+ programme (December 2026): country of residence,
// age group, employment status and sector.
//
// Every field is optional and offers 'Prefer not to say'. Answers are stored
// as the short codes below, never as free text: the analytics export only
// ever shows counts per answer, and a closed list keeps those counts clean
// and keeps anything identifying out of them.
//
// firestore.rules accepts exactly these values (ageGroup, employmentStatus,
// sector) and any two-letter code for country. Change both together;
// tests/firestore.rules.test.mjs saves every value listed here.

export const PREFER_NOT = 'prefer_not';
export const OTHER = 'other';

// ISO 3166-1 alpha-2 codes with their English short names, as published in
// the Unicode CLDR (v48). Generated once and checked to hold the 249 codes
// ISO lists; sorted by name.
export const COUNTRIES = [
  ['AF', 'Afghanistan'], ['AX', 'Åland Islands'], ['AL', 'Albania'],
  ['DZ', 'Algeria'], ['AS', 'American Samoa'], ['AD', 'Andorra'],
  ['AO', 'Angola'], ['AI', 'Anguilla'], ['AQ', 'Antarctica'],
  ['AG', 'Antigua & Barbuda'], ['AR', 'Argentina'], ['AM', 'Armenia'],
  ['AW', 'Aruba'], ['AU', 'Australia'], ['AT', 'Austria'],
  ['AZ', 'Azerbaijan'], ['BS', 'Bahamas'], ['BH', 'Bahrain'],
  ['BD', 'Bangladesh'], ['BB', 'Barbados'], ['BY', 'Belarus'],
  ['BE', 'Belgium'], ['BZ', 'Belize'], ['BJ', 'Benin'],
  ['BM', 'Bermuda'], ['BT', 'Bhutan'], ['BO', 'Bolivia'],
  ['BA', 'Bosnia & Herzegovina'], ['BW', 'Botswana'], ['BV', 'Bouvet Island'],
  ['BR', 'Brazil'], ['IO', 'British Indian Ocean Territory'], ['VG', 'British Virgin Islands'],
  ['BN', 'Brunei'], ['BG', 'Bulgaria'], ['BF', 'Burkina Faso'],
  ['BI', 'Burundi'], ['KH', 'Cambodia'], ['CM', 'Cameroon'],
  ['CA', 'Canada'], ['CV', 'Cape Verde'], ['BQ', 'Caribbean Netherlands'],
  ['KY', 'Cayman Islands'], ['CF', 'Central African Republic'], ['TD', 'Chad'],
  ['CL', 'Chile'], ['CN', 'China'], ['CX', 'Christmas Island'],
  ['CC', 'Cocos (Keeling) Islands'], ['CO', 'Colombia'], ['KM', 'Comoros'],
  ['CG', 'Congo - Brazzaville'], ['CD', 'Congo - Kinshasa'], ['CK', 'Cook Islands'],
  ['CR', 'Costa Rica'], ['CI', 'Côte d’Ivoire'], ['HR', 'Croatia'],
  ['CU', 'Cuba'], ['CW', 'Curaçao'], ['CY', 'Cyprus'],
  ['CZ', 'Czechia'], ['DK', 'Denmark'], ['DJ', 'Djibouti'],
  ['DM', 'Dominica'], ['DO', 'Dominican Republic'], ['EC', 'Ecuador'],
  ['EG', 'Egypt'], ['SV', 'El Salvador'], ['GQ', 'Equatorial Guinea'],
  ['ER', 'Eritrea'], ['EE', 'Estonia'], ['SZ', 'Eswatini'],
  ['ET', 'Ethiopia'], ['FK', 'Falkland Islands'], ['FO', 'Faroe Islands'],
  ['FJ', 'Fiji'], ['FI', 'Finland'], ['FR', 'France'],
  ['GF', 'French Guiana'], ['PF', 'French Polynesia'], ['TF', 'French Southern Territories'],
  ['GA', 'Gabon'], ['GM', 'Gambia'], ['GE', 'Georgia'],
  ['DE', 'Germany'], ['GH', 'Ghana'], ['GI', 'Gibraltar'],
  ['GR', 'Greece'], ['GL', 'Greenland'], ['GD', 'Grenada'],
  ['GP', 'Guadeloupe'], ['GU', 'Guam'], ['GT', 'Guatemala'],
  ['GG', 'Guernsey'], ['GN', 'Guinea'], ['GW', 'Guinea-Bissau'],
  ['GY', 'Guyana'], ['HT', 'Haiti'], ['HM', 'Heard & McDonald Islands'],
  ['HN', 'Honduras'], ['HK', 'Hong Kong SAR China'], ['HU', 'Hungary'],
  ['IS', 'Iceland'], ['IN', 'India'], ['ID', 'Indonesia'],
  ['IR', 'Iran'], ['IQ', 'Iraq'], ['IE', 'Ireland'],
  ['IM', 'Isle of Man'], ['IL', 'Israel'], ['IT', 'Italy'],
  ['JM', 'Jamaica'], ['JP', 'Japan'], ['JE', 'Jersey'],
  ['JO', 'Jordan'], ['KZ', 'Kazakhstan'], ['KE', 'Kenya'],
  ['KI', 'Kiribati'], ['KW', 'Kuwait'], ['KG', 'Kyrgyzstan'],
  ['LA', 'Laos'], ['LV', 'Latvia'], ['LB', 'Lebanon'],
  ['LS', 'Lesotho'], ['LR', 'Liberia'], ['LY', 'Libya'],
  ['LI', 'Liechtenstein'], ['LT', 'Lithuania'], ['LU', 'Luxembourg'],
  ['MO', 'Macao SAR China'], ['MG', 'Madagascar'], ['MW', 'Malawi'],
  ['MY', 'Malaysia'], ['MV', 'Maldives'], ['ML', 'Mali'],
  ['MT', 'Malta'], ['MH', 'Marshall Islands'], ['MQ', 'Martinique'],
  ['MR', 'Mauritania'], ['MU', 'Mauritius'], ['YT', 'Mayotte'],
  ['MX', 'Mexico'], ['FM', 'Micronesia'], ['MD', 'Moldova'],
  ['MC', 'Monaco'], ['MN', 'Mongolia'], ['ME', 'Montenegro'],
  ['MS', 'Montserrat'], ['MA', 'Morocco'], ['MZ', 'Mozambique'],
  ['MM', 'Myanmar (Burma)'], ['NA', 'Namibia'], ['NR', 'Nauru'],
  ['NP', 'Nepal'], ['NL', 'Netherlands'], ['NC', 'New Caledonia'],
  ['NZ', 'New Zealand'], ['NI', 'Nicaragua'], ['NE', 'Niger'],
  ['NG', 'Nigeria'], ['NU', 'Niue'], ['NF', 'Norfolk Island'],
  ['KP', 'North Korea'], ['MK', 'North Macedonia'], ['MP', 'Northern Mariana Islands'],
  ['NO', 'Norway'], ['OM', 'Oman'], ['PK', 'Pakistan'],
  ['PW', 'Palau'], ['PS', 'Palestinian Territories'], ['PA', 'Panama'],
  ['PG', 'Papua New Guinea'], ['PY', 'Paraguay'], ['PE', 'Peru'],
  ['PH', 'Philippines'], ['PN', 'Pitcairn Islands'], ['PL', 'Poland'],
  ['PT', 'Portugal'], ['PR', 'Puerto Rico'], ['QA', 'Qatar'],
  ['RE', 'Réunion'], ['RO', 'Romania'], ['RU', 'Russia'],
  ['RW', 'Rwanda'], ['WS', 'Samoa'], ['SM', 'San Marino'],
  ['ST', 'São Tomé & Príncipe'], ['SA', 'Saudi Arabia'], ['SN', 'Senegal'],
  ['RS', 'Serbia'], ['SC', 'Seychelles'], ['SL', 'Sierra Leone'],
  ['SG', 'Singapore'], ['SX', 'Sint Maarten'], ['SK', 'Slovakia'],
  ['SI', 'Slovenia'], ['SB', 'Solomon Islands'], ['SO', 'Somalia'],
  ['ZA', 'South Africa'], ['GS', 'South Georgia & South Sandwich Islands'], ['KR', 'South Korea'],
  ['SS', 'South Sudan'], ['ES', 'Spain'], ['LK', 'Sri Lanka'],
  ['BL', 'St. Barthélemy'], ['SH', 'St. Helena'], ['KN', 'St. Kitts & Nevis'],
  ['LC', 'St. Lucia'], ['MF', 'St. Martin'], ['PM', 'St. Pierre & Miquelon'],
  ['VC', 'St. Vincent & Grenadines'], ['SD', 'Sudan'], ['SR', 'Suriname'],
  ['SJ', 'Svalbard & Jan Mayen'], ['SE', 'Sweden'], ['CH', 'Switzerland'],
  ['SY', 'Syria'], ['TW', 'Taiwan'], ['TJ', 'Tajikistan'],
  ['TZ', 'Tanzania'], ['TH', 'Thailand'], ['TL', 'Timor-Leste'],
  ['TG', 'Togo'], ['TK', 'Tokelau'], ['TO', 'Tonga'],
  ['TT', 'Trinidad & Tobago'], ['TN', 'Tunisia'], ['TR', 'Türkiye'],
  ['TM', 'Turkmenistan'], ['TC', 'Turks & Caicos Islands'], ['TV', 'Tuvalu'],
  ['UM', 'U.S. Outlying Islands'], ['VI', 'U.S. Virgin Islands'], ['UG', 'Uganda'],
  ['UA', 'Ukraine'], ['AE', 'United Arab Emirates'], ['GB', 'United Kingdom'],
  ['US', 'United States'], ['UY', 'Uruguay'], ['UZ', 'Uzbekistan'],
  ['VU', 'Vanuatu'], ['VA', 'Vatican City'], ['VE', 'Venezuela'],
  ['VN', 'Vietnam'], ['WF', 'Wallis & Futuna'], ['EH', 'Western Sahara'],
  ['YE', 'Yemen'], ['ZM', 'Zambia'], ['ZW', 'Zimbabwe'],
];

export const AGE_GROUPS = [
  { value: 'under_18', label: 'Under 18' },
  { value: '18_24', label: '18–24' },
  { value: '25_34', label: '25–34' },
  { value: '35_44', label: '35–44' },
  { value: '45_54', label: '45–54' },
  { value: '55_64', label: '55–64' },
  { value: '65_plus', label: '65+' }
];

export const EMPLOYMENT_STATUSES = [
  { value: 'student', label: 'Student' },
  { value: 'employed', label: 'Employed' },
  { value: 'self_employed', label: 'Self-employed / freelancer' },
  { value: 'business_owner', label: 'Business owner' },
  { value: 'unemployed', label: 'Unemployed' },
  { value: 'retired', label: 'Retired' },
  { value: OTHER, label: 'Other' }
];

export const SECTORS = [
  { value: 'agriculture', label: 'Agriculture, forestry and fishing' },
  { value: 'manufacturing', label: 'Manufacturing and industry' },
  { value: 'energy_waste', label: 'Energy, water and waste management' },
  { value: 'construction', label: 'Construction and real estate' },
  { value: 'trade', label: 'Wholesale and retail trade' },
  { value: 'transport', label: 'Transport and logistics' },
  { value: 'tourism', label: 'Tourism, hospitality and food services' },
  { value: 'ict', label: 'Information and communication technology' },
  { value: 'finance', label: 'Finance and insurance' },
  { value: 'professional', label: 'Professional, scientific and technical services' },
  { value: 'public', label: 'Public administration' },
  { value: 'education', label: 'Education and training' },
  { value: 'health', label: 'Health and social care' },
  { value: 'culture', label: 'Arts, culture and creative industries' },
  { value: 'nonprofit', label: 'Non-profit organisations and civil society' },
  { value: OTHER, label: 'Other' }
];

const preferNot = { value: PREFER_NOT, label: 'Prefer not to say' };

// The four questions, in the order they are asked.
export const PROFILE_FIELDS = [
  {
    key: 'country',
    label: 'Country of residence',
    options: [
      ...COUNTRIES.map(([value, label]) => ({ value, label })),
      { value: OTHER, label: 'Other / not listed' },
      preferNot
    ]
  },
  { key: 'ageGroup', label: 'Age group', options: [...AGE_GROUPS, preferNot] },
  { key: 'employmentStatus', label: 'Employment status', options: [...EMPLOYMENT_STATUSES, preferNot] },
  { key: 'sector', label: 'Professional or business sector', options: [...SECTORS, preferNot] }
];

export const PROFILE_KEYS = PROFILE_FIELDS.map((f) => f.key);

const allowed = Object.fromEntries(
  PROFILE_FIELDS.map((f) => [f.key, new Set(f.options.map((o) => o.value))])
);

/**
 * Keep only known questions with known answers; drop unanswered ones.
 * Whatever the form state holds, only listed codes can reach Firestore.
 */
export function cleanProfile(values = {}) {
  const out = {};
  for (const key of PROFILE_KEYS) {
    const v = values[key];
    if (typeof v === 'string' && allowed[key].has(v)) out[key] = v;
  }
  return out;
}

/** Display label for a stored answer, e.g. ('country', 'GR') → 'Greece'. */
export function profileLabel(key, value) {
  const field = PROFILE_FIELDS.find((f) => f.key === key);
  return field?.options.find((o) => o.value === value)?.label ?? null;
}

/** True when the learner has answered at least one question. */
export function hasProfileAnswers(doc) {
  return PROFILE_KEYS.some((k) => typeof doc?.[k] === 'string' && doc[k] !== '');
}
