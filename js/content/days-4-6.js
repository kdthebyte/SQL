/* Days 4 to 6: SELECT, aggregates, joins. */
(function () {
  const { R, RC, C, B, T, W, K, D, G } = QC.h;

  /* ================================================================ DAY 4 */
  QC.day({
    n: 4,
    id: 'select',
    db: 'select_db',
    title: 'SELECT and filtering data',
    short: 'SELECT',
    mins: 55,
    goals: ['Pick columns, rename them with AS and remove duplicates with DISTINCT', 'Filter with WHERE, AND / OR / NOT, BETWEEN, IN, LIKE and IS NULL', 'Know why AND runs before OR (and why that matters for SQL injection)', 'Sort with ORDER BY and cut with LIMIT / OFFSET', 'Use a few everyday functions: CONCAT, UPPER, YEAR, IFNULL, CASE'],
    sections: [
      {
        h: 'Setup: a separate database',
        html: `
${B('fixed', 'The original Day 4 setup collided with Day 1', '<p>The notes ran <code>CREATE DATABASE company_db;</code> and <code>CREATE TABLE employees (...)</code> again. Both fail (1007 and 1050) because Day 1 already created them, and the new employees table has different columns. So Day 4 uses its own database, <b>select_db</b>.</p>')}
${C(`DROP DATABASE IF EXISTS select_db;
CREATE DATABASE select_db;
USE select_db;
CREATE TABLE employees (
  emp_id INT PRIMARY KEY,
  emp_name VARCHAR(50),
  department VARCHAR(30),
  salary DECIMAL(10,2),
  city VARCHAR(30),
  hire_date DATE
);
INSERT INTO employees VALUES
 (1,'Arun','IT',55000,'Coimbatore','2022-03-15'),  (2,'Meena','HR',42000,'Chennai','2021-07-01'),
 (3,'Karthik','IT',68000,'Bangalore','2020-01-20'),(4,'Divya','Finance',51000,'Coimbatore','2023-05-10'),
 (5,'Suresh','IT',47000,'Chennai','2022-11-25'),  (6,'Priya','HR',39000,'Madurai','2024-02-14'),
 (7,'Rahul','Finance',72000,'Bangalore','2019-09-03'),(8,'Anitha','IT',NULL,'Coimbatore','2024-06-30');`, 'select_db (already loaded)')}
<p>Anitha has a <b>NULL</b> salary on purpose. Watch where she appears and disappears today.</p>`,
      },
      {
        h: 'SELECT basics, AS and DISTINCT',
        html: `
<p>SELECT reads data and never changes it. It is the one command of <b>DQL</b> (Data Query Language; a <i>query</i> is a question). <code>*</code> is called the star or asterisk, and here it means "every column".</p>
${R('select_db', `SELECT * FROM employees;               -- all columns (* = all)`)}
${R('select_db', `SELECT emp_name, salary FROM employees;  -- only the columns you need`)}
<p>A <b>column alias</b> renames a column in the output only. The table does not change. <i>Alias</i> means "also known as", a nickname, and <b>AS</b> is the keyword that gives it.</p>
${R('select_db', `SELECT emp_name AS Employee_Name, salary AS Monthly_Salary FROM employees;`)}
${B('fixed', 'Where an alias works', "<p>An alias works in ORDER BY (and GROUP BY / HAVING in MySQL) but <b>not in WHERE</b>. If the alias has a space, wrap it in backticks: AS `Monthly Salary`.</p>")}
${R('select_db', `SELECT salary AS pay FROM employees WHERE pay > 50000;   -- ERROR 1054`)}
<p><b>DISTINCT</b> (distinct = different from each other) removes duplicate rows from the result.</p>
${R('select_db', `SELECT DISTINCT department FROM employees;   -- IT, HR, Finance (each once)`)}`,
      },
      {
        h: 'WHERE and operators',
        html: `
${T(['Operator', 'Meaning'], [['=', 'Equal'], ['!= or &lt;&gt;', 'Not equal'], ['&gt; &lt; &gt;= &lt;=', 'Greater, less, greater or equal, less or equal'], ['AND', 'Both must be true'], ['OR', 'At least one is true'], ['NOT', 'Reverses the condition']])}
${R('select_db', `SELECT * FROM employees WHERE department = 'IT' AND salary > 50000;`)}
${R('select_db', `SELECT emp_name, city FROM employees WHERE city = 'Chennai' OR city = 'Madurai';`)}
<h4>AND runs before OR</h4>
<p>Exactly like × before + in maths. Brackets change the answer:</p>
${R('select_db', `SELECT emp_name FROM employees
WHERE salary > 50000 OR city = 'Chennai' AND department = 'IT';      -- Arun, Karthik, Divya, Suresh, Rahul`)}
${R('select_db', `SELECT emp_name FROM employees
WHERE (salary > 50000 OR city = 'Chennai') AND department = 'IT';    -- Arun, Karthik, Suresh`)}
${B('trick', 'AND multiplies, OR adds', '<p>Multiplication happens first, so brackets decide the meaning. Always write the brackets you mean.</p>')}
${W('and-or')}`,
      },
      {
        h: 'BETWEEN, IN, LIKE and IS NULL',
        html: `
${R('select_db', `SELECT emp_name, salary FROM employees WHERE salary BETWEEN 45000 AND 60000;   -- inclusive: Arun, Divya, Suresh`)}
${R('select_db', `SELECT emp_name, hire_date FROM employees WHERE hire_date BETWEEN '2022-01-01' AND '2022-12-31';`)}
${R('select_db', `SELECT emp_name, city FROM employees WHERE city IN ('Chennai', 'Madurai', 'Bangalore');`)}
${R('select_db', `SELECT emp_name, city FROM employees WHERE city NOT IN ('Chennai', 'Madurai');`)}
${R('select_db', `SELECT emp_name FROM employees WHERE salary IS NULL;        -- Anitha`)}
<p><b>LIKE</b> compares text against a pattern. A <b>wildcard</b> is a symbol that stands for "any character", like a joker in a card game: ${K('%')} = zero or more characters, ${K('_')} = exactly one character. <b>BETWEEN</b> includes both ends. <b>IN</b> means "equal to any value in this list".</p>
${T(['Pattern', 'Matches', 'In our table'], [["'A%'", 'Starts with A', 'Arun, Anitha'], ["'%a'", 'Ends with a', 'Meena, Divya, Priya, Anitha'], ["'%an%'", 'Contains "an"', 'Anitha'], ["'_r%'", 'r is the 2nd letter', 'Arun, Priya']])}
${W('like-tester')}
${B('fixed', 'Three gaps that cause wrong answers', "<ul><li>LIKE is case-insensitive by default (collation ends in _ci): LIKE 'a%' also returns Arun and Anitha.</li><li>NOT IN and NULL: <code>x NOT IN (list)</code> returns no rows at all if the list contains NULL. Day 7 explains why.</li><li>NULL means unknown: <code>salary &gt; 50000</code> and <code>salary &lt;= 50000</code> <b>both</b> skip Anitha. A NULL never matches a normal comparison.</li></ul>")}
${R('select_db', `SELECT COUNT(*) AS above FROM employees WHERE salary > 50000;
SELECT COUNT(*) AS not_above FROM employees WHERE salary <= 50000;   -- 4 + 3 = 7, not 8!`)}`,
      },
      {
        h: 'ORDER BY and LIMIT',
        html: `
<p><b>ASC</b> = ascending: small to big, A to Z, old to new. It is the default. <b>DESC</b> = descending: big to small. <b>LIMIT</b> keeps only the first rows and <b>OFFSET</b> skips rows before that. (Careful: at the start of a statement, <code>DESC employees;</code> is short for DESCRIBE.)</p>
${R('select_db', `SELECT emp_name, salary FROM employees ORDER BY salary DESC;   -- highest first`)}
${R('select_db', `SELECT emp_name, department, salary FROM employees ORDER BY department ASC, salary DESC;   -- two-level sort`)}
${R('select_db', `SELECT emp_name, salary FROM employees ORDER BY salary DESC LIMIT 3;   -- top 3 paid`)}
${R('select_db', `SELECT emp_id, emp_name FROM employees LIMIT 3 OFFSET 2;   -- skip 2, show the next 3`)}
${B('fixed', 'NULL sorting and LIMIT syntax', "<ul><li>In MySQL, NULL sorts <b>first</b> in ASC and last in DESC. <code>ORDER BY salary ASC LIMIT 2</code> returns Anitha (NULL) then Priya. Add WHERE salary IS NOT NULL for real minimums.</li><li><code>LIMIT 2, 3</code> is valid MySQL but means offset 2, count 3, which is easy to reverse. Prefer <code>LIMIT 3 OFFSET 2</code>.</li></ul>")}
${R('select_db', `SELECT emp_name, salary FROM employees ORDER BY salary ASC LIMIT 2;`)}
<p>The order you <b>write</b> a SELECT in: SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT.</p>
${R('select_db', `SELECT DISTINCT city
FROM employees
WHERE salary IS NOT NULL
ORDER BY city ASC
LIMIT 3;          -- Bangalore, Chennai, Coimbatore`)}
${B('exam', 'Two classic questions', '<p>"What is the difference between = and IS?" = compares values; IS NULL tests for a missing value. "Is BETWEEN inclusive?" Yes, both ends.</p>')}`,
      },
      {
        h: 'Everyday functions (bonus)',
        html: `
<p>Not in the notes, but you will use them in every job. <b>CONCAT</b> = concatenate, join texts end to end. <b>IFNULL(x, 0)</b> = "if x is NULL, use 0 instead". <b>CASE</b> = an if/else inside a query.</p>
${R('select_db', `SELECT emp_name,
       UPPER(emp_name)               AS shout,
       LENGTH(emp_name)              AS letters,
       CONCAT(emp_name, ' - ', city) AS label,
       YEAR(hire_date)               AS joined_year,
       IFNULL(salary, 0)             AS salary_or_zero
FROM employees;`)}
${R('select_db', `SELECT emp_name, salary,
  CASE
    WHEN salary >= 60000 THEN 'High'
    WHEN salary >= 45000 THEN 'Mid'
    WHEN salary IS NULL  THEN 'Unknown'
    ELSE 'Low'
  END AS band
FROM employees
ORDER BY salary DESC;`)}`,
      },
      {
        h: 'Cybersecurity corner: Day 4 (where SQL injection lives)',
        html: `
<p>A vulnerable login glues the user's text straight into the query:</p>
${C(`SELECT * FROM users WHERE username = '$u' AND password = '$p';`, 'vulnerable app code')}
<p>If an attacker types ${K("x' OR '1'='1")} as the password, the database receives <code>... AND password = 'x' OR '1'='1'</code>. Because <b>AND binds before OR</b> (the rule you just learned), the whole condition is true and every row comes back.</p>
${W('sqli-mini')}
<ul><li>The bug is <b>string concatenation</b>, not SQL. The fix is parameterised (prepared) queries, so input is always data and never SQL (Day 9 shows the MySQL syntax).</li><li>Also: allow-list validation, a least-privilege DB user, hide detailed database errors from users, and a WAF as an extra layer, never the only one.</li><li>SELECT * exposes columns you did not mean to expose. Select only what the screen needs.</li><li>Attackers probe the column count with <code>ORDER BY 1,2,3...</code>; odd ORDER BY values in web logs are a detection clue.</li><li>Injection is a permanent OWASP Top 10 category: <b>A05 in the 2025 edition</b> (it was A03 in 2021).</li></ul>
${B('plain', 'Security words here', `<ul><li><b>SQL injection</b> (SQLi): sneaking SQL code into an app through an input box, so the database runs the attacker's code.</li><li><b>String concatenation</b>: gluing pieces of text together, here the app's SQL and the user's typing.</li><li><b>Parameterised / prepared query</b>: the query is sent first with <code>?</code> placeholders and the values are sent separately, so typing can never change the SQL.</li><li><b>Allow-list validation</b>: accept only known-good input (for example, a category must be one of 5 names) instead of trying to block bad input.</li><li><b>WAF</b> = Web Application Firewall: a filter in front of a website that blocks requests that look like attacks.</li><li><b>OWASP</b> = Open Worldwide Application Security Project, a non-profit. Its <b>Top 10</b> lists the most important web app risks; <b>A05</b> means category 5 of that list.</li><li><b>DVWA</b> = Damn Vulnerable Web Application, a deliberately broken site for legal practice.</li></ul>`)}
${B('cyber', 'SOC use of today\'s SQL', "<p>Log tables are filtered exactly like this: time windows with BETWEEN, text hunting with LIKE '%powershell%' (a leading % is slow on big tables, see Day 8), and IS NULL to find events missing a user or host field (a data-quality red flag). This uses the SOC lab database:</p>")}
${R('soc_lab', `SELECT * FROM auth_logs
WHERE status = 'FAILED'
  AND event_time BETWEEN '2026-11-20 09:00:00' AND '2026-11-20 09:59:59'
ORDER BY event_time DESC
LIMIT 20;`)}
<p>Only practise attacks on systems you own or are allowed to test: the SQL injection lab on this site, DVWA, PortSwigger Web Security Academy, TryHackMe.</p>`,
      },
    ],
    exercises: [
      { id: 'd4e1', title: 'Hired in 2022', task: 'List every column for employees hired in 2022.', starter: 'SELECT * FROM employees\nWHERE \n', solution: "SELECT * FROM employees WHERE hire_date BETWEEN '2022-01-01' AND '2022-12-31';", check: { type: 'result' }, hint: "BETWEEN '2022-01-01' AND '2022-12-31' (or YEAR(hire_date) = 2022)" },
      { id: 'd4e2', title: 'Well-paid IT staff', task: 'Show <code>emp_name</code> and <code>city</code> of IT employees who earn more than 50,000.', starter: '', solution: "SELECT emp_name, city FROM employees WHERE department = 'IT' AND salary > 50000;", check: { type: 'result' }, hint: 'Two conditions joined with AND.' },
      { id: 'd4e3', title: 'Departments Z to A', task: 'Show each department once, sorted Z to A.', starter: '', solution: 'SELECT DISTINCT department FROM employees ORDER BY department DESC;', check: { type: 'result', ordered: true }, hint: 'DISTINCT plus ORDER BY ... DESC' },
      { id: 'd4e4', title: 'Exactly five letters', task: 'Find employees (all columns) whose name has exactly 5 letters. Use LIKE.', starter: "SELECT * FROM employees WHERE emp_name LIKE '';\n", solution: "SELECT * FROM employees WHERE emp_name LIKE '_____';", check: { type: 'result' }, mustUse: [['LIKE', 'Use LIKE with the _ wildcard.']], hint: 'Five underscores: each _ is exactly one character.' },
      { id: 'd4e5', title: 'Two earliest hires', task: 'Show <code>emp_name</code> and <code>hire_date</code> of the 2 earliest hires, earliest first.', starter: '', solution: 'SELECT emp_name, hire_date FROM employees ORDER BY hire_date ASC LIMIT 2;', check: { type: 'result', ordered: true }, hint: 'ORDER BY hire_date ASC LIMIT 2' },
      { id: 'd4e6', title: 'Missing or very high', task: 'Show <code>emp_name</code> and <code>salary</code> of employees whose salary is not recorded <b>or</b> who earn above 70,000.', starter: '', solution: 'SELECT emp_name, salary FROM employees WHERE salary IS NULL OR salary > 70000;', check: { type: 'result' }, hint: 'IS NULL OR salary > 70000' },
      { id: 'd4e7', title: 'Pay band table', task: 'Show <code>emp_name</code> and salary renamed as <code>Pay</code> for salaries from 40,000 to 60,000, highest first.', starter: '', solution: 'SELECT emp_name, salary AS Pay FROM employees WHERE salary BETWEEN 40000 AND 60000 ORDER BY salary DESC;', check: { type: 'result', ordered: true, names: true }, hint: 'Expected: Arun 55000, Divya 51000, Suresh 47000, Meena 42000.' },
    ],
    quiz: [
      { q: 'Which operator tests for missing values?', opts: ['= NULL', 'IS NULL', '== NULL', "= ''"], a: 1, why: '= NULL is never true. Use IS NULL / IS NOT NULL.' },
      { q: 'Is BETWEEN 40000 AND 60000 inclusive?', opts: ['Yes, both ends', 'No, neither end', 'Only the lower end', 'Only the upper end'], a: 0, why: 'BETWEEN includes both boundary values.' },
      { q: 'What do % and _ mean in LIKE?', opts: ['Any one character; any number', 'Zero or more characters; exactly one character', 'Digits; letters', 'Start; end'], a: 1, why: "'_r%' means: any first letter, then r, then anything." },
      { q: 'WHERE a OR b AND c: which part is evaluated first?', opts: ['a OR b', 'b AND c', 'Left to right', 'It is an error'], a: 1, why: 'AND binds tighter than OR. Use brackets to be explicit.' },
      { q: 'Where do NULLs appear with ORDER BY salary ASC in MySQL?', opts: ['First', 'Last', 'They are removed', 'Random'], a: 0, why: 'NULL sorts first ascending, last descending.' },
      { q: 'Can you use a column alias in WHERE?', opts: ['Yes', 'No, but it works in ORDER BY', 'Only with backticks', 'Only in MySQL 8'], a: 1, why: 'WHERE runs before SELECT creates the alias.' },
      { q: "Why does password = 'x' OR '1'='1' log the attacker in?", opts: ['Because of a weak password', "AND runs before OR, so '1'='1' makes the whole WHERE true", 'Because of LIKE', 'Because the table has no primary key'], a: 1, why: 'The injected OR makes every row match. Prepared statements stop it.' },
    ],
  });

  /* ================================================================ DAY 5 */
  QC.day({
    n: 5,
    id: 'aggregates',
    db: 'agg_db',
    title: 'Aggregate functions, GROUP BY and HAVING',
    short: 'Aggregates',
    mins: 55,
    goals: ['Summarise rows with COUNT, SUM, AVG, MIN, MAX', 'Handle NULL in aggregates (COUNT(*) vs COUNT(col))', 'Group with GROUP BY and filter groups with HAVING', 'Explain WHERE vs HAVING and the real execution order', 'Build your first SOC detections: brute force and password spraying'],
    sections: [
      {
        h: 'Setup and the five aggregate functions',
        html: `
${C(`CREATE TABLE employees_day5 (
  emp_id INT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(50),
  department VARCHAR(30), city VARCHAR(30), salary INT, bonus INT
);
INSERT INTO employees_day5 (name, department, city, salary, bonus) VALUES
 ('Arun','IT','Chennai',50000,5000), ('Bala','IT','Coimbatore',65000,NULL),
 ('Charu','HR','Chennai',40000,2000), ('Divya','HR','Madurai',42000,NULL),
 ('Elan','Finance','Chennai',58000,4000),('Farah','Finance','Coimbatore',61000,6000),
 ('Gokul','IT','Chennai',72000,7000), ('Hema','Sales','Madurai',35000,1500),
 ('Ilan','Sales','Chennai',38000,NULL), ('Janani','IT','Madurai',55000,3000);`, 'agg_db (already loaded)')}
<p>An <b>aggregate function</b> works on many rows and returns one value, like a teacher adding up the whole class's marks. (To <i>aggregate</i> = to collect many things into one total.) The names are short forms: <b>AVG</b> = average, <b>MIN</b> = minimum (smallest), <b>MAX</b> = maximum (largest). COUNT and SUM are plain English.</p>
${T(['Function', 'Purpose', 'Result on our data'], [['COUNT(*)', 'Number of rows', '10'], ['SUM(salary)', 'Total', '516000'], ['AVG(salary)', 'Average', '51600.0000'], ['MIN / MAX(salary)', 'Smallest / largest', '35000 / 72000']])}
${R('agg_db', `SELECT COUNT(*)              AS total_employees,
       SUM(salary)           AS total_salary,
       ROUND(AVG(salary), 2) AS average_salary,
       MIN(salary)           AS lowest,
       MAX(salary)           AS highest
FROM employees_day5;`)}`,
      },
      {
        h: 'NULL in aggregates',
        html: `
<p>All aggregates <b>ignore NULL</b> except ${K('COUNT(*)')}. Three bonuses are NULL:</p>
${R('agg_db', `SELECT COUNT(*)      AS all_rows,         -- 10
       COUNT(bonus)  AS has_bonus,        -- 7
       AVG(bonus)    AS avg_of_7,         -- 4071.43
       AVG(IFNULL(bonus, 0)) AS avg_of_10 -- 2850
FROM employees_day5;`)}
${B('fixed', 'What if every value is NULL?', '<p>With no non-NULL values (or no rows), SUM, AVG, MIN and MAX return NULL, while COUNT(column) returns 0. Use COALESCE(SUM(x), 0) when you need a zero.</p>')}
${R('agg_db', `SELECT COUNT(department), COUNT(DISTINCT department) FROM employees_day5;   -- 10 and 4`)}
<p>WHERE filters rows <b>before</b> the calculation:</p>
${R('agg_db', `SELECT COUNT(*) AS it_staff, AVG(salary) AS average_salary
FROM employees_day5 WHERE department = 'IT';   -- 4 and 60500`)}
${R('agg_db', `SELECT department, SUM(salary) FROM employees_day5 WHERE COUNT(*) > 2 GROUP BY department;   -- ERROR 1111`)}`,
      },
      {
        h: 'GROUP BY',
        html: `
<p>GROUP BY puts rows with the same value into one bucket, and each bucket gets its own summary.</p>
${W('group-viz')}
${R('agg_db', `SELECT department, COUNT(*) AS staff,
       SUM(salary) AS total, ROUND(AVG(salary), 2) AS average,
       MIN(salary) AS lowest, MAX(salary) AS highest
FROM employees_day5
GROUP BY department;`)}
${R('agg_db', `SELECT department, city, COUNT(*) FROM employees_day5 GROUP BY department, city;   -- 9 groups`)}
<p>Two columns make one group per <i>combination</i>: 9 here (IT has 3 cities, HR 2, Finance 2, Sales 2).</p>
<h4>The GROUP BY golden rule</h4>
<p>Every column in SELECT must be inside an aggregate <b>or</b> listed in GROUP BY.</p>
${R('agg_db', `SELECT department, name, COUNT(*) FROM employees_day5 GROUP BY department;   -- ERROR 1055`)}
${B('fixed', 'Two details on the golden rule', '<ul><li>Grouping by department, name is legal, but every group is now one person, so COUNT(*) is always 1. It runs but answers a different question. For one sample name use ANY_VALUE(name); to list them use GROUP_CONCAT(name).</li><li>MySQL also allows columns that are functionally dependent on the grouped column (for example when you group by the primary key).</li></ul>')}
${R('agg_db', `SELECT department, GROUP_CONCAT(name ORDER BY name SEPARATOR ', ') AS people
FROM employees_day5 GROUP BY department;`)}`,
      },
      {
        h: 'HAVING, and WHERE vs HAVING',
        html: `
<p>HAVING filters <b>groups</b>, after GROUP BY. Read it like English: "show departments <i>having</i> more than 2 staff".</p>
${R('agg_db', `SELECT department, COUNT(*) AS staff_count
FROM employees_day5 GROUP BY department HAVING COUNT(*) > 2;          -- IT only`)}
${R('agg_db', `SELECT department, ROUND(AVG(salary), 2) AS average_salary
FROM employees_day5 GROUP BY department HAVING AVG(salary) > 50000;   -- IT 60500, Finance 59500`)}
${T(['WHERE', 'HAVING'], [['Filters rows', 'Filters groups'], ['Runs before GROUP BY', 'Runs after GROUP BY'], ['Cannot use aggregates', 'Can use aggregates'], ['Works on table rows', 'Works on grouped results']])}
${R('agg_db', `SELECT department, COUNT(*) AS staff_count
FROM employees_day5
WHERE city = 'Chennai'       -- 1) keep only Chennai rows
GROUP BY department          -- 2) group them
HAVING COUNT(*) >= 2;        -- 3) keep groups with 2+ people -> IT`)}
${R('agg_db', `SELECT department, SUM(salary) AS total_salary
FROM employees_day5 GROUP BY department
ORDER BY total_salary DESC LIMIT 2;   -- IT 242000, Finance 119000`)}`,
      },
      {
        h: 'Order of writing vs order of execution',
        html: `
${W('exec-order')}
${B('trick', 'From Where Group Having Select Order Limit', '<p>"<b>F</b>resh <b>W</b>ater <b>G</b>ives <b>H</b>ealthy <b>S</b>kin <b>O</b>n <b>L</b>ips." It explains why an alias works in ORDER BY (runs after SELECT) but not in WHERE (runs before SELECT).</p>')}
${B('exam', 'The three most asked questions of this day', '<p>(1) WHERE vs HAVING, (2) COUNT(*) vs COUNT(column), (3) why SELECT name, COUNT(*) ... GROUP BY department fails.</p>')}
${T(['Mistake', 'Reason', 'Fix'], [['COUNT() inside WHERE (1111)', 'WHERE runs before grouping', 'Use HAVING'], ['Error 1055', 'Column not in GROUP BY', 'Group it, aggregate it, or drop it'], ['Wrong count', 'COUNT(*) vs COUNT(column)', 'Think about NULLs'], ['Wrong average', 'AVG skips NULL', 'COALESCE if NULL should be 0'], ['Wrong top results', 'LIMIT without ORDER BY', 'Sort first']])}
${B('lab', 'Browser lab difference', '<p>MySQL\'s WITH ROLLUP (subtotal rows) is not available in the browser lab. Everything else on this page behaves like MySQL 8.</p>')}`,
      },
      {
        h: 'Cybersecurity corner: Day 5 (your first SOC detections)',
        html: `
<p>GROUP BY and HAVING are the heart of log analysis. Almost every simple detection rule is "count something per IP or user and alert above a threshold". The <b>soc_lab</b> database holds a small <code>auth_logs</code> table (documentation IPs only).</p>
${R('soc_lab', `SELECT * FROM auth_logs ORDER BY event_time;`)}
<p><b>Detection 1: brute force</b> (many failures from one IP).</p>
${R('soc_lab', `SELECT src_ip, COUNT(*) AS failed_attempts
FROM auth_logs WHERE status = 'FAILED'
GROUP BY src_ip HAVING COUNT(*) >= 5
ORDER BY failed_attempts DESC;          -- 203.0.113.10 | 6`)}
<p><b>Detection 2: password spraying</b> (one IP trying many accounts).</p>
${R('soc_lab', `SELECT src_ip, COUNT(DISTINCT username) AS users_tried, COUNT(*) AS attempts
FROM auth_logs WHERE status = 'FAILED'
GROUP BY src_ip HAVING COUNT(DISTINCT username) >= 3;`)}
<p><b>Detection 3: failures followed by a success</b> (possible compromised account, the highest-priority alert here).</p>
${R('soc_lab', `SELECT src_ip, SUM(status = 'FAILED') AS fails, SUM(status = 'SUCCESS') AS ok
FROM auth_logs GROUP BY src_ip HAVING fails >= 3 AND ok >= 1;   -- 198.51.100.7 | 4 | 1`)}
<p><b>Detection 4: timeline buckets.</b></p>
${R('soc_lab', `SELECT DATE_FORMAT(event_time, '%Y-%m-%d %H:00') AS hour_bucket, COUNT(*) AS failed
FROM auth_logs WHERE status = 'FAILED'
GROUP BY hour_bucket ORDER BY hour_bucket;   -- 09:00 | 7, 10:00 | 4`)}
${T(['SQL', 'Splunk SPL', 'Microsoft KQL'], [["WHERE status='FAILED'", 'status=FAILED', 'where status == "FAILED"'], ['GROUP BY src_ip + COUNT(*)', 'stats count by src_ip', 'summarize count() by src_ip'], ['HAVING COUNT(*) &gt;= 5', 'where count&gt;=5', 'where count_ &gt;= 5'], ['ORDER BY ... DESC LIMIT 10', 'sort - count | head 10', 'top 10 by count_'], ['COUNT(DISTINCT username)', 'dc(username)', 'dcount(username)']])}
<p>If you understand GROUP BY and HAVING, SPL and KQL are the same ideas with different spelling. The <a href="#/labs/soc">SOC lab</a> has a full mission based on this table.</p>
${B('plain', 'Security words here', `<ul><li><b>IP address</b> (Internet Protocol address): the number that identifies a device on a network, like 203.0.113.10.</li><li><b>Documentation IPs</b>: 192.0.2.x, 198.51.100.x and 203.0.113.x are reserved for examples and never belong to a real computer, so labs can use them safely.</li><li><b>Brute force</b>: trying password after password against one account. <b>Password spraying</b>: trying one or two common passwords against many accounts, to avoid lockouts.</li><li><b>Threshold</b>: the number that triggers an alert, such as "5 or more failures".</li><li><b>SPL</b> = Search Processing Language (Splunk). <b>KQL</b> = Kusto Query Language (Microsoft Sentinel and Defender).</li></ul>`)}`,
      },
    ],
    exercises: [
      { id: 'd5e1', title: 'Staff per city', task: 'Show each <code>city</code> and its number of employees as <code>c</code>, highest first.', starter: '', solution: 'SELECT city, COUNT(*) AS c FROM employees_day5 GROUP BY city ORDER BY c DESC;', check: { type: 'result', ordered: true }, hint: 'GROUP BY city, ORDER BY the count DESC.' },
      { id: 'd5e2', title: 'Top salary above 60k', task: 'Show departments whose highest salary is above 60,000, with that highest salary.', starter: '', solution: 'SELECT department, MAX(salary) FROM employees_day5 GROUP BY department HAVING MAX(salary) > 60000;', check: { type: 'result' }, hint: 'HAVING MAX(salary) > 60000' },
      { id: 'd5e3', title: 'Average bonus per department', task: 'Show each <code>department</code> with its <code>AVG(bonus)</code>. Look at HR: is it 1000 or 2000? Why?', starter: '', solution: 'SELECT department, AVG(bonus) FROM employees_day5 GROUP BY department;', check: { type: 'result' }, hint: 'AVG ignores NULL, so HR = 2000 / 1 person with a bonus.' },
      { id: 'd5e4', title: 'Who has no bonus?', task: 'In one number called <code>no_bonus</code>, count the employees with no bonus, <b>without</b> using WHERE.', starter: '', solution: 'SELECT COUNT(*) - COUNT(bonus) AS no_bonus FROM employees_day5;', check: { type: 'result' }, mustUse: [['COUNT\\s*\\(\\s*bonus', 'Use COUNT(bonus) and COUNT(*) together.']], hint: 'COUNT(*) counts all rows; COUNT(bonus) skips NULL. Subtract.' },
      { id: 'd5e5', title: 'Cities with 3+ departments', task: 'Show each <code>city</code> that has employees from at least 3 different departments, with that number.', starter: '', solution: 'SELECT city, COUNT(DISTINCT department) FROM employees_day5 GROUP BY city HAVING COUNT(DISTINCT department) >= 3;', check: { type: 'result' }, hint: 'Answer: Chennai 4, Madurai 3.' },
      { id: 'd5e6', title: 'SOC: brute force', db: 'soc_lab', task: '<b>soc_lab.</b> Show <code>src_ip</code> and the number of FAILED logins for every IP with 5 or more failures.', starter: '', solution: "SELECT src_ip, COUNT(*) FROM auth_logs WHERE status = 'FAILED' GROUP BY src_ip HAVING COUNT(*) >= 5;", check: { type: 'result' }, hint: "WHERE status = 'FAILED' GROUP BY src_ip HAVING COUNT(*) >= 5" },
    ],
    quiz: [
      { q: 'COUNT(*) vs COUNT(bonus)?', opts: ['Same thing', 'COUNT(*) counts rows; COUNT(bonus) counts non-NULL bonuses', 'COUNT(bonus) is faster', 'COUNT(*) skips NULL'], a: 1, why: 'Only COUNT(*) counts every row.' },
      { q: 'Why is WHERE COUNT(*) > 2 an error?', opts: ['Typo', 'WHERE runs before grouping, so aggregates do not exist yet', 'COUNT needs a column', 'It needs ORDER BY'], a: 1, why: 'Use HAVING for conditions on aggregates (error 1111).' },
      { q: 'What does HAVING filter?', opts: ['Rows', 'Groups made by GROUP BY', 'Columns', 'Indexes'], a: 1, why: 'HAVING runs after GROUP BY.' },
      { q: 'What is the real execution order?', opts: ['SELECT FROM WHERE GROUP HAVING ORDER LIMIT', 'FROM WHERE GROUP BY HAVING SELECT ORDER BY LIMIT', 'FROM SELECT WHERE ORDER GROUP', 'WHERE FROM SELECT'], a: 1, why: 'Fresh Water Gives Healthy Skin On Lips.' },
      { q: 'SELECT department, name, COUNT(*) FROM t GROUP BY department fails with?', opts: ['1054', '1055 (ONLY_FULL_GROUP_BY)', '1064', '1111'], a: 1, why: 'name is neither grouped nor aggregated.' },
      { q: 'How would you detect brute force in SQL?', opts: ['SELECT * FROM logs', "Count FAILED logins per source IP: GROUP BY src_ip HAVING COUNT(*) >= threshold", 'ORDER BY time', 'JOIN users'], a: 1, why: 'Add COUNT(DISTINCT username) for password spraying.' },
      { q: 'Splunk "stats dc(username) by src_ip" in SQL is?', opts: ['COUNT(username)', 'COUNT(DISTINCT username) ... GROUP BY src_ip', 'MAX(username)', 'GROUP_CONCAT(username)'], a: 1, why: 'dc = distinct count.' },
    ],
  });

  /* ================================================================ DAY 6 */
  QC.day({
    n: 6,
    id: 'joins',
    db: 'join_db',
    title: 'Joins and UNION',
    short: 'Joins',
    mins: 60,
    goals: ['Combine tables with INNER, LEFT, RIGHT, CROSS and SELF joins', 'Simulate FULL OUTER JOIN (MySQL has none)', 'Find unmatched rows with the anti-join pattern', 'Count correctly after a LEFT JOIN', 'Stack results with UNION and UNION ALL'],
    sections: [
      {
        h: 'Why joins?',
        html: `
<p>Data is split across tables to avoid repeating it. A <b>JOIN</b> puts rows back together using a common column, usually a foreign key matched to a primary key.</p>
${C(`CREATE TABLE departments (dept_id INT PRIMARY KEY, dept_name VARCHAR(30), location VARCHAR(30));
CREATE TABLE employees (
  emp_id INT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(50),
  dept_id INT, manager_id INT, salary INT,
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);
CREATE TABLE projects (project_id INT PRIMARY KEY, project_name VARCHAR(40), dept_id INT);
INSERT INTO departments VALUES
 (1,'IT','Chennai'),(2,'HR','Madurai'),(3,'Finance','Coimbatore'),(4,'Sales','Chennai'),(5,'Legal','Trichy');
INSERT INTO employees (name, dept_id, manager_id, salary) VALUES
 ('Arun',1,NULL,70000),('Bala',1,1,65000),('Charu',2,1,40000),('Divya',2,3,42000),
 ('Elan',3,1,58000),('Farah',3,5,61000),('Hema',4,1,35000),('Ilan',NULL,1,38000);
INSERT INTO projects VALUES (101,'Website',1),(102,'Payroll',3),(103,'Campaign',4),(104,'Audit',NULL);`, 'join_db (already loaded)')}
${B('fixed', 'The original practical destroyed earlier work', '<p>It ran DROP TABLE employees / departments inside company_db, deleting Day 1 and Day 3 data. Day 6 uses its own database, <b>join_db</b>.</p>')}
<p>Deliberate "unmatched" rows make the join types visible: <b>Legal</b> has no employees, <b>Ilan</b> has no department, <b>Audit</b> has no department.</p>
${B('plain', 'Join words', `<ul><li><b>JOIN</b>: put rows from two tables side by side where a column matches. JOIN adds <i>columns</i>; UNION (later today) adds <i>rows</i>.</li><li><b>INNER</b> = only the inside: the overlap where both tables match.</li><li><b>OUTER</b> = also keep rows from outside the overlap. <b>LEFT</b> keeps every row of the first (left) table, <b>RIGHT</b> every row of the second, <b>FULL</b> both. The word OUTER is optional: LEFT JOIN = LEFT OUTER JOIN.</li><li><b>ON</b>: the matching rule, such as <code>e.dept_id = d.dept_id</code>.</li><li><b>Table alias</b>: the short name after a table, like <code>e</code> in <code>employees e</code>, so you can write <code>e.name</code>.</li><li><b>Anti-join</b>: rows that have <i>no</i> match on the other side (LEFT JOIN + IS NULL).</li></ul>`)}`,
      },
      {
        h: 'The join explorer',
        html: `
<p>Pick a join type. The diagram, the SQL and the real result change together.</p>
${W('join-explorer')}
${T(['Join', 'Rows returned'], [['INNER JOIN (or JOIN)', 'Only rows that match in both tables'], ['LEFT JOIN', 'All left rows, plus matches (NULL if none)'], ['RIGHT JOIN', 'All right rows, plus matches'], ['FULL OUTER JOIN', 'Everything from both. MySQL has none: use UNION'], ['CROSS JOIN', 'Every row with every row (Cartesian product)'], ['SELF JOIN', 'A table joined with itself (aliases)']])}`,
      },
      {
        h: 'INNER, LEFT, RIGHT with real results',
        html: `
${R('join_db', `SELECT e.name, d.dept_name
FROM employees e INNER JOIN departments d ON e.dept_id = d.dept_id;   -- 7 rows, Ilan missing`)}
${R('join_db', `SELECT e.name, e.salary, d.dept_name, d.location
FROM employees e JOIN departments d ON e.dept_id = d.dept_id
WHERE d.location = 'Chennai' ORDER BY e.salary DESC;                 -- Arun, Bala, Hema`)}
${R('join_db', `SELECT e.name, d.dept_name
FROM employees e LEFT JOIN departments d ON e.dept_id = d.dept_id;    -- 8 rows, Ilan has NULL`)}
<p><b>Anti-join</b>: LEFT JOIN, then keep rows where the right side is NULL. This finds what is missing.</p>
${R('join_db', `SELECT e.name FROM employees e LEFT JOIN departments d ON e.dept_id = d.dept_id
WHERE d.dept_id IS NULL;            -- Ilan (employee with no department)`)}
${R('join_db', `SELECT d.dept_name FROM employees e RIGHT JOIN departments d ON e.dept_id = d.dept_id
WHERE e.emp_id IS NULL;             -- Legal (department with no employees)`)}
<p>RIGHT JOIN is LEFT JOIN with the tables swapped. Most people just swap and use LEFT.</p>`,
      },
      {
        h: 'FULL OUTER JOIN, CROSS JOIN, SELF JOIN',
        html: `
${R('join_db', `SELECT e.name, d.dept_name FROM employees e FULL OUTER JOIN departments d ON e.dept_id = d.dept_id;`, 'MySQL has no FULL OUTER JOIN: ERROR 1064.')}
${R('join_db', `SELECT e.name, d.dept_name FROM employees e LEFT JOIN departments d ON e.dept_id = d.dept_id
UNION
SELECT e.name, d.dept_name FROM employees e RIGHT JOIN departments d ON e.dept_id = d.dept_id;   -- 9 rows`)}
${B('fixed', 'UNION can wrongly merge real duplicates', '<p>UNION removes duplicate rows, so two different people with the same name and department would collapse into one. Safer: UNION ALL plus an anti-join, so each side adds only what the other lacks.</p>')}
${R('join_db', `SELECT e.name, d.dept_name FROM employees e LEFT JOIN departments d ON e.dept_id = d.dept_id
UNION ALL
SELECT NULL, d.dept_name FROM departments d LEFT JOIN employees e ON e.dept_id = d.dept_id
WHERE e.emp_id IS NULL;`)}
<p><b>CROSS JOIN</b>: every row of one table paired with every row of the other. Mathematicians call that a <b>Cartesian product</b>, after René Descartes. 8 employees × 4 projects = 32 rows.</p>
${R('join_db', `SELECT e.name, p.project_name FROM employees e CROSS JOIN projects p;   -- 8 x 4 = 32 rows`)}
<p><b>SELF JOIN</b>: a table joined to itself, using two aliases (e and m) as if it were two tables. Here: employee and manager from the same table. LEFT JOIN keeps the top boss (Arun has no manager).</p>
${R('join_db', `SELECT e.name AS employee, m.name AS manager
FROM employees e LEFT JOIN employees m ON e.manager_id = m.emp_id;`)}
<p><b>Three tables:</b></p>
${R('join_db', `SELECT e.name, d.dept_name, p.project_name
FROM employees e
JOIN departments d ON e.dept_id = d.dept_id
JOIN projects p    ON d.dept_id = p.dept_id;     -- 5 rows`)}
${B('fixed', 'What that query actually means', '<p>No table says which employee works on which project. This links them through the department, so it means "projects of the employee\'s department". Real systems use a link table (employee_project).</p>')}`,
      },
      {
        h: 'Counting after a LEFT JOIN, USING, and UNION',
        html: `
${R('join_db', `SELECT d.dept_name, COUNT(*) AS wrong_count, COUNT(e.emp_id) AS right_count
FROM departments d LEFT JOIN employees e ON d.dept_id = e.dept_id
GROUP BY d.dept_id, d.dept_name;`)}
${B('watch', 'COUNT(*) vs COUNT(e.emp_id) after a LEFT JOIN', '<p>Legal has no employees but still produces one joined row (with NULL employee columns). COUNT(*) counts that row and says 1; COUNT(e.emp_id) counts real employees and says 0. Also group by the key, in case two departments share a name.</p>')}
<p><b>USING</b>: when both tables name the column the same, ${K('JOIN departments d USING (dept_id)')} replaces the ON.</p>
${R('join_db', `SELECT name, dept_name FROM employees JOIN departments USING (dept_id) WHERE dept_name = 'HR';`)}
<h4>UNION and UNION ALL</h4>
<p>UNION stacks results vertically (union = joining together into one). <b>UNION</b> removes duplicate rows; <b>UNION ALL</b> keeps them all and is faster. Both queries need the same number of columns with compatible types. Column names come from the first query.</p>
${R('join_db', `SELECT dept_id FROM employees UNION SELECT dept_id FROM projects;       -- 5 rows: NULL,1,2,3,4`)}
${R('join_db', `SELECT dept_id FROM employees UNION ALL SELECT dept_id FROM projects;   -- 12 rows (8 + 4)`)}
${R('join_db', `SELECT name, salary FROM employees UNION SELECT dept_name FROM departments;   -- 1222`)}
${T(['Mistake', 'What happens', 'Fix'], [['Forgetting ON', 'Not an error in MySQL: acts as a CROSS JOIN (40 rows)', 'Always write ON'], ['dept_id from two tables', 'ERROR 1052 ambiguous', 'Write e.dept_id'], ["LEFT JOIN ... WHERE d.location = 'Chennai'", 'WHERE removes the NULL rows: behaves like INNER', 'Put the condition in ON'], ['COUNT(*) after LEFT JOIN', 'Empty groups count as 1', 'COUNT(e.emp_id)'], ['FULL OUTER JOIN', 'ERROR 1064', 'LEFT JOIN + UNION'], ['UNION with different column counts', 'ERROR 1222', 'Match the SELECT lists']])}`,
      },
      {
        h: 'Cybersecurity corner: Day 6',
        html: `
<p><b>Enrichment is joining.</b> A SOC analyst joins raw logs with context: threat intel, asset inventory, user directory. <b>Threat intel</b> (threat intelligence) = lists of known-bad IPs, domains and file hashes. Each entry is an <b>IOC</b>, Indicator of Compromise: a clue that an attacker has been there.</p>
${R('soc_lab', `-- Which source IPs in my logs are known-bad? (INNER JOIN)
SELECT DISTINCT l.src_ip, i.threat FROM auth_logs l JOIN ioc_ips i ON l.src_ip = i.ip;`)}
${R('soc_lab', `-- Which IPs are NOT on the list? (anti-join; unknown does not mean safe!)
SELECT DISTINCT l.src_ip FROM auth_logs l LEFT JOIN ioc_ips i ON l.src_ip = i.ip WHERE i.ip IS NULL;`)}
<p>198.51.100.7, the password-spraying IP from Day 5, is <b>not</b> in the threat list. Feeds are incomplete, which is why behavioural detection (GROUP BY) matters as much as indicator matching (JOIN).</p>
${B('cyber', 'UNION-based SQL injection', '<p>An injected UNION SELECT only works if it returns the same number of columns with compatible types as the original query (otherwise error 1222). That is why attackers probe with ORDER BY n and UNION SELECT NULL,NULL,... A web request containing UNION SELECT, or a jump in ORDER BY values, is a detection signature. Try it safely in the <a href="#/labs/sqli">SQL injection lab</a>.</p>')}
<ul><li>An accidental Cartesian product (no ON) can return millions of rows and hang a reporting database: a self-inflicted denial of service. Use LIMIT while exploring.</li><li>Self joins model escalation paths (who reports to whom, who can approve what) and link events in one table (a login followed by a privilege change by the same user).</li></ul>`,
      },
    ],
    exercises: [
      { id: 'd6e1', title: 'Every project and its department', task: 'Show <code>project_name</code> and <code>dept_name</code> for every project, keeping projects with no department.', starter: '', solution: 'SELECT p.project_name, d.dept_name FROM projects p LEFT JOIN departments d ON p.dept_id = d.dept_id;', check: { type: 'result' }, mustUse: [['LEFT\\s+(OUTER\\s+)?JOIN|RIGHT\\s+(OUTER\\s+)?JOIN', 'You need an outer join to keep Audit.']], hint: 'projects LEFT JOIN departments' },
      { id: 'd6e2', title: 'Highest pay per department', task: 'Show each <code>dept_name</code> with the highest salary in it (departments with staff only).', starter: '', solution: 'SELECT d.dept_name, MAX(e.salary) FROM departments d JOIN employees e ON d.dept_id = e.dept_id GROUP BY d.dept_name;', check: { type: 'result' }, hint: 'JOIN, then GROUP BY dept_name with MAX(salary).' },
      { id: 'd6e3', title: 'Earns more than the boss', task: 'Show the <code>name</code> of employees who earn more than their manager.', starter: '', solution: 'SELECT e.name FROM employees e JOIN employees m ON e.manager_id = m.emp_id WHERE e.salary > m.salary;', check: { type: 'result' }, hint: 'Self join: employees e JOIN employees m ON e.manager_id = m.emp_id' },
      { id: 'd6e4', title: 'Projects per department, zeros included', task: 'Count projects per department as <code>dept_name</code> and a count, including departments with zero projects.', starter: '', solution: 'SELECT d.dept_name, COUNT(p.project_id) FROM departments d LEFT JOIN projects p ON p.dept_id = d.dept_id GROUP BY d.dept_id, d.dept_name;', check: { type: 'result' }, hint: 'COUNT(p.project_id), not COUNT(*), so empty departments show 0.' },
      { id: 'd6e5', title: 'Departments with no staff', task: 'Find the <code>dept_name</code> of departments that have no employees, using the anti-join pattern.', starter: '', solution: 'SELECT d.dept_name FROM departments d LEFT JOIN employees e ON e.dept_id = d.dept_id WHERE e.emp_id IS NULL;', check: { type: 'result' }, mustUse: [['JOIN', 'Use a LEFT JOIN and IS NULL.']], hint: 'departments LEFT JOIN employees ... WHERE e.emp_id IS NULL' },
      { id: 'd6e6', title: 'SOC: unknown IPs', db: 'soc_lab', task: '<b>soc_lab.</b> List each distinct <code>src_ip</code> from auth_logs that is <b>not</b> in ioc_ips.', starter: '', solution: 'SELECT DISTINCT l.src_ip FROM auth_logs l LEFT JOIN ioc_ips i ON l.src_ip = i.ip WHERE i.ip IS NULL;', check: { type: 'result' }, hint: 'Anti-join on l.src_ip = i.ip' },
    ],
    quiz: [
      { q: 'INNER vs LEFT JOIN?', opts: ['Same', 'INNER returns only matches; LEFT keeps all left rows and fills NULL', 'LEFT returns only matches', 'INNER keeps all rows'], a: 1, why: 'Use LEFT when you must not lose rows from the first table.' },
      { q: 'How do you get a FULL OUTER JOIN in MySQL?', opts: ['FULL JOIN', 'LEFT JOIN UNION RIGHT JOIN', 'OUTER JOIN', 'CROSS JOIN'], a: 1, why: 'Or UNION ALL with an anti-join to keep real duplicates.' },
      { q: 'A CROSS JOIN of 8 rows and 4 rows gives?', opts: ['12', '8', '32', '4'], a: 2, why: '8 × 4 = 32.' },
      { q: 'Why does COUNT(*) give 1 for an empty department after a LEFT JOIN?', opts: ['Bug', 'The unmatched row still exists; use COUNT(e.emp_id)', 'COUNT counts NULL columns only', 'GROUP BY is wrong'], a: 1, why: 'COUNT(column) skips the NULL.' },
      { q: 'UNION vs UNION ALL?', opts: ['Same', 'UNION removes duplicates; UNION ALL keeps them and is faster', 'UNION ALL removes duplicates', 'UNION needs ORDER BY'], a: 1, why: 'Also: UNION treats two NULLs as equal.' },
      { q: 'LEFT JOIN plus WHERE on a right-table column behaves like?', opts: ['CROSS JOIN', 'INNER JOIN', 'FULL JOIN', 'Nothing changes'], a: 1, why: 'WHERE throws away the NULL rows. Move the condition into ON.' },
      { q: 'You need "hosts in inventory that are NOT in the EDR table". Which pattern?', opts: ['INNER JOIN', 'Anti-join: LEFT JOIN ... WHERE right.key IS NULL', 'CROSS JOIN', 'UNION'], a: 1, why: 'Anti-joins find what is missing. NOT EXISTS works too (Day 7).' },
    ],
  });
})();
