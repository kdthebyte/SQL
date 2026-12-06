/* Small helpers used by the lesson files to write HTML quickly and safely. */
(function () {
  const QC = (window.QC = window.QC || {});
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const trim = (s) => String(s).replace(/^\n+|\s+$/g, '');
  QC.h = {
    esc,
    /* runnable SQL: the page adds Run / Copy / Open in playground buttons */
    R: (db, sql, note) => `<div class="runblock"><pre class="run" data-db="${db}">${esc(trim(sql))}</pre>${note ? `<p class="runnote">${note}</p>` : ''}</div>`,
    /* runnable SQL that keeps going after an error (for "break each rule" demos) */
    RC: (db, sql, note) => `<div class="runblock"><pre class="run" data-db="${db}" data-cont="1">${esc(trim(sql))}</pre>${note ? `<p class="runnote">${note}</p>` : ''}</div>`,
    /* code that is not SQL for the browser (terminal commands, other languages) */
    C: (code, label) => `<div class="codeblock">${label ? `<span class="codelabel">${esc(label)}</span>` : ''}<pre class="code">${esc(trim(code))}</pre></div>`,
    /* callout boxes: trick | exam | watch | cyber | note | lab | plain | real (real MySQL vs this site) | see (what you should see) */
    B: (kind, title, html) => `<aside class="box box-${kind}"><div class="box-h"><span class="box-tag">${{ trick: 'Memory trick', exam: 'Exam / interview', watch: 'Watch out', cyber: 'Cyber', note: 'Good to know', lab: 'This site', plain: 'In plain words', real: 'Real MySQL', see: 'What you should see', story: 'Picture it' }[kind] || kind}</span>${title ? `<b>${title}</b>` : ''}</div><div class="box-b">${html}</div></aside>`,
    /* "New words in this part": [[word, meaning], ...] */
    Wd: (rows, title) => `<div class="words"><div class="words-h">${title || 'New words in this part'}</div><dl>${rows.map(([w, m]) => `<div><dt>${w}</dt><dd>${m}</dd></div>`).join('')}</dl></div>`,
    /* read a piece of SQL line by line: [[code line, meaning], ...] */
    L: (rows, title) => `<div class="lbl"><div class="lbl-h">${title || 'Read it line by line'}</div><div class="tablewrap"><table>${rows.map(([c, m]) => `<tr><td><code>${esc(c)}</code></td><td>${m}</td></tr>`).join('')}</table></div></div>`,
    /* optional extra detail, closed until the learner opens it */
    X: (title, html) => `<details class="deeper"><summary><span class="deeper-tag">Go deeper (optional)</span><span class="deeper-t">${title}</span></summary><div class="deeper-b">${html}</div></details>`,
    /* a tiny self-check question with a hidden answer */
    Q: (q, a) => `<details class="qcheck"><summary><span class="qcheck-tag">Quick check</span><span class="qcheck-q">${q}</span></summary><div class="qcheck-a"><b>Answer:</b> ${a}</div></details>`,
    /* one line to remember */
    M: (html) => `<div class="remember"><span class="remember-tag">Remember</span><div>${html}</div></div>`,
    /* a button that puts a lab database back to its starting data */
    RS: (db) => `<button type="button" class="btn small ghost resetdb" data-db="${db}">↺ Reset ${db}</button>`,
    /* numbered steps */
    S: (steps) => `<ol class="steps">${steps.map((s) => `<li>${s}</li>`).join('')}</ol>`,
    /* "what the letters stand for": big letter tiles, the full form, then a plain explanation.
       tiles = [[letter, word, short meaning], ...] */
    D: (ab, full, tiles, html) => `<div class="decode"><div class="decode-h"><span class="decode-tag">Short form decoded</span><b class="decode-ab">${ab}</b><span class="decode-full">${full}</span></div><div class="decode-tiles">${tiles.map(([l, w, m]) => `<div class="tile"><b>${l}</b><span class="w">${w}</span>${m ? `<span class="m">${m}</span>` : ''}</div>`).join('')}</div>${html ? `<div class="decode-b">${html}</div>` : ''}</div>`,
    /* one card per letter or part of a big idea (ACID): [[letter, title, html], ...] */
    G: (cards) => `<div class="pcards">${cards.map(([l, t, html]) => `<div class="pcard"><div class="pcard-h"><b class="big">${l}</b><span>${t}</span></div>${html}</div>`).join('')}</div>`,
    T: (head, rows) => `<div class="tablewrap"><table class="tbl"><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
    W: (name, opts) => `<div class="widget" data-widget="${name}"${opts ? ` data-opts='${esc(JSON.stringify(opts))}'` : ''}></div>`,
    K: (s) => `<code>${esc(s)}</code>`,
  };
  QC.DAYS = [];
  QC.day = (d) => { (d.exercises || []).forEach((e) => { e.db = e.db || d.db; e.day = d.n; }); QC.DAYS[d.n - 1] = d; };
})();
