/* QueryCraft engine
 * Runs MySQL-style SQL in the browser on top of SQLite (sql.js / WebAssembly).
 * It translates the MySQL dialect, imitates MySQL error codes and strict-mode
 * checks, and emulates the parts SQLite does not have (databases, DESCRIBE,
 * SHOW, ALTER TABLE, stored procedures and functions, MySQL triggers, views
 * you can UPDATE through, prepared statements, users and grants).
 */
(function () {
  'use strict';
  const QC = (window.QC = window.QC || {});

  /* ------------------------------------------------------------------ */
  /* Error catalogue (also used by the Error Decoder page)               */
  /* ------------------------------------------------------------------ */
  const ERR = {
    1007: ['HY000', "Can't create database; database exists", 'Use CREATE DATABASE IF NOT EXISTS'],
    1008: ['HY000', "Can't drop database; database doesn't exist", 'Use DROP DATABASE IF EXISTS'],
    1045: ['28000', 'Access denied for user', 'Wrong user or password'],
    1046: ['3D000', 'No database selected', 'Run USE db_name; first'],
    1048: ['23000', 'Column cannot be null', 'Supply a value for the NOT NULL column'],
    1049: ['42000', 'Unknown database', 'Check the name with SHOW DATABASES;'],
    1050: ['42S01', 'Table already exists', 'Pick a new name or DROP TABLE IF EXISTS first (tables and views share names)'],
    1051: ['42S02', 'Unknown table', 'Check the name with SHOW TABLES; or add IF EXISTS'],
    1052: ['23000', 'Column is ambiguous', 'Qualify the column with its table alias, for example e.dept_id'],
    1054: ['42S22', 'Unknown column', 'Spelling, an alias used in WHERE, or a column that was never added'],
    1055: ['42000', 'Not in GROUP BY (ONLY_FULL_GROUP_BY)', 'Add the column to GROUP BY, wrap it in an aggregate, or remove it'],
    1061: ['42000', 'Duplicate key name', 'An index with that name already exists on this table'],
    1062: ['23000', 'Duplicate entry', 'A UNIQUE or PRIMARY KEY value already exists'],
    1064: ['42000', 'Syntax error', 'Read the text after "near": the mistake is just before it'],
    1068: ['42000', 'Multiple primary key defined', 'A table has one primary key (it may span several columns)'],
    1091: ['42000', "Can't DROP; check that column/key exists", 'Check the name with SHOW INDEX FROM t; or DESCRIBE t;'],
    1093: ['HY000', "Can't update a table used in a subquery", 'Wrap the inner query in a derived table: (SELECT ... ) AS t'],
    1111: ['HY000', 'Invalid use of group function', 'Aggregates are not allowed in WHERE; use HAVING'],
    1136: ['21S01', "Column count doesn't match value count", 'Give exactly one value per column'],
    1138: ['22004', 'Invalid use of NULL value', 'Clean existing NULLs before making a column NOT NULL'],
    1140: ['42000', 'Mixing aggregate and plain columns without GROUP BY', 'Add GROUP BY, or aggregate the plain column'],
    1142: ['42000', 'Command denied to user', 'The account lacks that privilege (least privilege at work)'],
    1146: ['42S02', "Table doesn't exist", 'Check the name and that you are in the right database'],
    1175: ['HY000', 'Safe update mode', 'Use a key column (primary key or indexed) in WHERE, or add LIMIT'],
    1210: ['HY000', 'Incorrect arguments to EXECUTE', 'Pass one @variable per ? placeholder'],
    1222: ['21000', 'Different number of columns (UNION)', 'Every SELECT in a UNION needs the same number of columns'],
    1235: ['42000', "LIMIT & IN/ALL/ANY/SOME subquery isn't supported", 'Wrap the LIMIT subquery in a derived table'],
    1241: ['21000', 'Operand should contain 1 column(s)', 'A subquery compared with = must return one column'],
    1242: ['21000', 'Subquery returns more than 1 row', 'Use IN, ANY or ALL instead of ='],
    1243: ['HY000', 'Unknown prepared statement handler', 'PREPARE it first (names are per session)'],
    1248: ['42000', 'Every derived table must have its own alias', 'Add AS t after the closing bracket'],
    1264: ['22003', 'Out of range value', 'The number does not fit the type (check UNSIGNED and size)'],
    1265: ['01000', 'Data truncated for column', 'The value is not in the ENUM list or is too long'],
    1288: ['HY000', 'The target table of the UPDATE is not updatable', 'Views with GROUP BY, DISTINCT, aggregates, UNION or joins are read-only'],
    1292: ['22007', 'Incorrect date value', "Write dates as 'YYYY-MM-DD' (and datetimes as 'YYYY-MM-DD HH:MM:SS')"],
    1304: ['42000', 'Routine already exists', 'DROP PROCEDURE/FUNCTION IF EXISTS first'],
    1305: ['42000', 'Does not exist (routine, function or savepoint)', 'Check the name and spelling'],
    1318: ['42000', 'Incorrect number of arguments', 'Pass exactly as many arguments as the routine declares'],
    1347: ['HY000', 'Object is not a VIEW', 'DROP VIEW only works on views; use DROP TABLE for tables'],
    1364: ['HY000', "Field doesn't have a default value", 'Include the NOT NULL column in your INSERT'],
    1366: ['HY000', 'Incorrect value for the data type', 'Put a number in a number column, text in a text column'],
    1369: ['HY000', 'CHECK OPTION failed', "The row would fall outside the view's WHERE condition"],
    1396: ['HY000', 'Operation on user failed', 'The account already exists (CREATE) or does not exist (DROP)'],
    1406: ['22001', 'Data too long for column', 'Shorten the value or widen the column (VARCHAR(n))'],
    1418: ['HY000', 'Function has none of DETERMINISTIC, NO SQL, or READS SQL DATA', 'Declare DETERMINISTIC (do not switch off the safety flag)'],
    1451: ['23000', 'Cannot delete or update a parent row', 'Child rows still point at it: handle them first or review the FK action'],
    1452: ['23000', 'Cannot add or update a child row', 'Insert the parent row first'],
    1644: ['45000', 'Unhandled user-defined exception (SIGNAL)', 'Your own validation message from SIGNAL'],
    1701: ['42000', 'Cannot truncate a table referenced by a foreign key', 'Remove the dependency or use DELETE'],
    1830: ['HY000', 'SET NULL on a NOT NULL column', 'Make the column nullable'],
    2003: ['HY000', "Can't connect to MySQL server", 'Start the service or check the port (3306)'],
    3140: ['22032', 'Invalid JSON text', 'Check the JSON syntax'],
    3636: ['HY000', 'Recursive query aborted', 'SET SESSION cte_max_recursion_depth = N; before the query'],
    3730: ['HY000', 'Cannot drop table referenced by a foreign key', 'Drop the child table first'],
    3819: ['HY000', 'Check constraint is violated', 'Use a value that satisfies the CHECK rule'],
  };
  QC.ERRORS = ERR;

  class MyErr extends Error {
    constructor(code, text, extra) {
      super(text);
      this.code = code;
      this.state = (ERR[code] && ERR[code][0]) || 'HY000';
      this.text = text;
      if (extra) Object.assign(this, extra);
    }
  }
  QC.MyErr = MyErr;
  const fail = (code, text, extra) => { throw new MyErr(code, text, extra); };

  /* ------------------------------------------------------------------ */
  /* Tokenizer                                                           */
  /* ------------------------------------------------------------------ */
  function tokenize(sql) {
    const toks = [];
    let i = 0;
    const n = sql.length;
    while (i < n) {
      const c = sql[i], s = i;
      if (/\s/.test(c)) { while (i < n && /\s/.test(sql[i])) i++; toks.push({ t: 'ws', s, e: i }); continue; }
      if (c === '-' && sql[i + 1] === '-' && (i + 2 >= n || /\s/.test(sql[i + 2]))) { while (i < n && sql[i] !== '\n') i++; toks.push({ t: 'cm', s, e: i }); continue; }
      if (c === '#') { while (i < n && sql[i] !== '\n') i++; toks.push({ t: 'cm', s, e: i }); continue; }
      if (c === '/' && sql[i + 1] === '*') { const j = sql.indexOf('*/', i + 2); i = j < 0 ? n : j + 2; toks.push({ t: 'cm', s, e: i }); continue; }
      if (c === "'" || c === '"' || c === '`') {
        i++;
        let closed = false;
        while (i < n) {
          if (sql[i] === '\\' && c !== '`') { i += 2; continue; }
          if (sql[i] === c) { if (sql[i + 1] === c) { i += 2; continue; } i++; closed = true; break; }
          i++;
        }
        toks.push({ t: c === '`' ? 'qid' : 'str', q: c, s, e: i, open: !closed });
        continue;
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(sql[i + 1] || ''))) {
        while (i < n && /[0-9.]/.test(sql[i])) i++;
        if ((sql[i] === 'e' || sql[i] === 'E') && /[0-9+-]/.test(sql[i + 1] || '')) { i += 2; while (i < n && /[0-9]/.test(sql[i])) i++; }
        if (/[A-Za-z_]/.test(sql[i] || '')) { while (i < n && /[\w$]/.test(sql[i])) i++; toks.push({ t: 'w', s, e: i }); continue; }
        toks.push({ t: 'num', s, e: i });
        continue;
      }
      if (c === '@') {
        i++;
        if (sql[i] === '@') i++;
        if (sql[i] === "'" || sql[i] === '`' || sql[i] === '"') { const q = sql[i]; i++; while (i < n && sql[i] !== q) i++; i++; }
        else while (i < n && /[\w.$]/.test(sql[i])) i++;
        toks.push({ t: 'var', s, e: i });
        continue;
      }
      if (/[A-Za-z_$\u0080-￿]/.test(c)) { while (i < n && /[\w$\u0080-￿]/.test(sql[i])) i++; toks.push({ t: 'w', s, e: i }); continue; }
      if (c === '(' || c === ')' || c === ',' || c === ';') { i++; toks.push({ t: c, s, e: i }); continue; }
      const three = sql.substr(i, 3);
      if (three === '<=>') { i += 3; toks.push({ t: 'op', s, e: i }); continue; }
      const two = sql.substr(i, 2);
      if (['<=', '>=', '<>', '!=', '||', '&&', ':=', '->'].includes(two)) { i += 2; toks.push({ t: 'op', s, e: i }); continue; }
      i++;
      toks.push({ t: c === '.' ? '.' : 'op', s, e: i });
    }
    let d = 0;
    for (const t of toks) {
      t.v = sql.slice(t.s, t.e);
      if (t.t === 'w') t.u = t.v.toUpperCase();
      if (t.t === ')') d--;
      t.d = d;
      if (t.t === '(') d++;
    }
    return toks;
  }
  const sigOf = (toks) => toks.filter((t) => t.t !== 'ws' && t.t !== 'cm');
  QC.tokenize = tokenize;

  function matchParen(S, i) { // S sig tokens, S[i] is '('
    let d = 0;
    for (let j = i; j < S.length; j++) {
      if (S[j].t === '(') d++;
      else if (S[j].t === ')') { d--; if (d === 0) return j; }
    }
    return -1;
  }
  function splitTop(S, from, to, sep = ',') { // split S[from..to) by sep at relative depth 0
    const parts = [];
    let cur = [], d = 0;
    for (let j = from; j < to; j++) {
      const t = S[j];
      if (t.t === '(') d++;
      if (t.t === ')') d--;
      if (d === 0 && t.t === sep) { parts.push(cur); cur = []; continue; }
      cur.push(t);
    }
    if (cur.length) parts.push(cur);
    return parts;
  }
  const unq = (v) => {
    if (!v) return v;
    if (v[0] === '`' || v[0] === '"' || v[0] === "'") return v.slice(1, -1).replace(/``/g, '`');
    return v;
  };
  const qi = (name) => '"' + String(name).replace(/"/g, '""') + '"';
  const sq = (s) => "'" + String(s).replace(/'/g, "''") + "'";
  const bq = (s) => '`' + s + '`';
  const textOf = (src, toks) => (toks.length ? src.slice(toks[0].s, toks[toks.length - 1].e) : '');

  // MySQL string literal -> JS string
  function decodeMy(tok) {
    const body = tok.v.slice(1, tok.open ? undefined : -1);
    const q = tok.q;
    let out = '';
    for (let i = 0; i < body.length; i++) {
      const c = body[i];
      if (c === '\\' && i + 1 < body.length) {
        const nx = body[++i];
        const map = { n: '\n', t: '\t', r: '\r', b: '\b', '0': '', Z: '\x1a', '\\': '\\', "'": "'", '"': '"' };
        if (nx === '%' || nx === '_') out += '\\' + nx;
        else out += nx in map ? map[nx] : nx;
        continue;
      }
      if (c === q && body[i + 1] === q) { out += q; i++; continue; }
      out += c;
    }
    return out;
  }
  QC.decodeMy = decodeMy;

  /* ------------------------------------------------------------------ */
  /* Statement splitter (understands DELIMITER and BEGIN ... END bodies) */
  /* ------------------------------------------------------------------ */
  function splitStatements(text) {
    const out = [];
    const lines = text.split('\n');
    let delim = ';';
    let chunk = [];
    let chunkStart = 0;
    const flush = (endLine) => {
      const body = chunk.join('\n');
      if (body.trim()) splitChunk(body, delim, chunkStart, out);
      chunk = [];
      chunkStart = endLine + 1;
    };
    lines.forEach((ln, idx) => {
      const m = /^\s*DELIMITER\s+(\S+)\s*$/i.exec(ln);
      if (m) { flush(idx); delim = m[1]; chunkStart = idx + 1; return; }
      chunk.push(ln);
    });
    flush(lines.length);
    return out;
  }
  function splitChunk(body, delim, lineOffset, out) {
    const toks = tokenize(body);
    const push = (s, e) => {
      const txt = body.slice(s, e).trim();
      const sig = sigOf(tokenize(txt));
      if (sig.length) out.push({ sql: txt, line: lineOffset + body.slice(0, s).split('\n').length - 1 + (body.slice(s).match(/^\s*/)[0].split('\n').length - 1) });
    };
    if (delim !== ';') {
      const skip = toks.filter((t) => t.t === 'str' || t.t === 'cm' || t.t === 'qid');
      let start = 0, pos = 0;
      while (true) {
        let idx = body.indexOf(delim, pos);
        while (idx >= 0 && skip.some((t) => idx >= t.s && idx < t.e)) idx = body.indexOf(delim, idx + 1);
        if (idx < 0) break;
        push(start, idx);
        start = pos = idx + delim.length;
      }
      push(start, body.length);
      return;
    }
    let start = 0, nest = 0, compound = false, first = true, firstWords = [];
    const S = toks;
    for (let k = 0; k < S.length; k++) {
      const t = S[k];
      if (t.t === 'ws' || t.t === 'cm') continue;
      if (first) { firstWords = []; first = false; compound = false; nest = 0; }
      if (firstWords.length < 8 && t.t === 'w') {
        firstWords.push(t.u);
        if (firstWords[0] === 'CREATE' && /^(TRIGGER|PROCEDURE|FUNCTION)$/.test(t.u)) compound = true;
      }
      if (compound && t.t === 'w') {
        if (t.u === 'BEGIN' || t.u === 'CASE') nest++;
        else if (t.u === 'END') {
          let j = k + 1;
          while (j < S.length && (S[j].t === 'ws' || S[j].t === 'cm')) j++;
          const nx = S[j] && S[j].u;
          if (!['IF', 'WHILE', 'LOOP', 'REPEAT'].includes(nx)) nest = Math.max(0, nest - 1);
        }
      }
      if (t.t === ';' && nest === 0) { push(start, t.s); start = t.e; first = true; }
    }
    push(start, body.length);
  }
  QC.splitStatements = splitStatements;

  /* ------------------------------------------------------------------ */
  /* Helpers                                                             */
  /* ------------------------------------------------------------------ */
  const AGG = new Set(['COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'GROUP_CONCAT', 'ANY_VALUE', 'STD', 'STDDEV', 'VARIANCE', 'BIT_AND', 'BIT_OR', 'JSON_ARRAYAGG']);
  const CMP = new Set(['=', '<', '>', '<=', '>=', '<>', '!=']);
  const tidyNum = (v) => (typeof v === 'number' && !Number.isInteger(v) && Number.isFinite(v) ? Number(v.toFixed(6)) : v); // hide float noise like 0.30000000000000004
  const pad2 = (n) => String(n).padStart(2, '0');
  function nowStr(d = new Date()) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`; }
  function parseDate(v) {
    if (v == null) return null;
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/.exec(String(v));
    if (!m) return null;
    return { d: new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)), time: m[4] != null };
  }
  function fmtDate(d, withTime) { const s = nowStr(d); return withTime ? s : s.slice(0, 10); }
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function myDateFormat(v, fmt) {
    const p = parseDate(v);
    if (!p || fmt == null) return null;
    const d = p.d;
    return String(fmt).replace(/%(.)/g, (_, c) => {
      switch (c) {
        case 'Y': return String(d.getFullYear());
        case 'y': return String(d.getFullYear()).slice(2);
        case 'm': return pad2(d.getMonth() + 1);
        case 'c': return String(d.getMonth() + 1);
        case 'd': return pad2(d.getDate());
        case 'e': return String(d.getDate());
        case 'H': return pad2(d.getHours());
        case 'k': return String(d.getHours());
        case 'h': case 'I': return pad2(((d.getHours() + 11) % 12) + 1);
        case 'l': return String(((d.getHours() + 11) % 12) + 1);
        case 'i': return pad2(d.getMinutes());
        case 's': case 'S': return pad2(d.getSeconds());
        case 'p': return d.getHours() < 12 ? 'AM' : 'PM';
        case 'M': return MONTHS[d.getMonth()];
        case 'b': return MONTHS[d.getMonth()].slice(0, 3);
        case 'W': return DAYS[d.getDay()];
        case 'a': return DAYS[d.getDay()].slice(0, 3);
        case 'T': return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
        case 'j': { const st = new Date(d.getFullYear(), 0, 0); return String(Math.floor((d - st) / 864e5)).padStart(3, '0'); }
        case '%': return '%';
        default: return c;
      }
    });
  }
  function dateAdd(v, n, unit) {
    const p = parseDate(v);
    if (!p || n == null) return null;
    const d = new Date(p.d.getTime());
    n = Number(n);
    switch (String(unit).toUpperCase()) {
      case 'SECOND': d.setSeconds(d.getSeconds() + n); break;
      case 'MINUTE': d.setMinutes(d.getMinutes() + n); break;
      case 'HOUR': d.setHours(d.getHours() + n); break;
      case 'DAY': d.setDate(d.getDate() + n); break;
      case 'WEEK': d.setDate(d.getDate() + 7 * n); break;
      case 'MONTH': d.setMonth(d.getMonth() + n); break;
      case 'QUARTER': d.setMonth(d.getMonth() + 3 * n); break;
      case 'YEAR': d.setFullYear(d.getFullYear() + n); break;
      default: return null;
    }
    const unitTime = /SECOND|MINUTE|HOUR/i.test(unit);
    return fmtDate(d, p.time || unitTime);
  }

  // Function renames applied when a word is followed by "("
  const FN = {
    NOW: 'qc_now', SYSDATE: 'qc_now', CURRENT_TIMESTAMP: 'qc_now', LOCALTIME: 'qc_now', CURDATE: 'qc_curdate', CURRENT_DATE: 'qc_curdate', CURTIME: 'qc_curtime',
    VERSION: 'qc_version', DATABASE: 'qc_database', SCHEMA: 'qc_database', USER: 'qc_user', CURRENT_USER: 'qc_user', SESSION_USER: 'qc_user', SYSTEM_USER: 'qc_user',
    CONCAT: 'qc_concat', CONCAT_WS: 'qc_concat_ws', CHAR_LENGTH: 'length', CHARACTER_LENGTH: 'length', LEFT: 'qc_left', RIGHT: 'qc_right', IF: 'iif',
    LAST_INSERT_ID: 'last_insert_rowid', ROW_COUNT: 'qc_row_count', DATE_FORMAT: 'qc_date_format', YEAR: 'qc_year', MONTH: 'qc_month', DAY: 'qc_day', DAYOFMONTH: 'qc_day',
    HOUR: 'qc_hour', MINUTE: 'qc_minute', SECOND: 'qc_second', DAYNAME: 'qc_dayname', MONTHNAME: 'qc_monthname', DAYOFWEEK: 'qc_dayofweek', DATEDIFF: 'qc_datediff',
    GREATEST: 'max', LEAST: 'min', RAND: 'qc_rand', SLEEP: 'qc_sleep', LCASE: 'lower', UCASE: 'upper', MID: 'substr', LOCATE: 'qc_locate', LPAD: 'qc_lpad', RPAD: 'qc_rpad',
    REVERSE: 'qc_reverse', FORMAT: 'qc_format', SUBSTRING_INDEX: 'qc_substring_index', TRUNCATE: 'qc_truncate', MOD: 'qc_mod', POW: 'qc_pow', POWER: 'qc_pow', SQRT: 'qc_sqrt',
    FLOOR: 'qc_floor', CEIL: 'qc_ceil', CEILING: 'qc_ceil', ANY_VALUE: 'qc_any_value', UNIX_TIMESTAMP: 'qc_unix_timestamp', MD5: 'qc_md5', SHA2: 'qc_sha2', SHA1: 'qc_sha1', SHA: 'qc_sha1',
    STR_TO_DATE: 'qc_str_to_date', LAST_DAY: 'qc_last_day', UTC_TIMESTAMP: 'qc_now', ISNULL: 'qc_isnull', BIN_TO_UUID: 'lower', UUID: 'qc_uuid', CHAR: 'char',
  };

  /* ------------------------------------------------------------------ */
  /* Session: one "connection" holding several databases                 */
  /* ------------------------------------------------------------------ */
  class Session {
    constructor(SQL, opts = {}) {
      this.SQL = SQL;
      this.dbs = new Map(); // name -> {db, inTx}
      this.current = null;
      this.vars = {}; // user variables (@x)
      this.prepared = {};
      this.safe = opts.safe !== undefined ? !!opts.safe : true;
      this.autocommit = true;
      this.cteDepth = 1000;
      this.trustCreators = false;
      this.warnings = [];
      this.lastAffected = -1;
      this.users = opts.users || [
        { user: 'root', host: 'localhost', plugin: 'caching_sha2_password', grants: ['GRANT ALL PRIVILEGES ON *.* TO `root`@`localhost` WITH GRANT OPTION'] },
        { user: 'mysql.infoschema', host: 'localhost', plugin: 'caching_sha2_password', grants: ['GRANT SELECT ON *.* TO `mysql.infoschema`@`localhost`'] },
        { user: 'mysql.session', host: 'localhost', plugin: 'caching_sha2_password', grants: ['GRANT SHUTDOWN, SUPER ON *.* TO `mysql.session`@`localhost`'] },
        { user: 'mysql.sys', host: 'localhost', plugin: 'caching_sha2_password', grants: ['GRANT USAGE ON *.* TO `mysql.sys`@`localhost`'] },
      ];
      this.datasets = opts.datasets || {};
      this.onChange = opts.onChange || null;
    }

    /* ---------- database management ---------- */
    _prep(db, name) {
      const self = this;
      db.run('PRAGMA foreign_keys = ON');
      const fn = (n, f) => { Object.defineProperty(f, 'length', { value: -1 }); return db.create_function(n, f); }; // -1 = any number of arguments
      fn('qc_now', () => nowStr());
      fn('qc_curdate', () => nowStr().slice(0, 10));
      fn('qc_curtime', () => nowStr().slice(11));
      fn('qc_version', () => '8.0.36 (QueryCraft: SQLite ' + self.sqliteVersion + ' in your browser)');
      fn('qc_database', () => self.current);
      fn('qc_user', () => 'root@localhost');
      fn('qc_row_count', () => self.lastAffected);
      const concat = function () { const a = [...arguments]; if (a.some((x) => x == null)) return null; return a.map(String).join(''); };
      fn('qc_concat', concat);
      const concatWs = function () { const a = [...arguments]; if (a[0] == null) return null; return a.slice(1).filter((x) => x != null).map(String).join(a[0]); };
      fn('qc_concat_ws', concatWs);
      fn('qc_left', (s, n) => (s == null || n == null ? null : String(s).slice(0, Math.max(0, n))));
      fn('qc_right', (s, n) => (s == null || n == null ? null : n <= 0 ? '' : String(s).slice(-n)));
      fn('qc_date_format', (d, f) => myDateFormat(d, f));
      const part = (k) => (d) => { const p = parseDate(d); return p ? k(p.d) : null; };
      fn('qc_year', part((d) => d.getFullYear()));
      fn('qc_month', part((d) => d.getMonth() + 1));
      fn('qc_day', part((d) => d.getDate()));
      fn('qc_hour', part((d) => d.getHours()));
      fn('qc_minute', part((d) => d.getMinutes()));
      fn('qc_second', part((d) => d.getSeconds()));
      fn('qc_dayname', part((d) => DAYS[d.getDay()]));
      fn('qc_monthname', part((d) => MONTHS[d.getMonth()]));
      fn('qc_dayofweek', part((d) => d.getDay() + 1));
      fn('qc_last_day', part((d) => fmtDate(new Date(d.getFullYear(), d.getMonth() + 1, 0), false)));
      fn('qc_datediff', (a, b) => { const x = parseDate(a), y = parseDate(b); if (!x || !y) return null; const ux = Date.UTC(x.d.getFullYear(), x.d.getMonth(), x.d.getDate()), uy = Date.UTC(y.d.getFullYear(), y.d.getMonth(), y.d.getDate()); return Math.round((ux - uy) / 864e5); });
      fn('qc_date_add', (d, n, u) => dateAdd(d, n, u));
      fn('qc_timestampdiff', (u, a, b) => { const x = parseDate(a), y = parseDate(b); if (!x || !y) return null; const ms = y.d - x.d; const div = { SECOND: 1e3, MINUTE: 6e4, HOUR: 36e5, DAY: 864e5, WEEK: 6048e5 }[String(u).toUpperCase()]; if (div) return Math.trunc(ms / div); const months = (y.d.getFullYear() - x.d.getFullYear()) * 12 + y.d.getMonth() - x.d.getMonth(); return String(u).toUpperCase() === 'YEAR' ? Math.trunc(months / 12) : months; });
      fn('qc_unix_timestamp', (d) => { const p = d == null ? { d: new Date() } : parseDate(d); return p ? Math.floor(p.d.getTime() / 1000) : null; });
      fn('qc_str_to_date', (s) => { const p = parseDate(s); return p ? fmtDate(p.d, p.time) : null; });
      fn('qc_rand', () => Math.random());
      fn('qc_intround', (x) => (typeof x === 'number' && !Number.isInteger(x) ? Math.round(x) : x));
      fn('qc_sleep', () => 0);
      fn('qc_isnull', (x) => (x == null ? 1 : 0));
      fn('qc_locate', (sub, s) => (sub == null || s == null ? null : String(s).toLowerCase().indexOf(String(sub).toLowerCase()) + 1));
      fn('qc_lpad', (s, n, p) => (s == null ? null : String(s).padStart(n, p).slice(0, n)));
      fn('qc_rpad', (s, n, p) => (s == null ? null : String(s).padEnd(n, p).slice(0, n)));
      fn('qc_reverse', (s) => (s == null ? null : [...String(s)].reverse().join('')));
      fn('qc_format', (x, d) => (x == null ? null : Number(x).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 })));
      fn('qc_substring_index', (s, delim, c) => { if (s == null) return null; const parts = String(s).split(delim); return c >= 0 ? parts.slice(0, c).join(delim) : parts.slice(c).join(delim); });
      fn('qc_truncate', (x, d) => (x == null ? null : Math.trunc(x * 10 ** d) / 10 ** d));
      fn('qc_mod', (a, b) => (a == null || b == null || b == 0 ? null : a % b));
      fn('qc_pow', (a, b) => (a == null || b == null ? null : Math.pow(a, b)));
      fn('qc_sqrt', (a) => (a == null || a < 0 ? null : Math.sqrt(a)));
      fn('qc_floor', (a) => (a == null ? null : Math.floor(a)));
      fn('qc_ceil', (a) => (a == null ? null : Math.ceil(a)));
      fn('qc_md5', (s) => (s == null ? null : QC.md5(String(s))));
      fn('qc_sha2', (s) => (s == null ? null : QC.sha256(String(s))));
      fn('qc_sha1', (s) => (s == null ? null : 'sha1-not-available-use-sha2'));
      fn('qc_uuid', () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)));
      fn('regexp', (p, s) => { if (p == null || s == null) return null; try { return new RegExp(p, 'i').test(String(s)) ? 1 : 0; } catch (e) { return 0; } });
      db.create_aggregate('qc_any_value', { init: () => ({ set: false, v: null }), step: (st, v) => (st.set ? st : { set: true, v }), finalize: (st) => st.v });
      // meta tables
      db.run('CREATE TABLE IF NOT EXISTS __qc_meta (kind TEXT, name TEXT COLLATE NOCASE, json TEXT, PRIMARY KEY (kind, name))');
      // user-defined functions stored in this database
      const res = db.exec("SELECT name, json FROM __qc_meta WHERE kind = 'routine'");
      if (res.length) for (const [rname, json] of res[0].values) { const r = JSON.parse(json); if (r.type === 'FUNCTION') this._registerFunction(db, r); }
      return db;
    }

    get sqliteVersion() {
      if (!this._sv) { const d = new this.SQL.Database(); this._sv = d.exec('select sqlite_version()')[0].values[0][0]; d.close(); }
      return this._sv;
    }

    hasDb(name) { return this.dbs.has(String(name).toLowerCase()); }
    dbNames() { return [...this.dbs.keys()]; }
    getDb(name) { const e = this.dbs.get(String(name || this.current || '').toLowerCase()); return e ? e.db : null; }
    entry(name) { return this.dbs.get(String(name || this.current || '').toLowerCase()); }

    createDb(name, bytes) {
      name = String(name).toLowerCase();
      const db = bytes ? new this.SQL.Database(bytes) : new this.SQL.Database();
      this._prep(db, name);
      this.dbs.set(name, { db, inTx: false, name });
      return db;
    }
    dropDb(name) {
      name = String(name).toLowerCase();
      const e = this.dbs.get(name);
      if (e) { try { e.db.close(); } catch (x) { /* ignore */ } }
      this.dbs.delete(name);
      if (this.current === name) this.current = null;
    }
    exportDb(name) {
      const e = this.entry(name);
      if (!e || e.inTx) return null;
      const bytes = e.db.export();
      this._prep(e.db, e.name); // export() re-opens the handle: register functions again
      return bytes;
    }
    use(name) { if (!this.hasDb(name)) fail(1049, `Unknown database '${name}'`); this.current = String(name).toLowerCase(); }

    /* ---------- running text ---------- */
    run(text, opts = {}) {
      const stmts = splitStatements(text);
      const results = [];
      let stopped = false;
      for (let k = 0; k < stmts.length; k++) {
        const st = stmts[k];
        const t0 = performance.now();
        try {
          const rs = this.exec(st.sql);
          const ms = performance.now() - t0;
          for (const r of rs) { r.sql = r.sql || st.sql; if (r.ms == null) r.ms = ms; results.push(r); }
        } catch (e) {
          results.push(this._errResult(e, st.sql));
          if (k < stmts.length - 1 && !opts.continueOnError) { stopped = true; results.push({ type: 'note', text: `Stopped after the error. ${stmts.length - k - 1} later statement(s) were not run.` }); }
          if (!opts.continueOnError) break;
        }
      }
      if (this.onChange) this.onChange(this);
      return { results, stopped, count: stmts.length };
    }
    _errResult(e, sql) {
      if (e instanceof MyErr) {
        const meta = ERR[e.code];
        return { type: 'error', sql, code: e.code, state: e.state, text: e.text, hint: e.hint || (meta && meta[2]) || '', label: e.code ? `ERROR ${e.code} (${e.state}): ${e.text}` : e.text };
      }
      const m = this.mapSqliteError(e, {});
      const meta = ERR[m.code];
      return { type: 'error', sql, code: m.code, state: m.state, text: m.text, hint: (meta && meta[2]) || '', label: m.code ? `ERROR ${m.code} (${m.state}): ${m.text}` : m.text };
    }

    /* ---------- low level ---------- */
    _db() {
      const e = this.entry();
      if (!e) fail(1046, 'No database selected');
      return e.db;
    }
    _bind(extra) {
      const b = {};
      for (const k in this.vars) b['@' + k] = this.vars[k];
      if (extra) Object.assign(b, extra);
      return b;
    }
    _query(sqlite, extra, dbArg) { // returns {columns, rows}
      const db = dbArg || this._db();
      const st = db.prepare(sqlite);
      try {
        st.bind(this._bind(extra));
        const columns = st.getColumnNames();
        const rows = [];
        while (st.step()) rows.push(st.get());
        return { columns, rows };
      } finally { st.free(); }
    }
    _scalar(sqlite, extra, dbArg) { const r = this._query(sqlite, extra, dbArg); return r.rows.length ? r.rows[0][0] : null; }
    _run(sqlite, extra, dbArg) { const db = dbArg || this._db(); const st = db.prepare(sqlite); try { st.bind(this._bind(extra)); while (st.step()); } finally { st.free(); } return db.getRowsModified(); }

    meta(kind, name, dbArg) {
      const db = dbArg || this._db();
      const st = db.prepare('SELECT json FROM __qc_meta WHERE kind = ? AND name = ?');
      st.bind([kind, String(name)]);
      let out = null;
      if (st.step()) out = JSON.parse(st.get()[0]);
      st.free();
      return out;
    }
    setMeta(kind, name, obj, dbArg) {
      const db = dbArg || this._db();
      if (obj == null) db.run('DELETE FROM __qc_meta WHERE kind = ? AND name = ?', [kind, String(name)]);
      else db.run('INSERT OR REPLACE INTO __qc_meta (kind, name, json) VALUES (?, ?, ?)', [kind, String(name), JSON.stringify(obj)]);
    }
    objType(name, dbArg) { // 'table' | 'view' | null
      const db = dbArg || this._db();
      const st = db.prepare("SELECT type, name FROM sqlite_master WHERE type IN ('table','view') AND lower(name) = lower(?)");
      st.bind([String(name)]);
      let out = null;
      if (st.step()) { const r = st.get(); out = { type: r[0], name: r[1] }; }
      st.free();
      return out;
    }
    userTables(dbArg, includeViews = true) {
      const db = dbArg || this._db();
      const r = db.exec(`SELECT name, type FROM sqlite_master WHERE type IN ('table'${includeViews ? ",'view'" : ''}) AND name NOT LIKE '\\_\\_qc%' ESCAPE '\\' AND name NOT LIKE 'sqlite_%' ORDER BY name`);
      return r.length ? r[0].values.map((v) => ({ name: v[0], type: v[1] })) : [];
    }
    tableMeta(name, dbArg) {
      const m = this.meta('table', name, dbArg);
      if (m) return m;
      // table without meta (should not happen): build from pragma
      const db = dbArg || this._db();
      const info = db.exec(`PRAGMA table_info(${qi(name)})`);
      if (!info.length) return null;
      return { name, cols: info[0].values.map((v) => ({ name: v[1], type: String(v[2]).toLowerCase(), base: String(v[2]).toUpperCase(), notnull: !!v[3], def: v[4], pk: !!v[5] })), pk: [], uniques: [], fks: [], checks: [] };
    }
    columnsOf(name, dbArg) {
      const db = dbArg || this._db();
      const r = db.exec(`PRAGMA table_info(${qi(name)})`);
      return r.length ? r[0].values.map((v) => v[1]) : [];
    }
    allColumnNames(dbArg) {
      const set = new Set();
      for (const t of this.userTables(dbArg)) for (const c of this.columnsOf(t.name, dbArg)) set.add(c.toLowerCase());
      return set;
    }
    keyColumns(table, dbArg) { // primary key + first column of every index + FK columns (InnoDB indexes those)
      const db = dbArg || this._db();
      const keys = new Set();
      const m = this.tableMeta(table, db);
      if (m) {
        (m.pk || []).forEach((c) => keys.add(c.toLowerCase()));
        m.cols.forEach((c) => { if (c.pk || c.ai) keys.add(c.name.toLowerCase()); });
        (m.fks || []).forEach((f) => keys.add(f.cols[0].toLowerCase()));
        (m.uniques || []).forEach((u) => keys.add(u.cols[0].toLowerCase()));
      }
      const il = db.exec(`PRAGMA index_list(${qi(table)})`);
      if (il.length) for (const v of il[0].values) { const ii = db.exec(`PRAGMA index_info(${qi(v[1])})`); if (ii.length && ii[0].values[0][2]) keys.add(String(ii[0].values[0][2]).toLowerCase()); }
      return keys;
    }
    referencingTables(table, dbArg) { // [{table, fk}] child tables pointing to `table`
      const out = [];
      for (const t of this.userTables(dbArg, false)) {
        const m = this.tableMeta(t.name, dbArg);
        for (const fk of (m && m.fks) || []) if (fk.ref.toLowerCase() === String(table).toLowerCase() && t.name.toLowerCase() !== String(table).toLowerCase()) out.push({ table: t.name, fk });
      }
      return out;
    }

    /* ---------- MySQL -> SQLite expression translation ---------- */
    toSqlite(sql) {
      const T = tokenize(sql);
      const S = sigOf(T);
      const edits = [];
      const add = (s, e, txt) => edits.push([s, e, txt]);
      for (const t of T) if (t.t === 'cm') add(t.s, t.e, ' ');
      const lhsStart = (k) => { // index in S of start of operand ending at S[k]
        let j = k;
        if (S[j].t === ')') {
          let d = 0;
          for (; j >= 0; j--) { if (S[j].t === ')') d++; if (S[j].t === '(') { d--; if (d === 0) break; } }
          if (j > 0 && S[j - 1].t === 'w') j--;
          return j;
        }
        while (j >= 2 && S[j - 1].t === '.' && (S[j - 2].t === 'w' || S[j - 2].t === 'qid')) j -= 2;
        return j;
      };
      for (let k = 0; k < S.length; k++) {
        const t = S[k], prev = S[k - 1], next = S[k + 1];
        if (t.t === 'str') {
          if (t.q === '"' || /\\/.test(t.v)) add(t.s, t.e, sq(decodeMy(t)));
          if (prev && prev.t === 'w' && (prev.u === 'LIKE') && /\\[%_]/.test(t.v) && !(next && next.u === 'ESCAPE')) add(t.e, t.e, " ESCAPE '\\'");
          continue;
        }
        if (t.t === 'var') {
          if (t.v.startsWith('@@')) add(t.s, t.e, this._sysVar(t.v.slice(2)));
          else if (/^@['`"]/.test(t.v)) add(t.s, t.e, '@' + t.v.slice(2, -1).replace(/\W/g, '_'));
          continue;
        }
        if (t.t === 'op') {
          if (t.v === '<=>') add(t.s, t.e, ' IS ');
          else if (t.v === '&&') add(t.s, t.e, ' AND ');
          else if (t.v === '||') add(t.s, t.e, ' OR ');
          else if (t.v === '/') add(t.s, t.e, ' * 1.0 / ');
          else if (t.v === ':=') add(t.s, t.e, ' = ');
          continue;
        }
        if (t.t !== 'w') continue;
        const u = t.u;
        if (u === 'INTERVAL' && prev && prev.t === 'op' && (prev.v === '+' || prev.v === '-') && k >= 2) {
          // expr +/- INTERVAL n UNIT
          const ls = lhsStart(k - 2);
          let j = k + 1;
          const nToks = [];
          while (j < S.length && !(S[j].t === 'w' && /^(SECOND|MINUTE|HOUR|DAY|WEEK|MONTH|QUARTER|YEAR)S?$/.test(S[j].u))) { nToks.push(S[j]); j++; }
          if (j >= S.length) fail(1064, "You have an error in your SQL syntax near 'INTERVAL'");
          const unit = S[j].u.replace(/S$/, '');
          const lhs = this.toSqlite(sql.slice(S[ls].s, S[k - 2].e));
          const nTxt = this.toSqlite(textOf(sql, nToks));
          for (let q = edits.length - 1; q >= 0; q--) if (edits[q][0] >= S[ls].s) edits.splice(q, 1);
          add(S[ls].s, S[j].e, `qc_date_add(${lhs}, ${prev.v === '-' ? '-' : ''}(${nTxt}), '${unit}')`);
          k = j;
          continue;
        }
        if ((u === 'DATE_ADD' || u === 'DATE_SUB' || u === 'ADDDATE' || u === 'SUBDATE') && next && next.t === '(') {
          const close = matchParen(S, k + 1);
          const parts = splitTop(S, k + 2, close);
          if (parts.length === 2) {
            const a = this.toSqlite(textOf(sql, parts[0]));
            const p2 = parts[1];
            let nTxt, unit = 'DAY';
            if (p2[0].u === 'INTERVAL') { unit = p2[p2.length - 1].u.replace(/S$/, ''); nTxt = this.toSqlite(textOf(sql, p2.slice(1, -1))); }
            else nTxt = this.toSqlite(textOf(sql, p2));
            add(t.s, S[close].e, `qc_date_add(${a}, ${/SUB/.test(u) ? '-' : ''}(${nTxt}), '${unit}')`);
            k = close;
            continue;
          }
        }
        if (u === 'TIMESTAMPDIFF' && next && next.t === '(' && S[k + 2] && S[k + 2].t === 'w') {
          add(t.s, S[k + 2].e, `qc_timestampdiff('${S[k + 2].u}'`);
          k += 2;
          continue;
        }
        if ((u === 'ANY' || u === 'SOME' || u === 'ALL') && prev && prev.t === 'op' && CMP.has(prev.v) && next && next.t === '(' && S[k + 2] && (S[k + 2].u === 'SELECT' || S[k + 2].u === 'WITH')) {
          const close = matchParen(S, k + 1);
          const ls = lhsStart(k - 2);
          const lhs = this.toSqlite(sql.slice(S[ls].s, S[k - 2].e));
          const sub = this.toSqlite(sql.slice(S[k + 2].s, S[close - 1].e));
          const op = prev.v === '!=' ? '<>' : prev.v;
          let rep;
          if (op === '=' && u !== 'ALL') rep = `${lhs} IN (${sub})`;
          else if (op === '<>' && u === 'ALL') rep = `${lhs} NOT IN (${sub})`;
          else {
            let col;
            try { const st = this._db().prepare(sub); col = st.getColumnNames()[0]; st.free(); } catch (e) { fail(0, 'ANY / ALL with a correlated subquery is not supported in the browser lab. Rewrite it with EXISTS / NOT EXISTS.'); }
            const inner = `(SELECT ${qi(col)} AS __qv FROM (${sub})) AS __q`;
            rep = u === 'ALL' ? `NOT EXISTS (SELECT 1 FROM ${inner} WHERE (${lhs} ${op} __q.__qv) IS NOT 1)` : `EXISTS (SELECT 1 FROM ${inner} WHERE ${lhs} ${op} __q.__qv)`;
          }
          for (let q = edits.length - 1; q >= 0; q--) if (edits[q][0] >= S[ls].s) edits.splice(q, 1);
          add(S[ls].s, S[close].e, rep);
          k = close;
          continue;
        }
        if (u === 'FULL' && next && (next.u === 'OUTER' || next.u === 'JOIN')) {
          fail(1064, `You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '${sql.slice(next.s, next.s + 40)}'`, { hint: 'MySQL has no FULL OUTER JOIN. Combine a LEFT JOIN and a RIGHT JOIN with UNION (see Day 6).' });
        }
        if (next && next.t === '(' && FN[u] && !(prev && prev.t === '.')) { add(t.s, t.e, FN[u]); continue; }
        if ((u === 'CURRENT_TIMESTAMP' || u === 'LOCALTIMESTAMP' || u === 'LOCALTIME') && !(next && next.t === '(')) { add(t.s, t.e, 'qc_now()'); continue; }
        if (u === 'CURRENT_DATE' && !(next && next.t === '(')) { add(t.s, t.e, 'qc_curdate()'); continue; }
        if (u === 'CURRENT_USER' && !(next && next.t === '(')) { add(t.s, t.e, 'qc_user()'); continue; }
        if (u === 'RLIKE') { add(t.s, t.e, 'REGEXP'); continue; }
        if (u === 'GROUP_CONCAT' && next && next.t === '(') {
          const close = matchParen(S, k + 1);
          let depth = 0, ordAt = -1, sepAt = -1;
          for (let q = k + 2; q < close; q++) {
            if (S[q].t === '(') depth++; else if (S[q].t === ')') depth--;
            else if (depth === 0 && S[q].u === 'ORDER' && S[q + 1] && S[q + 1].u === 'BY' && ordAt < 0) ordAt = q;
            else if (depth === 0 && S[q].u === 'SEPARATOR') sepAt = q;
          }
          const exprEnd = [ordAt, sepAt, close].filter((x) => x >= 0).sort((a, b) => a - b)[0];
          let exprToks = S.slice(k + 2, exprEnd);
          let distinct = false;
          if (exprToks[0] && exprToks[0].u === 'DISTINCT') { distinct = true; exprToks = exprToks.slice(1); }
          if (!exprToks.length) fail(1064, "You have an error in your SQL syntax near 'GROUP_CONCAT()'");
          const expr = this.toSqlite(textOf(sql, exprToks));
          const order = ordAt >= 0 ? ' ' + this.toSqlite(textOf(sql, S.slice(ordAt, sepAt > ordAt ? sepAt : close))) : '';
          const sep = sepAt >= 0 && S[sepAt + 1] ? sq(decodeMy(S[sepAt + 1])) : "','";
          const rep2 = distinct ? `replace(group_concat(DISTINCT ${expr}${order}), ',', ${sep})` : `group_concat(${expr}, ${sep}${order})`;
          add(t.s, S[close].e, rep2);
          k = close;
          continue;
        }
        if (u === 'ROLLUP' && prev && prev.u === 'WITH') fail(1235, "This browser lab doesn't support 'WITH ROLLUP' (real MySQL does). Get the same subtotals by adding a UNION ALL query that groups by fewer columns.");
        if (u === 'SEPARATOR') { add(t.s, t.e, ','); continue; }
        if (u === 'STRAIGHT_JOIN') { add(t.s, t.e, 'JOIN'); continue; }
        if (u === 'SQL_CALC_FOUND_ROWS' || u === 'HIGH_PRIORITY' || u === 'SQL_NO_CACHE' || u === 'SQL_CACHE') { add(t.s, t.e, ''); continue; }
        if (u === 'FOR' && next && next.u === 'UPDATE' && t.d === 0) { add(t.s, next.e, ''); k++; continue; }
        if (u === 'LOCK' && next && next.u === 'IN') { const j = k + 3; if (S[j] && S[j].u === 'MODE') { add(t.s, S[j].e, ''); k = j; continue; } }
        if ((u === 'SIGNED' || u === 'UNSIGNED') && prev && prev.u === 'AS') { add(t.s, t.e, 'INTEGER'); if (next && next.u === 'INTEGER') { add(next.s, next.e, ''); k++; } continue; }
        if ((u === 'CHAR' || u === 'NCHAR') && prev && prev.u === 'AS') { add(t.s, t.e, 'TEXT'); continue; }
        if (u === 'DECIMAL' && prev && prev.u === 'AS') { if (next && next.t === '(') { const c = matchParen(S, k + 1); add(t.s, S[c].e, 'REAL'); k = c; } else add(t.s, t.e, 'REAL'); continue; }
        if (u === 'XOR') { add(t.s, t.e, '<>'); continue; }
        if (u === 'DIV') { add(t.s, t.e, '/'); continue; }
      }
      // apply edits right to left
      edits.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
      let out = sql;
      let lastStart = Infinity;
      for (const [s, e, txt] of edits) {
        if (e > lastStart) continue;
        out = out.slice(0, s) + txt + out.slice(e);
        lastStart = s;
      }
      return out;
    }
    _sysVar(name) {
      const n = name.toLowerCase().replace(/^(session|global|local)\./, '');
      const v = {
        autocommit: this.autocommit ? 1 : 0, sql_safe_updates: this.safe ? 1 : 0, version: sq('8.0.36'), version_comment: sq('QueryCraft browser lab'), port: 3306,
        hostname: sq('localhost'), cte_max_recursion_depth: this.cteDepth, transaction_isolation: sq('REPEATABLE-READ'), tx_isolation: sq('REPEATABLE-READ'),
        sql_mode: sq('ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION'),
        character_set_server: sq('utf8mb4'), collation_server: sq('utf8mb4_0900_ai_ci'), default_storage_engine: sq('InnoDB'), log_bin_trust_function_creators: this.trustCreators ? 1 : 0,
        secure_file_priv: sq('/var/lib/mysql-files/'), local_infile: 0, bind_address: sq('127.0.0.1'), foreign_key_checks: 1, time_zone: sq('SYSTEM'), max_connections: 151, log_bin: 1,
      }[n];
      return v === undefined ? 'NULL' : String(v);
    }

    /* ---------- error mapping ---------- */
    mapSqliteError(e, ctx) {
      const msg = String((e && e.message) || e);
      let m;
      const r = (code, text) => ({ code, state: (ERR[code] && ERR[code][0]) || 'HY000', text });
      if ((m = /§(\d+)§([0-9A-Z]{5})§([\s\S]*)$/.exec(msg))) return { code: +m[1], state: m[2], text: m[3] };
      if ((m = /UNIQUE constraint failed: ([\w.]+)/.exec(msg))) {
        const [tb, col] = m[1].split('.');
        const tm = ctx.table ? null : null;
        const keyName = col && this._isPk(tb, col) ? 'PRIMARY' : (this._uniqueName(tb, col) || col);
        return r(1062, `Duplicate entry${ctx.dupValue != null ? ` '${ctx.dupValue}'` : ''} for key '${tb}.${keyName}'`);
      }
      if ((m = /NOT NULL constraint failed: ([\w.]+)/.exec(msg))) {
        const col = m[1].split('.').pop();
        if (ctx.alter) return r(1138, 'Invalid use of NULL value');
        if (ctx.insertCols && !ctx.insertCols.includes(col.toLowerCase())) return r(1364, `Field '${col}' doesn't have a default value`);
        return r(1048, `Column '${col}' cannot be null`);
      }
      if ((m = /CHECK constraint failed: (\S+)/.exec(msg))) {
        const name = m[1].replace(/^"|"$/g, '');
        const k = /^__(len|int|num|range|date|dtime|enum|json)__(.+)$/.exec(name);
        if (k) {
          const col = k[2];
          if (k[1] === 'len') return ctx.alter ? r(1265, `Data truncated for column '${col}' at row 1`) : r(1406, `Data too long for column '${col}' at row 1`);
          if (k[1] === 'int') return r(1366, `Incorrect integer value for column '${col}' at row 1`);
          if (k[1] === 'num') return r(1366, `Incorrect decimal value for column '${col}' at row 1`);
          if (k[1] === 'range') return r(1264, `Out of range value for column '${col}' at row 1`);
          if (k[1] === 'date') return r(1292, `Incorrect date value for column '${col}' at row 1`);
          if (k[1] === 'dtime') return r(1292, `Incorrect datetime value for column '${col}' at row 1`);
          if (k[1] === 'enum') return r(1265, `Data truncated for column '${col}' at row 1`);
          if (k[1] === 'json') return r(3140, `Invalid JSON text for column '${col}'`);
        }
        return r(3819, `Check constraint '${name}' is violated.`);
      }
      if (/FOREIGN KEY constraint failed/.test(msg)) {
        if (ctx.kind === 'DELETE' || ctx.parentSide) {
          const ref = ctx.table ? this.referencingTables(ctx.table)[0] : null;
          return r(1451, 'Cannot delete or update a parent row: a foreign key constraint fails' + (ref ? ` (\`${this.current}\`.\`${ref.table}\`, CONSTRAINT \`${ref.fk.name}\` FOREIGN KEY (\`${ref.fk.cols.join('`, `')}\`) REFERENCES \`${ref.fk.ref}\` (\`${ref.fk.refCols.join('`, `')}\`))` : ''));
        }
        const tm = ctx.table ? this.meta('table', ctx.table) : null;
        const fk = tm && tm.fks && tm.fks[0];
        return r(1452, 'Cannot add or update a child row: a foreign key constraint fails' + (fk ? ` (\`${this.current}\`.\`${tm.name}\`, CONSTRAINT \`${fk.name}\` FOREIGN KEY (\`${fk.cols.join('`, `')}\`) REFERENCES \`${fk.ref}\` (\`${fk.refCols.join('`, `')}\`)${fk.onDelete ? ' ON DELETE ' + fk.onDelete : ''})` : ''));
      }
      if ((m = /no such table: (?:main\.)?([\w.]+)/.exec(msg))) return r(1146, `Table '${this.current}.${m[1]}' doesn't exist`);
      if ((m = /(\d+)(?:st|nd|rd|th) (ORDER|GROUP) BY term out of range/.exec(msg))) {
        let term = '?';
        const mm = ctx.sql && new RegExp(m[2] + '\\s+BY\\s+([\\s\\S]*)', 'i').exec(ctx.sql);
        if (mm) { const t = mm[1].split(/\b(?:LIMIT|HAVING|ORDER|UNION)\b|--|#|;/i)[0].split(',')[+m[1] - 1]; if (t) term = t.replace(/\b(ASC|DESC)\b/i, '').trim(); }
        return r(1054, `Unknown column '${term}' in '${m[2].toLowerCase()} clause'`);
      }
      if ((m = /no such column: ([\w."]+)/.exec(msg))) return r(1054, `Unknown column '${m[1]}' in '${ctx.where ? 'where clause' : 'field list'}'`);
      if ((m = /(?:table|view|index) "?([\w]+)"? already exists|there is already (?:a table|another table or index) (?:named|with this name:) ([\w]+)/.exec(msg))) {
        if (/^index/.test(msg)) return r(1061, `Duplicate key name '${String(m[1]).replace(/^.*__/, '')}'`);
        return r(1050, `Table '${m[1] || m[2]}' already exists`);
      }
      if ((m = /ambiguous column name: ([\w.]+)/.exec(msg))) return r(1052, `Column '${m[1]}' in ${ctx.where ? 'where clause' : 'field list'} is ambiguous`);
      if (/misuse of aggregate/.test(msg)) return r(1111, 'Invalid use of group function');
      if (/do not have the same number of result columns/.test(msg)) return r(1222, 'The used SELECT statements have a different number of columns');
      if (/values were supplied|values for \d+ columns/.test(msg)) return r(1136, "Column count doesn't match value count at row 1");
      if ((m = /sub-select returns (\d+) columns/.test(msg))) return r(1241, 'Operand should contain 1 column(s)');
      if ((m = /row value misused/.test(msg))) return r(1241, 'Operand should contain 1 column(s)');
      if ((m = /no such function: (\w+)/.exec(msg))) return r(1305, `FUNCTION ${this.current}.${m[1]} does not exist`);
      if ((m = /no such index: (\w+)/.exec(msg))) return r(1091, `Can't DROP '${m[1].replace(/^.*__/, '')}'; check that column/key exists`);
      if ((m = /no such savepoint: (\w+)/.exec(msg))) return r(1305, `SAVEPOINT ${m[1]} does not exist`);
      if ((m = /near "([^"]*)": syntax error/.exec(msg))) return r(1064, `You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '${m[1]}'`);
      if (/incomplete input|unrecognized token/.test(msg)) return r(1064, "You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '' (the statement looks unfinished: check brackets and quotes)");
      if (/cannot modify .* because it is a view/.test(msg)) return r(1288, 'The target table of the UPDATE is not updatable');
      if (/too many SQL variables/.test(msg)) return { code: 0, state: '', text: msg };
      if (/interrupted/.test(msg)) return { code: 0, state: '', text: 'Query was interrupted (it ran too long for the browser lab).' };
      return { code: 0, state: 'HY000', text: 'Browser engine said: ' + msg };
    }
    _isPk(tb, col) { try { const m = this.meta('table', tb); return !!(m && m.cols.some((c) => c.name.toLowerCase() === String(col).toLowerCase() && (c.pk || c.ai)) || (m && m.pk && m.pk.length === 1 && m.pk[0].toLowerCase() === String(col).toLowerCase())); } catch (e) { return false; } }
    _uniqueName(tb, col) { try { const m = this.meta('table', tb); const u = m && m.uniques.find((x) => x.cols.map((c) => c.toLowerCase()).includes(String(col).toLowerCase())); return u && u.name; } catch (e) { return null; } }

    /* ---------- MySQL strictness checks (things SQLite would allow) ---------- */
    lint(sql, kind) {
      const T = tokenize(sql);
      const S = sigOf(T);
      if (!this.entry()) return; // no database: nothing to check against
      const db = this._db();
      const allCols = this.allColumnNames(db);
      // per SELECT keyword analysis
      for (let k = 0; k < S.length; k++) {
        if (S[k].u !== 'SELECT') continue;
        const d = S[k].d;
        // find clause boundaries at this depth
        const pos = {};
        let end = S.length;
        for (let j = k + 1; j < S.length; j++) {
          const t = S[j];
          if (t.d < d || (t.t === ')' && t.d === d - 1)) { end = j; break; }
          if (t.d !== d || t.t !== 'w') continue;
          if (t.u === 'UNION' || t.u === 'EXCEPT' || t.u === 'INTERSECT') { end = j; break; }
          if (t.u === 'FROM' && pos.from == null) pos.from = j;
          else if (t.u === 'WHERE' && pos.where == null) pos.where = j;
          else if (t.u === 'GROUP' && S[j + 1] && S[j + 1].u === 'BY' && pos.group == null) pos.group = j;
          else if (t.u === 'HAVING' && pos.having == null) pos.having = j;
          else if (t.u === 'ORDER' && S[j + 1] && S[j + 1].u === 'BY' && pos.order == null) pos.order = j;
          else if (t.u === 'LIMIT' && pos.limit == null) pos.limit = j;
          else if (t.u === 'WINDOW' && pos.window == null) pos.window = j;
        }
        const after = (p) => [pos.where, pos.group, pos.having, pos.order, pos.limit, pos.window, end].filter((x) => x != null && x > p).sort((a, b) => a - b)[0];
        const selEnd = pos.from != null ? pos.from : after(k);
        let selStart = k + 1;
        while (S[selStart] && /^(DISTINCT|ALL|DISTINCTROW|SQL_CALC_FOUND_ROWS|HIGH_PRIORITY|STRAIGHT_JOIN)$/.test(S[selStart].u || '')) selStart++;
        const items = splitTop(S, selStart, selEnd);
        const aliases = [];
        const itemInfo = items.map((it) => {
          let expr = it, alias = null;
          const asIdx = it.findIndex((t, i) => t.u === 'AS' && t.d === d);
          if (asIdx > 0) { alias = unq(it[asIdx + 1] && it[asIdx + 1].v); expr = it.slice(0, asIdx); }
          else if (it.length >= 2 && (it[it.length - 1].t === 'w' || it[it.length - 1].t === 'qid') && it[it.length - 2].t !== '.' && it[it.length - 2].t !== 'op' && !(AGG.has(it[it.length - 1].u)) && it[it.length - 1].d === d) {
            const last = it[it.length - 1];
            if (!/^(END|NULL|TRUE|FALSE)$/.test(last.u || '')) { alias = unq(last.v); expr = it.slice(0, -1); }
          }
          if (alias) aliases.push(alias);
          const outer = []; // tokens of this item that are not inside a scalar subquery
          for (let q = 0; q < expr.length; q++) {
            if (expr[q].t === '(' && expr[q + 1] && expr[q + 1].u === 'SELECT') { let dd = 0; for (; q < expr.length; q++) { if (expr[q].t === '(') dd++; else if (expr[q].t === ')' && --dd === 0) break; } continue; }
            outer.push(expr[q]);
          }
          const hasAgg = outer.some((t, i) => t.t === 'w' && AGG.has(t.u) && outer[i + 1] && outer[i + 1].t === '(');
          const hasSub = expr.some((t) => t.u === 'SELECT');
          const hasOver = expr.some((t) => t.u === 'OVER');
          let col = null;
          if (expr.length === 1 && (expr[0].t === 'w' || expr[0].t === 'qid') && !/^(NULL|TRUE|FALSE)$/.test(expr[0].u || '')) col = unq(expr[0].v);
          else if (expr.length === 3 && expr[1].t === '.' && (expr[2].t === 'w' || expr[2].t === 'qid')) col = unq(expr[2].v);
          return { expr, alias, hasAgg, hasSub, hasOver, col };
        });
        // 1054: alias used in WHERE
        if (pos.where != null) {
          const wEnd = after(pos.where);
          for (let j = pos.where + 1; j < wEnd; j++) {
            const t = S[j];
            if ((t.t === 'w' || t.t === 'qid') && t.d === d && !(S[j - 1] && S[j - 1].t === '.') && !(S[j + 1] && (S[j + 1].t === '.' || S[j + 1].t === '('))) {
              const nm = unq(t.v).toLowerCase();
              if (aliases.some((a) => a && a.toLowerCase() === nm) && !allCols.has(nm)) fail(1054, `Unknown column '${unq(t.v)}' in 'where clause'`, { hint: "A column alias does not exist yet when WHERE runs (WHERE runs before SELECT). Repeat the expression, or filter in an outer query. Aliases do work in ORDER BY." });
            }
          }
        }
        // 1248 derived table alias + 1235 LIMIT in IN-subquery
        // ONLY_FULL_GROUP_BY
        const isAggQuery = itemInfo.some((x) => x.hasAgg);
        if (pos.group != null) {
          const gEnd = after(pos.group + 1);
          const gItems = splitTop(S, pos.group + 2, gEnd).map((g) => g.filter((t) => !(t.u === 'ASC' || t.u === 'DESC' || t.u === 'WITH' || t.u === 'ROLLUP')));
          const gNames = new Set();
          let gHasPk = false;
          const gNums = new Set();
          for (const g of gItems) {
            if (g.length === 1 && g[0].t === 'num') gNums.add(+g[0].v);
            const last = g[g.length - 1];
            if (last && (last.t === 'w' || last.t === 'qid')) {
              const nm = unq(last.v).toLowerCase();
              gNames.add(nm);
              if (g.length <= 3) {
                for (const tb of this.userTables(db, false)) { const m = this.meta('table', tb.name, db); if (m && ((m.pk && m.pk.length === 1 && m.pk[0].toLowerCase() === nm) || m.cols.some((c) => (c.ai || c.pk) && c.name.toLowerCase() === nm))) { if (this.columnsOf(tb.name, db).length) gHasPk = true; } }
              }
            }
            g.filter((t) => t.t === 'w' || t.t === 'qid').forEach((t) => gNames.add(unq(t.v).toLowerCase()));
          }
          if (!gHasPk) itemInfo.forEach((it, idx) => {
            if (!it.col || it.hasAgg || it.hasSub || it.hasOver) return;
            const nm = it.col.toLowerCase();
            if (gNames.has(nm) || gNums.has(idx + 1) || (it.alias && gNames.has(it.alias.toLowerCase()))) return;
            if (!allCols.has(nm)) return;
            const tb = this.userTables(db).find((t) => this.columnsOf(t.name, db).some((c) => c.toLowerCase() === nm));
            fail(1055, `Expression #${idx + 1} of SELECT list is not in GROUP BY clause and contains nonaggregated column '${this.current}.${tb ? tb.name : '?'}.${it.col}' which is not functionally dependent on columns in GROUP BY clause; this is incompatible with sql_mode=only_full_group_by`, { hint: 'Every column in SELECT must be inside an aggregate or listed in GROUP BY. Use GROUP_CONCAT(col) to list the values, or ANY_VALUE(col) for one sample.' });
          });
        } else if (isAggQuery) {
          itemInfo.forEach((it, idx) => {
            if (!it.col || it.hasAgg || it.hasSub || it.hasOver) return;
            const nm = it.col.toLowerCase();
            if (!allCols.has(nm)) return;
            const tb = this.userTables(db).find((t) => this.columnsOf(t.name, db).some((c) => c.toLowerCase() === nm));
            fail(1140, `In aggregated query without GROUP BY, expression #${idx + 1} of SELECT list contains nonaggregated column '${this.current}.${tb ? tb.name : '?'}.${it.col}'; this is incompatible with sql_mode=only_full_group_by`, { hint: 'An aggregate turns all rows into one row, so a plain column has no single value. Add GROUP BY that column.' });
          });
        }
        // 1111 aggregate in WHERE (SQLite says misuse too, but check here for clarity)
      }
      // derived tables need aliases; LIMIT inside IN (subquery)
      for (let k = 0; k < S.length; k++) {
        const t = S[k];
        if (t.t === '(' && S[k + 1] && (S[k + 1].u === 'SELECT' || S[k + 1].u === 'WITH')) {
          const close = matchParen(S, k);
          const prev = S[k - 1];
          if (prev && (prev.u === 'FROM' || prev.u === 'JOIN' || (prev.t === ',' && this._inFromList(S, k)))) {
            const nx = S[close + 1];
            if (!nx || nx.t === ';' || nx.t === ')' || nx.t === ',' || (nx.t === 'w' && /^(WHERE|GROUP|ORDER|LIMIT|JOIN|INNER|LEFT|RIGHT|CROSS|ON|USING|UNION|HAVING|NATURAL|WINDOW)$/.test(nx.u))) fail(1248, 'Every derived table must have its own alias', { hint: 'A subquery in FROM is a temporary table, and MySQL needs a name for it: ( ... ) AS t' });
          }
          if (prev && prev.u === 'IN' || (prev && /^(ANY|SOME|ALL)$/.test(prev.u || ''))) {
            for (let j = k + 1; j < close; j++) if (S[j].u === 'LIMIT' && S[j].d === t.d + 1) fail(1235, "This version of MySQL doesn't yet support 'LIMIT & IN/ALL/ANY/SOME subquery'");
          }
          // 1242 scalar subquery returning many rows
          if (prev && ((prev.t === 'op' && CMP.has(prev.v)) )) {
            const sub = this.toSqlite(sql.slice(S[k + 1].s, S[close - 1].e));
            let cnt = null;
            try { cnt = this._scalar(`SELECT COUNT(*) FROM (${sub})`); } catch (e) { cnt = null; }
            if (cnt != null && cnt > 1) {
              const pp = S[k - 2];
              if (!(pp && pp.t === 'w' && /^(ANY|SOME|ALL)$/.test(pp.u))) fail(1242, 'Subquery returns more than 1 row', { hint: 'With = (or <, >) the subquery must return one value. Use IN for a list, or make the subquery return one row (MAX, LIMIT 1, a better WHERE).' });
            }
          }
        }
      }
      // 1093: modifying a table that is read in a subquery
      if (kind === 'UPDATE' || kind === 'DELETE') {
        let target = null;
        if (kind === 'UPDATE') target = S[1] && (S[1].u === 'IGNORE' || S[1].u === 'LOW_PRIORITY' ? S[2] : S[1]);
        else { const f = S.findIndex((t) => t.u === 'FROM'); target = S[f + 1]; }
        if (target) {
          const tn = unq(target.v).toLowerCase();
          for (let k = 0; k < S.length; k++) {
            const t = S[k];
            if (t.d === 0) continue;
            if (!((t.t === 'w' || t.t === 'qid') && unq(t.v).toLowerCase() === tn)) continue;
            const prev = S[k - 1];
            if (!(prev && (prev.u === 'FROM' || prev.u === 'JOIN'))) continue;
            // walk outward: is it wrapped in a materialised derived table?
            let safe = false;
            let depth = t.d;
            for (let j = k - 1; j >= 0 && depth > 0; j--) {
              if (S[j].t === '(' && S[j].d === depth - 1) {
                const before = S[j - 1];
                if (before && (before.u === 'FROM' || before.u === 'JOIN')) {
                  const close = matchParen(S, j);
                  const inner = S.slice(j + 1, close);
                  if (inner.some((x, q) => (x.t === 'w' && AGG.has(x.u) && inner[q + 1] && inner[q + 1].t === '(') || x.u === 'DISTINCT' || x.u === 'GROUP' || x.u === 'LIMIT' || x.u === 'UNION')) safe = true;
                }
                depth--;
              }
            }
            if (!safe) fail(1093, `You can't specify target table '${unq(target.v)}' for update in FROM clause`, { hint: 'MySQL will not change a table while reading the same table in a subquery. Wrap the inner query: (SELECT x FROM (SELECT MIN(salary) AS x FROM t) AS tmp).' });
          }
        }
      }
    }
    _inFromList(S, k) { // is position k inside a FROM list at its depth?
      const d = S[k].d;
      for (let j = k - 1; j >= 0; j--) {
        if (S[j].d < d) return false;
        if (S[j].d === d && S[j].t === 'w') { if (S[j].u === 'FROM') return true; if (/^(SELECT|WHERE|GROUP|ORDER|HAVING|LIMIT|SET|VALUES)$/.test(S[j].u)) return false; }
      }
      return false;
    }

    /* ------------------------------------------------------------------ */
    /* exec: one MySQL statement -> array of results                       */
    /* ------------------------------------------------------------------ */
    exec(sql, extra) {
      const T = tokenize(sql);
      const S = sigOf(T);
      if (!S.length) return [];
      const W = (i) => (S[i] && S[i].u) || '';
      const k0 = W(0), k1 = W(1), k2 = W(2);
      this.warnings = this.warnings.filter(() => false);
      // statements that need no database
      if (k0 === 'USE') { const nm = unq(S[1] && S[1].v); this.use(nm); return [ok('Database changed')]; }
      if ((k0 === 'CREATE' || k0 === 'DROP') && (k1 === 'DATABASE' || k1 === 'SCHEMA')) return this._dbDDL(S, k0);
      if (k0 === 'SHOW' && (k1 === 'DATABASES' || k1 === 'SCHEMAS')) return [this._rows(['Database'], ['information_schema', 'mysql', 'performance_schema', 'sys', ...this.dbNames().sort()].map((x) => [x]), this._likeFilter(S, 2))];
      if (k0 === 'SHOW' && (k1 === 'GRANTS')) return this._showGrants(S);
      if (k0 === 'SHOW' && k1 === 'ENGINES') return [this._rows(['Engine', 'Support', 'Comment', 'Transactions', 'XA', 'Savepoints'], [['InnoDB', 'DEFAULT', 'Supports transactions, row-level locking, and foreign keys', 'YES', 'YES', 'YES'], ['MyISAM', 'YES', 'MyISAM storage engine', 'NO', 'NO', 'NO'], ['MEMORY', 'YES', 'Hash based, stored in memory, useful for temporary tables', 'NO', 'NO', 'NO'], ['ARCHIVE', 'YES', 'Archive storage engine', 'NO', 'NO', 'NO'], ['CSV', 'YES', 'CSV storage engine', 'NO', 'NO', 'NO']])];
      if (k0 === 'SHOW' && k1 === 'VARIABLES' || (k0 === 'SHOW' && (k1 === 'SESSION' || k1 === 'GLOBAL') && k2 === 'VARIABLES')) {
        const names = ['autocommit', 'bind_address', 'character_set_server', 'collation_server', 'cte_max_recursion_depth', 'default_storage_engine', 'foreign_key_checks', 'hostname', 'local_infile', 'log_bin', 'log_bin_trust_function_creators', 'max_connections', 'port', 'secure_file_priv', 'sql_mode', 'sql_safe_updates', 'time_zone', 'transaction_isolation', 'version', 'version_comment'];
        return [this._rows(['Variable_name', 'Value'], names.map((n) => [n, String(this._sysVar(n)).replace(/^'|'$/g, '')]), this._likeFilter(S, k1 === 'VARIABLES' ? 2 : 3))];
      }
      if (k0 === 'SHOW' && (k1 === 'WARNINGS' || k1 === 'ERRORS')) return [this._rows(['Level', 'Code', 'Message'], (this._lastWarnings || []).map((w) => ['Warning', w.code || 1265, w.text]))];
      if (k0 === 'SHOW' && (k1 === 'PROCESSLIST' || (k1 === 'FULL' && k2 === 'PROCESSLIST'))) return [this._rows(['Id', 'User', 'Host', 'db', 'Command', 'Time', 'State', 'Info'], [[8, 'root', 'localhost:3306', this.current, 'Query', 0, 'init', 'SHOW PROCESSLIST']])];
      if (k0 === 'SET') return this._set(sql, S);
      if (k0 === 'CREATE' && k1 === 'USER' || k0 === 'DROP' && k1 === 'USER' || k0 === 'GRANT' || k0 === 'REVOKE' || k0 === 'ALTER' && k1 === 'USER' || k0 === 'FLUSH' || (k0 === 'CREATE' && k1 === 'ROLE')) return this._users(sql, S);
      if (k0 === 'PREPARE') return this._prepare(sql, S);
      if (k0 === 'EXECUTE') return this._execute(S);
      if ((k0 === 'DEALLOCATE' || k0 === 'DROP') && k1 === 'PREPARE') { const nm = S[2].v.toLowerCase(); if (!this.prepared[nm]) fail(1243, `Unknown prepared statement handler (${S[2].v}) given to DEALLOCATE PREPARE`); delete this.prepared[nm]; return [ok('Query OK, 0 rows affected')]; }
      if (k0 === 'SOURCE' || k0 === '\\.') return [ok('In the browser lab, open the file and paste its contents into the editor instead of SOURCE.')];
      if (k0 === 'EXIT' || k0 === 'QUIT' || k0 === '\\Q') return [ok('Bye (in a real terminal this closes the mysql client; here nothing happens).')];
      if (k0 === 'DELIMITER') return [ok('Delimiter changed.')];
      if (k0 === 'HELP') return [ok('Try the Cheat sheet page, or type SHOW TABLES; DESCRIBE table_name;')];

      // SELECT without a database (SELECT 1+1; SELECT NOW();) runs on a scratch database
      if (!this.entry() && (k0 === 'SELECT' || k0 === 'WITH')) return this._select(sql, S, extra);
      // everything else needs a selected database
      this._db();

      switch (k0) {
        case 'START': if (k1 === 'TRANSACTION') return this._tx('BEGIN'); break;
        case 'BEGIN': return this._tx('BEGIN');
        case 'COMMIT': return this._tx('COMMIT');
        case 'ROLLBACK': if (k1 === 'TO') return this._tx('ROLLBACK_TO', unq((S[2] && S[2].u === 'SAVEPOINT' ? S[3] : S[2]).v)); return this._tx('ROLLBACK');
        case 'SAVEPOINT': return this._tx('SAVEPOINT', unq(S[1].v));
        case 'RELEASE': return this._tx('RELEASE', unq((S[1].u === 'SAVEPOINT' ? S[2] : S[1]).v));
        case 'LOCK': case 'UNLOCK': return [ok('Query OK, 0 rows affected')];
        case 'SHOW': return this._show(sql, S);
        case 'DESCRIBE': case 'DESC': case 'EXPLAIN':
          if (S[1] && (S[1].t === 'w' || S[1].t === 'qid') && !/^(SELECT|ANALYZE|FORMAT|UPDATE|DELETE|INSERT|WITH|EXTENDED)$/.test(S[1].u || '')) return this._describe(unq(S[1].v));
          return this._explain(sql, S);
        case 'CALL': return this._call(sql, S);
        case 'TRUNCATE': return this._truncate(S);
        case 'RENAME': return this._renameTable(S);
        case 'ANALYZE': case 'OPTIMIZE': case 'CHECK': case 'REPAIR': return [this._rows(['Table', 'Op', 'Msg_type', 'Msg_text'], [[this.current + '.' + unq(S[2] ? S[2].v : ''), k0.toLowerCase(), 'status', 'OK']])];
        case 'CREATE': case 'ALTER': case 'DROP': return this._ddl(sql, S);
        case 'INSERT': case 'REPLACE': return this._insert(sql, S, extra);
        case 'UPDATE': return this._update(sql, S, extra);
        case 'DELETE': return this._delete(sql, S, extra);
        case 'SELECT': case 'WITH': case '(': case 'VALUES': case 'TABLE':
          return this._select(sql, S, extra);
        default: break;
      }
      if (S[0].t === '(') return this._select(sql, S, extra);
      fail(1064, `You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '${sql.slice(0, 40)}'`);
    }

    _rows(columns, rows, filter) {
      if (filter) {
        const db = new this.SQL.Database();
        try {
          const cols = columns.map((c, i) => qi(c)).join(', ');
          db.run(`CREATE TABLE r (${cols})`);
          const ins = db.prepare(`INSERT INTO r VALUES (${columns.map(() => '?').join(',')})`);
          rows.forEach((r) => { ins.run(r.map((x) => (x === undefined ? null : x))); });
          ins.free();
          const q = filter.like != null ? `SELECT * FROM r WHERE ${qi(columns[0])} LIKE ${sq(filter.like)}` : `SELECT * FROM r WHERE ${this.toSqlite(filter.where)}`;
          const res = db.exec(q);
          rows = res.length ? res[0].values : [];
        } finally { db.close(); }
      }
      return { type: 'rows', columns, rows };
    }
    _likeFilter(S, i) {
      if (S[i] && S[i].u === 'LIKE' && S[i + 1]) return { like: decodeMy(S[i + 1]) };
      if (S[i] && S[i].u === 'WHERE') return { where: S.slice(i + 1).map((t) => t.v).join(' ') };
      return null;
    }

    /* ---------- databases ---------- */
    _dbDDL(S, verb) {
      let i = 2, ifx = false;
      if (verb === 'CREATE' && S[2] && S[2].u === 'IF') { ifx = true; i = 5; }
      if (verb === 'DROP' && S[2] && S[2].u === 'IF') { ifx = true; i = 4; }
      const name = unq(S[i] && S[i].v);
      if (!name) fail(1064, "You have an error in your SQL syntax near ''");
      if (verb === 'CREATE') {
        if (this.hasDb(name) || /^(mysql|information_schema|performance_schema|sys)$/i.test(name)) {
          if (ifx) { this._lastWarnings = [{ code: 1007, text: `Can't create database '${name}'; database exists` }]; return [ok('Query OK, 1 row affected, 1 warning', `Warning 1007: Can't create database '${name}'; database exists`)]; }
          fail(1007, `Can't create database '${name}'; database exists`);
        }
        this.createDb(name);
        return [ok('Query OK, 1 row affected')];
      }
      if (/^(mysql|information_schema|performance_schema|sys)$/i.test(name)) fail(1044, `Access denied for user 'root'@'localhost' to database '${name}' (the browser lab protects system databases)`);
      if (!this.hasDb(name)) {
        if (ifx) { this._lastWarnings = [{ code: 1008, text: `Can't drop database '${name}'; database doesn't exist` }]; return [ok('Query OK, 0 rows affected, 1 warning')]; }
        fail(1008, `Can't drop database '${name}'; database doesn't exist`);
      }
      const n = this.userTables(this.getDb(name)).length;
      this.dropDb(name);
      return [ok(`Query OK, ${n} row${n === 1 ? '' : 's'} affected`)];
    }

    /* ---------- transactions ---------- */
    _tx(kind, name) {
      const e = this.entry();
      const db = e.db;
      switch (kind) {
        case 'BEGIN':
          if (e.inTx) { db.run('COMMIT'); }
          db.run('BEGIN');
          e.inTx = true;
          return [ok('Query OK, 0 rows affected')];
        case 'COMMIT':
          if (e.inTx) { db.run('COMMIT'); e.inTx = false; }
          if (!this.autocommit) { db.run('BEGIN'); e.inTx = true; }
          return [ok('Query OK, 0 rows affected')];
        case 'ROLLBACK':
          if (e.inTx) { db.run('ROLLBACK'); e.inTx = false; }
          if (!this.autocommit) { db.run('BEGIN'); e.inTx = true; }
          return [ok('Query OK, 0 rows affected')];
        case 'SAVEPOINT':
          if (e.inTx) db.run('SAVEPOINT ' + qi(name));
          return [ok('Query OK, 0 rows affected', e.inTx ? null : 'Note: you are not inside a transaction, so this savepoint protects nothing (autocommit already saved your changes).')];
        case 'ROLLBACK_TO':
          if (!e.inTx) fail(1305, `SAVEPOINT ${name} does not exist`);
          try { db.run('ROLLBACK TO ' + qi(name)); } catch (x) { fail(1305, `SAVEPOINT ${name} does not exist`); }
          return [ok('Query OK, 0 rows affected')];
        case 'RELEASE':
          if (!e.inTx) fail(1305, `SAVEPOINT ${name} does not exist`);
          try { db.run('RELEASE ' + qi(name)); } catch (x) { fail(1305, `SAVEPOINT ${name} does not exist`); }
          return [ok('Query OK, 0 rows affected')];
      }
    }
    _implicitCommit() {
      const e = this.entry();
      if (e && e.inTx) { e.db.run('COMMIT'); e.inTx = false; if (!this.autocommit) { e.db.run('BEGIN'); e.inTx = true; } return true; }
      return false;
    }

    /* ---------- SET ---------- */
    _set(sql, S) {
      const parts = splitTop(S, 1, S.length);
      const notes = [];
      for (const p of parts) {
        let q = p;
        let scope = '';
        if (q[0] && /^(SESSION|GLOBAL|LOCAL|PERSIST)$/.test(q[0].u)) { scope = q[0].u; q = q.slice(1); }
        if (!q.length) continue;
        if (q[0].u === 'NAMES' || q[0].u === 'CHARACTER' || q[0].u === 'CHARSET') continue;
        if (q[0].u === 'TRANSACTION') continue;
        const eq = q.findIndex((t) => t.v === '=' || t.v === ':=');
        if (eq < 0) fail(1064, `You have an error in your SQL syntax near '${textOf(sql, q)}'`);
        const lhs = q.slice(0, eq).map((t) => t.v).join('');
        const rhsTxt = textOf(sql, q.slice(eq + 1));
        if (lhs.startsWith('@@') || !lhs.startsWith('@')) {
          const name = lhs.replace(/^@@/, '').replace(/^(session|global|local)\./i, '').toLowerCase();
          const val = q.slice(eq + 1).map((t) => t.v).join('').replace(/^'|'$/g, '');
          const on = /^(1|ON|TRUE)$/i.test(val);
          if (name === 'sql_safe_updates') { this.safe = on; notes.push(`Safe update mode is now ${on ? 'ON' : 'OFF'}.`); }
          else if (name === 'autocommit') {
            const e = this.entry();
            if (!on && this.autocommit) { this.autocommit = false; if (e && !e.inTx) { e.db.run('BEGIN'); e.inTx = true; } }
            else if (on && !this.autocommit) { this.autocommit = true; if (e && e.inTx) { e.db.run('COMMIT'); e.inTx = false; } }
          } else if (name === 'cte_max_recursion_depth') this.cteDepth = +val || 1000;
          else if (name === 'log_bin_trust_function_creators') { this.trustCreators = on; notes.push('This lowers a safety check for the whole server. Prefer declaring DETERMINISTIC / READS SQL DATA on your functions.'); }
          else if (name === 'foreign_key_checks') { const db = this._db(); db.run(`PRAGMA foreign_keys = ${on ? 'ON' : 'OFF'}`); }
          continue;
        }
        const vname = lhs.slice(1).replace(/^['`"]|['`"]$/g, '').toLowerCase();
        const v = this.current ? this._scalar('SELECT ' + this.toSqlite(rhsTxt)) : this._scalarNoDb('SELECT ' + this.toSqlite(rhsTxt));
        this.vars[vname] = v;
      }
      return [ok('Query OK, 0 rows affected', notes.join(' ') || null)];
    }
    _scalarNoDb(q) { const d = new this.SQL.Database(); try { const st = d.prepare(q); st.bind(this._bind()); const v = st.step() ? st.get()[0] : null; st.free(); return v; } finally { d.close(); } }

    /* ---------- SHOW / DESCRIBE / EXPLAIN ---------- */
    _show(sql, S) {
      const W = (i) => (S[i] && S[i].u) || '';
      const db = this._db();
      let i = 1;
      const full = W(1) === 'FULL';
      if (full) i++;
      const what = W(i);
      if (what === 'TABLES') {
        let fromDb = this.current;
        let j = i + 1;
        if (W(j) === 'FROM' || W(j) === 'IN') { fromDb = unq(S[j + 1].v).toLowerCase(); j += 2; }
        const tdb = this.getDb(fromDb);
        if (!tdb) fail(1049, `Unknown database '${fromDb}'`);
        const list = this.userTables(tdb);
        const col = 'Tables_in_' + fromDb;
        const rows = list.map((t) => (full ? [t.name, t.type === 'view' ? 'VIEW' : 'BASE TABLE'] : [t.name]));
        return [this._rows(full ? [col, 'Table_type'] : [col], rows, this._likeFilter(S, j))];
      }
      if (what === 'COLUMNS' || what === 'FIELDS') { const j = i + 2; return this._describe(unq(S[j].v)); }
      if (what === 'CREATE') {
        const kind = W(i + 1), nm = unq(S[i + 2] && S[i + 2].v);
        if (kind === 'TABLE') {
          const ot = this.objType(nm);
          if (!ot) fail(1146, `Table '${this.current}.${nm}' doesn't exist`);
          if (ot.type === 'view') return this._show(sql, tokenizeSig(`SHOW CREATE VIEW ${nm}`));
          return [this._rows(['Table', 'Create Table'], [[ot.name, this._mysqlCreate(ot.name)]])];
        }
        if (kind === 'VIEW') {
          const vm = this.meta('view', nm);
          if (!vm) fail(1146, `Table '${this.current}.${nm}' doesn't exist`);
          return [this._rows(['View', 'Create View', 'character_set_client', 'collation_connection'], [[vm.name, `CREATE ALGORITHM=UNDEFINED DEFINER=\`root\`@\`localhost\` SQL SECURITY ${vm.security || 'DEFINER'} VIEW \`${vm.name}\` AS ${vm.select}${vm.check ? ` WITH ${vm.check} CHECK OPTION` : ''}`, 'utf8mb4', 'utf8mb4_0900_ai_ci']])];
        }
        if (kind === 'PROCEDURE' || kind === 'FUNCTION') {
          const r = this.meta('routine', nm);
          if (!r || r.type !== kind) fail(1305, `${kind} ${nm} does not exist`);
          return [this._rows([kind === 'PROCEDURE' ? 'Procedure' : 'Function', 'sql_mode', `Create ${kind === 'PROCEDURE' ? 'Procedure' : 'Function'}`], [[r.name, 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES', r.source]])];
        }
        if (kind === 'TRIGGER') {
          const r = this.meta('trigger', nm);
          if (!r) fail(1360, `Trigger does not exist`);
          return [this._rows(['Trigger', 'sql_mode', 'SQL Original Statement'], [[r.name, 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES', r.source]])];
        }
        if (kind === 'DATABASE' || kind === 'SCHEMA') return [this._rows(['Database', 'Create Database'], [[nm, `CREATE DATABASE \`${nm}\` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */`]])];
      }
      if (what === 'INDEX' || what === 'INDEXES' || what === 'KEYS') {
        const nm = unq(S[i + 2].v);
        if (!this.objType(nm)) fail(1146, `Table '${this.current}.${nm}' doesn't exist`);
        return [this._rows(['Table', 'Non_unique', 'Key_name', 'Seq_in_index', 'Column_name', 'Index_type'], this._indexRows(nm))];
      }
      if (what === 'TRIGGERS') {
        const rows = [];
        const r = db.exec("SELECT json FROM __qc_meta WHERE kind = 'trigger' ORDER BY name");
        if (r.length) for (const [j] of r[0].values) { const t = JSON.parse(j); rows.push([t.name, t.event, t.table, t.body, t.timing, 'root@localhost']); }
        return [this._rows(['Trigger', 'Event', 'Table', 'Statement', 'Timing', 'Definer'], rows, this._likeFilter(S, i + 1))];
      }
      if ((what === 'PROCEDURE' || what === 'FUNCTION') && W(i + 1) === 'STATUS') {
        const rows = [];
        for (const name of this.dbNames()) {
          const r = this.getDb(name).exec("SELECT json FROM __qc_meta WHERE kind = 'routine'");
          if (r.length) for (const [j] of r[0].values) { const t = JSON.parse(j); if (t.type === what) rows.push([name, t.name, t.type, 'root@localhost', t.created, t.security || 'DEFINER']); }
        }
        return [this._rows(['Db', 'Name', 'Type', 'Definer', 'Created', 'Security_type'], rows, this._likeFilter(S, i + 2))];
      }
      if (what === 'STATUS') return [this._rows(['Variable_name', 'Value'], [['Uptime', 4242], ['Threads_connected', 1], ['Questions', 99]])];
      if (what === 'TABLE' && W(i + 1) === 'STATUS') {
        return [this._rows(['Name', 'Engine', 'Rows'], this.userTables().map((t) => [t.name, t.type === 'view' ? null : 'InnoDB', t.type === 'view' ? null : this._scalar(`SELECT COUNT(*) FROM ${qi(t.name)}`)]))];
      }
      fail(1064, `You have an error in your SQL syntax near '${sql.slice(0, 40)}' (this SHOW command is not available in the browser lab)`);
    }
    _indexRows(nm) {
      const db = this._db();
      const rows = [];
      const m = this.tableMeta(nm);
      const pkCols = m ? (m.cols.filter((c) => c.ai || c.pk).map((c) => c.name).concat(m.pk || [])) : [];
      [...new Set(pkCols)].forEach((c, i) => rows.push([nm, 0, 'PRIMARY', i + 1, c, 'BTREE']));
      const il = db.exec(`PRAGMA index_list(${qi(nm)})`);
      if (il.length) for (const v of il[0].values) {
        const iname = v[1];
        if (v[3] === 'pk') continue;
        const ii = db.exec(`PRAGMA index_info(${qi(iname)})`);
        let shown = iname.replace(/^.*?__/, '');
        if (/^sqlite_autoindex/.test(iname)) { const cols = ii.length ? ii[0].values.map((x) => x[2]) : []; const u = m && m.uniques.find((x) => x.cols.join(',').toLowerCase() === cols.join(',').toLowerCase()); shown = u ? u.name : cols[0]; }
        if (ii.length) ii[0].values.forEach((x, q) => rows.push([nm, v[2] ? 0 : 1, shown, q + 1, x[2] == null ? '(expression)' : x[2], 'BTREE']));
      }
      // InnoDB auto-indexes FK columns
      if (m) for (const fk of m.fks || []) { if (!rows.some((r) => r[3] === 1 && r[4] && r[4].toLowerCase() === fk.cols[0].toLowerCase())) fk.cols.forEach((c, q) => rows.push([nm, 1, fk.name, q + 1, c, 'BTREE'])); }
      return rows;
    }
    _describe(nm) {
      const db = this._db();
      const ot = this.objType(nm);
      if (!ot) fail(1146, `Table '${this.current}.${nm}' doesn't exist`);
      if (ot.type === 'view') {
        const info = db.exec(`PRAGMA table_info(${qi(ot.name)})`);
        return [this._rows(['Field', 'Type', 'Null', 'Key', 'Default', 'Extra'], info.length ? info[0].values.map((v) => [v[1], (v[2] || 'varchar(255)').toLowerCase().replace(/ collate nocase/, ''), 'YES', '', null, '']) : [])];
      }
      const m = this.tableMeta(ot.name);
      const idx = this._indexRows(ot.name);
      const rows = m.cols.map((c) => {
        let key = '';
        const n = c.name.toLowerCase();
        if (idx.some((r) => r[2] === 'PRIMARY' && r[4].toLowerCase() === n)) key = 'PRI';
        else if (idx.some((r) => r[1] === 0 && r[3] === 1 && String(r[4]).toLowerCase() === n && !idx.some((q) => q[2] === r[2] && q[3] === 2))) key = 'UNI';
        else if (idx.some((r) => r[3] === 1 && String(r[4]).toLowerCase() === n)) key = 'MUL';
        return [c.name, c.type, c.notnull || key === 'PRI' ? 'NO' : 'YES', key, c.defDisplay == null ? null : c.defDisplay, [c.ai ? 'auto_increment' : '', c.defDisplay && /CURRENT_TIMESTAMP/i.test(c.defDisplay) ? 'DEFAULT_GENERATED' : ''].filter(Boolean).join(' ')];
      });
      return [this._rows(['Field', 'Type', 'Null', 'Key', 'Default', 'Extra'], rows)];
    }
    _explain(sql, S) {
      let i = 1, analyze = false;
      if (S[1].u === 'ANALYZE') { analyze = true; i = 2; }
      if (S[1].u === 'FORMAT') i = 4;
      if (S[1].u === 'EXTENDED') i = 2;
      const inner = sql.slice(S[i].s);
      const innerS = sigOf(tokenize(inner));
      if (!/^(SELECT|WITH|UPDATE|DELETE|INSERT|\()$/.test(innerS[0].u || innerS[0].t)) fail(1064, 'EXPLAIN works with SELECT, UPDATE, DELETE and INSERT');
      this.lint(inner, innerS[0].u);
      const lite = this.toSqlite(inner);
      const plan = this._query('EXPLAIN QUERY PLAN ' + lite);
      const db = this._db();
      const rowsOut = [];
      const aliasMap = this._aliasMap(innerS);
      let id = 1;
      for (const p of plan.rows) {
        const detail = String(p[3]);
        let m = /^(SCAN|SEARCH) (\S+)(?: AS (\S+))?(.*)$/.exec(detail);
        if (!m) { if (/TEMP B-TREE/.test(detail) && rowsOut.length) { const last = rowsOut[rowsOut.length - 1]; last[7] = [last[7], /ORDER BY/.test(detail) ? 'Using filesort' : 'Using temporary'].filter(Boolean).join('; '); } continue; }
        const alias = m[3] || m[2];
        const table = aliasMap[alias.toLowerCase()] || m[2];
        const rest = m[4] || '';
        let type = 'ALL', key = null, extra = '';
        let rowsEst = null;
        const im = /USING (?:COVERING )?INDEX (\S+)/.exec(rest);
        if (m[1] === 'SEARCH') {
          if (/INTEGER PRIMARY KEY|PRIMARY KEY/.test(rest)) { type = /[<>]/.test(rest) ? 'range' : 'const'; key = 'PRIMARY'; rowsEst = 1; }
          else if (im) {
            const nm = im[1];
            let unique = false;
            try { unique = !!this._scalar(`SELECT "unique" FROM pragma_index_list(${sq(table)}) WHERE name = ${sq(nm)}`); } catch (e) { unique = false; }
            if (/^sqlite_autoindex_/.test(nm)) {
              let cols = [];
              try { cols = this._query(`SELECT name FROM pragma_index_info(${sq(nm)})`).rows.map((r) => String(r[0]).toLowerCase()); } catch (e) { cols = []; }
              let tm = null;
              try { tm = this.tableMeta(table); } catch (e) { tm = null; }
              const pk = ((tm && tm.pk) || []).map((c) => String(c).toLowerCase());
              const u = tm && (tm.uniques || []).find((x) => x.cols.map((c) => c.toLowerCase()).join() === cols.join());
              key = pk.length && pk.join() === cols.join() ? 'PRIMARY' : u ? u.name : cols[0] || 'unique key';
            } else key = nm.replace(/^.*?__/, '');
            type = /[<>]|BETWEEN/.test(rest) ? 'range' : unique ? 'const' : 'ref';
            if (unique) rowsEst = 1;
          }
          if (/COVERING/.test(rest)) extra = 'Using index';
        } else {
          if (im) { type = 'index'; key = im[1].replace(/^.*?__/, ''); extra = 'Using index'; }
        }
        let total = null;
        try { if (this.objType(table)) total = this._scalar(`SELECT COUNT(*) FROM ${qi(table)}`); } catch (e) { total = null; }
        if (rowsEst == null) rowsEst = type === 'ALL' || type === 'index' ? total : type === 'range' ? Math.max(1, Math.round((total || 1) / 3)) : 1;
        if (/WHERE/i.test(inner) && type === 'ALL') extra = extra || 'Using where';
        rowsOut.push([id, 'SIMPLE', alias, type, key ? key : null, key, rowsEst, extra || null, detail]);
      }
      if (!analyze) return [this._rows(['id', 'select_type', 'table', 'type', 'possible_keys', 'key', 'rows', 'Extra', 'browser_plan'], rowsOut)];
      const t0 = performance.now();
      let n = 0;
      const st = db.prepare(lite);
      try { st.bind(this._bind()); while (st.step()) n++; } finally { st.free(); }
      const ms = performance.now() - t0;
      const lines = rowsOut.map((r) => `-> ${r[3] === 'ALL' ? 'Table scan' : r[3] === 'const' ? 'Single-row lookup' : 'Index lookup'} on ${r[2]}${r[5] ? ' using ' + r[5] : ''}  (rows examined ~${r[6]})`);
      lines.push(`-> actual time: ${ms.toFixed(2)} ms, rows returned: ${n}`);
      return [this._rows(['EXPLAIN'], [[lines.join('\n')]])];
    }
    _aliasMap(S) {
      const map = {};
      for (let k = 0; k < S.length; k++) {
        if ((S[k].u === 'FROM' || S[k].u === 'JOIN' || S[k].u === 'UPDATE' || (S[k].t === ',' && this._inFromList(S, k))) && S[k + 1] && (S[k + 1].t === 'w' || S[k + 1].t === 'qid')) {
          const tn = unq(S[k + 1].v);
          map[tn.toLowerCase()] = tn;
          let a = S[k + 2];
          if (a && a.u === 'AS') a = S[k + 3];
          if (a && (a.t === 'w' || a.t === 'qid') && !/^(WHERE|JOIN|INNER|LEFT|RIGHT|CROSS|ON|USING|GROUP|ORDER|LIMIT|SET|NATURAL|UNION|HAVING)$/.test(a.u || '')) map[unq(a.v).toLowerCase()] = tn;
        }
      }
      return map;
    }

    /* ---------- SELECT ---------- */
    _select(sql, S, extra) {
      // SELECT ... INTO @a, @b
      let into = null;
      const intoIdx = S.findIndex((t) => t.u === 'INTO' && t.d === 0);
      let text = sql;
      if (intoIdx > 0) {
        let j = intoIdx + 1;
        const targets = [];
        while (S[j] && (S[j].t === 'var' || S[j].t === 'w' || S[j].t === ',')) { if (S[j].t !== ',') targets.push(S[j]); j++; if (S[j - 1].t !== ',' && !(S[j] && S[j].t === ',')) break; }
        into = targets.map((t) => (t.t === 'var' ? t.v.slice(1).toLowerCase() : { local: t.v.toLowerCase() }));
        text = sql.slice(0, S[intoIdx].s) + ' ' + sql.slice(S[j - 1].e);
      }
      this.lint(text, 'SELECT');
      if (/information_schema|mysql\s*\.\s*user/i.test(text)) text = this._virtualSchemas(text);
      const lite = this.toSqlite(text);
      const t0 = performance.now();
      let res;
      let scratch = null;
      if (!this.entry()) { // SELECT 1+1 works without USE; SELECT ... FROM table needs a database
        if (!this._scratch) { this._scratch = new this.SQL.Database(); this._prep(this._scratch, '__scratch'); }
        scratch = this._scratch;
      }
      try { res = this._query(lite, extra, scratch); } catch (e) {
        if (scratch && /no such table/.test(e.message)) fail(1046, 'No database selected', { hint: 'Pick a database first: USE company_db; (or choose one in the database menu).' });
        throw this._wrap(e, { kind: 'SELECT', sql: text, where: /no such column/.test(e.message) && this._colInWhere(e.message, text) });
      }
      const ms = performance.now() - t0;
      this.lastAffected = -1;
      if (into) {
        if (res.rows.length > 1) fail(1172, 'Result consisted of more than one row');
        const row = res.rows[0] || [];
        into.forEach((v, i) => { if (typeof v === 'string') this.vars[v] = row[i] === undefined ? null : row[i]; else if (this._locals) this._locals[v.local] = row[i] === undefined ? null : row[i]; });
        return [ok(res.rows.length ? '1 row affected' : 'Query OK, 0 rows affected', res.rows.length ? null : 'No data: zero rows fetched, the variables were not changed (warning 1329).')];
      }
      const note = /\bSLEEP\s*\(/i.test(sql) ? 'SLEEP() returns 0 immediately in the browser lab. On a real server the query would pause, which is how time-based blind SQL injection is detected.' : null;
      return [{ type: 'rows', columns: this._headers(text, res.columns), rows: res.rows.map((r) => r.map(tidyNum)), ms, note }];
    }
    _headers(text, cols) { // show headings the way MySQL does (what you typed), not the translated SQLite text
      try {
        const S = sigOf(tokenize(text));
        const k = S.findIndex((t) => t.u === 'SELECT');
        if (k < 0) return cols;
        const base = S[k].d;
        let start = k + 1;
        while (S[start] && /^(DISTINCT|ALL|DISTINCTROW|SQL_CALC_FOUND_ROWS|SQL_NO_CACHE)$/.test(S[start].u)) start++;
        const items = [];
        let j = start;
        for (; j < S.length; j++) {
          const t = S[j];
          if (t.d !== base) continue;
          if (t.t === ',') { items.push([start, j - 1]); start = j + 1; } else if (t.t === 'w' && /^(FROM|INTO|WHERE|GROUP|HAVING|ORDER|LIMIT|UNION|WINDOW)$/.test(t.u)) break;
        }
        items.push([start, j - 1]);
        if (items.length !== cols.length) return cols;
        return cols.map((c, i) => {
          const [a, b] = items[i];
          if (b < a || !S[a] || !S[b]) return c;
          const src = text.slice(S[a].s, S[b].e);
          if (/(^|\.)\s*\*$/.test(src.trim())) return c;
          let lite;
          try { lite = this.toSqlite(src).trim(); } catch (e) { return c; }
          return lite === String(c).trim() ? src.replace(/\s+/g, ' ').trim() : c;
        });
      } catch (e) { return cols; }
    }
    _colInWhere(msg, text) { const m = /no such column: ([\w.]+)/.exec(msg); if (!m) return false; const w = text.search(/\bWHERE\b/i); return w >= 0 && text.slice(w).toLowerCase().includes(m[1].toLowerCase().split('.').pop()); }
    _wrap(e, ctx) { if (e instanceof MyErr) return e; const m = this.mapSqliteError(e, ctx); return new MyErr(m.code, m.text, { state: m.state }); }

    _virtualSchemas(text) {
      const db = this._db();
      // information_schema.* and mysql.user as temp tables
      const tabs = [], cols = [], trig = [], rout = [], views = [];
      for (const dbn of this.dbNames()) {
        const d = this.getDb(dbn);
        for (const t of this.userTables(d)) {
          const tableRows = t.type === 'table' ? this._scalar(`SELECT COUNT(*) FROM ${qi(t.name)}`, null, d) : null;
          tabs.push([dbn, t.name, t.type === 'view' ? 'VIEW' : 'BASE TABLE', t.type === 'view' ? null : 'InnoDB', tableRows]);
          const m = t.type === 'table' ? this.meta('table', t.name, d) : null;
          const info = d.exec(`PRAGMA table_info(${qi(t.name)})`);
          if (info.length) info[0].values.forEach((v, i) => {
            const c = m && m.cols.find((x) => x.name.toLowerCase() === String(v[1]).toLowerCase());
            const type = c ? c.type : String(v[2] || '').toLowerCase();
            cols.push([dbn, t.name, v[1], i + 1, c ? c.defDisplay : null, (c && c.notnull) || v[5] ? 'NO' : 'YES', type.replace(/\(.*$/, '').split(' ')[0], type, c && (c.ai || c.pk) ? 'PRI' : '', c && c.ai ? 'auto_increment' : '']);
          });
          if (t.type === 'view') { const vm = this.meta('view', t.name, d); views.push([dbn, t.name, vm ? vm.select : '', vm && vm.check ? vm.check : 'NONE', 'root@localhost', vm ? vm.security || 'DEFINER' : 'DEFINER']); }
        }
        const tr = d.exec("SELECT json FROM __qc_meta WHERE kind IN ('trigger','routine')");
        if (tr.length) for (const [j] of tr[0].values) {
          const o = JSON.parse(j);
          if (o.timing) trig.push([dbn, o.name, o.event, dbn, o.table, o.timing, o.body, 'root@localhost']);
          else rout.push([dbn, o.name, o.type, 'root@localhost', o.security || 'DEFINER', o.body, o.deterministic ? 'YES' : 'NO']);
        }
      }
      const mk = (name, columns, rows) => {
        db.run(`DROP TABLE IF EXISTS temp.${qi(name)}`);
        db.run(`CREATE TEMP TABLE ${qi(name)} (${columns.map((c) => qi(c) + ' COLLATE NOCASE').join(', ')})`);
        const st = db.prepare(`INSERT INTO temp.${qi(name)} VALUES (${columns.map(() => '?').join(',')})`);
        rows.forEach((r) => st.run(r.map((x) => (x === undefined ? null : x))));
        st.free();
      };
      mk('__is_tables', ['TABLE_SCHEMA', 'TABLE_NAME', 'TABLE_TYPE', 'ENGINE', 'TABLE_ROWS'], tabs);
      mk('__is_columns', ['TABLE_SCHEMA', 'TABLE_NAME', 'COLUMN_NAME', 'ORDINAL_POSITION', 'COLUMN_DEFAULT', 'IS_NULLABLE', 'DATA_TYPE', 'COLUMN_TYPE', 'COLUMN_KEY', 'EXTRA'], cols);
      mk('__is_triggers', ['TRIGGER_SCHEMA', 'TRIGGER_NAME', 'EVENT_MANIPULATION', 'EVENT_OBJECT_SCHEMA', 'EVENT_OBJECT_TABLE', 'ACTION_TIMING', 'ACTION_STATEMENT', 'DEFINER'], trig);
      mk('__is_routines', ['ROUTINE_SCHEMA', 'ROUTINE_NAME', 'ROUTINE_TYPE', 'DEFINER', 'SECURITY_TYPE', 'ROUTINE_DEFINITION', 'IS_DETERMINISTIC'], rout);
      mk('__is_views', ['TABLE_SCHEMA', 'TABLE_NAME', 'VIEW_DEFINITION', 'CHECK_OPTION', 'DEFINER', 'SECURITY_TYPE'], views);
      mk('__is_schemata', ['SCHEMA_NAME', 'DEFAULT_CHARACTER_SET_NAME'], ['information_schema', 'mysql', 'performance_schema', 'sys', ...this.dbNames()].map((x) => [x, 'utf8mb4']));
      mk('__mysql_user', ['user', 'host', 'plugin', 'account_locked'], this.users.map((u) => [u.user, u.host, u.plugin, 'N']));
      return text
        .replace(/\binformation_schema\s*\.\s*`?(tables|columns|triggers|routines|views|schemata)`?/gi, (m0, t) => 'temp.__is_' + t.toLowerCase())
        .replace(/\bmysql\s*\.\s*`?user`?/gi, 'temp.__mysql_user');
    }

    /* ---------- DDL ---------- */
    _ddl(sql, S) {
      const W = (i) => (S[i] && S[i].u) || '';
      let i = 1;
      // skip OR REPLACE, ALGORITHM=, DEFINER=, SQL SECURITY, TEMPORARY, UNIQUE etc. to find the object kind
      const flags = { orReplace: false, definer: null, security: null, unique: false, temporary: false };
      while (i < S.length) {
        const u = W(i);
        if (u === 'OR' && W(i + 1) === 'REPLACE') { flags.orReplace = true; i += 2; continue; }
        if (u === 'ALGORITHM') { i += 3; continue; }
        if (u === 'DEFINER') { i += 2; while (S[i] && (S[i].t === 'str' || S[i].t === 'qid' || S[i].t === 'w' || S[i].t === 'var' || S[i].v === '@') && !/^(PROCEDURE|FUNCTION|TRIGGER|VIEW|SQL|EVENT)$/.test(W(i))) i++; continue; }
        if (u === 'SQL' && W(i + 1) === 'SECURITY') { flags.security = W(i + 2); i += 3; continue; }
        if (u === 'TEMPORARY') { flags.temporary = true; i++; continue; }
        if (u === 'UNIQUE' || u === 'FULLTEXT' || u === 'SPATIAL') { flags.unique = u === 'UNIQUE'; flags.fulltext = u === 'FULLTEXT'; i++; continue; }
        if (u === 'ONLINE' || u === 'OFFLINE' || u === 'IGNORE') { i++; continue; }
        break;
      }
      const kind = W(i);
      const verb = S[0].u;
      if (kind === 'TABLE' || kind === 'TABLES') {
        if (verb === 'CREATE') return this._createTable(sql, S, i + 1, flags);
        if (verb === 'ALTER') return this._alterTable(sql, S, i + 1);
        if (verb === 'DROP') return this._dropTable(S, i + 1, flags);
      }
      if (kind === 'INDEX' || kind === 'KEY') {
        if (verb === 'CREATE') return this._createIndex(sql, S, i + 1, flags);
        if (verb === 'DROP') { const name = unq(S[i + 1].v); const tb = unq(S[i + 3] && S[i + 3].v); return this._dropIndex(name, tb); }
      }
      if (kind === 'VIEW') {
        if (verb === 'DROP') return this._dropView(S, i + 1);
        return this._createView(sql, S, i + 1, flags, verb);
      }
      if (kind === 'PROCEDURE' || kind === 'FUNCTION') {
        if (verb === 'DROP') return this._dropRoutine(S, i + 1, kind);
        if (verb === 'CREATE') return this._createRoutine(sql, S, i, kind, flags);
        if (verb === 'ALTER') return [ok('Query OK, 0 rows affected')];
      }
      if (kind === 'TRIGGER') {
        if (verb === 'DROP') return this._dropTrigger(S, i + 1);
        if (verb === 'CREATE') return this._createTrigger(sql, S, i + 1);
      }
      if (kind === 'EVENT') fail(0, 'Scheduled EVENTs are not available in the browser lab.');
      fail(1064, `You have an error in your SQL syntax near '${sql.slice(0, 50)}'`);
    }

    /* ----- CREATE TABLE ----- */
    _parseColumn(src, toks, tbl, warnings) {
      const c = { name: unq(toks[0].v) };
      let i = 1;
      const tw = toks[i];
      if (!tw || tw.t !== 'w') fail(1064, `You have an error in your SQL syntax near '${textOf(src, toks)}' (a column needs a data type)`);
      let base = tw.u;
      i++;
      let args = [];
      let argsTxt = '';
      if (toks[i] && toks[i].t === '(') {
        let d = 0, j = i;
        for (; j < toks.length; j++) { if (toks[j].t === '(') d++; if (toks[j].t === ')') { d--; if (d === 0) break; } }
        argsTxt = src.slice(toks[i].s, toks[j].e);
        args = splitTop(toks, i + 1, j).map((p) => (p.length === 1 && p[0].t === 'str' ? decodeMy(p[0]) : p.map((t) => t.v).join('')));
        i = j + 1;
      }
      let unsigned = false;
      while (toks[i] && /^(UNSIGNED|SIGNED|ZEROFILL|PRECISION|VARYING|BINARY)$/.test(toks[i].u || '')) { if (toks[i].u === 'UNSIGNED') unsigned = true; i++; }
      if (base === 'DOUBLE' && toks[i - 1] && toks[i - 1].u === 'PRECISION') base = 'DOUBLE';
      if (base === 'BOOL' || base === 'BOOLEAN') { c.type = 'tinyint(1)'; c.base = 'TINYINT'; c.bool = true; }
      else if (base === 'INTEGER') { c.type = 'int' + (unsigned ? ' unsigned' : ''); c.base = 'INT'; }
      else if (base === 'ENUM' || base === 'SET') { c.type = base.toLowerCase() + argsTxt; c.base = base; }
      else if (/^(INT|TINYINT|SMALLINT|MEDIUMINT|BIGINT)$/.test(base)) { c.type = base.toLowerCase() + (unsigned ? ' unsigned' : ''); c.base = base; }
      else { c.type = base.toLowerCase() + (argsTxt ? argsTxt.replace(/\s+/g, '') : '') + (unsigned ? ' unsigned' : ''); c.base = base; }
      if (base === 'DEC' || base === 'NUMERIC' || base === 'FIXED') c.base = 'DECIMAL';
      if (base === 'DECIMAL' && !argsTxt) c.type = 'decimal(10,0)';
      c.args = args;
      c.unsigned = unsigned;
      c.notnull = false;
      c.def = null;
      c.defDisplay = null;
      while (i < toks.length) {
        const u = toks[i].u;
        if (u === 'NOT' && toks[i + 1] && toks[i + 1].u === 'NULL') { c.notnull = true; i += 2; continue; }
        if (u === 'NULL') { i++; continue; }
        if (u === 'DEFAULT') {
          i++;
          const t = toks[i];
          if (t.t === '(') { let d = 0, j = i; for (; j < toks.length; j++) { if (toks[j].t === '(') d++; if (toks[j].t === ')') { d--; if (d === 0) break; } } const ex = src.slice(t.s, toks[j].e); c.def = '(' + this.toSqlite(ex) + ')'; c.defDisplay = ex.slice(1, -1); i = j + 1; continue; }
          if (t.t === 'op' && (t.v === '-' || t.v === '+')) { c.def = t.v + toks[i + 1].v; c.defDisplay = c.def; i += 2; continue; }
          if (t.t === 'str') { const v = decodeMy(t); c.def = sq(v); c.defDisplay = v; i++; continue; }
          if (t.t === 'num') { c.def = t.v; c.defDisplay = t.v; i++; continue; }
          if (t.u === 'NULL') { c.def = 'NULL'; c.defDisplay = null; i++; continue; }
          if (t.u === 'TRUE' || t.u === 'FALSE') { c.def = t.u === 'TRUE' ? '1' : '0'; c.defDisplay = c.def; i++; continue; }
          if (/^(CURRENT_TIMESTAMP|NOW|LOCALTIMESTAMP|CURRENT_DATE|CURDATE)$/.test(t.u)) {
            c.def = t.u === 'CURRENT_DATE' || t.u === 'CURDATE' ? "(date('now','localtime'))" : "(datetime('now','localtime'))";
            c.defDisplay = 'CURRENT_TIMESTAMP';
            i++;
            if (toks[i] && toks[i].t === '(') i += 2;
            continue;
          }
          c.def = this.toSqlite(t.v); c.defDisplay = t.v; i++; continue;
        }
        if (u === 'AUTO_INCREMENT' || u === 'AUTOINCREMENT') { c.ai = true; i++; continue; }
        if (u === 'PRIMARY' || (u === 'KEY' && !(toks[i - 1] && toks[i - 1].u === 'UNIQUE'))) { c.pk = true; i += u === 'PRIMARY' ? 2 : 1; continue; }
        if (u === 'UNIQUE') { c.unique = true; i++; if (toks[i] && toks[i].u === 'KEY') i++; continue; }
        if (u === 'CONSTRAINT') { c.pendingName = unq(toks[i + 1].v); i += 2; continue; }
        if (u === 'CHECK') {
          const j = this._skipParen(toks, i + 1);
          c.checks = c.checks || [];
          c.checks.push({ name: c.pendingName || null, expr: src.slice(toks[i + 1].s + 1, toks[j].e - 1) });
          c.pendingName = null;
          i = j + 1;
          if (toks[i] && toks[i].u === 'NOT' && toks[i + 1] && toks[i + 1].u === 'ENFORCED') i += 2;
          if (toks[i] && toks[i].u === 'ENFORCED') i++;
          continue;
        }
        if (u === 'REFERENCES') {
          warnings.push(`MySQL quietly ignores an inline REFERENCES on column '${c.name}', so no foreign key was created. Write it as a separate line: FOREIGN KEY (${c.name}) REFERENCES ...`);
          i++;
          while (i < toks.length && !/^(NOT|NULL|DEFAULT|UNIQUE|PRIMARY|CHECK|COMMENT)$/.test(toks[i].u || '')) i++;
          continue;
        }
        if (u === 'COMMENT') { c.comment = toks[i + 1] && decodeMy(toks[i + 1]); i += 2; continue; }
        if (u === 'ON' && toks[i + 1] && toks[i + 1].u === 'UPDATE') { i += 3; if (toks[i] && toks[i].t === '(') i += 2; c.onUpdateNow = true; continue; }
        if (u === 'COLLATE' || u === 'CHARACTER' || u === 'CHARSET') { i += u === 'CHARACTER' ? 3 : 2; continue; }
        if (u === 'GENERATED' || u === 'AS') {
          while (toks[i] && toks[i].t !== '(') i++;
          const j = this._skipParen(toks, i);
          c.generated = this.toSqlite(src.slice(toks[i].s, toks[j].e));
          i = j + 1;
          if (toks[i] && (toks[i].u === 'STORED' || toks[i].u === 'VIRTUAL')) { c.genKind = toks[i].u; i++; }
          continue;
        }
        if (u === 'VISIBLE' || u === 'INVISIBLE' || u === 'SERIAL') { i++; continue; }
        fail(1064, `You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '${src.slice(toks[i].s, toks[i].s + 40)}'`);
      }
      return c;
    }
    _skipParen(toks, i) { let d = 0; for (let j = i; j < toks.length; j++) { if (toks[j].t === '(') d++; if (toks[j].t === ')') { d--; if (d === 0) return j; } } return toks.length - 1; }

    _parseTableBody(src, S, open, close, tblName, warnings) {
      const meta = { name: tblName, cols: [], pk: [], uniques: [], fks: [], checks: [], indexes: [] };
      const defs = splitTop(S, open + 1, close);
      let chkN = 0, fkN = 0;
      for (const d of defs) {
        if (!d.length) continue;
        let u = d[0].u;
        let name = null;
        let k = 0;
        if (u === 'CONSTRAINT') { if (d[1] && !/^(CHECK|PRIMARY|UNIQUE|FOREIGN)$/.test(d[1].u)) { name = unq(d[1].v); k = 2; } else k = 1; u = d[k].u; }
        if (u === 'PRIMARY') {
          const p = d.findIndex((t) => t.t === '(');
          const cols = splitTop(d, p + 1, d.length - 1).map((x) => unq(x[0].v));
          if (meta.pk.length) fail(1068, 'Multiple primary key defined');
          meta.pk = cols;
          continue;
        }
        if (u === 'UNIQUE') {
          let j = k + 1;
          if (d[j] && (d[j].u === 'KEY' || d[j].u === 'INDEX')) j++;
          if (d[j] && d[j].t !== '(') { name = name || unq(d[j].v); j++; }
          const p = j;
          const pc = this._skipParen(d, p);
          const cols = splitTop(d, p + 1, pc).map((x) => unq(x[0].v));
          meta.uniques.push({ name: name || cols[0], cols });
          continue;
        }
        if (u === 'FOREIGN') {
          const p = d.findIndex((t, q) => q > k && t.t === '(');
          const pc = this._skipParen(d, p);
          const cols = splitTop(d, p + 1, pc).map((x) => unq(x[0].v));
          const r = d.findIndex((t) => t.u === 'REFERENCES');
          const ref = unq(d[r + 1].v);
          const rp = r + 2;
          const rpc = this._skipParen(d, rp);
          const refCols = splitTop(d, rp + 1, rpc).map((x) => unq(x[0].v));
          let onDelete = null, onUpdate = null;
          for (let q = rpc + 1; q < d.length; q++) {
            if (d[q].u === 'ON') {
              const what = d[q + 1].u;
              let act = d[q + 2].u;
              let step = 3;
              if (act === 'SET' || act === 'NO') { act = act + ' ' + d[q + 3].u; step = 4; }
              if (what === 'DELETE') onDelete = act; else onUpdate = act;
              q += step - 1;
            }
          }
          fkN++;
          meta.fks.push({ name: name || `${tblName}_ibfk_${fkN}`, cols, ref, refCols, onDelete, onUpdate });
          continue;
        }
        if (u === 'CHECK') {
          const p = k + 1;
          const pc = this._skipParen(d, p);
          chkN++;
          meta.checks.push({ name: name || `${tblName}_chk_${chkN}`, expr: src.slice(d[p].s + 1, d[pc].e - 1) });
          continue;
        }
        if (u === 'INDEX' || u === 'KEY' || u === 'FULLTEXT' || u === 'SPATIAL') {
          let j = k + 1;
          if (d[j] && (d[j].u === 'INDEX' || d[j].u === 'KEY')) j++;
          let iname = null;
          if (d[j] && d[j].t !== '(') { iname = unq(d[j].v); j++; }
          const pc = this._skipParen(d, j);
          const colsTxt = src.slice(d[j].s + 1, d[pc].e - 1);
          const first = unq(d[j + 1].v);
          meta.indexes.push({ name: iname || first, colsTxt, fulltext: u === 'FULLTEXT' });
          if (u === 'FULLTEXT') warnings.push('FULLTEXT indexes are created as normal indexes in the browser lab (MATCH ... AGAINST is not available).');
          continue;
        }
        // column
        const c = this._parseColumn(src, d, tblName, warnings);
        if (c.checks) for (const ch of c.checks) { chkN++; meta.checks.push({ name: ch.name || `${tblName}_chk_${chkN}`, expr: ch.expr }); }
        delete c.checks;
        if (c.unique) meta.uniques.push({ name: c.name, cols: [c.name] });
        meta.cols.push(c);
      }
      // AUTO_INCREMENT column with table-level PRIMARY KEY
      for (const c of meta.cols) {
        if (c.pk) { if (meta.pk.length && !(meta.pk.length === 1 && meta.pk[0].toLowerCase() === c.name.toLowerCase())) fail(1068, 'Multiple primary key defined'); meta.pk = [c.name]; }
      }
      const ai = meta.cols.filter((c) => c.ai);
      if (ai.length > 1) fail(1075, 'Incorrect table definition; there can be only one auto column and it must be defined as a key');
      if (ai.length && !(meta.pk.length === 1 && meta.pk[0].toLowerCase() === ai[0].name.toLowerCase()) && !meta.uniques.some((u) => u.cols[0].toLowerCase() === ai[0].name.toLowerCase())) fail(1075, 'Incorrect table definition; there can be only one auto column and it must be defined as a key');
      for (const c of meta.cols) { if (meta.pk.some((p) => p.toLowerCase() === c.name.toLowerCase())) { c.notnull = true; c.pk = true; } }
      // FK checks against parent
      for (const fk of meta.fks) {
        if (fk.onDelete === 'SET NULL' || fk.onUpdate === 'SET NULL') { const nn = fk.cols.map((x) => meta.cols.find((c) => c.name.toLowerCase() === x.toLowerCase())).find((c) => c && c.notnull); if (nn) fail(1830, `Column '${nn.name}' cannot be NOT NULL: needed in a foreign key constraint '${fk.name}' SET NULL`); }
        if (fk.onDelete === 'SET DEFAULT' || fk.onUpdate === 'SET DEFAULT') warnings.push('InnoDB does not support SET DEFAULT. MySQL accepts the words but the table is rejected or the action is ignored. Use RESTRICT, CASCADE or SET NULL.');
        const self = fk.ref.toLowerCase() === tblName.toLowerCase();
        const pm = self ? meta : this.meta('table', fk.ref);
        if (!pm) fail(1824, `Failed to open the referenced table '${fk.ref}'`, { hint: 'Create the parent table first, then the child table.' });
        for (let q = 0; q < fk.cols.length; q++) {
          const cc = meta.cols.find((c) => c.name.toLowerCase() === fk.cols[q].toLowerCase());
          const pc = pm.cols.find((c) => c.name.toLowerCase() === String(fk.refCols[q]).toLowerCase());
          if (!cc) fail(1072, `Key column '${fk.cols[q]}' doesn't exist in table`);
          if (!pc) fail(3734, `Failed to add the foreign key constraint. Missing column '${fk.refCols[q]}' for constraint '${fk.name}' in the referenced table '${fk.ref}'`);
          const norm = (c) => c.base.replace(/^INTEGER$/, 'INT') + (/INT/.test(c.base) ? '' : (c.args || []).join(','));
          if (norm(cc) !== norm(pc) || !!cc.unsigned !== !!pc.unsigned) fail(3780, `Referencing column '${cc.name}' and referenced column '${pc.name}' in foreign key constraint '${fk.name}' are incompatible.`);
          const isKey = (pm.pk && pm.pk[0] && pm.pk[0].toLowerCase() === pc.name.toLowerCase()) || pc.ai || pc.pk || pm.uniques.some((u) => u.cols[0].toLowerCase() === pc.name.toLowerCase()) || (pm.indexes || []).some((ix) => ix.colsTxt.replace(/[`\s]/g, '').split(',')[0].toLowerCase() === pc.name.toLowerCase());
          if (!isKey && !self) fail(1822, `Failed to add the foreign key constraint. Missing index for constraint '${fk.name}' in the referenced table '${fk.ref}'`);
        }
      }
      return meta;
    }
    _typeChecks(c) {
      const out = [];
      const n = qi(c.name);
      const B = c.base;
      const intRange = { TINYINT: [-128, 127, 255], SMALLINT: [-32768, 32767, 65535], MEDIUMINT: [-8388608, 8388607, 16777215], INT: [-2147483648, 2147483647, 4294967295] };
      if (B === 'VARCHAR' || B === 'CHAR' || B === 'VARBINARY' || B === 'BINARY') { const len = +(c.args[0] || 1); out.push([`__len__${c.name}`, `length(${n}) <= ${len}`]); }
      if (B === 'TINYTEXT') out.push([`__len__${c.name}`, `length(${n}) <= 255`]);
      if (intRange[B] || B === 'BIGINT') {
        out.push([`__int__${c.name}`, `typeof(${n}) IN ('integer','real','null')`]);
        if (intRange[B]) { const [lo, hi, uhi] = intRange[B]; out.push([`__range__${c.name}`, c.unsigned ? `${n} BETWEEN 0 AND ${uhi}` : `${n} BETWEEN ${lo} AND ${hi}`]); }
        else if (c.unsigned) out.push([`__range__${c.name}`, `${n} >= 0`]);
      }
      if (B === 'DECIMAL' || B === 'FLOAT' || B === 'DOUBLE' || B === 'REAL') {
        out.push([`__num__${c.name}`, `typeof(${n}) IN ('integer','real','null')`]);
        if (B === 'DECIMAL') { const p = +(c.args[0] || 10), s = +(c.args[1] || 0); out.push([`__range__${c.name}`, `abs(${n}) < ${10 ** (p - s)}${c.unsigned ? ` AND ${n} >= 0` : ''}`]); }
        else if (c.unsigned) out.push([`__range__${c.name}`, `${n} >= 0`]);
      }
      if (B === 'DATE') out.push([`__date__${c.name}`, `${n} IS NULL OR (typeof(${n}) = 'text' AND date(${n}) = ${n})`]);
      if (B === 'DATETIME') out.push([`__dtime__${c.name}`, `${n} IS NULL OR (typeof(${n}) = 'text' AND datetime(${n}) IS NOT NULL AND ${n} GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]*')`]);
      if (B === 'TIMESTAMP') out.push([`__dtime__${c.name}`, `${n} IS NULL OR (typeof(${n}) = 'text' AND datetime(${n}) IS NOT NULL AND ${n} >= '1970-01-01 00:00:01' AND ${n} < '2038-01-19 03:14:08')`]);
      if (B === 'ENUM') out.push([`__enum__${c.name}`, `${n} IN (${c.args.map((a) => sq(a)).join(', ')})`]);
      if (B === 'JSON') out.push([`__json__${c.name}`, `${n} IS NULL OR json_valid(${n})`]);
      return out;
    }
    _buildCreate(meta, tmpName) {
      const lines = [];
      const name = tmpName || meta.name;
      const aiCol = meta.cols.find((c) => c.ai);
      for (const c of meta.cols) {
        let line = qi(c.name) + ' ';
        if (c.ai) { lines.push(qi(c.name) + ' INTEGER PRIMARY KEY AUTOINCREMENT'); continue; }
        const textish = /CHAR|TEXT|ENUM|SET/.test(c.base);
        line += (c.base === 'ENUM' || c.base === 'SET' ? 'TEXT' : c.type.toUpperCase()) + (textish ? ' COLLATE NOCASE' : '');
        if (c.generated) line += ` GENERATED ALWAYS AS ${c.generated} ${c.genKind === 'STORED' ? 'STORED' : 'VIRTUAL'}`;
        if (c.notnull) line += ' NOT NULL';
        if (c.def != null && !c.generated) line += ' DEFAULT ' + c.def;
        lines.push(line);
      }
      if (meta.pk.length && !(aiCol && meta.pk.length === 1 && meta.pk[0].toLowerCase() === aiCol.name.toLowerCase())) lines.push(`PRIMARY KEY (${meta.pk.map(qi).join(', ')})`);
      for (const u of meta.uniques) lines.push(`UNIQUE (${u.cols.map(qi).join(', ')})`);
      for (const fk of meta.fks) {
        const self = fk.ref.toLowerCase() === meta.name.toLowerCase();
        lines.push(`CONSTRAINT ${qi(fk.name)} FOREIGN KEY (${fk.cols.map(qi).join(', ')}) REFERENCES ${qi(self ? name : fk.ref)} (${fk.refCols.map(qi).join(', ')})${fk.onDelete ? ' ON DELETE ' + fk.onDelete : ''}${fk.onUpdate ? ' ON UPDATE ' + fk.onUpdate : ''}`);
      }
      for (const c of meta.cols) for (const [cn, ex] of this._typeChecks(c)) lines.push(`CONSTRAINT ${qi(cn)} CHECK (${ex})`); // type errors (1264, 1366...) come first, as in MySQL
      for (const ch of meta.checks) lines.push(`CONSTRAINT ${qi(ch.name)} CHECK (${this.toSqlite(ch.expr)})`);
      return `CREATE TABLE ${qi(name)} (\n  ${lines.join(',\n  ')}\n)`;
    }
    _mysqlCreate(name) {
      const m = this.tableMeta(name);
      const lines = m.cols.map((c) => {
        let l = `  \`${c.name}\` ${c.type}`;
        if (c.notnull) l += ' NOT NULL';
        if (c.defDisplay != null) l += ` DEFAULT ${/^(CURRENT_TIMESTAMP|-?[\d.]+)$/.test(c.defDisplay) ? c.defDisplay : "'" + c.defDisplay + "'"}`;
        else if (!c.notnull && !c.ai) l += ' DEFAULT NULL';
        if (c.ai) l += ' AUTO_INCREMENT';
        return l;
      });
      const pk = m.cols.filter((c) => c.ai).map((c) => c.name);
      const pkc = pk.length ? pk : m.pk;
      if (pkc.length) lines.push(`  PRIMARY KEY (${pkc.map(bq).join(',')})`);
      for (const u of m.uniques) lines.push(`  UNIQUE KEY \`${u.name}\` (${u.cols.map(bq).join(',')})`);
      for (const r of this._indexRows(name)) if (r[3] === 1 && r[2] !== 'PRIMARY' && !m.uniques.some((u) => u.name === r[2])) lines.push(`  KEY \`${r[2]}\` (\`${r[4]}\`)`);
      for (const fk of m.fks) lines.push(`  CONSTRAINT \`${fk.name}\` FOREIGN KEY (${fk.cols.map(bq).join(', ')}) REFERENCES \`${fk.ref}\` (${fk.refCols.map(bq).join(', ')})${fk.onDelete ? ' ON DELETE ' + fk.onDelete : ''}${fk.onUpdate ? ' ON UPDATE ' + fk.onUpdate : ''}`);
      for (const ch of m.checks) lines.push(`  CONSTRAINT \`${ch.name}\` CHECK ((${ch.expr}))`);
      return `CREATE TABLE \`${m.name}\` (\n${lines.join(',\n')}\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci`;
    }
    _createTable(sql, S, i, flags) {
      let ifNot = false;
      if (S[i].u === 'IF') { ifNot = true; i += 3; }
      const name = unq(S[i].v);
      if (S[i + 1] && S[i + 1].t === '.') fail(0, 'Use USE db_name; and then CREATE TABLE table_name (database.table names are not supported in the browser lab).');
      const db = this._db();
      const exists = this.objType(name);
      if (exists) {
        if (ifNot) { this._lastWarnings = [{ code: 1050, text: `Table '${name}' already exists` }]; return [ok('Query OK, 0 rows affected, 1 warning', `Warning 1050: Table '${name}' already exists`)]; }
        fail(1050, `Table '${name}' already exists`);
      }
      this._implicitCommit();
      const warnings = [];
      const nx = S[i + 1];
      if (nx && nx.u === 'LIKE') {
        const src = unq(S[i + 2].v);
        const sm = this.meta('table', src);
        if (!sm) fail(1146, `Table '${this.current}.${src}' doesn't exist`);
        const meta = JSON.parse(JSON.stringify(sm));
        meta.name = name;
        meta.fks = [];
        meta.checks = meta.checks.map((c) => ({ ...c, name: c.name.replace(new RegExp('^' + src + '_chk', 'i'), name + '_chk') }));
        this._runDDL(this._buildCreate(meta));
        this.setMeta('table', name, meta);
        // copy normal indexes
        for (const r of db.exec(`SELECT name, sql FROM sqlite_master WHERE type='index' AND tbl_name = ${sq(src)} AND sql IS NOT NULL`)[0]?.values || []) {
          const nn = name + '__' + r[0].replace(/^.*?__/, '');
          db.run(r[1].replace(/^CREATE (UNIQUE )?INDEX "?[^"\s]+"? ON "?[^"\s(]+"?/i, (m0, u) => `CREATE ${u || ''}INDEX ${qi(nn)} ON ${qi(name)}`));
        }
        return [ok('Query OK, 0 rows affected', 'CREATE TABLE ... LIKE copies columns, keys and indexes, but NOT foreign keys.')];
      }
      if (!nx || nx.t !== '(' || (S[i + 2] && (S[i + 2].u === 'SELECT' || S[i + 2].u === 'WITH'))) {
        // CREATE TABLE t [AS] SELECT ...
        let j = i + 1;
        if (S[j] && S[j].u === 'AS') j++;
        const selTxt = sql.slice(S[j].s);
        this.lint(selTxt, 'SELECT');
        const lite = this.toSqlite(/information_schema/i.test(selTxt) ? this._virtualSchemas(selTxt) : selTxt);
        try { this._runDDL(`CREATE TABLE ${qi(name)} AS ${lite}`); } catch (e) { throw this._wrap(e, {}); }
        const info = db.exec(`PRAGMA table_info(${qi(name)})`);
        const meta = { name, cols: info.length ? info[0].values.map((v) => ({ name: v[1], type: /INT/i.test(v[2]) ? 'int' : /REAL|NUM/i.test(v[2]) ? 'decimal(10,2)' : 'varchar(255)', base: /INT/i.test(v[2]) ? 'INT' : /REAL|NUM/i.test(v[2]) ? 'DECIMAL' : 'VARCHAR', args: [], notnull: false, def: null, defDisplay: null })) : [], pk: [], uniques: [], fks: [], checks: [], indexes: [] };
        this.setMeta('table', name, meta);
        const n = this._scalar(`SELECT COUNT(*) FROM ${qi(name)}`);
        return [ok(`Query OK, ${n} row${n === 1 ? '' : 's'} affected`, `Records: ${n}  Duplicates: 0  Warnings: 0. Note: CREATE TABLE ... AS SELECT copies data but not keys or constraints.`)];
      }
      const close = matchParen(S, i + 1);
      const meta = this._parseTableBody(sql, S, i + 1, close, name, warnings);
      if (!meta.cols.length) fail(4028, 'A table must have at least one visible column.');
      try { this._runDDL(this._buildCreate(meta)); } catch (e) { throw this._wrap(e, {}); }
      const idx = meta.indexes;
      delete meta.indexes;
      this.setMeta('table', name, meta);
      for (const ix of idx || []) this._makeIndex(name, ix.name, ix.colsTxt, false);
      return [ok('Query OK, 0 rows affected', warnings.join(' ') || null)];
    }
    _runDDL(q) { const db = this._db(); db.run(q); }

    _makeIndex(table, name, colsTxt, unique) {
      const db = this._db();
      const internal = `${table}__${name}`;
      const exists = db.exec(`SELECT 1 FROM sqlite_master WHERE type='index' AND lower(name) = lower(${sq(internal)})`);
      if (exists.length) fail(1061, `Duplicate key name '${name}'`);
      const cols = this.toSqlite(colsTxt).replace(/\(\s*(\d+)\s*\)/g, '');
      try { db.run(`CREATE ${unique ? 'UNIQUE ' : ''}INDEX ${qi(internal)} ON ${qi(table)} (${cols})`); } catch (e) { throw this._wrap(e, { kind: 'INDEX' }); }
    }
    _createIndex(sql, S, i, flags) {
      const name = unq(S[i].v);
      let j = i + 1;
      if (S[j].u === 'USING') j += 2;
      if (S[j].u !== 'ON') fail(1064, 'You have an error in your SQL syntax near ' + sq(sql.slice(S[j].s, S[j].s + 30)));
      const table = unq(S[j + 1].v);
      const ot = this.objType(table);
      if (!ot) fail(1146, `Table '${this.current}.${table}' doesn't exist`);
      if (ot.type === 'view') fail(1347, `'${this.current}.${table}' is not BASE TABLE`, { hint: 'You cannot index a view. Index the base table instead.' });
      const p = j + 2;
      const pc = matchParen(S, p);
      const colsTxt = sql.slice(S[p].s + 1, S[pc].e - 1);
      this._implicitCommit();
      if (flags.unique) {
        const cols = splitTop(S, p + 1, pc).map((x) => unq(x[0].v));
        const dup = this._query(`SELECT ${cols.map(qi).join(', ')}, COUNT(*) FROM ${qi(table)} GROUP BY ${cols.map(qi).join(', ')} HAVING COUNT(*) > 1 AND ${cols.map((c) => qi(c) + ' IS NOT NULL').join(' AND ')} LIMIT 1`);
        if (dup.rows.length) fail(1062, `Duplicate entry '${dup.rows[0].slice(0, -1).join('-')}' for key '${table}.${name}'`);
      }
      this._makeIndex(table, name, colsTxt, flags.unique);
      return [ok('Query OK, 0 rows affected', flags.fulltext ? 'FULLTEXT index created as a normal index in the browser lab.' : null)];
    }
    _dropIndex(name, table) {
      const db = this._db();
      if (!table) fail(1064, "You have an error in your SQL syntax: MySQL needs DROP INDEX index_name ON table_name;");
      if (!this.objType(table)) fail(1146, `Table '${this.current}.${table}' doesn't exist`);
      if (name.toUpperCase() === 'PRIMARY') fail(0, 'Dropping the PRIMARY key is not supported in the browser lab.');
      this._implicitCommit();
      const internal = `${table}__${name}`;
      const r = db.exec(`SELECT name FROM sqlite_master WHERE type='index' AND lower(name) = lower(${sq(internal)})`);
      if (!r.length) {
        const m = this.tableMeta(table);
        const u = m && m.uniques.find((x) => x.name.toLowerCase() === name.toLowerCase());
        if (u) { m.uniques = m.uniques.filter((x) => x !== u); this._rebuild(table, m); return [ok('Query OK, 0 rows affected')]; }
        fail(1091, `Can't DROP '${name}'; check that column/key exists`);
      }
      db.run(`DROP INDEX ${qi(r[0].values[0][0])}`);
      return [ok('Query OK, 0 rows affected')];
    }

    /* ----- ALTER TABLE (rebuild strategy) ----- */
    _rebuild(table, newMeta, colMap) {
      const db = this._db();
      const oldCols = this.columnsOf(table);
      const keep = newMeta.cols.map((c) => c.name).filter((n) => colMap ? colMap[n.toLowerCase()] !== undefined : oldCols.some((o) => o.toLowerCase() === n.toLowerCase()));
      const srcCols = keep.map((n) => (colMap ? colMap[n.toLowerCase()] : n));
      const idxSql = (db.exec(`SELECT name, sql FROM sqlite_master WHERE type='index' AND tbl_name = ${sq(table)} AND sql IS NOT NULL`)[0] || { values: [] }).values;
      const trgSql = (db.exec(`SELECT sql FROM sqlite_master WHERE type='trigger' AND tbl_name = ${sq(table)}`)[0] || { values: [] }).values.map((v) => v[0]);
      const tmp = '__qc_new_' + table;
      db.run('PRAGMA foreign_keys = OFF');
      db.run('PRAGMA legacy_alter_table = ON');
      db.run('BEGIN');
      try {
        db.run(this._buildCreate(newMeta, tmp));
        if (keep.length) db.run(`INSERT INTO ${qi(tmp)} (${keep.map(qi).join(', ')}) SELECT ${srcCols.map(qi).join(', ')} FROM ${qi(table)}`);
        db.run(`DROP TABLE ${qi(table)}`);
        db.run(`ALTER TABLE ${qi(tmp)} RENAME TO ${qi(newMeta.name)}`);
        for (const [iname, isql] of idxSql) {
          const cols = /\((.*)\)\s*$/.exec(isql)[1];
          const colNames = cols.split(',').map((x) => x.trim().replace(/^"|"$/g, '').toLowerCase());
          if (colNames.every((cn) => newMeta.cols.some((c) => c.name.toLowerCase() === cn) || /\(/.test(cn))) db.run(isql.replace(/ON\s+"?[^"\s(]+"?\s*\(/i, `ON ${qi(newMeta.name)} (`));
        }
        for (const t of trgSql) { try { db.run(t); } catch (e) { /* trigger references dropped column */ } }
        const fkc = db.exec(`PRAGMA foreign_key_check(${qi(newMeta.name)})`);
        if (fkc.length && fkc[0].values.length) throw new MyErr(1452, 'Cannot add or update a child row: a foreign key constraint fails (existing rows do not match the parent table)');
        db.run('COMMIT');
      } catch (e) {
        db.run('ROLLBACK');
        db.run('PRAGMA legacy_alter_table = OFF');
        db.run('PRAGMA foreign_keys = ON');
        throw this._wrap(e, { alter: true });
      }
      db.run('PRAGMA legacy_alter_table = OFF');
      db.run('PRAGMA foreign_keys = ON');
      if (newMeta.name.toLowerCase() !== table.toLowerCase()) this.setMeta('table', table, null);
      this.setMeta('table', newMeta.name, newMeta);
    }
    _alterTable(sql, S, i) {
      const table = unq(S[i].v);
      const ot = this.objType(table);
      if (!ot) fail(1146, `Table '${this.current}.${table}' doesn't exist`);
      if (ot.type === 'view') fail(1347, `'${this.current}.${table}' is not BASE TABLE`);
      this._implicitCommit();
      const meta = JSON.parse(JSON.stringify(this.tableMeta(ot.name)));
      meta.indexes = [];
      const ops = splitTop(S, i + 1, S.length);
      let colMap = {};
      meta.cols.forEach((c) => (colMap[c.name.toLowerCase()] = c.name));
      let needRebuild = false;
      const after = [];
      const notes = [];
      const findCol = (nm) => { const c = meta.cols.find((x) => x.name.toLowerCase() === String(nm).toLowerCase()); if (!c) fail(1054, `Unknown column '${nm}' in '${table}'`); return c; };
      const place = (c, op, startIdx) => {
        const fi = op.findIndex((t, q) => q >= startIdx && (t.u === 'FIRST' || t.u === 'AFTER') && t.d === 0);
        meta.cols = meta.cols.filter((x) => x !== c);
        if (fi < 0) { meta.cols.push(c); return op; }
        if (op[fi].u === 'FIRST') meta.cols.unshift(c);
        else { const an = unq(op[fi + 1].v); const ai = meta.cols.findIndex((x) => x.name.toLowerCase() === an.toLowerCase()); if (ai < 0) fail(1054, `Unknown column '${an}' in '${table}'`); meta.cols.splice(ai + 1, 0, c); }
        return op.slice(0, fi);
      };
      for (const op of ops) {
        const u0 = op[0] && op[0].u, u1 = op[1] && op[1].u;
        if (!op.length) continue;
        if (u0 === 'ENGINE' || u0 === 'AUTO_INCREMENT' || u0 === 'DEFAULT' || u0 === 'CHARACTER' || u0 === 'CONVERT' || u0 === 'COMMENT') { notes.push('Table option accepted (no effect in the browser lab).'); continue; }
        if (u0 === 'RENAME' && (u1 === 'TO' || u1 === 'AS' || (op[1] && op[1].t !== 'w') || (u1 !== 'COLUMN' && u1 !== 'INDEX' && u1 !== 'KEY'))) {
          const nn = unq((u1 === 'TO' || u1 === 'AS' ? op[2] : op[1]).v);
          if (this.objType(nn)) fail(1050, `Table '${nn}' already exists`);
          meta.name = nn; needRebuild = true; continue;
        }
        if (u0 === 'RENAME' && u1 === 'COLUMN') {
          const c = findCol(unq(op[2].v));
          const nn = unq(op[4].v);
          if (meta.cols.some((x) => x !== c && x.name.toLowerCase() === nn.toLowerCase())) fail(1060, `Duplicate column name '${nn}'`);
          colMap[nn.toLowerCase()] = colMap[c.name.toLowerCase()];
          delete colMap[c.name.toLowerCase()];
          meta.pk = meta.pk.map((p) => (p.toLowerCase() === c.name.toLowerCase() ? nn : p));
          meta.uniques.forEach((uq) => (uq.cols = uq.cols.map((p) => (p.toLowerCase() === c.name.toLowerCase() ? nn : p))));
          meta.fks.forEach((f) => (f.cols = f.cols.map((p) => (p.toLowerCase() === c.name.toLowerCase() ? nn : p))));
          meta.checks.forEach((ch) => (ch.expr = ch.expr.replace(new RegExp('\\b' + c.name + '\\b', 'gi'), nn)));
          c.name = nn; needRebuild = true; continue;
        }
        if (u0 === 'ADD') {
          let j = 1;
          let cname = null;
          if (op[j].u === 'CONSTRAINT') { if (op[j + 1] && !/^(CHECK|PRIMARY|UNIQUE|FOREIGN)$/.test(op[j + 1].u)) { cname = unq(op[j + 1].v); j += 2; } else j++; }
          const w = op[j].u;
          if (w === 'INDEX' || w === 'KEY' || w === 'FULLTEXT' || (w === 'UNIQUE' && op[j + 1] && /^(INDEX|KEY)$/.test(op[j + 1].u) && false)) {
            let q = j + 1; if (op[q] && (op[q].u === 'INDEX' || op[q].u === 'KEY')) q++;
            let iname = null; if (op[q].t !== '(') { iname = unq(op[q].v); q++; }
            const pc = this._skipParen(op, q);
            after.push(() => this._makeIndex(meta.name, iname || unq(op[q + 1].v), sql.slice(op[q].s + 1, op[pc].e - 1), false));
            continue;
          }
          if (w === 'CHECK' || w === 'UNIQUE' || w === 'FOREIGN' || w === 'PRIMARY') {
            const fake = [{ t: '(', v: '(', s: 0, e: 0, d: 0 }, ...op.slice(1), { t: ')', v: ')', s: 0, e: 0, d: 0 }];
            const tmp = this._parseTableBody(sql, fake.map((t, q) => (q === 0 || q === fake.length - 1 ? t : { ...t, d: t.d + 1 })), 0, fake.length - 1, meta.name, notes);
            if (w === 'CHECK') { const ch = tmp.checks[0]; ch.name = cname || `${meta.name}_chk_${meta.checks.length + 1}`; if (meta.checks.some((x) => x.name.toLowerCase() === ch.name.toLowerCase())) fail(3822, `Duplicate check constraint name '${ch.name}'.`); meta.checks.push(ch); }
            if (w === 'UNIQUE') meta.uniques.push(tmp.uniques[0]);
            if (w === 'FOREIGN') { const fk = tmp.fks[0]; fk.name = cname || `${meta.name}_ibfk_${meta.fks.length + 1}`; const pm = fk.ref.toLowerCase() === meta.name.toLowerCase() ? meta : this.meta('table', fk.ref); if (!pm) fail(1824, `Failed to open the referenced table '${fk.ref}'`); meta.fks.push(fk); }
            if (w === 'PRIMARY') { if (meta.pk.length || meta.cols.some((c) => c.ai)) fail(1068, 'Multiple primary key defined'); meta.pk = tmp.pk; meta.cols.forEach((c) => { if (meta.pk.some((p) => p.toLowerCase() === c.name.toLowerCase())) { c.notnull = true; c.pk = true; } }); }
            needRebuild = true; continue;
          }
          // ADD [COLUMN] coldef [FIRST|AFTER x]
          if (w === 'COLUMN') j++;
          let rest = op.slice(j);
          const c = this._parseColumn(sql, rest.filter((t, q) => !(t.u === 'FIRST' || (t.u === 'AFTER') || (q > 0 && rest[q - 1].u === 'AFTER'))), meta.name, notes);
          if (meta.cols.some((x) => x.name.toLowerCase() === c.name.toLowerCase())) fail(1060, `Duplicate column name '${c.name}'`);
          if (c.checks) { for (const ch of c.checks) meta.checks.push({ name: ch.name || `${meta.name}_chk_${meta.checks.length + 1}`, expr: ch.expr }); delete c.checks; }
          if (c.unique) meta.uniques.push({ name: c.name, cols: [c.name] });
          if (c.notnull && c.def == null && this._scalar(`SELECT COUNT(*) FROM ${qi(table)}`) > 0) { c.def = /INT|DEC|FLOAT|DOUBLE/.test(c.base) ? '0' : "''"; c.implicitDefault = true; }
          place(c, rest, 0);
          needRebuild = true; continue;
        }
        if (u0 === 'DROP') {
          let j = 1;
          const w = op[j].u;
          if (w === 'CHECK' || w === 'CONSTRAINT') {
            const nm = unq(op[j + 1].v);
            const before = meta.checks.length + meta.fks.length + meta.uniques.length;
            meta.checks = meta.checks.filter((x) => x.name.toLowerCase() !== nm.toLowerCase());
            if (w === 'CONSTRAINT') { meta.fks = meta.fks.filter((x) => x.name.toLowerCase() !== nm.toLowerCase()); meta.uniques = meta.uniques.filter((x) => x.name.toLowerCase() !== nm.toLowerCase()); }
            if (before === meta.checks.length + meta.fks.length + meta.uniques.length) fail(3821, `Check constraint '${nm}' is not found in the table.`);
            needRebuild = true; continue;
          }
          if (w === 'FOREIGN') { const nm = unq(op[j + 2].v); const b = meta.fks.length; meta.fks = meta.fks.filter((x) => x.name.toLowerCase() !== nm.toLowerCase()); if (b === meta.fks.length) fail(1091, `Can't DROP '${nm}'; check that column/key exists`); needRebuild = true; continue; }
          if (w === 'PRIMARY') { meta.pk = []; meta.cols.forEach((c) => { c.pk = false; c.ai = false; }); needRebuild = true; continue; }
          if (w === 'INDEX' || w === 'KEY') { const nm = unq(op[j + 1].v); after.push(() => this._dropIndex(nm, meta.name)); continue; }
          if (w === 'COLUMN') j++;
          const c = findCol(unq(op[j].v));
          if (meta.cols.length === 1) fail(1090, "You can't delete all columns with ALTER TABLE; use DROP TABLE instead");
          const lc = c.name.toLowerCase();
          meta.cols = meta.cols.filter((x) => x !== c);
          meta.pk = meta.pk.filter((p) => p.toLowerCase() !== lc);
          meta.uniques = meta.uniques.filter((x) => !x.cols.some((p) => p.toLowerCase() === lc));
          meta.fks = meta.fks.filter((x) => !x.cols.some((p) => p.toLowerCase() === lc));
          meta.checks = meta.checks.filter((x) => !new RegExp('\\b' + c.name + '\\b', 'i').test(x.expr));
          delete colMap[lc];
          needRebuild = true; continue;
        }
        if (u0 === 'MODIFY' || u0 === 'CHANGE') {
          let j = 1;
          if (op[j].u === 'COLUMN') j++;
          let old;
          if (u0 === 'CHANGE') { old = findCol(unq(op[j].v)); j++; }
          const rest = op.slice(j);
          const c = this._parseColumn(sql, rest.filter((t, q) => !(t.u === 'FIRST' || t.u === 'AFTER' || (q > 0 && rest[q - 1].u === 'AFTER'))), meta.name, notes);
          if (!old) old = findCol(c.name);
          if (c.checks) { for (const ch of c.checks) meta.checks.push({ name: ch.name || `${meta.name}_chk_${meta.checks.length + 1}`, expr: ch.expr }); delete c.checks; }
          if (old.pk) { c.pk = true; c.notnull = true; }
          if (old.ai && !c.ai) c.ai = false;
          const idx = meta.cols.indexOf(old);
          const src = colMap[old.name.toLowerCase()];
          delete colMap[old.name.toLowerCase()];
          colMap[c.name.toLowerCase()] = src;
          meta.cols[idx] = c;
          if (rest.some((t) => t.u === 'FIRST' || t.u === 'AFTER')) place(c, rest, 0);
          needRebuild = true; continue;
        }
        if (u0 === 'ALTER') {
          let j = 1; if (op[j].u === 'COLUMN') j++;
          const c = findCol(unq(op[j].v));
          if (op[j + 1].u === 'SET' && op[j + 2].u === 'DEFAULT') { const t = op[j + 3]; c.def = t.t === 'str' ? sq(decodeMy(t)) : t.v; c.defDisplay = t.t === 'str' ? decodeMy(t) : t.v; }
          else if (op[j + 1].u === 'DROP') { c.def = null; c.defDisplay = null; }
          needRebuild = true; continue;
        }
        fail(1064, `You have an error in your SQL syntax near '${textOf(sql, op).slice(0, 50)}'`);
      }
      const colMapFinal = {};
      meta.cols.forEach((c) => { const src = colMap[c.name.toLowerCase()]; if (src !== undefined) colMapFinal[c.name.toLowerCase()] = src; });
      if (needRebuild) this._rebuild(ot.name, meta, colMapFinal);
      for (const f of after) f();
      const n = this._scalar(`SELECT COUNT(*) FROM ${qi(meta.name)}`);
      const rn = needRebuild ? n : 0;
      return [ok(`Query OK, ${rn} row${rn === 1 ? '' : 's'} affected`, `Records: ${rn}  Duplicates: 0  Warnings: 0${notes.length ? '. ' + notes.join(' ') : ''}`)];
    }
    _dropTable(S, i, flags) {
      let ifx = false;
      if (S[i].u === 'IF') { ifx = true; i += 2; }
      const names = splitTop(S, i, S.length).map((p) => unq(p[0].v));
      const db = this._db();
      const warns = [];
      for (const nm of names) {
        const ot = this.objType(nm);
        if (!ot || ot.type !== 'table') {
          if (ifx) { warns.push(`Unknown table '${this.current}.${nm}'`); continue; }
          fail(1051, `Unknown table '${this.current}.${nm}'`);
        }
        const refs = this.referencingTables(ot.name).filter((r) => !names.some((x) => x.toLowerCase() === r.table.toLowerCase()));
        if (refs.length) fail(3730, `Cannot drop table '${ot.name}' referenced by a foreign key constraint '${refs[0].fk.name}' on table '${refs[0].table}'.`);
      }
      this._implicitCommit();
      db.run('PRAGMA foreign_keys = OFF');
      try {
        for (const nm of names) {
          const ot = this.objType(nm);
          if (!ot || ot.type !== 'table') continue;
          db.run(`DROP TABLE ${qi(ot.name)}`);
          this.setMeta('table', ot.name, null);
          db.run(`DELETE FROM __qc_meta WHERE kind = 'trigger' AND json LIKE ${sq('%"table":"' + ot.name + '"%')}`);
        }
      } finally { db.run('PRAGMA foreign_keys = ON'); }
      this._lastWarnings = warns.map((w) => ({ code: 1051, text: w }));
      return [ok(`Query OK, 0 rows affected${warns.length ? `, ${warns.length} warning${warns.length > 1 ? 's' : ''}` : ''}`, warns.length ? 'Note 1051: ' + warns.join('; ') : null)];
    }
    _truncate(S) {
      const nm = unq((S[1].u === 'TABLE' ? S[2] : S[1]).v);
      const ot = this.objType(nm);
      if (!ot || ot.type !== 'table') fail(1146, `Table '${this.current}.${nm}' doesn't exist`);
      const refs = this.referencingTables(ot.name);
      if (refs.length) fail(1701, `Cannot truncate a table referenced in a foreign key constraint (\`${this.current}\`.\`${refs[0].table}\`, CONSTRAINT \`${refs[0].fk.name}\`)`);
      this._implicitCommit();
      const db = this._db();
      db.run(`DELETE FROM ${qi(ot.name)}`);
      try { db.run(`DELETE FROM sqlite_sequence WHERE name = ${sq(ot.name)}`); } catch (e) { /* no sequence */ }
      return [ok('Query OK, 0 rows affected', 'TRUNCATE is DDL: it committed automatically and cannot be rolled back. AUTO_INCREMENT restarts at 1.')];
    }
    _renameTable(S) {
      const pairs = splitTop(S, 2, S.length);
      this._implicitCommit();
      for (const p of pairs) {
        const a = unq(p[0].v), b = unq(p[2].v);
        const ot = this.objType(a);
        if (!ot) fail(1146, `Table '${this.current}.${a}' doesn't exist`);
        if (this.objType(b)) fail(1050, `Table '${b}' already exists`);
        const m = this.tableMeta(ot.name);
        m.name = b;
        this._rebuild(ot.name, m);
        for (const t of this.userTables(null, false)) { const tm = this.meta('table', t.name); if (tm && tm.fks.some((f) => f.ref.toLowerCase() === a.toLowerCase())) { tm.fks.forEach((f) => { if (f.ref.toLowerCase() === a.toLowerCase()) f.ref = b; }); this.setMeta('table', t.name, tm); } }
      }
      return [ok('Query OK, 0 rows affected')];
    }

    /* ----- views ----- */
    _createView(sql, S, i, flags, verb) {
      let ifNot = false;
      if (S[i].u === 'IF') { ifNot = true; i += 3; }
      const name = unq(S[i].v);
      let j = i + 1;
      let colList = null;
      if (S[j].t === '(') { const c = matchParen(S, j); colList = splitTop(S, j + 1, c).map((x) => unq(x[0].v)); j = c + 1; }
      if (S[j].u !== 'AS') fail(1064, `You have an error in your SQL syntax near '${sql.slice(S[j].s, S[j].s + 30)}'`);
      let selEnd = S.length;
      let check = null;
      const w = S.findIndex((t, q) => q > j && t.u === 'WITH' && t.d === 0 && S[q + 1] && (/^(CASCADED|LOCAL|CHECK)$/.test(S[q + 1].u)));
      if (w > 0) { selEnd = w; check = S[w + 1].u === 'LOCAL' ? 'LOCAL' : 'CASCADED'; }
      const select = sql.slice(S[j + 1].s, S[selEnd - 1].e);
      const existing = this.objType(name);
      if (existing && existing.type === 'table') fail(1050, `Table '${name}' already exists`, { hint: 'Tables and views share one namespace. Use a different name, for example a v_ prefix for views.' });
      if (existing && verb === 'CREATE' && !flags.orReplace) { if (ifNot) return [ok('Query OK, 0 rows affected, 1 warning')]; fail(1050, `Table '${name}' already exists`); }
      if (!existing && verb === 'ALTER') fail(1146, `Table '${this.current}.${name}' doesn't exist`);
      this.lint(select, 'SELECT');
      const lite = this.toSqlite(select);
      try { this._query(`SELECT * FROM (${lite}) LIMIT 0`); } catch (e) { throw this._wrap(e, {}); }
      this._implicitCommit();
      const db = this._db();
      db.run('PRAGMA legacy_alter_table = ON');
      try {
        if (existing) db.run(`DROP VIEW ${qi(existing.name)}`);
        db.run(`CREATE VIEW ${qi(name)}${colList ? ' (' + colList.map(qi).join(', ') + ')' : ''} AS ${lite}`);
      } catch (e) { throw this._wrap(e, {}); } finally { db.run('PRAGMA legacy_alter_table = OFF'); }
      this.setMeta('view', name, { name, select: select.replace(/\s+/g, ' ').trim(), check, security: flags.security || 'DEFINER', colList });
      return [ok('Query OK, 0 rows affected')];
    }
    _dropView(S, i) {
      let ifx = false;
      if (S[i].u === 'IF') { ifx = true; i += 2; }
      const names = splitTop(S, i, S.length).map((p) => unq(p[0].v));
      const db = this._db();
      this._implicitCommit();
      for (const nm of names) {
        const ot = this.objType(nm);
        if (!ot) { if (ifx) continue; fail(1051, `Unknown table '${this.current}.${nm}'`); }
        if (ot.type !== 'view') fail(1347, `'${this.current}.${nm}' is not VIEW`);
        db.run(`DROP VIEW ${qi(ot.name)}`);
        this.setMeta('view', ot.name, null);
      }
      return [ok('Query OK, 0 rows affected', 'Dropping a view never deletes the base table or its rows.')];
    }
    _viewTarget(vname) { // -> {table, where, map:{viewCol: baseExpr}, check, vm} or throws 1288
      const vm = this.meta('view', vname);
      if (!vm) return null;
      const S = sigOf(tokenize(vm.select));
      const bad = S.some((t, q) => t.d === 0 && t.t === 'w' && /^(GROUP|HAVING|DISTINCT|UNION|JOIN|LIMIT)$/.test(t.u)) || S.some((t, q) => t.t === 'w' && AGG.has(t.u) && S[q + 1] && S[q + 1].t === '(') || S.some((t, q) => t.t === ',' && t.d === 0 && this._inFromList(S, q));
      if (bad) fail(1288, `The target table ${vm.name} of the UPDATE is not updatable`, { hint: 'Views with GROUP BY, HAVING, DISTINCT, aggregates, UNION or joins cannot be changed. Update the base table instead.' });
      const f = S.findIndex((t) => t.u === 'FROM' && t.d === 0);
      const w = S.findIndex((t) => t.u === 'WHERE' && t.d === 0);
      const table = unq(S[f + 1].v);
      let alias = null;
      if (S[f + 2] && S[f + 2].u === 'AS') alias = unq(S[f + 3].v); else if (S[f + 2] && S[f + 2].t === 'w' && S[f + 2].u !== 'WHERE') alias = unq(S[f + 2].v);
      const items = splitTop(S, 1, f);
      const map = {};
      items.forEach((it, idx) => {
        const asI = it.findIndex((t) => t.u === 'AS');
        const exprT = asI > 0 ? it.slice(0, asI) : it;
        const nm = asI > 0 ? unq(it[asI + 1].v) : unq(exprT[exprT.length - 1].v);
        const vcol = vm.colList ? vm.colList[idx] : nm;
        let ex = textOf(vm.select, exprT);
        if (alias) ex = ex.replace(new RegExp('\\b' + alias + '\\.', 'g'), '');
        map[vcol.toLowerCase()] = ex;
        if (exprT.length === 1 && exprT[0].v === '*') this.columnsOf(table).forEach((c) => (map[c.toLowerCase()] = c));
      });
      let where = w > 0 ? vm.select.slice(S[w + 1].s) : null;
      if (where && alias) where = where.replace(new RegExp('\\b' + alias + '\\.', 'g'), '');
      const baseIsView = this.objType(table) && this.objType(table).type === 'view';
      if (baseIsView) fail(0, 'Changing data through a view built on another view is not supported in the browser lab.');
      return { table, where, map, check: vm.check, vm };
    }
    _mapViewExpr(txt, map) { // rename view columns to base expressions
      const T = tokenize(txt);
      const S = sigOf(T);
      let out = txt;
      const edits = [];
      S.forEach((t, q) => {
        if ((t.t === 'w' || t.t === 'qid') && !(S[q - 1] && S[q - 1].t === '.') && !(S[q + 1] && S[q + 1].t === '(')) { const m = map[unq(t.v).toLowerCase()]; if (m && m.toLowerCase() !== unq(t.v).toLowerCase()) edits.push([t.s, t.e, '(' + m + ')']); }
      });
      edits.sort((a, b) => b[0] - a[0]).forEach(([s, e, r]) => (out = out.slice(0, s) + r + out.slice(e)));
      return out;
    }

    /* ----- routines ----- */
    _createRoutine(sql, S, i, kind, flags) {
      const name = unq(S[i + 1].v);
      const p = i + 2;
      if (S[p].t !== '(') fail(1064, 'You have an error in your SQL syntax: the routine name must be followed by (parameters)');
      const pc = matchParen(S, p);
      const params = splitTop(S, p + 1, pc).filter((x) => x.length).map((x) => {
        let mode = 'IN', q = 0;
        if (/^(IN|OUT|INOUT)$/.test(x[0].u) && kind === 'PROCEDURE') { mode = x[0].u; q = 1; }
        return { mode, name: unq(x[q].v), type: textOf(sql, x.slice(q + 1)) };
      });
      let j = pc + 1;
      let returns = null;
      if (kind === 'FUNCTION') {
        if (S[j].u !== 'RETURNS') fail(1064, 'You have an error in your SQL syntax: a FUNCTION needs RETURNS type');
        let q = j + 1;
        q++;
        if (S[q] && S[q].t === '(') q = matchParen(S, q) + 1;
        while (S[q] && /^(UNSIGNED|CHARSET|CHARACTER|SET|COLLATE)$/.test(S[q].u)) q++;
        returns = textOf(sql, S.slice(j + 1, q));
        j = q;
      }
      const ch = { deterministic: false, dataAccess: null, security: flags.security || 'DEFINER' };
      while (S[j] && /^(DETERMINISTIC|NOT|NO|READS|MODIFIES|CONTAINS|SQL|COMMENT|LANGUAGE)$/.test(S[j].u)) {
        const u = S[j].u;
        if (u === 'DETERMINISTIC') { ch.deterministic = true; j++; }
        else if (u === 'NOT' && S[j + 1].u === 'DETERMINISTIC') j += 2;
        else if (u === 'NO' && S[j + 1].u === 'SQL') { ch.dataAccess = 'NO SQL'; j += 2; }
        else if (u === 'READS') { ch.dataAccess = 'READS SQL DATA'; j += 3; }
        else if (u === 'MODIFIES') { ch.dataAccess = 'MODIFIES SQL DATA'; j += 3; }
        else if (u === 'CONTAINS') { ch.dataAccess = 'CONTAINS SQL'; j += 2; }
        else if (u === 'SQL' && S[j + 1].u === 'SECURITY') { ch.security = S[j + 2].u; j += 3; }
        else if (u === 'COMMENT' || u === 'LANGUAGE') j += 2;
        else break;
      }
      if (!S[j]) fail(1064, 'You have an error in your SQL syntax: the routine has no body');
      const body = sql.slice(S[j].s);
      if (kind === 'FUNCTION' && !this.trustCreators && !ch.deterministic && !(ch.dataAccess === 'NO SQL' || ch.dataAccess === 'READS SQL DATA')) {
        fail(1418, 'This function has none of DETERMINISTIC, NO SQL, or READS SQL DATA in its declaration and binary logging is enabled (you *might* want to use the less safe log_bin_trust_function_creators variable)', { hint: 'Add DETERMINISTIC (same input, same output) or READS SQL DATA after RETURNS. Do not switch the global safety flag off.' });
      }
      const nodes = this._parseBody(body);
      if (this.meta('routine', name)) fail(1304, `${kind} ${name} already exists`);
      const r = { name, type: kind, params, returns, body, nodesSrc: body, deterministic: ch.deterministic, security: ch.security, source: `CREATE DEFINER=\`root\`@\`localhost\` ${kind} \`${name}\`(${params.map((x) => (kind === 'PROCEDURE' ? x.mode + ' ' : '') + x.name + ' ' + x.type).join(', ')})${returns ? '\n    RETURNS ' + returns : ''}\n${ch.deterministic ? '    DETERMINISTIC\n' : ''}${body}`, created: nowStr() };
      this.setMeta('routine', name, r);
      if (kind === 'FUNCTION') this._registerFunction(this._db(), r);
      void nodes;
      return [ok('Query OK, 0 rows affected')];
    }
    _dropRoutine(S, i, kind) {
      let ifx = false;
      if (S[i].u === 'IF') { ifx = true; i += 2; }
      const name = unq(S[i].v);
      const r = this.meta('routine', name);
      if (!r || r.type !== kind) { if (ifx) return [ok('Query OK, 0 rows affected, 1 warning')]; fail(1305, `${kind} ${this.current}.${name} does not exist`); }
      this.setMeta('routine', name, null);
      if (kind === 'FUNCTION') { try { this._db().create_function(name, () => { throw new Error(`§1305§42000§FUNCTION ${this.current}.${name} does not exist`); }); } catch (e) { /* ignore */ } }
      return [ok('Query OK, 0 rows affected')];
    }
    _registerFunction(db, r) {
      const self = this;
      const n = r.params.length;
      const f = function () {
        const args = [...arguments];
        return self._runFunction(db, r, args);
      };
      Object.defineProperty(f, 'length', { value: n });
      db.create_function(r.name, f);
    }
    _runFunction(db, r, args) {
      const locals = {};
      r.params.forEach((p, i) => (locals[p.name.toLowerCase()] = args[i] === undefined ? null : args[i]));
      const nodes = this._parseBody(r.body);
      const ctx = { locals, results: [], fn: true, db };
      try { this._execNodes(nodes, ctx); } catch (e) {
        if (e && e.__return) { const v = e.value; return typeof v === 'boolean' ? (v ? 1 : 0) : v; }
        if (e instanceof MyErr) throw new Error(`§${e.code}§${e.state}§${e.text}`);
        throw e;
      }
      throw new Error('§1321§2F005§FUNCTION ' + r.name + ' ended without RETURN');
    }

    // compound statement parser
    _parseBody(body) {
      const T = sigOf(tokenize(body));
      let i = 0;
      const src = body;
      const peek = (o = 0) => T[i + o];
      const U = (o = 0) => (T[i + o] && T[i + o].u) || '';
      const parseUntil = (stops) => {
        const nodes = [];
        while (i < T.length && !stops.includes(U()) ) {
          if (T[i].t === ';') { i++; continue; }
          nodes.push(parseStmt());
        }
        return nodes;
      };
      const stmtEnd = () => { // index of ; at depth 0 (relative)
        const d0 = T[i].d;
        let j = i;
        while (j < T.length && !(T[j].t === ';' && T[j].d === d0)) j++;
        return j;
      };
      const parseStmt = () => {
        const u = U();
        if (/^\w+$/.test(T[i].v) && T[i + 1] && T[i + 1].v === ':' ) { i += 2; } // label:
        if (u === 'BEGIN') {
          i++;
          const nodes = parseUntil(['END']);
          i++; // END
          if (T[i] && T[i].t === 'w' && T[i].u !== 'IF' && T[i].t !== ';' && !/^(ELSE|ELSEIF|END|WHEN)$/.test(T[i].u)) { if (T[i + 1] && T[i + 1].t === ';') i++; }
          return { k: 'block', nodes };
        }
        if (u === 'DECLARE') {
          if (/^(EXIT|CONTINUE|UNDO)$/.test(U(1)) && U(2) === 'HANDLER') {
            const type = U(1);
            i += 4; // DECLARE EXIT HANDLER FOR
            const conds = [];
            while (i < T.length && !(T[i].u === 'BEGIN' || (T[i].t === 'w' && !/^(SQLEXCEPTION|SQLWARNING|NOT|FOUND|SQLSTATE|VALUE)$/.test(T[i].u) && T[i].t !== ','))) { conds.push(T[i].v); i++; if (T[i - 1].t === 'str') { /* sqlstate value */ } }
            const stmt = parseStmt();
            return { k: 'handler', type, conds: conds.join(' ').toUpperCase(), stmt };
          }
          if (U(2) === 'CURSOR' || U(1) === 'CURSOR') fail(0, 'Cursors are not supported in the browser lab.');
          const e = stmtEnd();
          const parts = T.slice(i + 1, e);
          const defI = parts.findIndex((t) => t.u === 'DEFAULT');
          const names = [];
          let q = 0;
          while (parts[q] && (parts[q].t === 'w' || parts[q].t === ',')) { if (parts[q].t === 'w') { names.push(parts[q].v.toLowerCase()); if (!(parts[q + 1] && parts[q + 1].t === ',')) break; } q++; }
          const def = defI >= 0 ? textOf(src, parts.slice(defI + 1)) : null;
          i = e + 1;
          return { k: 'declare', names, def };
        }
        if (u === 'IF') {
          i++;
          const branches = [];
          let condStart = i;
          while (U() !== 'THEN') i++;
          let cond = textOf(src, T.slice(condStart, i));
          i++;
          let nodes = parseUntil(['ELSEIF', 'ELSE', 'END']);
          branches.push({ cond, nodes });
          while (U() === 'ELSEIF') { i++; condStart = i; while (U() !== 'THEN') i++; cond = textOf(src, T.slice(condStart, i)); i++; nodes = parseUntil(['ELSEIF', 'ELSE', 'END']); branches.push({ cond, nodes }); }
          let elseNodes = null;
          if (U() === 'ELSE') { i++; elseNodes = parseUntil(['END']); }
          i += 2; // END IF
          return { k: 'if', branches, elseNodes };
        }
        if (u === 'WHILE') {
          i++;
          const cs = i;
          while (U() !== 'DO') i++;
          const cond = textOf(src, T.slice(cs, i));
          i++;
          const nodes = parseUntil(['END']);
          i += 2;
          return { k: 'while', cond, nodes };
        }
        if (u === 'SET') {
          const e = stmtEnd();
          const parts = splitTop(T, i + 1, e).map((p) => {
            const eq = p.findIndex((t) => t.v === '=' || t.v === ':=');
            return { target: p.slice(0, eq).map((t) => t.v).join('').toLowerCase(), expr: textOf(src, p.slice(eq + 1)) };
          });
          i = e + 1;
          return { k: 'set', parts };
        }
        if (u === 'SIGNAL' || u === 'RESIGNAL') {
          const e = stmtEnd();
          const parts = T.slice(i, e);
          const st = parts.find((t) => t.t === 'str');
          const mi = parts.findIndex((t) => t.u === 'MESSAGE_TEXT');
          const msg = mi >= 0 ? textOf(src, parts.slice(mi + 2)) : null;
          i = e + 1;
          return { k: 'signal', state: st ? decodeMy(st) : '45000', msg };
        }
        if (u === 'RETURN') { const e = stmtEnd(); const expr = textOf(src, T.slice(i + 1, e)); i = e + 1; return { k: 'return', expr }; }
        if (u === 'LEAVE' || u === 'ITERATE') { const e = stmtEnd(); i = e + 1; return { k: 'leave' }; }
        const e = stmtEnd();
        const text = textOf(src, T.slice(i, e));
        i = e + 1;
        return { k: 'sql', text };
      };
      const nodes = [];
      while (i < T.length) { if (T[i].t === ';') { i++; continue; } nodes.push(parseStmt()); }
      return nodes;
    }
    _subst(text, locals) { // replace local variable names by :__l_name parameters
      const T = tokenize(text);
      const S = sigOf(T);
      const edits = [];
      const binds = {};
      let inInto = false;
      S.forEach((t, q) => {
        if (t.u === 'INTO' && S[q - 1] && S[q - 1].u !== 'INSERT' && S[q - 1].u !== 'REPLACE' && S[q - 1].u !== 'IGNORE') { inInto = true; return; }
        if (inInto) { if (t.t === 'w' || t.t === ',' || t.t === 'var') return; inInto = false; } // SELECT ... INTO local_var: keep the name
        if (t.t !== 'w') return;
        const nm = t.v.toLowerCase();
        if (!(nm in locals)) return;
        if (S[q - 1] && (S[q - 1].t === '.' || S[q - 1].u === 'AS')) return;
        if (S[q + 1] && (S[q + 1].t === '.' || S[q + 1].t === '(')) return;
        edits.push([t.s, t.e, ':__l_' + nm]);
        binds[':__l_' + nm] = locals[nm];
      });
      let out = text;
      edits.sort((a, b) => b[0] - a[0]).forEach(([s, e, r]) => (out = out.slice(0, s) + r + out.slice(e)));
      return { text: out, binds };
    }
    _eval(expr, ctx) {
      const { text, binds } = this._subst(expr, ctx.locals);
      const st = ctx.db.prepare('SELECT ' + this.toSqlite(text));
      try { st.bind(this._bind(binds)); return st.step() ? st.get()[0] : null; } finally { st.free(); }
    }
    _execNodes(nodes, ctx) {
      for (const n of nodes) this._execNode(n, ctx);
    }
    _execNode(n, ctx) {
      const handlerRun = (err) => {
        const h = ctx.handlers && ctx.handlers.find((x) => /SQLEXCEPTION/.test(x.conds) || (err && x.conds.includes(String(err.state))));
        if (!h) throw err;
        this._execNode(h.stmt, ctx);
        if (h.type === 'EXIT') throw { __exit: true };
      };
      try {
        switch (n.k) {
          case 'block': {
            const saved = ctx.handlers;
            ctx.handlers = (ctx.handlers || []).slice();
            try { this._execNodes(n.nodes, ctx); } finally { ctx.handlers = saved; }
            return;
          }
          case 'declare': {
            const v = n.def != null ? this._eval(n.def, ctx) : null;
            n.names.forEach((nm) => (ctx.locals[nm] = v));
            return;
          }
          case 'handler': ctx.handlers = ctx.handlers || []; ctx.handlers.push(n); return;
          case 'if': {
            for (const b of n.branches) { const v = this._eval(b.cond, ctx); if (v && Number(v) !== 0) { this._execNodes(b.nodes, ctx); return; } }
            if (n.elseNodes) this._execNodes(n.elseNodes, ctx);
            return;
          }
          case 'while': { let guard = 0; while (true) { const v = this._eval(n.cond, ctx); if (!(v && Number(v) !== 0)) break; this._execNodes(n.nodes, ctx); if (++guard > 100000) fail(0, 'Loop stopped after 100000 rounds.'); } return; }
          case 'set': {
            for (const p of n.parts) {
              const v = this._eval(p.expr, ctx);
              if (p.target.startsWith('@')) this.vars[p.target.slice(1)] = v;
              else if (/^new\./.test(p.target)) fail(0, 'SET NEW.col is only valid inside a BEFORE trigger.');
              else ctx.locals[p.target] = v;
            }
            return;
          }
          case 'signal': {
            const msg = n.msg != null ? this._eval(n.msg, ctx) : 'Unhandled user-defined exception condition';
            throw new MyErr(n.state === '45000' ? 1644 : 1644, String(msg), { state: n.state });
          }
          case 'return': { const v = this._eval(n.expr, ctx); throw { __return: true, value: v }; }
          case 'leave': throw { __exit: true };
          case 'sql': {
            if (ctx.fn && /^\s*SELECT\b/i.test(n.text) && !/\bINTO\b/i.test(n.text)) fail(1415, 'Not allowed to return a result set from a function');
            const { text, binds } = this._subst(n.text, ctx.locals);
            this._locals = ctx.locals;
            const saved = this.current;
            let rs;
            try { rs = this.exec(text, binds); } finally { this._locals = null; }
            void saved;
            for (const r of rs) if (r.type === 'rows') ctx.results.push(r);
            return;
          }
        }
      } catch (e) {
        if (e && (e.__exit || e.__return)) throw e;
        if (n.k === 'block' || n.k === 'if' || n.k === 'while') throw e;
        const err = e instanceof MyErr ? e : this._wrap(e, {});
        handlerRun(err);
      }
    }
    _call(sql, S) {
      const name = unq(S[1].v);
      const r = this.meta('routine', name);
      if (!r || r.type !== 'PROCEDURE') fail(1305, `PROCEDURE ${this.current}.${name} does not exist`);
      let args = [];
      if (S[2] && S[2].t === '(') { const c = matchParen(S, 2); args = splitTop(S, 3, c); }
      if (args.length !== r.params.length) fail(1318, `Incorrect number of arguments for PROCEDURE ${this.current}.${name}; expected ${r.params.length}, got ${args.length}`);
      const locals = {};
      const outs = [];
      r.params.forEach((p, i) => {
        const a = args[i];
        const nm = p.name.toLowerCase();
        if (p.mode === 'OUT' || p.mode === 'INOUT') {
          if (!(a.length === 1 && a[0].t === 'var')) fail(1414, `OUT or INOUT argument ${i + 1} for routine ${this.current}.${name} is not a variable or NEW pseudo-variable in BEFORE trigger`);
          const vn = a[0].v.slice(1).toLowerCase();
          outs.push([nm, vn]);
          locals[nm] = p.mode === 'INOUT' ? (this.vars[vn] === undefined ? null : this.vars[vn]) : null;
        } else locals[nm] = this._scalar('SELECT ' + this.toSqlite(textOf(sql, a)));
      });
      const ctx = { locals, results: [], db: this._db() };
      const nodes = this._parseBody(r.body);
      let err = null;
      try { this._execNodes(nodes, ctx); } catch (e) {
        if (e && (e.__exit || e.__return)) { /* finished */ } else err = e;
      }
      outs.forEach(([nm, vn]) => (this.vars[vn] = ctx.locals[nm] === undefined ? null : ctx.locals[nm]));
      if (err) { if (ctx.results.length) err.partial = ctx.results; throw err; }
      return [...ctx.results, ok('Query OK, 0 rows affected')];
    }

    /* ----- triggers ----- */
    _createTrigger(sql, S, i) {
      const name = unq(S[i].v);
      const timing = S[i + 1].u, event = S[i + 2].u;
      if (!/^(BEFORE|AFTER)$/.test(timing) || !/^(INSERT|UPDATE|DELETE)$/.test(event)) fail(1064, 'You have an error in your SQL syntax: expected BEFORE|AFTER INSERT|UPDATE|DELETE');
      if (S[i + 3].u !== 'ON') fail(1064, 'You have an error in your SQL syntax: expected ON table_name');
      const table = unq(S[i + 4].v);
      const ot = this.objType(table);
      if (!ot || ot.type !== 'table') fail(1146, `Table '${this.current}.${table}' doesn't exist`);
      let j = i + 5;
      if (S[j].u === 'FOR') j += 3;
      if (S[j] && (S[j].u === 'FOLLOWS' || S[j].u === 'PRECEDES')) j += 2;
      const body = sql.slice(S[j].s);
      if (this.meta('trigger', name)) fail(1359, 'Trigger already exists');
      const nodes = this._parseBody(body);
      // flatten: BEGIN ... END -> list
      let list = nodes.length === 1 && nodes[0].k === 'block' ? nodes[0].nodes : nodes;
      let when = null;
      if (list.length === 1 && list[0].k === 'if' && list[0].branches.length === 1 && !list[0].elseNodes) { when = list[0].branches[0].cond; list = list[0].branches[0].nodes; }
      const stmts = [];
      let emulatedSet = false;
      for (const n of list) {
        if (n.k === 'sql') { const tx = this.toSqlite(n.text); stmts.push(tx); continue; }
        if (n.k === 'signal') { stmts.push(`SELECT RAISE(ABORT, ${sq('§1644§' + n.state + '§' + (n.msg ? decodeMy(sigOf(tokenize(n.msg))[0]) : 'Unhandled user-defined exception condition'))})`); continue; }
        if (n.k === 'set' && n.parts.every((p) => /^new\./.test(p.target))) {
          if (timing !== 'BEFORE') fail(1362, 'Updating of NEW row is not allowed in after trigger');
          if (event === 'DELETE') fail(1363, 'There is no NEW row in on DELETE trigger');
          emulatedSet = true;
          stmts.push(`UPDATE ${qi(ot.name)} SET ${n.parts.map((p) => qi(p.target.slice(4)) + ' = ' + this.toSqlite(p.expr.replace(/\bNEW\./gi, 'NEW.'))).join(', ')} WHERE rowid = NEW.rowid`);
          continue;
        }
        fail(0, 'This trigger uses IF/ELSE branches or variables that the browser lab cannot translate. Keep the body to: one IF condition THEN ... END IF with INSERT/UPDATE/DELETE, SET NEW.col = ..., or SIGNAL. On a real MySQL server the full syntax works.');
      }
      if (!stmts.length) fail(1064, 'The trigger body is empty.');
      const liteTiming = emulatedSet ? 'AFTER' : timing;
      const liteSql = `CREATE TRIGGER ${qi(name)} ${liteTiming} ${event} ON ${qi(ot.name)} FOR EACH ROW${when ? ' WHEN ' + this.toSqlite(when) : ''} BEGIN ${stmts.map((s) => s + ';').join(' ')} END`;
      this._implicitCommit();
      try { this._db().run(liteSql); } catch (e) { throw this._wrap(e, {}); }
      this.setMeta('trigger', name, { name, timing, event, table: ot.name, body, source: sql.slice(S[0].s).trim() });
      return [ok('Query OK, 0 rows affected', emulatedSet ? 'Browser note: SQLite cannot change NEW values before saving, so this BEFORE trigger is emulated by fixing the row straight after it is saved. A real MySQL server does it before. (A CHECK on that column would fire first here.)' : null)];
    }
    _dropTrigger(S, i) {
      let ifx = false;
      if (S[i].u === 'IF') { ifx = true; i += 2; }
      const name = unq(S[i].v);
      if (!this.meta('trigger', name)) { if (ifx) return [ok('Query OK, 0 rows affected, 1 warning')]; fail(1360, 'Trigger does not exist'); }
      this._db().run(`DROP TRIGGER IF EXISTS ${qi(name)}`);
      this.setMeta('trigger', name, null);
      return [ok('Query OK, 0 rows affected')];
    }

    /* ----- users and grants (simulated) ----- */
    _acct(toks) { // 'user'@'host'
      const parts = toks.map((t) => t.v).join('');
      const m = /^['`"]?([^'`"@]*)['`"]?(?:@['`"]?([^'`"]*)['`"]?)?/.exec(parts);
      return { user: m[1], host: m[2] || '%' };
    }
    _users(sql, S) {
      const k0 = S[0].u, k1 = S[1] && S[1].u;
      const fmt = (a) => `'${a.user}'@'${a.host}'`;
      if (k0 === 'FLUSH') return [ok('Query OK, 0 rows affected')];
      if (k0 === 'CREATE' && k1 === 'ROLE') return [ok('Query OK, 0 rows affected')];
      if (k0 === 'CREATE') {
        let i = 2, ifx = false;
        if (S[2].u === 'IF') { ifx = true; i = 5; }
        const end = S.findIndex((t, q) => q > i && t.t === 'w' && /^(IDENTIFIED|REQUIRE|WITH|PASSWORD|ACCOUNT|DEFAULT)$/.test(t.u));
        const a = this._acct(S.slice(i, end < 0 ? S.length : end));
        if (this.users.some((u) => u.user === a.user && u.host === a.host)) { if (ifx) return [ok('Query OK, 0 rows affected, 1 warning')]; fail(1396, `Operation CREATE USER failed for ${fmt(a)}`); }
        const pwTok = S.find((t, q) => S[q - 1] && S[q - 1].u === 'BY' && t.t === 'str');
        const plugin = (S.find((t, q) => S[q - 1] && S[q - 1].u === 'WITH') || {}).v || 'caching_sha2_password';
        const pw = pwTok ? decodeMy(pwTok) : '';
        this.users.push({ user: a.user, host: a.host, plugin, grants: [`GRANT USAGE ON *.* TO \`${a.user}\`@\`${a.host}\``] });
        const weak = pw && (pw.length < 12 || /^(password|admin|root|123456|qwerty)/i.test(pw));
        return [ok('Query OK, 0 rows affected', (a.host === '%' ? "Host '%' means this account can log in from ANY machine. Prefer 'localhost' or a specific IP. " : '') + (weak ? 'That password is short or common. Use a long unique passphrase.' : '') || null)];
      }
      if (k0 === 'DROP') {
        let i = 2; if (S[2].u === 'IF') i = 4;
        const a = this._acct(S.slice(i));
        const idx = this.users.findIndex((u) => u.user === a.user && u.host === a.host);
        if (idx < 0) fail(1396, `Operation DROP USER failed for ${fmt(a)}`);
        this.users.splice(idx, 1);
        return [ok('Query OK, 0 rows affected')];
      }
      if (k0 === 'ALTER') return [ok('Query OK, 0 rows affected')];
      // GRANT / REVOKE
      const onI = S.findIndex((t) => t.u === 'ON');
      const toI = S.findIndex((t) => t.u === (k0 === 'GRANT' ? 'TO' : 'FROM'));
      if (onI < 0 || toI < 0) fail(1064, 'You have an error in your SQL syntax: GRANT privileges ON db.object TO user');
      const privs = textOf(sql, S.slice(1, onI)).replace(/\s+/g, ' ').toUpperCase();
      let objToks = S.slice(onI + 1, toI);
      let objKind = '';
      if (objToks[0] && /^(PROCEDURE|FUNCTION|TABLE)$/.test(objToks[0].u)) { objKind = objToks[0].u === 'TABLE' ? '' : objToks[0].u + ' '; objToks = objToks.slice(1); }
      const obj = objToks.map((t) => (t.t === 'qid' ? unq(t.v) : t.v)).join('').replace(/^([^.*]+)\.([^.*]+)$/, '`$1`.`$2`').replace(/^([^.`]+)\.\*$/, '`$1`.*');
      const withG = S.slice(toI).some((t) => t.u === 'GRANT' && S[S.indexOf(t) - 1] && S[S.indexOf(t) - 1].u === 'WITH');
      const a = this._acct(S.slice(toI + 1).filter((t) => !(t.u === 'WITH' || t.u === 'GRANT' || t.u === 'OPTION')));
      const u = this.users.find((x) => x.user === a.user && x.host === a.host);
      if (!u) fail(1410, 'You are not allowed to create a user with GRANT', { hint: 'Run CREATE USER first, then GRANT.' });
      const line = `GRANT ${privs} ON ${objKind}${obj} TO \`${a.user}\`@\`${a.host}\`${withG ? ' WITH GRANT OPTION' : ''}`;
      const notes = [];
      if (/ALL/.test(privs) && /\*\.\*/.test(obj)) notes.push('ALL PRIVILEGES ON *.* is the opposite of least privilege. An app account normally needs only SELECT/INSERT/UPDATE on specific tables.');
      if (withG) notes.push('WITH GRANT OPTION lets this account hand its rights to others. Avoid it for app accounts.');
      if (k0 === 'GRANT') u.grants.push(line);
      else { const before = u.grants.length; u.grants = u.grants.filter((g) => !(g.includes(` ON ${objKind}${obj} TO`) && g.includes(privs.split(',')[0].trim()))); if (before === u.grants.length) fail(1141, `There is no such grant defined for user '${a.user}' on host '${a.host}'`); }
      return [ok('Query OK, 0 rows affected', notes.join(' ') || 'Simulated: the browser lab records the grant so SHOW GRANTS can show it, but it does not log you in as that user.')];
    }
    _showGrants(S) {
      let a = { user: 'root', host: 'localhost' };
      if (S[2] && S[2].u === 'FOR') { if (S[3].u === 'CURRENT_USER') a = { user: 'root', host: 'localhost' }; else a = this._acct(S.slice(3)); }
      const u = this.users.find((x) => x.user === a.user && x.host === a.host);
      if (!u) fail(1141, `There is no such grant defined for user '${a.user}' on host '${a.host}'`);
      return [this._rows([`Grants for ${a.user}@${a.host}`], u.grants.map((g) => [g]))];
    }

    /* ----- prepared statements ----- */
    _prepare(sql, S) {
      const name = S[1].v.toLowerCase();
      if (S[2].u !== 'FROM') fail(1064, 'You have an error in your SQL syntax: PREPARE name FROM \'statement\'');
      let text;
      if (S[3].t === 'str') text = decodeMy(S[3]);
      else if (S[3].t === 'var') { const v = this.vars[S[3].v.slice(1).toLowerCase()]; if (v == null) fail(1064, 'You have an error in your SQL syntax near NULL'); text = String(v); }
      else fail(1064, "PREPARE needs a string: PREPARE s FROM 'SELECT ... WHERE id = ?'");
      const T = sigOf(tokenize(text));
      const marks = T.filter((t) => t.t === 'op' && t.v === '?').length;
      if (sigOf(tokenize(text)).filter((t) => t.t === ';').length) fail(1064, 'A prepared statement holds one SQL statement.');
      this.prepared[name] = { text, marks };
      return [ok('Statement prepared', `${marks} placeholder${marks === 1 ? '' : 's'} (?) found. The values will be sent separately, as data.`)];
    }
    _execute(S) {
      const name = S[1].v.toLowerCase();
      const p = this.prepared[name];
      if (!p) fail(1243, `Unknown prepared statement handler (${S[1].v}) given to EXECUTE`);
      const vars = S[2] && S[2].u === 'USING' ? S.slice(3).filter((t) => t.t === 'var').map((t) => t.v.slice(1).toLowerCase()) : [];
      if (vars.length !== p.marks) fail(1210, 'Incorrect arguments to EXECUTE');
      // replace ? by named parameters
      const T = tokenize(p.text);
      let out = '';
      let last = 0, n = 0;
      const binds = {};
      for (const t of T) {
        if (t.t === 'op' && t.v === '?') { out += p.text.slice(last, t.s) + ':__p' + n; binds[':__p' + n] = this.vars[vars[n]] === undefined ? null : this.vars[vars[n]]; n++; last = t.e; }
      }
      out += p.text.slice(last);
      return this.exec(out, binds);
    }

    /* ----- INSERT / REPLACE ----- */
    _insert(sql, S, extra) {
      const verb = S[0].u;
      let i = 1;
      let ignore = false;
      while (S[i] && /^(IGNORE|LOW_PRIORITY|DELAYED|HIGH_PRIORITY)$/.test(S[i].u)) { if (S[i].u === 'IGNORE') ignore = true; i++; }
      if (S[i] && S[i].u === 'INTO') i++;
      const tname = unq(S[i].v);
      const ot = this.objType(tname);
      if (!ot) fail(1146, `Table '${this.current}.${tname}' doesn't exist`);
      if (ot.type === 'view') return this._dmlView('INSERT', sql, S, i, ot.name, extra);
      const table = ot.name;
      i++;
      let cols = null;
      if (S[i] && S[i].t === '(' && !(S[i + 1] && (S[i + 1].u === 'SELECT' || S[i + 1].u === 'WITH'))) { const c = matchParen(S, i); cols = splitTop(S, i + 1, c).map((x) => unq(x[x.length - 1].v)); i = c + 1; }
      const meta = this.tableMeta(table);
      const tableCols = meta.cols.map((c) => c.name);
      for (const c of cols || []) if (!tableCols.some((x) => x.toLowerCase() === c.toLowerCase())) fail(1054, `Unknown column '${c}' in 'field list'`);
      let body, rowsCount = 1;
      let alias = null;
      const dupI = S.findIndex((t, q) => q >= i && t.u === 'ON' && S[q + 1] && S[q + 1].u === 'DUPLICATE');
      const endBody = dupI >= 0 ? dupI : S.length;
      if (S[i] && (S[i].u === 'VALUES' || S[i].u === 'VALUE')) {
        // VALUES (...), (...) [AS alias]
        let j = i + 1;
        const tuples = [];
        while (j < endBody && S[j].t === '(') { const c = matchParen(S, j); tuples.push([j, c]); j = c + 1; if (S[j] && S[j].t === ',') j++; else break; }
        if (S[j] && S[j].u === 'AS') { alias = unq(S[j + 1].v); }
        rowsCount = tuples.length;
        const ncols = cols ? cols.length : tableCols.length;
        const parts = tuples.map(([a, b], rowIdx) => {
          const vals = splitTop(S, a + 1, b);
          if (vals.length !== ncols) fail(1136, `Column count doesn't match value count at row ${rowIdx + 1}`);
          return '(' + vals.map((v, q) => {
            if (v.length === 1 && v[0].u === 'DEFAULT') { const cn = cols ? cols[q] : tableCols[q]; const cm = meta.cols.find((x) => x.name.toLowerCase() === cn.toLowerCase()); return cm && cm.def != null ? cm.def : 'NULL'; }
            return this.toSqlite(textOf(sql, v));
          }).join(', ') + ')';
        });
        body = 'VALUES ' + parts.join(', ');
      } else if (S[i] && S[i].u === 'SET') {
        const assigns = splitTop(S, i + 1, endBody);
        cols = assigns.map((a) => unq(a[0].v));
        body = 'VALUES (' + assigns.map((a) => this.toSqlite(textOf(sql, a.slice(2)))).join(', ') + ')';
      } else {
        const selTxt = textOf(sql, S.slice(i, endBody));
        this.lint(selTxt, 'SELECT');
        body = this.toSqlite(/information_schema/i.test(selTxt) ? this._virtualSchemas(selTxt) : selTxt);
        if (dupI >= 0) body += ' WHERE true';
        rowsCount = null;
      }
      let upsert = '';
      if (dupI >= 0) {
        const sets = splitTop(S, dupI + 4, S.length);
        upsert = ' ON CONFLICT DO UPDATE SET ' + sets.map((a) => {
          const eq = a.findIndex((t) => t.v === '=');
          const target = unq(a[eq - 1].v);
          let rhs = a.slice(eq + 1);
          // ambiguity check (MySQL 1052) when an alias is used
          if (alias) rhs.forEach((t, q) => { if ((t.t === 'w' || t.t === 'qid') && !(rhs[q - 1] && rhs[q - 1].t === '.') && !(rhs[q + 1] && (rhs[q + 1].t === '.' || rhs[q + 1].t === '(')) && tableCols.some((c) => c.toLowerCase() === unq(t.v).toLowerCase())) fail(1052, `Column '${unq(t.v)}' in field list is ambiguous`, { hint: `Both the table and the alias ${alias} have a column called ${unq(t.v)}. Write ${table}.${unq(t.v)} for the existing value and ${alias}.${unq(t.v)} for the new one.` }); });
          let txt = textOf(sql, rhs);
          const RT = sigOf(tokenize(txt));
          const edits = [];
          RT.forEach((t, q) => {
            if (t.u === 'VALUES' && RT[q + 1] && RT[q + 1].t === '(') { const c = matchParen(RT, q + 1); edits.push([t.s, RT[c].e, 'excluded.' + qi(unq(RT[q + 2].v))]); }
            if (alias && (t.t === 'w' || t.t === 'qid') && unq(t.v).toLowerCase() === alias.toLowerCase() && RT[q + 1] && RT[q + 1].t === '.') edits.push([t.s, t.e, 'excluded']);
          });
          edits.sort((x, y) => y[0] - x[0]).forEach(([s, e, r]) => (txt = txt.slice(0, s) + r + txt.slice(e)));
          return qi(target) + ' = ' + this.toSqlite(txt);
        }).join(', ');
      }
      const head = `${verb === 'REPLACE' ? 'REPLACE' : ignore ? 'INSERT OR IGNORE' : 'INSERT'} INTO ${qi(table)}${cols ? ' (' + cols.map(qi).join(', ') + ')' : ''} `;
      const lite = head + body + upsert;
      const before = this._scalar(`SELECT COUNT(*) FROM ${qi(table)}`);
      let changes;
      try { changes = this._run(lite, extra); } catch (e) {
        throw this._wrap(e, { kind: 'INSERT', table, insertCols: cols ? cols.map((c) => c.toLowerCase()) : null, dupValue: this._guessDup(e, sql, S, cols, tableCols, i) });
      }
      const after = this._scalar(`SELECT COUNT(*) FROM ${qi(table)}`);
      const inserted = after - before;
      let affected = changes, msg;
      const warn = [];
      if (verb === 'REPLACE') { const replaced = changes - inserted; affected = inserted + 2 * replaced; }
      if (dupI >= 0) { const updated = changes - inserted; affected = inserted + 2 * updated; }
      if (ignore && rowsCount != null && changes < rowsCount) warn.push(`${rowsCount - changes} row(s) were skipped with a warning instead of an error (INSERT IGNORE hides problems: check SHOW WARNINGS).`);
      if (ignore) this._lastWarnings = rowsCount != null && changes < rowsCount ? [{ code: 1062, text: 'Duplicate entry (row skipped by INSERT IGNORE)' }] : [];
      this.lastAffected = affected;
      const recs = rowsCount != null ? rowsCount : changes;
      msg = `Query OK, ${affected} row${affected === 1 ? '' : 's'} affected`;
      const detail = recs > 1 || verb === 'REPLACE' || dupI >= 0 || ignore ? `Records: ${recs}  Duplicates: ${verb === 'REPLACE' ? affected - inserted - (affected - inserted) / 2 : dupI >= 0 ? (affected - inserted) / 2 : ignore ? recs - changes : 0}  Warnings: ${ignore ? recs - changes : 0}` : null;
      return [ok(msg + (warn.length ? `, ${rowsCount - changes} warning(s)` : ''), [detail, ...warn].filter(Boolean).join('. ') || null)];
    }
    _guessDup(e, sql, S, cols, tableCols, i) {
      const m = /UNIQUE constraint failed: \w+\.(\w+)/.exec(String(e.message));
      if (!m) return null;
      const col = m[1].toLowerCase();
      const pos = (cols || tableCols).findIndex((c) => c.toLowerCase() === col);
      if (pos < 0) return null;
      const vi = S.findIndex((t, q) => q >= i && (t.u === 'VALUES' || t.u === 'VALUE'));
      if (vi < 0) return null;
      // try each tuple, return the value that already exists
      let j = vi + 1;
      while (S[j] && S[j].t === '(') {
        const c = matchParen(S, j);
        const vals = splitTop(S, j + 1, c);
        const v = vals[pos];
        if (v && v.length === 1) { const val = v[0].t === 'str' ? decodeMy(v[0]) : v[0].v; try { const ex = this._scalar(`SELECT COUNT(*) FROM ${qi(m.input.split(':')[1].trim().split('.')[0])} WHERE ${qi(m[1])} = ?`.replace('?', v[0].t === 'str' ? sq(val) : val)); if (ex) return val; } catch (x) { return val; } }
        j = c + 1;
        if (S[j] && S[j].t === ',') j++; else break;
      }
      return null;
    }

    /* ----- UPDATE ----- */
    _parseDml(S, kind) {
      // returns positions for WHERE, ORDER BY, LIMIT at depth 0
      const p = {};
      S.forEach((t, q) => {
        if (t.d !== 0 || t.t !== 'w') return;
        if (t.u === 'WHERE' && p.where == null) p.where = q;
        if (t.u === 'ORDER' && S[q + 1] && S[q + 1].u === 'BY' && p.order == null) p.order = q;
        if (t.u === 'LIMIT' && p.limit == null) p.limit = q;
        if (t.u === 'SET' && p.set == null && kind === 'UPDATE') p.set = q;
      });
      return p;
    }
    _safeCheck(table, S, p, kind) {
      if (!this.safe) return;
      if (p.limit != null) return;
      const msg = 'You are using safe update mode and you tried to update a table without a WHERE that uses a KEY column. To disable safe mode, toggle the option in Preferences -> SQL Editor and reconnect.';
      if (p.where == null) fail(1175, msg, { hint: 'Safe update mode (Workbench default) blocks UPDATE/DELETE without a key column in WHERE. Add WHERE emp_id = ..., add LIMIT, or for practice run SET SQL_SAFE_UPDATES = 0;' });
      const keys = this.keyColumns(table);
      const end = [p.order, p.limit].filter((x) => x != null).sort((a, b) => a - b)[0] || S.length;
      const used = S.slice(p.where + 1, end).some((t, q, arr) => (t.t === 'w' || t.t === 'qid') && keys.has(unq(t.v).toLowerCase()) && t.d === 0);
      if (!used) fail(1175, msg, { hint: `Safe update mode needs a key column (${[...keys].join(', ') || 'none indexed'}) in WHERE, or a LIMIT. For practice tables you can run SET SQL_SAFE_UPDATES = 0; (and turn it back on after).` });
    }
    _update(sql, S, extra) {
      let i = 1;
      while (S[i] && /^(IGNORE|LOW_PRIORITY)$/.test(S[i].u)) i++;
      const tname = unq(S[i].v);
      const ot = this.objType(tname);
      if (!ot) fail(1146, `Table '${this.current}.${tname}' doesn't exist`);
      const p = this._parseDml(S, 'UPDATE');
      if (p.set == null) fail(1064, 'You have an error in your SQL syntax: UPDATE table SET col = value WHERE ...');
      if (S.slice(i + 1, p.set).some((t) => /^(JOIN|INNER|LEFT)$/.test(t.u) || t.t === ',')) fail(0, 'Multi-table UPDATE (UPDATE a JOIN b ...) is not supported in the browser lab. Use a subquery: UPDATE a SET ... WHERE id IN (SELECT ...).');
      if (ot.type === 'view') return this._dmlView('UPDATE', sql, S, i, ot.name, extra);
      const table = ot.name;
      let alias = null;
      if (p.set > i + 1) alias = unq(S[p.set - 1].v);
      this.lint(sql, 'UPDATE');
      this._safeCheck(table, S, p, 'UPDATE');
      const setEnd = [p.where, p.order, p.limit].filter((x) => x != null).sort((a, b) => a - b)[0] || S.length;
      const assigns = splitTop(S, p.set + 1, setEnd).map((a) => {
        const eq = a.findIndex((t) => t.v === '=');
        const col = unq(a[eq - 1].v);
        return { col, expr: this.toSqlite(textOf(sql, a.slice(eq + 1))) };
      });
      const meta = this.tableMeta(table);
      for (const a of assigns) {
        const c = meta.cols.find((x) => x.name.toLowerCase() === a.col.toLowerCase());
        if (!c) fail(1054, `Unknown column '${a.col}' in 'field list'`);
        const dm = /^decimal\(\d+,(\d+)\)/i.exec(c.type || '');
        if (dm) a.expr = `ROUND((${a.expr}), ${dm[1]})`; // DECIMAL keeps exact cents (no 60500.00000001)
        else if (/INT$/.test(c.base || '') && !c.ai) a.expr = `qc_intround(${a.expr})`;
      }
      const whereEnd = [p.order, p.limit].filter((x) => x != null).sort((a, b) => a - b)[0] || S.length;
      const where = p.where != null ? this.toSqlite(textOf(sql, S.slice(p.where + 1, whereEnd))) : '1';
      const tail = p.order != null || p.limit != null ? textOf(sql, S.slice(p.order != null ? p.order : p.limit)) : null;
      const from = `${qi(table)}${alias ? ' AS ' + qi(alias) : ''}`;
      let cond = `(${where})`;
      if (tail) cond = `rowid IN (SELECT rowid FROM ${from} WHERE ${where} ${this.toSqlite(tail)})`;
      let matched = null, changed = null;
      try {
        matched = this._scalar(`SELECT COUNT(*) FROM ${from} WHERE ${cond}`, extra);
        changed = this._scalar(`SELECT COUNT(*) FROM ${from} WHERE ${cond} AND NOT (${assigns.map((a) => `(${qi(a.col)} IS (${a.expr}))`).join(' AND ')})`, extra);
      } catch (e) { throw this._wrap(e, { kind: 'UPDATE', table, where: true }); }
      const lite = `UPDATE ${from} SET ${assigns.map((a) => qi(a.col) + ' = ' + a.expr).join(', ')} WHERE ${cond}`;
      const refCols = new Set(this.referencingTables(table).flatMap((r) => r.fk.refCols.map((c) => c.toLowerCase())));
      try { this._run(lite, extra); } catch (e) { throw this._wrap(e, { kind: 'UPDATE', table, parentSide: assigns.some((a) => refCols.has(a.col.toLowerCase())) }); }
      this.lastAffected = changed;
      const notes = [];
      if (p.where == null) notes.push(`No WHERE: every row in ${table} was changed.`);
      return [ok(`Query OK, ${changed} row${changed === 1 ? '' : 's'} affected`, `Rows matched: ${matched}  Changed: ${changed}  Warnings: 0${notes.length ? '. ' + notes.join(' ') : ''}`)];
    }

    /* ----- DELETE ----- */
    _delete(sql, S, extra) {
      const f = S.findIndex((t) => t.u === 'FROM');
      if (f !== 1) fail(0, 'Multi-table DELETE (DELETE a FROM a JOIN b ...) is not supported in the browser lab. Use DELETE FROM a WHERE id IN (SELECT ...).');
      const tname = unq(S[2].v);
      const ot = this.objType(tname);
      if (!ot) fail(1146, `Table '${this.current}.${tname}' doesn't exist`);
      if (ot.type === 'view') return this._dmlView('DELETE', sql, S, 2, ot.name, extra);
      const table = ot.name;
      const p = this._parseDml(S, 'DELETE');
      this.lint(sql, 'DELETE');
      this._safeCheck(table, S, p, 'DELETE');
      let alias = null;
      const aEnd = [p.where, p.order, p.limit].filter((x) => x != null).sort((a, b) => a - b)[0] || S.length;
      if (aEnd > 3) alias = unq(S[aEnd - 1].v);
      const whereEnd = [p.order, p.limit].filter((x) => x != null).sort((a, b) => a - b)[0] || S.length;
      const where = p.where != null ? this.toSqlite(textOf(sql, S.slice(p.where + 1, whereEnd))) : '1';
      const tail = p.order != null || p.limit != null ? this.toSqlite(textOf(sql, S.slice(p.order != null ? p.order : p.limit))) : null;
      const from = `${qi(table)}${alias ? ' AS ' + qi(alias) : ''}`;
      const cond = tail ? `rowid IN (SELECT rowid FROM ${from} WHERE ${where} ${tail})` : where;
      let n;
      try { n = this._run(`DELETE FROM ${from} WHERE ${cond}`, extra); } catch (e) { throw this._wrap(e, { kind: 'DELETE', table }); }
      this.lastAffected = n;
      const cascade = this.referencingTables(table).filter((r) => r.fk.onDelete === 'CASCADE');
      return [ok(`Query OK, ${n} row${n === 1 ? '' : 's'} affected`, [p.where == null ? 'No WHERE: every row was deleted (the table itself still exists).' : null, cascade.length && n ? `ON DELETE CASCADE may also have removed matching rows in: ${cascade.map((c) => c.table).join(', ')}.` : null].filter(Boolean).join(' ') || null)];
    }

    /* ----- DML through views ----- */
    _dmlView(kind, sql, S, i, vname, extra) {
      const vt = this._viewTarget(vname);
      const base = vt.table;
      const vwhere = vt.where ? this.toSqlite(vt.where) : '1';
      const db = this._db();
      const sp = '__qc_view_sp';
      const wasTx = this.entry().inTx;
      db.run(wasTx ? `SAVEPOINT ${sp}` : 'BEGIN');
      try {
        let res;
        let checkRows = null;
        if (kind === 'UPDATE') {
          const p = this._parseDml(S, 'UPDATE');
          const setEnd = [p.where, p.order, p.limit].filter((x) => x != null).sort((a, b) => a - b)[0] || S.length;
          const assigns = splitTop(S, p.set + 1, setEnd).map((a) => { const eq = a.findIndex((t) => t.v === '='); const vc = unq(a[eq - 1].v); const bc = vt.map[vc.toLowerCase()]; if (!bc) fail(1054, `Unknown column '${vc}' in 'field list'`); if (!/^[`"]?\w+[`"]?$/.test(bc.trim())) fail(1348, `Column '${vc}' is not updatable`); return { col: unq(bc.trim()), expr: this.toSqlite(this._mapViewExpr(textOf(sql, a.slice(eq + 1)), vt.map)) }; });
          const uwhere = p.where != null ? this.toSqlite(this._mapViewExpr(textOf(sql, S.slice(p.where + 1, [p.order, p.limit].filter((x) => x != null)[0] || S.length)), vt.map)) : '1';
          const ids = this._query(`SELECT rowid FROM ${qi(base)} WHERE (${vwhere}) AND (${uwhere})`, extra).rows.map((r) => r[0]);
          const matched = ids.length;
          if (ids.length) this._run(`UPDATE ${qi(base)} SET ${assigns.map((a) => qi(a.col) + ' = ' + a.expr).join(', ')} WHERE rowid IN (${ids.join(',')})`, extra);
          checkRows = ids;
          res = [ok(`Query OK, ${matched} row${matched === 1 ? '' : 's'} affected`, `Rows matched: ${matched}  Changed: ${matched}. The change went to the base table ${base}.`)];
        } else if (kind === 'DELETE') {
          const p = this._parseDml(S, 'DELETE');
          const uwhere = p.where != null ? this.toSqlite(this._mapViewExpr(textOf(sql, S.slice(p.where + 1)), vt.map)) : '1';
          const n = this._run(`DELETE FROM ${qi(base)} WHERE (${vwhere}) AND (${uwhere})`, extra);
          res = [ok(`Query OK, ${n} row${n === 1 ? '' : 's'} affected`, `Deleted from the base table ${base}.`)];
        } else {
          let j = i + 1;
          let cols = null;
          if (S[j] && S[j].t === '(') { const c = matchParen(S, j); cols = splitTop(S, j + 1, c).map((x) => unq(x[0].v)); j = c + 1; }
          const vcols = cols || Object.keys(vt.map);
          const bcols = vcols.map((c) => { const b = vt.map[c.toLowerCase()]; if (!b) fail(1054, `Unknown column '${c}' in 'field list'`); return unq(b.trim()); });
          const bm = this.tableMeta(base);
          const missing = bm.cols.find((c) => c.notnull && c.def == null && !c.ai && !bcols.some((b) => b.toLowerCase() === c.name.toLowerCase()));
          if (missing) fail(1423, `Field of view '${this.current}.${vname}' underlying table doesn't have a default value`, { hint: `The hidden column ${missing.name} is NOT NULL with no default, so a row cannot be inserted through this view.` });
          const before = this._scalar(`SELECT COALESCE(MAX(rowid),0) FROM ${qi(base)}`);
          const rest = this.toSqlite(textOf(sql, S.slice(j)));
          const n = this._run(`INSERT INTO ${qi(base)} (${bcols.map(qi).join(', ')}) ${rest}`, extra);
          checkRows = this._query(`SELECT rowid FROM ${qi(base)} WHERE rowid > ${before}`).rows.map((r) => r[0]);
          res = [ok(`Query OK, ${n} row${n === 1 ? '' : 's'} affected`, `Inserted into the base table ${base}.`)];
        }
        if (vt.check && checkRows && checkRows.length) {
          const bad = this._scalar(`SELECT COUNT(*) FROM ${qi(base)} WHERE rowid IN (${checkRows.join(',')}) AND NOT ((${vwhere}) IS 1)`);
          if (bad) fail(1369, `CHECK OPTION failed '${this.current}.${vname}'`, { hint: "WITH CHECK OPTION blocks changes that would move a row outside the view's WHERE condition." });
        } else if (!vt.check && checkRows && checkRows.length && kind === 'UPDATE') {
          const gone = this._scalar(`SELECT COUNT(*) FROM ${qi(base)} WHERE rowid IN (${checkRows.join(',')}) AND NOT ((${vwhere}) IS 1)`);
          if (gone) res[0].note += ` ${gone} row(s) no longer match the view's WHERE, so they vanished from the view (WITH CHECK OPTION would have blocked this).`;
        }
        db.run(wasTx ? `RELEASE ${sp}` : 'COMMIT');
        return res;
      } catch (e) {
        try { db.run(wasTx ? `ROLLBACK TO ${sp}` : 'ROLLBACK'); if (wasTx) db.run(`RELEASE ${sp}`); } catch (x) { /* ignore */ }
        throw this._wrap(e, { kind, table: base });
      }
    }
  }
  function ok(text, note) { return { type: 'ok', text, note: note || null }; }
  function tokenizeSig(s) { return sigOf(tokenize(s)); }

  QC.Session = Session;
  QC.ok = ok;

  /* ------------------------------------------------------------------ */
  /* tiny hash helpers (for password-hashing demos)                      */
  /* ------------------------------------------------------------------ */
  QC.sha256 = function (ascii) {
    function rightRotate(v, a) { return (v >>> a) | (v << (32 - a)); }
    const maxWord = Math.pow(2, 32);
    let result = '';
    const words = [];
    const bytes = unescape(encodeURIComponent(ascii));
    const asciiBitLength = bytes.length * 8;
    const hash = [], k = [];
    let primeCounter = 0;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    let str = bytes + '\x80';
    while ((str.length % 64) - 56) str += '\x00';
    for (let i = 0; i < str.length; i++) { const j = str.charCodeAt(i); words[i >> 2] |= j << (((3 - i) % 4) * 8); }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    let h = hash.slice(0, 8);
    for (let j = 0; j < words.length;) {
      const w = words.slice(j, (j += 16));
      const oldHash = h;
      h = h.slice(0, 8);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = h[0], e = h[4];
        const temp1 = h[7] + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) + ((e & h[5]) ^ (~e & h[6])) + k[i] + (w[i] = i < 16 ? w[i] : (w[i - 16] + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) | 0);
        const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) + ((a & h[1]) ^ (a & h[2]) ^ (h[1] & h[2]));
        h = [(temp1 + temp2) | 0].concat(h);
        h[4] = (h[4] + temp1) | 0;
        h.length = 8;
      }
      for (let i = 0; i < 8; i++) h[i] = (h[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) for (let j = 3; j + 1; j--) { const b = (h[i] >> (j * 8)) & 255; result += (b < 16 ? '0' : '') + b.toString(16); }
    return result;
  };
  QC.md5 = function (str) {
    function cmn(q, a, b, x, s, t) { a = (a + q + x + t) | 0; return (((a << s) | (a >>> (32 - s))) + b) | 0; }
    const ff = (a, b, c, d, x, s, t) => cmn((b & c) | (~b & d), a, b, x, s, t);
    const gg = (a, b, c, d, x, s, t) => cmn((b & d) | (c & ~d), a, b, x, s, t);
    const hh = (a, b, c, d, x, s, t) => cmn(b ^ c ^ d, a, b, x, s, t);
    const ii = (a, b, c, d, x, s, t) => cmn(c ^ (b | ~d), a, b, x, s, t);
    const s = unescape(encodeURIComponent(str));
    const n = s.length;
    const st = [1732584193, -271733879, -1732584194, 271733878];
    const blks = new Array(((n + 8) >> 6) * 16 + 16).fill(0);
    for (let i = 0; i < n; i++) blks[i >> 2] |= s.charCodeAt(i) << ((i % 4) * 8);
    blks[n >> 2] |= 0x80 << ((n % 4) * 8);
    blks[blks.length - 2] = n * 8;
    const K = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
    const T = Array.from({ length: 64 }, (_, i) => (Math.abs(Math.sin(i + 1)) * 4294967296) | 0);
    for (let i = 0; i < blks.length; i += 16) {
      let [a, b, c, d] = st;
      for (let j = 0; j < 64; j++) {
        let f, g;
        if (j < 16) { f = ff; g = j; } else if (j < 32) { f = gg; g = (5 * j + 1) % 16; } else if (j < 48) { f = hh; g = (3 * j + 5) % 16; } else { f = ii; g = (7 * j) % 16; }
        const tmp = d; d = c; c = b;
        b = f(a, b, c === b ? c : c, tmp, blks[i + g], K[(j >> 4) * 4 + (j % 4)], T[j]);
        a = tmp;
      }
      st[0] = (st[0] + a) | 0; st[1] = (st[1] + b) | 0; st[2] = (st[2] + c) | 0; st[3] = (st[3] + d) | 0;
    }
    return st.map((x) => [0, 8, 16, 24].map((sh) => ((x >>> sh) & 255).toString(16).padStart(2, '0')).join('')).join('');
  };
})();
