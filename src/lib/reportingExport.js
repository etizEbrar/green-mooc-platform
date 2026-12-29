// Aggregated learner statistics for the consortium's final reporting
// (coordinator's request, December 2026), as an Excel workbook or a CSV file.
//
// Counts only. No name, email address, uid or certificate code enters these
// tables: every row is a group (a country, an age band…) and how many
// learners fall in it. Each breakdown looks at one question at a time and is
// never crossed with another, so answers cannot be combined to single out a
// learner in a small group.

import { PROFILE_FIELDS, profileLabel } from '../data/profileOptions.js';
import { totalUnitsCount } from '../data/courseData.js';
import { CERTIFICATE_THRESHOLD_PERCENT } from './certificate.js';
import { buildXlsx } from './xlsx.js';

const NOT_ANSWERED = 'Not answered';
const LAST_IN_LIST = new Set(['other', 'prefer_not']);

const SHEET_NAMES = {
  country: 'By country',
  ageGroup: 'By age group',
  employmentStatus: 'By employment status',
  sector: 'By sector'
};

/**
 * @param {object} data      raw documents: users (id = uid), progress, certificates;
 *                           progress and certificates carry `uid`, or `ownerUid`
 *                           taken from their path
 * @param {object} summary   buildSummary(data), for the module and unit sheets
 * @returns {{ summary: Array, breakdowns: Array<{key, title, header, rows}>, sheets: Array }}
 */
export function buildReport({ users, progress, certificates }, summary, now = new Date()) {
  const uidOf = (d) => d.uid || d.ownerUid;
  const registered = new Set(users.map((u) => u.id));

  const started = new Set(progress.map(uidOf).filter((uid) => registered.has(uid)));
  const completions = new Map();
  for (const p of progress) {
    const uid = uidOf(p);
    if (p.completed && registered.has(uid)) completions.set(uid, (completions.get(uid) || 0) + 1);
  }
  const requiredUnits = Math.ceil((CERTIFICATE_THRESHOLD_PERCENT / 100) * totalUnitsCount);
  const completedOne = new Set(completions.keys());
  const pastThreshold = new Set([...completions].filter(([, n]) => n >= requiredUnits).map(([uid]) => uid));
  const certified = new Set(certificates.map(uidOf).filter((uid) => registered.has(uid)));
  const answeredAny = users.filter((u) => PROFILE_FIELDS.some((f) => profileLabel(f.key, u[f.key]))).length;

  const thresholdLabel = `Completed ${CERTIFICATE_THRESHOLD_PERCENT}%+ of units`;
  const header = ['Group', 'Registered learners', 'Started learning', thresholdLabel, 'Certificates issued'];

  const breakdowns = PROFILE_FIELDS.map((field) => {
    const counts = new Map();
    for (const u of users) {
      // An answer outside the list (should not happen: firestore.rules only
      // accept listed codes) is counted as not answered rather than printed.
      const value = profileLabel(field.key, u[field.key]) ? u[field.key] : '';
      const row = counts.get(value) || { registered: 0, started: 0, past: 0, certified: 0 };
      row.registered += 1;
      if (started.has(u.id)) row.started += 1;
      if (pastThreshold.has(u.id)) row.past += 1;
      if (certified.has(u.id)) row.certified += 1;
      counts.set(value, row);
    }

    // Short lists keep every option, zeros included, so reports always have
    // the same rows. Countries list only those with learners, largest first.
    let values;
    if (field.key === 'country') {
      values = [...counts.keys()]
        .filter((v) => v && !LAST_IN_LIST.has(v))
        .sort((a, b) => counts.get(b).registered - counts.get(a).registered
          || profileLabel('country', a).localeCompare(profileLabel('country', b), 'en'));
      values.push(...['other', 'prefer_not'].filter((v) => counts.has(v)));
    } else {
      values = field.options.map((o) => o.value);
    }
    values.push('');

    const empty = { registered: 0, started: 0, past: 0, certified: 0 };
    const rows = values.map((v) => {
      const c = counts.get(v) || empty;
      return [v ? profileLabel(field.key, v) : NOT_ANSWERED, c.registered, c.started, c.past, c.certified];
    });
    rows.push(['Total', users.length, started.size, pastThreshold.size, certified.size]);
    return { key: field.key, title: field.label, header, rows };
  });

  const summaryRows = [
    ['Registered learners', users.length],
    ['Started learning (submitted at least one activity)', started.size],
    ['Completed at least one unit', completedOne.size],
    [`Completed ${CERTIFICATE_THRESHOLD_PERCENT}% or more of the ${totalUnitsCount} units`, pastThreshold.size],
    ['Certificates issued', certified.size],
    ['Answered at least one profile question', answeredAny],
    ['Exported (UTC)', now.toISOString().slice(0, 16).replace('T', ' ')],
    ['Contents', 'Aggregated counts only — no names, email addresses or other personal data']
  ];

  const hours = (s) => Math.round((s / 3600) * 10) / 10;
  const sheets = [
    { name: 'Summary', rows: [['Figure', 'Value'], ...summaryRows], widths: [58, 24] },
    ...breakdowns.map((b) => ({
      name: SHEET_NAMES[b.key],
      rows: [b.header, ...b.rows],
      widths: [36, 20, 18, 26, 20]
    })),
    {
      name: 'By module',
      rows: [
        ['Module', 'Units', 'Unit completions', 'Learners reached', 'Time spent (hours)', 'Average quiz score (%)'],
        ...summary.byModule.map((m) => [m.title, m.unitCount, m.completions, m.learners, hours(m.seconds), m.avgScore])
      ],
      widths: [52, 8, 18, 18, 20, 22]
    },
    {
      name: 'By unit',
      rows: [
        ['Unit', 'Title', 'Learners', 'Visits', 'Completions', 'Activity attempts', 'Video plays',
          'Material opens', 'Time spent (hours)', 'Average quiz score (%)'],
        ...summary.byUnit.map((u) => [u.number, u.title, u.learners, u.visits, u.completions,
          u.activityAttempts, u.videoPlays, u.materialOpens, hours(u.seconds), u.avgScore])
      ],
      widths: [8, 52, 10, 10, 12, 17, 12, 15, 18, 22]
    }
  ];

  return { summary: summaryRows, breakdowns, sheets };
}

export function reportXlsx(report, now = new Date()) {
  return buildXlsx(report.sheets, now);
}

/**
 * The same figures as one CSV table: a "Breakdown" column says which question
 * each row belongs to. Starts with a byte-order mark so Excel reads UTF-8
 * (Türkiye, Côte d’Ivoire…) correctly.
 */
export function reportCsv(report) {
  const lines = [['Breakdown', ...report.breakdowns[0].header]];
  for (const [label, value] of report.summary) lines.push(['Summary', label, value]);
  for (const b of report.breakdowns) for (const row of b.rows) lines.push([b.title, ...row]);
  return `\uFEFF${lines.map((cells) => cells.map(csvCell).join(',')).join('\r\n')}\r\n`;
}

export function csvCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return String(value);
  let s = String(value);
  // A cell starting with one of these is run as a formula by spreadsheet
  // programs. Every label here comes from a fixed list, but the export should
  // stay safe even if that changes.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
