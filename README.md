# QueryCraft: learn SQL and MySQL in 9 days

A static learning site for GitHub Pages, built from the "SQL / MySQL Study Material, Days 1-9" notes.
A real SQL engine (sql.js, SQLite in WebAssembly) runs in the browser and answers in MySQL style
(MySQL error codes such as 1062, 1452 and 1054, SHOW TABLES, DESCRIBE, procedures, triggers, transactions).

## What is inside
- **9 day lessons**: every example has a Run button, plus 17 interactive explainers (joins, GROUP BY, NULL logic, transactions...)
- **50 exercises** that are checked automatically on a fresh copy of the lab database
- **Quiz** at the end of each day, and a **final exam** (25 random questions)
- **Playground** with 9 lab databases; create your own databases too
- **SOC investigation lab** (8 steps, brute force, threat intel, EDR gaps) and a **SQL injection lab** (6 goals, vulnerable vs safe mode)
- **Error decoder**, cheat sheet, interview questions
- **Progress** page with backup and restore (download a .json file, restore it on any browser)

## Put it on GitHub Pages
1. On GitHub create a new **public** repository, for example `sql`.
2. Extract `sql-site.zip`. Open the `sql` folder.
3. In the repository click **Add file > Upload files**. Drag in **everything inside** the `sql` folder
   (`index.html`, `.nojekyll`, `README.md`, `THIRD-PARTY-NOTICES.md` and the folders `css`, `js`, `vendor`).
   Check that `js/content/` and `vendor/sql-wasm.wasm` are there.
4. Click **Commit changes**.
5. Go to **Settings > Pages**. Source: **Deploy from a branch**, branch **main**, folder **/ (root)**. Save.
6. Wait 1-2 minutes, then open `https://<your-username>.github.io/sql/` and press **Ctrl+F5**.

### Updating later
Upload only the changed files (or the whole folder if `index.html` or `css` changed), commit, then press Ctrl+F5.

### Notes
- Opening `index.html` by double-clicking (a `file://` address) will not work, because browsers block WebAssembly there.
  To test on your computer, run `python -m http.server` in the folder and open http://localhost:8000
- Progress is stored in your browser only (localStorage). Use **Progress > Download backup** to keep it safe.
- Outside (public) IP addresses in the labs are documentation ranges only (192.0.2.x, 198.51.100.x, 203.0.113.x); inside hosts use private 10.x addresses. Practise attacks only on systems you own or are allowed to test.
