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
    /* callout boxes: fixed | trick | exam | watch | cyber | note */
    B: (kind, title, html) => `<aside class="box box-${kind}"><div class="box-h"><span class="box-tag">${{ fixed: 'Fixed', trick: 'Trick', exam: 'Exam / interview', watch: 'Watch out', cyber: 'Cyber', note: 'Note', lab: 'Browser lab', plain: 'In plain words' }[kind] || kind}</span>${title ? `<b>${title}</b>` : ''}</div><div class="box-b">${html}</div></aside>`,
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
