/*!
 * luxline.js — 전시관 보존환경 대장의 셈.
 * 화면(app.js)은 이 파일의 analyze·toCsv·AXES 만 쓴다. 서버·외부 요청 없음.
 *
 * 근거는 다음이다.
 *  · 「공공기록물 관리에 관한 법률 시행령」 제60조 제1항 및 [별표 6] 「기록물관리기관의
 *    보존시설·장비 및 환경기준」 — 보존환경 가운데 온도 20±2℃, 습도 50±5%, 공기질
 *    (미세먼지 PM-10 50㎍/㎥, 이산화황 0.05ppm 이하, 산화질소 0.05ppm 이하,
 *    포름알데히드 120㎍/㎥, 휘발성유기화합물 400㎍/㎥), 조명은 보존서고 100~300럭스
 *    (자외선 차단등 설치), 전시관 50~200럭스(전시관을 운영하는 경우 원본전시 기준).
 *    같은 조 제2항은 기록물관리기관의 장이 이 기준의 준수 여부를 매년 5월 31일까지
 *    중앙기록물관리기관의 장에게 통보하도록 한다.
 *  · CIE 157:2004 「Control of damage to museum objects by optical radiation」 —
 *    재질을 빛 민감도로 네 무리에 나누고, 무리마다 최대 조도와 연간 적산조도(누적 노출)를
 *    둔다. 1무리(석재·금속·도자·유리)는 제한 없음, 2무리(유화·목재·상아·골각·가죽) 200럭스·
 *    연 600,000럭스시간, 3무리(직물·수채·판화·도면·염색 가죽) 50럭스·연 150,000럭스시간,
 *    4무리(견·신문·퇴색하기 쉬운 염료) 50럭스·연 15,000럭스시간.
 *    EN 16163:2024는 같은 접근을 전시 조명 설계에 쓰도록 정리한 유럽 표준이다.
 *  · 국가기록원 「기록물 보존시설 신축 가이드라인」 NAK 24:2023 — 서고의 항온·항습
 *    안정화와 환경 점검을 요구한다.
 *
 * 이 도구는 대장에 적힌 측정값만 센다. 그 전시품이 실제로 손상되었는지, 기관이 법을
 * 지켰는지는 판단하지 않는다. 기준을 넘은 값은 “사람이 다시 보라”는 뜻이다.
 */

export const VERSION = "1.0.0";
export const RULE_DATE = "2026-12-10";

/* [별표 6] 전시관 원본전시 기준 — 자료유형과 무관하게 넘을 수 없는 법정 상한 */
export const STATUTORY_LUX = 200;
/* 측정·점검이 이 기간을 넘으면 “오래된 기록”으로 본다 */
export const MAX_MEASURE_DAYS = 365;
/* 전시 중 조도·온습도는 적어도 주 1회는 재는 것이 권고 수준이다 */
export const CADENCE_OK_DAYS = 7;
export const CADENCE_WARN_DAYS = 30;

export const AXES = [
  { key: "identify", ko: "식별·전시실", en: "Identity & room", max: 8 },
  { key: "material", ko: "재질·한도", en: "Material & limit", max: 14 },
  { key: "lux", ko: "조도", en: "Illuminance", max: 16 },
  { key: "dose", ko: "적산조도", en: "Light dose", max: 14 },
  { key: "climate", ko: "온·습도", en: "Temperature & RH", max: 14 },
  { key: "air", ko: "공기질", en: "Air quality", max: 8 },
  { key: "case", ko: "차단·진열장", en: "UV filter & case", max: 12 },
  { key: "record", ko: "측정·기록", en: "Measurement & record", max: 14 },
];

/* CIE 157:2004 네 무리. mats 는 대장에 적히는 말의 조각. */
export const GROUPS = [
  {
    key: "insensitive", cies: 1, ko: "빛에 둔감", en: "Light-insensitive",
    lux: STATUTORY_LUX, dose: null,
    mats: ["금속", "도자", "도기", "석재", "석조", "유리", "법랑", "칠보", "옥", "토기", "metal", "ceramic", "stone", "glass"],
  },
  {
    key: "low", cies: 2, ko: "빛에 덜 민감", en: "Low sensitivity",
    lux: 200, dose: 600000,
    mats: ["목재", "목기", "칠기", "골각", "골제", "가죽", "유화", "캔버스", "뿔", "모피", "상아", "wood", "leather", "oil", "ivory", "bone"],
  },
  {
    key: "medium", cies: 3, ko: "빛에 민감", en: "Medium sensitivity",
    lux: 50, dose: 150000,
    mats: ["직물", "섬유", "의복", "수채", "판화", "도면", "인쇄물", "지류", "종이", "서화", "고문서", "문서", "사진", "필름", "마이크로", "textile", "paper", "print", "drawing", "document", "photo", "film", "watercolour", "watercolor"],
  },
  {
    key: "high", cies: 4, ko: "빛에 매우 민감", en: "High sensitivity",
    lux: 50, dose: 15000,
    mats: ["견", "비단", "명주", "신문", "퇴색", "염료", "수묵", "채색", "silk", "newsprint", "fugitive", "dye"],
  },
];

const NONE = /^(없음|없|무|미기재|미정|해당\s*없음|해당없음|미해당|비해당|no|none|n|-|—|na|n\/a|not set|not applicable)$/i;

const COLS = {
  id: ["전시ID", "전시번호", "유물번호", "관리번호", "번호", "id", "item id", "object id", "no"],
  title: ["전시품명", "유물명", "자료명", "명칭", "이름", "item", "object", "title", "name"],
  room: ["전시실", "전시공간", "공간", "장소", "room", "gallery", "space", "location"],
  show: ["전시명", "전시", "행사", "exhibition", "show"],
  material: ["자료유형", "재질", "유형", "재료", "material", "medium", "type"],
  lux: ["조도", "측정조도", "조명", "럭스", "lux", "illuminance", "light level"],
  hours: ["하루노출시간", "노출시간", "조명시간", "일일노출", "하루조명시간", "hours", "hours/day", "h/day", "hours per day", "daily hours", "exposure hours"],
  days: ["전시일수", "전시기간", "전시일", "일수", "days", "display days", "duration"],
  temp: ["온도", "기온", "temp", "temperature"],
  rh: ["습도", "상대습도", "rh", "humidity"],
  air: ["공기질", "대기질", "공기", "air", "air quality"],
  uv: ["자외선차단", "자외선", "UV차단", "uv", "uv filter", "uv filtering"],
  show_case: ["진열장", "전시케이스", "케이스", "유리문", "case", "display case", "vitrine"],
  measured: ["측정일", "측정일자", "점검일", "measured", "measured on", "last measured"],
  cadence: ["점검주기", "측정주기", "주기", "cadence", "interval", "check cycle"],
  staff: ["담당자", "측정자", "점검자", "staff", "owner", "measured by"],
  log: ["점검일지", "일지", "기록", "log", "daily log", "checklist"],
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
  if (map.id === undefined && map.title === undefined) return { ok: false, error: "header" };
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i], delim);
    if (cells.every((c) => c === "")) continue;
    const pick = (k) => (map[k] === undefined ? "" : norm(cells[map[k]]));
    rows.push({
      i: rows.length + 1,
      line: i + 1,
      id: pick("id"),
      title: pick("title"),
      room: pick("room"),
      show: pick("show"),
      materialRaw: pick("material"),
      luxRaw: pick("lux"),
      hoursRaw: pick("hours"),
      daysRaw: pick("days"),
      tempRaw: pick("temp"),
      rhRaw: pick("rh"),
      airRaw: pick("air"),
      uvRaw: pick("uv"),
      caseRaw: pick("show_case"),
      measuredRaw: pick("measured"),
      cadenceRaw: pick("cadence"),
      staffRaw: pick("staff"),
      logRaw: pick("log"),
      noteRaw: pick("note"),
    });
  }
  if (!rows.length) return { ok: false, error: "empty" };
  return { ok: true, header, map, rows, delim };
}

/* ── 값 해석 ─────────────────────────────────────────── */
export function parseNumber(raw) {
  const s = norm(raw).replace(/,/g, "");
  if (!s || NONE.test(low(s))) return null;
  const m = s.match(/-?\d+(?:\.\d+)?/);
  if (!m) return null;
  const v = Number(m[0]);
  return Number.isFinite(v) ? v : null;
}

export function groupOf(raw) {
  const s = low(raw);
  if (!s || NONE.test(s)) return null;
  let best = null;
  for (const g of GROUPS) {
    if (g.mats.some((m) => s.includes(m.toLowerCase()))) {
      if (!best || g.cies > best.cies) best = g;
    }
  }
  return best;
}

/* 조도·적산조도의 실제 한도 — 법정 상한(200럭스)과 재질 한도 가운데 낮은 쪽 */
export function limitsFor(group) {
  if (!group) return { lux: null, dose: null };
  return { lux: Math.min(group.lux, STATUTORY_LUX), dose: group.dose };
}

export function uvKind(raw) {
  const s = low(raw);
  if (!s) return null;
  if (/^(아니|아니오|미설치|미적용|해제|없|no$|n$|none|not installed|without)/.test(s)) return false;
  if (/^(예|설치|차단|적용|필터|있|yes|y$|filter|installed|fitted)/.test(s)) return true;
  if (/없|미설치|no\b|none|without/.test(s)) return false;
  if (/차단|설치|적용|필터|있|yes|filter|installed/.test(s)) return true;
  return null;
}

export function caseKind(raw) {
  const s = low(raw);
  if (!s) return null;
  /* “없음”은 진열장이 없다는 뜻이므로 빈 값과 구분한다 */
  if (/개방|노출|없|미사용|탈부착|open|none|no case|unsealed/.test(s)) return "open";
  if (/밀폐|기밀|유리|케이스|진열장|닫|closed|sealed|vitrine|case/.test(s)) return "closed";
  return null;
}

const AIR_ITEMS = [
  { limit: 50, names: ["pm10", "pm-10", "미세먼지", "pm"] },
  { limit: 0.05, names: ["so2", "이산화황", "아황산"] },
  { limit: 0.05, names: ["nox", "no2", "산화질소"] },
  { limit: 120, names: ["hcho", "포름알데히드", "formaldehyde"] },
  { limit: 400, names: ["voc", "휘발성유기화합물", "tvoc"] },
];

export function airKind(raw) {
  const s = low(raw);
  if (!s || NONE.test(s)) return { state: null, items: [] };
  const items = [];
  const chunks = s.split(/[,;·/|]+/).map((x) => x.trim()).filter(Boolean);
  for (const chunk of chunks) {
    for (const it of AIR_ITEMS) {
      const name = it.names.find((n) => chunk.includes(n));
      if (!name) continue;
      /* 오염물질 이름 안의 숫자(PM10·SO2)가 아니라 그 뒤의 측정값을 읽는다 */
      const num = chunk.replace(name, " ").match(/\d+(?:\.\d+)?/);
      if (!num) continue;
      const v = Number(num[0]);
      items.push({ name: it.names[0], value: v, limit: it.limit, over: v > it.limit });
      break;
    }
  }
  if (items.length) return { state: items.some((x) => x.over) ? "over" : "ok", items };
  if (/초과|넘|부적합|over|exceed|fail|위반/.test(s)) return { state: "over", items: [] };
  if (/적합|통과|기준\s*이내|ok|pass|within|good/.test(s)) return { state: "ok", items: [] };
  return { state: null, items: [] };
}

export function cadenceDays(raw) {
  const s = low(raw);
  if (!s || NONE.test(s)) return null;
  if (/상시|연속|자동|실시간|continuous|logger|real-?time/.test(s)) return 1;
  if (/매일|일\s*1\s*회|일일|daily|every day/.test(s)) return 1;
  if (/twice\s*(?:a|per)?\s*week|두\s*번/.test(s)) return 4;
  if (/once\s*(?:a|per)?\s*week/.test(s)) return 7;
  if (/once\s*(?:a|per)?\s*month/.test(s)) return 30;
  const perWeek = s.match(/주\s*(\d)\s*회|(\d)\s*회\s*\/?\s*주|(\d)\s*times?\s*(?:a|per)\s*week/);
  if (perWeek) {
    const n = Number(perWeek[1] || perWeek[2] || perWeek[3]);
    if (n > 0) return Math.round(7 / n);
  }
  if (/매주|주\s*1\s*회|weekly/.test(s)) return 7;
  if (/격주|2\s*주|two\s*weeks|other\s*week|biweekly|fortnight/.test(s)) return 14;
  if (/매월|월\s*1\s*회|월간|monthly/.test(s)) return 30;
  if (/분기|3\s*개월|quarter/.test(s)) return 91;
  if (/반기|6\s*개월|half/.test(s)) return 182;
  if (/매년|연\s*1\s*회|annual|yearly/.test(s)) return 365;
  return null;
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

export function hasText(raw) {
  const s = norm(raw);
  return !!s && !NONE.test(low(s));
}

/* ── 행의 성격 ───────────────────────────────────────── */
export function classify(row, asOf) {
  const now = asOf || parseAsOf();
  const group = groupOf(row.materialRaw);
  const limits = limitsFor(group);
  const lux = parseNumber(row.luxRaw);
  const hours = parseNumber(row.hoursRaw);
  const days = parseNumber(row.daysRaw);
  const dose = lux !== null && hours !== null && days !== null ? lux * hours * days : null;
  const annual = dose !== null && days > 0 ? dose * 365 / days : null;
  const temp = parseNumber(row.tempRaw);
  const rh = parseNumber(row.rhRaw);
  const air = airKind(row.airRaw);
  const uv = uvKind(row.uvRaw);
  const kase = caseKind(row.caseRaw);
  const measured = parseDate(row.measuredRaw);
  const cadence = cadenceDays(row.cadenceRaw);
  const tempDev = temp === null ? null : Math.abs(temp - 20);
  const rhDev = rh === null ? null : Math.abs(rh - 50);

  return {
    group, limits, lux, hours, days, dose, annual, temp, rh, air, uv, case: kase, measured, cadence,
    tempDev, rhDev,
    materialMissing: group === null,
    luxMissing: lux === null,
    luxOver: lux !== null && limits.lux !== null && lux > limits.lux,
    luxRatio: lux !== null && limits.lux ? lux / limits.lux : null,
    doseMissing: lux !== null && limits.dose !== null && (dose === null || !(days > 0)),
    doseOver: annual !== null && limits.dose !== null && annual > limits.dose,
    doseRatio: annual !== null && limits.dose ? annual / limits.dose : null,
    tempOver: tempDev !== null && tempDev > 2,
    tempFar: tempDev !== null && tempDev > 4,
    rhOver: rhDev !== null && rhDev > 5,
    rhFar: rhDev !== null && rhDev > 10,
    climateMissing: temp === null || rh === null,
    airMissing: air.state === null,
    airOver: air.state === "over",
    uvMissing: uv === null,
    uvAbsent: uv === false,
    caseOpen: kase === "open",
    measuredMissing: measured === null,
    measuredStale: measured !== null && daysBetween(measured, now) > MAX_MEASURE_DAYS,
    cadenceMissing: cadence === null,
    cadenceThin: cadence !== null && cadence > CADENCE_OK_DAYS,
    cadenceFar: cadence !== null && cadence > CADENCE_WARN_DAYS,
    staffMissing: !hasText(row.staffRaw),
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
      else if (typeof v === "number") f.data[k] = v > (f.data[k] || 0) ? v : (f.data[k] || 0);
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

    /* 1 — 식별·전시실 */
    applicable.identify++;
    if (!r.id) { flag("identify", r.i); add("id_missing", "low", r.i); }
    if (!hasText(r.title)) { flag("identify", r.i); add("title_missing", "low", r.i); }
    if (!hasText(r.room)) { flag("identify", r.i); add("room_missing", "low", r.i); }

    /* 2 — 재질·한도 */
    applicable.material++;
    if (c.materialMissing) { flag("material", r.i); add("material_missing", "high", r.i); }

    /* 3 — 조도 */
    applicable.lux++;
    if (c.luxMissing) { flag("lux", r.i); add("lux_missing", "high", r.i); }
    else if (c.luxOver) {
      flag("lux", r.i);
      add("lux_over", "high", r.i, { worst: c.luxRatio, sample: r.materialRaw });
    }

    /* 4 — 적산조도: 연간 한도가 있는 재질에만 묻는다 */
    if (c.limits.dose !== null) {
      applicable.dose++;
      if (c.doseMissing) { flag("dose", r.i); add("dose_missing", "med", r.i); }
      else if (c.doseOver) {
        flag("dose", r.i);
        add("dose_over", "high", r.i, { worst: c.doseRatio });
      } else if (c.doseRatio !== null && c.doseRatio > 0.75) {
        flag("dose", r.i);
        add("dose_near", "med", r.i, { worst: c.doseRatio });
      }
    }

    /* 5 — 온·습도 */
    applicable.climate++;
    if (c.climateMissing) { flag("climate", r.i); add("climate_missing", "med", r.i); }
    if (c.tempOver) { flag("climate", r.i); add("temp_over", c.tempFar ? "high" : "med", r.i, { worst: c.tempDev, sample: r.tempRaw }); }
    if (c.rhOver) { flag("climate", r.i); add("rh_over", c.rhFar ? "high" : "med", r.i, { worst: c.rhDev, sample: r.rhRaw }); }

    /* 6 — 공기질 */
    applicable.air++;
    if (c.airMissing) { flag("air", r.i); add("air_missing", "med", r.i); }
    else if (c.airOver) {
      flag("air", r.i);
      add("air_over", "high", r.i, { sample: r.airRaw });
    }

    /* 7 — 차단·진열장 */
    applicable.case++;
    if (c.uvMissing) { flag("case", r.i); add("uv_missing", "med", r.i); }
    else if (c.uvAbsent) { flag("case", r.i); add("uv_absent", "high", r.i); }
    if (c.caseOpen) { flag("case", r.i); add("case_open", "med", r.i); }

    /* 8 — 측정·기록 */
    applicable.record++;
    if (c.measuredMissing) { flag("record", r.i); add("measured_missing", "med", r.i); }
    else if (c.measuredStale) {
      flag("record", r.i);
      add("measured_stale", "low", r.i, { days: daysBetween(c.measured, asOf) });
    }
    if (c.cadenceMissing) { flag("record", r.i); add("cadence_missing", "med", r.i); }
    else if (c.cadenceFar) { flag("record", r.i); add("cadence_far", "high", r.i, { days: c.cadence }); }
    else if (c.cadenceThin) { flag("record", r.i); add("cadence_thin", "med", r.i, { days: c.cadence }); }
    if (c.staffMissing) { flag("record", r.i); add("staff_missing", "low", r.i); }
    if (c.logMissing) { flag("record", r.i); add("log_missing", "med", r.i); }
  }

  /* 같은 전시실에 같은 이름이 두 줄 — 한 건을 두 번 적었는지 확인 */
  const byItem = new Map();
  for (const r of rows) {
    if (!hasText(r.title)) continue;
    const key = `${low(r.title)}|${low(r.room)}`;
    if (!byItem.has(key)) byItem.set(key, []);
    byItem.get(key).push(r.i);
  }
  for (const [, list] of byItem) {
    if (list.length > 1) for (const i of list) { flag("identify", i); add("dup_item", "low", i); }
  }

  const axes = {};
  for (const a of AXES) {
    const den = applicable[a.key];
    const ratio = den > 0 ? Math.min(1, flags[a.key].size / den) : 0;
    axes[a.key] = round1(a.max * (1 - ratio));
  }
  const score = round1(AXES.reduce((s, a) => s + axes[a.key], 0));

  /* 행별 점수 — 무엇을 잃었는지 그대로 더한다 */
  const rowScore = [];
  for (const r of rows) {
    const c = classify(r, asOf);
    let lost = 0;
    if (!r.id) lost += 2;
    if (!hasText(r.title)) lost += 2;
    if (!hasText(r.room)) lost += 2;
    if (c.materialMissing) lost += 12;
    if (c.luxMissing) lost += 12;
    else if (c.luxOver) lost += 14;
    if (c.limits.dose !== null) {
      if (c.doseMissing) lost += 5;
      else if (c.doseOver) lost += 12;
      else if (c.doseRatio !== null && c.doseRatio > 0.75) lost += 4;
    }
    if (c.climateMissing) lost += 4;
    if (c.tempOver) lost += c.tempFar ? 7 : 4;
    if (c.rhOver) lost += c.rhFar ? 7 : 4;
    if (c.airMissing) lost += 4;
    else if (c.airOver) lost += 7;
    if (c.uvMissing) lost += 3;
    else if (c.uvAbsent) lost += 7;
    if (c.caseOpen) lost += 4;
    if (c.measuredMissing) lost += 4;
    else if (c.measuredStale) lost += 2;
    if (c.cadenceMissing) lost += 4;
    else if (c.cadenceFar) lost += 5;
    else if (c.cadenceThin) lost += 3;
    if (c.staffMissing) lost += 2;
    if (c.logMissing) lost += 4;

    rowScore.push({
      i: r.i,
      title: r.title ? `${r.title}${r.room ? ` · ${r.room}` : ""}` : (r.id || `#${r.i}`),
      score: Math.max(0, round1(100 - lost)),
      lost: round1(lost),
      light: c.materialMissing || c.luxMissing || c.luxOver || c.doseOver || c.doseMissing,
      space: c.climateMissing || c.tempOver || c.rhOver || c.airOver || c.airMissing,
      guard: c.uvAbsent || c.uvMissing || c.caseOpen,
      record: c.measuredMissing || c.measuredStale || c.cadenceMissing || c.cadenceThin || c.cadenceFar || c.logMissing,
    });
  }

  const counts = { high: 0, med: 0, low: 0 };
  for (const f of findings) counts[f.severity]++;

  const classes = rows.map((r) => classify(r, asOf));
  const overLux = classes.filter((c) => c.luxOver).length;
  const overDose = classes.filter((c) => c.doseOver).length;
  const stats = {
    rows: rows.length,
    sensitive: classes.filter((c) => c.group && c.group.cies >= 3).length,
    overLux,
    overDose,
    climateOut: classes.filter((c) => c.tempOver || c.rhOver).length,
    airOut: classes.filter((c) => c.airOver).length,
    noUv: classes.filter((c) => c.uvAbsent).length,
    noMeasure: classes.filter((c) => c.measuredMissing).length,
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
  if (c.materialMissing || c.luxMissing) return "grade";
  if (c.luxOver || c.doseOver) return "light";
  if (c.doseMissing) return "dose";
  if (!c.case || c.uvAbsent) return "case";
  if (c.tempOver || c.rhOver || c.climateMissing) return "climate";
  if (c.airOver || c.airMissing) return "air";
  if (c.measuredMissing || c.cadenceMissing || c.cadenceThin || c.logMissing) return "record";
  return "clear";
}

export function toCsv(r, lang = "ko") {
  const en = lang === "en";
  const head = en
    ? ["Row", "Item ID", "Item", "Room", "Exhibition", "Material", "Illuminance (lx)", "Hours/day", "Days", "Temperature (℃)", "RH (%)", "Air quality", "UV filter", "Display case", "Measured on", "Check cycle", "Staff", "Log", "Note", "Verdict", "Row score"]
    : ["행", "전시ID", "전시품명", "전시실", "전시명", "자료유형", "조도(lx)", "하루노출시간", "전시일수", "온도(℃)", "습도(%)", "공기질", "자외선차단", "진열장", "측정일", "점검주기", "담당자", "점검일지", "비고", "판정", "행 점수"];
  const vmap = en
    ? { grade: "material or lux missing", light: "over the light limit", dose: "no dose data", case: "no UV filter", climate: "climate out", air: "air out", record: "record thin", clear: "clear" }
    : { grade: "재질·조도 미비", light: "빛 한도 초과", dose: "적산자료 없음", case: "자외선 차단 없음", climate: "온습도 이탈", air: "공기질 초과", record: "기록 미비", clear: "정상" };
  const lines = [head.join(",")];
  for (const row of r.rows) {
    const rs = r.rowScore.find((x) => x.i === row.i) || { score: 0 };
    const cells = [
      String(row.i), row.id, row.title, row.room, row.show, row.materialRaw, row.luxRaw, row.hoursRaw, row.daysRaw,
      row.tempRaw, row.rhRaw, row.airRaw, row.uvRaw, row.caseRaw, row.measuredRaw, row.cadenceRaw,
      row.staffRaw, row.logRaw, row.noteRaw,
      vmap[rowVerdict(row, { asOf: r.asOf })] || "", rs.score.toFixed(1),
    ];
    lines.push(cells.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : String(c))).join(","));
  }
  return lines.join("\n") + "\n";
}
