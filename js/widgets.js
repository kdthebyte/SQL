/* QueryCraft interactive widgets. Each one runs on its own fresh copy of a lab database,
   so playing with a widget never changes the learner's own tables. */
(function () {
  'use strict';
  const QC = window.QC;
  const esc = QC.h.esc;
  const $ = (s, el) => el.querySelector(s);
  const $$ = (s, el) => [...el.querySelectorAll(s)];
  const app = () => QC.app;
  const fresh = (db) => app().checker.fresh(db);
  const rowsOf = (res) => { const r = res.results.filter((x) => x.type === 'rows'); return r[r.length - 1] || { columns: [], rows: [] }; };
  const errOf = (res) => res.results.find((x) => x.type === 'error');
  const cell = (v) => (v == null ? '<span class="muted">NULL</span>' : esc(String(v)));
  const mini = (r, cls) => `<div class="tablewrap"><table class="mini"><thead><tr>${r.columns.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.rows.length ? r.rows.map((row, i) => `<tr class="${cls ? cls(row, i) : ''}">${row.map((v) => `<td>${cell(v)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${r.columns.length || 1}" class="muted">Empty set</td></tr>`}</tbody></table></div>`;
  const code = (sql) => `<pre class="code">${app().highlight(sql)}</pre>`;
  const say = (el, html) => { el.innerHTML = html; };
  const W = {};

  /* 1. Schema map: real tables, keys and row counts */
  W['schema-map'] = (el, o) => {
    const s = fresh(o.db || 'company_db');
    const tables = rowsOf(s.run('SHOW TABLES;')).rows.map((r) => r[0]);
    const info = tables.map((t) => ({ t, cols: rowsOf(s.run(`DESCRIBE ${t};`)).rows, n: rowsOf(s.run(`SELECT COUNT(*) FROM ${t};`)).rows[0][0] }));
    el.innerHTML = `<h4>The tables in ${esc(o.db || 'company_db')}</h4><p class="muted">Gold <b>PK</b> = primary key (the unique ID of each row). Blue <b>FK</b> = foreign key (a column that points to another table). Click a table to see its rows.</p>
      <div class="schemamap">${info.map((x) => `<button class="ent" data-t="${x.t}" style="text-align:left;padding:0;color:inherit"><b>${x.t} <span class="muted" style="font:400 .75rem var(--f-code)">${x.n} rows</span></b>${x.cols.map((c) => `<div class="${c[3] === 'PRI' ? 'pk' : c[3] === 'MUL' ? 'fk' : ''}"><span>${c[3] === 'PRI' ? 'PK ' : c[3] === 'MUL' ? 'FK ' : ''}${esc(c[0])}</span><span class="muted">${esc(c[1])}</span></div>`).join('')}</button>`).join('')}</div><div class="peek" style="margin-top:12px"></div>`;
    $$('.ent', el).forEach((b) => b.addEventListener('click', () => {
      const sql = `SELECT * FROM ${b.dataset.t};`;
      say($('.peek', el), code(sql) + mini(rowsOf(s.run(sql))));
    }));
  };

  /* 2. Sort the commands into DDL / DML / DQL / DCL / TCL */
  W['sql-sorter'] = (el) => {
    const items = [['CREATE', 'DDL'], ['ALTER', 'DDL'], ['DROP', 'DDL'], ['TRUNCATE', 'DDL'], ['RENAME', 'DDL'], ['INSERT', 'DML'], ['UPDATE', 'DML'], ['DELETE', 'DML'], ['SELECT', 'DQL'], ['GRANT', 'DCL'], ['REVOKE', 'DCL'], ['COMMIT', 'TCL'], ['ROLLBACK', 'TCL'], ['SAVEPOINT', 'TCL']];
    let pick = null, score = 0, tries = 0;
    const shuffled = items.slice().sort(() => Math.random() - 0.5);
    el.innerHTML = `<h4>Sort the commands</h4><p class="muted">Tap a command, then tap the group it belongs to.</p>
      <div class="row pool" style="margin-bottom:12px">${shuffled.map(([c]) => `<button class="chip" data-c="${c}">${c}</button>`).join('')}</div>
      <div class="sorter">${['DDL', 'DML', 'DQL', 'DCL', 'TCL'].map((g) => `<button class="bucket" data-g="${g}" style="text-align:left;color:inherit"><b>${g}</b></button>`).join('')}</div>
      <p class="out muted" aria-live="polite" style="margin-top:10px"></p>`;
    const out = $('.out', el);
    $$('.pool .chip', el).forEach((c) => c.addEventListener('click', () => { $$('.pool .chip', el).forEach((x) => x.classList.remove('on')); c.classList.add('on'); pick = c; }));
    $$('.bucket', el).forEach((b) => b.addEventListener('click', () => {
      if (!pick) { out.textContent = 'Pick a command first.'; return; }
      const want = items.find((i) => i[0] === pick.dataset.c)[1];
      tries++;
      if (want === b.dataset.g) {
        score++;
        pick.classList.remove('on'); pick.classList.add('good'); b.appendChild(pick); pick.disabled = true; pick = null;
        out.textContent = score === items.length ? `All sorted in ${tries} tries. ${tries === items.length ? 'Perfect!' : 'Try again for a perfect run.'}` : `Right. ${items.length - score} to go.`;
      } else {
        pick.classList.add('badc'); setTimeout(() => pick && pick.classList.remove('badc'), 500);
        out.textContent = `Not ${b.dataset.g}. Hint: ${want === 'TCL' ? 'it saves or undoes work' : want === 'DCL' ? 'it is about permissions' : want === 'DQL' ? 'it only reads' : want === 'DDL' ? 'it changes structure' : 'it changes rows'}.`;
      }
    }));
  };

  /* 3. A query travelling through MySQL's layers */
  W['mysql-layers'] = (el) => {
    const L = [['Client', 'Workbench, the mysql command line, or your app sends the SQL text'], ['Connection layer', 'Checks user, password and host, then gives the session a thread'], ['Parser', 'Checks grammar (error 1064 lives here) and builds a parse tree'], ['Optimizer', 'Picks the cheapest plan: which index, which join order (see EXPLAIN)'], ['Executor', 'Runs the plan and asks the storage engine for rows'], ['Storage engine (InnoDB)', 'Reads pages from the buffer pool in RAM, or from disk, with row locks'], ['Disk', '.ibd data files, redo log and undo log']];
    el.innerHTML = `<h4>Follow one query down and back up</h4><div class="row" style="margin-bottom:10px"><button class="btn primary small go">Send SELECT * FROM employees;</button><span class="muted st" aria-live="polite"></span></div><div class="layers">${L.map(([a, b]) => `<div class="layer"><b>${a}</b><span>${b}</span></div>`).join('')}</div>`;
    const ls = $$('.layer', el), st = $('.st', el);
    let t = null;
    $('.go', el).addEventListener('click', () => {
      clearInterval(t);
      const path = [...ls.keys(), ...[...ls.keys()].reverse().slice(1)];
      let i = 0;
      t = setInterval(() => {
        ls.forEach((x) => x.classList.remove('on'));
        if (i >= path.length) { clearInterval(t); st.textContent = 'Result rows are back at the client.'; return; }
        ls[path[i]].classList.add('on');
        st.textContent = i < ls.length ? 'Going down...' : 'Rows coming back up...';
        i++;
      }, 650);
    });
  };

  /* 4. Three-valued logic */
  W['null-logic'] = (el) => {
    const V = ['TRUE', 'FALSE', 'NULL'];
    const and = (a, b) => (a === 'FALSE' || b === 'FALSE' ? 'FALSE' : a === 'NULL' || b === 'NULL' ? 'NULL' : 'TRUE');
    const or = (a, b) => (a === 'TRUE' || b === 'TRUE' ? 'TRUE' : a === 'NULL' || b === 'NULL' ? 'NULL' : 'FALSE');
    const cls = (v) => (v === 'TRUE' ? 'T' : v === 'FALSE' ? 'F' : 'U');
    const table = (f, name) => `<table class="truth"><tr><th>${name}</th>${V.map((v) => `<th>${v}</th>`).join('')}</tr>${V.map((a) => `<tr><th>${a}</th>${V.map((b) => { const r = f(a, b); return `<td class="${cls(r)}">${r}</td>`; }).join('')}</tr>`).join('')}</table>`;
    el.innerHTML = `<h4>TRUE, FALSE and UNKNOWN (NULL)</h4><p class="muted">WHERE keeps a row only when the condition is TRUE. UNKNOWN is thrown away, just like FALSE.</p>
      <div class="row" style="align-items:flex-start;gap:18px">${table(and, 'AND')}${table(or, 'OR')}<table class="truth"><tr><th>x</th><th>NOT x</th></tr>${V.map((v) => { const r = v === 'TRUE' ? 'FALSE' : v === 'FALSE' ? 'TRUE' : 'NULL'; return `<tr><th>${v}</th><td class="${cls(r)}">${r}</td></tr>`; }).join('')}</table></div>
      <div class="row" style="margin-top:14px"><span>Try:</span><select class="a">${['5', 'NULL'].map((x) => `<option>${x}</option>`).join('')}</select><select class="op"><option>=</option><option>&lt;&gt;</option><option>IS</option><option>IS NOT</option></select><select class="b"><option>NULL</option><option>5</option></select><button class="btn small primary run">Ask the database</button></div><div class="ans" aria-live="polite" style="margin-top:8px"></div>`;
    const s = fresh('select_db');
    $('.run', el).addEventListener('click', () => {
      const a = $('.a', el).value, op = $('.op', el).value.replace('&lt;&gt;', '<>'), b = $('.b', el).value;
      if (/IS/.test(op) && b !== 'NULL') { say($('.ans', el), '<p class="muted">IS / IS NOT only work with NULL (or TRUE/FALSE). Pick NULL on the right.</p>'); return; }
      const sql = `SELECT ${a} ${op} ${b} AS answer;`;
      const v = rowsOf(s.run(sql)).rows[0][0];
      const word = v == null ? 'NULL' : v ? 'TRUE (1)' : 'FALSE (0)';
      say($('.ans', el), code(sql) + `<p>Answer: <b class="${v == null ? 'pill amber' : v ? 'pill mint' : 'pill rose'}">${word}</b> ${v == null ? 'Unknown, so a WHERE would drop this row.' : ''}</p>`);
    });
  };

  /* 5. Foreign keys protect the link between tables */
  W['fk-demo'] = (el) => {
    let s;
    const acts = [
      ['Order for customer 2', "INSERT INTO orders (customer_id, order_date, amount) VALUES (2, '2026-11-01', 999.00);"],
      ['Order for customer 99', "INSERT INTO orders (customer_id, order_date, amount) VALUES (99, '2026-11-01', 500.00);"],
      ['Delete customer 1 (CASCADE)', 'DELETE FROM customers WHERE customer_id = 1;'],
      ['Order with amount 0', "INSERT INTO orders (customer_id, order_date, amount) VALUES (3, '2026-11-01', 0);"],
    ];
    el.innerHTML = `<h4>Parent and child: customers and orders</h4><div class="row" style="margin-bottom:10px">${acts.map((a, i) => `<button class="btn small" data-i="${i}">${a[0]}</button>`).join('')}<button class="btn small ghost reset">Reset</button></div><div class="sql"></div><div class="row" style="align-items:flex-start;gap:14px"><div class="c" style="flex:1;min-width:240px"></div><div class="o" style="flex:1.4;min-width:260px"></div></div>`;
    let lastIds = [];
    const draw = (hi) => {
      const c = rowsOf(s.run('SELECT customer_id, customer_name FROM customers;'));
      const o = rowsOf(s.run('SELECT order_id, customer_id, amount FROM orders;'));
      const now = o.rows.map((r) => r[0]);
      say($('.c', el), '<b>customers (parent)</b>' + mini(c));
      say($('.o', el), '<b>orders (child)</b>' + mini(o, (r) => (hi && !lastIds.includes(r[0]) ? 'new' : '')));
      lastIds = now;
    };
    const reset = () => { s = fresh('company_db'); lastIds = []; draw(); say($('.sql', el), ''); };
    reset();
    $('.reset', el).addEventListener('click', reset);
    $$('[data-i]', el).forEach((b) => b.addEventListener('click', () => {
      const sql = acts[+b.dataset.i][1];
      const before = rowsOf(s.run('SELECT COUNT(*) FROM orders;')).rows[0][0];
      const e = errOf(s.run(sql));
      const after = rowsOf(s.run('SELECT COUNT(*) FROM orders;')).rows[0][0];
      say($('.sql', el), code(sql) + (e ? `<div class="res err"><div class="code">${esc(e.label)}</div></div>` : `<div class="res ok">Done.${after < before ? ` ON DELETE CASCADE also removed ${before - after} order${before - after === 1 ? '' : 's'} of that customer.` : ''}</div>`));
      draw(true);
    }));
  };

  /* 6. Safe update mode */
  W['safe-update'] = (el) => {
    const st = [['No WHERE at all', 'UPDATE employees SET salary = salary * 1.10;'], ['WHERE on the primary key', 'UPDATE employees SET salary = salary * 1.10 WHERE emp_id = 5;'], ['WHERE on a plain column', 'UPDATE employees SET salary = salary * 1.10 WHERE first_name = \'Asha\';'], ['Plain column + LIMIT', 'UPDATE employees SET salary = salary * 1.10 WHERE first_name = \'Asha\' LIMIT 1;']];
    el.innerHTML = `<h4>Will MySQL let it run?</h4><div class="row"><label class="row" style="gap:6px"><input type="checkbox" class="safe" checked> SQL_SAFE_UPDATES = 1</label></div><div class="row" style="margin:10px 0">${st.map((x, i) => `<button class="btn small" data-i="${i}">${x[0]}</button>`).join('')}</div><div class="out" aria-live="polite"></div>`;
    $$('[data-i]', el).forEach((b) => b.addEventListener('click', () => {
      const s = fresh('company_db');
      const safe = $('.safe', el).checked ? 1 : 0;
      const sql = st[+b.dataset.i][1];
      const res = s.run(`SET SQL_SAFE_UPDATES = ${safe}; ${sql}`, { continueOnError: true });
      const e = errOf(res), ok = res.results.filter((x) => x.type === 'ok').pop();
      say($('.out', el), code(sql) + (e ? `<div class="res err"><div class="code">${esc(e.label)}</div><div class="hint">Blocked. Safe mode needs a WHERE on a key column, or a LIMIT.</div></div>` : `<div class="res ok">${esc(ok.text)}${ok.note ? ' ' + esc(ok.note) : ''}${safe ? '' : ' <b>Safe mode was off, so nothing stopped it.</b>'}</div>`));
    }));
  };

  /* 7. Transaction timeline with a savepoint */
  W['tx-timeline'] = (el, o) => {
    const all = [['START TRANSACTION', 'START TRANSACTION;'], ['Anu pays 2000', 'UPDATE accounts SET balance = balance - 2000 WHERE acc_id = 1;'], ['SAVEPOINT s1', 'SAVEPOINT s1;'], ['Ravi pays 3000', 'UPDATE accounts SET balance = balance - 3000 WHERE acc_id = 2;'], ['ROLLBACK TO s1', 'ROLLBACK TO SAVEPOINT s1;'], ['COMMIT', 'COMMIT;'], ['ROLLBACK', 'ROLLBACK;']];
    const steps = o && o.basic ? all.filter((x) => !/SAVEPOINT|ROLLBACK TO/.test(x[1])) : all;
    let s;
    el.innerHTML = `<h4>Play with a transaction</h4><p class="muted">Press the buttons in any order. Watch the balances and the log.</p><div class="row" style="margin-bottom:10px">${steps.map((x, i) => `<button class="btn small${i === 0 ? ' primary' : ''}" data-i="${i}">${x[0]}</button>`).join('')}<button class="btn small ghost reset">Reset</button></div><div class="row" style="align-items:flex-start"><div class="t" style="flex:1;min-width:220px"></div><div style="flex:1;min-width:240px"><div class="state"></div><div class="log" aria-live="polite"></div></div></div>`;
    const log = $('.log', el);
    const draw = () => {
      say($('.t', el), mini(rowsOf(s.run('SELECT * FROM accounts;'))));
      const inTx = s.entry('day9_db').inTx;
      say($('.state', el), inTx ? '<span class="pill amber">Inside a transaction: changes are not saved yet</span>' : '<span class="pill mint">Autocommit: every change is saved at once</span>');
    };
    const reset = () => { s = fresh('day9_db'); log.innerHTML = '<div class="muted">-- log</div>'; draw(); };
    reset();
    $('.reset', el).addEventListener('click', reset);
    $$('[data-i]', el).forEach((b) => b.addEventListener('click', () => {
      const sql = steps[+b.dataset.i][1];
      const e = errOf(s.run(sql));
      log.innerHTML += `<div class="${e ? 'e' : /COMMIT/.test(sql) ? 'g' : /ROLLBACK/.test(sql) ? 'a' : ''}">${esc(sql)}${e ? '  -> ' + esc(e.label) : ''}</div>`;
      log.scrollTop = log.scrollHeight;
      draw();
    }));
  };

  /* 8. AND before OR */
  W['and-or'] = (el) => {
    const s = fresh('select_db');
    const all = rowsOf(s.run('SELECT emp_id, emp_name, department, salary, city FROM employees;'));
    const qs = [['No brackets', "salary > 50000 OR city = 'Chennai' AND department = 'IT'"], ['What MySQL actually does', "salary > 50000 OR (city = 'Chennai' AND department = 'IT')"], ['Brackets you probably meant', "(salary > 50000 OR city = 'Chennai') AND department = 'IT'"]];
    el.innerHTML = `<h4>Same words, different brackets</h4><div class="row" style="margin-bottom:10px">${qs.map((q, i) => `<button class="chip${i === 0 ? ' on' : ''}" data-i="${i}">${q[0]}</button>`).join('')}</div><div class="wq"></div><div class="t"></div>`;
    const show = (i) => {
      $$('.chip', el).forEach((c, j) => c.classList.toggle('on', i === j));
      const sql = `SELECT emp_name FROM employees\nWHERE ${qs[i][1]};`;
      const ids = rowsOf(s.run(`SELECT emp_id FROM employees WHERE ${qs[i][1]};`)).rows.map((r) => r[0]);
      say($('.wq', el), code(sql) + `<p><b>${ids.length} rows.</b> Highlighted rows are returned.</p>`);
      say($('.t', el), mini(all, (r) => (ids.includes(r[0]) ? 'hi' : 'gone')));
    };
    $$('.chip', el).forEach((c) => c.addEventListener('click', () => show(+c.dataset.i)));
    show(0);
  };

  /* 9. LIKE pattern tester */
  W['like-tester'] = (el) => {
    const s = fresh('select_db');
    const names = rowsOf(s.run('SELECT emp_name FROM employees;')).rows.map((r) => r[0]);
    el.innerHTML = `<h4>LIKE pattern tester</h4><div class="row"><code>WHERE emp_name LIKE '</code><input type="text" class="p" value="A%" maxlength="30" aria-label="LIKE pattern" style="width:140px"><code>'</code><span class="row">${['A%', '%a', '%an%', '_r%', '____', '%i_a'].map((p) => `<button class="chip" data-p="${p}">${p}</button>`).join('')}</span></div><div class="names row" style="margin-top:12px"></div><p class="muted cnt" aria-live="polite"></p>`;
    const inp = $('.p', el);
    const run = () => {
      const p = inp.value.replace(/'/g, "''");
      const res = s.run(`SELECT emp_name FROM employees WHERE emp_name LIKE '${p}';`);
      const hit = rowsOf(res).rows.map((r) => r[0]);
      say($('.names', el), names.map((n) => `<span class="chip ${hit.includes(n) ? 'good' : ''}" style="${hit.includes(n) ? '' : 'opacity:.45'}">${esc(n)}</span>`).join(''));
      $('.cnt', el).textContent = `${hit.length} of ${names.length} names match. % = any number of characters, _ = exactly one.`;
    };
    inp.addEventListener('input', run);
    $$('[data-p]', el).forEach((c) => c.addEventListener('click', () => { inp.value = c.dataset.p; run(); }));
    run();
  };

  /* 10. Tiny SQL injection login */
  W['sqli-mini'] = (el) => {
    const s = fresh('select_db');
    s.run("CREATE TABLE app_users (username VARCHAR(20), password VARCHAR(20), role VARCHAR(10)); INSERT INTO app_users VALUES ('admin','S3cret!2026','admin'),('asha','sunflower','user'),('ravi','ravi@123','user');");
    el.innerHTML = `<h4>A login form that glues text into SQL</h4><p class="muted">A practice table inside your browser. Nothing leaves this page.</p>
      <div class="webform" style="max-width:420px"><label>Username <input type="text" class="u" value="asha" autocomplete="off"></label><label>Password <input type="text" class="pw" value="wrong" autocomplete="off"></label>
      <div class="row"><button class="btn primary small go">Log in</button><label class="inline"><input type="checkbox" class="param"> Use a parameterised query</label></div></div>
      <div class="row" style="margin:10px 0"><span class="muted">Try as password:</span><button class="chip" data-v="x' OR '1'='1">x' OR '1'='1</button><span class="muted">or as username:</span><button class="chip" data-u="admin'-- ">admin'-- </button></div><div class="out" aria-live="polite"></div>`;
    const go = () => {
      const u = $('.u', el).value, p = $('.pw', el).value, param = $('.param', el).checked;
      const q = (x) => x.replace(/'/g, "''");
      const shown = param ? "SELECT username, role FROM app_users\nWHERE username = ? AND password = ?;" : `SELECT username, role FROM app_users\nWHERE username = '${u}' AND password = '${p}';`;
      const real = param ? `SELECT username, role FROM app_users WHERE username = '${q(u)}' AND password = '${q(p)}';` : shown;
      const res = s.run(real);
      const e = errOf(res), r = rowsOf(res);
      say($('.out', el), `<div class="querybox ${param ? 'param' : 'inj'}">${code(shown)}${param ? `<p class="muted">Values sent separately: ${esc(JSON.stringify([u, p]))}. They are only ever data.</p>` : ''}</div>` +
        (e ? `<div class="res err"><div class="code">${esc(e.label)}</div><div class="hint">A broken quote leaks a database error. Real apps should hide these.</div></div>`
          : r.rows.length ? `<div class="res ${param ? 'ok' : 'err'}"><b>Logged in as ${esc(r.rows[0][0])} (${esc(r.rows[0][1])}).</b> ${r.rows.length > 1 ? `The query returned ${r.rows.length} users and the app took the first one.` : ''}</div>`
            : '<div class="res ok">Login failed: no matching user.</div>'));
    };
    $('.go', el).addEventListener('click', go);
    $$('[data-v]', el).forEach((c) => c.addEventListener('click', () => { $('.pw', el).value = c.dataset.v; go(); }));
    $$('[data-u]', el).forEach((c) => c.addEventListener('click', () => { $('.u', el).value = c.dataset.u; $('.pw', el).value = 'anything'; go(); }));
    $('.param', el).addEventListener('change', go);
  };

  /* 11. GROUP BY buckets */
  W['group-viz'] = (el) => {
    const s = fresh('agg_db');
    const people = rowsOf(s.run('SELECT name, department, city, salary, bonus FROM employees_day5;')).rows;
    el.innerHTML = `<h4>Watch the buckets form</h4><div class="row"><span>GROUP BY</span><select class="g"><option>department</option><option>city</option></select><span>show</span><select class="f"><option>COUNT(*)</option><option>COUNT(bonus)</option><option>SUM(salary)</option><option>AVG(salary)</option><option>MAX(salary)</option><option>MIN(salary)</option></select></div><div class="sorter bk" style="margin-top:12px"></div><div class="wq" style="margin-top:10px"></div>`;
    const draw = () => {
      const g = $('.g', el).value, f = $('.f', el).value, gi = g === 'department' ? 1 : 2;
      const sql = `SELECT ${g}, ${f} AS result\nFROM employees_day5\nGROUP BY ${g};`;
      const res = rowsOf(s.run(sql));
      const val = Object.fromEntries(res.rows.map((r) => [r[0], r[1]]));
      say($('.bk', el), res.rows.map((r) => `<div class="bucket"><b>${esc(r[0])}</b>${people.filter((p) => p[gi] === r[0]).map((p) => `<span class="chip" title="salary ${p[3]}, bonus ${p[4] == null ? 'NULL' : p[4]}">${esc(p[0])}${f === 'COUNT(bonus)' && p[4] == null ? ' (NULL)' : ''}</span>`).join('')}<div style="margin-top:6px;font:700 .9rem var(--f-code);color:var(--mint)">${esc(f)} = ${cell(val[r[0]])}</div></div>`).join(''));
      say($('.wq', el), code(sql) + (f === 'COUNT(bonus)' ? '<p class="muted">COUNT(column) skips NULLs. COUNT(*) counts every row.</p>' : ''));
    };
    $('.g', el).addEventListener('change', draw); $('.f', el).addEventListener('change', draw);
    draw();
  };

  /* 12. Writing order vs execution order */
  W['exec-order'] = (el) => {
    const parts = [['FROM', 'FROM employees_day5', 'Load the table'], ['WHERE', 'WHERE salary > 36000', 'Drop single rows'], ['GROUP BY', 'GROUP BY department', 'Make buckets'], ['HAVING', 'HAVING COUNT(*) >= 2', 'Drop whole buckets'], ['SELECT', 'SELECT department, AVG(salary) AS avg_sal', 'Pick columns, make aliases'], ['ORDER BY', 'ORDER BY avg_sal DESC', 'Sort (aliases work here)'], ['LIMIT', 'LIMIT 3', 'Keep the first rows']];
    const written = [4, 0, 1, 2, 3, 5, 6];
    el.innerHTML = `<h4>You write it in one order, MySQL runs it in another</h4><div class="row" style="margin-bottom:10px"><button class="btn primary small nextstep">Next step</button><button class="btn small ghost reset">Start again</button><span class="muted st" aria-live="polite"></span></div><pre class="code src"></pre><div class="flow" style="margin-top:10px">${parts.map((p, i) => `<div class="stepbox"><b>${i + 1}. ${p[0]}</b><small>${p[2]}</small></div>`).join('')}</div><div class="wr" style="margin-top:10px"></div>`;
    const s = fresh('agg_db');
    let i = -1;
    const draw = () => {
      $$('.stepbox', el).forEach((b, j) => { b.classList.toggle('on', j === i); b.classList.toggle('past', j < i); });
      $('.src', el).innerHTML = written.map((w) => `<span style="${w === i ? 'background:var(--amber-soft);outline:1px solid var(--amber);border-radius:4px' : w < i ? 'opacity:.55' : ''}">${app().highlight(parts[w][1])}</span>`).join('\n');
      $('.st', el).textContent = i < 0 ? 'Press Next step.' : `Step ${i + 1}: ${parts[i][0]}. ${parts[i][2]}.`;
      if (i === parts.length - 1) say($('.wr', el), mini(rowsOf(s.run(written.map((w) => parts[w][1]).join(' ') + ';'))));
      else say($('.wr', el), '');
    };
    $('.nextstep', el).addEventListener('click', () => { i = Math.min(i + 1, parts.length - 1); draw(); });
    $('.reset', el).addEventListener('click', () => { i = -1; draw(); });
    draw();
  };

  /* 13. Join explorer with a Venn diagram */
  W['join-explorer'] = (el) => {
    const s = fresh('join_db');
    const J = {
      INNER: ['Only matching rows', 'SELECT e.name, d.dept_name\nFROM employees e\nINNER JOIN departments d ON e.dept_id = d.dept_id;', [0, 1, 0]],
      LEFT: ['Every employee, NULL where no department', 'SELECT e.name, d.dept_name\nFROM employees e\nLEFT JOIN departments d ON e.dept_id = d.dept_id;', [1, 1, 0]],
      RIGHT: ['Every department, NULL where no employee', 'SELECT e.name, d.dept_name\nFROM employees e\nRIGHT JOIN departments d ON e.dept_id = d.dept_id;', [0, 1, 1]],
      'FULL (UNION)': ['MySQL has no FULL OUTER JOIN, so LEFT UNION RIGHT', 'SELECT e.name, d.dept_name\nFROM employees e LEFT JOIN departments d ON e.dept_id = d.dept_id\nUNION\nSELECT e.name, d.dept_name\nFROM employees e RIGHT JOIN departments d ON e.dept_id = d.dept_id;', [1, 1, 1]],
      'LEFT only': ['Employees with no department (anti-join)', 'SELECT e.name\nFROM employees e\nLEFT JOIN departments d ON e.dept_id = d.dept_id\nWHERE d.dept_id IS NULL;', [1, 0, 0]],
      CROSS: ['Every employee with every department: 8 x 5', 'SELECT e.name, d.dept_name\nFROM employees e\nCROSS JOIN departments d;', 'x'],
    };
    el.innerHTML = `<h4>Join explorer</h4><div class="row" style="margin-bottom:12px">${Object.keys(J).map((k, i) => `<button class="chip${i === 0 ? ' on' : ''}" data-k="${k}">${k}</button>`).join('')}</div>
      <div class="venn"><div><svg viewBox="0 0 220 150" role="img" aria-label="Venn diagram of the join"><defs><clipPath id="vjL"><circle cx="80" cy="75" r="58"/></clipPath><clipPath id="vjR"><circle cx="140" cy="75" r="58"/></clipPath><pattern id="vjX" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="8" fill="var(--amber)"/></pattern></defs>
      <circle class="vl" cx="80" cy="75" r="58"/><circle class="vr" cx="140" cy="75" r="58"/><circle class="vm" cx="140" cy="75" r="58" clip-path="url(#vjL)"/><circle cx="80" cy="75" r="58" fill="none"/><circle cx="140" cy="75" r="58" fill="none"/>
      <text x="26" y="80" font-size="11" fill="var(--ink)">employees</text><text x="152" y="80" font-size="11" fill="var(--ink)">depts</text></svg><p class="muted d" style="margin:6px 0 0"></p></div><div style="min-width:0"><div class="wq"></div><div class="wr"></div></div></div>`;
    const off = 'var(--bg2)', on = 'var(--amber)';
    const show = (k) => {
      $$('.chip', el).forEach((c) => c.classList.toggle('on', c.dataset.k === k));
      const [d, sql, f] = J[k];
      const fills = f === 'x' ? ['url(#vjX)', 'url(#vjX)', 'url(#vjX)'] : f.map((x) => (x ? on : off));
      $('circle.vl', el).setAttribute('fill', fills[0]); $('circle.vr', el).setAttribute('fill', fills[2]); $('circle.vm', el).setAttribute('fill', fills[1]);
      $('.d', el).textContent = d;
      const r = rowsOf(s.run(sql));
      say($('.wq', el), code(sql));
      const box = document.createElement('div'); app().renderResults({ results: [r] }, box, { max: 12 }); $('.wr', el).replaceChildren(box);
    };
    $$('.chip', el).forEach((c) => c.addEventListener('click', () => show(c.dataset.k)));
    show('INNER');
  };

  /* 14. Subquery, step by step */
  W['subquery-steps'] = (el) => {
    const s = fresh('subquery_db');
    const avg = rowsOf(s.run('SELECT AVG(salary) FROM employees;')).rows[0][0];
    const steps = [
      ['The full query', 'SELECT emp_name, salary FROM employees\nWHERE salary > (SELECT AVG(salary) FROM employees);', 'The inner query in brackets runs first.'],
      ['1. Inner query alone', 'SELECT AVG(salary) FROM employees;', `It returns one value: ${avg}.`],
      ['2. Swap in the value', `SELECT emp_name, salary FROM employees\nWHERE salary > ${avg};`, 'MySQL now runs a plain query with that number.'],
    ];
    el.innerHTML = `<h4>How a subquery runs</h4><div class="row" style="margin-bottom:10px">${steps.map((x, i) => `<button class="chip${i === 0 ? ' on' : ''}" data-i="${i}">${x[0]}</button>`).join('')}</div><div class="o"></div>`;
    const show = (i) => {
      $$('.chip', el).forEach((c, j) => c.classList.toggle('on', i === j));
      const r = rowsOf(s.run(steps[i][1]));
      say($('.o', el), code(steps[i][1]) + `<p>${steps[i][2]}</p>` + mini(r));
    };
    $$('.chip', el).forEach((c) => c.addEventListener('click', () => show(+c.dataset.i)));
    show(0);
  };

  /* 15. NOT IN with a NULL */
  W['notin-trap'] = (el) => {
    let s;
    const q = 'SELECT dept_name FROM departments\nWHERE dept_id NOT IN (SELECT dept_id FROM employees);';
    const fix = 'SELECT d.dept_name FROM departments d\nWHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id);';
    el.innerHTML = `<h4>Departments with no staff</h4><div class="row" style="margin-bottom:10px"><button class="btn small run1">Run NOT IN</button><button class="btn small primary addnull">Add employee with dept_id NULL</button><button class="btn small mint fix">Run the NOT EXISTS fix</button><button class="btn small ghost reset">Reset</button></div><div class="state"></div><div class="o" aria-live="polite"></div>`;
    const st = () => { const n = rowsOf(s.run('SELECT COUNT(*) FROM employees WHERE dept_id IS NULL;')).rows[0][0]; say($('.state', el), n ? '<span class="pill rose">The subquery now returns a NULL</span>' : '<span class="pill mint">No NULL dept_id yet</span>'); };
    const run = (sql, note) => { const r = rowsOf(s.run(sql)); say($('.o', el), code(sql) + mini(r) + `<p>${note(r.rows.length)}</p>`); };
    const reset = () => { s = fresh('subquery_db'); st(); say($('.o', el), ''); };
    reset();
    $('.reset', el).addEventListener('click', reset);
    $('.run1', el).addEventListener('click', () => run(q, (n) => (n ? `${n} departments: correct.` : '<b>Zero rows!</b> "40 NOT IN (10, 20, NULL)" means 40&lt;&gt;10 AND 40&lt;&gt;20 AND 40&lt;&gt;NULL. The last part is UNKNOWN, so the whole thing is never TRUE.')));
    $('.fix', el).addEventListener('click', () => run(fix, (n) => `${n} departments. NOT EXISTS is not fooled by NULLs.`));
    $('.addnull', el).addEventListener('click', () => { if (!rowsOf(s.run('SELECT COUNT(*) FROM employees WHERE emp_id = 9;')).rows[0][0]) s.run("INSERT INTO employees VALUES (9, 'Nobody', 30000, NULL, NULL);"); st(); App_toast('Added Nobody (dept_id NULL). Now run NOT IN again.'); });
  };
  const App_toast = (m) => app().toast(m);

  /* 16. Index vs full scan (illustration) */
  W['index-race'] = (el) => {
    el.innerHTML = `<h4>Finding user77777 in 100,000 rows</h4><p class="muted">An illustration of the work done, not a speed test of your laptop.</p><div class="row" style="margin-bottom:12px"><button class="btn primary small go">Start the race</button></div>
      <div class="race"><div class="lane"><span>No index</span><div class="track"><i class="a" style="background:var(--rose)"></i></div><span class="na">0 rows</span></div><div class="lane"><span>idx_name</span><div class="track"><i class="b" style="background:var(--mint)"></i></div><span class="nb">0 pages</span></div></div><p class="out muted" aria-live="polite" style="margin-top:10px"></p>`;
    let t;
    $('.go', el).addEventListener('click', () => {
      cancelAnimationFrame(t);
      const start = performance.now();
      const tick = (now) => {
        const k = Math.min(1, (now - start) / 3000);
        $('.a', el).style.width = k * 100 + '%';
        $('.na', el).textContent = Math.round(k * 100000).toLocaleString() + ' rows';
        const kb = Math.min(1, (now - start) / 250);
        $('.b', el).style.width = kb * 100 + '%';
        $('.nb', el).textContent = Math.max(1, Math.round(kb * 3)) + ' pages';
        if (k < 1) t = requestAnimationFrame(tick);
        else $('.out', el).textContent = 'Full scan (type ALL) checked every row. The B-tree index (type ref) walked about 3 levels of pages and found the one row. That is why EXPLAIN rows drops from 100000 to 1.';
      };
      t = requestAnimationFrame(tick);
    });
  };

  /* 17. Bank transfer: with and without a transaction */
  W['bank-transfer'] = (el) => {
    let s;
    el.innerHTML = `<h4>Move money from Anu to Ravi</h4><div class="acct"><div class="ac">Anu<b class="b1"></b></div><div class="arrow">&rarr;</div><div class="ac">Ravi<b class="b2"></b></div></div>
      <div class="row" style="margin:12px 0"><label>Amount <input type="text" inputmode="numeric" class="amt" value="3000" style="width:100px"></label><button class="btn primary small tx">Transfer in a transaction</button><button class="btn small crash">No transaction, crash halfway</button><button class="btn small ghost reset">Reset</button></div><p class="tot muted"></p><div class="log" aria-live="polite"></div>`;
    const log = $('.log', el);
    const L = (cls, t) => { log.innerHTML += `<div class="${cls}">${esc(t)}</div>`; log.scrollTop = log.scrollHeight; };
    const draw = () => {
      const r = rowsOf(s.run('SELECT balance FROM accounts ORDER BY acc_id;')).rows;
      $('.b1', el).textContent = Number(r[0][0]).toLocaleString('en-IN');
      $('.b2', el).textContent = Number(r[1][0]).toLocaleString('en-IN');
      const tot = Number(r[0][0]) + Number(r[1][0]);
      $('.tot', el).innerHTML = `Total money in the bank: <b>${tot.toLocaleString('en-IN')}</b> ${tot === 15000 ? '<span class="pill mint">consistent</span>' : '<span class="pill rose">money vanished</span>'}`;
    };
    const reset = () => { s = fresh('day9_db'); log.innerHTML = '<div class="muted">-- log</div>'; draw(); };
    reset();
    const amt = () => { const n = Math.floor(Number($('.amt', el).value)); return n > 0 && n < 1e9 ? n : null; };
    $('.reset', el).addEventListener('click', reset);
    $('.tx', el).addEventListener('click', () => {
      const a = amt(); if (!a) { L('e', 'Type a positive whole number.'); return; }
      L('', 'START TRANSACTION;'); s.run('START TRANSACTION;');
      const e1 = errOf(s.run(`UPDATE accounts SET balance = balance - ${a} WHERE acc_id = 1;`));
      L(e1 ? 'e' : '', `UPDATE ... balance - ${a} WHERE acc_id = 1;${e1 ? '  -> ' + e1.label : ''}`);
      if (e1) { s.run('ROLLBACK;'); L('a', 'ROLLBACK;  -- nothing changed, the CHECK stopped an overdraft'); draw(); return; }
      s.run(`UPDATE accounts SET balance = balance + ${a} WHERE acc_id = 2;`); L('', `UPDATE ... balance + ${a} WHERE acc_id = 2;`);
      s.run('COMMIT;'); L('g', 'COMMIT;  -- both changes saved together'); draw();
    });
    $('.crash', el).addEventListener('click', () => {
      const a = amt(); if (!a) { L('e', 'Type a positive whole number.'); return; }
      const e1 = errOf(s.run(`UPDATE accounts SET balance = balance - ${a} WHERE acc_id = 1;`));
      L(e1 ? 'e' : '', `UPDATE ... balance - ${a} WHERE acc_id = 1;  -- autocommit saves it at once${e1 ? '  -> ' + e1.label : ''}`);
      if (!e1) L('e', '*** server crashed before the second UPDATE ***');
      draw();
    });
  };

  QC.widgets = {
    mount(root) {
      root.querySelectorAll('.widget[data-widget]').forEach((el) => {
        if (el.dataset.ready) return;
        el.dataset.ready = '1';
        const f = W[el.dataset.widget];
        if (!f) { el.remove(); return; }
        let o = {};
        try { o = el.dataset.opts ? JSON.parse(el.dataset.opts) : {}; } catch (e) { o = {}; }
        try { f(el, o); } catch (e) { console.error('widget', el.dataset.widget, e); el.innerHTML = '<p class="muted">This interactive part could not load.</p>'; }
      });
    },
    list: Object.keys(W),
  };
})();
