/*!
 * aigate.js — 외부 AI 서비스 이용 대장의 셈.
 * 화면(app.js)은 이 파일의 analyze·toCsv·AXES 만 쓴다. 서버·외부 요청 없음.
 *
 * 근거는 다음이다.
 *  · 「개인정보 보호법」(시행 2026. 9. 11., 법률 제21445호)
 *    제15조(수집·이용) — 목적 범위 안에서만 이용. 제3호는 공공기관이 법령상 소관 업무 수행에
 *      불가피한 경우를 근거로 둔다.
 *    제17조(제3자 제공) — 제공은 정보주체 동의 또는 수집 목적 범위 안에서. 동의 시 제공받는 자,
 *      이용 목적, 항목, 보유·이용 기간, 거부 권리를 알린다.
 *    제18조(목적 외 이용·제공 제한) — 목적 범위를 넘는 이용·제공은 제2항 각 호의 예외에 한한다.
 *      공공기관이 제2항 제2호부터 제6호까지·제8호부터 제10호까지에 따라 목적 외 이용·제공을
 *      하는 경우에는 법적 근거·목적·범위를 관보나 인터넷 홈페이지에 게재한다(제4항).
 *    제26조(업무위탁) — 위탁 시 문서로 하고, 수탁자·업무를 처리방침에 공개한다.
 *    제28조의8(국외 이전) — 제공·처리위탁·보관을 국외로 하려면 별도 동의, 법률·조약,
 *      계약 이행을 위한 위탁·보관(처리방침 공개 또는 고지), 인증, 보호수준 동등성 인정 가운데
 *      하나가 있어야 하고, 동의를 받을 때에는 이전 항목·국가·시기·방법, 이전받는 자,
 *      이용 목적과 보유 기간, 거부 방법·절차·효과를 알린다(제2항).
 *  · 개인정보보호위원회 「생성형 AI 개발·활용을 위한 개인정보 처리 안내서」(2023. 12.) —
 *    학습 목적 이용 여부를 약관에서 확인하고, 입력 단계에서 개인정보·민감정보를 최소화하며,
 *    처리방침과 이용약관에 학습 이용과 보관·삭제 조건을 밝히도록 안내한다.
 *
 * 이 도구는 대장에 적힌 사실만 센다. 그 서비스가 실제로 안전한지, 기관이 법을 지켰는지는 판단하지 않는다.
 */

export const VERSION = "1.0.0";
export const RULE_DATE = "2026-12-09";
export const MAX_AGE_DAYS = 365;   /* 승인·교육·재검토가 한 해를 넘겼는지 */

export const AXES = [
  { key: "identify", ko: "식별·목적", en: "Identity & purpose", max: 10 },
  { key: "grade", ko: "입력 등급", en: "Data grade", max: 18 },
  { key: "terms", ko: "약관·보관", en: "Terms & retention", max: 16 },
  { key: "transfer", ko: "국외 이전", en: "Overseas transfer", max: 14 },
  { key: "account", ko: "계정·권한", en: "Account & access", max: 10 },
  { key: "approval", ko: "승인·재검토", en: "Approval & review", max: 12 },
  { key: "training", ko: "교육·서약", en: "Training", max: 8 },
  { key: "record", ko: "검수·기록", en: "Review & record", max: 12 },
];

const NONE = /^(없음|없|무|미기재|미정|해당\s*없음|해당없음|미해당|비해당|no|none|n|-|—|na|n\/a|not set|not applicable)$/i;

const COLS = {
  id: ["서비스ID", "서비스번호", "이용번호", "관리번호", "id", "service id", "tool id"],
  service: ["서비스명", "도구명", "서비스", "도구", "이름", "service", "tool", "product"],
  dept: ["이용부서", "부서", "담당부서", "사용부서", "dept", "department", "team", "unit"],
  purpose: ["이용목적", "목적", "용도", "업무", "purpose", "use case"],
  grade: ["입력정보등급", "정보등급", "자료등급", "등급", "입력등급", "grade", "data grade", "sensitivity"],
  learn: ["학습이용", "학습", "모델학습", "학습여부", "training use", "training", "train", "model training"],
  retain: ["보관·삭제", "보관삭제", "보관", "삭제", "보관기간", "retention", "deletion"],
  country: ["이전국가", "국가", "이전지", "country", "transfer country"],
  basis: ["이전근거", "국외이전근거", "근거", "basis", "transfer basis"],
  account: ["계정유형", "계정", "account", "account type"],
  mfa: ["2단계인증", "이중인증", "2fa", "mfa", "two-factor"],
  approved: ["승인일", "승인일자", "승인", "approved", "approved on"],
  approver: ["승인자", "승인담당", "approver", "approved by"],
  trained: ["교육일", "교육일자", "교육", "trained on", "trained", "training date"],
  reviewer: ["검수자", "검토자", "확인자", "reviewer", "checked by"],
  log: ["사용기록", "사용로그", "기록", "usage log", "log"],
  review: ["재검토일", "재검토", "차기검토일", "next review", "review date"],
  note: ["비고", "메모", "note", "remark"],
};

const norm = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const low = (s) => norm(s).toLowerCase();
const hkey = (s) => low(s).replace(/[\s·・.\-_/()[\]{}]/g, "");

function splitLines(text) {
  return String(text || "").replace(/\r\n?/g, "\n").split("\n").filter((l) => l.trim() !== "");
}

function detectDelim(line) {
  const tabs = (line.match(/\t/g) || []).length;
  const commas = (line.match(/,/g) || []).length;
  return tabs > commas ? "\t" : ",";
}

export function parseCsvLine(line, delim) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((v) => v.trim());
}

function mapHeader(header) {
  const keys = header.map(hkey);
  const map = {};
  const used = new Set();
  for (const [field, aliases] of Object.entries(COLS)) {
    const idx = keys.findIndex((h, i) => !used.has(i) && aliases.some((a) => hkey(a) === h));
    if (idx >= 0) { map[field] = idx; used.add(idx); }
  }
  return map;
}

export function parseTable(text) {
  const lines = splitLines(text);
  if (!lines.length) return { ok: false, error: "empty" };
  const delim = detectDelim(lines[0]);
  const header = parseCsvLine(lines[0], delim);
  const map = mapHeader(header);
  if (map.id === undefined && map.service === undefined) return { ok: false, error: "header" };
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i], delim);
    if (cells.every((c) => c === "")) continue;
    const pick = (k) => (map[k] === undefined ? "" : norm(cells[map[k]]));
    rows.push({
      i: rows.length + 1,
      line: i + 1,
      id: pick("id"),
      service: pick("service"),
      dept: pick("dept"),
      purposeRaw: pick("purpose"),
      gradeRaw: pick("grade"),
      learnRaw: pick("learn"),
      retainRaw: pick("retain"),
      countryRaw: pick("country"),
      basisRaw: pick("basis"),
      accountRaw: pick("account"),
      mfaRaw: pick("mfa"),
      approvedRaw: pick("approved"),
      approverRaw: pick("approver"),
      trainedRaw: pick("trained"),
      reviewerRaw: pick("reviewer"),
      logRaw: pick("log"),
      reviewRaw: pick("review"),
      noteRaw: pick("note"),
    });
  }
  if (!rows.length) return { ok: false, error: "empty" };
  return { ok: true, header, map, rows, delim };
}

/* ── 값 해석 ─────────────────────────────────────────── */
export const GRADES = [
  { key: "public", ko: "공개", en: "Public", level: 0 },
  { key: "internal", ko: "내부", en: "Internal", level: 1 },
  { key: "personal", ko: "개인정보", en: "Personal data", level: 2 },
  { key: "sensitive", ko: "민감정보", en: "Sensitive data", level: 3 },
  { key: "unique", ko: "고유식별정보", en: "Unique identifiers", level: 4 },
  { key: "secret", ko: "비밀", en: "Classified", level: 5 },
];

export function gradeKind(raw) {
  const s = low(raw);
  if (!s || NONE.test(s)) return null;
  let level = -1;
  let key = null;
  const hit = (re, k, lv) => { if (lv > level && re.test(s)) { level = lv; key = k; } };
  hit(/공개|public|open/, "public", 0);
  hit(/내부|internal|restricted|사내/, "internal", 1);
  hit(/개인정보|personal|pii|개인자료/, "personal", 2);
  hit(/민감|sensitive|건강|의료|사상|신념/, "sensitive", 3);
  hit(/고유식별|주민등록|여권|운전면허|외국인등록|unique/, "unique", 4);
  hit(/비밀|기밀|secret|classified|confidential/, "secret", 5);
  if (level < 0) return null;
  return { key, level };
}

export function learnKind(raw) {
  const s = low(raw);
  if (!s || NONE.test(s)) return "unknown";
  if (/미사용|사용\s*안|하지\s*않|미학습|비학습|옵트\s*아웃|opt[- ]?out|not used|no training|disabled|off/.test(s)) return "none";
  if (/미확인|모름|불명|확인\s*전|unknown|unchecked|미정|tbd/.test(s)) return "unknown";
  if (/사용|학습|이용|used|trains?|yes|on/.test(s)) return "uses";
  return "unknown";
}

export function retainKind(raw) {
  const s = low(raw);
  if (!s || NONE.test(s)) return null;
  if (/없음|무기한|영구|미정|제한\s*없|unlimited|indefinite|no limit|none/.test(s)) return "none";
  if (/삭제|보관\s*기간|보관\s*후|\d+\s*(일|개월|년)|immediate|delete|retain|days?|months?|years?/.test(s)) return "clear";
  return null;
}

export function basisKind(raw) {
  const s = low(raw);
  if (!s || NONE.test(s)) return null;
  if (/동의|consent/.test(s)) return "consent";
  if (/계약|공개|고지|처리방침|contract|notic|policy/.test(s)) return "contract";
  if (/인증|동등|적정성|isms|certif|adequacy/.test(s)) return "cert";
  if (/법률|법령|조약|협정|law|statute|treaty/.test(s)) return "law";
  return "other";
}

export function countryKind(raw) {
  const s = low(raw);
  if (!s || NONE.test(s)) return null;
  if (/국내|대한민국|한국|없음|domestic|korea|none|local/.test(s)) return null;
  return norm(raw);
}

export function accountKind(raw) {
  const s = low(raw);
  if (!s || NONE.test(s)) return null;
  if (/개인|personal|private/.test(s)) return "personal";
  if (/기관|법인|업무|조직|org|corp|business|enterprise|team/.test(s)) return "org";
  return null;
}

export function yesNo(raw) {
  const s = low(raw);
  if (!s) return null;
  if (/^\s*(no|n|not set|false|off)\s*$/i.test(s) || /아니|미설정|미적용|없/.test(s) || /\bno\b|not set|not applied/.test(s)) return false;
  if (NONE.test(s)) return null;
  if (/예|설정|적용|있|yes|set|on|y/.test(s)) return true;
  return null;
}

export function hasText(raw) {
  const s = norm(raw);
  return !!s && !NONE.test(low(s));
}

export function parseDate(raw) {
  const s = norm(raw).replace(/\([^)]*\)/g, "").trim();
  if (!s || NONE.test(low(s))) return null;
  let m = s.match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
  if (!m) m = s.match(/(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일?/);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d, 12));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt;
}

export function parseAsOf(v) {
  if (v instanceof Date) return v;
  const d = parseDate(v);
  return d || parseDate(RULE_DATE);
}

const DAY = 86400000;
export function daysBetween(a, b) {
  if (!a || !b) return null;
  return Math.round((b.getTime() - a.getTime()) / DAY);
}

/* ── 행의 성격 ───────────────────────────────────────── */
export function classify(row, asOf) {
  const grade = gradeKind(row.gradeRaw);
  const learn = learnKind(row.learnRaw);
  const retain = retainKind(row.retainRaw);
  const country = countryKind(row.countryRaw);
  const basis = basisKind(row.basisRaw);
  const account = accountKind(row.accountRaw);
  const mfa = yesNo(row.mfaRaw);
  const approved = parseDate(row.approvedRaw);
  const trained = parseDate(row.trainedRaw);
  const review = parseDate(row.reviewRaw);
  const now = asOf || parseAsOf();
  const level = grade ? grade.level : null;
  const withPersonal = level !== null && level >= 2;
  return {
    grade, learn, retain, country, basis, account, mfa, approved, trained, review, level, withPersonal,
    gradeMissing: grade === null,
    gradeForbidden: level !== null && level >= 3,
    learns: learn === "uses",
    learnUnknown: learn === "unknown",
    retainBad: retain !== "clear",
    transferMissing: withPersonal && country !== null && basis === null,
    transferUnknown: withPersonal && country !== null && basis === "other",
    accountBad: account !== "org",
    mfaBad: account === "org" && mfa !== true,
    approvalMissing: !approved || !hasText(row.approverRaw),
    trainingBad: withPersonal && (!trained || (daysBetween(trained, now) !== null && daysBetween(trained, now) > MAX_AGE_DAYS)),
    reviewBad: !review || (daysBetween(review, now) !== null && daysBetween(review, now) > MAX_AGE_DAYS),
    reviewerMissing: !hasText(row.reviewerRaw),
    logMissing: !hasText(row.logRaw),
  };
}

/* ── 점수 ─────────────────────────────────────────────── */
const round1 = (v) => Math.round(v * 10) / 10;

export function gradeOf(score) {
  if (score >= 95) return "A+";
  if (score >= 85) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  return "D";
}

export function bandOf(score) {
  if (score >= 90) return "ready";
  if (score >= 70) return "partial";
  return "poor";
}

export function analyze(text, opts = {}) {
  const table = parseTable(text);
  if (!table.ok) return { ok: false, error: table.error };
  const asOf = parseAsOf(opts.asOf);
  const rows = table.rows;
  const findings = [];
  const add = (code, severity, row, data = {}) => {
    let f = findings.find((x) => x.code === code);
    if (!f) {
      f = { code, severity, rows: [], data: {} };
      findings.push(f);
    }
    if (row != null && !f.rows.includes(row)) f.rows.push(row);
    for (const [k, v] of Object.entries(data)) {
      if (Array.isArray(v)) f.data[k] = [...new Set([...(f.data[k] || []), ...v])];
      else if (typeof v === "number") f.data[k] = (f.data[k] || 0) + v;
      else if (f.data[k] === undefined) f.data[k] = v;
    }
    const rank = { high: 3, med: 2, low: 1 };
    if (rank[severity] > rank[f.severity]) f.severity = severity;
  };

  const flags = Object.fromEntries(AXES.map((a) => [a.key, new Set()]));
  const applicable = Object.fromEntries(AXES.map((a) => [a.key, 0]));
  const flag = (axis, row) => flags[axis].add(row);

  for (const r of rows) {
    const c = classify(r, asOf);

    /* 1 — 식별·목적 */
    applicable.identify++;
    if (!r.id) { flag("identify", r.i); add("id_missing", "low", r.i); }
    if (!r.service) { flag("identify", r.i); add("service_missing", "low", r.i); }
    if (!r.dept) { flag("identify", r.i); add("dept_missing", "low", r.i); }
    if (!hasText(r.purposeRaw)) { flag("identify", r.i); add("purpose_missing", "med", r.i); }

    /* 2 — 입력 등급 */
    applicable.grade++;
    if (c.gradeMissing) { flag("grade", r.i); add("grade_missing", "high", r.i); }
    else if (c.gradeForbidden) { flag("grade", r.i); add("grade_forbidden", "high", r.i, { sample: r.gradeRaw }); }

    /* 3 — 약관·보관 */
    applicable.terms++;
    if (c.learns) {
      flag("terms", r.i);
      add("learn_uses", c.withPersonal ? "high" : "med", r.i);
    } else if (c.learnUnknown) {
      flag("terms", r.i);
      add("learn_unknown", "high", r.i);
    }
    if (c.retain === null) { flag("terms", r.i); add("retain_blank", "med", r.i); }
    else if (c.retain === "none") { flag("terms", r.i); add("retain_none", "med", r.i, { sample: r.retainRaw }); }

    /* 4 — 국외 이전: 개인정보를 넣는 서비스에만 묻는다 */
    if (c.withPersonal) {
      applicable.transfer++;
      if (c.country && c.basis === null) { flag("transfer", r.i); add("transfer_unbased", "high", r.i, { sample: c.country }); }
      else if (c.country && c.basis === "other") { flag("transfer", r.i); add("transfer_unclear", "med", r.i, { sample: r.basisRaw }); }
    }

    /* 5 — 계정·권한 */
    applicable.account++;
    if (c.accountBad) { flag("account", r.i); add("account_personal", "high", r.i, { sample: r.accountRaw || "—" }); }
    if (c.account === "org" && c.mfa !== true) { flag("account", r.i); add("mfa_missing", "med", r.i); }

    /* 6 — 승인·재검토 */
    applicable.approval++;
    if (!c.approved) { flag("approval", r.i); add("approval_missing", "med", r.i); }
    else if (!hasText(r.approverRaw)) { flag("approval", r.i); add("approver_missing", "med", r.i); }
    if (!c.review) { flag("approval", r.i); add("review_missing", "med", r.i); }
    else if (daysBetween(c.review, asOf) !== null && daysBetween(c.review, asOf) > MAX_AGE_DAYS) {
      flag("approval", r.i);
      add("review_stale", "low", r.i, { daysList: [daysBetween(c.review, asOf)] });
    }

    /* 7 — 교육·서약: 개인정보를 넣는 서비스에만 묻는다 */
    if (c.withPersonal) {
      applicable.training++;
      if (!c.trained) { flag("training", r.i); add("training_missing", "med", r.i); }
      else if (daysBetween(c.trained, asOf) !== null && daysBetween(c.trained, asOf) > MAX_AGE_DAYS) {
        flag("training", r.i);
        add("training_stale", "low", r.i, { daysList: [daysBetween(c.trained, asOf)] });
      }
    }

    /* 8 — 검수·기록 */
    applicable.record++;
    if (c.reviewerMissing) { flag("record", r.i); add("reviewer_missing", "med", r.i); }
    if (c.logMissing) { flag("record", r.i); add("usage_log_missing", "med", r.i); }
  }

  /* 같은 서비스가 같은 부서에 두 줄 — 한 줄로 합칠지, 실제로 둘인지 */
  const byService = new Map();
  for (const r of rows) {
    if (!hasText(r.service)) continue;
    const key = `${low(r.service).replace(/\s*\(.*?\)\s*/g, "")}|${low(r.dept)}`;
    if (!key) continue;
    if (!byService.has(key)) byService.set(key, []);
    byService.get(key).push(r.i);
  }
  for (const [, list] of byService) {
    if (list.length > 1) for (const i of list) { flag("identify", i); add("dup_service", "low", i); }
  }

  const axes = {};
  for (const a of AXES) {
    const den = applicable[a.key];
    const ratio = den > 0 ? Math.min(1, flags[a.key].size / den) : 0;
    axes[a.key] = round1(a.max * (1 - ratio));
  }
  const score = round1(AXES.reduce((s, a) => s + axes[a.key], 0));

  /* 행별 점수 */
  const rowScore = [];
  for (const r of rows) {
    const c = classify(r, asOf);
    let lost = 0;
    if (!r.id) lost += 2;
    if (!r.service) lost += 2;
    if (!r.dept) lost += 1;
    if (!hasText(r.purposeRaw)) lost += 4;
    if (c.gradeMissing) lost += 14;
    else if (c.gradeForbidden) lost += 12;
    if (c.learns) lost += c.withPersonal ? 9 : 5;
    else if (c.learnUnknown) lost += 8;
    if (c.retain === null) lost += 4;
    else if (c.retain === "none") lost += 5;
    if (c.withPersonal) {
      if (c.country && c.basis === null) lost += 11;
      else if (c.country && c.basis === "other") lost += 5;
      if (!c.trained) lost += 5;
      else if (daysBetween(c.trained, asOf) !== null && daysBetween(c.trained, asOf) > MAX_AGE_DAYS) lost += 2;
    }
    if (c.accountBad) lost += 7;
    if (c.account === "org" && c.mfa !== true) lost += 3;
    if (!c.approved) lost += 4;
    else if (!hasText(r.approverRaw)) lost += 3;
    if (!c.review) lost += 4;
    else if (daysBetween(c.review, asOf) !== null && daysBetween(c.review, asOf) > MAX_AGE_DAYS) lost += 1;
    if (c.reviewerMissing) lost += 4;
    if (c.logMissing) lost += 4;

    rowScore.push({
      i: r.i,
      title: r.service ? `${r.service}${r.dept ? ` · ${r.dept}` : ""}` : (r.id || `#${r.i}`),
      score: Math.max(0, round1(100 - lost)),
      lost: round1(lost),
      risky: c.gradeMissing || c.gradeForbidden || c.learns || c.learnUnknown,
      basis: (c.withPersonal && c.country && (c.basis === null || c.basis === "other")) || !c.approved || c.reviewBad,
      record: c.reviewerMissing || c.logMissing || c.trainingBad,
    });
  }

  const counts = { high: 0, med: 0, low: 0 };
  for (const f of findings) counts[f.severity]++;

  const classes = rows.map((r) => classify(r, asOf));
  const stats = {
    rows: rows.length,
    withPersonal: classes.filter((c) => c.withPersonal).length,
    gradeMissing: classes.filter((c) => c.gradeMissing).length,
    learnUses: classes.filter((c) => c.learns).length,
    learnUnknown: classes.filter((c) => c.learnUnknown).length,
    transferUnbased: classes.filter((c) => c.transferMissing).length,
    accountPersonal: classes.filter((c) => c.accountBad).length,
    unapproved: classes.filter((c) => !c.approved).length,
    noReview: classes.filter((c) => !c.review).length,
    findings: findings.length,
    highCount: counts.high,
    medCount: counts.med,
    lowCount: counts.low,
    worst: rowScore.slice().sort((x, y) => x.score - y.score)[0] || null,
    avgRow: round1(rowScore.reduce((s, x) => s + x.score, 0) / Math.max(1, rowScore.length)),
  };

  const order = { high: 0, med: 1, low: 2 };
  findings.sort((a, b) => order[a.severity] - order[b.severity]);

  return {
    ok: true, score, grade: gradeOf(score), band: bandOf(score), axes, findings,
    rows, rowScore, stats, asOf: asOf.toISOString().slice(0, 10), ruleDate: RULE_DATE, version: VERSION,
  };
}

export function rowVerdict(row, opts = {}) {
  const c = classify(row, opts.asOf ? parseAsOf(opts.asOf) : parseAsOf());
  if (c.gradeForbidden || c.gradeMissing) return "grade";
  if (c.learns || c.learnUnknown) return "terms";
  if (c.withPersonal && c.country && (c.basis === null || c.basis === "other")) return "transfer";
  if (c.accountBad) return "account";
  if (!c.approved || !c.review || c.reviewBad) return "approval";
  if (c.reviewerMissing || c.logMissing || c.trainingBad) return "record";
  return "clear";
}

export function toCsv(r, lang = "ko") {
  const en = lang === "en";
  const head = en
    ? ["Row", "Service ID", "Service", "Department", "Purpose", "Data grade", "Training use", "Retention", "Transfer country", "Transfer basis", "Account", "2FA", "Approved on", "Approver", "Trained on", "Reviewer", "Usage log", "Next review", "Note", "Verdict", "Row score"]
    : ["행", "서비스ID", "서비스명", "이용부서", "이용목적", "입력정보등급", "학습이용", "보관·삭제", "이전국가", "이전근거", "계정유형", "2단계인증", "승인일", "승인자", "교육일", "검수자", "사용기록", "재검토일", "비고", "판정", "행 점수"];
  const vmap = en
    ? { grade: "data grade", terms: "terms risk", transfer: "transfer basis", account: "account risk", approval: "no approval", record: "record thin", clear: "clear" }
    : { grade: "등급 문제", terms: "약관 위험", transfer: "이전 근거", account: "계정 위험", approval: "승인·검토 미비", record: "기록 미비", clear: "정상" };
  const lines = [head.join(",")];
  for (const row of r.rows) {
    const rs = r.rowScore.find((x) => x.i === row.i) || { score: 0 };
    const cells = [
      String(row.i), row.id, row.service, row.dept, row.purposeRaw, row.gradeRaw, row.learnRaw, row.retainRaw,
      row.countryRaw, row.basisRaw, row.accountRaw, row.mfaRaw, row.approvedRaw, row.approverRaw,
      row.trainedRaw, row.reviewerRaw, row.logRaw, row.reviewRaw, row.noteRaw,
      vmap[rowVerdict(row, { asOf: r.asOf })] || "", rs.score.toFixed(1),
    ];
    lines.push(cells.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : String(c))).join(","));
  }
  return lines.join("\n") + "\n";
}
