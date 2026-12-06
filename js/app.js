/* QueryCraft app: router, editors, results, progress, labs, exam, backup. */
(function () {
  'use strict';
  const QC = window.QC;
  const esc = QC.h.esc;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

  /* ---------------------------------------------------------------- storage */
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    setRaw(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };
  const KEY = 'querycraft-v1';
  const DBKEY = 'querycraft-db:';
  const blank = () => ({ v: 1, readv: 3, read: {}, ex: {}, code: {}, quiz: {}, exam: { best: null, history: [] }, soc: {}, sqli: {}, hist: [], pg: '', settings: { safe: true } });
  let P = Object.assign(blank(), LS.get(KEY, {}) || {});
  ['read', 'ex', 'code', 'quiz', 'soc', 'sqli', 'settings'].forEach((k) => { if (!P[k] || typeof P[k] !== 'object') P[k] = {}; });
  if (!P.exam || typeof P.exam !== 'object') P.exam = { best: null, history: [] };
  if (!Array.isArray(P.hist)) P.hist = [];
  if (P.readv !== 3) { P.read = {}; P.readv = 3; LS.set(KEY, P); } // lessons were rewritten in round 3: old reading ticks no longer match
  let saveT = null;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => LS.set(KEY, P), 150); };

  const b64 = {
    enc(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); },
    dec(str) { const s = atob(str); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; },
  };

  /* ---------------------------------------------------------------- app state */
  const App = { SQL: null, bytes: null, S: null, checker: null, pending: null, touched: new Set(), tooBig: new Set() };
  QC.app = App;

  function toast(msg) {
    let t = $('.toast');
    if (!t) { t = h('<div class="toast" role="status"></div>'); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._t);
    t._t = setTimeout(() => t.classList.remove('show'), 2600);
  }
  App.toast = toast;

  /* lab databases live in the session; changed ones are saved to localStorage */
  function persistSoon() { clearTimeout(App._pt); App._pt = setTimeout(persistNow, 500); }
  function persistNow() {
    const S = App.S;
    const names = S.dbNames();
    const user = names.filter((n) => !QC.DATASETS[n]);
    LS.set('querycraft-dblist', user);
    for (const n of [...App.touched]) {
      if (!S.hasDb(n)) { LS.del(DBKEY + n); App.touched.delete(n); continue; }
      const e = S.entry(n);
      if (e.inTx) continue; // never export in the middle of a transaction
      const bytes = S.exportDb(n);
      if (!bytes) continue;
      if (bytes.length > 1500000) { LS.del(DBKEY + n); App.tooBig.add(n); App.touched.delete(n); continue; }
      App.tooBig.delete(n);
      if (!LS.setRaw(DBKEY + n, b64.enc(bytes))) App.tooBig.add(n);
      App.touched.delete(n);
    }
  }
  function loadDb(name) {
    const raw = LS.raw(DBKEY + name);
    if (!raw) return null;
    try { return b64.dec(raw); } catch (e) { return null; }
  }
  function resetDb(name) {
    const S = App.S;
    const wasCurrent = S.current === name;
    S.dropDb(name);
    LS.del(DBKEY + name);
    if (QC.DATASETS[name]) S.createDb(name, App.bytes[name]);
    if (wasCurrent && S.hasDb(name)) S.use(name);
    App.touched.delete(name);
  }
  App.resetDb = resetDb;
  function ensureDb(name) {
    if (!App.S.hasDb(name) && QC.DATASETS[name]) App.S.createDb(name, App.bytes[name]);
  }

  /* run SQL in the learner's own session (lessons and playground) */
  function runMine(code, db, cont) {
    const S = App.S;
    if (db) { ensureDb(db); S.use(db); }
    const before = S.current;
    let res;
    try { res = S.run(code, { continueOnError: !!cont }); } catch (e) { res = { results: [{ type: 'error', label: 'Unexpected problem: ' + e.message, code: 0, text: e.message }] }; }
    [before, S.current, ...S.dbNames()].forEach((n) => { if (n && (n === before || n === S.current || !QC.DATASETS[n])) App.touched.add(n); });
    persistSoon();
    if (!P.hist.length || P.hist[0].sql !== code) { P.hist.unshift({ sql: code.slice(0, 2000), db: S.current, t: Date.now() }); P.hist = P.hist.slice(0, 40); save(); }
    document.dispatchEvent(new CustomEvent('qc-ran'));
    return res;
  }
  App.runMine = runMine;

  /* ---------------------------------------------------------------- highlighter */
  const KW = new Set(('SELECT FROM WHERE AND OR NOT IN IS NULL AS ON JOIN INNER LEFT RIGHT FULL OUTER CROSS NATURAL USING GROUP BY ORDER HAVING LIMIT OFFSET DISTINCT ALL ANY SOME EXISTS BETWEEN LIKE REGEXP UNION INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE DATABASE SCHEMA DROP ALTER ADD COLUMN MODIFY CHANGE RENAME TO TRUNCATE INDEX UNIQUE PRIMARY KEY FOREIGN REFERENCES CONSTRAINT CHECK DEFAULT AUTO_INCREMENT CASCADE RESTRICT VIEW REPLACE IF THEN ELSE ELSEIF END CASE WHEN BEGIN START TRANSACTION COMMIT ROLLBACK SAVEPOINT PROCEDURE FUNCTION TRIGGER RETURNS RETURN DETERMINISTIC DECLARE CALL DELIMITER FOR EACH ROW BEFORE AFTER NEW OLD SIGNAL SQLSTATE MESSAGE_TEXT HANDLER EXIT CONTINUE SQLEXCEPTION USE SHOW DESCRIBE DESC ASC EXPLAIN ANALYZE GRANT REVOKE USER IDENTIFIED WITH OPTION PREPARE EXECUTE DEALLOCATE TRUE FALSE IGNORE DUPLICATE RECURSIVE OVER PARTITION TABLES DATABASES COLUMNS WARNINGS LOCAL CASCADED INT INTEGER TINYINT SMALLINT BIGINT DECIMAL FLOAT DOUBLE VARCHAR CHAR TEXT DATE DATETIME TIMESTAMP TIME BOOLEAN UNSIGNED JSON ENUM IN OUT INOUT LIKE ESCAPE').split(' '));
  function highlight(src) {
    const re = /(--[ \t][^\n]*|--$|#[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:[^'\\]|\\.|'')*'?|"(?:[^"\\]|\\.)*"?|`[^`]*`?)|(\b\d+(?:\.\d+)?\b)|(@@?[\w.]+)|([A-Za-z_][\w$]*)(\s*\()?|([\s\S])/gm;
    let out = '', m;
    while ((m = re.exec(src))) {
      if (m[1] != null) out += `<span class="hl-cm">${esc(m[1])}</span>`;
      else if (m[2] != null) out += m[2][0] === '`' ? esc(m[2]) : `<span class="hl-str">${esc(m[2])}</span>`;
      else if (m[3] != null) out += `<span class="hl-num">${m[3]}</span>`;
      else if (m[4] != null) out += `<span class="hl-var">${esc(m[4])}</span>`;
      else if (m[5] != null) {
        const u = m[5].toUpperCase();
        if (m[6] && !KW.has(u)) out += `<span class="hl-fn">${esc(m[5])}</span>${m[6]}`;
        else out += (KW.has(u) ? `<span class="hl-kw">${esc(m[5])}</span>` : esc(m[5])) + (m[6] || '');
      } else out += esc(m[7]);
    }
    return out;
  }
  App.highlight = highlight;

  /* ---------------------------------------------------------------- editor */
  function makeEditor(o) {
    const el = h(`<div class="ed">
      <div class="edhead">${o.db !== false ? `<span class="db">database: <b>${esc(o.db || '')}</b></span>` : ''}<span class="sp"></span></div>
      <div class="edwrap"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="${esc(o.label || 'SQL editor')}"></textarea></div>
    </div>`);
    const ta = $('textarea', el), pre = $('pre', el), head = $('.edhead', el);
    const paint = () => { pre.innerHTML = highlight(ta.value) + (ta.value.endsWith('\n') || !ta.value ? ' ' : ''); if (o.minHeight) pre.style.minHeight = o.minHeight; };
    ta.value = o.code || '';
    paint();
    ta.addEventListener('input', () => { paint(); if (o.onInput) o.onInput(ta.value); });
    ta.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); if (o.onRun) o.onRun(api.selectionOrAll()); }
      else if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        const s = ta.selectionStart, en = ta.selectionEnd;
        ta.setRangeText('  ', s, en, 'end');
        paint();
        if (o.onInput) o.onInput(ta.value);
      }
    });
    const api = {
      el,
      get: () => ta.value,
      set: (v) => { ta.value = v; paint(); if (o.onInput) o.onInput(v); },
      setDb: (d) => { const b = $('.db b', el); if (b) b.textContent = d || 'none'; },
      focus: () => ta.focus(),
      selectionOrAll() {
        const s = ta.selectionStart, en = ta.selectionEnd;
        if (en > s && ta.value.slice(s, en).trim()) return ta.value.slice(s, en);
        return ta.value;
      },
      addButton(label, cls, fn, title) { const b = h(`<button class="btn small ${cls || ''}" type="button"${title ? ` title="${esc(title)}"` : ''}>${label}</button>`); b.addEventListener('click', fn); head.appendChild(b); return b; },
    };
    return api;
  }
  App.makeEditor = makeEditor;

  /* ---------------------------------------------------------------- results */
  const isNum = (v) => typeof v === 'number';
  function fmtCell(v) {
    if (v == null) return '<td class="null">NULL</td>';
    if (v instanceof Uint8Array) return `<td class="null">[BLOB ${v.length} bytes]</td>`;
    if (isNum(v)) return `<td class="n">${v}</td>`;
    return `<td>${esc(String(v))}</td>`;
  }
  function renderResults(res, box, opts = {}) {
    box.innerHTML = '';
    box.classList.add('results');
    const list = (res && res.results) || [];
    if (!list.length) { box.appendChild(h('<div class="res note">Nothing to run. Type a statement ending with ;</div>')); return; }
    const many = list.filter((r) => r.type !== 'note').length > 1;
    for (const r of list) {
      if (r.type === 'rows') {
        const max = opts.max || 300;
        const rows = r.rows.slice(0, max);
        const el = h(`<div class="res"><div class="reshead"><span>${r.rows.length} row${r.rows.length === 1 ? '' : 's'}${r.rows.length > max ? ` (showing ${max})` : ''}</span><span>${r.ms != null ? r.ms.toFixed(1) + ' ms' : ''}</span>${many ? `<span class="sql">${esc(String(r.sql || '').replace(/\s+/g, ' ').slice(0, 120))}</span>` : ''}</div></div>`);
        if (!r.columns.length || !r.rows.length) el.appendChild(h(`<div class="empty">Empty set${r.columns.length ? ` (columns: ${esc(r.columns.join(', '))})` : ''}</div>`));
        else el.appendChild(h(`<div class="resgrid"><table><thead><tr>${r.columns.map((c) => `<th>${esc(String(c))}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map(fmtCell).join('')}</tr>`).join('')}</tbody></table></div>`));
        if (r.note) el.appendChild(h(`<div class="note" style="padding:6px 12px">${esc(r.note)}</div>`));
        box.appendChild(el);
      } else if (r.type === 'ok') {
        box.appendChild(h(`<div class="res ok">${esc(r.text)}${r.ms != null && r.ms > 1 ? ` <span class="muted">(${r.ms.toFixed(1)} ms)</span>` : ''}${r.note ? `<div class="note">${esc(r.note)}</div>` : ''}</div>`));
      } else if (r.type === 'error') {
        const link = r.code ? ` <a href="#/errors?code=${r.code}">Error decoder</a>` : '';
        box.appendChild(h(`<div class="res err" role="alert"><div class="code">${esc(r.label || r.text)}</div>${r.hint ? `<div class="hint"><b>Fix:</b> ${esc(r.hint)}${link}</div>` : link ? `<div class="hint">${link}</div>` : ''}${many && r.sql ? `<div class="note">in: ${esc(String(r.sql).replace(/\s+/g, ' ').slice(0, 140))}</div>` : ''}</div>`));
      } else if (r.type === 'note') {
        box.appendChild(h(`<div class="res note">${esc(r.text)}</div>`));
      }
    }
  }
  App.renderResults = renderResults;

  /* turn <pre class="run"> into live editors */
  function activateRunBlocks(root) {
    $$('pre.run', root).forEach((pre) => {
      const db = pre.dataset.db;
      const cont = pre.dataset.cont === '1';
      const original = pre.textContent;
      const out = h('<div></div>');
      const ed = makeEditor({ code: original, db, label: 'Example SQL', onRun: (sql) => go(sql) });
      const go = (sql) => { const r = runMine(sql, db, cont); renderResults(r, out); };
      ed.addButton('▶ Run', 'primary', () => go(ed.selectionOrAll()), 'Run (Ctrl+Enter). Select part of the code to run only that.');
      ed.addButton('Reset code', 'ghost', () => { ed.set(original); out.innerHTML = ''; });
      ed.addButton('Playground ↗', 'ghost', () => { App.pending = { sql: ed.get(), db }; location.hash = '#/playground'; });
      pre.replaceWith(ed.el);
      ed.el.after(out);
    });
  }
  App.activateRunBlocks = activateRunBlocks;

  /* ---------------------------------------------------------------- progress helpers */
  const dayDone = (d) => d.exercises.every((e) => P.ex[e.id]) && (P.quiz[d.n] && P.quiz[d.n].best >= 70);
  function dayPct(d) {
    const parts = d.sections.length + d.exercises.length + 1;
    const read = (P.read[d.n] || []).length;
    const ex = d.exercises.filter((e) => P.ex[e.id]).length;
    const q = P.quiz[d.n] && P.quiz[d.n].best >= 70 ? 1 : 0;
    return Math.round(((Math.min(read, d.sections.length) + ex + q) / parts) * 100);
  }
  const totalEx = () => QC.DAYS.reduce((a, d) => a + d.exercises.length, 0);
  const doneEx = () => QC.DAYS.reduce((a, d) => a + d.exercises.filter((e) => P.ex[e.id]).length, 0);

  /* ---------------------------------------------------------------- exercise cards */
  function exerciseCard(ex, store, extra = {}) {
    const done = () => !!store[ex.id];
    const el = h(`<div class="ex${done() ? ' done' : ''}" id="ex-${ex.id}">
      <h3>${extra.num ? `<span class="pill amber">${extra.num}</span>` : ''}${esc(ex.title)} ${done() ? '<span class="pill mint">Solved</span>' : ''}</h3>
      ${ex.story ? `<p class="task">${ex.story}</p>` : ''}
      <p class="task">${ex.task}</p>
      <div class="edslot"></div>
      <div class="acts row"></div>
      <div class="out"></div><div class="fb"></div>
    </div>`);
    let fails = 0;
    const ed = makeEditor({ code: P.code[ex.id] != null ? P.code[ex.id] : ex.starter || '', db: ex.db, label: ex.title, onRun: () => run(), onInput: (v) => { P.code[ex.id] = v; save(); } });
    $('.edslot', el).appendChild(ed.el);
    const out = $('.out', el), fb = $('.fb', el), acts = $('.acts', el);
    const btn = (label, cls, fn) => { const b = h(`<button class="btn small ${cls}" type="button">${label}</button>`); b.addEventListener('click', fn); acts.appendChild(b); return b; };
    const run = () => {
      const s = App.checker.fresh(ex.db);
      if (ex.setup) s.run(ex.setup, { continueOnError: true });
      renderResults(s.run(ed.get(), { continueOnError: ex.check.type === 'error' }), out);
    };
    btn('▶ Run', '', run);
    btn('✓ Check', 'primary', () => {
      const v = App.checker.check(ex, ed.get());
      if (v.ok) {
        const first = !store[ex.id];
        store[ex.id] = Date.now(); save();
        el.classList.add('done');
        fb.innerHTML = `<div class="verdict ok">Correct!${v.msg ? `<span class="sub">${esc(v.msg)}</span>` : ''}${ex.learn ? `<div class="lab-learn">${ex.learn}</div>` : ''}</div>`;
        if (first && !$('h3 .pill.mint', el)) $('h3', el).insertAdjacentHTML('beforeend', ' <span class="pill mint">Solved</span>');
        if (extra.onSolved) extra.onSolved();
      } else {
        fails++;
        fb.innerHTML = `<div class="verdict bad">Not yet.<span class="sub">${esc(v.msg)}${v.hint ? ' Fix: ' + esc(v.hint) : ''}</span></div>`;
        if (fails >= 2) solBtn.disabled = false;
      }
      run();
    });
    btn('Hint', 'ghost', () => { if (!$('.hintbox', fb)) fb.insertAdjacentHTML('beforeend', `<div class="hintbox">💡 ${ex.hint || 'Re-read the section above.'}</div>`); });
    const solBtn = btn('Show solution', 'ghost', () => { ed.set(ex.solution); toast('Solution loaded. Read it, then press Check.'); });
    solBtn.disabled = !done();
    solBtn.title = 'Unlocks after two tries';
    btn('Reset', 'ghost', () => { ed.set(ex.starter || ''); out.innerHTML = ''; fb.innerHTML = ''; });
    $('.edhead', ed.el).insertAdjacentHTML('beforeend', '<span class="db" title="Exercises run on a fresh copy, so your playground changes never affect the answer">fresh copy</span>');
    return el;
  }

  /* ---------------------------------------------------------------- quiz */
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function quizBlock(qs, onDone, name) {
    const el = h('<div class="quiz"></div>');
    qs.forEach((q, i) => {
      el.appendChild(h(`<fieldset class="q" style="margin:0"><p class="qt">${i + 1}. ${esc(q.q)}</p><div class="opts">${q.opts.map((o, j) => `<label><input type="radio" name="${name}-${i}" value="${j}"> <span>${esc(o)}</span></label>`).join('')}</div><div class="why" hidden></div></fieldset>`));
    });
    const foot = h('<div class="row"><button class="btn primary" type="button">Submit answers</button><span class="res-score muted"></span></div>');
    el.appendChild(foot);
    $('button', foot).addEventListener('click', () => {
      let right = 0;
      const detail = [];
      $$('.q', el).forEach((f, i) => {
        const q = qs[i];
        const pick = $('input:checked', f);
        const v = pick ? +pick.value : -1;
        $$('label', f).forEach((l, j) => { l.classList.remove('right', 'wrong'); if (j === q.a) l.classList.add('right'); else if (j === v) l.classList.add('wrong'); });
        const why = $('.why', f); why.hidden = false; why.textContent = (v === q.a ? '✓ ' : v < 0 ? 'Not answered. ' : '✗ ') + (q.why || '');
        if (v === q.a) right++;
        detail.push({ q, ok: v === q.a });
      });
      const pct = Math.round((right / qs.length) * 100);
      $('.res-score', foot).innerHTML = `<span class="score" style="color:${pct >= 70 ? 'var(--mint)' : 'var(--rose)'}">${pct}%</span> ${right} / ${qs.length}${pct >= 70 ? ' · passed' : ' · 70% needed, try again'}`;
      onDone(pct, detail);
    });
    return el;
  }

  /* ---------------------------------------------------------------- pages */
  const view = () => $('#view');
  const setTitle = (t) => { document.title = t ? `${t} · QueryCraft` : 'QueryCraft · Learn SQL & MySQL'; };

  function pageHome() {
    setTitle('');
    const total = totalEx(), done = doneEx();
    const qn = QC.DAYS.reduce((a, d) => a + d.quiz.length, 0) + QC.EXAM_EXTRA.length;
    const next = QC.DAYS.find((d) => !dayDone(d)) || QC.DAYS[QC.DAYS.length - 1];
    view().innerHTML = `
      <section class="hero">
        <div>
          <span class="pill amber">/sql · MySQL 8 · Days 1 to 9</span>
          <h1>Learn SQL by <em>running it</em>, right here.</h1>
          <p class="lead">Nine days from "what is a database?" to stored procedures, triggers and transactions. A real SQL engine runs in your browser with MySQL error codes, so every example and exercise is live. Each day ends with a cybersecurity corner for SOC and VAPT work.</p>
          <div class="row cta"><a class="btn primary" href="#/day/${next.n}">${done ? 'Continue: Day ' + next.n : 'Start Day 1'} →</a><a class="btn" href="#/playground">Open the playground</a></div>
        </div>
        <div class="heroterm"><div class="tt"><i></i><i></i><i></i><span>soc_lab · mysql&gt;</span></div><pre id="heroType"></pre></div>
      </section>
      <div class="stats">
        <div class="stat"><b>9</b><span>day lessons</span></div>
        <div class="stat"><b>${total}</b><span>checked exercises</span></div>
        <div class="stat"><b>${qn}</b><span>quiz &amp; exam questions</span></div>
        <div class="stat"><b>${done}/${total}</b><span>solved by you</span></div>
      </div>
      <h2>Your route</h2>
      <div class="route">${QC.DAYS.map((d) => { const p = dayPct(d); return `<a class="daycard${dayDone(d) ? ' done' : ''}" href="#/day/${d.n}"><span class="num">${String(d.n).padStart(2, '0')}</span><div class="meta"><span>DAY ${d.n} · ${d.db} · ~${d.mins} min</span></div><h3>${esc(d.title)}</h3><p>${esc(d.goals[0])}</p><div class="bar"><i style="width:${p}%"></i></div></a>`; }).join('')}</div>
      <h2>Labs and tools</h2>
      <div class="grid2">
        <a class="card labcard" href="#/labs/soc"><span class="ico" style="background:var(--violet-soft);color:var(--violet)">SOC</span><div><h3>SOC investigation</h3><p>8-step mission on real-looking auth logs: brute force, password spraying, a compromised account, threat-intel joins and EDR coverage.</p></div></a>
        <a class="card labcard" href="#/labs/sqli"><span class="ico" style="background:var(--rose-soft);color:var(--rose)">' OR</span><div><h3>SQL injection lab</h3><p>Break a fake login and product search in your browser, then fix them with prepared statements and learn what the SOC sees.</p></div></a>
        <a class="card labcard" href="#/playground"><span class="ico" style="background:var(--amber-soft);color:var(--amber)">&gt;_</span><div><h3>Playground</h3><p>Any SQL on any lab database, with a schema browser, history and safe update mode like Workbench.</p></div></a>
        <a class="card labcard" href="#/exam"><span class="ico" style="background:var(--mint-soft);color:var(--mint)">A+</span><div><h3>Final exam</h3><p>25 random questions from all nine days. Pass at 70% with a per-day score report.</p></div></a>
        <a class="card labcard" href="#/glossary"><span class="ico" style="background:var(--sky-soft);color:var(--sky)">A–Z</span><div><h3>Jargon buster</h3><p>${GL.length} short forms and tricky words (RDBMS, ACID, VARCHAR, SIEM...) in plain English, with a self-test mode. Tap any dotted word in a lesson to see its card.</p></div></a>
        <a class="card labcard" href="#/progress"><span class="ico" style="background:var(--violet-soft);color:var(--violet)">⇣</span><div><h3>Works offline</h3><p>After your first visit the whole site, playground included, runs with no internet. Install it as an app from the Progress page.</p></div></a>
      </div>
      <h2>How to use this site</h2>
      <div class="grid3">
        <div class="card"><h4 style="margin-top:0">1 · Read and run</h4><p class="muted" style="margin:0">Every grey code box is live: press Run or Ctrl+Enter. Change the code and run again. Break it on purpose and read the error.</p></div>
        <div class="card"><h4 style="margin-top:0">2 · Solve and check</h4><p class="muted" style="margin:0">Exercises run on a fresh copy of the lab database, so the checker is always fair. A day is done when every exercise passes and the quiz is at 70%+.</p></div>
        <div class="card"><h4 style="margin-top:0">3 · Repeat on real MySQL</h4><p class="muted" style="margin:0">Install MySQL 8 + Workbench (Day 1) and type the same scripts. The <a href="#/datasets">Data sets</a> page gives you every setup script.</p></div>
      </div>
      <p class="muted" style="margin-top:22px;font-size:.9rem">Progress is saved in this browser only. Use <a href="#/progress">Progress → Backup</a> to move it to another device.</p>`;
    typeHero();
  }
  function typeHero() {
    const el = $('#heroType');
    if (!el) return;
    const sql = "SELECT src_ip, COUNT(*) AS fails\nFROM auth_logs\nWHERE status = 'FAILED'\nGROUP BY src_ip\nHAVING COUNT(*) >= 5;";
    const res = '\n\n+--------------+-------+\n| src_ip       | fails |\n+--------------+-------+\n| 203.0.113.10 |     6 |\n+--------------+-------+\n1 row in set (0.00 sec)\n\n-- brute force detected.';
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { el.innerHTML = highlight(sql) + esc(res); return; }
    let i = 0;
    const tick = () => {
      if (!document.body.contains(el)) return;
      if (i <= sql.length) { el.innerHTML = highlight(sql.slice(0, i)) + '<span style="color:var(--amber)">▌</span>'; i++; setTimeout(tick, 28); }
      else { el.innerHTML = highlight(sql) + `<span style="color:var(--muted)">${esc(res)}</span>`; }
    };
    tick();
  }

  function pageDay(n) {
    const d = QC.DAYS[n - 1];
    if (!d) return pageHome();
    setTitle(`Day ${n}: ${d.title}`);
    const read = new Set(P.read[n] || []);
    view().innerHTML = `
      <div class="lesson">
        <nav class="toc" aria-label="On this page">
          <span class="pill amber">Day ${n} of 9</span>
          ${d.sections.map((s, i) => `<a href="#s${i}" data-sec="${i}" class="${read.has(i) ? 'read' : ''}">${esc(s.h)}</a>`).join('')}
          <div class="tocsub">Practice</div>
          ${d.recap ? '<a href="#recap" data-sec="recap">Day in a nutshell</a>' : ''}
          <a href="#exercises" data-sec="ex">Exercises (${d.exercises.filter((e) => P.ex[e.id]).length}/${d.exercises.length})</a>
          <a href="#quiz" data-sec="quiz">Quiz${P.quiz[n] ? ` (best ${P.quiz[n].best}%)` : ''}</a>
          <div class="tocsub">Lab database</div>
          <div style="padding:4px 12px"><code>${d.db}</code><br><button class="btn small ghost" id="resetDayDb" style="margin-top:6px">Reset ${d.db}</button></div>
        </nav>
        <article>
          <header class="lessonhead">
            <div class="row"><span class="pill">Day ${n}</span><span class="pill">~${d.mins} min</span><span class="pill mint">${esc(d.db)}</span>${dayDone(d) ? '<span class="pill mint">Complete</span>' : ''}</div>
            <h1>${esc(d.title)}</h1>
            <p class="muted" style="margin:0">By the end of today you can:</p>
            <ul class="goals">${d.goals.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
            ${d.words ? `<div class="daywords"><span>Key words today</span>${d.words.map(wordChip).join('')}</div>` : ''}
          </header>
          ${d.sections.map((s, i) => `<section class="section" id="s${i}" data-sec="${i}"><h2><span class="sn">${String(i + 1).padStart(2, '0')}</span>${esc(s.h)}</h2>${s.html}<div class="secend" data-sec="${i}"></div></section>`).join('')}
          ${d.recap ? `<section class="section recapbox" id="recap" data-sec="recap"><h2>Day ${n} in a nutshell</h2><ul>${d.recap.map((r) => `<li>${r}</li>`).join('')}</ul></section>` : ''}
          <section class="section" id="exercises"><h2><span class="sn">EX</span>Exercises</h2><p class="muted">Write your SQL, press <b>Check</b>. Your code is saved as you type. Show solution unlocks after two tries.</p><div class="exlist"></div></section>
          <section class="section" id="quiz"><h2><span class="sn">QZ</span>Quick quiz</h2><p class="muted">Answer all, then submit. 70% completes the day (with all exercises solved).</p><div class="quizslot"></div></section>
          <nav class="lessonnav">${n > 1 ? `<a class="btn" href="#/day/${n - 1}">← Day ${n - 1}: ${esc(QC.DAYS[n - 2].short)}</a>` : '<span></span>'}${n < 9 ? `<a class="btn primary" href="#/day/${n + 1}">Day ${n + 1}: ${esc(QC.DAYS[n].short)} →</a>` : '<a class="btn primary" href="#/exam">Take the final exam →</a>'}</nav>
        </article>
      </div>`;
    activateRunBlocks(view());
    QC.widgets && QC.widgets.mount(view());
    const exl = $('.exlist', view());
    d.exercises.forEach((ex, i) => exl.appendChild(exerciseCard(ex, P.ex, { num: `${n}.${i + 1}`, onSolved: () => refreshToc() })));
    $('.quizslot', view()).appendChild(quizBlock(d.quiz, (pct) => {
      const q = P.quiz[n] || { best: 0, tries: 0 };
      q.tries++; q.best = Math.max(q.best, pct); q.last = pct; P.quiz[n] = q; save();
      refreshToc();
      if (dayDone(d)) toast(`Day ${n} complete! 🎉`);
    }, 'q' + n));
    $('#resetDayDb').addEventListener('click', () => { resetDb(d.db); toast(`${d.db} is back to its starting data.`); });
    $$('.resetdb', view()).forEach((b) => b.addEventListener('click', () => { resetDb(b.dataset.db); toast(`${b.dataset.db} is back to its starting data.`); }));
    linkTerms($('article', view()));
    // reading progress
    const io = new IntersectionObserver((ents) => {
      ents.forEach((e) => {
        if (!e.isIntersecting) return;
        const i = +e.target.dataset.sec;
        const arr = new Set(P.read[n] || []);
        if (!arr.has(i)) { arr.add(i); P.read[n] = [...arr]; save(); const a = $(`.toc a[data-sec="${i}"]`); if (a) a.classList.add('read'); }
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    $$('.secend', view()).forEach((s) => io.observe(s));
    const spy = new IntersectionObserver((ents) => {
      ents.forEach((e) => { if (e.isIntersecting) { $$('.toc a').forEach((a) => a.classList.toggle('on', a.dataset.sec === e.target.dataset.sec || (e.target.id === 'exercises' && a.dataset.sec === 'ex') || (e.target.id === 'quiz' && a.dataset.sec === 'quiz'))); } });
    }, { rootMargin: '-20% 0px -70% 0px' });
    $$('.section', view()).forEach((s) => spy.observe(s));
    App._observers = [io, spy];
    function refreshToc() {
      const a = $('.toc a[data-sec="ex"]'); if (a) a.textContent = `Exercises (${d.exercises.filter((e) => P.ex[e.id]).length}/${d.exercises.length})`;
      const b = $('.toc a[data-sec="quiz"]'); if (b && P.quiz[n]) b.textContent = `Quiz (best ${P.quiz[n].best}%)`;
    }
  }

  /* ----- playground */
  function pagePlayground() {
    setTitle('Playground');
    const S = App.S;
    if (App.pending) { P.pg = App.pending.sql; if (App.pending.db) { ensureDb(App.pending.db); S.use(App.pending.db); } App.pending = null; save(); }
    if (!S.current || !S.hasDb(S.current)) { ensureDb('company_db'); S.use('company_db'); }
    view().innerHTML = `
      <div class="row" style="justify-content:space-between"><div><h1 style="margin:.1em 0 .1em;font-size:2.1rem">Playground</h1><p class="muted" style="margin:0 0 14px">Any SQL, any lab database. Ctrl+Enter runs the selection (or everything). Changes are saved in this browser.</p></div></div>
      <div class="pg">
        <aside class="side">
          <h4>Database</h4>
          <select id="dbSel" aria-label="Database"></select>
          <div class="row" style="margin:8px 0 4px"><button class="btn small" id="resetOne">Reset</button><button class="btn small ghost" id="resetAll">Reset all labs</button></div>
          <h4 style="margin-top:14px">Tables <span class="muted" style="text-transform:none;letter-spacing:0">(click a column to insert)</span></h4>
          <div class="tbls" id="tbls"></div>
          <h4 style="margin-top:14px">Settings</h4>
          <label class="switch"><input type="checkbox" id="safeT"> Safe update mode</label>
          <h4 style="margin-top:14px">Offline</h4>
          <div id="offslot"></div>
          <h4 style="margin-top:14px">History</h4>
          <div class="history" id="hist"></div>
        </aside>
        <div>
          <div class="pgeditor" id="edslot"></div>
          <div class="results" id="pgout"></div>
        </div>
      </div>`;
    $('#offslot').appendChild(offlineCard(true));
    const dbSel = $('#dbSel');
    const ed = makeEditor({ code: P.pg || "-- Try: SELECT * FROM employees;\nSHOW TABLES;\n", db: S.current, minHeight: '220px', onRun: (sql) => run(sql), onInput: (v) => { P.pg = v; save(); } });
    $('#edslot').appendChild(ed.el);
    ed.addButton('▶ Run', 'primary', () => run(ed.selectionOrAll()), 'Ctrl+Enter');
    ed.addButton('Clear', 'ghost', () => { ed.set(''); ed.focus(); });
    ed.addButton('CSV ↓', 'ghost', () => downloadCsv());
    let last = null;
    const run = (sql) => {
      const r = runMine(sql, null, false);
      last = r;
      renderResults(r, $('#pgout'));
      refresh();
    };
    function refresh() {
      const names = S.dbNames();
      dbSel.innerHTML = names.map((n) => `<option value="${esc(n)}"${n === S.current ? ' selected' : ''}>${esc(n)}${QC.DATASETS[n] ? '' : ' (yours)'}</option>`).join('') + (S.current ? '' : '<option selected disabled>(none selected)</option>');
      ed.setDb(S.current);
      const tb = $('#tbls');
      if (!S.current) { tb.innerHTML = '<p class="muted">No database selected.</p>'; return; }
      const db = S.getDb();
      tb.innerHTML = S.userTables(db).map((t) => {
        let cols = [];
        try { const m = S.tableMeta(t.name, db); cols = m ? m.cols.map((c) => ({ n: c.name, t: c.type, k: (m.pk || []).map((x) => x.toLowerCase()).includes(c.name.toLowerCase()) || c.pk || c.ai ? 'PK' : (m.fks || []).some((f) => f.cols.map((x) => x.toLowerCase()).includes(c.name.toLowerCase())) ? 'FK' : '' })) : S.columnsOf(t.name, db).map((n) => ({ n, t: '' })); } catch (e) { cols = S.columnsOf(t.name, db).map((n) => ({ n, t: '' })); }
        return `<details><summary data-t="${esc(t.name)}">${esc(t.name)}<span class="kind">${t.type === 'view' ? 'VIEW' : ''}</span></summary><ul>${cols.map((c) => `<li data-c="${esc(c.n)}" title="${esc(c.t || '')}">${esc(c.n)}${c.k ? `<span class="k">${c.k}</span>` : ''}</li>`).join('')}</ul></details>`;
      }).join('') || '<p class="muted">No tables yet.</p>';
      $('#hist').innerHTML = P.hist.slice(0, 20).map((x, i) => `<button data-i="${i}" title="${esc(x.sql.slice(0, 300))}">${esc(x.sql.replace(/\s+/g, ' ').slice(0, 60))}</button>`).join('') || '<p class="muted">Nothing yet.</p>';
    }
    $('#tbls').addEventListener('click', (e) => {
      const li = e.target.closest('li[data-c]');
      if (li) { insertAt(li.dataset.c); return; }
      const sm = e.target.closest('summary[data-t]');
      if (sm && e.detail === 2) { e.preventDefault(); insertAt(sm.dataset.t); }
    });
    $('#tbls').addEventListener('dblclick', (e) => { const sm = e.target.closest('summary[data-t]'); if (sm) { ed.set(`SELECT * FROM ${sm.dataset.t} LIMIT 50;`); run(ed.get()); } });
    function insertAt(txt) { const ta = $('textarea', ed.el); const s = ta.selectionStart; ta.setRangeText(txt, s, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); ta.focus(); }
    dbSel.addEventListener('change', () => { S.use(dbSel.value); refresh(); });
    $('#resetOne').addEventListener('click', () => { if (!S.current) return; const n = S.current; if (QC.DATASETS[n]) { resetDb(n); toast(`${n} is back to its starting data.`); } else { toast('Your own databases are removed with DROP DATABASE.'); } refresh(); });
    const ra = $('#resetAll');
    ra.addEventListener('click', () => {
      if (!ra.dataset.sure) { ra.dataset.sure = '1'; ra.textContent = 'Click again to confirm'; setTimeout(() => { ra.dataset.sure = ''; ra.textContent = 'Reset all labs'; }, 3000); return; }
      QC.DATASET_ORDER.forEach(resetDb); S.use('company_db'); toast('All lab databases reset.'); ra.dataset.sure = ''; ra.textContent = 'Reset all labs'; refresh();
    });
    const safeT = $('#safeT');
    safeT.checked = S.safe;
    safeT.addEventListener('change', () => { S.safe = safeT.checked; P.settings.safe = S.safe; save(); toast(`Safe update mode ${S.safe ? 'ON' : 'OFF'}`); });
    document.addEventListener('qc-ran', () => { if (safeT.isConnected) safeT.checked = S.safe; }, { once: false });
    $('#hist').addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) { const x = P.hist[+b.dataset.i]; ed.set(x.sql); if (x.db && S.hasDb(x.db)) { S.use(x.db); refresh(); } } });
    function downloadCsv() {
      const rs = last && last.results.filter((r) => r.type === 'rows');
      if (!rs || !rs.length) { toast('Run a SELECT first.'); return; }
      const r = rs[rs.length - 1];
      const q = (v) => (v == null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
      const csv = [r.columns.map(q).join(','), ...r.rows.map((row) => row.map(q).join(','))].join('\n');
      download('querycraft-result.csv', csv, 'text/csv');
    }
    refresh();
    if (App.autoRun) { App.autoRun = false; run(ed.get()); }
  }

  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type || 'application/octet-stream' }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ----- SOC lab */
  function pageSoc() {
    setTitle('SOC investigation lab');
    const M = QC.SOC_MISSION;
    const steps = M.steps.map((s) => Object.assign({ db: 'soc_lab', starter: '' }, s));
    const solved = () => steps.filter((s) => P.soc[s.id]).length;
    view().innerHTML = `
      <span class="pill" style="color:var(--violet)">Lab · soc_lab</span>
      <h1 style="margin:.3em 0 .2em">SOC investigation</h1>
      ${M.intro}
      <div class="row" style="margin:10px 0 20px"><div class="bar" style="flex:1;max-width:340px"><i id="socbar"></i></div><span class="muted" id="soccount"></span><a class="btn small ghost" href="#/datasets">See the data set</a></div>
      <div class="mission" id="mission"></div>
      <div class="card" id="socreport" style="margin-top:20px" hidden><h3 style="margin-top:0">🎯 Mission complete</h3>${M.report}</div>`;
    const upd = () => { const n = solved(); $('#socbar').style.width = `${(n / steps.length) * 100}%`; $('#soccount').textContent = `${n} / ${steps.length} steps`; $('#socreport').hidden = n < steps.length; };
    steps.forEach((s, i) => $('#mission').appendChild(exerciseCard(s, P.soc, { num: `Step ${i + 1}`, onSolved: upd })));
    upd();
    linkTerms(view());
  }

  /* ----- SQL injection lab */
  function pageSqli() {
    setTitle('SQL injection lab');
    const L = QC.SQLI;
    view().innerHTML = `
      <span class="pill rose">Lab · shop_db · OWASP A05:2025</span>
      <h1 style="margin:.3em 0 .2em">SQL injection lab</h1>
      ${L.intro}
      <div class="card" style="margin:16px 0"><b>Goals</b> <span class="muted" id="sqcount"></span><div id="goals"></div></div>
      <h2>1 · The login form</h2>
      <p class="muted">The app glues your input into this query. Switch to <b>Safe</b> to see the same input sent as parameters.</p>
      <div class="sim" id="simLogin"></div>
      <h2>2 · The product search</h2>
      <p class="muted">A category filter: <code>/shop?category=gadgets</code>. Try <code>gadgets</code>, then attack it.</p>
      <div class="sim" id="simSearch"></div>
      <h2>3 · The defence</h2>
      <div id="defence">${L.defence}</div>`;
    const allGoals = [...L.login.goals, ...L.search.goals];
    const drawGoals = () => {
      $('#goals').innerHTML = allGoals.map((g) => `<div class="goal${P.sqli[g.id] ? ' done' : ''}"><span class="tick">${P.sqli[g.id] ? '✓' : ''}</span><span>${g.text}</span></div>`).join('');
      $('#sqcount').textContent = `${allGoals.filter((g) => P.sqli[g.id]).length} / ${allGoals.length}`;
    };
    drawGoals();
    const mark = (goals, rows, input, err) => { let hit = false; goals.forEach((g) => { if (!P.sqli[g.id] && g.test(rows || [], input, err)) { P.sqli[g.id] = Date.now(); hit = true; } }); if (hit) { save(); drawGoals(); toast('Goal reached ✓'); } };

    function sim(root, cfg) {
      let safe = false;
      root.innerHTML = `
        <div class="webform"><div class="browserbar">🔒 shop.example${cfg.path}</div>
          ${cfg.fields.map((f) => `<label for="f-${f.id}">${f.label}</label><input type="text" id="f-${f.id}" value="${esc(f.value)}" autocomplete="off" spellcheck="false">`).join('')}
          <div class="row" style="margin-top:14px"><button class="btn primary go" type="button">${cfg.button}</button><div class="modes"><button type="button" class="on m-v">Vulnerable</button><button type="button" class="m-s">Safe</button></div></div>
          <div class="outcome no" hidden></div>
        </div>
        <div><b>Query the server runs</b><div class="querybox" style="margin-top:6px"></div><div class="results"></div></div>`;
      const qb = $('.querybox', root), out = $('.results', root), oc = $('.outcome', root);
      const vals = () => cfg.fields.map((f) => $('#f-' + f.id, root).value);
      const looksInjected = (v) => /['"]|--|#|\/\*|\b(union|select|or|and|order|sleep)\b/i.test(v);
      const preview = () => {
        const v = vals();
        if (safe) { qb.innerHTML = `${esc(cfg.prepared)}<br><span class="muted">-- parameters, sent separately:</span> ${v.map((x) => `<span class="param">${esc(JSON.stringify(x))}</span>`).join(', ')}`; return; }
        const parts = cfg.vulnParts(v);
        qb.innerHTML = parts.map((p) => (typeof p === 'string' ? esc(p) : `<span class="${looksInjected(p.v) ? 'inj' : 'param'}">${esc(p.v)}</span>`)).join('');
      };
      const go = () => {
        const v = vals();
        const s = App.checker.fresh('shop_db');
        let r, note = null;
        if (safe) {
          cfg.fields.forEach((f, i) => { s.vars['p' + i] = v[i]; });
          r = s.run(`PREPARE q FROM '${cfg.prepared.replace(/'/g, "''")}'; EXECUTE q USING ${cfg.fields.map((f, i) => '@p' + i).join(', ')};`);
          r.results = r.results.filter((x) => x.type !== 'ok');
        } else {
          const sql = cfg.vuln(v);
          const stmts = QC.splitStatements(sql);
          if (stmts.length > 1) note = 'Your input contained ; to stack a second statement. Most app drivers (PHP mysqli_query, Python cursor.execute) run only ONE statement per call, so only the first ran. Do not rely on that as a defence.';
          r = s.run(stmts.length ? stmts[0].sql : sql);
          if (note) r.results.push({ type: 'note', text: note });
        }
        renderResults(r, out);
        const rows = (r.results.find((x) => x.type === 'rows') || {}).rows || [];
        const err = r.results.find((x) => x.type === 'error');
        oc.hidden = false;
        cfg.outcome(oc, rows, err, safe);
        if (!safe) mark(cfg.goals, rows, v.join(' '), err);
      };
      $$('input', root).forEach((i) => { i.addEventListener('input', preview); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }); });
      $('.go', root).addEventListener('click', go);
      $('.m-v', root).addEventListener('click', () => { safe = false; $('.m-v', root).className = 'on m-v'; $('.m-s', root).className = 'm-s'; preview(); });
      $('.m-s', root).addEventListener('click', () => { safe = true; $('.m-s', root).className = 'on safe m-s'; $('.m-v', root).className = 'm-v'; preview(); });
      preview();
    }
    sim($('#simLogin'), {
      path: '/login', button: 'Log in', goals: L.login.goals,
      fields: [{ id: 'u', label: 'Username', value: 'asha' }, { id: 'p', label: 'Password', value: 'sunflower' }],
      vuln: (v) => L.login.vuln(v[0], v[1]),
      vulnParts: (v) => ["SELECT id, username, role FROM users WHERE username = '", { v: v[0] }, "' AND password_hash = SHA2('", { v: v[1] }, "', 256)"],
      prepared: 'SELECT id, username, role FROM users WHERE username = ? AND password_hash = SHA2(?, 256)',
      outcome: (oc, rows, err, safe) => {
        if (err) { oc.className = 'outcome in'; oc.textContent = 'The page shows a database error. Verbose errors help attackers: real apps should log them privately.'; return; }
        if (rows.length) { oc.className = 'outcome in'; oc.textContent = `✔ Logged in as ${rows[0][1]} (${rows[0][2]})${rows.length > 1 ? `. The query returned ${rows.length} users; the app took the first.` : ''}`; } else { oc.className = 'outcome no'; oc.textContent = safe ? 'Login failed. With parameters, your input is only ever a value.' : 'Login failed.'; }
      },
    });
    sim($('#simSearch'), {
      path: '/shop?category=', button: 'Search', goals: L.search.goals,
      fields: [{ id: 'c', label: 'Category', value: 'gadgets' }],
      vuln: (v) => L.search.vuln(v[0]),
      vulnParts: (v) => ["SELECT name, price FROM products WHERE category = '", { v: v[0] }, "' AND is_public = 1"],
      prepared: 'SELECT name, price FROM products WHERE category = ? AND is_public = 1',
      outcome: (oc, rows, err) => {
        if (err) { oc.className = 'outcome in'; oc.textContent = `HTTP 500: the database error leaked to the page. Attackers read these to learn the query shape.`; return; }
        oc.className = 'outcome no'; oc.textContent = `${rows.length} product(s) shown.`;
      },
    });
    activateRunBlocks($('#defence'));
    linkTerms(view());
  }

  /* ----- data sets */
  function pageDatasets() {
    setTitle('Data sets');
    view().innerHTML = `<h1 style="margin:.2em 0">Data sets</h1><p class="muted">Every lab is its own database, so a mistake in one never breaks another. Copy any script into MySQL Workbench to build the same lab on your own computer.</p><div class="grid2" id="dsl"></div>`;
    QC.DATASET_ORDER.forEach((n) => {
      const d = QC.DATASETS[n];
      const full = `DROP DATABASE IF EXISTS ${n};   -- throwaway lab database only!\nCREATE DATABASE ${n};\nUSE ${n};\n${d.sql.trim()}\n`;
      const el = h(`<div class="card"><div class="row"><span class="pill">${esc(d.days)}</span><code>${n}</code></div><h3 style="margin:.4em 0 .2em">${esc(d.title)}</h3><p class="muted" style="margin:0 0 10px">${esc(d.desc)}</p><div class="row"><button class="btn small primary" data-a="use">Open in playground</button><button class="btn small" data-a="reset">Reset</button><button class="btn small ghost" data-a="copy">Copy script</button><button class="btn small ghost" data-a="dl">Download .sql</button></div><details style="margin-top:10px"><summary class="muted" style="cursor:pointer">Show the setup script</summary><pre class="code" style="margin-top:8px;max-height:340px">${highlight(full)}</pre></details></div>`);
      el.addEventListener('click', (e) => {
        const a = e.target.dataset.a;
        if (a === 'use') { ensureDb(n); App.pending = { sql: `USE ${n};\nSHOW TABLES;\n`, db: n }; App.autoRun = true; location.hash = '#/playground'; }
        if (a === 'reset') { resetDb(n); toast(`${n} reset.`); }
        if (a === 'copy') { navigator.clipboard && navigator.clipboard.writeText(full).then(() => toast('Copied.'), () => toast('Copy failed: select the text instead.')); }
        if (a === 'dl') download(n + '.sql', full, 'text/plain');
      });
      $('#dsl').appendChild(el);
    });
  }

  /* ----- cheat sheet */
  function pageCheat() {
    setTitle('Cheat sheet');
    view().innerHTML = `<h1 style="margin:.2em 0">Cheat sheet</h1><p class="muted">Last-minute revision. Every skeleton, operator and habit from Days 1 to 9.</p>
      <h2>Statement skeletons</h2><div class="tablewrap"><table class="tbl"><thead><tr><th>Task</th><th>Syntax</th></tr></thead><tbody>${QC.CHEAT.map(([a, b]) => `<tr><td><b>${esc(a)}</b></td><td><code style="white-space:pre-wrap">${highlight(b)}</code></td></tr>`).join('')}</tbody></table></div>
      <h2>Operators and functions</h2><div class="tablewrap"><table class="tbl"><tbody>${QC.CHEAT_OPS.map(([a, b]) => `<tr><td><b>${esc(a)}</b></td><td><code style="white-space:pre-wrap">${esc(b)}</code></td></tr>`).join('')}</tbody></table></div>
      <h2>Execution order</h2><p><b>F</b>ROM → <b>W</b>HERE → <b>G</b>ROUP BY → <b>H</b>AVING → <b>S</b>ELECT → <b>O</b>RDER BY → <b>L</b>IMIT · "Fresh Water Gives Healthy Skin On Lips"</p>
      <h2>Join picker</h2>${QC.h.T(['You want', 'Use'], [['Only matching rows', 'INNER JOIN'], ['All of A, matched B or NULL', 'A LEFT JOIN B'], ['Rows of A with NO match in B', 'A LEFT JOIN B ... WHERE B.key IS NULL (or NOT EXISTS)'], ['Everything from both', 'LEFT JOIN UNION RIGHT JOIN'], ['Every combination', 'CROSS JOIN'], ['Employee and manager', 'Self join with aliases']])}
      <h2>SQL vs Splunk SPL vs KQL</h2><div class="tablewrap"><table class="tbl"><thead><tr><th>Task</th><th>SQL</th><th>Splunk SPL</th><th>KQL</th></tr></thead><tbody>${QC.SPL_KQL.map((r) => `<tr>${r.map((c, i) => (i ? `<td><code>${esc(c)}</code></td>` : `<td><b>${esc(c)}</b></td>`)).join('')}</tr>`).join('')}</tbody></table></div>
      <h2>Ten safe habits</h2><ol>${QC.HABITS.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      <h2>MySQL hardening checklist</h2><div class="tablewrap"><table class="tbl"><tbody>${QC.HARDEN.map(([a, b]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join('')}</tbody></table></div>
      <p><button class="btn" onclick="window.print()">Print this page</button></p>`;
  }

  /* ----- error decoder */
  const ERR_DEMO = {
    1007: ['company_db', 'CREATE DATABASE company_db;'], 1046: [null, 'DROP DATABASE IF EXISTS tmp1; CREATE DATABASE tmp1; USE tmp1; DROP DATABASE tmp1; SELECT * FROM employees;'], 1048: ['company_db', "INSERT INTO employees (emp_id, first_name) VALUES (50, NULL);"], 1050: ['company_db', 'CREATE TABLE employees (id INT);'], 1052: ['join_db', 'SELECT dept_id FROM employees JOIN departments ON employees.dept_id = departments.dept_id;'], 1054: ['select_db', 'SELECT salary AS pay FROM employees WHERE pay > 50000;'], 1055: ['agg_db', 'SELECT department, name, COUNT(*) FROM employees_day5 GROUP BY department;'], 1062: ['company_db', "INSERT INTO employees (emp_id, first_name) VALUES (1, 'Dup');"], 1064: ['company_db', 'SELEC * FROM employees;'], 1093: ['subquery_db', 'DELETE FROM employees WHERE salary = (SELECT MIN(salary) FROM employees);'], 1111: ['agg_db', 'SELECT department FROM employees_day5 WHERE COUNT(*) > 2 GROUP BY department;'], 1136: ['company_db', "INSERT INTO departments VALUES (60, 'Ops');"], 1146: ['company_db', 'SELECT * FROM employee;'], 1175: ['company_db', 'UPDATE employees SET salary = 0 WHERE salary > 100000;'], 1222: ['join_db', 'SELECT name, salary FROM employees UNION SELECT dept_name FROM departments;'], 1242: ['subquery_db', 'SELECT emp_name FROM employees WHERE dept_id = (SELECT dept_id FROM departments);'], 1248: ['subquery_db', 'SELECT * FROM (SELECT dept_id FROM employees);'], 1264: ['company_db', 'CREATE TABLE t_age (age TINYINT UNSIGNED); INSERT INTO t_age VALUES (-5);'], 1292: ['company_db', "INSERT INTO employees (emp_id, first_name, hire_date) VALUES (51, 'Bad', '31-12-2026');"], 1364: ['company_db', "INSERT INTO customers (customer_name) VALUES ('No Email');"], 1406: ['company_db', "INSERT INTO departments VALUES (61, REPEAT('x', 60), 'Delhi');"], 1451: ['company_db', 'DELETE FROM departments WHERE dept_id = 10;'], 1452: ['company_db', "INSERT INTO orders (customer_id, order_date, amount) VALUES (99, '2026-10-02', 500);"], 1701: ['company_db', 'TRUNCATE TABLE customers;'], 3730: ['company_db', 'DROP TABLE departments;'], 3819: ['company_db', "INSERT INTO orders (customer_id, order_date, amount) VALUES (1, '2026-10-02', -5);"], 1369: ['view_db', 'CREATE OR REPLACE VIEW v_chk AS SELECT emp_id, dept_id FROM employees WHERE dept_id = 20 WITH CHECK OPTION; UPDATE v_chk SET dept_id = 10 WHERE emp_id = 3;'], 1288: ['view_db', 'CREATE OR REPLACE VIEW v_cnt AS SELECT dept_id, COUNT(*) AS c FROM employees GROUP BY dept_id; UPDATE v_cnt SET c = 1 WHERE dept_id = 10;'], 1644: ['day9_db', "SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'My own error';"],
  };
  function pageErrors(params) {
    setTitle('Error decoder');
    const all = Object.assign({}, QC.ERRORS, QC.EXTRA_ERRORS);
    const codes = Object.keys(all).map(Number).sort((a, b) => a - b);
    view().innerHTML = `<h1 style="margin:.2em 0">Error decoder</h1><p class="muted">Every MySQL error number in the course: what it means, the usual cause, and the fix. Most have a <b>Try it</b> button that triggers the error in a lab database.</p>
      <input type="search" class="search" id="errq" placeholder="Search: 1452, foreign key, alias..." aria-label="Search errors"><div class="errgrid" id="errs" style="margin-top:16px"></div>`;
    const draw = (q) => {
      q = (q || '').toLowerCase().trim();
      $('#errs').innerHTML = codes.filter((c) => !q || String(c).includes(q) || all[c].join(' ').toLowerCase().includes(q)).map((c) => `<div class="errcard${params.code == c ? ' hit' : ''}" id="e${c}"><span class="c">${c}</span><span class="s">SQLSTATE ${all[c][0]}</span><div class="m">${esc(all[c][1])}</div><div class="f">${esc(all[c][2])}</div>${ERR_DEMO[c] ? `<button class="btn small ghost" style="margin-top:8px" data-c="${c}">Try it ↗</button>` : ''}</div>`).join('') || '<p class="muted">No match.</p>';
    };
    draw(params.code || '');
    if (params.code) $('#errq').value = params.code;
    $('#errq').addEventListener('input', (e) => draw(e.target.value));
    $('#errs').addEventListener('click', (e) => { const b = e.target.closest('button[data-c]'); if (!b) return; const [db, sql] = ERR_DEMO[b.dataset.c]; App.pending = { sql: (db ? `USE ${db};\n` : '') + sql + '\n', db }; App.autoRun = true; location.hash = '#/playground'; });
  }

  /* ----- interview */
  function pageInterview() {
    setTitle('Interview questions');
    const cats = ['All', ...new Set(QC.INTERVIEW.map((x) => x.cat))];
    view().innerHTML = `<h1 style="margin:.2em 0">Interview questions</h1><p class="muted">Answer out loud first, then open the card. These are the questions SOC L1 and junior VAPT interviewers ask about SQL.</p>
      <div class="wrow" id="cats">${cats.map((c, i) => `<button class="chip${i ? '' : ' on'}" data-c="${c}">${c}</button>`).join('')}</div>
      <div style="display:grid;gap:10px;margin-top:14px" id="iq"></div>
      <div class="box box-exam" style="margin-top:22px"><div class="box-h"><span class="box-tag">Resume / interview honesty</span></div><div class="box-b"><p>Claim only what you have done. "Wrote SQL detections (brute force, password spraying) over a sample auth-log table in MySQL" is honest if you finished the SOC lab and can explain every line.</p></div></div>`;
    const draw = (c) => { $('#iq').innerHTML = QC.INTERVIEW.filter((x) => c === 'All' || x.cat === c).map((x, i) => `<details class="flip"><summary><span class="pill">${esc(x.cat)}</span>${esc(x.q)}</summary><p>${esc(x.a)}</p></details>`).join(''); linkTerms($('#iq')); };
    draw('All');
    $('#cats').addEventListener('click', (e) => { const b = e.target.closest('button[data-c]'); if (!b) return; $$('#cats .chip').forEach((x) => x.classList.toggle('on', x === b)); draw(b.dataset.c); });
  }

  /* ----- final exam */
  function pageExam() {
    setTitle('Final exam');
    const pool = [...QC.DAYS.flatMap((d) => d.quiz.map((q) => Object.assign({ day: d.n }, q))), ...QC.EXAM_EXTRA];
    const pick = shuffle(pool).slice(0, 25).map((q) => {
      const order = shuffle(q.opts.map((_, i) => i));
      return { day: q.day, q: q.q, opts: order.map((i) => q.opts[i]), a: order.indexOf(q.a), why: q.why };
    });
    view().innerHTML = `<h1 style="margin:.2em 0">Final exam</h1><p class="muted">25 random questions from all nine days (new set every visit). Pass mark 70%. ${P.exam.best != null ? `Your best: <b>${P.exam.best}%</b>.` : ''}</p><div id="examq"></div><div id="exrep"></div>`;
    $('#examq').appendChild(quizBlock(pick, (pct, detail) => {
      P.exam.best = Math.max(P.exam.best || 0, pct);
      P.exam.history.unshift({ t: Date.now(), pct }); P.exam.history = P.exam.history.slice(0, 20); save();
      const by = {};
      detail.forEach((d) => { const k = d.q.day || 0; by[k] = by[k] || [0, 0]; by[k][1]++; if (d.ok) by[k][0]++; });
      $('#exrep').innerHTML = `<div class="card" style="margin-top:16px"><h3 style="margin-top:0">${pct >= 70 ? '🎉 Passed' : 'Not yet'}: ${pct}%</h3><p class="muted">Score per topic. Revisit any day below 70%.</p>${Object.keys(by).sort((a, b) => a - b).map((k) => { const [r, t] = by[k]; const p = Math.round((r / t) * 100); return `<div class="row" style="margin:6px 0"><span style="width:150px">${k == 0 ? 'Security' : `<a href="#/day/${k}">Day ${k}: ${esc(QC.DAYS[k - 1].short)}</a>`}</span><div class="bar" style="flex:1"><i style="width:${p}%;${p < 70 ? 'background:var(--rose)' : ''}"></i></div><span class="muted" style="width:60px;text-align:right">${r}/${t}</span></div>`; }).join('')}<p><a class="btn" href="#/exam" onclick="setTimeout(()=>location.reload(),0)">New exam</a></p></div>`;
      $('#exrep').scrollIntoView({ behavior: 'smooth' });
    }, 'exam'));
  }

  /* ----- progress, backup, restore */
  function pageProgress() {
    setTitle('Progress');
    const tq = QC.SOC_MISSION.steps.length, sq = QC.SQLI.login.goals.length + QC.SQLI.search.goals.length;
    view().innerHTML = `<h1 style="margin:.2em 0">Your progress</h1>
      <div class="stats"><div class="stat"><b>${QC.DAYS.filter(dayDone).length}/9</b><span>days complete</span></div><div class="stat"><b>${doneEx()}/${totalEx()}</b><span>exercises</span></div><div class="stat"><b>${Object.keys(P.soc).length}/${tq}</b><span>SOC steps</span></div><div class="stat"><b>${P.exam.best != null ? P.exam.best + '%' : '–'}</b><span>best exam</span></div></div>
      <div class="card">${QC.DAYS.map((d) => { const p = dayPct(d); return `<div class="row" style="margin:8px 0"><a href="#/day/${d.n}" style="width:230px">Day ${d.n}: ${esc(d.short)}</a><div class="bar" style="flex:1;min-width:120px"><i style="width:${p}%"></i></div><span class="muted" style="width:150px;text-align:right">${d.exercises.filter((e) => P.ex[e.id]).length}/${d.exercises.length} ex · quiz ${P.quiz[d.n] ? P.quiz[d.n].best + '%' : '–'}</span></div>`; }).join('')}
      <div class="row" style="margin:8px 0"><span style="width:230px">SQL injection lab</span><span class="muted">${Object.keys(P.sqli).length}/${sq} goals</span></div></div>
      <h2>Backup and restore</h2>
      <p class="muted">Progress lives in this browser only. Download a backup file to move it to another device or browser, then restore it there.</p>
      <div class="row"><label class="switch"><input type="checkbox" id="incDb" checked> Include my lab databases</label></div>
      <div class="row" style="margin-top:10px"><button class="btn primary" id="bk">Download backup</button><label class="btn" for="rf">Restore from file</label><input type="file" id="rf" accept=".json,application/json" hidden></div>
      <h2>Use it offline</h2>
      <p class="muted" style="max-width:760px">After your first visit, this browser keeps a copy of the whole site, so lessons, the playground, exercises and labs work with no internet. Your progress and databases are saved on this device either way.</p>
      <div id="offslot2" style="margin:10px 0"></div>
      <ul class="muted" style="max-width:760px;font-size:.92rem"><li><b>Install it like an app:</b> on a computer, use the install icon at the right end of Chrome or Edge's address bar (or the button above when it appears). On Android Chrome: menu ⋮ → <i>Add to Home screen</i> or <i>Install app</i>. On iPhone Safari: Share → <i>Add to Home Screen</i>.</li><li><b>No internet at all, ever?</b> Download the site's zip, unzip it and double-click <code>index.html</code>. That copy runs straight from your computer. Its progress is separate from the online site, so use the backup file to move progress between them.</li><li>The very first visit to the online site needs internet. Clearing this site's browsing data removes the offline copy and your progress, so download a backup first.</li><li>Fonts may fall back to your system fonts when offline. Everything else looks and works the same.</li></ul>
      <h2>Start over</h2>
      <div class="row"><button class="btn" id="rsDb">Reset all lab databases</button><button class="btn" id="rsAll" style="border-color:var(--rose);color:var(--rose)">Erase all progress</button></div>
      <p class="muted" style="font-size:.88rem;margin-top:16px">Saved databases larger than 1.5 MB (for example after the 100,000-row demo) are not kept between visits${App.tooBig.size ? `: ${[...App.tooBig].join(', ')} will reset on reload` : ''}.</p>`;
    $('#offslot2').appendChild(offlineCard(false));
    $('#bk').addEventListener('click', () => {
      persistNow();
      const data = { app: 'querycraft', v: 1, saved: new Date().toISOString(), progress: P, dbs: {} };
      if ($('#incDb').checked) App.S.dbNames().forEach((n) => { const raw = LS.raw(DBKEY + n); if (raw) data.dbs[n] = raw; });
      download(`querycraft-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data), 'application/json');
      toast('Backup downloaded.');
    });
    $('#rf').addEventListener('change', (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const data = JSON.parse(rd.result);
          if (!data || data.app !== 'querycraft' || !data.progress || typeof data.progress !== 'object') throw new Error('This is not a QueryCraft backup file.');
          const np = Object.assign(blank(), data.progress);
          ['read', 'ex', 'code', 'quiz', 'soc', 'sqli', 'settings'].forEach((k) => { if (!np[k] || typeof np[k] !== 'object' || Array.isArray(np[k])) np[k] = {}; });
          if (!Array.isArray(np.hist)) np.hist = [];
          if (np.readv !== 3) { np.read = {}; np.readv = 3; }
          P = np; LS.set(KEY, P);
          const dbs = data.dbs && typeof data.dbs === 'object' ? data.dbs : {};
          Object.keys(dbs).forEach((n) => { if (/^[A-Za-z0-9_]{1,64}$/.test(n) && typeof dbs[n] === 'string') { try { const u = b64.dec(dbs[n]); App.S.dropDb(n); App.S.createDb(n, u); LS.setRaw(DBKEY + n, dbs[n]); } catch (x) { /* skip a broken database */ } } });
          LS.set('querycraft-dblist', App.S.dbNames().filter((n) => !QC.DATASETS[n]));
          toast('Backup restored.');
          route();
        } catch (err) { toast('Restore failed: ' + err.message); }
      };
      rd.readAsText(f);
    });
    $('#rsDb').addEventListener('click', () => { QC.DATASET_ORDER.forEach(resetDb); toast('All lab databases reset.'); });
    const ra = $('#rsAll');
    ra.addEventListener('click', () => {
      if (!ra.dataset.sure) { ra.dataset.sure = '1'; ra.textContent = 'Click again: this cannot be undone'; setTimeout(() => { ra.dataset.sure = ''; ra.textContent = 'Erase all progress'; }, 4000); return; }
      P = blank(); LS.set(KEY, P); toast('Progress erased.'); route();
    });
  }

  /* ---------------------------------------------------------------- jargon buster: tap-to-explain words */
  const GL = QC.GLOSSARY || [];
  const GL_BY_ID = Object.fromEntries(GL.map((e) => [e.id, e]));
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const GL_AUTO = GL.filter((e) => e.auto !== false)
    .map((e) => ({ e, scope: e.scope || 'page', re: new RegExp('(^|[^\\w$/@.-])(' + (e.re || escRe(e.t)) + ')(?![\\w$/]|-\\w)', e.ci ? 'i' : '') }))
    .sort((a, b) => b.e.t.length - a.e.t.length);
  const TERM_SKIP = '.nt,.words,.lbl,.recapbox,.qcheck,.remember,.daywords,pre,code,kbd,samp,a,button,textarea,input,select,option,label,summary,h1,h2,h3,h4,h5,th,script,style,.ed,.widget,.decode,.pcards,.box-plain,.box-h,.term,.termpop,.runblock,.codeblock,.results,.res,.verdict,.hintbox,.quiz,.lessonnav,.toc,.pill,.acts,.webform,.querybox,.outcome,.goal,.tile,.gcard';
  const GL_BY_T = Object.fromEntries(GL.map((e) => [e.t.toLowerCase(), e]));
  /* a key word in the lesson header: opens its jargon card when it has one */
  function wordChip(w) {
    const e = GL_BY_T[String(w).toLowerCase()];
    return e ? `<button type="button" class="term chipterm" data-term="${e.id}" aria-haspopup="dialog" aria-expanded="false" title="${esc(e.plainFull || e.means).replace(/"/g, '&quot;')}">${esc(w)}</button>` : `<span class="chipterm">${esc(w)}</span>`;
  }
  const fullHtml = (e) => esc(e.full).replace(/\[([^\]]+)\]/g, '<b>$1</b>');
  function dayLink(e) {
    const d = e.day;
    if (typeof d === 'number' && QC.DAYS[d - 1]) return `<a href="#/day/${d}">Day ${d}: ${esc(QC.DAYS[d - 1].short)}</a>`;
    return { soc: '<a href="#/labs/soc">SOC lab</a>', sqli: '<a href="#/labs/sqli">SQL injection lab</a>', pg: '<a href="#/playground">Playground</a>' }[d] || '';
  }
  /* wrap the first use of each known term in a small button that opens its card */
  function linkTerms(root) {
    if (!root || !GL_AUTO.length) return;
    const pageUsed = new Set();
    const scopes = $$('.section', root);
    (scopes.length ? scopes : [root]).forEach((scope) => {
      const used = new Set();
      // pass 1: the main text; pass 2: text inside closed "Go deeper" boxes, so optional extras never take the first link
      [false, true].forEach((deep) => {
        const nodes = [];
        const w = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeValue.trim().length < 2 || n.parentElement.closest(TERM_SKIP) || !!n.parentElement.closest('.deeper') !== deep ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
        while (w.nextNode()) nodes.push(w.currentNode);
        nodes.forEach((n) => linkNode(n, used, pageUsed));
      });
    });
  }
  function linkNode(node, used, pageUsed) {
    const text = node.nodeValue;
    let best = null;
    for (const x of GL_AUTO) {
      const set = x.scope === 'page' ? pageUsed : used;
      if (set.has(x.e.id)) continue;
      const m = x.re.exec(text);
      if (!m) continue;
      const idx = m.index + m[1].length;
      if (!best || idx < best.idx || (idx === best.idx && m[2].length > best.len)) best = { idx, len: m[2].length, x, set, word: m[2] };
    }
    if (!best) return;
    best.set.add(best.x.e.id);
    const hit = node.splitText(best.idx);
    const rest = hit.splitText(best.len);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'term';
    b.dataset.term = best.x.e.id;
    b.textContent = best.word;
    b.title = best.x.e.plainFull || (best.x.e.means.match(/^.*?\.(\s|$)/) || [best.x.e.means])[0].trim();
    b.setAttribute('aria-haspopup', 'dialog');
    b.setAttribute('aria-expanded', 'false');
    hit.replaceWith(b);
    if (rest.nodeValue.trim().length > 1) linkNode(rest, used, pageUsed);
  }
  let pop = null, popFor = null;
  function closePop() {
    if (pop) pop.remove();
    if (popFor) popFor.setAttribute('aria-expanded', 'false');
    pop = null; popFor = null;
  }
  function openPop(btn) {
    const e = GL_BY_ID[btn.dataset.term];
    if (!e) return;
    closePop();
    pop = h(`<div class="termpop" role="dialog" aria-label="${esc(e.t)}"><div class="tp-h"><span class="tp-t">${esc(e.t)}</span><button class="tp-x" type="button" aria-label="Close">✕</button></div>${e.full ? `<div class="tp-full">${fullHtml(e)}</div>` : ''}<p>${esc(e.means)}</p>${e.eg ? `<p class="tp-eg">e.g. ${esc(e.eg)}</p>` : ''}<div class="tp-links">${dayLink(e)}<a href="#/glossary?t=${e.id}">All terms →</a></div></div>`);
    document.body.appendChild(pop);
    popFor = btn;
    btn.setAttribute('aria-expanded', 'true');
    const r = btn.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight, vw = document.documentElement.clientWidth;
    const left = Math.max(12, Math.min(r.left + r.width / 2 - pw / 2, vw - pw - 12));
    let top = r.bottom + 8;
    if (top + ph > window.innerHeight - 8 && r.top - ph - 8 > 0) top = r.top - ph - 8;
    pop.style.left = `${left + window.scrollX}px`;
    pop.style.top = `${top + window.scrollY}px`;
    $('.tp-x', pop).addEventListener('click', () => { const b = popFor; closePop(); if (b) b.focus(); });
    $('.tp-x', pop).focus({ preventScroll: true });
  }
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('button.term');
    if (b) { ev.preventDefault(); if (popFor === b) closePop(); else openPop(b); return; }
    if (pop && !ev.target.closest('.termpop')) closePop();
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && pop) { const b = popFor; closePop(); if (b) b.focus(); } });
  window.addEventListener('hashchange', closePop);
  window.addEventListener('resize', closePop);

  /* ----- jargon buster page */
  function pageGlossary(params) {
    setTitle('Jargon buster');
    const cats = QC.GLOSS_CATS;
    let cat = 'all', q = params.q || '', test = false;
    view().innerHTML = `<span class="pill amber">${GL.length} terms</span>
      <h1 style="margin:.3em 0 .1em">Jargon buster</h1>
      <p class="muted" style="max-width:780px">Every short form and tricky word on this site, in plain English: what the letters stand for, what it means and an example. In the lessons, a word with a <span class="term demo">dotted underline</span> opens its card when you tap it.</p>
      <div class="gtools"><input type="search" class="search" id="gq" placeholder="Search: ACID, VARCHAR, injection..." aria-label="Search terms"><label class="switch"><input type="checkbox" id="gtest"> Self-test: hide the answers</label></div>
      <div class="wrow" id="gcats"><button class="chip on" data-c="all">All</button>${Object.entries(cats).map(([k, v]) => `<button class="chip" data-c="${k}">${esc(v)} · ${GL.filter((e) => e.cat === k).length}</button>`).join('')}</div>
      <div class="letters" id="gletters"></div>
      <p class="muted" id="gcount" aria-live="polite"></p>
      <div class="glist" id="glist"></div>`;
    const letterOf = (e) => { const c = e.t[0].toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; };
    const card = (e) => `<article class="gcard" id="g-${e.id}"><div class="gt">${esc(e.t)}</div>${test ? '<button class="btn small ghost reveal" type="button">Show the answer</button><div class="gans" hidden>' : '<div class="gans">'}${e.full ? `<div class="gfull">${fullHtml(e)}</div>` : ''}<p>${esc(e.means)}</p>${e.eg ? `<p class="geg">e.g. ${esc(e.eg)}</p>` : ''}</div><div class="gmeta"><span class="pill">${esc(cats[e.cat])}</span>${dayLink(e)}</div></article>`;
    const draw = () => {
      const qq = q.trim().toLowerCase();
      const rank = (e) => { const t = e.t.toLowerCase(); return t === qq ? 0 : t.startsWith(qq) ? 1 : e.plainFull.toLowerCase().includes(qq) ? 2 : 3; };
      const list = GL.filter((e) => (cat === 'all' || e.cat === cat) && (!qq || `${e.t} ${e.plainFull} ${e.means} ${e.eg}`.toLowerCase().includes(qq)))
        .sort((a, b) => (qq ? rank(a) - rank(b) : 0) || a.t.localeCompare(b.t, 'en', { sensitivity: 'base' }));
      $('#gcount').textContent = `Showing ${list.length} of ${GL.length} terms`;
      if (!list.length) { $('#glist').innerHTML = '<p class="muted">No term matches. Try fewer letters.</p>'; $('#gletters').innerHTML = ''; return; }
      if (qq) { $('#glist').innerHTML = `<div class="ggrid">${list.map(card).join('')}</div>`; $('#gletters').innerHTML = ''; return; }
      const groups = {};
      list.forEach((e) => { const k = letterOf(e); (groups[k] = groups[k] || []).push(e); });
      const ks = Object.keys(groups).sort();
      $('#gletters').innerHTML = ks.map((k) => `<button type="button" data-l="${k}">${k}</button>`).join('');
      $('#glist').innerHTML = ks.map((k) => `<h3 class="gl-letter" data-l="${k}">${k}</h3><div class="ggrid">${groups[k].map(card).join('')}</div>`).join('');
    };
    $('#gq').value = q;
    $('#gq').addEventListener('input', (e) => { q = e.target.value; draw(); });
    $('#gtest').addEventListener('change', (e) => { test = e.target.checked; draw(); });
    $('#gcats').addEventListener('click', (e) => { const b = e.target.closest('button[data-c]'); if (!b) return; cat = b.dataset.c; $$('#gcats .chip').forEach((x) => x.classList.toggle('on', x === b)); draw(); });
    $('#gletters').addEventListener('click', (e) => { const b = e.target.closest('button[data-l]'); if (!b) return; const t = $(`.gl-letter[data-l="${b.dataset.l}"]`); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $('#glist').addEventListener('click', (e) => { const b = e.target.closest('.reveal'); if (!b) return; const a = b.nextElementSibling; if (a) a.hidden = false; b.remove(); });
    draw();
    const want = params.t && GL_BY_ID[params.t];
    if (want) setTimeout(() => { const el = document.getElementById('g-' + want.id); if (el) { el.classList.add('hit'); el.scrollIntoView({ block: 'center' }); } }, 80);
  }

  /* ---------------------------------------------------------------- offline mode (service worker) */
  const OFF = { state: 'checking', deferred: null, listeners: new Set() };
  App.offline = OFF;
  const offlineSupported = () => 'serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:';
  function setOff(state) { OFF.state = state; OFF.listeners.forEach((f) => f()); }
  async function checkOfflineCache() {
    try {
      const name = (await caches.keys()).find((k) => /^querycraft-v/.test(k));
      if (!name) { setOff('installing'); return; }
      const c = await caches.open(name);
      const ok = (await Promise.all(['index.html', 'vendor/sql-wasm.wasm', 'js/app.js', 'js/engine.js'].map((u) => c.match(u)))).every(Boolean);
      setOff(ok ? 'ready' : 'installing');
    } catch (e) { setOff('failed'); }
  }
  function initOffline() {
    window.addEventListener('online', () => setOff(OFF.state));
    window.addEventListener('offline', () => setOff(OFF.state));
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); OFF.deferred = e; setOff(OFF.state); });
    window.addEventListener('appinstalled', () => { OFF.deferred = null; toast('Installed. Open QueryCraft from your apps, even with no internet.'); setOff(OFF.state); });
    if (!offlineSupported()) { setOff(location.protocol === 'file:' ? 'local' : 'unsupported'); return; }
    navigator.serviceWorker.register('sw.js').then((reg) => {
      const sw = reg.installing || reg.waiting;
      if (sw && !navigator.serviceWorker.controller) {
        setOff('installing');
        sw.addEventListener('statechange', () => { if (sw.state === 'activated') checkOfflineCache(); if (sw.state === 'redundant') setOff('failed'); });
      } else checkOfflineCache();
    }).catch(() => setOff('failed'));
  }
  /* a small status card; compact = pill only (playground side panel) */
  function offlineCard(compact) {
    const el = h('<div class="offcard" aria-live="polite"></div>');
    let drawn = false;
    const draw = () => {
      if (drawn && !el.isConnected) { OFF.listeners.delete(draw); return; }
      drawn = true;
      const M = {
        ready: ['mint', '✓ Ready for offline', 'This browser has saved a full copy of the site. Lessons, playground, exercises and labs all work with no internet.'],
        installing: ['amber', 'Saving for offline...', 'Downloading a copy of the site (about 1.5 MB). Keep the page open for a few seconds.'],
        checking: ['amber', 'Checking offline mode...', ''],
        local: ['mint', '✓ Running from your computer', 'This is the copy saved on your computer, so it already works with no internet. Progress made here is kept apart from the online site: use Backup and restore to move it.'],
        unsupported: ['rose', 'Offline is not available here', 'This browser cannot save the site for offline use. Try a current Chrome, Edge, Firefox or Safari, or download the zip and open index.html.'],
        failed: ['rose', 'Could not save for offline', 'Reload the page while you are online to try again.'],
      }[OFF.state] || ['amber', OFF.state, ''];
      el.innerHTML = `<div class="row" style="gap:6px"><span class="pill ${M[0]}">${esc(M[1])}</span>${navigator.onLine === false ? '<span class="pill">No internet right now</span>' : ''}</div>${compact ? '' : `<p class="muted" style="margin:8px 0 0">${esc(M[2])}</p>`}${OFF.deferred ? `<button class="btn small primary inst" type="button" style="margin-top:10px">Install as an app</button>` : ''}`;
      const b = $('.inst', el);
      if (b) b.addEventListener('click', async () => { const d = OFF.deferred; if (!d) return; OFF.deferred = null; d.prompt(); try { await d.userChoice; } catch (e) { /* ignore */ } draw(); });
    };
    OFF.listeners.add(draw);
    draw();
    return el;
  }

  /* ---------------------------------------------------------------- router */
  const ROUTES = [
    [/^#?\/?$/, pageHome], [/^#\/day\/(\d)$/, (m) => pageDay(+m[1])], [/^#\/playground$/, pagePlayground], [/^#\/labs\/soc$/, pageSoc], [/^#\/labs\/sqli$/, pageSqli],
    [/^#\/datasets$/, pageDatasets], [/^#\/cheatsheet$/, pageCheat], [/^#\/errors$/, pageErrors], [/^#\/interview$/, pageInterview], [/^#\/glossary$/, (m, p) => pageGlossary(p)], [/^#\/exam$/, pageExam], [/^#\/progress$/, pageProgress],
  ];
  function route() {
    (App._observers || []).forEach((o) => o.disconnect());
    App._observers = [];
    const full = location.hash || '#/';
    const [path, qs] = full.split('?');
    const params = Object.fromEntries(new URLSearchParams(qs || ''));
    if (/^#s\d+$|^#exercises$|^#quiz$|^#recap$/.test(full)) return; // in-page anchors
    let hit = false;
    for (const [re, fn] of ROUTES) { const m = re.exec(path); if (m) { fn(m, params); hit = true; break; } }
    if (!hit) pageHome();
    if (/^#\/errors/.test(path)) pageErrors(params);
    $$('.nav a').forEach((a) => { const href = a.getAttribute('href'); a.classList.toggle('on', href === path || (href === '#/day/1' && /^#\/day/.test(path)) || (href === '#/labs/soc' && /^#\/labs/.test(path))); });
    $('.nav').classList.remove('open');
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  // keep in-page TOC links from changing the route
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#s"], a[href="#exercises"], a[href="#quiz"]');
    if (!a) return;
    e.preventDefault();
    const t = document.getElementById(a.getAttribute('href').slice(1));
    if (t) t.scrollIntoView({ behavior: 'smooth' });
  });

  /* ---------------------------------------------------------------- theme */
  function setTheme(t) {
    document.documentElement.dataset.theme = t;
    LS.set('querycraft-theme', t);
    const b = $('#themeBtn'); if (b) b.textContent = t === 'light' ? '☾' : '☀';
  }

  /* ---------------------------------------------------------------- boot */
  /* file:// pages cannot fetch the .wasm file, so the copy on disk loads it from a script instead */
  function wasmFromScript() {
    const decode = () => { const bin = atob(window.QC_WASM_B64); window.QC_WASM_B64 = null; const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
    return new Promise((ok, bad) => {
      const s = document.createElement('script');
      s.src = 'vendor/sql-wasm-b64.js';
      s.onload = () => (window.QC_WASM_B64 ? ok(decode()) : bad(new Error('vendor/sql-wasm-b64.js did not load')));
      s.onerror = () => bad(new Error('vendor/sql-wasm-b64.js is missing'));
      document.head.appendChild(s);
    });
  }
  async function boot() {
    setTheme(LS.get('querycraft-theme', window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
    $('#themeBtn').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'));
    $('.menubtn').addEventListener('click', () => $('.nav').classList.toggle('open'));
    $('.skip').addEventListener('click', (e) => { e.preventDefault(); $('#view').focus(); });
    initOffline();
    try {
      const cfg = { locateFile: (f) => 'vendor/' + f };
      if (location.protocol === 'file:') cfg.wasmBinary = await wasmFromScript();
      App.SQL = await window.initSqlJs(cfg);
    } catch (e) {
      view().innerHTML = `<div class="card"><h2>The SQL engine could not start</h2><p>Your browser blocked WebAssembly or a file in the vendor folder is missing (sql-wasm.js, sql-wasm.wasm, or sql-wasm-b64.js for the copy on your computer). Upload the whole folder again and use a current Chrome, Edge, Firefox or Safari.</p><p class="muted">${esc(e.message || String(e))}</p></div>`;
      return;
    }
    App.bytes = QC.buildDatasets(App.SQL);
    const S = (App.S = new QC.Session(App.SQL, { safe: P.settings.safe !== false }));
    for (const n of QC.DATASET_ORDER) {
      const saved = loadDb(n);
      try { S.createDb(n, saved || App.bytes[n]); } catch (e) { S.dropDb(n); S.createDb(n, App.bytes[n]); LS.del(DBKEY + n); }
    }
    for (const n of LS.get('querycraft-dblist', [])) {
      if (typeof n !== 'string' || S.hasDb(n)) continue;
      const saved = loadDb(n);
      if (saved) { try { S.createDb(n, saved); } catch (e) { LS.del(DBKEY + n); } }
    }
    S.use('company_db');
    App.checker = new QC.Checker(App.SQL, App.bytes);
    route();
  }
  document.addEventListener('DOMContentLoaded', boot);
})();
