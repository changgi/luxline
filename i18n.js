/*!
 * i18n.js — KO/EN bilingual overlay, zero network requests. (i18n.template v2.1 런타임)
 *
 *   <script src="./i18n.js" data-base="ko" data-slot=".topbar__inner" data-theme="light" defer></script>
 *
 * Language resolution, highest priority first:
 *   1. URL            ?lang=ko | ?lang=en      (explicit; remembered for this browser)
 *   2. localStorage   i18n-lang                (the visitor pressed KO | EN)
 *   3. automatic      timezone Asia/Seoul or navigator.language "ko*" → ko, else en
 * Search/preview bots are left on the base language so the Korean original stays indexed.
 *
 * The KO/EN control sits in the header (data-slot); on ≤640px, or inside a header that
 * has backdrop-filter/transform, it moves to <body> as a fixed 44×44 pill (a fixed child
 * of a filtered element would be positioned by that element, not the viewport).
 * <html lang> and data-lang are set synchronously so hub-nav.js (which watches them)
 * follows without extra wiring.
 *
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Inline markup (<em>, <b>, <a>) is allowed in values.
 */
(function () {
  'use strict';

  var DICT = {
"Luxline — 이 전시품, 3개월을 버티는가": "Luxline — will this item hold for three months",
"전시환경 대장 넣기로 바로 가기": "Skip to the display register",
"전시환경 점검": "Display environment check",
"대장": "Register",
"판정": "Verdict",
"전시품별": "By item",
"할 일": "To do",
"보고서": "Report",
"기준": "Rules",
"이 전시품,": "Will this item",
"3개월을 버티는가": "hold for three months?",
"전시 대장의 전시품마다 조도, 적산조도(누적 노출), 온도와 습도, 공기질, 자외선 차단, 진열장, 측정 주기와 기록을 여덟 신호로 판정합니다. 지류에 85럭스, 신문 창간호에 하루 8시간, 자외선 차단 없는 개방 진열장, 반년 전에 잰 온도를 행 번호로 짚고 고칠 순서를 남깁니다. 대장은 저장되지도 전송되지도 않습니다.": "For every item in a display register, Luxline judges eight signals: illuminance, light dose (cumulative exposure), temperature and humidity, air quality, UV filtering, the display case, and the measurement cycle and record. 85 lux on paper, eight hours a day on a first newspaper issue, an open case with no UV filter, a temperature read six months ago — each is listed with a row number and an order to fix. The register is neither stored nor sent.",
"바로 판정하기": "Try the sample",
"내 대장 넣기": "Try my own register",
"판정 기준": "How it judges",
"판정 신호": "signals",
"표본 전시품": "sample items",
"지적": "findings",
"전송": "sent",
"표본 · 한빛기록관 2026 겨울 특별전": "Sample · Hanbit Archives, winter 2026",
"12행 · 17열": "12 rows · 17 columns",
"지적 20건": "20 findings",
"재질·한도": "Material & limit",
"조도": "Lux",
"적산조도": "Light dose",
"차단·진열장": "UV & case",
"전시품": "Item",
"재질": "Material",
"조선 왕실 복식": "Royal court costume",
"직물": "Textile",
"빛 한도 초과": "over the light limit",
"한강을 그린 지도": "Map of the Han River",
"고문서": "Document",
"신문 창간호": "First newspaper issue",
"신문": "Newsprint",
"빛 민감 재질": "Light-sensitive",
"자외선 없음": "No UV filter",
"측정 없음": "Not measured",
"01 — 대장": "01 — Register",
"전시품마다 한 줄이면 됩니다": "One line per item is enough",
"머리글 한 줄과 전시품 한 건당 한 줄입니다. 쉼표와 탭을 모두 받고, 엑셀에서 복사한 표를 붙여넣어도 됩니다. 자료유형에는 재질을 적습니다(지류·고문서·직물·사진·목재·칠기·금속·도자). 조도는 전시품 위치에서 잰 럭스, 하루노출시간과 전시일수는 적산조도를 세는 데 씁니다. 공기질은 “적합”처럼 적거나 “PM10 62, VOC 480”처럼 오염물질과 값을 함께 적습니다. 금속·도자처럼 연간 적산조도 한도가 없는 재질은 그 신호에서 빠집니다. 대장은 브라우저 안에서만 읽습니다.": "One header line and one line per item. Commas and tabs both work, and a table copied from a spreadsheet can be pasted in. Under material, write what the item is made of (paper, document, textile, photograph, wood, lacquer, metal, ceramic). Illuminance is the lux measured at the item; hours per day and display days are used to count the light dose. Air quality can be written as ‘OK’ or as pollutants with values, such as ‘PM10 62, VOC 480’. Materials with no yearly dose limit, such as metal and ceramic, are left out of that signal. The register is read only inside the browser.",
"전시환경 대장": "Display environment register",
"대장 파일 고르기": "Choose a register file",
"표본 — 한도를 넘는 전시": "Sample — a display over the limits",
"표본 — 조건을 갖춘 전시": "Sample — a display within the limits",
"판정하기": "Judge",
"비우기": "Clear",
"머리글 예 — 전시ID, 전시품명, 전시실, 전시명, 자료유형, 조도, 하루노출시간, 전시일수, 온도, 습도, 공기질, 자외선차단, 진열장, 측정일, 점검주기, 담당자, 점검일지. 열 이름이 조금 달라도 알아보고, 없는 열은 건너뜁니다.": "Header example — item ID, item, room, exhibition, material, illuminance, hours/day, display days, temperature, RH, air quality, UV filter, display case, measured on, check cycle, staff, log. Column names may differ slightly; missing columns are skipped.",
"02 — 판정": "02 — Verdict",
"이 조명은 3개월을 견디게 하는가": "Will this light let it last three months?",
"점수는 여덟 신호의 합입니다. 신호마다 그 신호가 걸리는 전시품만 분모로 셉니다. 연간 적산조도 한도가 없는 금속·도자에는 적산조도를 묻지 않고, 자료유형이 비어 있는 행은 재질 신호에서 확실히 감점합니다. 해당되는 전시품 가운데 몇 건이 기준 안에 있는지를 봅니다.": "The score is the sum of eight signals. Each signal counts only the items it applies to: metal and ceramic, with no yearly dose limit, are not asked about dose, and a row with no material is scored down firmly on the material signal. For the items that do apply, it asks how many are within their limits.",
"전시환경 점수": "Display score",
"높음": "High",
"보통": "Medium",
"낮음": "Low",
"여덟 신호": "Eight signals",
"발견한 것": "What was found",
"전체": "All",
"03 — 전시품별": "03 — By item",
"어느 자리부터 조명을 낮출까": "Which place comes down first?",
"막대 하나가 전시품 한 건이고, 길이는 그 행의 점수입니다. 점수가 낮은 전시품부터 보면 전시 전체가 가장 빨리 올라갑니다. 90점 아래 행은 표시를 붙였습니다.": "Each bar is one item, and its length is that row's score. Starting from the lowest score lifts the whole display fastest. Rows under 90 are marked.",
"행별 점수": "Row scores",
"90점 이상": "90 and above",
"75–90점": "75–90",
"75점 미만": "Under 75",
"전시품 수": "items",
"행 평균": "row average",
"가장 낮은 행": "lowest row",
"90점 미만": "under 90",
"전시품·재질·조도·적산조도": "Item, material, lux, dose",
"빛 한도": "Light limit",
"온습도·공기": "Climate or air",
"차단·기록": "Filter or record",
"적산 / 한도": "Dose / limit",
"04 — 할 일": "04 — To do",
"이번에 바꿀 세 가지": "Three things to change this time",
"점수를 가장 많이 잃은 신호부터 정합니다. 고친 뒤 같은 대장을 다시 넣어 점수와 지적 행 수가 어떻게 움직이는지 남기세요. 이미 쌓인 적산조도는 되돌릴 수 없지만, 남은 전시 기간의 노출을 줄이는 것이 이 목록의 목적입니다.": "Start with the signal that lost the most points. After fixing, put the same register back in and record how the score and the number of flagged rows move. Light already delivered cannot be taken back, but cutting exposure over the rest of the display is what this list is for.",
"확인 목록": "Check list",
"05 — 보고서": "05 — Report",
"숫자에 조건을 붙여": "Put the conditions beside the numbers",
"전시품마다 그 숫자가 나온 조건(전시품 수, 적용한 기준과 그 근거)을 함께 적습니다. 이 보고서는 담당자의 업무를 평가하지 않고, 다시 볼 전시품과 자리를 정리할 뿐입니다.": "Every number carries the conditions it came from — the number of items, the rule applied and its basis. This report does not assess the officer's work; it lists the items and places to look at again.",
"문장 복사": "Copy sentences",
"Markdown 저장": "Save Markdown",
"CSV 저장": "Save CSV",
"인쇄 · PDF": "Print · PDF",
"06 — 기준": "06 — Rules",
"무엇을 세고, 무엇은 세지 않는가": "What is counted, and what is not",
"법이 정한 전시관의 선": "The line the law draws for a gallery",
"「공공기록물 관리에 관한 법률 시행령」 제60조 제1항은 기록물관리기관이 지켜야 할 시설·장비 및 보존환경 기준을 [별표 6]에 두고 있습니다. 그 표는 온도 20±2℃, 습도 50±5%, 공기질(미세먼지 PM-10 50㎍/㎥, 이산화황·산화질소 0.05ppm 이하, 포름알데히드 120㎍/㎥, 휘발성유기화합물 400㎍/㎥)을 적고, 조명은 보존서고 100~300럭스(자외선 차단등 설치), 전시관 50~200럭스(전시관을 운영하는 경우 원본전시 기준)로 정합니다. 같은 조 제2항은 이 기준의 준수 여부를 매년 5월 31일까지 중앙기록물관리기관의 장에게 통보하도록 합니다. 이 도구가 전시관의 조도 상한을 200럭스로 두는 이유입니다.": "Article 60(1) of the Enforcement Decree of the Public Records Management Act puts the facility, equipment and preservation-environment standards in Annex 6. That table gives 20±2 ℃ and 50±5% RH, five air limits (PM-10 50 ㎍/㎥, sulphur dioxide and nitrogen oxides at or below 0.05 ppm, formaldehyde 120 ㎍/㎥, VOCs 400 ㎍/㎥), and lighting of 100–300 lux in the stack area with UV-filtering lamps and 50–200 lux in a gallery showing original material. Article 60(2) requires compliance to be reported to the head of the central archives by 31 May each year. That is why this tool caps gallery illuminance at 200 lux.",
"재질이 정하는 더 낮은 선": "The lower line the material draws",
"CIE 157:2004는 유물을 빛 민감도로 네 무리에 나누고, 무리마다 최대 조도와 연간 적산조도를 둡니다. 1무리(석재·금속·도자·유리)는 제한이 없고, 2무리(유화·목재·상아·골각·가죽)는 200럭스·연 600,000럭스시간, 3무리(직물·수채·판화·도면·염색 가죽)는 50럭스·연 150,000럭스시간, 4무리(견·신문·퇴색하기 쉬운 염료)는 50럭스·연 15,000럭스시간입니다. 법정 상한과 재질 한도 가운데 낮은 쪽을 씁니다. 조도만으로는 위험을 알 수 없으므로, 하루 노출시간과 전시일수로 적산조도를 세어 1년으로 환산하고 연간 한도와 견줍니다. EN 16163:2024는 같은 접근을 전시 조명 설계에 쓰도록 정리한 유럽 표준입니다.": "CIE 157:2004 sorts objects into four light-sensitivity groups, each with a maximum illuminance and a yearly dose. Group 1 (stone, metal, ceramic, glass) has no limit; group 2 (oil, wood, ivory, bone, leather) takes 200 lux and 600,000 lux-hours a year; group 3 (textiles, watercolours, prints, drawings, dyed leather) 50 lux and 150,000 lux-hours; group 4 (silk, newsprint, fugitive dyes) 50 lux and 15,000 lux-hours. The tool uses whichever is lower, the statutory cap or the material limit. Lux alone does not show the risk, so hours per day and display days give a light dose, scaled to a year and compared with the yearly limit. EN 16163:2024 applies the same approach to exhibition lighting design.",
"재고, 막고, 남겼는가": "Measured, blocked, recorded",
"자외선은 같은 럭스에서도 손상을 키우므로 필터나 차단등이 있어야 하고, 진열장은 먼지와 접촉과 국소 조명의 열을 막습니다. 측정값은 잰 날과 잰 사람이 있어야 하며, 전시 중에는 주 1회 이상 다시 재는 것이 권고 수준입니다. 이 도구는 그 넷을 마지막 두 신호로 봅니다. 붙여넣은 대장은 브라우저 안에서만 읽고, 내려받는 보고서·CSV는 사용자가 직접 저장할 때만 만들어집니다.": "Ultraviolet raises damage at the same lux, so a filter or filtering lamps are needed, and the case keeps off dust, touch and the heat of spotlights. A reading needs the date and the person who took it, and during a display it should be repeated at least weekly. The tool takes these as its last two signals. The pasted register is read only inside the browser; any report or CSV is created only when the user saves it.",
"이 도구는 대장에 적힌 측정값만 셉니다. 그 전시품이 실제로 손상되었는지, 측정값이 전시품 위치의 값인지, 기관이 법을 지켰는지는 판단하지 않습니다. 같은 값이라도 재질의 상태와 제작 연대에 따라 보존 담당자의 판단이 달라질 수 있으므로, 낮은 점수는 “틀렸다”가 아니라 “사람이 다시 보라”는 뜻입니다. 법정 통보(매년 5월 31일)와 현장점검은 이 페이지가 대신하지 않습니다. 이 페이지는 감사나 법률 자문이 아닙니다.": "This tool counts only the readings the register holds. It does not judge whether an item was damaged, whether the reading came from the item's own position, or whether the institution obeyed the law. The same number can lead a conservator to a different view depending on the condition and age of the material, so a low score means ‘a person should look again’, not ‘this is wrong’. The statutory report (by 31 May each year) and any on-site inspection are not made by this page. This page is not an audit or legal advice.",
"전시 대장의 전시품마다 조도·적산조도·온습도·공기질·자외선 차단·진열장·측정 기록을 여덟 신호로 판정하고, 재질 한도를 넘는 조명을 짚는 정적 페이지입니다. 대장을 저장하거나 어디로 보내지 않습니다.": "A static page that judges every item in a display register on eight signals — illuminance, light dose, climate, air quality, UV filtering, display case, and measurement record — and points at the light that goes over a material's limit. It neither stores the register nor sends it anywhere.",
"GitHub 저장소": "GitHub repository",
"사용 안내": "Read me",
"MIT 라이선스": "MIT licence",
"만든 사람": "The maker",
"© 2026 송창기 · MIT License · 개인정보 처리 없음": "© 2026 Song Chang-gi · MIT Licence · no personal data processed",
"버전": "Version",
"· 외부 CDN 0 · 정적 페이지": "· no external CDN · static page",
"Luxline 홈": "Luxline home",
"주요 섹션": "Main sections",
"표본 전시환경 대장 판정 요약": "Sample display register verdict summary",
"여덟 신호 가운데 넷": "Four of the eight signals",
"심각도 필터": "Severity filter",
"문제 유형 필터": "Issue filter",
"바닥글 링크": "Footer links"
  };
  var RULES = [];
  var TITLE_EN = "Luxline — will this item hold for three months";
  var META_EN = {"og:locale": "en_US", "og:title": "Will this item hold for three months", "og:description": "Lux, light dose, climate, air, UV filtering. A display register judged on eight signals. The register is never sent.", "twitter:title": "Luxline — will this item hold for three months", "twitter:description": "85 lux on paper, eight hours a day on a first newspaper issue, an open case with no UV filter — caught row by row.", "description": "Judge a display register on illuminance, light dose, temperature and humidity, air quality, UV filtering, display case and measurement record in eight signals, and see which items to light less first. The register never leaves the browser."};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var LS_KEY = 'i18n-lang';
  var BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|pinterest|kakaotalk|telegrambot|whatsapp|discordbot/i;

  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var slotSel = ds.slot || '';
  var baseLang = (ds.base || 'ko').toLowerCase().slice(0, 2) === 'en' ? 'en' : 'ko';
  if (ds.key) LS_KEY = ds.key;

  var params = null;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  function paramLang() {
    try {
      var v = String((params && params.get('lang')) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function storedLang() {
    try {
      var v = String(localStorage.getItem(LS_KEY) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function remember(lang) {
    try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* private mode */ }
  }

  function autoLang() {
    try {
      if (BOT.test(navigator.userAgent || '')) return baseLang;
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var nav = String(navigator.language || navigator.userLanguage || '').toLowerCase();
      if (tz === 'Asia/Seoul' || nav.indexOf('ko') === 0) return 'ko';
      return 'en';
    } catch (e) { return baseLang; }
  }

  var qLang = paramLang();
  var lang, source;
  if (qLang) {
    lang = qLang;
    source = 'url';
    remember(lang);          // a shared ?lang=en link keeps its language on later pages
  } else {
    var s = storedLang();
    if (s) { lang = s; source = 'stored'; }
    else { lang = autoLang(); source = 'auto'; }
  }
  var isEN = lang === 'en';

  /* 계열 내비(hub-nav.js)가 실행 순서와 무관하게 같은 언어를 보도록 즉시 동기화한다. */
  try {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('data-i18n-source', source);
  } catch (e) { /* noop */ }

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  /* 억원 → KRW with a readable magnitude (437억원 → KRW 43.7bn, 74,000억원 → KRW 7.4tn). */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    /* Accept a partial rule pass when most of the Korean is gone — the echo of a
       user's own query (?q=진료기록부) legitimately stays in Korean. */
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], tag = (el.tagName || '').toLowerCase();
      if (tag === 'script' || tag === 'style') continue;
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      var parent = (n.parentNode && n.parentNode.nodeName || '').toLowerCase();
      if (parent === 'script' || parent === 'style') continue;   /* JS/CSS 문자열은 건드리지 않는다 */
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      if (!jobs[i][2]) { jobs[i][0].nodeValue = jobs[i][1]; continue; }
      var raw = jobs[i][0].nodeValue;
      var lead = (raw.match(/^\s*/) || [''])[0];
      var trail = (raw.match(/\s*$/) || [''])[0];
      jobs[i][0].nodeValue = lead + jobs[i][1] + trail;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Only an element that holds Korean in its *own* text nodes qualifies — a decorative
     container (<div class="ph"><span class="dots">…</span><b>실측 규모</b></div>) whose
     Korean sits inside styled children keeps its structure; the child is translated by
     the text-node pass instead. Interactive or media descendants are never replaced
     unless the EN edition carries its own <a>/<button> markup. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function ownText(el) {
    var s = '';
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) s += n.nodeValue;
    }
    return s;
  }

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(ownText(el))) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  var applying = false;
  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      if (document.body) {
        applyBlocks(document.body);
        applyTextNodes(document.body);
        applyAttrs(document.body);
      }
      setMeta();
    } finally { applying = false; }
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    /* 떠 있는 필: backdrop-filter/transform 이 걸린 헤더 안에서는 position:fixed 의 기준이
       그 헤더가 되므로 body 로 옮겨 단다. 어두운 판 위에서도 4.5:1 이 넘는 밝은 잉크. */
    '.ls[data-placed="float"]{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    '--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    'background:rgba(18,22,30,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '.ls[data-placed="float"] a{min-width:44px;min-height:44px}' +
    '#ls-fixed{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    'background:rgba(18,22,30,.92);color:#f8fafc;--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);' +
    '--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed a{min-width:44px;min-height:44px}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.94);color:#0f172a;--ls-ink:#0f172a;' +
    '--ls-line:rgba(15,23,42,.20);--ls-hover:rgba(15,23,42,.06);--ls-on:rgba(15,23,42,.12)}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(target) {
    var u;
    try { u = new URL(location.href); } catch (e) {
      return target === 'en' ? '?lang=en' : '?lang=ko';
    }
    u.searchParams.set('lang', target);   /* KO 쪽도 lang=ko 로 못 박아 공유·재방문에 같은 언어가 뜨게 */
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', isEN ? 'Language' : 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko" data-set="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en" data-set="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' data-set="' + (isEN ? 'ko' : 'en') + '" hreflang="' + (isEN ? 'ko' : 'en') + '"' +
      ' aria-label="' + (isEN ? 'View in Korean' : 'View in English') + '">' +
      (isEN ? 'KO' : 'EN') + '</a>';

    /* 토글 클릭 = 수동 선택 → localStorage 에 남겨 다음 페이지·재방문에도 유지. */
    box.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target;
      while (a && a !== box && !(a.getAttribute && a.getAttribute('data-set'))) a = a.parentNode;
      if (a && a !== box) remember(a.getAttribute('data-set'));
    });

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }

    function narrow() {
      try { return window.matchMedia('(max-width:640px)').matches; } catch (e) { return false; }
    }
    /* 헤더에 backdrop-filter 가 있으면 fixed 자식이 뷰포트가 아니라 그 헤더 기준으로
       놓인다 → body 로 옮긴다(transform 은 애니메이션 중인 헤더까지 끌어내지 않도록 보지 않는다). */
    function filtered(el) {
      try {
        var cs = window.getComputedStyle(el);
        var v = cs.backdropFilter || cs.webkitBackdropFilter || '';
        return !!v && v !== 'none';
      } catch (e) { return false; }
    }
    function place() {
      if (!host) {
        box.id = 'ls-fixed';
        box.setAttribute('data-placed', 'float');
        if (box.parentNode !== document.body) document.body.appendChild(box);
        return;
      }
      var float = narrow() || filtered(host);
      var target = float ? document.body : host;
      if (box.parentNode !== target) target.appendChild(box);
      box.setAttribute('data-placed', float ? 'float' : 'header');
    }
    place();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(max-width:640px)');
        if (mq.addEventListener) mq.addEventListener('change', place);
        else if (mq.addListener) mq.addListener(place);
      } catch (e) { /* noop */ }
    }
    window.addEventListener('resize', place, { passive: true });
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    // dynamic content (React views, hub-nav, tab panels) — re-apply as it appears
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyAll(); }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
