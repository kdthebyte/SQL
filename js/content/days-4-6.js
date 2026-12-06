/* QueryCraft lessons (one source file per day, joined). */
/* Day 4: SELECT in depth: choose columns, filter rows, sort, and see how SQL injection abuses WHERE. */
(function () {
  const { R, RC, C, B, T, W, K, Wd, L, X, Q, M } = QC.h;

  QC.day({
    n: 4,
    id: 'select',
    db: 'select_db',
    title: 'SELECT and filtering data',
    short: 'SELECT',
    mins: 60,
    goals: ['Choose columns, rename them with AS and remove repeats with DISTINCT', 'Filter rows with WHERE, AND, OR and NOT', 'Use the shortcuts BETWEEN, IN and LIKE', 'Find missing values with IS NULL', 'Sort with ORDER BY and keep the top rows with LIMIT', 'See how SQL injection abuses WHERE'],
    words: ['SELECT', 'Alias', 'DISTINCT', 'WHERE', 'BETWEEN', 'LIKE', 'Wildcard', 'IS NULL', 'ORDER BY', 'LIMIT', 'SQL injection'],
    sections: [
      {
        h: 'Choose columns: SELECT, AS and DISTINCT',
        html: `
<p>Today uses a new practice database, <b>select_db</b>. It has one table, <code>employees</code>, with 8 people. It is separate from company_db, so nothing you did on Days 1 to 3 matters here.</p>
${R('select_db', `SELECT * FROM employees;`)}
${B('see', '', '<p>8 rows. <b>Anitha\'s salary is NULL</b> on purpose. Watch where she appears and disappears today.</p>')}
<p>SELECT reads data and never changes it. It is the one command of <b>DQL</b>, Data Query Language.</p>
<h4>Choose the columns you need</h4>
${R('select_db', `SELECT emp_name, salary FROM employees;`)}
${L([['SELECT emp_name, salary', 'Show only these two columns, in this order. Separate column names with commas.'], ['FROM employees;', 'From the employees table.']])}
<p>Why not always use <code>*</code>? A real table can have 50 columns. Asking only for what you need is faster, easier to read, and safer: you do not show private columns by accident.</p>
<h4>Rename a column in the result: AS</h4>
${Wd([['Alias', 'A nickname for a column in the result. "Alias" means "also known as". You give it with <b>AS</b>. The table itself does not change.']])}
${R('select_db', `SELECT emp_name AS employee, salary AS monthly_pay FROM employees;`)}
${B('see', '', '<p>The column headings now say <code>employee</code> and <code>monthly_pay</code>.</p>')}
<h4>Remove repeats: DISTINCT</h4>
${R('select_db', `SELECT department FROM employees;`)}
${R('select_db', `SELECT DISTINCT department FROM employees;`)}
${B('see', '', '<p>The first query shows 8 rows, with IT four times. With <b>DISTINCT</b> (distinct = different from each other) each department appears once: IT, HR, Finance.</p>')}
${X('Aliases with spaces', '<p>If an alias has a space in it, wrap it in backticks (the key left of 1 on most keyboards): <code>salary AS `Monthly Pay`</code>. Simpler: use an underscore, <code>monthly_pay</code>.</p>')}
${Q('Show each city once. What do you write?', '<code>SELECT DISTINCT city FROM employees;</code>')}
${M('SELECT col1, col2 FROM table. AS renames a column in the result. DISTINCT removes repeated rows.')}`,
      },
      {
        h: 'WHERE with AND, OR and NOT',
        html: `
<p>On Day 3 you met WHERE with one condition: <code>=</code>, <code>&lt;&gt;</code>, <code>&gt;</code>, <code>&lt;</code>, <code>&gt;=</code>, <code>&lt;=</code>.</p>
${R('select_db', `SELECT emp_name, salary FROM employees WHERE salary > 50000;`)}
<p>To combine conditions, use three small words:</p>
${T(['Word', 'Meaning', 'Everyday picture'], [['AND', 'Both conditions must be true', '"Tea AND biscuits": you want both'], ['OR', 'At least one must be true', '"Tea OR coffee": either is fine'], ['NOT', 'Turns true into false and false into true', '"NOT tea": anything but tea']])}
${R('select_db', `SELECT emp_name, department, salary FROM employees
WHERE department = 'IT' AND salary > 50000;`)}
${B('see', '', '<p>Arun and Karthik: in IT <b>and</b> earning over 50,000.</p>')}
${R('select_db', `SELECT emp_name, city FROM employees
WHERE city = 'Chennai' OR city = 'Madurai';`)}
${B('see', '', '<p>Meena, Suresh and Priya: in Chennai <b>or</b> Madurai.</p>')}
${R('select_db', `SELECT emp_name, department FROM employees
WHERE NOT department = 'IT';`)}
<h4>AND runs before OR</h4>
<p>When a WHERE has both AND and OR, MySQL does the AND first, exactly like × before + in maths. Brackets change the answer. Run both and compare:</p>
${R('select_db', `SELECT emp_name FROM employees
WHERE salary > 50000 OR city = 'Chennai' AND department = 'IT';`)}
${R('select_db', `SELECT emp_name FROM employees
WHERE (salary > 50000 OR city = 'Chennai') AND department = 'IT';`)}
${B('see', '', '<p>The first gives 5 people: MySQL read it as <code>salary &gt; 50000 OR (city = \'Chennai\' AND department = \'IT\')</code>. The second gives 3 (Arun, Karthik, Suresh), because the brackets make the OR happen first.</p>')}
${B('trick', 'AND is like ×, OR is like +', '<p>Multiplication happens first, so brackets decide the meaning. Always write the brackets you mean.</p>')}
${W('and-or')}
${Q("Which rows does <code>WHERE department = 'HR' OR department = 'Finance' AND salary &gt; 60000</code> return?", "AND goes first: Finance staff over 60,000 (Rahul). Then OR adds everyone in HR (Meena, Priya). Result: Meena, Priya, Rahul.")}
${M('AND = both. OR = either. NOT = the opposite. AND runs before OR, so use brackets.')}`,
      },
      {
        h: 'BETWEEN, IN and LIKE: shortcuts',
        html: `
<h4>BETWEEN: a range</h4>
<p><code>BETWEEN a AND b</code> means "from a to b", and it <b>includes both ends</b>.</p>
${R('select_db', `SELECT emp_name, salary FROM employees
WHERE salary BETWEEN 45000 AND 60000;`)}
${B('see', '', '<p>Arun, Divya and Suresh. It is the same as <code>salary &gt;= 45000 AND salary &lt;= 60000</code>, just shorter.</p>')}
<p>It works for dates too. Everyone hired in 2022:</p>
${R('select_db', `SELECT emp_name, hire_date FROM employees
WHERE hire_date BETWEEN '2022-01-01' AND '2022-12-31';`)}
<h4>IN: any value from a list</h4>
<p><code>IN (...)</code> means "equal to any value in this list". It replaces a chain of ORs.</p>
${R('select_db', `SELECT emp_name, city FROM employees
WHERE city IN ('Chennai', 'Madurai', 'Bangalore');`)}
${R('select_db', `SELECT emp_name, city FROM employees
WHERE city NOT IN ('Chennai', 'Madurai');`)}
<h4>LIKE: match a text pattern</h4>
${Wd([['LIKE', 'Compares text with a pattern instead of an exact value.'], ['Wildcard', 'A symbol that stands for "any character", like a joker in a card game.'], ['% (percent)', 'Any number of characters, even none.'], ['_ (underscore)', 'Exactly one character.']])}
${R('select_db', `SELECT emp_name FROM employees WHERE emp_name LIKE 'A%';`)}
${B('see', '', "<p>Arun and Anitha: names that start with A, followed by anything.</p>")}
${T(['Pattern', 'Matches', 'In our table'], [["'A%'", 'Starts with A', 'Arun, Anitha'], ["'%a'", 'Ends with a', 'Meena, Divya, Priya, Anitha'], ["'%an%'", 'Contains "an" anywhere', 'Anitha'], ["'_r%'", 'Any first letter, then r', 'Arun, Priya'], ["'_____'", 'Exactly 5 characters (5 underscores)', 'Meena, Divya, Priya, Rahul']])}
${W('like-tester')}
${B('watch', 'LIKE ignores capital letters', "<p>In MySQL, <code>LIKE 'a%'</code> also finds Arun and Anitha. Text comparisons are case-insensitive by default.</p>")}
${Q("Write the WHERE that finds names ending in 'a'.", "<code>WHERE emp_name LIKE '%a'</code>")}
${M("BETWEEN = a range, both ends included. IN = any value in a list. LIKE = a pattern: % any characters, _ exactly one.")}`,
      },
      {
        h: 'IS NULL: finding missing values',
        html: `
<p>On Day 2 you learned that NULL means "no value". Finding NULLs needs special words. First, the way that does <b>not</b> work:</p>
${R('select_db', `SELECT emp_name FROM employees WHERE salary = NULL;`)}
${B('see', '', '<p><code>Empty set</code>: no rows, even though Anitha has no salary.</p>')}
<p>Why? NULL means "I don't know". Is an unknown value equal to another unknown value? Nobody can say. So the answer is neither TRUE nor FALSE but <b>UNKNOWN</b>, and WHERE keeps a row only when the answer is TRUE. Now the right way:</p>
${R('select_db', `SELECT emp_name FROM employees WHERE salary IS NULL;`)}
${R('select_db', `SELECT emp_name FROM employees WHERE salary IS NOT NULL;`)}
${B('see', '', '<p><code>IS NULL</code> finds Anitha. <code>IS NOT NULL</code> finds the other 7.</p>')}
<p>Having three possible answers (TRUE, FALSE and UNKNOWN) is called <b>three-valued logic</b>. Try it:</p>
${W('null-logic')}
${B('watch', 'NULL never matches a normal comparison', '<p>Count the names in each result: 4 earn over 50,000 and 3 earn 50,000 or less. 4 + 3 = 7, not 8. Anitha is in neither list, because her salary is unknown.</p>')}
${R('select_db', `SELECT emp_name FROM employees WHERE salary > 50000;
SELECT emp_name FROM employees WHERE salary <= 50000;`)}
${B('exam', 'A classic question', '<p>"What is the difference between = and IS?" <code>=</code> compares two values. <code>IS NULL</code> tests whether a value is missing.</p>')}
${Q('Why does <code>WHERE salary = NULL</code> return no rows?', 'Because <code>NULL = NULL</code> is UNKNOWN, not TRUE, and WHERE keeps only TRUE rows. Use <code>IS NULL</code>.')}
${M('Use IS NULL and IS NOT NULL. A NULL never matches =, <>, > or <.')}`,
      },
      {
        h: 'ORDER BY and LIMIT: sort and keep the top',
        html: `
<p><b>ORDER BY</b> sorts the result. <b>ASC</b> = ascending: small to big, A to Z, old to new. It is the default. <b>DESC</b> = descending: big to small.</p>
${R('select_db', `SELECT emp_name, salary FROM employees ORDER BY salary DESC;`)}
<p>Sort by two columns: first by department A to Z, then inside each department by salary, highest first:</p>
${R('select_db', `SELECT emp_name, department, salary FROM employees
ORDER BY department ASC, salary DESC;`)}
<p><b>LIMIT</b> keeps only the first rows. Sort first, then limit, and you get a "top N":</p>
${R('select_db', `SELECT emp_name, salary FROM employees
ORDER BY salary DESC
LIMIT 3;`)}
${B('see', '', '<p>The 3 best-paid: Rahul, Karthik, Arun.</p>')}
<p><b>OFFSET</b> skips rows first. This skips 2 rows, then shows the next 3:</p>
${R('select_db', `SELECT emp_id, emp_name FROM employees
ORDER BY emp_id
LIMIT 3 OFFSET 2;`)}
${B('watch', 'NULL comes first when sorting small to big', '<p>In MySQL, NULL sorts <b>first</b> with ASC and last with DESC. So "the two lowest salaries" wrongly starts with Anitha:</p>')}
${R('select_db', `SELECT emp_name, salary FROM employees ORDER BY salary ASC LIMIT 2;`)}
<p>Add <code>WHERE salary IS NOT NULL</code> to get the real lowest salaries.</p>
<h4>The order you write a SELECT in</h4>
<p>The parts always go in this order: <b>SELECT, FROM, WHERE, ORDER BY, LIMIT</b>. (On Day 5, GROUP BY and HAVING slot in after WHERE.)</p>
${R('select_db', `SELECT DISTINCT city
FROM employees
WHERE salary IS NOT NULL
ORDER BY city ASC
LIMIT 3;`)}
${B('see', '', '<p>Bangalore, Chennai, Coimbatore.</p>')}
${B('watch', 'An alias works in ORDER BY, but not in WHERE', '<p><code>ORDER BY pay</code> is fine, but <code>WHERE pay &gt; 50000</code> gives ERROR 1054 (unknown column). MySQL checks WHERE before it creates the alias. Day 5 shows the order MySQL works in.</p>')}
${RC('select_db', `SELECT salary AS pay FROM employees ORDER BY pay DESC;
SELECT salary AS pay FROM employees WHERE pay > 50000;`)}
${X('Handy functions you will see everywhere', `<p>A function takes values in brackets and gives one answer back. Some everyday ones:</p>
${R('select_db', `SELECT emp_name,
       UPPER(emp_name)               AS in_capitals,
       LENGTH(emp_name)              AS letters,
       CONCAT(emp_name, ' - ', city) AS label,
       YEAR(hire_date)               AS joined_year,
       IFNULL(salary, 0)             AS salary_or_zero
FROM employees;`)}
${T(['Function', 'What it does'], [['UPPER(text)', 'Capital letters'], ['LENGTH(text)', 'How long the text is'], ['CONCAT(a, b, ...)', 'Joins texts end to end (concatenate)'], ['YEAR(date)', 'The year part of a date'], ['IFNULL(x, y)', 'If x is NULL, use y instead']])}
<p><b>CASE</b> is an if/else inside a query. It checks each WHEN from top to bottom and uses the first that is true:</p>
${R('select_db', `SELECT emp_name, salary,
  CASE
    WHEN salary >= 60000 THEN 'High'
    WHEN salary >= 45000 THEN 'Mid'
    WHEN salary IS NULL  THEN 'Unknown'
    ELSE 'Low'
  END AS band
FROM employees
ORDER BY salary DESC;`)}
<p>One more: MySQL also accepts <code>LIMIT 2, 3</code>, which means "skip 2, show 3". It is easy to read backwards, so prefer <code>LIMIT 3 OFFSET 2</code>.</p>`)}
${Q('Show the names and hire dates of the 2 newest hires.', '<code>SELECT emp_name, hire_date FROM employees ORDER BY hire_date DESC LIMIT 2;</code> (Anitha and Priya)')}
${M('ORDER BY col ASC (default) or DESC. LIMIT n keeps the first n rows. Sort first, then limit.')}`,
      },
      {
        h: 'Cybersecurity corner: Day 4 (where SQL injection lives)',
        html: `
<p><b>SQL injection</b> (SQLi) means sneaking SQL code into an app through an input box. Here is how a badly written login works. The app glues what the user typed straight into its query (<code>$u</code> and <code>$p</code> stand for the typed username and password):</p>
${C(`SELECT * FROM users WHERE username = '$u' AND password = '$p';`, 'vulnerable app code')}
<p>If an attacker types ${K("x' OR '1'='1")} as the password, the database receives:</p>
${C(`SELECT * FROM users WHERE username = 'admin' AND password = 'x' OR '1'='1';`, 'what the database runs')}
<p>Because <b>AND runs before OR</b> (the rule you just learned), MySQL reads it as <code>(username = 'admin' AND password = 'x') OR '1'='1'</code>. <code>'1'='1'</code> is always true, so every row matches and the attacker is in.</p>
${W('sqli-mini')}
<ul><li>The bug is <b>gluing text together</b>, not SQL itself. The fix is parameterised (prepared) queries, so typing is always treated as data and never as SQL. Day 9 shows the MySQL version.</li><li>Also: accept only known-good input, give the app's database account the fewest rights possible, never show database error messages to users, and use a web filter (WAF) as an extra layer, never the only one.</li><li><code>SELECT *</code> can expose columns you did not mean to show. Select only what the screen needs.</li><li>Injection is a permanent entry in the OWASP Top 10 list of web risks: <b>A05 in the 2025 edition</b> (it was A03 in 2021).</li></ul>
${B('plain', 'Security words here', `<ul><li><b>String concatenation</b>: gluing pieces of text together, here the app's SQL and the user's typing.</li><li><b>Parameterised / prepared query</b>: the query is sent first with <code>?</code> placeholders, and the values are sent separately, so typing can never change the SQL.</li><li><b>Allow-list validation</b>: accept only known-good input (for example, a category must be one of 5 names) instead of trying to block bad input.</li><li><b>WAF</b> = Web Application Firewall: a filter in front of a website that blocks requests that look like attacks.</li><li><b>OWASP</b> = Open Worldwide Application Security Project, a non-profit. Its <b>Top 10</b> lists the most important web app risks; <b>A05</b> means category 5.</li><li><b>DVWA</b> = Damn Vulnerable Web Application, a deliberately broken site for legal practice.</li></ul>`)}
${B('cyber', 'A SOC uses today\'s SQL every day', "<p>Log tables are filtered exactly like this: a time window with BETWEEN, failed logins with WHERE, newest first with ORDER BY, and LIMIT to keep the list short. This uses the SOC lab's practice log table:</p>")}
${R('soc_lab', `SELECT * FROM auth_logs
WHERE status = 'FAILED'
  AND event_time BETWEEN '2026-11-20 09:00:00' AND '2026-11-20 09:59:59'
ORDER BY event_time DESC
LIMIT 20;`)}
<h4>The catalogue both sides read</h4>
<p>On Day 1 you heard of <code>information_schema</code>, MySQL's read-only catalogue. Its table <code>information_schema.columns</code> lists every column of every table. With LIKE you can hunt for sensitive columns:</p>
${R('company_db', `SELECT table_name, column_name
FROM information_schema.columns
WHERE column_name LIKE '%pass%' OR column_name LIKE '%email%';`)}
<p>Defenders run this to find personal data that needs protection. Attackers run the same query through SQL injection to map a database. Same table, two sides. You will see the attacker's side in the <a href="#/labs/sqli">SQL injection lab</a>.</p>
<p>Only practise attacks on systems you own or are allowed to test: the SQL injection lab on this site, DVWA, PortSwigger Web Security Academy, TryHackMe.</p>
${Q("Why does typing <code>x' OR '1'='1</code> as a password log the attacker in?", "The app pastes it into the query. AND runs before OR, so the WHERE becomes \"(the normal check) OR '1'='1'\", which is always true. Prepared statements stop this.")}
${M('SQL injection = user typing that changes your SQL. The cure is prepared statements, not filters.')}`,
      },
    ],
    recap: [
      '<code>SELECT col1, col2 FROM table;</code> chooses columns. <code>AS</code> renames a column in the result. <code>DISTINCT</code> removes repeats.',
      '<code>WHERE</code> with <code>AND</code> (both), <code>OR</code> (either), <code>NOT</code> (opposite). AND runs before OR, so use brackets.',
      '<code>BETWEEN a AND b</code> includes both ends. <code>IN (list)</code> matches any value in the list.',
      "<code>LIKE</code> matches patterns: <code>%</code> = any characters, <code>_</code> = exactly one. <code>'A%'</code> = starts with A.",
      'Find missing values with <code>IS NULL</code> / <code>IS NOT NULL</code>. <code>= NULL</code> never matches.',
      '<code>ORDER BY col DESC</code> sorts, <code>LIMIT n</code> keeps the top n. Writing order: SELECT, FROM, WHERE, ORDER BY, LIMIT.',
      'SQL injection abuses WHERE. Prepared statements are the fix.',
    ],
    exercises: [
      { id: 'd4e1', title: 'Hired in 2022', task: 'List every column for the employees hired in 2022.', starter: 'SELECT * FROM employees\nWHERE \n', solution: "SELECT * FROM employees WHERE hire_date BETWEEN '2022-01-01' AND '2022-12-31';", check: { type: 'result' }, hint: "WHERE hire_date BETWEEN '2022-01-01' AND '2022-12-31'" },
      { id: 'd4e2', title: 'Well-paid IT staff', task: 'Show <code>emp_name</code> and <code>city</code> of IT employees who earn more than 50,000.', starter: 'SELECT emp_name, city\nFROM employees\nWHERE \n', solution: "SELECT emp_name, city FROM employees WHERE department = 'IT' AND salary > 50000;", check: { type: 'result' }, hint: "Two conditions joined with AND: department = 'IT' AND salary > 50000" },
      { id: 'd4e3', title: 'Departments Z to A', task: 'Show each department once, sorted Z to A.', starter: 'SELECT \n', solution: 'SELECT DISTINCT department FROM employees ORDER BY department DESC;', check: { type: 'result', ordered: true }, hint: 'SELECT DISTINCT department ... ORDER BY department DESC' },
      { id: 'd4e4', title: 'Exactly five letters', task: 'Find the employees (all columns) whose name has exactly 5 letters. Use LIKE.', starter: "SELECT * FROM employees WHERE emp_name LIKE '';\n", solution: "SELECT * FROM employees WHERE emp_name LIKE '_____';", check: { type: 'result' }, mustUse: [['LIKE', 'Use LIKE with the _ wildcard.']], hint: 'Five underscores: each _ stands for exactly one character.' },
      { id: 'd4e5', title: 'Two earliest hires', task: 'Show <code>emp_name</code> and <code>hire_date</code> of the 2 earliest hires, earliest first.', starter: 'SELECT emp_name, hire_date\nFROM employees\n', solution: 'SELECT emp_name, hire_date FROM employees ORDER BY hire_date ASC LIMIT 2;', check: { type: 'result', ordered: true }, hint: 'ORDER BY hire_date ASC LIMIT 2' },
      { id: 'd4e6', title: 'Missing or very high', task: 'Show <code>emp_name</code> and <code>salary</code> of employees whose salary is not recorded <b>or</b> who earn above 70,000.', starter: 'SELECT emp_name, salary\nFROM employees\nWHERE \n', solution: 'SELECT emp_name, salary FROM employees WHERE salary IS NULL OR salary > 70000;', check: { type: 'result' }, hint: 'salary IS NULL OR salary > 70000' },
      { id: 'd4e7', title: 'Pay band table', task: 'Show <code>emp_name</code>, and salary renamed as <code>Pay</code>, for salaries from 40,000 to 60,000, highest first.', starter: 'SELECT emp_name, salary AS Pay\nFROM employees\n', solution: 'SELECT emp_name, salary AS Pay FROM employees WHERE salary BETWEEN 40000 AND 60000 ORDER BY salary DESC;', check: { type: 'result', ordered: true, names: true }, hint: 'WHERE salary BETWEEN 40000 AND 60000 ORDER BY salary DESC. Expected: Arun, Divya, Suresh, Meena.' },
    ],
    quiz: [
      { q: 'What does DISTINCT do?', opts: ['Sorts the rows', 'Removes repeated rows from the result', 'Deletes duplicate rows from the table', 'Counts the rows'], a: 1, why: 'DISTINCT only changes what you see. The table is not touched.' },
      { q: 'Which operator tests for missing values?', opts: ['= NULL', 'IS NULL', '== NULL', "= ''"], a: 1, why: '= NULL is never true. Use IS NULL and IS NOT NULL.' },
      { q: 'Is BETWEEN 40000 AND 60000 inclusive?', opts: ['Yes, both ends', 'No, neither end', 'Only the lower end', 'Only the upper end'], a: 0, why: 'BETWEEN includes both boundary values.' },
      { q: 'What do % and _ mean in LIKE?', opts: ['Any one character; any number of characters', 'Any number of characters (even none); exactly one character', 'Digits; letters', 'Start; end'], a: 1, why: "'_r%' means: any first letter, then r, then anything." },
      { q: 'In WHERE a OR b AND c, which part is done first?', opts: ['a OR b', 'b AND c', 'Left to right', 'It is an error'], a: 1, why: 'AND runs before OR. Use brackets to say what you mean.' },
      { q: 'Where do NULLs appear with ORDER BY salary ASC in MySQL?', opts: ['First', 'Last', 'They are removed', 'In random places'], a: 0, why: 'NULL sorts first when ascending, last when descending.' },
      { q: 'Can you use a column alias in WHERE?', opts: ['Yes', 'No, but it works in ORDER BY', 'Only with backticks', 'Only with DISTINCT'], a: 1, why: 'MySQL checks WHERE before the alias exists (error 1054).' },
      { q: "Why does password = 'x' OR '1'='1' log an attacker in?", opts: ['The password is weak', "AND runs before OR, so '1'='1' makes the whole WHERE true", 'Because of LIKE', 'The table has no primary key'], a: 1, why: 'The injected OR makes every row match. Prepared statements stop it.' },
    ],
  });
})();

/* Day 5: summarise rows with aggregate functions, group them with GROUP BY and filter groups with HAVING. */
(function () {
  const { R, RC, C, B, T, W, K, Wd, L, X, Q, M } = QC.h;

  QC.day({
    n: 5,
    id: 'aggregates',
    db: 'agg_db',
    title: 'Aggregate functions, GROUP BY and HAVING',
    short: 'Aggregates',
    mins: 60,
    goals: ['Summarise many rows with COUNT, SUM, AVG, MIN and MAX', 'Know how NULL changes a count or an average', 'Make one summary per group with GROUP BY', 'Filter groups with HAVING, and know when to use WHERE instead', 'Read a query in the order MySQL runs it', 'Write your first SOC detections: brute force and password spraying'],
    words: ['Aggregate function', 'COUNT', 'SUM', 'AVG', 'MIN / MAX', 'GROUP BY', 'HAVING', 'Brute force', 'Password spraying'],
    sections: [
      {
        h: 'The five aggregate functions',
        html: `
<p>Today's practice database is <b>agg_db</b>. Its table <code>employees_day5</code> has 10 people with a department, a city, a salary and a bonus. Three bonuses are NULL on purpose.</p>
${R('agg_db', `SELECT * FROM employees_day5;`)}
<p>An <b>aggregate function</b> looks at many rows and gives back <b>one</b> answer, like a teacher adding up the whole class's marks into one total. (To <i>aggregate</i> = to collect many things into one.) Try them one at a time:</p>
${R('agg_db', `SELECT COUNT(*) FROM employees_day5;`)}
${L([['COUNT(*)', 'Count the rows. The star here means "every row".']])}
${R('agg_db', `SELECT SUM(salary) FROM employees_day5;`)}
${R('agg_db', `SELECT AVG(salary) FROM employees_day5;`)}
${R('agg_db', `SELECT MIN(salary), MAX(salary) FROM employees_day5;`)}
${T(['Function', 'Short for', 'Answer on our data'], [['COUNT(*)', 'count', '10 rows'], ['SUM(salary)', 'sum (total)', '516000'], ['AVG(salary)', 'average', '51600'], ['MIN(salary)', 'minimum (smallest)', '35000'], ['MAX(salary)', 'maximum (largest)', '72000']])}
<p>All five together, with tidy names. <code>ROUND(x, 2)</code> rounds a number to 2 decimal places:</p>
${R('agg_db', `SELECT COUNT(*)              AS total_employees,
       SUM(salary)           AS total_salary,
       ROUND(AVG(salary), 2) AS average_salary,
       MIN(salary)           AS lowest,
       MAX(salary)           AS highest
FROM employees_day5;`)}
${Q('What does <code>MAX(salary)</code> give back?', 'One value: the largest salary in the table, 72000.')}
${M('COUNT counts, SUM adds, AVG averages, MIN finds the smallest, MAX the largest. Many rows in, one answer out.')}`,
      },
      {
        h: 'NULL in aggregates',
        html: `
<p>Every aggregate <b>skips NULL</b>, except <code>COUNT(*)</code>, which counts rows. Three bonuses are NULL:</p>
${R('agg_db', `SELECT COUNT(*)     AS all_rows,
       COUNT(bonus) AS has_bonus
FROM employees_day5;`)}
${B('see', '', '<p><code>all_rows</code> = 10, but <code>has_bonus</code> = 7. <code>COUNT(column)</code> counts only the rows where that column has a value.</p>')}
<p>Averages are affected too. <code>AVG(bonus)</code> divides by the 7 known bonuses. If a missing bonus should count as 0, swap NULL for 0 first with <code>IFNULL(bonus, 0)</code>, which means "if bonus is NULL, use 0 instead":</p>
${R('agg_db', `SELECT ROUND(AVG(bonus), 2)            AS avg_of_7,
       ROUND(AVG(IFNULL(bonus, 0)), 2) AS avg_of_10
FROM employees_day5;`)}
${B('see', '', '<p>4071.43 against 2850.00. Which one is "right" depends on your question: the average bonus of people who got one, or of everybody.</p>')}
<p><code>COUNT(DISTINCT column)</code> counts the <b>different</b> values:</p>
${R('agg_db', `SELECT COUNT(department), COUNT(DISTINCT department) FROM employees_day5;`)}
${B('see', '', '<p>10 and 4: ten rows, but only four different departments.</p>')}
<p>WHERE picks the rows <b>first</b>; then the aggregate works on what is left:</p>
${R('agg_db', `SELECT COUNT(*) AS it_staff, AVG(salary) AS average_salary
FROM employees_day5
WHERE department = 'IT';`)}
${B('see', '', '<p>4 people in IT, with an average salary of 60500.</p>')}
${X('When every value is NULL', '<p>If there are no values at all (every value is NULL, or no rows match), SUM, AVG, MIN and MAX give back NULL, while COUNT(column) gives 0. When you need a zero instead of NULL, write <code>COALESCE(SUM(x), 0)</code>. COALESCE gives back the first value in its list that is not NULL.</p>')}
${Q('What is the difference between <code>COUNT(*)</code> and <code>COUNT(bonus)</code>?', 'COUNT(*) counts every row (10). COUNT(bonus) counts only the rows where bonus is not NULL (7).')}
${M('Aggregates skip NULL. Only COUNT(*) counts every row.')}`,
      },
      {
        h: 'GROUP BY: one summary per group',
        html: `
<p>So far each query gave one answer for the whole table. <b>GROUP BY</b> splits the rows into groups that share a value, and gives <b>one answer per group</b>.</p>
${B('story', 'Sorting exam papers into piles', '<p>A teacher sorts a stack of exam papers into piles, one per class, then counts each pile. GROUP BY makes the piles; the aggregate counts (or adds up) each pile.</p>')}
${W('group-viz')}
${R('agg_db', `SELECT department, COUNT(*) AS staff
FROM employees_day5
GROUP BY department;`)}
${L([['SELECT department, COUNT(*) AS staff', 'For each group: its department name and its number of rows.'], ['FROM employees_day5', 'From this table.'], ['GROUP BY department;', 'Make one group per department.']])}
${B('see', '', '<p>4 rows: Finance 2, HR 2, IT 4, Sales 2.</p>')}
<p>Every aggregate works per group:</p>
${R('agg_db', `SELECT department, COUNT(*) AS staff,
       SUM(salary) AS total, ROUND(AVG(salary), 2) AS average,
       MIN(salary) AS lowest, MAX(salary) AS highest
FROM employees_day5
GROUP BY department;`)}
<p>Group by two columns and you get one group per <i>combination</i>:</p>
${R('agg_db', `SELECT department, city, COUNT(*)
FROM employees_day5
GROUP BY department, city;`)}
${B('see', '', '<p>9 groups: IT has people in 3 cities, and HR, Finance and Sales in 2 each.</p>')}
<h4>The GROUP BY golden rule</h4>
<p>Every column in SELECT must either be <b>inside an aggregate</b> or <b>listed in GROUP BY</b>. Otherwise MySQL refuses:</p>
${R('agg_db', `SELECT department, name, COUNT(*)
FROM employees_day5
GROUP BY department;`)}
${B('see', '', '<p><b>ERROR 1055</b>. IT has four people. Which single <code>name</code> should MySQL show for the IT group? It cannot choose, so it refuses.</p>')}
${X('Ways around the golden rule', `<ul><li><code>GROUP_CONCAT(name)</code> lists all the names of a group in one cell:</li></ul>
${R('agg_db', `SELECT department, GROUP_CONCAT(name ORDER BY name SEPARATOR ', ') AS people
FROM employees_day5
GROUP BY department;`)}
<ul><li><code>ANY_VALUE(name)</code> says "any one name from the group is fine".</li><li>Grouping by department <i>and</i> name is allowed, but then each group is one person, so COUNT(*) is always 1: it runs, but answers a different question.</li><li>MySQL also allows a column that depends on the grouped column, for example any column when you group by the primary key. The error 1055 comes from a setting called ONLY_FULL_GROUP_BY.</li></ul>`)}
${Q('<code>SELECT city, COUNT(*) FROM employees_day5 GROUP BY city;</code> How many rows come back?', '3: one per city (Chennai 5, Coimbatore 2, Madurai 3).')}
${M('GROUP BY makes one group per value. Each column in SELECT must be grouped or inside an aggregate.')}`,
      },
      {
        h: 'HAVING: filter the groups',
        html: `
<p><b>HAVING</b> filters <b>groups</b>, after GROUP BY has made them. Read it like English: "show the departments <i>having</i> more than 2 staff".</p>
${R('agg_db', `SELECT department, COUNT(*) AS staff_count
FROM employees_day5
GROUP BY department
HAVING COUNT(*) > 2;`)}
${B('see', '', '<p>Only IT (4 people). The other departments have 2 each.</p>')}
${R('agg_db', `SELECT department, ROUND(AVG(salary), 2) AS average_salary
FROM employees_day5
GROUP BY department
HAVING AVG(salary) > 50000;`)}
<h4>WHERE or HAVING?</h4>
${T(['WHERE', 'HAVING'], [['Filters single rows', 'Filters whole groups'], ['Runs before GROUP BY', 'Runs after GROUP BY'], ['Cannot use COUNT, SUM, AVG...', 'Can use COUNT, SUM, AVG...']])}
<p>Try an aggregate inside WHERE and you get an error, because the groups do not exist yet when WHERE runs:</p>
${R('agg_db', `SELECT department, SUM(salary)
FROM employees_day5
WHERE COUNT(*) > 2
GROUP BY department;`)}
${B('see', '', '<p><b>ERROR 1111</b>: Invalid use of group function. Move the condition to HAVING.</p>')}
<p>You can use both in one query. Each does its own job:</p>
${R('agg_db', `SELECT department, COUNT(*) AS staff_count
FROM employees_day5
WHERE city = 'Chennai'      -- 1. keep only the Chennai rows
GROUP BY department         -- 2. group them by department
HAVING COUNT(*) >= 2;       -- 3. keep groups with 2 or more people`)}
${B('see', '', '<p>Only IT: Arun and Gokul are the two IT people in Chennai.</p>')}
<p>Sort and limit groups as usual. The two departments with the biggest salary bills:</p>
${R('agg_db', `SELECT department, SUM(salary) AS total_salary
FROM employees_day5
GROUP BY department
ORDER BY total_salary DESC
LIMIT 2;`)}
${Q('Write the query for "departments whose average salary is above 50,000".', '<code>SELECT department, AVG(salary) FROM employees_day5 GROUP BY department HAVING AVG(salary) &gt; 50000;</code> (IT and Finance)')}
${M('WHERE filters rows before grouping. HAVING filters groups after grouping. Aggregates go in HAVING, never in WHERE.')}`,
      },
      {
        h: 'The order MySQL runs a query',
        html: `
<p>You <b>write</b> a query in one order: SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT. MySQL <b>runs</b> it in another: it must find the table before it can pick rows, and make groups before it can filter them. Step through it:</p>
${W('exec-order')}
${B('trick', 'FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT', '<p>"<b>F</b>resh <b>W</b>ater <b>G</b>ives <b>H</b>ealthy <b>S</b>kin <b>O</b>n <b>L</b>ips." This order explains two rules you have met: an alias works in ORDER BY (it runs after SELECT) but not in WHERE (it runs before SELECT), and aggregates cannot go in WHERE (it runs before GROUP BY).</p>')}
${B('exam', 'The three most asked questions of this day', '<p>(1) WHERE vs HAVING. (2) COUNT(*) vs COUNT(column). (3) Why <code>SELECT name, COUNT(*) ... GROUP BY department</code> fails.</p>')}
${T(['Mistake', 'Why', 'Fix'], [['COUNT() inside WHERE (ERROR 1111)', 'WHERE runs before the groups exist', 'Use HAVING'], ['ERROR 1055', 'A column is neither grouped nor aggregated', 'Group it, aggregate it, or remove it'], ['A count that seems wrong', 'COUNT(*) counts rows; COUNT(column) skips NULL', 'Choose the one that answers your question'], ['An average that seems wrong', 'AVG skips NULL', 'IFNULL(column, 0) if NULL should count as 0'], ['A "top 3" that is not the top', 'LIMIT without ORDER BY', 'Sort first, then LIMIT']])}
${B('lab', 'One small difference', '<p>MySQL\'s <code>WITH ROLLUP</code> (extra subtotal rows) does not work on this site. Everything else on this page behaves like MySQL 8.</p>')}
${Q('In which order does MySQL run WHERE, GROUP BY and HAVING?', 'WHERE first (rows), then GROUP BY (makes the groups), then HAVING (filters the groups).')}
${M('Runs as: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. Fresh Water Gives Healthy Skin On Lips.')}`,
      },
      {
        h: 'Cybersecurity corner: Day 5 (your first SOC detections)',
        html: `
<p>GROUP BY and HAVING are the heart of log analysis. Almost every simple detection rule is "count something per IP address or per user, and alert above a limit". The <b>soc_lab</b> database holds a small table of login events, <code>auth_logs</code>:</p>
${R('soc_lab', `SELECT * FROM auth_logs ORDER BY event_time;`)}
<p><b>Detection 1: brute force.</b> One IP address fails to log in again and again.</p>
${R('soc_lab', `SELECT src_ip, COUNT(*) AS failed_attempts
FROM auth_logs
WHERE status = 'FAILED'
GROUP BY src_ip
HAVING COUNT(*) >= 5
ORDER BY failed_attempts DESC;`)}
${B('see', '', '<p>203.0.113.10 with 6 failures in about 10 seconds: a script, not a person.</p>')}
<p><b>Detection 2: password spraying.</b> One IP address tries many <i>different</i> accounts, a few times each, to avoid account lockouts.</p>
${R('soc_lab', `SELECT src_ip, COUNT(DISTINCT username) AS users_tried, COUNT(*) AS attempts
FROM auth_logs
WHERE status = 'FAILED'
GROUP BY src_ip
HAVING COUNT(DISTINCT username) >= 3;`)}
${T(['SQL', 'Splunk SPL', 'Microsoft KQL'], [["WHERE status = 'FAILED'", 'status=FAILED', 'where status == "FAILED"'], ['GROUP BY src_ip + COUNT(*)', 'stats count by src_ip', 'summarize count() by src_ip'], ['HAVING COUNT(*) &gt;= 5', 'where count&gt;=5', 'where count_ &gt;= 5'], ['ORDER BY ... DESC LIMIT 10', 'sort - count | head 10', 'top 10 by count_'], ['COUNT(DISTINCT username)', 'dc(username)', 'dcount(username)']])}
<p>If you understand GROUP BY and HAVING, SPL and KQL are the same ideas with different spelling. The <a href="#/labs/soc">SOC lab</a> has a full mission based on this table.</p>
${B('plain', 'Security words here', `<ul><li><b>IP address</b> (Internet Protocol address): the number that identifies a device on a network, like 203.0.113.10.</li><li><b>Documentation IPs</b>: 192.0.2.x, 198.51.100.x and 203.0.113.x are reserved for examples and never belong to a real computer, so labs can use them safely.</li><li><b>Brute force</b>: trying password after password against one account. <b>Password spraying</b>: trying one or two common passwords against many accounts.</li><li><b>Threshold</b>: the number that triggers an alert, such as "5 or more failures".</li><li><b>SPL</b> = Search Processing Language (Splunk). <b>KQL</b> = Kusto Query Language (Microsoft Sentinel and Defender).</li></ul>`)}
${X('Two more detections', `<p><b>Detection 3: failures followed by a success</b>, a sign that a guess may have worked. <code>status = 'FAILED'</code> gives 1 when true and 0 when false, so <code>SUM(status = 'FAILED')</code> counts the failures:</p>
${R('soc_lab', `SELECT src_ip,
       SUM(status = 'FAILED')  AS fails,
       SUM(status = 'SUCCESS') AS ok
FROM auth_logs
GROUP BY src_ip
HAVING fails >= 3 AND ok >= 1;`)}
<p>198.51.100.7 failed 4 times and then got in: the highest-priority alert here.</p>
<p><b>Detection 4: failures per hour.</b> <code>DATE_FORMAT(event_time, '%Y-%m-%d %H:00')</code> rounds each time down to its hour:</p>
${R('soc_lab', `SELECT DATE_FORMAT(event_time, '%Y-%m-%d %H:00') AS hour_bucket, COUNT(*) AS failed
FROM auth_logs
WHERE status = 'FAILED'
GROUP BY hour_bucket
ORDER BY hour_bucket;`)}`)}
${Q('Which clause turns "count failed logins per IP" into an alert rule for "5 or more"?', '<code>HAVING COUNT(*) &gt;= 5</code>, after <code>GROUP BY src_ip</code>.')}
${M('Detection = WHERE (which events) + GROUP BY (per what) + HAVING (above which limit).')}`,
      },
    ],
    recap: [
      'Aggregates turn many rows into one answer: <code>COUNT</code>, <code>SUM</code>, <code>AVG</code>, <code>MIN</code>, <code>MAX</code>.',
      'They skip NULL. Only <code>COUNT(*)</code> counts every row. <code>IFNULL(x, 0)</code> turns NULL into 0.',
      '<code>GROUP BY col</code> gives one answer per group. Every SELECT column must be grouped or aggregated (else ERROR 1055).',
      '<code>HAVING</code> filters groups after grouping; <code>WHERE</code> filters rows before. Aggregates never go in WHERE (ERROR 1111).',
      'MySQL runs: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.',
      'A detection rule = WHERE + GROUP BY + HAVING, such as 5 or more failed logins from one IP.',
    ],
    exercises: [
      { id: 'd5e1', title: 'Staff per city', task: 'Show each <code>city</code> and its number of employees, named <code>c</code>, highest first.', starter: 'SELECT city, COUNT(*) AS c\nFROM employees_day5\n', solution: 'SELECT city, COUNT(*) AS c FROM employees_day5 GROUP BY city ORDER BY c DESC;', check: { type: 'result', ordered: true }, hint: 'GROUP BY city, then ORDER BY c DESC.' },
      { id: 'd5e2', title: 'Top salary above 60k', task: 'Show the departments whose highest salary is above 60,000, with that highest salary.', starter: 'SELECT department, MAX(salary)\nFROM employees_day5\n', solution: 'SELECT department, MAX(salary) FROM employees_day5 GROUP BY department HAVING MAX(salary) > 60000;', check: { type: 'result' }, hint: 'GROUP BY department HAVING MAX(salary) > 60000' },
      { id: 'd5e3', title: 'Average bonus per department', task: 'Show each <code>department</code> with its <code>AVG(bonus)</code>. Look at HR: is it 1000 or 2000? Why?', starter: 'SELECT department, AVG(bonus)\nFROM employees_day5\n', solution: 'SELECT department, AVG(bonus) FROM employees_day5 GROUP BY department;', check: { type: 'result' }, hint: 'GROUP BY department. AVG skips NULL, so HR = 2000 / 1 person who has a bonus.' },
      { id: 'd5e4', title: 'Who has no bonus?', task: 'In one number called <code>no_bonus</code>, count the employees who have no bonus, <b>without</b> using WHERE.', starter: 'SELECT \nFROM employees_day5;\n', solution: 'SELECT COUNT(*) - COUNT(bonus) AS no_bonus FROM employees_day5;', check: { type: 'result' }, mustUse: [['COUNT\\s*\\(\\s*bonus', 'Use COUNT(bonus) and COUNT(*) together.']], hint: 'COUNT(*) counts every row; COUNT(bonus) skips NULL. Subtract one from the other.' },
      { id: 'd5e5', title: 'Cities with 3+ departments', task: 'Show each <code>city</code> that has employees from at least 3 different departments, with that number.', starter: 'SELECT city, COUNT(DISTINCT department)\nFROM employees_day5\n', solution: 'SELECT city, COUNT(DISTINCT department) FROM employees_day5 GROUP BY city HAVING COUNT(DISTINCT department) >= 3;', check: { type: 'result' }, hint: 'GROUP BY city HAVING COUNT(DISTINCT department) >= 3. Answer: Chennai 4, Madurai 3.' },
      { id: 'd5e6', title: 'SOC: brute force', db: 'soc_lab', task: '<b>soc_lab.</b> Show <code>src_ip</code> and the number of FAILED logins for every IP with 5 or more failures.', starter: 'SELECT src_ip, COUNT(*)\nFROM auth_logs\n', solution: "SELECT src_ip, COUNT(*) FROM auth_logs WHERE status = 'FAILED' GROUP BY src_ip HAVING COUNT(*) >= 5;", check: { type: 'result' }, hint: "WHERE status = 'FAILED' GROUP BY src_ip HAVING COUNT(*) >= 5" },
    ],
    quiz: [
      { q: 'What is the difference between COUNT(*) and COUNT(bonus)?', opts: ['None', 'COUNT(*) counts rows; COUNT(bonus) counts only rows where bonus is not NULL', 'COUNT(bonus) is faster', 'COUNT(*) skips NULL'], a: 1, why: 'Only COUNT(*) counts every row.' },
      { q: 'AVG(bonus) where some bonuses are NULL divides by...', opts: ['All the rows', 'Only the rows that have a bonus', 'Zero', 'It gives an error'], a: 1, why: 'Aggregates skip NULL. Use IFNULL(bonus, 0) if missing should count as 0.' },
      { q: 'Why is WHERE COUNT(*) > 2 an error?', opts: ['A typo', 'WHERE runs before grouping, so the counts do not exist yet', 'COUNT needs a column name', 'It needs ORDER BY'], a: 1, why: 'Put conditions on aggregates in HAVING (error 1111).' },
      { q: 'What does HAVING filter?', opts: ['Rows', 'The groups made by GROUP BY', 'Columns', 'Tables'], a: 1, why: 'HAVING runs after GROUP BY.' },
      { q: 'In which order does MySQL run a query?', opts: ['SELECT FROM WHERE GROUP BY HAVING ORDER BY LIMIT', 'FROM WHERE GROUP BY HAVING SELECT ORDER BY LIMIT', 'FROM SELECT WHERE ORDER BY GROUP BY', 'WHERE FROM SELECT'], a: 1, why: 'Fresh Water Gives Healthy Skin On Lips.' },
      { q: 'SELECT department, name, COUNT(*) FROM t GROUP BY department; fails with which error?', opts: ['1054', '1055', '1064', '1111'], a: 1, why: 'name is neither grouped nor inside an aggregate.' },
      { q: 'How would you detect brute force in SQL?', opts: ['SELECT * FROM logs', 'Count FAILED logins per source IP: GROUP BY src_ip HAVING COUNT(*) >= a limit', 'ORDER BY time', 'DELETE old logs'], a: 1, why: 'Add COUNT(DISTINCT username) to spot password spraying.' },
      { q: 'Splunk "stats dc(username) by src_ip" in SQL is...', opts: ['COUNT(username)', 'COUNT(DISTINCT username) ... GROUP BY src_ip', 'MAX(username)', 'SUM(username)'], a: 1, why: 'dc = distinct count.' },
    ],
  });
})();

/* Day 6: put tables back together with joins, and stack results with UNION. */
(function () {
  const { R, RC, C, B, T, W, K, Wd, L, X, Q, M } = QC.h;

  QC.day({
    n: 6,
    id: 'joins',
    db: 'join_db',
    title: 'Joins and UNION',
    short: 'Joins',
    mins: 65,
    goals: ['Explain why data is split into tables and joined back together', 'Use table aliases and the dot: e.name', 'Join tables with INNER JOIN, LEFT JOIN and RIGHT JOIN', 'Find rows that have no match (the anti-join)', 'Join a table to itself (self join) and pair everything (cross join)', 'Stack results with UNION and UNION ALL'],
    words: ['JOIN', 'INNER JOIN', 'LEFT JOIN', 'Alias', 'Anti-join', 'Self join', 'Cross join', 'UNION'],
    sections: [
      {
        h: 'Why joins?',
        html: `
<p>On Day 1 you saw why data is split into tables: each fact is stored once, and tables are linked by keys. But to answer "which department does Arun work in?" you need both tables at once. A <b>JOIN</b> puts the rows back together, using the linking column.</p>
<p>Today's practice database is <b>join_db</b>, with three small tables:</p>
${R('join_db', `SELECT * FROM departments;
SELECT * FROM employees;
SELECT * FROM projects;`)}
${B('see', '', '<p>Three gaps were put in on purpose, so you can see what each kind of join does with them:</p><ul><li><b>Legal</b> (department 5) has no employees.</li><li><b>Ilan</b> has no department: his dept_id is NULL.</li><li>The <b>Audit</b> project has no department.</li></ul>')}
${X('How join_db was built', `${C(`CREATE TABLE departments (dept_id INT PRIMARY KEY, dept_name VARCHAR(30), location VARCHAR(30));
CREATE TABLE employees (
  emp_id INT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(50),
  dept_id INT, manager_id INT, salary INT,
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);
CREATE TABLE projects (project_id INT PRIMARY KEY, project_name VARCHAR(40), dept_id INT);`, 'join_db (start)')}<p>The full script, with every row, is on the <a href="#/datasets">Data sets</a> page.</p>`)}
${M('Tables are split to store each fact once. A JOIN puts the rows back together using the linking column.')}`,
      },
      {
        h: 'INNER JOIN step by step',
        html: `
<p>Goal: show each employee's name next to the name of their department. The employee's name is in <code>employees</code>; the department name is in <code>departments</code>; <code>dept_id</code> links them.</p>
${R('join_db', `SELECT e.name, d.dept_name
FROM employees e
JOIN departments d ON e.dept_id = d.dept_id;`)}
${L([['FROM employees e', 'Start from employees, and call it e for short. That short name is a <b>table alias</b>.'], ['JOIN departments d', 'Join departments to it, and call it d.'], ['ON e.dept_id = d.dept_id', 'The matching rule: pair each employee with the department that has the same dept_id.'], ['SELECT e.name, d.dept_name', 'Show the name column from e (employees) and dept_name from d (departments).']])}
${B('see', '', '<p>7 rows. <b>Ilan is missing</b> (he has no department) and <b>Legal is missing</b> (it has no employees). This join keeps only rows that match on both sides. That is an <b>INNER JOIN</b>; the word JOIN on its own means INNER JOIN.</p>')}
${B('story', 'Exam halls', '<p>The office prints a list of students next to their exam hall. A student with no hall, and a hall with no students, simply do not appear on the list. That list is an inner join.</p>')}
<h4>The dot: which table is this column from?</h4>
<p><code>e.name</code> means "the name column of the table I called e". The dot matters when both tables have a column with the same name. Both have <code>dept_id</code>, so this is unclear:</p>
${R('join_db', `SELECT name, dept_id
FROM employees e
JOIN departments d ON e.dept_id = d.dept_id;`)}
${B('see', '', "<p><b>ERROR 1052</b>: Column 'dept_id' in field list is ambiguous. MySQL does not know which dept_id you mean. Write <code>e.dept_id</code> or <code>d.dept_id</code>.</p>")}
<h4>Join, then filter and sort as usual</h4>
<p>WHERE and ORDER BY work on joined rows exactly as on one table. The staff of departments in Chennai, best-paid first:</p>
${R('join_db', `SELECT e.name, e.salary, d.dept_name, d.location
FROM employees e
JOIN departments d ON e.dept_id = d.dept_id
WHERE d.location = 'Chennai'
ORDER BY e.salary DESC;`)}
${X('USING, and joining three tables', `<p>When both tables name the linking column the same, <code>USING (dept_id)</code> can replace the ON:</p>
${R('join_db', `SELECT name, dept_name
FROM employees
JOIN departments USING (dept_id)
WHERE dept_name = 'HR';`)}
<p>You can keep adding JOINs. Here, each employee with the projects of their department:</p>
${R('join_db', `SELECT e.name, d.dept_name, p.project_name
FROM employees e
JOIN departments d ON e.dept_id = d.dept_id
JOIN projects p    ON d.dept_id = p.dept_id;`)}
<p>Careful with the meaning: no table says which employee works on which project, so this links them through the department. It means "projects of the employee's department". Real systems use a link table, such as employee_project, for "who works on what".</p>`)}
${Q('In <code>FROM employees e</code>, what is <code>e</code>?', 'A table alias: a short nickname for employees inside this query, so you can write <code>e.name</code>.')}
${M('FROM a JOIN b ON a.key = b.key. INNER JOIN keeps only matches. Use the dot (e.name) when two tables share a column name.')}`,
      },
      {
        h: 'LEFT and RIGHT JOIN: keep rows with no match',
        html: `
<p>INNER JOIN dropped Ilan. Often you must not lose rows: "list <i>every</i> employee, with their department if they have one". That is a <b>LEFT JOIN</b>: every row of the left table (the one written first), with the matching data from the right table, or NULL where there is no match.</p>
${R('join_db', `SELECT e.name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id;`)}
${B('see', '', '<p>8 rows. Ilan is back, with <code>NULL</code> as his dept_name.</p>')}
<p><b>RIGHT JOIN</b> keeps every row of the right table (the one written second) instead:</p>
${R('join_db', `SELECT e.name, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.dept_id;`)}
${B('see', '', '<p>Legal appears, with <code>NULL</code> as the name. Ilan is gone again, because he matches no department.</p>')}
<p>RIGHT JOIN is just LEFT JOIN with the tables swapped. Most people swap the tables and always use LEFT.</p>
${B('plain', 'The join words', `<ul><li><b>INNER</b> = only the inside: the rows that match on both sides.</li><li><b>OUTER</b> = also keep rows from outside the match. <b>LEFT</b> keeps every row of the first table, <b>RIGHT</b> every row of the second. The word OUTER is optional: LEFT JOIN = LEFT OUTER JOIN.</li><li><b>ON</b>: the matching rule.</li><li>JOIN puts tables side by side (more <i>columns</i>). UNION, later today, stacks results (more <i>rows</i>).</li></ul>`)}
${X('Counting after a LEFT JOIN', `<p>How many employees does each department have, including Legal with 0?</p>
${R('join_db', `SELECT d.dept_name, COUNT(*) AS wrong_count, COUNT(e.emp_id) AS right_count
FROM departments d
LEFT JOIN employees e ON d.dept_id = e.dept_id
GROUP BY d.dept_id, d.dept_name;`)}
<p>Legal has no employees, but the LEFT JOIN still makes one row for it, with NULL in the employee columns. <code>COUNT(*)</code> counts that row and says 1. <code>COUNT(e.emp_id)</code> skips the NULL and says 0, the true answer.</p>
<p>Also: a WHERE on a right-table column, such as <code>WHERE d.location = 'Chennai'</code> after a LEFT JOIN, throws away the NULL rows, so the LEFT JOIN quietly behaves like an INNER JOIN. Put such a condition inside the ON instead.</p>`)}
${Q('You LEFT JOIN employees (left) to departments (right). Does Ilan, who has no department, appear?', 'Yes. LEFT JOIN keeps every employee. His dept_name shows NULL.')}
${M('LEFT JOIN keeps every row of the first table; RIGHT JOIN every row of the second. No match = NULL.')}`,
      },
      {
        h: 'The anti-join: find what is missing',
        html: `
<p>A LEFT JOIN puts NULL where there is no match. So "keep only the rows where the right side is NULL" finds the rows that have <b>no match at all</b>. This pattern is called an <b>anti-join</b>.</p>
${R('join_db', `SELECT e.name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id
WHERE d.dept_id IS NULL;`)}
${L([['LEFT JOIN departments d ON ...', 'Every employee, with their department or NULL.'], ['WHERE d.dept_id IS NULL', 'Keep only the employees whose department part is empty: no match.']])}
${B('see', '', '<p>Ilan: the only employee with no department.</p>')}
<p>Swap the tables to find departments with no employees:</p>
${R('join_db', `SELECT d.dept_name
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id
WHERE e.emp_id IS NULL;`)}
${B('see', '', '<p>Legal.</p>')}
${B('cyber', 'Why defenders love this pattern', '<p>"Which computers have no security agent installed?" "Which user accounts have no owner?" Both are anti-joins. The cyber corner below runs one.</p>')}
${Q('Which projects have no department? Which pattern finds them?', "An anti-join: <code>SELECT p.project_name FROM projects p LEFT JOIN departments d ON p.dept_id = d.dept_id WHERE d.dept_id IS NULL;</code> gives Audit.")}
${M('Anti-join = LEFT JOIN + WHERE right_table.key IS NULL. It finds rows with no match.')}`,
      },
      {
        h: 'SELF JOIN and CROSS JOIN',
        html: `
<h4>SELF JOIN: a table joined to itself</h4>
<p>Each employee has a <code>manager_id</code>, and managers are employees too, in the same table. To show each employee next to their manager's name, join <code>employees</code> to itself, with two different aliases: <code>e</code> for the employee and <code>m</code> for the manager.</p>
${R('join_db', `SELECT e.name AS employee, m.name AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.emp_id;`)}
${L([['FROM employees e', 'The employees table, playing the part of "the employee".'], ['LEFT JOIN employees m', 'The same table again, playing the part of "the manager".'], ['ON e.manager_id = m.emp_id', "Match the employee's manager_id to the manager's emp_id."]])}
${B('see', '', '<p>Each person with their boss. Arun is the top boss, so his manager is NULL. LEFT JOIN keeps him; an INNER JOIN would drop him.</p>')}
<h4>CROSS JOIN: every row with every row</h4>
<p>A CROSS JOIN pairs every row of one table with every row of the other. 8 employees × 4 projects = 32 rows. Mathematicians call this a <b>Cartesian product</b>, after René Descartes.</p>
${R('join_db', `SELECT e.name, p.project_name
FROM employees e
CROSS JOIN projects p;`)}
${B('watch', 'Forgetting ON can be costly', '<p>In MySQL, a JOIN with no ON is not an error: it quietly becomes a CROSS JOIN. On two tables of 10,000 rows that is 100 million rows. Always write the ON, and use LIMIT while exploring.</p>')}
${Q('A CROSS JOIN of a 5-row table and a 4-row table returns how many rows?', '20 (5 × 4).')}
${M('Self join = the same table twice, with two aliases. Cross join = every row with every row.')}`,
      },
      {
        h: 'UNION and UNION ALL: stack results',
        html: `
<p>JOIN puts tables side by side. <b>UNION</b> stacks the results of two queries on top of each other (union = joining together into one).</p>
${T(['', 'UNION', 'UNION ALL'], [['Duplicate rows', 'Removed', 'Kept'], ['Speed', 'Slower (it must look for duplicates)', 'Faster']])}
${R('join_db', `SELECT dept_id FROM employees
UNION
SELECT dept_id FROM projects;`)}
${B('see', '', '<p>5 rows: NULL, 1, 2, 3, 4. Every different dept_id, once.</p>')}
${R('join_db', `SELECT dept_id FROM employees
UNION ALL
SELECT dept_id FROM projects;`)}
${B('see', '', '<p>12 rows: all 8 from employees plus all 4 from projects, repeats included.</p>')}
<p>The rules: both queries must return the <b>same number of columns</b>, with matching kinds of data. The column names come from the first query. Break the rule and you get an error:</p>
${R('join_db', `SELECT name, salary FROM employees
UNION
SELECT dept_name FROM departments;`)}
${B('see', '', '<p><b>ERROR 1222</b>: The used SELECT statements have a different number of columns (2 against 1).</p>')}
<h4>Review: every join in one place</h4>
<p>Pick a join type. The diagram, the SQL and the real result change together:</p>
${W('join-explorer')}
${T(['Mistake', 'What happens', 'Fix'], [['Two tables share a column name', 'ERROR 1052 (ambiguous)', 'Write e.dept_id or d.dept_id'], ['Forgetting ON', 'No error: it becomes a CROSS JOIN', 'Always write ON'], ['UNION with different column counts', 'ERROR 1222', 'Make both SELECT lists the same length']])}
${X('FULL OUTER JOIN: MySQL has none', `<p>Some databases have a <b>FULL OUTER JOIN</b>: every row from both sides, matched where possible. MySQL does not:</p>
${R('join_db', `SELECT e.name, d.dept_name
FROM employees e FULL OUTER JOIN departments d ON e.dept_id = d.dept_id;`)}
<p>That is ERROR 1064. Build it from a LEFT JOIN and a RIGHT JOIN, stacked with UNION:</p>
${R('join_db', `SELECT e.name, d.dept_name FROM employees e LEFT JOIN departments d ON e.dept_id = d.dept_id
UNION
SELECT e.name, d.dept_name FROM employees e RIGHT JOIN departments d ON e.dept_id = d.dept_id;`)}
<p>9 rows: the 7 matches, plus Ilan and Legal. One catch: UNION removes duplicate rows, so two different people with the same name in the same department would merge into one. The safer version uses UNION ALL plus an anti-join, so the second half adds only what the first half lacks:</p>
${R('join_db', `SELECT e.name, d.dept_name FROM employees e LEFT JOIN departments d ON e.dept_id = d.dept_id
UNION ALL
SELECT NULL, d.dept_name FROM departments d LEFT JOIN employees e ON e.dept_id = d.dept_id
WHERE e.emp_id IS NULL;`)}`)}
${Q('UNION or UNION ALL: which one keeps repeated rows?', 'UNION ALL. UNION removes them.')}
${M('UNION stacks results and removes repeats; UNION ALL keeps them. Both sides need the same number of columns.')}`,
      },
      {
        h: 'Cybersecurity corner: Day 6',
        html: `
<p><b>Enrichment is joining.</b> A SOC analyst adds context to raw logs: threat intelligence, the list of company computers, the user directory. <b>Threat intelligence</b> = lists of known-bad IP addresses, domains and file fingerprints. Each entry is an <b>IOC</b>, Indicator of Compromise: a clue that an attacker has been there.</p>
${R('soc_lab', `-- Which source IPs in my logs are on the known-bad list? (INNER JOIN)
SELECT DISTINCT l.src_ip, i.threat
FROM auth_logs l
JOIN ioc_ips i ON l.src_ip = i.ip;`)}
${R('soc_lab', `-- Which IPs are NOT on the list? (anti-join; unknown does not mean safe!)
SELECT DISTINCT l.src_ip
FROM auth_logs l
LEFT JOIN ioc_ips i ON l.src_ip = i.ip
WHERE i.ip IS NULL;`)}
<p>198.51.100.7, the password-spraying IP from Day 5, is <b>not</b> on the threat list. Lists are never complete, which is why counting behaviour (GROUP BY) matters as much as matching lists (JOIN).</p>
${B('cyber', 'UNION-based SQL injection', '<p>An attacker who finds an injection point can add <code>UNION SELECT ...</code> to pull data from other tables. It only works if their SELECT has the same number of columns as the original query (otherwise error 1222), so they first probe with <code>ORDER BY 1, 2, 3...</code> or <code>UNION SELECT NULL, NULL...</code>. A web request containing UNION SELECT is a well-known attack signature. Try it safely in the <a href="#/labs/sqli">SQL injection lab</a>.</p>')}
<ul><li>A forgotten ON can return millions of rows and freeze a reporting database: a self-inflicted outage. Use LIMIT while exploring.</li><li>Self joins model chains of people (who reports to whom, who can approve what) and link related events in one table (a login followed by a permission change by the same user).</li></ul>
${Q('Which pattern answers "which computers in our inventory have no security agent installed"?', 'An anti-join: inventory LEFT JOIN agents ... WHERE agent.key IS NULL. (The SOC lab has exactly this mission.)')}
${M('INNER JOIN = matches the list. Anti-join = missing from the list. Both are daily SOC work.')}`,
      },
    ],
    recap: [
      'A <b>JOIN</b> puts tables side by side using a linking column: <code>FROM a JOIN b ON a.key = b.key</code>.',
      'A <b>table alias</b> (<code>employees e</code>) is a short nickname. Use the dot (<code>e.dept_id</code>) when two tables share a column name, or get ERROR 1052.',
      '<b>INNER JOIN</b> keeps only matches. <b>LEFT JOIN</b> keeps every row of the first table, with NULL where there is no match. RIGHT JOIN is the mirror image.',
      '<b>Anti-join</b> = LEFT JOIN + <code>WHERE right.key IS NULL</code>: rows with no match.',
      '<b>Self join</b> = one table twice with two aliases. <b>Cross join</b> = every row with every row.',
      '<b>UNION</b> stacks results and removes repeats; <b>UNION ALL</b> keeps them. Same number of columns on both sides (else ERROR 1222).',
    ],
    exercises: [
      { id: 'd6x1', title: 'Who works in Chennai?', task: 'Show each employee\'s <code>name</code> and the <code>location</code> of their department, only for departments located in Chennai.', starter: 'SELECT e.name, d.location\nFROM employees e\nJOIN departments d ON \n', solution: "SELECT e.name, d.location FROM employees e JOIN departments d ON e.dept_id = d.dept_id WHERE d.location = 'Chennai';", check: { type: 'result' }, hint: "ON e.dept_id = d.dept_id WHERE d.location = 'Chennai'" },
      { id: 'd6e1', title: 'Every project and its department', task: 'Show <code>project_name</code> and <code>dept_name</code> for every project, keeping the projects that have no department.', starter: 'SELECT p.project_name, d.dept_name\nFROM projects p\n', solution: 'SELECT p.project_name, d.dept_name FROM projects p LEFT JOIN departments d ON p.dept_id = d.dept_id;', check: { type: 'result' }, mustUse: [['LEFT\\s+(OUTER\\s+)?JOIN|RIGHT\\s+(OUTER\\s+)?JOIN', 'You need a LEFT JOIN to keep Audit.']], hint: 'projects p LEFT JOIN departments d ON p.dept_id = d.dept_id' },
      { id: 'd6e5', title: 'Departments with no staff', task: 'Find the <code>dept_name</code> of the departments that have no employees, using the anti-join pattern.', starter: 'SELECT d.dept_name\nFROM departments d\n', solution: 'SELECT d.dept_name FROM departments d LEFT JOIN employees e ON e.dept_id = d.dept_id WHERE e.emp_id IS NULL;', check: { type: 'result' }, mustUse: [['JOIN', 'Use a LEFT JOIN and IS NULL.']], hint: 'departments d LEFT JOIN employees e ON e.dept_id = d.dept_id WHERE e.emp_id IS NULL' },
      { id: 'd6e3', title: 'Earns more than the boss', task: 'Show the <code>name</code> of the employees who earn more than their manager.', starter: 'SELECT e.name\nFROM employees e\nJOIN employees m ON \n', solution: 'SELECT e.name FROM employees e JOIN employees m ON e.manager_id = m.emp_id WHERE e.salary > m.salary;', check: { type: 'result' }, hint: 'Self join: ON e.manager_id = m.emp_id WHERE e.salary > m.salary' },
      { id: 'd6e2', title: 'Highest pay per department', task: 'Show each <code>dept_name</code> with the highest salary in it (only departments that have staff).', starter: 'SELECT d.dept_name, MAX(e.salary)\nFROM departments d\n', solution: 'SELECT d.dept_name, MAX(e.salary) FROM departments d JOIN employees e ON d.dept_id = e.dept_id GROUP BY d.dept_name;', check: { type: 'result' }, hint: 'JOIN employees, then GROUP BY d.dept_name. Day 5 + Day 6 together.' },
      { id: 'd6e6', title: 'SOC: unknown IPs', db: 'soc_lab', task: '<b>soc_lab.</b> List each distinct <code>src_ip</code> from auth_logs that is <b>not</b> in ioc_ips.', starter: 'SELECT DISTINCT l.src_ip\nFROM auth_logs l\n', solution: 'SELECT DISTINCT l.src_ip FROM auth_logs l LEFT JOIN ioc_ips i ON l.src_ip = i.ip WHERE i.ip IS NULL;', check: { type: 'result' }, hint: 'Anti-join: LEFT JOIN ioc_ips i ON l.src_ip = i.ip WHERE i.ip IS NULL' },
    ],
    quiz: [
      { q: 'What does ON e.dept_id = d.dept_id do in a join?', opts: ['Sorts the rows', 'Says which rows belong together: same dept_id', 'Deletes rows that differ', 'Renames the column'], a: 1, why: 'ON is the matching rule of the join.' },
      { q: 'INNER JOIN vs LEFT JOIN?', opts: ['The same', 'INNER keeps only matches; LEFT keeps every left row and fills NULL', 'LEFT keeps only matches', 'INNER keeps every row'], a: 1, why: 'Use LEFT when you must not lose rows from the first table.' },
      { q: 'Error 1052 "Column dept_id is ambiguous" means...', opts: ['The column does not exist', 'Two tables in the query have a dept_id, so say which one: e.dept_id', 'The join has no ON', 'dept_id is NULL'], a: 1, why: 'Qualify the column with its table alias.' },
      { q: 'Which pattern finds departments with no employees?', opts: ['INNER JOIN', 'departments LEFT JOIN employees ... WHERE e.emp_id IS NULL', 'CROSS JOIN', 'UNION ALL'], a: 1, why: 'That is the anti-join.' },
      { q: 'A CROSS JOIN of 8 rows and 4 rows gives...', opts: ['12', '8', '32', '4'], a: 2, why: '8 × 4 = 32.' },
      { q: 'How do you show each employee next to their manager when both are in one table?', opts: ['UNION', 'A self join with two aliases', 'GROUP BY manager_id', 'It is not possible'], a: 1, why: 'employees e JOIN employees m ON e.manager_id = m.emp_id' },
      { q: 'UNION vs UNION ALL?', opts: ['The same', 'UNION removes repeated rows; UNION ALL keeps them and is faster', 'UNION ALL removes repeats', 'UNION needs ORDER BY'], a: 1, why: 'Both need the same number of columns on each side.' },
      { q: 'You need "computers in the inventory that are NOT in the security-agent table". Which pattern?', opts: ['INNER JOIN', 'Anti-join: LEFT JOIN ... WHERE right.key IS NULL', 'CROSS JOIN', 'UNION'], a: 1, why: 'Anti-joins find what is missing. NOT EXISTS (Day 7) works too.' },
    ],
  });
})();

