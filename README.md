# QueryCraft: learn SQL and MySQL in 9 days

A static learning site for GitHub Pages, written for complete beginners.
A real SQL engine (sql.js, SQLite in WebAssembly) runs in the browser and answers in MySQL style
(MySQL error codes such as 1062, 1452 and 1054, SHOW TABLES, DESCRIBE, procedures, triggers, transactions).

## What is inside
- **9 day lessons**: every example has a Run button, plus 17 interactive explainers (joins, GROUP BY, NULL logic, transactions...)
- **Beginner format**: one idea at a time, in order, and no word is used before it is explained. Parts have a "Picture it" story, "New words", a "Read it line by line" table for new SQL, "What you should see" after each Run, a tap-to-reveal "Quick check" and a "Remember" line. Extra detail sits in closed "Go deeper (optional)" boxes, and each day ends with "Day in a nutshell".
- **51 exercises** that are checked automatically on a fresh copy of the lab database
- **Quiz** at the end of each day, and a **final exam** (25 random questions)
- **Playground** with 9 lab databases; create your own databases too
- **SOC investigation lab** (8 steps, brute force, threat intel, EDR gaps) and a **SQL injection lab** (6 goals, vulnerable vs safe mode)
- **Error decoder**, cheat sheet, interview questions
- **Jargon buster** (`#/glossary`): 208 short forms and tricky words (RDBMS, ACID, DDL, VARCHAR, SIEM...) with the full form, a plain-English meaning and an example. In every lesson, a word with a dotted underline opens its card when tapped. Lessons also have "Short form decoded" and "In plain words" boxes.
- **Works offline**: after one visit the whole site, playground included, keeps working with no internet, and it can be installed as an app
- **Progress** page with backup and restore (download a .json file, restore it on any browser)

## Put it on GitHub Pages
1. On GitHub create a new **public** repository, for example `sql`.
2. Extract `sql-site.zip`. Open the `sql` folder.
3. In the repository click **Add file > Upload files**. Drag in **everything inside** the `sql` folder
   (`index.html`, `sw.js`, `manifest.webmanifest`, `.nojekyll`, `README.md`, `THIRD-PARTY-NOTICES.md` and the folders `css`, `icons`, `js`, `vendor`).
   Check that `js/content/` and `vendor/sql-wasm.wasm` are there.
4. Click **Commit changes**.
5. Go to **Settings > Pages**. Source: **Deploy from a branch**, branch **main**, folder **/ (root)**. Save.
6. Wait 1-2 minutes, then open `https://<your-username>.github.io/sql/` and press **Ctrl+F5**.

### Updating later
Upload only the changed files (or the whole folder if `index.html` or `css` changed), commit, then press Ctrl+F5.
The offline helper always fetches the newest files when you are online, so updates show up as usual.

## Offline mode
**Online site (recommended):** open the GitHub Pages address once with internet. The Playground side panel and the
Progress page then say "Ready for offline". From then on the site opens and works in that browser with no internet:
lessons, playground, exercises, quizzes and labs. To get an app icon: in Chrome or Edge on a computer use the install
icon in the address bar (or the **Install as an app** button on the Progress page); on Android Chrome use menu > Install app
or Add to Home screen; on iPhone Safari use Share > Add to Home Screen.

**Copy on your computer:** unzip the folder and double-click `index.html`. It runs straight from the disk with no internet
(the engine loads from `vendor/sql-wasm-b64.js` because browsers block `.wasm` files on `file://` pages).
Progress there is kept apart from the online site; use the backup file to move it.

How it works: `sw.js` is a service worker. It saves a copy of every file in the browser, uses the network first when
you are online and the saved copy when you are not. Clearing the site's browsing data removes the copy (and your
progress, so download a backup first).

### Good to know
- Double-clicking `index.html` works (see Offline mode), but the app install and service worker only work over https
  or http://localhost. To test those on your computer, run `python -m http.server` in the folder and open http://localhost:8000
- Progress is stored in your browser only (localStorage). Use **Progress > Download backup** to keep it safe.
- Outside (public) IP addresses in the labs are documentation ranges only (192.0.2.x, 198.51.100.x, 203.0.113.x); inside hosts use private 10.x addresses. Practise attacks only on systems you own or are allowed to test.
