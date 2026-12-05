/* Days 7 to 9: subqueries, views and indexes, procedures / functions / triggers / transactions. */
(function () {
  const { R, RC, C, B, T, W, K, D, G } = QC.h;

  /* ================================================================ DAY 7 */
  QC.day({
    n: 7,
    id: 'subqueries',
    db: 'subquery_db',
    title: 'Subqueries',
    short: 'Subqueries',
    mins: 60,
    goals: ['Write scalar, row, column and table subqueries', 'Use IN, NOT IN, ANY, ALL, EXISTS and NOT EXISTS', 'Write correlated subqueries', 'Use subqueries in FROM, SELECT, HAVING and in UPDATE / DELETE', 'Avoid the NOT IN + NULL trap and error 1093'],
    sections: [
      {
        h: 'Setup and what a subquery is',
        html: `
${B('fixed', 'Day 7 had no CREATE TABLE and no data', '<p>The notes inserted rows with no column list and departments that were never created. This is the schema that matches those inserts. Always name the columns in an INSERT.</p>')}
${C(`CREATE TABLE departments (dept_id INT PRIMARY KEY, dept_name VARCHAR(30) NOT NULL);
CREATE TABLE employees (
  emp_id INT PRIMARY KEY, emp_name VARCHAR(50) NOT NULL, salary DECIMAL(10,2),
  dept_id INT, manager_id INT,
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);
INSERT INTO departments VALUES (10,'IT'),(20,'HR'),(30,'Finance'),(40,'Sales'),(50,'Legal');
INSERT INTO employees (emp_id, emp_name, salary, dept_id, manager_id) VALUES
 (1,'Arun',60000,10,NULL),(2,'Bala',65000,10,1),(3,'Charu',40000,20,1),
 (4,'Divya',40000,20,3),(5,'Elan',58000,30,1),
 (6,'Farah',70000,20,1),(7,'Gokul',38000,10,2),(8,'Hema',52000,30,4);`, 'subquery_db (already loaded)')}
<p>Sales (40) and Legal (50) have no employees. The company average salary is 52,875.</p>
<p>A <b>subquery</b> (inner or nested query) is a query inside another query, in brackets. The inner query hands a value to the outer query. <i>Sub</i> means "under", as in subway: the subquery sits under (inside) the main query, which is called the <b>outer query</b>.</p>
${R('subquery_db', `SELECT emp_name, salary FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);   -- Arun, Bala, Elan, Farah`)}
<p>The type names describe the <b>shape</b> of what the subquery returns. <b>Scalar</b> is a maths word for a single number, so a scalar subquery returns exactly one value. A <b>derived table</b> is a subquery used as if it were a table.</p>
${T(['Type', 'Returns', 'Use with'], [['Scalar', '1 row, 1 column', '= &gt; &lt; &gt;= &lt;= &lt;&gt;'], ['Row', '1 row, many columns', 'Comparing several columns together'], ['Column', 'Many rows, 1 column', 'IN, ANY, ALL'], ['Table', 'Many rows and columns', 'In FROM (a derived table)']])}
${W('subquery-steps')}`,
      },
      {
        h: 'Scalar and multiple-row subqueries',
        html: `
${R('subquery_db', `SELECT emp_name, salary FROM employees
WHERE salary = (SELECT MAX(salary) FROM employees);                 -- Farah`)}
${R('subquery_db', `SELECT MAX(salary) AS second_highest FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);                 -- 65000`)}
${R('subquery_db', `SELECT emp_name FROM employees
WHERE dept_id = (SELECT dept_id FROM employees WHERE emp_name = 'Bala');   -- Arun, Bala, Gokul`)}
${R('subquery_db', `SELECT emp_name FROM employees
WHERE dept_id = (SELECT dept_id FROM departments WHERE dept_name IN ('HR','IT'));   -- ERROR 1242`, '= expects one value but got two. Use IN.')}
${R('subquery_db', `SELECT emp_name FROM employees
WHERE dept_id IN (SELECT dept_id FROM departments WHERE dept_name IN ('HR','IT'));  -- 6 employees`)}
${R('subquery_db', `SELECT dept_name FROM departments
WHERE dept_id NOT IN (SELECT dept_id FROM employees WHERE dept_id IS NOT NULL);     -- Sales, Legal`)}`,
      },
      {
        h: 'The NOT IN + NULL trap',
        html: `
<p>If the subquery returns even one NULL, NOT IN can never be true, so it returns <b>nothing</b>. Watch it happen:</p>
${W('notin-trap')}
${R('subquery_db', `INSERT INTO employees (emp_id, emp_name, salary, dept_id) VALUES (9, 'Nobody', 30000, NULL);
SELECT dept_name FROM departments WHERE dept_id NOT IN (SELECT dept_id FROM employees);   -- nothing!
SELECT dept_name FROM departments d
WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id);                 -- Sales, Legal
DELETE FROM employees WHERE emp_id = 9;   -- clean up`)}
${B('trick', 'Default to NOT EXISTS', '<p>It gives the right answer even when NULLs sneak in. Or filter NULLs: WHERE col IS NOT NULL inside the subquery.</p>')}`,
      },
      {
        h: 'ANY, ALL and row subqueries',
        html: `
<p>Read them as plain English. <code>salary &gt; ANY (list)</code> = "bigger than <i>at least one</i> value in the list". <code>salary &gt; ALL (list)</code> = "bigger than <i>every</i> value in the list". <b>SOME</b> is just another spelling of ANY.</p>
${T(['', 'ANY', 'ALL'], [['Meaning', 'True for at least one value', 'True for every value'], ['&gt;', 'Greater than the minimum', 'Greater than the maximum']])}
${R('subquery_db', `SELECT emp_name FROM employees
WHERE salary > ANY (SELECT salary FROM employees WHERE dept_id = 10);  -- above the lowest IT salary: 7 people`)}
${R('subquery_db', `SELECT emp_name FROM employees
WHERE salary > ALL (SELECT salary FROM employees WHERE dept_id = 10);  -- above every IT salary: Farah`)}
${T(['Expression', 'Same as'], [['= ANY (...)', 'IN (...)'], ['&lt;&gt; ALL (...)', 'NOT IN (...) (when no NULLs)']])}
${B('fixed', '&lt;&gt; ANY is not NOT IN', '<p><code>x &lt;&gt; ANY (list)</code> is true if x differs from at least one item, which is almost always true. It returned all five departments in testing. Only &lt;&gt; ALL matches NOT IN.</p>')}
<p><b>Row subquery</b>: compare several columns at once. The subquery must return exactly one row.</p>
${R('subquery_db', `SELECT emp_name, salary, dept_id FROM employees
WHERE (salary, dept_id) = (SELECT salary, dept_id FROM employees WHERE emp_name = 'Charu');   -- Charu and Divya`)}`,
      },
      {
        h: 'Subqueries in FROM, SELECT and HAVING',
        html: `
<p>A subquery in FROM is a <b>derived table</b>. MySQL requires an alias.</p>
${R('subquery_db', `SELECT AVG(avg_sal) AS overall_avg
FROM (SELECT dept_id, AVG(salary) AS avg_sal FROM employees GROUP BY dept_id) AS dept_avg;   -- 53111.11`)}
${R('subquery_db', `SELECT * FROM (SELECT dept_id, AVG(salary) AS a FROM employees GROUP BY dept_id);   -- ERROR 1248: no alias`)}
${R('subquery_db', `SELECT d.dept_name, t.avg_sal
FROM (SELECT dept_id, AVG(salary) AS avg_sal FROM employees GROUP BY dept_id) AS t
INNER JOIN departments d ON t.dept_id = d.dept_id
WHERE t.avg_sal > 45000;`)}
${R('subquery_db', `SELECT emp_name, salary,
       (SELECT AVG(salary) FROM employees)          AS company_avg,
       salary - (SELECT AVG(salary) FROM employees) AS diff_from_avg
FROM employees;`)}
${R('subquery_db', `SELECT dept_id, SUM(salary) AS total_sal
FROM employees GROUP BY dept_id
HAVING SUM(salary) > (SELECT AVG(dept_total)
                      FROM (SELECT SUM(salary) AS dept_total FROM employees GROUP BY dept_id) AS t);
-- IT 163000 and HR 150000 (the average department total is 141000)`)}`,
      },
      {
        h: 'Correlated subqueries and EXISTS',
        html: `
<p>A <b>correlated</b> subquery uses a column from the outer query, so it runs again for every outer row. (<i>Correlated</i> = connected: the inner query is tied to the row the outer query is looking at.) <b>EXISTS</b> asks only "is there at least one matching row?" and stops at the first one it finds.</p>
${R('subquery_db', `-- earn more than their OWN department's average
SELECT e.emp_name, e.salary, e.dept_id FROM employees e
WHERE e.salary > (SELECT AVG(salary) FROM employees WHERE dept_id = e.dept_id);   -- Arun, Bala, Elan, Farah`)}
${R('subquery_db', `-- highest paid in each department
SELECT emp_name, salary, dept_id FROM employees e
WHERE salary = (SELECT MAX(salary) FROM employees WHERE dept_id = e.dept_id);      -- Bala, Elan, Farah`)}
${T(['Normal subquery', 'Correlated subquery'], [['Independent; runs once', 'Depends on the outer row; runs per row'], ['Simpler', 'Can be slower on big tables']])}
<p><b>EXISTS</b> is true if the subquery returns at least one row. The selected column does not matter, so SELECT 1 is the habit.</p>
${R('subquery_db', `SELECT d.dept_name FROM departments d
WHERE EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id);       -- IT, HR, Finance`)}
${R('subquery_db', `SELECT d.dept_name FROM departments d
WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id);   -- Sales, Legal`)}`,
      },
      {
        h: 'Subqueries in UPDATE, DELETE, INSERT and error 1093',
        html: `
${R('subquery_db', `SELECT emp_name, salary FROM employees
WHERE dept_id = (SELECT dept_id FROM departments WHERE dept_name = 'IT');   -- preview first!
UPDATE employees SET salary = salary * 1.10
WHERE dept_id = (SELECT dept_id FROM departments WHERE dept_name = 'IT');`)}
${R('subquery_db', `CREATE TABLE high_earners LIKE employees;
INSERT INTO high_earners SELECT * FROM employees WHERE salary > (SELECT AVG(salary) FROM employees);
SELECT emp_name FROM high_earners;`)}
<p>MySQL will not let you change a table while reading the same table in a subquery:</p>
${R('subquery_db', `DELETE FROM employees WHERE salary = (SELECT MIN(salary) FROM employees);   -- ERROR 1093`)}
<p>The workaround wraps the inner query in a derived table so MySQL builds a temporary copy first:</p>
${R('subquery_db', `SET SQL_SAFE_UPDATES = 0;
DELETE FROM employees
WHERE salary = (SELECT min_sal FROM (SELECT MIN(salary) AS min_sal FROM employees) AS t);
SET SQL_SAFE_UPDATES = 1;`)}
${B('fixed', 'The 1093 workaround has two catches', '<ul><li>It works because the derived table has an aggregate (MIN), which forces MySQL to materialise it. A derived table MySQL can merge back in brings 1093 back.</li><li>Workbench then blocks it with 1175 (salary is not a key), hence the SQL_SAFE_UPDATES lines. Practice databases only.</li></ul>')}
${T(['Subquery', 'JOIN'], [['A query inside a query', 'Combines rows from several tables'], ['Good for filtering and comparisons', 'Good when you need columns from both tables'], ['Easy to read step by step', 'Often the better choice for reports']])}
${T(['Problem', 'Why', 'Fix'], [['salary &gt; SELECT AVG(...) (1064)', 'No brackets', 'Add ( )'], ['= with many rows (1242)', 'Several values', 'Use IN'], ['NOT IN returns nothing', 'A NULL in the list', 'IS NOT NULL or NOT EXISTS'], ['Derived table without alias (1248)', 'MySQL rule', '... ) AS t'], ['Update/delete same table (1093)', 'MySQL rule', 'Wrap in a derived table']])}`,
      },
      {
        h: 'Cybersecurity corner: Day 7',
        html: `
${B('cyber', 'The NOT IN trap is a silent false negative', '<p>The worst kind of security bug. "Find every server without the EDR agent" in <b>soc_lab</b>:</p>')}
${R('soc_lab', `SELECT hostname FROM assets a
WHERE NOT EXISTS (SELECT 1 FROM edr_agents e WHERE e.host_id = a.host_id);   -- hr-laptop, dev-vm`)}
${R('soc_lab', `INSERT INTO edr_agents (host_id) VALUES (NULL);   -- one broken agent record arrives
SELECT hostname FROM assets WHERE host_id NOT IN (SELECT host_id FROM edr_agents);   -- nothing!
SELECT hostname FROM assets a
WHERE NOT EXISTS (SELECT 1 FROM edr_agents e WHERE e.host_id = a.host_id);           -- still correct`, 'The NOT IN report now says "all hosts protected" while two are exposed. Reset soc_lab afterwards from the side panel.')}
<p>In coverage and compliance reports (users without MFA, hosts without patches) always use NOT EXISTS or filter NULLs.</p>
${R('soc_lab', `-- users whose failed-login count is above the average user
SELECT username FROM auth_logs WHERE status = 'FAILED' GROUP BY username
HAVING COUNT(*) > (SELECT AVG(c) FROM (SELECT COUNT(*) AS c FROM auth_logs
                                       WHERE status = 'FAILED' GROUP BY username) AS t);   -- admin`)}
${R('soc_lab', `-- every event from IPs that are on the threat list
SELECT * FROM auth_logs WHERE src_ip IN (SELECT ip FROM ioc_ips);`)}
<p>Always test the inner query alone first. A subquery that matches more than you think can make you block or wipe the wrong hosts during incident response.</p>
${B('plain', 'Security words here', `<ul><li><b>EDR</b> = Endpoint Detection and Response: security software on each laptop or server (the <i>endpoint</i>) that watches for attacks and can isolate the machine.</li><li><b>MFA</b> = Multi-Factor Authentication: a password plus a second proof, such as an OTP or an app prompt.</li><li><b>False negative</b>: a check says "all clear" when there really is a problem. The opposite, a <b>false positive</b>, is an alert about something harmless.</li><li><b>Incident response</b>: the steps a team follows after an attack is found: contain, clean up, recover, learn.</li><li><b>Compliance report</b>: a report proving rules are followed, for example "every server has EDR".</li></ul>`)}`,
      },
    ],
    exercises: [
      { id: 'd7e1', title: 'Below average', task: 'Show <code>emp_name</code> of employees earning less than the company average.', starter: '', solution: 'SELECT emp_name FROM employees WHERE salary < (SELECT AVG(salary) FROM employees);', check: { type: 'result' }, mustUse: [['\\(\\s*SELECT', 'Use a subquery for the average.']], hint: 'WHERE salary < (SELECT AVG(salary) FROM employees)' },
      { id: 'd7e2', title: "Top earner's department", task: 'Show the <code>dept_name</code> of the highest-paid employee, using a subquery.', starter: '', solution: 'SELECT dept_name FROM departments WHERE dept_id = (SELECT dept_id FROM employees ORDER BY salary DESC LIMIT 1);', check: { type: 'result' }, hint: 'Answer: HR (Farah earns most).' },
      { id: 'd7e3', title: 'Who manages someone?', task: 'Show <code>emp_name</code> of employees who are managers (someone reports to them). Use EXISTS.', starter: '', solution: 'SELECT emp_name FROM employees m WHERE EXISTS (SELECT 1 FROM employees e WHERE e.manager_id = m.emp_id);', check: { type: 'result' }, mustUse: [['EXISTS', 'Use EXISTS.']], hint: 'Answer: Arun, Bala, Charu, Divya.' },
      { id: 'd7e4', title: 'Departments above the company average', task: 'Show the <code>dept_id</code> of departments whose average salary is above the company average.', starter: '', solution: 'SELECT dept_id FROM employees GROUP BY dept_id HAVING AVG(salary) > (SELECT AVG(salary) FROM employees);', check: { type: 'result' }, hint: 'GROUP BY dept_id HAVING AVG(salary) > (subquery)' },
      { id: 'd7e5', title: 'More than all of Finance', task: 'Show <code>emp_name</code> of employees earning more than <b>every</b> Finance employee (dept 30).', starter: '', solution: 'SELECT emp_name FROM employees WHERE salary > ALL (SELECT salary FROM employees WHERE dept_id = 30);', check: { type: 'result' }, hint: '> ALL (...). Answer: Arun, Bala, Farah.' },
      { id: 'd7e6', title: 'SOC: unprotected hosts', db: 'soc_lab', setup: 'INSERT INTO edr_agents (host_id) VALUES (NULL);', task: '<b>soc_lab.</b> One EDR record has a NULL host_id (already added). List the <code>hostname</code> of assets with no EDR agent. Your answer must still be correct.', starter: 'SELECT hostname FROM assets WHERE host_id NOT IN (SELECT host_id FROM edr_agents);  -- returns nothing. Fix it.\n', solution: 'SELECT hostname FROM assets a WHERE NOT EXISTS (SELECT 1 FROM edr_agents e WHERE e.host_id = a.host_id);', check: { type: 'result' }, hint: 'NOT EXISTS, or add WHERE host_id IS NOT NULL to the subquery.' },
    ],
    quiz: [
      { q: 'A subquery used with = returns 2 rows. Result?', opts: ['First row is used', 'ERROR 1242', 'ERROR 1248', 'Empty result'], a: 1, why: 'Use IN for many rows.' },
      { q: 'The NOT IN list contains one NULL. What does NOT IN return?', opts: ['Correct rows', 'No rows at all', 'All rows', 'An error'], a: 1, why: 'x <> NULL is unknown, so the whole NOT IN is never true.' },
      { q: 'Derived table without an alias gives?', opts: ['1093', '1242', '1248', '1054'], a: 2, why: 'Every derived table must have its own alias.' },
      { q: 'What makes a subquery "correlated"?', opts: ['It uses JOIN', 'It refers to a column of the outer query, so it runs per outer row', 'It has GROUP BY', 'It is in FROM'], a: 1, why: 'Example: WHERE dept_id = e.dept_id.' },
      { q: 'salary > ALL (subquery) means?', opts: ['Greater than the minimum', 'Greater than the maximum', 'Equal to one', 'Greater than the average'], a: 1, why: '> ANY = greater than the minimum.' },
      { q: 'DELETE FROM t WHERE x = (SELECT MIN(x) FROM t) fails with?', opts: ['1093', '1175', '1242', '1451'], a: 0, why: 'Wrap the inner query in a derived table.' },
      { q: 'For "hosts without EDR" reports, which is safest?', opts: ['NOT IN', 'NOT EXISTS', '<> ANY', 'IN'], a: 1, why: 'NOT EXISTS is NULL-safe; NOT IN can silently return nothing.' },
    ],
  });

  /* ================================================================ DAY 8 */
  QC.day({
    n: 8,
    id: 'views-indexes',
    db: 'view_db',
    title: 'Views and indexes',
    short: 'Views & indexes',
    mins: 60,
    goals: ['Create, change and drop views', 'Update through a view and protect it WITH CHECK OPTION', 'Create unique, composite and normal indexes', 'Read EXPLAIN (type, key, rows) and know when an index is not used', 'Feel the speed difference on 100,000 rows'],
    sections: [
      {
        h: 'Setup and what a view is',
        html: `
<p>Same data as Day 7, in its own database <b>view_db</b>, so your views and indexes stay separate.</p>
<p>A <b>view</b> is a virtual table defined by a SELECT. A normal view stores <b>no data</b>: it stores the query and fetches fresh data from the base tables every time. (MySQL has no built-in <b>materialised views</b>, the kind that store a saved copy of the result.) <i>Virtual</i> means it behaves like a table but is not stored as one. The tables a view reads from are called its <b>base tables</b>.</p>
${T(['Advantage', 'Explanation'], [['Simplicity', 'Hides complex joins behind a simple name'], ['Security', 'Hides sensitive columns such as salary'], ['Reusability', 'Save a query once, reuse it'], ['Consistency', 'Everyone sees the same structure']])}
${R('view_db', `-- 1. Simple view: salary is hidden
CREATE VIEW emp_public AS
SELECT emp_id, emp_name, dept_id FROM employees;
-- 2. View with a JOIN
CREATE VIEW emp_dept_view AS
SELECT e.emp_id, e.emp_name, e.salary, d.dept_name
FROM employees e INNER JOIN departments d ON e.dept_id = d.dept_id;
-- 3. View with aggregates
CREATE VIEW dept_summary AS
SELECT d.dept_name, COUNT(e.emp_id) AS total_employees, AVG(e.salary) AS avg_salary
FROM departments d LEFT JOIN employees e ON d.dept_id = e.dept_id
GROUP BY d.dept_name;
SELECT * FROM emp_public;
SELECT * FROM dept_summary;   -- IT 3, HR 3, Finance 2, Sales 0, Legal 0`)}`,
      },
      {
        h: 'Managing views',
        html: `
${R('view_db', `SHOW FULL TABLES WHERE Table_type = 'VIEW';   -- list views
DESCRIBE emp_public;                          -- structure
SHOW CREATE VIEW emp_dept_view;               -- definition`)}
${R('view_db', `CREATE OR REPLACE VIEW emp_public AS SELECT emp_id, emp_name, dept_id, salary FROM employees;
ALTER VIEW emp_public AS SELECT emp_id, emp_name FROM employees;
SELECT * FROM emp_public;
DROP VIEW emp_public;
DROP VIEW IF EXISTS emp_public;   -- no error if missing`)}
${B('fixed', 'View names and department numbers were swapped', '<p>The notes made a view <i>it_staff</i> with dept 20 and <i>hr_staff</i> with dept 10. Here 10 = IT and 20 = HR. Also it_staff already exists as a Day 3 table, and tables and views share one namespace (ERROR 1050). So views get a <b>v_</b> prefix.</p>')}
<p>Views always show <b>current</b> data:</p>
${R('view_db', `CREATE VIEW v_it_staff AS SELECT emp_name, salary FROM employees WHERE dept_id = 10;
SELECT * FROM v_it_staff;                -- Arun, Bala, Gokul
INSERT INTO employees (emp_id, emp_name, salary, dept_id, manager_id) VALUES (9,'Indu',48000,10,1);
SELECT * FROM v_it_staff;                -- Indu appears automatically`)}`,
      },
      {
        h: 'Updating through a view, WITH CHECK OPTION',
        html: `
${R('view_db', `CREATE VIEW v_hr_staff AS
SELECT emp_id, emp_name, salary, dept_id FROM employees WHERE dept_id = 20;
UPDATE v_hr_staff SET salary = 42000 WHERE emp_name = 'Charu';
SELECT emp_name, salary FROM employees WHERE emp_name = 'Charu';   -- 42000 in the real table`)}
<p>A view is usually <b>not updatable</b> if it has GROUP BY, HAVING, aggregates, DISTINCT, UNION or complex joins:</p>
${R('view_db', `UPDATE dept_summary SET total_employees = 1 WHERE dept_name = 'IT';   -- ERROR 1288`, 'Needs dept_summary from the first box.')}
<p>Without a check option, this succeeds and Charu vanishes from the view (she moves to dept 10):</p>
${R('view_db', `UPDATE v_hr_staff SET dept_id = 10 WHERE emp_name = 'Charu';
SELECT * FROM v_hr_staff;`)}
<p><b>WITH CHECK OPTION</b> stops changes that would push a row outside the view's WHERE:</p>
${R('view_db', `UPDATE employees SET dept_id = 20 WHERE emp_id = 3;   -- put Charu back
CREATE OR REPLACE VIEW v_hr_staff AS
SELECT emp_id, emp_name, salary, dept_id FROM employees WHERE dept_id = 20
WITH CHECK OPTION;
UPDATE v_hr_staff SET dept_id = 10 WHERE emp_name = 'Charu';   -- ERROR 1369`)}
<p>WITH LOCAL CHECK OPTION checks only this view; WITH CASCADED CHECK OPTION (the default) also checks the views it is built on.</p>
${T(['Advantages', 'Limitations'], [['Simplifies complex queries', 'Some views cannot be updated'], ['Improves data security', 'Complex views can be slow'], ['Query reuse', 'Depend on the base tables'], ['Custom access per user', 'No index on a view (it uses the base table indexes)']])}`,
      },
      {
        h: 'Indexes: what and how',
        html: `
<p>An <b>index</b> lets MySQL find rows without scanning the whole table, like the index at the back of a 500-page textbook. InnoDB uses B-tree indexes.</p>
${B('plain', 'Index words', `<ul><li><b>B-tree</b>: values are kept sorted in a short, wide tree of pages, so every search takes the same few steps (about 3 or 4 even for millions of rows). Its inventors, Rudolf Bayer and Edward McCreight (1970s, Boeing), never said what the B stands for; "balanced" is the easy way to remember it, because every branch is the same height.</li><li><b>Full table scan</b>: reading every row from first to last because there is no useful index.</li><li><b>Composite index</b>: one index on two or more columns together, used from the leftmost column.</li><li><b>Clustered</b>: in InnoDB the rows themselves are stored in primary key order, so the primary key index <i>is</i> the table.</li><li><b>Cardinality</b> (for an index): how many different values the column has. High cardinality (emails) makes a great index; low (gender, status) a weak one.</li></ul>`)}
${T(['Index type', 'Description'], [['Primary key', 'Created automatically; no duplicates, no NULL'], ['Unique', 'No duplicate values'], ['Normal', 'Speeds up searches; duplicates allowed'], ['Composite', 'Two or more columns'], ['Full-text', 'Searching words in text'], ['Clustered', 'In InnoDB the primary key index IS the table'], ['Secondary', 'Any other index; each entry stores the primary key']])}
${R('view_db', `CREATE INDEX idx_emp_name ON employees (emp_name);              -- normal
CREATE INDEX idx_dept_salary ON employees (dept_id, salary);      -- composite
ALTER TABLE employees ADD INDEX idx_salary (salary);              -- using ALTER
SHOW INDEX FROM employees;`)}
${RC('view_db', `CREATE UNIQUE INDEX idx_unique_name ON employees (emp_name);
INSERT INTO employees (emp_id, emp_name) VALUES (30, 'Arun');    -- ERROR 1062
DROP INDEX idx_unique_name ON employees;`)}
${B('fixed', 'A unique index on a name is a demo, not a design', '<p>Two different people share a name in real life. Never make a name column unique.</p>')}
${R('view_db', `DROP INDEX idx_emp_name ON employees;
ALTER TABLE employees DROP INDEX idx_salary;`)}`,
      },
      {
        h: 'EXPLAIN: see what MySQL will do',
        html: `
<p><b>EXPLAIN</b> asks MySQL to describe its <b>plan</b> (the steps the optimizer chose) without running the query. <b>EXPLAIN ANALYZE</b> runs it too and reports the real time and row counts.</p>
${R('view_db', `EXPLAIN SELECT * FROM employees WHERE emp_name = 'Charu';
CREATE INDEX idx_emp_name ON employees (emp_name);
EXPLAIN SELECT * FROM employees WHERE emp_name = 'Charu';`)}
${T(['Column', 'Meaning'], [['type', 'Access method'], ['possible_keys', 'Indexes that could be used'], ['key', 'The index chosen (NULL = none)'], ['rows', 'Estimated rows to examine'], ['Extra', 'Using where, Using index, Using filesort']])}
<p>Common <b>type</b> values, best to worst: <b>const</b> (one row by primary/unique key), <b>ref</b> (non-unique index lookup), <b>range</b> (index range scan), <b>index</b> (full index scan), <b>ALL</b> (full table scan).</p>
${B('lab', 'Browser lab difference', '<p>Here EXPLAIN is translated from SQLite\'s query plan into MySQL-style columns, and the raw plan is shown in an extra browser_plan column. Real MySQL may decide differently on tiny tables: scanning 8 rows can be cheaper than an index.</p>')}
<h4>Composite indexes and the left-most prefix rule</h4>
${T(['Condition with INDEX (dept_id, salary)', 'Index usage'], [['WHERE dept_id = 20', 'Can use it'], ['WHERE dept_id = 20 AND salary = 50000', 'Uses both columns'], ['WHERE salary = 50000', 'Usually cannot use it']])}
${B('trick', 'The phone book', '<p>A composite index is a phone book sorted by surname, then first name. You can look up "Kumar" or "Kumar, Asha", but not everyone named "Asha".</p>')}
<h4>When an index is NOT used</h4>
${T(['Situation', 'Example', 'Why'], [['Function on the column', "WHERE UPPER(emp_name) = 'CHARU'", 'The index stores the raw value'], ['Leading wildcard', "LIKE '%aru'", "A sorted index can't start in the middle ('Cha%' is fine)"], ['Small table', '8 rows', 'Scanning is cheaper'], ['Low selectivity', 'A column with 2 values', 'The index does not narrow much']])}
${B('fixed', 'UPPER() is usually unnecessary', "<p>With the default _ci collation, emp_name = 'charu' already matches 'Charu', so UPPER() only hurts. MySQL 8.0.13+ supports functional indexes if you really need one: CREATE INDEX idx_up ON employees ((UPPER(emp_name)));</p>")}
${T(['Advantages', 'Disadvantages'], [['Faster searching', 'Extra storage'], ['Faster joins, sorting, filtering', 'Slower INSERT, UPDATE, DELETE'], ['Better efficiency', 'Too many indexes hurt']])}`,
      },
      {
        h: 'Demo: 100,000 rows with and without an index',
        html: `
${B('fixed', 'Run the recursion setting first', '<p>The original set cte_max_recursion_depth after the INSERT. In that order you get ERROR 3636 (recursion aborted after 1001 iterations).</p>')}
${R('view_db', `SET SESSION cte_max_recursion_depth = 100000;
DROP TABLE IF EXISTS big_test;
CREATE TABLE big_test (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50), score INT);
INSERT INTO big_test (name, score)
WITH RECURSIVE numbers AS (
  SELECT 0 AS n UNION ALL SELECT n + 1 FROM numbers WHERE n < 99999
)
SELECT CONCAT('user', n), n % 100 FROM numbers;
SELECT COUNT(*) FROM big_test;   -- 100000`, 'Takes about a second in the browser.')}
${R('view_db', `EXPLAIN ANALYZE SELECT * FROM big_test WHERE name = 'user77777';   -- no index: scans all rows
CREATE INDEX idx_name ON big_test (name);
EXPLAIN ANALYZE SELECT * FROM big_test WHERE name = 'user77777';   -- index lookup`)}
${W('index-race')}
${T(['Query', 'type', 'key', 'rows'], [["name = 'user77777', no index", 'ALL', 'NULL', '100000'], ['same, with idx_name', 'ref', 'idx_name', '1'], ["name LIKE '%7777' (leading wildcard)", 'ALL', 'NULL', '100000'], ["UPPER(name) = 'USER77777'", 'ALL', 'NULL', '100000']])}
${T(['Feature', 'Views', 'Indexes'], [['Purpose', 'Simplify and secure access', 'Speed up retrieval'], ['Structure', 'Virtual table', 'Lookup structure'], ['Stores data', 'Only the query', 'Index entries'], ['Built on', 'A SELECT', 'Table columns'], ['Main benefit', 'Simplicity, security', 'Performance']])}`,
      },
      {
        h: 'Cybersecurity corner: Day 8',
        html: `
${B('cyber', 'Views are a least-privilege tool', '<p>Give an analyst a view, not the table. A view can mask data and a restricted account can read only that view.</p>')}
${R('view_db', `CREATE TABLE staff (id INT PRIMARY KEY, name VARCHAR(30), phone VARCHAR(16));
INSERT INTO staff VALUES (1, 'Asha', '9876543210'), (2, 'Ravi', '9123456789');
CREATE VIEW v_staff_masked AS
SELECT id, name, CONCAT(LEFT(phone, 2), '******', RIGHT(phone, 2)) AS phone_masked FROM staff;
SELECT * FROM v_staff_masked;   -- 98******10`)}
<p><b>Masking</b> = showing only part of a value (98******10) so people can recognise it without seeing all of it.</p>
${C(`CREATE USER 'analyst'@'localhost' IDENTIFIED BY 'a-long-unique-passphrase-here';
GRANT SELECT ON view_db.v_staff_masked TO 'analyst'@'localhost';
-- tested on real MySQL: analyst can read the view, but SELECT on staff gives ERROR 1142`, 'on a real server')}
${B('plain', 'DEFINER and INVOKER', '<p>The <b>definer</b> is the account that <i>created</i> the view or procedure. The <b>invoker</b> is the account that <i>uses</i> it. SQL SECURITY DEFINER runs with the creator\'s rights; SQL SECURITY INVOKER runs with the caller\'s rights. <b>GRANT</b> gives a right, <b>REVOKE</b> takes it back.</p>')}
<ul><li><b>Watch the view\'s security mode.</b> By default a view runs with SQL SECURITY DEFINER: the creator\'s rights. If an admin created it, users gain access through it. Consider SQL SECURITY INVOKER for untrusted viewers, and review DEFINERs in audits. A user who is also granted the base table can bypass the view.</li><li><b>Indexes make log search practical.</b> A composite index like (src_ip, event_time) on auth_logs turns "all events for this IP in this hour" from a scan into a lookup.</li><li><b>Slow queries can be an attack.</b> Hammering a database with heavy unindexed queries is an application-layer denial of service. Use the slow query log and EXPLAIN during performance incidents.</li><li><b>Leading-wildcard hunts are expensive.</b> LIKE \'%mimikatz%\' over a huge table is slow; that is why SIEMs index fields.</li><li><b>Unique indexes enforce integrity</b>, for example one account per email, which also helps stop duplicate-account abuse.</li></ul>
${R('soc_lab', `EXPLAIN SELECT * FROM auth_logs WHERE src_ip = '203.0.113.10' AND event_time >= '2026-11-20 09:00:00';`)}`,
      },
    ],
    exercises: [
      { id: 'd8e1', title: 'A high_paid view', task: 'Create a view <code>high_paid</code> showing <code>emp_name</code> and <code>salary</code> of employees earning more than 45,000.', starter: 'CREATE VIEW high_paid AS\n', solution: 'CREATE VIEW high_paid AS SELECT emp_name, salary FROM employees WHERE salary > 45000;', check: { type: 'state', verify: 'SELECT * FROM high_paid ORDER BY emp_name;' }, hint: 'CREATE VIEW name AS SELECT ...;' },
      { id: 'd8e2', title: 'Employee and manager view', task: 'Create a view <code>emp_manager_view</code> with columns <code>employee</code> and <code>manager</code> (manager name, NULL for the top boss).', starter: '', solution: 'CREATE VIEW emp_manager_view AS SELECT e.emp_name AS employee, m.emp_name AS manager FROM employees e LEFT JOIN employees m ON e.manager_id = m.emp_id;', check: { type: 'state', verify: 'SELECT employee, manager FROM emp_manager_view ORDER BY employee;' }, hint: 'Self LEFT JOIN with aliases AS employee, AS manager.' },
      { id: 'd8e3', title: 'Protect a view', task: 'Create <code>v_finance</code> showing emp_id, emp_name, salary, dept_id of dept 30, so that nobody can move a row out of dept 30 through the view. Then prove it: try to set Elan\'s dept_id to 10 through the view.', starter: '', solution: "CREATE VIEW v_finance AS SELECT emp_id, emp_name, salary, dept_id FROM employees WHERE dept_id = 30 WITH CHECK OPTION;\nUPDATE v_finance SET dept_id = 10 WHERE emp_id = 5;", check: { type: 'error', code: 1369 }, mustUse: [['WITH\\s+(CASCADED\\s+|LOCAL\\s+)?CHECK\\s+OPTION', 'Add WITH CHECK OPTION.']], hint: 'The UPDATE should fail with 1369.' },
      { id: 'd8e4', title: 'Composite index', task: 'Create a composite index <code>idx_dept_salary</code> on employees (dept_id, salary), then show the indexes of employees.', starter: '', solution: 'CREATE INDEX idx_dept_salary ON employees (dept_id, salary);\nSHOW INDEX FROM employees;', check: { type: 'result' }, hint: 'CREATE INDEX name ON table (col1, col2);' },
      { id: 'd8e5', title: 'Make EXPLAIN use an index', task: "Run <code>EXPLAIN SELECT * FROM employees WHERE salary &gt; 60000;</code> so that the <code>key</code> column is not NULL. (You need to create the right index first.)", starter: 'EXPLAIN SELECT * FROM employees WHERE salary > 60000;\n', solution: 'CREATE INDEX idx_salary ON employees (salary);\nEXPLAIN SELECT * FROM employees WHERE salary > 60000;', check: { type: 'result', cols: [0, 3, 5] }, hint: 'An index whose first column is salary. Name it idx_salary.' },
    ],
    quiz: [
      { q: 'Does a normal view store data?', opts: ['Yes, a copy', 'No, only the query', 'Only indexes', 'Only on disk'], a: 1, why: 'It fetches fresh data from the base tables every time.' },
      { q: 'Does dropping a view delete the table data?', opts: ['Yes', 'No', 'Only with CASCADE', 'Only the view rows'], a: 1, why: 'The base table is untouched.' },
      { q: 'WITH CHECK OPTION does what?', opts: ['Speeds up the view', 'Rejects changes through the view that break its WHERE (1369)', 'Checks syntax', 'Adds an index'], a: 1, why: 'Rows cannot be pushed out of the view.' },
      { q: 'Why can WHERE salary = 50000 not use INDEX (dept_id, salary)?', opts: ['Salary is not indexed at all', 'Left-most prefix rule: dept_id must come first', 'Indexes do not work on numbers', 'It needs LIKE'], a: 1, why: 'Like a phone book sorted by surname first.' },
      { q: "Which WHERE can use a normal index on name?", opts: ["LIKE '%aru'", "UPPER(name) = 'ARU'", "LIKE 'Aru%'", "LIKE '%a%'"], a: 2, why: 'Only a fixed prefix lets the sorted index jump in.' },
      { q: 'In EXPLAIN, which type is the worst?', opts: ['const', 'ref', 'range', 'ALL'], a: 3, why: 'ALL means a full table scan.' },
      { q: 'A view created by an admin with SQL SECURITY DEFINER means?', opts: ['It runs with the caller\'s rights', 'It runs with the creator\'s rights', 'Nobody can read it', 'It is encrypted'], a: 1, why: 'Review DEFINERs during audits.' },
    ],
  });

  /* ================================================================ DAY 9 */
  QC.day({
    n: 9,
    id: 'procedures',
    db: 'day9_db',
    title: 'Procedures, functions, triggers and transactions',
    short: 'Procedures',
    mins: 70,
    goals: ['Write stored procedures with IN, OUT and IF', 'Write stored functions and use them in SELECT', 'Create BEFORE and AFTER triggers with NEW and OLD', 'Run transactions with COMMIT, ROLLBACK and SAVEPOINT', 'Combine a procedure with a transaction, and use prepared statements against SQL injection'],
    sections: [
      {
        h: 'Setup and stored procedures',
        html: `
${C(`CREATE TABLE employees (
  emp_id INT PRIMARY KEY AUTO_INCREMENT, emp_name VARCHAR(50),
  department VARCHAR(30), salary DECIMAL(10,2)
);
INSERT INTO employees (emp_name, department, salary) VALUES
 ('Anu','IT',50000),('Ravi','HR',40000),('Meena','IT',60000),('Karthik','Finance',55000);
-- plus the accounts table used later today`, 'day9_db (already loaded)')}
<p>A <b>stored procedure</b> is a named, saved block of SQL that you run with CALL. (<i>Stored</i> = saved inside the database server; <i>procedure</i> = a set of steps, like a recipe.) Write once, run many times. Why: no rewriting, fewer network round trips, one place to change, and you can let users run the procedure without touching the table.</p>
${B('fixed', '"It runs faster" is overstated', '<p>In MySQL the gain is mostly fewer round trips and reuse within a connection; MySQL does not keep a pre-compiled plan like some systems. In interviews, promise reuse, consistency and access control, not speed.</p>')}
<p>MySQL normally ends a command at ${K(';')}. A procedure body has many ${K(';')}, so we switch the delimiter to ${K('//')} and back. DELIMITER is a client command (mysql CLI, Workbench, and this site), not SQL. A <b>delimiter</b> is the symbol that marks where one command ends.</p>
${B('plain', 'Words inside a procedure', `<ul><li><b>BEGIN ... END</b>: the start and end of the procedure's body.</li><li><b>Parameter</b>: a value passed into or out of the procedure, like <code>p_dept</code>.</li><li><b>DECLARE</b>: create a local variable that exists only while the procedure runs.</li><li><b>@result</b>: a <i>user variable</i>, which lives until you disconnect. Its name always starts with @.</li><li><b>SELECT ... INTO</b>: store a query's answer in a variable instead of showing it.</li><li><b>Round trip</b>: one message from your app to the server and back. Fewer round trips = less waiting.</li></ul>`)}
${R('day9_db', `DELIMITER //
CREATE PROCEDURE show_all_employees()
BEGIN
  SELECT * FROM employees;
END //
DELIMITER ;
CALL show_all_employees();`)}
${T(['Type', 'Meaning'], [['IN', 'Value you send in (the default)'], ['OUT', 'Value the procedure sends back'], ['INOUT', 'Goes in, comes back changed']])}
${R('day9_db', `DELIMITER //
CREATE PROCEDURE get_by_department(IN p_dept VARCHAR(30))
BEGIN
  SELECT * FROM employees WHERE department = p_dept;
END //
CREATE PROCEDURE count_employees(OUT total INT)
BEGIN
  SELECT COUNT(*) INTO total FROM employees;
END //
CREATE PROCEDURE check_salary(IN p_id INT)
BEGIN
  DECLARE sal DECIMAL(10,2);
  SELECT salary INTO sal FROM employees WHERE emp_id = p_id;
  IF sal >= 55000 THEN SELECT 'High salary' AS category;
  ELSEIF sal >= 45000 THEN SELECT 'Medium salary' AS category;
  ELSE SELECT 'Low salary' AS category;
  END IF;
END //
DELIMITER ;
CALL get_by_department('IT');            -- Anu, Meena
CALL count_employees(@result);
SELECT @result;                          -- 4 (@result is a user variable)
CALL check_salary(1);                    -- Medium salary (Anu earns 50000)`)}
${B('fixed', 'Prefix parameters so they never clash with columns', '<p>The notes used dept_name and id as parameter names. If a table has a column with the same name, MySQL silently prefers the column and gives wrong results. Prefix them: p_dept, p_id.</p>')}
${R('day9_db', `SHOW PROCEDURE STATUS WHERE Db = 'day9_db';
SHOW CREATE PROCEDURE get_by_department;
DROP PROCEDURE IF EXISTS get_by_department;`)}`,
      },
      {
        h: 'Stored functions',
        html: `
<p>A <b>function</b> returns exactly one value and is used inside a query.</p>
${T(['Point', 'Procedure', 'Function'], [['Called with', 'CALL', 'Inside a query'], ['Returns', 'Optional; many values via OUT', 'Exactly one value'], ['Parameters', 'IN, OUT, INOUT', 'IN only'], ['Used for', 'Doing tasks (insert, update)', 'Calculations']])}
${R('day9_db', `DELIMITER //
CREATE FUNCTION annual_salary(monthly DECIMAL(10,2))
RETURNS DECIMAL(12,2)
DETERMINISTIC
BEGIN
  RETURN monthly * 12;
END //
CREATE FUNCTION grade(sal DECIMAL(10,2))
RETURNS VARCHAR(10)
DETERMINISTIC
BEGIN
  DECLARE result VARCHAR(10);
  IF sal >= 55000 THEN SET result = 'A';
  ELSEIF sal >= 45000 THEN SET result = 'B';
  ELSE SET result = 'C';
  END IF;
  RETURN result;
END //
DELIMITER ;
SELECT emp_name, salary, annual_salary(salary) AS yearly, grade(salary) AS grade FROM employees;`)}
<p><b>DETERMINISTIC</b> means the same input always gives the same output (it is <i>determined</i> by the input alone). <code>annual_salary(50000)</code> is always 600000. A function that uses NOW() or RAND() is NOT DETERMINISTIC.</p>
${B('fixed', 'Do not casually enable log_bin_trust_function_creators', '<p>The notes said to run SET GLOBAL log_bin_trust_function_creators = 1 when you see a binary-logging error. That error appears when a function does not declare DETERMINISTIC, NO SQL or READS SQL DATA. Declare the right characteristic instead; the global flag lowers a safety check.</p>')}`,
      },
      {
        h: 'Triggers',
        html: `
<p>A <b>trigger</b> runs automatically when INSERT, UPDATE or DELETE happens on a table. You never call it. <b>NEW.col</b> is the new value (INSERT, UPDATE); <b>OLD.col</b> is the old value (UPDATE, DELETE). MySQL triggers are row-level (FOR EACH ROW).</p>
${T(['Timing', 'Use'], [['BEFORE INSERT / UPDATE / DELETE', 'Validate or fix data before saving'], ['AFTER INSERT / UPDATE / DELETE', 'Write a log after the change']])}
<h4>BEFORE INSERT: validate</h4>
${R('day9_db', `DELIMITER //
CREATE TRIGGER before_emp_insert BEFORE INSERT ON employees FOR EACH ROW
BEGIN
  IF NEW.salary < 0 THEN
    SET NEW.salary = 0;
  END IF;
END //
DELIMITER ;
INSERT INTO employees (emp_name, department, salary) VALUES ('Test', 'IT', -500);
SELECT emp_name, salary FROM employees WHERE emp_name = 'Test';   -- saved as 0`)}
${B('fixed', 'The description did not match the trigger', '<p>The heading said "stop a negative salary", but the code silently changes it to 0. Silently rewriting data hides mistakes. To truly stop it, reject the insert with SIGNAL:</p>')}
${R('day9_db', `DROP TRIGGER before_emp_insert;
DELIMITER //
CREATE TRIGGER before_emp_insert BEFORE INSERT ON employees FOR EACH ROW
BEGIN
  IF NEW.salary < 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Salary cannot be negative';
  END IF;
END //
DELIMITER ;
INSERT INTO employees (emp_name, department, salary) VALUES ('Test2', 'IT', -500);   -- ERROR 1644`)}
${B('plain', 'Decoding SIGNAL SQLSTATE \'45000\'', `<ul><li><b>SIGNAL</b> = raise an error on purpose, which stops the statement.</li><li><b>SQLSTATE</b>: a five-character error code defined by the SQL standard, the same on every database. The first two characters are the class (23 = constraint problem, 42 = syntax or access problem).</li><li><b>'45000'</b> means "unhandled user-defined exception": an error <i>you</i> invented. MySQL reports it as error 1644.</li><li><b>MESSAGE_TEXT</b>: the message the user sees.</li><li><b>Trigger</b>: like a mousetrap's trigger, it fires by itself when something happens. <b>FOR EACH ROW</b> = it fires once per changed row.</li></ul>`)}
<h4>AFTER UPDATE: audit log</h4>
${R('day9_db', `CREATE TABLE salary_log (
  log_id INT PRIMARY KEY AUTO_INCREMENT, emp_id INT,
  old_salary DECIMAL(10,2), new_salary DECIMAL(10,2),
  changed_at DATETIME, changed_by VARCHAR(100)
);
DELIMITER //
CREATE TRIGGER after_salary_update AFTER UPDATE ON employees FOR EACH ROW
BEGIN
  IF NOT (OLD.salary <=> NEW.salary) THEN
    INSERT INTO salary_log (emp_id, old_salary, new_salary, changed_at, changed_by)
    VALUES (OLD.emp_id, OLD.salary, NEW.salary, NOW(), CURRENT_USER());
  END IF;
END //
DELIMITER ;
UPDATE employees SET salary = 65000 WHERE emp_id = 1;
SELECT emp_id, old_salary, new_salary, changed_by FROM salary_log;   -- 1 | 50000 | 65000 | root@localhost`)}
${B('fixed', 'Two upgrades to the audit trigger', '<ul><li>OLD.salary &lt;&gt; NEW.salary is NULL-unsafe: if either is NULL, no log row is written. Use the NULL-safe <code>&lt;=&gt;</code>.</li><li>An audit log must say <b>who</b> changed the data: CURRENT_USER().</li></ul>')}
<h4>AFTER DELETE: keep deleted data</h4>
${R('day9_db', `CREATE TABLE deleted_employees (emp_id INT, emp_name VARCHAR(50), deleted_at DATETIME);
DELIMITER //
CREATE TRIGGER after_emp_delete AFTER DELETE ON employees FOR EACH ROW
BEGIN
  INSERT INTO deleted_employees VALUES (OLD.emp_id, OLD.emp_name, NOW());
END //
DELIMITER ;
DELETE FROM employees WHERE emp_id = 2;
SELECT * FROM deleted_employees;`)}
${B('lab', 'Browser lab difference', '<p>The engine underneath cannot change NEW values before saving, so a BEFORE trigger that uses SET NEW.col is emulated by fixing the row straight after it is saved. The result is the same; only the timing differs. SIGNAL in a BEFORE trigger works exactly like MySQL.</p>')}`,
      },
      {
        h: 'Transactions and SAVEPOINT',
        html: `
${T(['Command', 'Purpose'], [['START TRANSACTION', 'Begin'], ['COMMIT', 'Save'], ['ROLLBACK', 'Undo all'], ['SAVEPOINT name', 'Mark a point'], ['ROLLBACK TO name', 'Undo only back to that point']])}
<p><b>Autocommit</b> (automatic commit: each statement is saved the moment it finishes) is ON by default (SELECT @@autocommit; returns 1). <code>@@</code> marks a system variable, a server setting. SET autocommit = 0; makes you COMMIT by hand; SET autocommit = 1; restores it.</p>
${C(`CREATE TABLE accounts (
  acc_id INT PRIMARY KEY, holder VARCHAR(30) NOT NULL,
  balance DECIMAL(10,2) NOT NULL,
  CONSTRAINT chk_balance CHECK (balance >= 0)
);
INSERT INTO accounts VALUES (1,'Anu',10000),(2,'Ravi',5000);`, 'already in day9_db')}
${W('bank-transfer')}
${R('day9_db', `START TRANSACTION;
UPDATE accounts SET balance = balance - 2000 WHERE acc_id = 1;
UPDATE accounts SET balance = balance + 2000 WHERE acc_id = 2;
COMMIT;                                     -- Anu 8000, Ravi 7000
START TRANSACTION;
UPDATE accounts SET balance = balance - 3000 WHERE acc_id = 1;
SELECT * FROM accounts;                     -- you see 5000 (only in your session)
ROLLBACK;                                   -- back to 8000
START TRANSACTION;
UPDATE accounts SET balance = balance + 500 WHERE acc_id = 1;
SAVEPOINT step1;
UPDATE accounts SET balance = balance + 500 WHERE acc_id = 2;
ROLLBACK TO step1;                          -- undoes only the second update
COMMIT;
SELECT * FROM accounts;                     -- Anu 8500, Ravi 7000`, 'Run on a fresh day9_db (Reset in the side panel) to get exactly these numbers.')}`,
      },
      {
        h: 'Procedure plus transaction: transfer_money',
        html: `
${R('day9_db', `DELIMITER //
CREATE PROCEDURE transfer_money(IN from_acc INT, IN to_acc INT, IN amt DECIMAL(10,2))
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SELECT 'Transfer failed, rolled back' AS message;
  END;
  IF amt <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Amount must be positive';
  END IF;
  START TRANSACTION;
  UPDATE accounts SET balance = balance - amt WHERE acc_id = from_acc;
  UPDATE accounts SET balance = balance + amt WHERE acc_id = to_acc;
  COMMIT;
  SELECT 'Transfer successful' AS message;
END //
DELIMITER ;
CALL transfer_money(1, 2, 1000);     -- Transfer successful
CALL transfer_money(1, 2, 99999);    -- Transfer failed, rolled back (CHECK blocks the overdraft)
CALL transfer_money(1, 2, -50);      -- rejected
SELECT * FROM accounts;`)}
${B('fixed', 'The original transfer let an account go hugely negative', '<p>With no CHECK and no balance test, CALL transfer_money(1, 2, 99999) said "Transfer successful" and left -89,999 and +104,999. The error handler only fires on an SQL error, and nothing raised one. The version above adds CHECK (balance &gt;= 0), so the debit raises 3819 and the handler rolls back, and it rejects zero or negative amounts.</p>')}
${T(['Object', 'Runs when', 'Returns', 'Key command'], [['Procedure', 'You CALL it', 'Optional', 'CREATE PROCEDURE'], ['Function', 'Used inside a query', 'One value', 'CREATE FUNCTION'], ['Trigger', 'Automatically on INSERT / UPDATE / DELETE', 'Nothing', 'CREATE TRIGGER'], ['Transaction', 'You start it', 'Nothing', 'START TRANSACTION, COMMIT, ROLLBACK']])}`,
      },
      {
        h: 'Cybersecurity corner: Day 9',
        html: `
${B('cyber', 'Prepared statements: the real fix for SQL injection', '<p>The vulnerable pattern builds SQL by joining strings. A prepared statement sends the query <b>shape</b> and the <b>values</b> separately, so input can never become SQL. Your app\'s driver does the same with ? placeholders.</p>')}
${R('soc_lab', `PREPARE stmt FROM 'SELECT username, status FROM auth_logs WHERE src_ip = ? AND status = ?';
SET @ip = '198.51.100.7'; SET @st = 'SUCCESS';
EXECUTE stmt USING @ip, @st;          -- asha | SUCCESS
SET @ip = "' OR '1'='1";
EXECUTE stmt USING @ip, @st;          -- nothing: the attack is just a strange IP string
DEALLOCATE PREPARE stmt;`)}
<p><b>PREPARE</b> = get the query shape ready, with <code>?</code> as placeholders. <b>EXECUTE ... USING</b> = run it with these values. <b>DEALLOCATE</b> = throw the prepared query away and free its memory. <b>Dynamic SQL</b> = SQL text built while the program runs.</p>
<p>Caution: a stored procedure that builds dynamic SQL with CONCAT() and runs it is injectable again. Use ? and USING inside procedures too. See it side by side in the <a href="#/labs/sqli">SQL injection lab</a>.</p>
<p><b>Procedures as an access boundary:</b> grant EXECUTE on one procedure and nothing on the tables. Tested on real MySQL: the user could CALL get_failed_logins(...) but got ERROR 1142 on auth_logs directly.</p>
${R('soc_lab', `DELIMITER //
CREATE PROCEDURE get_failed_logins(IN p_ip VARCHAR(15))
BEGIN
  SELECT event_time, username FROM auth_logs WHERE src_ip = p_ip AND status = 'FAILED';
END //
DELIMITER ;
CALL get_failed_logins('198.51.100.7');`)}
${C(`GRANT EXECUTE ON PROCEDURE soc_lab.get_failed_logins TO 'analyst'@'localhost';`, 'on a real server')}
<p><b>Triggers: your audit tool and an attacker's hiding place.</b> Anyone with the TRIGGER privilege can create a trigger that quietly copies data or keeps a backdoor (persistence). During an investigation, review them:</p>
${R('day9_db', `SELECT TRIGGER_NAME, EVENT_OBJECT_TABLE, ACTION_TIMING, EVENT_MANIPULATION, DEFINER
FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA = 'day9_db';
SELECT ROUTINE_NAME, DEFINER, SECURITY_TYPE FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = 'day9_db';`)}
<ul><li>An in-database audit table can be edited by a privileged user. A serious audit trail goes to a separate, append-only system (SIEM or audit plugin).</li><li><b>Reject, do not silently fix, bad input.</b> Silent corrections hide both bugs and attacks.</li><li><b>Race conditions:</b> two sessions checking and spending the same balance at once is a double-spend. Lock the row with SELECT ... FOR UPDATE inside the transaction, and keep the CHECK as the final safety net.</li></ul>`,
      },
    ],
    exercises: [
      { id: 'd9e1', title: 'Procedure with IN', task: 'Create a procedure <code>emp_above(IN p_min DECIMAL(10,2))</code> that selects <code>emp_name, salary</code> of employees earning more than p_min. Then <code>CALL emp_above(52000);</code>', starter: 'DELIMITER //\nCREATE PROCEDURE emp_above(IN p_min DECIMAL(10,2))\nBEGIN\n  \nEND //\nDELIMITER ;\nCALL emp_above(52000);\n', solution: 'DELIMITER //\nCREATE PROCEDURE emp_above(IN p_min DECIMAL(10,2))\nBEGIN\n  SELECT emp_name, salary FROM employees WHERE salary > p_min;\nEND //\nDELIMITER ;\nCALL emp_above(52000);', check: { type: 'result' }, hint: 'Inside BEGIN ... END: SELECT emp_name, salary FROM employees WHERE salary > p_min;' },
      { id: 'd9e2', title: 'Function: bonus', task: 'Create a function <code>bonus(sal DECIMAL(10,2))</code> RETURNS DECIMAL(10,2) DETERMINISTIC that returns 10% of the salary. Then show <code>emp_name, bonus(salary)</code> for all employees.', starter: 'DELIMITER //\nCREATE FUNCTION bonus(sal DECIMAL(10,2))\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n  \nEND //\nDELIMITER ;\n', solution: 'DELIMITER //\nCREATE FUNCTION bonus(sal DECIMAL(10,2))\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n  RETURN sal * 0.10;\nEND //\nDELIMITER ;\nSELECT emp_name, bonus(salary) FROM employees;', check: { type: 'result' }, hint: 'RETURN sal * 0.10;' },
      { id: 'd9e3', title: 'Reject bad input', task: "Create a BEFORE INSERT trigger <code>before_emp_name</code> on employees that raises SQLSTATE '45000' with the message 'Name required' when NEW.emp_name IS NULL. Then prove it by inserting a row with no name.", starter: '', solution: "DELIMITER //\nCREATE TRIGGER before_emp_name BEFORE INSERT ON employees FOR EACH ROW\nBEGIN\n  IF NEW.emp_name IS NULL THEN\n    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Name required';\n  END IF;\nEND //\nDELIMITER ;\nINSERT INTO employees (department, salary) VALUES ('IT', 1000);", check: { type: 'error', code: 1644 }, mustUse: [['SIGNAL', 'Use SIGNAL SQLSTATE ...']], hint: "IF NEW.emp_name IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Name required'; END IF;" },
      { id: 'd9e4', title: 'Savepoint', task: 'In one transaction: add 1000 to account 1, set a SAVEPOINT <code>s1</code>, take 4000 from account 2, roll back to s1, then COMMIT. Account 1 should gain 1000 and account 2 should not change.', starter: 'START TRANSACTION;\n', solution: 'START TRANSACTION;\nUPDATE accounts SET balance = balance + 1000 WHERE acc_id = 1;\nSAVEPOINT s1;\nUPDATE accounts SET balance = balance - 4000 WHERE acc_id = 2;\nROLLBACK TO s1;\nCOMMIT;', check: { type: 'state', verify: 'SELECT * FROM accounts ORDER BY acc_id;' }, mustUse: [['SAVEPOINT', 'Use SAVEPOINT s1.'], ['ROLLBACK\\s+TO', 'Use ROLLBACK TO s1.']], hint: 'START TRANSACTION; UPDATE ...; SAVEPOINT s1; UPDATE ...; ROLLBACK TO s1; COMMIT;' },
      { id: 'd9e5', title: 'Prepared statement', db: 'soc_lab', task: '<b>soc_lab.</b> Prepare <code>q</code> as a SELECT of <code>event_time, username</code> from auth_logs where <code>src_ip = ?</code>. Set <code>@ip</code> to 10.0.0.15 and execute it.', starter: "PREPARE q FROM '...';\n", solution: "PREPARE q FROM 'SELECT event_time, username FROM auth_logs WHERE src_ip = ?';\nSET @ip = '10.0.0.15';\nEXECUTE q USING @ip;", check: { type: 'result' }, mustUse: [['PREPARE', 'Use PREPARE.'], ['USING\\s+@', 'Pass the value with USING @ip.']], hint: "PREPARE q FROM '... WHERE src_ip = ?'; SET @ip = '10.0.0.15'; EXECUTE q USING @ip;" },
    ],
    quiz: [
      { q: 'Procedure vs function?', opts: ['Same', 'A procedure is CALLed and can return many values; a function returns one value and is used in a query', 'A function is CALLed', 'Procedures cannot have parameters'], a: 1, why: 'Functions take IN parameters only.' },
      { q: 'Why DELIMITER //?', opts: ['It is faster', 'The body contains ; so the client needs another end-of-statement symbol', 'Required by InnoDB', 'To comment code'], a: 1, why: 'DELIMITER is a client command, not SQL.' },
      { q: 'What are NEW and OLD in a trigger?', opts: ['Table names', 'The new row values (INSERT/UPDATE) and the old values (UPDATE/DELETE)', 'Two variables you declare', 'Two transactions'], a: 1, why: 'INSERT has only NEW; DELETE has only OLD.' },
      { q: 'BEFORE vs AFTER trigger?', opts: ['Same', 'BEFORE can validate or change data before saving; AFTER reacts after (logging)', 'AFTER can change NEW', 'BEFORE runs once per statement'], a: 1, why: 'Use BEFORE + SIGNAL to reject bad data.' },
      { q: 'What does ROLLBACK TO step1 do?', opts: ['Undo everything', 'Undo only the changes after the savepoint', 'Commit up to step1', 'Delete the savepoint only'], a: 1, why: 'The transaction is still open afterwards.' },
      { q: 'Why was the original transfer_money unsafe?', opts: ['It used DELIMITER', 'No balance check, so an overdraft "succeeded"', 'It used a function', 'It had a CHECK'], a: 1, why: 'The handler only fires on SQL errors. The CHECK makes the overdraft an error.' },
      { q: 'Why are prepared statements safer than escaping input?', opts: ['They are faster', 'The query shape is fixed before values arrive, so values can never change the logic', 'They encrypt data', 'They hide errors'], a: 1, why: 'Escaping is easy to get wrong; parameters are structural.' },
    ],
  });
})();
