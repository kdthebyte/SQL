/* QueryCraft exercise checker.
   Every check runs on FRESH copies of the lab database, so your own playground data never changes the verdict. */
(function () {
  const QC = (window.QC = window.QC || {});

  /* Build every lab database once and keep its bytes. */
  QC.buildDatasets = function (SQL) {
    const out = {};
    for (const name of QC.DATASET_ORDER) {
      const s = new QC.Session(SQL, {});
      s.createDb(name);
      s.use(name);
      const r = s.run(QC.DATASETS[name].sql, { continueOnError: true });
      const bad = r.results.find((x) => x.type === 'error');
      if (bad) console.warn('dataset', name, bad.label);
      out[name] = s.exportDb(name);
      s.dropDb(name);
    }
    return out;
  };

  const norm = (v) => {
    if (v == null) return null;
    if (typeof v === 'number') return Math.round(v * 100) / 100;
    if (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v.trim())) return Math.round(parseFloat(v) * 100) / 100;
    if (v instanceof Uint8Array) return '[blob]';
    return String(v).trim().toLowerCase();
  };
  const key = (row) => JSON.stringify(row.map(norm));

  function compareRows(mine, want, opts = {}) {
    const pick = (r) => (opts.cols ? opts.cols.map((i) => r[i]) : r);
    if (!mine) return { ok: false, msg: 'Your code did not return any rows. The last statement should be a query that shows a result (SELECT, SHOW, CALL...).' };
    const mc = mine.columns.length, wc = want.columns.length;
    if (!opts.cols && mc !== wc) return { ok: false, msg: `Your result has ${mc} column${mc === 1 ? '' : 's'}; the expected result has ${wc} (${want.columns.join(', ')}).` };
    if (opts.names) {
      const a = mine.columns.map((c) => String(c).toLowerCase()), b = want.columns.map((c) => String(c).toLowerCase());
      if (a.join('|') !== b.join('|')) return { ok: false, msg: `The column names should be: ${want.columns.join(', ')}. Yours are: ${mine.columns.join(', ')}. (Check your AS aliases.)` };
    }
    const A = mine.rows.map((r) => key(pick(r))), B = want.rows.map((r) => key(pick(r)));
    if (A.length !== B.length) return { ok: false, msg: `Your result has ${A.length} row${A.length === 1 ? '' : 's'}; the expected result has ${B.length}.` };
    const sa = [...A].sort(), sb = [...B].sort();
    const same = sa.every((x, i) => x === sb[i]);
    if (!same) {
      const missing = sb.filter((x) => !sa.includes(x)).length;
      return { ok: false, msg: `Right number of rows, but ${missing} row${missing === 1 ? ' is' : 's are'} different from the expected result. Compare your values with the task.` };
    }
    if (opts.ordered && !A.every((x, i) => x === B[i])) return { ok: false, msg: 'The rows are right but the order is not. Check your ORDER BY (ASC / DESC).' };
    return { ok: true };
  }

  class Checker {
    constructor(SQL, bytes) { this.SQL = SQL; this.bytes = bytes; }
    fresh(db) {
      const s = new QC.Session(this.SQL, {});
      s.createDb(db, this.bytes[db]);
      s.use(db);
      return s;
    }
    _run(ex, code) {
      const s = this.fresh(ex.db);
      if (ex.setup) s.run(ex.setup, { continueOnError: true });
      const r = s.run(code, { continueOnError: ex.check.type === 'error' });
      return { s, r };
    }
    check(ex, code) {
      const c = ex.check;
      const clean = String(code || '').replace(/--[^\n]*|#[^\n]*/g, (m) => m); // keep comments (mustUse may look for them)
      if (!clean.trim()) return { ok: false, msg: 'Type your SQL first.' };
      for (const [re, msg] of ex.mustUse || []) if (!new RegExp(re, 'i').test(code)) return { ok: false, msg };
      let mine, want;
      try {
        mine = this._run(ex, code);
        want = this._run(ex, ex.solution);
      } catch (e) { return { ok: false, msg: 'The checker crashed: ' + e.message }; }
      const errs = mine.r.results.filter((x) => x.type === 'error');
      if (c.type === 'error') {
        if (errs.some((e) => e.code === c.code)) return { ok: true, msg: `Yes: ERROR ${c.code}. ${errs.find((e) => e.code === c.code).text}` };
        if (errs.length) return { ok: false, msg: `You got ${errs[0].label}, but this task wants error ${c.code}.` };
        return { ok: false, msg: `Your code ran without error ${c.code}. Make the statement break the rule the task describes.` };
      }
      if (errs.length && !c.allowErrors) return { ok: false, msg: errs[0].label, hint: errs[0].hint };
      if (c.type === 'result') {
        const lastRows = (res) => { const rs = res.r.results.filter((x) => x.type === 'rows'); return rs[rs.length - 1]; };
        return compareRows(lastRows(mine), lastRows(want), c);
      }
      if (c.type === 'state') {
        const a = mine.s.run(c.verify, { continueOnError: !!c.continueOnError }).results;
        const b = want.s.run(c.verify, { continueOnError: !!c.continueOnError }).results;
        const ra = a.filter((x) => x.type === 'rows' || x.type === 'error'), rb = b.filter((x) => x.type === 'rows' || x.type === 'error');
        if (ra.length !== rb.length) return { ok: false, msg: 'The tables do not end up the way the task asks. ' + ((ra.find((x) => x.type === 'error') || {}).label || '') };
        for (let i = 0; i < rb.length; i++) {
          if (rb[i].type === 'error' || ra[i].type === 'error') {
            if (ra[i].type !== rb[i].type || ra[i].code !== rb[i].code) return { ok: false, msg: ra[i].type === 'error' ? `When the checker looked at your tables it got ${ra[i].label}` : 'Your table accepts a value that the task says should be rejected. Check your constraints.' };
            continue;
          }
          const cmp = compareRows(ra[i], rb[i], { ordered: true });
          if (!cmp.ok) return { ok: false, msg: 'The data or structure is not what the task asks for. ' + cmp.msg.replace('Your result', 'The checked table') };
        }
        return { ok: true };
      }
      return { ok: false, msg: 'Unknown check type' };
    }
  }
  QC.Checker = Checker;
  QC.compareRows = compareRows;
})();
