/* Labs, cheat sheet, interview questions and the final exam bank. */
(function () {
  const { R, C, B, T, K } = QC.h;

  /* ------------------------------------------------ SOC investigation mission */
  QC.SOC_MISSION = {
    intro: `<p>It is Friday 20 November 2026. You are the L1 analyst on shift. The SIEM forwarded the morning's authentication events into the <b>soc_lab</b> database. Work through the alerts like a real triage: every step is a query, and the checker tells you when your evidence is right.</p>
<p>Tables: <code>auth_logs</code> (log_id, event_time, username, src_ip, status), <code>ioc_ips</code> (ip, threat), <code>assets</code> (host_id, hostname), <code>edr_agents</code> (agent_id, host_id). IPs come from reserved documentation ranges, so this is all safe practice data.</p>`,
    steps: [
      { id: 'soc1', title: 'Get your bearings', story: 'Before chasing alerts, know the volume. How many events of each status are there?', task: 'Show each <code>status</code> and its number of events.', solution: 'SELECT status, COUNT(*) FROM auth_logs GROUP BY status;', check: { type: 'result' }, hint: 'GROUP BY status', learn: 'Baselines first. 11 failures against 3 successes in one morning is already unusual.' },
      { id: 'soc2', title: 'Brute force', story: 'Alert "Multiple failed logins". Which source IPs failed 5 or more times?', task: 'Show <code>src_ip</code> and the number of FAILED events, only for IPs with 5 or more.', solution: "SELECT src_ip, COUNT(*) FROM auth_logs WHERE status = 'FAILED' GROUP BY src_ip HAVING COUNT(*) >= 5;", check: { type: 'result' }, hint: "WHERE status = 'FAILED' GROUP BY src_ip HAVING COUNT(*) >= 5", learn: 'MITRE ATT&CK T1110.001 (Password Guessing). 203.0.113.10 tried 6 times in 10 seconds: a script, not a person.' },
      { id: 'soc3', title: 'Password spraying', story: 'Brute force hammers one account. Spraying tries one password on many accounts to stay under lockout limits. Which IPs failed against 3 or more different usernames?', task: 'Show <code>src_ip</code> and the number of distinct usernames that failed, for IPs with 3 or more.', solution: "SELECT src_ip, COUNT(DISTINCT username) FROM auth_logs WHERE status = 'FAILED' GROUP BY src_ip HAVING COUNT(DISTINCT username) >= 3;", check: { type: 'result' }, hint: 'COUNT(DISTINCT username)', learn: 'T1110.003 (Password Spraying). 198.51.100.7 tried 4 different people, one attempt each.' },
      { id: 'soc4', title: 'Did anyone get in?', story: 'The worst case: failures followed by a success from the same IP. Which account logged in successfully from the spraying IP 198.51.100.7?', task: 'Show <code>event_time</code> and <code>username</code> of SUCCESS events from 198.51.100.7.', solution: "SELECT event_time, username FROM auth_logs WHERE src_ip = '198.51.100.7' AND status = 'SUCCESS';", check: { type: 'result' }, hint: "Two conditions: the IP and status = 'SUCCESS'.", learn: 'asha logged in from the spraying IP at 10:32. That is a likely compromised account: escalate, reset the password, review her sessions. asha also normally logs in from 10.0.0.15.' },
      { id: 'soc5', title: 'Enrich with threat intel', story: 'Which source IPs in the logs are already known bad? Label them.', task: 'Show each distinct <code>src_ip</code> with its <code>threat</code> for IPs that appear in ioc_ips.', solution: 'SELECT DISTINCT l.src_ip, i.threat FROM auth_logs l JOIN ioc_ips i ON l.src_ip = i.ip;', check: { type: 'result' }, hint: 'auth_logs JOIN ioc_ips ON src_ip = ip', learn: 'Only the scanner is on the list. The spraying IP is not: threat feeds are incomplete, so behaviour-based detections (steps 2 to 4) matter.' },
      { id: 'soc6', title: 'Build the timeline', story: 'Your report needs first seen, last seen and volume per IP.', task: 'For each <code>src_ip</code> show the first event time, the last event time and the number of events. Order by first event.', solution: 'SELECT src_ip, MIN(event_time), MAX(event_time), COUNT(*) FROM auth_logs GROUP BY src_ip ORDER BY MIN(event_time);', check: { type: 'result', ordered: true }, hint: 'MIN(event_time), MAX(event_time), COUNT(*) ... GROUP BY src_ip ORDER BY MIN(event_time)', learn: 'Timelines are the backbone of every incident report.' },
      { id: 'soc7', title: 'Which hosts are blind?', story: 'If the attacker got in, can EDR see them? List assets that have no EDR agent. One agent record has a missing host_id, so be careful.', setup: 'INSERT INTO edr_agents (host_id) VALUES (NULL);', task: 'Show the <code>hostname</code> of every asset with no EDR agent.', solution: 'SELECT hostname FROM assets a WHERE NOT EXISTS (SELECT 1 FROM edr_agents e WHERE e.host_id = a.host_id);', check: { type: 'result' }, hint: 'NOT IN returns nothing because of the NULL. Use NOT EXISTS.', learn: 'hr-laptop and dev-vm have no EDR. A NOT IN query would have reported "all protected": a silent false negative.' },
      { id: 'soc8', title: 'Contain: a safe, audited change', story: 'Your lead asks you to add the spraying IP to the block list (ioc_ips) with the threat "Password spraying".', task: "Insert <code>('198.51.100.7', 'Password spraying')</code> into ioc_ips, naming the columns.", solution: "INSERT INTO ioc_ips (ip, threat) VALUES ('198.51.100.7', 'Password spraying');", check: { type: 'state', verify: 'SELECT * FROM ioc_ips ORDER BY ip;' }, hint: 'INSERT INTO ioc_ips (ip, threat) VALUES (...);', learn: 'Now step 5 would flag both IPs. Feeding findings back into intel is how a SOC gets better every week.' },
    ],
    report: `<p><b>Incident summary you can now write:</b> At 09:00 a known scanner (203.0.113.10) brute-forced admin/root/test 6 times in 10 seconds with no success. At 10:30 to 10:32, 198.51.100.7 sprayed 4 accounts and then logged in successfully as <b>asha</b>, who normally connects from 10.0.0.15. Likely account compromise. Actions: reset asha's credentials, review her session, block 198.51.100.7, and install EDR on hr-laptop and dev-vm.</p>
<p>On your CV, describe exactly what you built: "Wrote SQL detections (brute force, password spraying, failed-then-success) over a sample authentication log table in MySQL." Be ready to explain every line.</p>`,
  };

  /* ------------------------------------------------ SQL injection lab text */
  QC.SQLI = {
    intro: `<p>This lab attacks a <b>fake shop that lives only in your browser</b> (the shop_db database). Nothing leaves this page. Practise real attacks only on systems you own or have written permission to test: this lab, DVWA, PortSwigger Web Security Academy, TryHackMe, OWASP Juice Shop.</p>
<p>Injection is <b>A05 in the OWASP Top 10:2025</b> (it was A03 in 2021). The root cause never changes: the application builds SQL by <b>gluing user input into the query text</b>, so the database cannot tell data from commands.</p>`,
    login: {
      vuln: (u, p) => `SELECT id, username, role FROM users WHERE username = '${u}' AND password_hash = SHA2('${p}', 256)`,
      goals: [
        { id: 'sq1', text: "Log in as <b>admin</b> without knowing the password (hint: end the query early with a comment)", test: (rows) => rows.length >= 1 && String(rows[0][1]).toLowerCase() === 'admin' },
        { id: 'sq2', text: 'Log in without knowing <b>any</b> username (make the whole WHERE true)', test: (rows, u) => rows.length >= 1 && !/admin/i.test(u) },
      ],
    },
    search: {
      vuln: (c) => `SELECT name, price FROM products WHERE category = '${c}' AND is_public = 1`,
      goals: [
        { id: 'sq3', text: 'Reveal the <b>hidden internal product</b> (is_public = 0)', test: (rows) => rows.some((r) => /prototype/i.test(String(r[0]))) },
        { id: 'sq4', text: 'Find how many columns the query returns with <b>ORDER BY n</b> (the first n that errors tells you)', test: (rows, c, err) => !!err && /ORDER\s+BY\s+3/i.test(c) },
        { id: 'sq5', text: 'Use <b>UNION SELECT</b> to dump usernames and password hashes from the users table', test: (rows) => rows.some((r) => String(r[1]).length === 64 && /^[0-9a-f]+$/.test(String(r[1]))) },
        { id: 'sq6', text: 'Map the database: list table names from <b>information_schema.tables</b> with UNION', test: (rows) => rows.some((r) => String(r[0]).toLowerCase() === 'users') && rows.some((r) => String(r[0]).toLowerCase() === 'products') },
      ],
    },
    defence: `
<h3>Why prepared statements win</h3>
<p>A prepared statement sends the query <b>shape</b> first and the <b>values</b> separately. Whatever the user types is only ever a value. It cannot add OR, UNION or a comment, because the query was already parsed before it arrived.</p>
${C(`# Python (mysql-connector)
cur.execute("SELECT id, username, role FROM users WHERE username = %s AND password_hash = SHA2(%s, 256)",
            (username, password))`, 'python')}
${C(`// PHP (PDO)
$st = $pdo->prepare('SELECT id, username, role FROM users WHERE username = ? AND password_hash = SHA2(?, 256)');
$st->execute([$username, $password]);`, 'php')}
${C(`// Node.js (mysql2)
const [rows] = await db.execute(
  'SELECT id, username, role FROM users WHERE username = ? AND password_hash = SHA2(?, 256)',
  [username, password]);`, 'node.js')}
${R('shop_db', `PREPARE login FROM 'SELECT id, username, role FROM users WHERE username = ? AND password_hash = SHA2(?, 256)';
SET @u = "admin' -- ", @p = 'anything';
EXECUTE login USING @u, @p;      -- empty: the attack is just a weird username
SET @u = 'asha', @p = 'sunflower';
EXECUTE login USING @u, @p;      -- the real user still logs in
DEALLOCATE PREPARE login;`)}
${B('cyber', 'Defence in depth, in priority order', `<ol><li><b>Parameterised queries</b> everywhere (the real fix). ORMs do this for you if you do not build raw strings.</li><li><b>Least-privilege DB account</b>: the web app should not have DROP, ALTER, FILE or GRANT, and a reporting account should be read-only. Then even a successful injection does less damage.</li><li><b>Allow-list validation</b> (type, length, format): a category is one of a known list; an id is a number.</li><li><b>Hide detailed DB errors</b> from users (they helped you in this lab!) and log them privately.</li><li><b>WAF and monitoring</b> as an extra layer, never the only one.</li><li>Keep <code>secure_file_priv</code> set and <code>local_infile</code> off so SQL cannot read or write server files.</li><li>Store passwords with a slow salted hash (bcrypt/Argon2). The SHA2 in this demo is fast and unsalted on purpose, so you can see why it is weak.</li></ol>`)}
<h3>What the SOC sees</h3>
${T(['Attack type', 'Idea', 'Clues in logs'], [['In-band (error / UNION)', 'Results or errors come back in the page', "UNION SELECT, ORDER BY 1..n, ' OR '1'='1, SQL error text in responses (HTTP 500)"], ['Blind boolean', 'Yes/no answers from page differences', 'Many near-identical requests changing one character'], ['Blind time-based', 'Deliberate delays: SLEEP(5)', 'SLEEP / BENCHMARK in parameters; response-time spikes'], ['Out-of-band', 'Data leaves through DNS/HTTP from the DB server', 'Unexpected outbound connections from the database host']])}
${C(`198.51.100.23 - - [20/Nov/2026:11:02:14] "GET /shop?category=gadgets'%20ORDER%20BY%203--%20 HTTP/1.1" 500 1203
198.51.100.23 - - [20/Nov/2026:11:02:19] "GET /shop?category=x'%20UNION%20SELECT%20username,password_hash%20FROM%20users--%20 HTTP/1.1" 200 2210`, 'web server log: what this lab looks like to a defender')}
<p>A SIEM rule for this: alert when a request parameter matches <code>(?i)(union(\\s|%20)+select|order(\\s|%20)+by(\\s|%20)+\\d|'(\\s|%20)*or(\\s|%20)*'?1'?='?1)</code>, and on bursts of HTTP 500s from one IP. Expect false positives; tune with allow-lists.</p>`,
  };

  /* ------------------------------------------------ cheat sheet */
  QC.CHEAT = [
    ['Create / use database', 'CREATE DATABASE IF NOT EXISTS db; USE db;'],
    ['Create table', 'CREATE TABLE t (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50) NOT NULL, ...);'],
    ['Alter table', 'ALTER TABLE t ADD COLUMN c TYPE; ALTER TABLE t MODIFY COLUMN c TYPE; ALTER TABLE t RENAME COLUMN a TO b; ALTER TABLE t DROP COLUMN c;'],
    ['Insert', 'INSERT INTO t (c1, c2) VALUES (v1, v2), (v3, v4);'],
    ['Upsert', 'INSERT INTO t (k, v) VALUES (1, 10) AS n ON DUPLICATE KEY UPDATE v = t.v + n.v;'],
    ['Update', 'UPDATE t SET c = v WHERE cond;'],
    ['Delete', 'DELETE FROM t WHERE cond;'],
    ['Select (full order)', 'SELECT [DISTINCT] cols FROM t [JOIN ...] [WHERE] [GROUP BY] [HAVING] [ORDER BY] [LIMIT n OFFSET m];'],
    ['Join', 'FROM a JOIN b ON a.k = b.k   (also LEFT, RIGHT, CROSS; USING (k))'],
    ['Anti-join', 'FROM a LEFT JOIN b ON a.k = b.k WHERE b.k IS NULL'],
    ['Subquery', 'WHERE c > (SELECT AVG(c) FROM t)  /  IN (...)  /  EXISTS (...)'],
    ['View', 'CREATE [OR REPLACE] VIEW v AS SELECT ... [WITH CHECK OPTION];'],
    ['Index', 'CREATE [UNIQUE] INDEX i ON t (c1, c2);  DROP INDEX i ON t;'],
    ['Transaction', 'START TRANSACTION; ...; COMMIT;  (or ROLLBACK;)'],
    ['Procedure', 'DELIMITER //  CREATE PROCEDURE p(IN a INT) BEGIN ... END //  DELIMITER ;  CALL p(1);'],
    ['Function', 'CREATE FUNCTION f(x INT) RETURNS INT DETERMINISTIC BEGIN RETURN x*2; END'],
    ['Trigger', 'CREATE TRIGGER tr BEFORE INSERT ON t FOR EACH ROW BEGIN ... END'],
    ['Prepared statement', "PREPARE s FROM 'SELECT ... WHERE id = ?'; SET @id = 5; EXECUTE s USING @id; DEALLOCATE PREPARE s;"],
    ['Grant / revoke', "GRANT SELECT ON db.v TO 'user'@'host';  REVOKE SELECT ON db.v FROM 'user'@'host';"],
  ];
  QC.CHEAT_OPS = [
    ['Comparison', '= != <> > < >= <= BETWEEN IN LIKE IS NULL <=> (NULL-safe equals)'],
    ['Logical', 'AND OR NOT (AND before OR)'],
    ['Aggregate', 'COUNT SUM AVG MIN MAX GROUP_CONCAT'],
    ['Subquery', 'IN NOT IN ANY ALL EXISTS NOT EXISTS'],
    ['Text', 'CONCAT UPPER LOWER LENGTH SUBSTRING TRIM REPLACE LEFT RIGHT'],
    ['Date', 'NOW() CURDATE() YEAR() MONTH() DATE_FORMAT() DATEDIFF() DATE_ADD() TIMESTAMPDIFF()'],
    ['Helpers', 'LAST_INSERT_ID() ROW_COUNT() CURRENT_USER() COALESCE() IFNULL() ROUND() CASE WHEN'],
  ];
  QC.HABITS = ['SELECT before UPDATE or DELETE.', 'Never forget WHERE.', 'Practise on copies and lab databases.', 'Wrap risky changes in a transaction.', 'Back up before DDL.', 'Name the columns in every INSERT.', 'Qualify columns in joins (e.dept_id).', 'Prefer NOT EXISTS to NOT IN.', 'Use DECIMAL for money.', 'Parameterise queries; never concatenate user input.'];
  QC.SPL_KQL = [
    ['Filter', "WHERE x = 'y'", 'x=y', 'where x == "y"'],
    ['Count by field', 'GROUP BY f + COUNT(*)', 'stats count by f', 'summarize count() by f'],
    ['Unique count', 'COUNT(DISTINCT f)', 'dc(f)', 'dcount(f)'],
    ['Sort', 'ORDER BY c DESC', 'sort - c', 'sort by c desc'],
    ['First N rows', 'LIMIT 10', 'head 10', 'take 10'],
    ['Pick columns', 'SELECT a, b', 'table a b', 'project a, b'],
    ['Join', 'JOIN ... ON', 'join / lookup', 'join kind=inner'],
  ];
  QC.HARDEN = [
    ['Accounts', 'mysql_secure_installation; strong unique passwords; no anonymous users; no apps as root'],
    ['Network', 'bind-address = 127.0.0.1 unless needed; firewall 3306; TLS for remote; never expose to the internet'],
    ['Privileges', 'Least privilege per user and per table or view; review SHOW GRANTS; avoid GRANT ALL and WITH GRANT OPTION'],
    ['Data', 'Hash passwords (bcrypt/Argon2); encrypt sensitive columns or disks; mask in views; collect less'],
    ['Files', 'Keep secure_file_priv set; local_infile = 0'],
    ['Logging', 'Error log + audit plugin; ship logs to a SIEM; alert on DROP, GRANT, failed logins'],
    ['Backups', '3-2-1 rule, encrypted, test restores'],
    ['Patching', 'Keep MySQL updated; follow security advisories'],
    ['Change control', 'Safe update mode, preview-change-verify, transactions, backup before bulk changes'],
  ];
  QC.EXTRA_ERRORS = { 1215: ['HY000', 'Cannot add foreign key constraint', 'Match column types and signedness; the referenced column must be indexed'], 3780: ['HY000', 'Referencing and referenced columns are incompatible', 'Make both columns the same type (INT vs INT UNSIGNED counts!)'] };

  /* ------------------------------------------------ interview questions */
  QC.INTERVIEW = [
    { cat: 'Security', q: 'What is SQL injection and how do you prevent it?', a: 'User input is treated as SQL because the query is built by string concatenation. Prevent it with prepared statements (parameterised queries), a least-privilege DB account, allow-list validation and safe error handling. A WAF is an extra layer only.' },
    { cat: 'Security', q: 'Why are prepared statements safer than escaping input?', a: 'The query structure is fixed before the values arrive, so a value can never change the logic. Escaping depends on getting every character and encoding right, which is easy to get wrong.' },
    { cat: 'SOC', q: 'How would you detect brute force in a log table?', a: "Count FAILED logins per source IP in a time window and alert with HAVING COUNT(*) >= threshold. Add COUNT(DISTINCT username) to catch password spraying, and check for a SUCCESS from the same IP afterwards." },
    { cat: 'SQL', q: 'WHERE vs HAVING?', a: 'WHERE filters rows before grouping and cannot use aggregates. HAVING filters groups after GROUP BY and can use aggregates.' },
    { cat: 'SOC', q: 'INNER JOIN vs LEFT JOIN, and when would you use LEFT JOIN in security?', a: 'INNER returns only matches; LEFT keeps every row of the left table. Use LEFT JOIN ... IS NULL to find assets with no EDR agent, users with no MFA, or IPs not in a threat list.' },
    { cat: 'SQL', q: 'Why is NOT IN dangerous with NULLs?', a: 'If the list has one NULL, x <> NULL is unknown, so NOT IN never becomes true and returns no rows: a silent false negative. Use NOT EXISTS or filter NULLs.' },
    { cat: 'Security', q: 'What is the CIA triad and how does SQL support it?', a: 'Confidentiality: users, GRANT, views. Integrity: constraints, transactions, foreign keys. Availability: backups, durability, indexes for performance.' },
    { cat: 'Security', q: 'How do views improve security?', a: 'They expose only selected or masked columns, so users need no access to the base table. Remember the DEFINER security mode, and that a user granted the base table can bypass the view.' },
    { cat: 'Security', q: 'What is least privilege on a database?', a: 'Each account gets only the rights it needs, for example SELECT on one view, and no DROP, ALTER or GRANT. It limits the damage of a compromised app or a SQL injection.' },
    { cat: 'SQL', q: 'DELETE vs TRUNCATE vs DROP, and which can be rolled back?', a: 'DELETE is DML, removes chosen rows, can be rolled back in a transaction. TRUNCATE (all rows, resets AUTO_INCREMENT) and DROP (whole table) are DDL with an implicit commit: no rollback. Backups are the recovery plan.' },
    { cat: 'SOC', q: 'How could an attacker hide their tracks in a database, and how do you defend?', a: 'Delete or alter log rows (MITRE T1070, Indicator Removal). Defend with append-only remote logging (SIEM), no DELETE rights on log tables, and audit plugins.' },
    { cat: 'SOC', q: 'How can triggers be abused?', a: 'A privileged attacker can create a trigger that copies data or keeps persistence. Review information_schema.TRIGGERS and ROUTINES (and their DEFINER) during investigations.' },
    { cat: 'SQL', q: 'Explain ACID with an example.', a: 'Atomicity (all or nothing), Consistency (rules always hold), Isolation (transactions do not disturb each other), Durability (committed data survives a crash). A bank transfer must debit and credit together or not at all.' },
    { cat: 'SQL', q: 'Primary key vs unique key?', a: 'Primary key: one per table, never NULL, identifies the row (clustered index in InnoDB). Unique: many per table, allows NULLs, prevents duplicate values.' },
    { cat: 'SQL', q: 'COUNT(*) vs COUNT(column)?', a: 'COUNT(*) counts rows. COUNT(column) counts non-NULL values in that column. After a LEFT JOIN, count the right table\'s key to get 0 for empty groups.' },
    { cat: 'SQL', q: 'What is the execution order of a SELECT?', a: 'FROM (and joins), WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. That is why an alias works in ORDER BY but not in WHERE.' },
    { cat: 'SQL', q: 'What is an index and what does it cost?', a: 'A B-tree lookup structure that finds rows without a full scan. It costs storage and slows INSERT/UPDATE/DELETE. It is not used with a function on the column or a leading wildcard, and follows the left-most prefix rule.' },
    { cat: 'SQL', q: 'How do you find the second highest salary?', a: 'SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees); or with DISTINCT ... ORDER BY salary DESC LIMIT 1 OFFSET 1.' },
    { cat: 'Security', q: 'How should passwords be stored in a database?', a: 'Only a slow, salted hash: bcrypt, scrypt or Argon2. Never plain text, never MD5/SHA-1 alone, never reversible encryption. Column like password_hash VARCHAR(255) NOT NULL.' },
    { cat: 'VAPT', q: 'How does UNION-based SQL injection work?', a: 'The attacker closes the original string and appends UNION SELECT with the same number of columns (found with ORDER BY n or NULL padding) to pull data from other tables such as users or information_schema.' },
    { cat: 'VAPT', q: 'What is blind SQL injection?', a: 'No data or errors come back, so the attacker asks yes/no questions (boolean-based) or makes the database wait with SLEEP() (time-based) and measures the response.' },
    { cat: 'SOC', q: 'Translate "GROUP BY src_ip HAVING COUNT(*) >= 5" to Splunk and KQL.', a: 'Splunk: stats count by src_ip | where count>=5. KQL: summarize count() by src_ip | where count_ >= 5.' },
  ];

  /* ------------------------------------------------ exam-only questions (plus every day quiz) */
  QC.EXAM_EXTRA = [
    { day: 1, q: 'Which is NOT a system database you should leave alone?', opts: ['mysql', 'information_schema', 'company_db', 'performance_schema'], a: 2, why: 'company_db is your own lab database.' },
    { day: 2, q: 'DECIMAL(10,2) can store at most?', opts: ['9999999999', '99999999.99', '10.2', '999.99'], a: 1, why: '10 digits total, 2 after the point.' },
    { day: 2, q: 'Which is the best type for a phone number?', opts: ['INT', 'BIGINT', 'VARCHAR(16)', 'DECIMAL(15,0)'], a: 2, why: 'It is an identifier: it can start with 0 or +.' },
    { day: 3, q: 'Which INSERT form is the most fragile when a table changes?', opts: ['With a column list', 'Without a column list', 'INSERT ... SELECT with columns', 'With DEFAULT'], a: 1, why: 'Without column names, any new column breaks it.' },
    { day: 3, q: 'CREATE TABLE copy LIKE employees copies?', opts: ['Columns, indexes and foreign keys', 'Columns and indexes, not foreign keys', 'Only data', 'Everything plus data'], a: 1, why: 'Foreign keys are not copied, so the copy accepts dept 99.' },
    { day: 4, q: "LIKE 'a%' on a _ci collation matches 'Arun'?", opts: ['Yes', 'No', 'Only with BINARY', 'Only in WHERE'], a: 0, why: '_ci = case-insensitive.' },
    { day: 4, q: 'LIMIT 2, 3 means?', opts: ['Show 2, skip 3', 'Skip 2, show 3', 'Rows 2 and 3', 'Error'], a: 1, why: 'offset, count. Prefer LIMIT 3 OFFSET 2.' },
    { day: 5, q: 'SUM(col) when every value is NULL returns?', opts: ['0', 'NULL', 'Error', 'Empty string'], a: 1, why: 'Use COALESCE(SUM(col), 0) for a zero.' },
    { day: 5, q: 'GROUP BY department, city on 10 rows makes how many groups here?', opts: ['4', '3', '9', '10'], a: 2, why: 'One group per combination.' },
    { day: 6, q: 'JOIN without ON in MySQL behaves like?', opts: ['Error', 'CROSS JOIN', 'INNER JOIN', 'LEFT JOIN'], a: 1, why: 'Not an error: a Cartesian product.' },
    { day: 6, q: 'Column names of a UNION come from?', opts: ['The last query', 'The first query', 'Both merged', 'You must alias both'], a: 1, why: 'The first SELECT names the columns.' },
    { day: 7, q: 'x <> ANY (list) is the same as NOT IN?', opts: ['Yes', 'No: <> ALL is', 'Only without NULLs', 'Only in MySQL 8'], a: 1, why: '<> ANY is true if x differs from at least one item.' },
    { day: 8, q: 'MySQL\'s built-in materialised views?', opts: ['CREATE MATERIALIZED VIEW', 'There are none', 'WITH CHECK OPTION', 'ALGORITHM=TEMPTABLE stores data permanently'], a: 1, why: 'MySQL views always fetch from base tables.' },
    { day: 8, q: 'In InnoDB the primary key index is?', opts: ['A separate file', 'The table itself (clustered)', 'A hash', 'Optional'], a: 1, why: 'Rows are stored in primary key order.' },
    { day: 9, q: 'SIGNAL SQLSTATE \'45000\' produces which MySQL error?', opts: ['1062', '1644', '3819', '1452'], a: 1, why: 'Unhandled user-defined exception.' },
    { day: 9, q: 'An EXIT HANDLER FOR SQLEXCEPTION fires when?', opts: ['Always at the end', 'When any SQL error happens in the procedure', 'Only on warnings', 'Only on COMMIT'], a: 1, why: 'It will not fire if nothing raises an error, which is why the CHECK matters.' },
    { day: 0, q: 'SQL injection is which OWASP Top 10:2025 category?', opts: ['A01', 'A03', 'A05', 'A10'], a: 2, why: 'A05:2025 Injection (A03 in 2021).' },
    { day: 0, q: 'Which stops SQL injection at the root?', opts: ['A WAF', 'Hiding error messages', 'Parameterised queries', 'Rate limiting'], a: 2, why: 'The others are useful extra layers.' },
  ];
})();
