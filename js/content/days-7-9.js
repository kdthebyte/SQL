/* QueryCraft lessons (one source file per day, joined). */
/* Day 7: a query inside a query. */
(function () {
  const { R, RC, C, B, T, W, Wd, L, X, Q, M, S } = QC.h;

  QC.day({
    n: 7,
    id: 'subqueries',
    db: 'subquery_db',
    title: 'Subqueries',
    short: 'Subqueries',
    mins: 65,
    goals: ['Explain what a subquery is: a query inside another query', 'Use a subquery that returns one value with =, > and <', 'Use a subquery that returns a list with IN and NOT IN', 'Ask "is there a matching row?" with EXISTS and NOT EXISTS', 'Spot and avoid the NOT IN + NULL trap', 'Use ANY and ALL, and put a subquery in FROM (a derived table)'],
    words: ['Subquery', 'Scalar', 'EXISTS', 'Correlated subquery', 'NOT IN', 'ANY / ALL', 'Derived table'],
    sections: [
      {
        h: 'What is a subquery?',
        html: `
<p>Some questions need two steps. "Who earns more than the average salary?" First you work out the average. Then you find the people above it. A <b>subquery</b> lets you do both steps in one query.</p>
<p>Today's practice database is <b>subquery_db</b>. Take a look:</p>
${R('subquery_db', `SELECT * FROM departments;
SELECT * FROM employees;`)}
${B('see', '', '<p>5 departments and 8 employees. Two details matter later today: <b>Sales</b> (40) and <b>Legal</b> (50) have no employees, and <b>Arun</b> has no manager (his manager_id is NULL).</p>')}
${X('How subquery_db was built', `${C(`CREATE TABLE departments (dept_id INT PRIMARY KEY, dept_name VARCHAR(30) NOT NULL);
CREATE TABLE employees (
  emp_id INT PRIMARY KEY, emp_name VARCHAR(50) NOT NULL, salary DECIMAL(10,2),
  dept_id INT, manager_id INT,
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);`, 'subquery_db (start)')}<p>The full script, with every row, is on the <a href="#/datasets">Data sets</a> page.</p>`)}
<h4>Two steps by hand</h4>
<p>Step 1: work out the average.</p>
${R('subquery_db', `SELECT AVG(salary) FROM employees;`)}
${B('see', '', '<p>52875.</p>')}
<p>Step 2: copy that number into a second query.</p>
${R('subquery_db', `SELECT emp_name, salary
FROM employees
WHERE salary > 52875;`)}
<h4>Both steps in one query</h4>
<p>Instead of copying the number by hand, put the first query inside the second one, in brackets:</p>
${R('subquery_db', `SELECT emp_name, salary
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);`)}
${L([['(SELECT AVG(salary) FROM employees)', 'The query inside the brackets: the <b>subquery</b>. MySQL runs it first. It returns one number, 52875.'], ['WHERE salary > ( ... )', 'The main query, called the <b>outer query</b>, then uses that number: keep the people who earn more than it.']])}
${B('see', '', '<p>Arun, Bala, Elan and Farah: the same 4 people as the two-step version.</p>')}
${Wd([['Subquery', 'A query inside another query, always in brackets. Also called an <i>inner query</i> or a <i>nested query</i>. <i>Sub</i> means "under", as in subway.'], ['Outer query', 'The main query that holds the subquery and uses its answer.']])}
<p>Click through the steps to watch MySQL do the work:</p>
${W('subquery-steps')}
<p>Why not just type 52875? Because data changes. Add one new employee and the average changes too. The subquery works the average out fresh every time you run it.</p>
${B('watch', 'The brackets are not optional', '<p>Without them, MySQL cannot tell where the inner query starts:</p>')}
${RC('subquery_db', `SELECT emp_name FROM employees
WHERE salary > SELECT AVG(salary) FROM employees;`)}
${B('see', '', '<p><b>ERROR 1064</b>: a syntax error near SELECT. Put the subquery in ( ) and it works.</p>')}
${Q('In <code>WHERE salary &gt; (SELECT AVG(salary) FROM employees)</code>, which part runs first?', 'The subquery in the brackets. It works out the average, and then the outer query compares each salary with it.')}
${M('A subquery is a query in brackets inside another query. It runs first, and the outer query uses its answer.')}`,
      },
      {
        h: 'Subqueries that return one value',
        html: `
<p>The subquery above returned exactly one value: one row with one column. A single value like that is called a <b>scalar</b> (a maths word for "just one number"), so this kind is a <b>scalar subquery</b>.</p>
<p>A scalar subquery can go anywhere a single value can go: after <code>=</code>, <code>&gt;</code>, <code>&lt;</code>, <code>&gt;=</code>, <code>&lt;=</code> or <code>&lt;&gt;</code> in a WHERE, in a HAVING (Day 5), even in the SELECT list (later today).</p>
<h4>Who earns the most?</h4>
${R('subquery_db', `SELECT emp_name, salary
FROM employees
WHERE salary = (SELECT MAX(salary) FROM employees);`)}
${B('see', '', '<p>Farah, 70000. The subquery found the top salary; the outer query found who earns it.</p>')}
<h4>Who works in the same department as Bala?</h4>
${R('subquery_db', `SELECT emp_name
FROM employees
WHERE dept_id = (SELECT dept_id FROM employees WHERE emp_name = 'Bala');`)}
${L([["(SELECT dept_id FROM employees WHERE emp_name = 'Bala')", "Find Bala's department number. Answer: 10."], ['WHERE dept_id = ( ... )', 'Keep everyone whose dept_id is 10.']])}
${B('see', '', '<p>Arun, Bala and Gokul: everyone in IT, Bala included.</p>')}
<h4>When the subquery returns more than one value</h4>
<p><code>=</code> compares with <b>one</b> value. If the subquery returns two, MySQL refuses:</p>
${RC('subquery_db', `SELECT emp_name
FROM employees
WHERE dept_id = (SELECT dept_id FROM departments WHERE dept_name IN ('HR', 'IT'));`)}
${B('see', '', '<p><b>ERROR 1242</b>: Subquery returns more than 1 row. The subquery gave two numbers (10 and 20), and one = cannot compare with two. The next part shows the fix.</p>')}
${B('exam', 'Classic interview question: the second-highest salary', '<p>"Find the second-highest salary" is asked again and again. Read it as: the highest salary that is <i>below</i> the top one.</p>')}
${R('subquery_db', `SELECT MAX(salary) AS second_highest
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);`)}
${B('see', '', '<p>65000. The subquery finds the top salary (70000); the outer query takes the highest of the salaries below it.</p>')}
${Q('Your subquery after = returns 3 rows. What happens?', 'ERROR 1242: Subquery returns more than 1 row. Use IN instead of = (next part).')}
${M('A scalar subquery returns exactly one value. Use it with = &gt; &lt; like a normal number. More than one row after = gives ERROR 1242.')}`,
      },
      {
        h: 'Subqueries that return a list: IN and NOT IN',
        html: `
<p>On Day 4 you used <code>IN</code> with a list you typed: <code>WHERE dept_id IN (10, 20)</code> means "dept_id is one of these". A subquery can build that list for you.</p>
${R('subquery_db', `SELECT emp_name, dept_id
FROM employees
WHERE dept_id IN (SELECT dept_id FROM departments WHERE dept_name IN ('HR', 'IT'));`)}
${L([["(SELECT dept_id FROM departments WHERE dept_name IN ('HR', 'IT'))", 'Build the list: the numbers of the HR and IT departments, 10 and 20.'], ['WHERE dept_id IN ( ... )', 'Keep the employees whose dept_id is anywhere in that list.']])}
${B('see', '', '<p>6 employees: everyone in IT (10) or HR (20). This is the fix for ERROR 1242: <b>one value, use =; many values, use IN</b>.</p>')}
${B('trick', 'Test the inner query on its own first', '<p>Copy the part inside the brackets into the playground and run it alone. If it returns what you expect, the whole query will be right too. Professionals do this every time.</p>')}
<h4>NOT IN: everything that is not in the list</h4>
<p>Which departments have no employees? Take the list of department numbers that the employees use, and keep the departments that are <b>not</b> in it:</p>
${R('subquery_db', `SELECT dept_name
FROM departments
WHERE dept_id NOT IN (SELECT dept_id FROM employees);`)}
${B('see', '', '<p>Sales and Legal. It works here, but NOT IN has a dangerous trap when the list contains a NULL. You will meet it two parts from now, right after its safe replacement.</p>')}
${Q('Which word replaces = when the subquery returns many rows?', 'IN. For example: <code>WHERE dept_id IN (SELECT dept_id FROM departments ...)</code>.')}
${M('Subquery returns a list? Use IN (is in the list) or NOT IN (is not in the list).')}`,
      },
      {
        h: 'EXISTS and correlated subqueries',
        html: `
<p>So far, each subquery ran once, on its own, and handed back an answer. Now meet a subquery that looks at the outer query's current row.</p>
${B('story', 'The homework check', '<p>A teacher goes down the class list. For each student, the teacher checks the homework pile: "is there at least one homework from <i>this</i> student?" The check is repeated for every student, and it changes with each one. That is how EXISTS with a correlated subquery works.</p>')}
<h4>EXISTS: is there at least one?</h4>
<p>Which departments have at least one employee?</p>
${R('subquery_db', `SELECT d.dept_name
FROM departments d
WHERE EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id);`)}
${L([['FROM departments d', 'Go through the departments one row at a time. d is a table alias (Day 6).'], ['WHERE EXISTS ( ... )', 'Keep this department if the subquery finds <b>at least one</b> row.'], ['SELECT 1 FROM employees e', 'Look in employees. <code>SELECT 1</code> just means "a row": EXISTS only asks whether a row exists, not what is in it.'], ['WHERE e.dept_id = d.dept_id', 'Only the employees of <b>the department being checked right now</b>. <code>d.dept_id</code> comes from the outer query.']])}
${B('see', '', '<p>IT, HR and Finance. For Sales, the subquery finds no employee with dept_id 40, so EXISTS is FALSE and Sales is left out.</p>')}
<p><b>NOT EXISTS</b> is the opposite: keep the row when the subquery finds nothing.</p>
${R('subquery_db', `SELECT d.dept_name
FROM departments d
WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id);`)}
${B('see', '', '<p>Sales and Legal: the departments with no employees.</p>')}
<h4>Correlated: the subquery depends on the outer row</h4>
<p>The subquery above uses <code>d.dept_id</code>, a column of the outer query. So it cannot run just once: it runs again for every department, with that department's number. A subquery like this is called <b>correlated</b> (correlated = connected).</p>
${Wd([['EXISTS', 'TRUE if the subquery returns at least one row, FALSE if it returns none. It stops looking at the first match.'], ['NOT EXISTS', 'The opposite: TRUE when the subquery returns no rows.'], ['Correlated subquery', 'A subquery that uses a column from the outer query, so it runs again for each outer row.']])}
<p>Correlated subqueries work with = and &gt; too. Who earns the most <b>in their own department</b>?</p>
${R('subquery_db', `SELECT e.emp_name, e.salary, e.dept_id
FROM employees e
WHERE e.salary = (SELECT MAX(x.salary)
                  FROM employees x
                  WHERE x.dept_id = e.dept_id);`)}
${L([['FROM employees e', 'e is the employee being checked.'], ['FROM employees x', 'The same table again, called x, to look at the colleagues (like the self join on Day 6).'], ['WHERE x.dept_id = e.dept_id', "Only colleagues in e's department."], ['e.salary = (SELECT MAX(x.salary) ...)', 'Keep e if e earns the top salary of that department.']])}
${B('see', '', "<p>Bala (IT), Farah (HR) and Elan (Finance). For Arun, the subquery returns IT's top salary, 65000. Arun earns 60000, so he is left out.</p>")}
${T(['Normal subquery', 'Correlated subquery'], [['Does not use the outer query', 'Uses a column of the outer query (d.dept_id, e.dept_id)'], ['Runs once', 'Runs again for every outer row'], ['Can be run on its own', 'Cannot run alone: it needs the outer row']])}
${Q('What makes a subquery correlated?', 'It uses a column from the outer query, such as <code>d.dept_id</code>, so it runs again for every outer row.')}
${M('EXISTS = is there at least one matching row? A correlated subquery uses the outer row, so it runs once per outer row.')}`,
      },
      {
        h: 'The NOT IN + NULL trap',
        html: `
<p>Back to NOT IN. It worked two parts ago because no employee had a NULL dept_id. Watch what one NULL does.</p>
<p>Remember Day 4: comparing anything with NULL gives <b>UNKNOWN</b>, and WHERE keeps a row only when the answer is TRUE. Follow MySQL as it checks Sales (40) against a list that contains a NULL:</p>
${S(['<code>40 NOT IN (10, 20, NULL)</code> means: 40 is not 10, <b>and</b> 40 is not 20, <b>and</b> 40 is not NULL.', '40 is not 10: TRUE. 40 is not 20: TRUE.', '40 is not NULL: <b>UNKNOWN</b>. NULL means "we do not know the value", so nobody can say.', 'TRUE and TRUE and UNKNOWN gives UNKNOWN. That is not TRUE, so Sales is left out.', 'The same happens to every department. <b>One NULL in the list, and NOT IN returns no rows at all.</b>'])}
<p>Try it: run NOT IN, add an employee with no department, and run it again.</p>
${W('notin-trap')}
<p>Now in your own copy of the database. The demo runs inside a transaction (Day 3) and ends with ROLLBACK, so the extra employee is removed again afterwards:</p>
${R('subquery_db', `START TRANSACTION;
INSERT INTO employees (emp_id, emp_name, salary, dept_id) VALUES (9, 'Nobody', 30000, NULL);
SELECT dept_name FROM departments
WHERE dept_id NOT IN (SELECT dept_id FROM employees);
SELECT d.dept_name FROM departments d
WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id);
ROLLBACK;`)}
${B('see', '', '<p>The NOT IN query returns <b>nothing</b>, with no error and no warning. The NOT EXISTS query still returns Sales and Legal: it checks row by row, and a NULL simply never matches.</p>')}
<p>Two safe ways to write "not in the list":</p>
${T(['Fix', 'Example'], [['Use NOT EXISTS (the best habit)', '<code>WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id)</code>'], ['Remove the NULLs from the list', '<code>WHERE dept_id NOT IN (SELECT dept_id FROM employees WHERE dept_id IS NOT NULL)</code>']])}
${B('trick', 'Default to NOT EXISTS', '<p>NOT EXISTS gives the right answer whether or not NULLs sneak in. Use it for every "which X has no Y?" question.</p>')}
${Q('The list inside NOT IN ( ... ) contains one NULL. How many rows come back?', 'None. Every check ends as UNKNOWN, never TRUE.')}
${M('One NULL inside NOT IN ( ... ) and you get zero rows, silently. Use NOT EXISTS.')}`,
      },
      {
        h: 'ANY and ALL',
        html: `
<p>Two more words compare one value with a whole list. Read them as plain English:</p>
${T(['You write', 'It means', 'In other words'], [['salary &gt; ANY (list)', 'bigger than <b>at least one</b> value in the list', 'bigger than the smallest'], ['salary &gt; ALL (list)', 'bigger than <b>every</b> value in the list', 'bigger than the largest']])}
${B('story', 'Taller than any, taller than all', '<p>A group of friends stands in a line. "Taller than ANY of them" is easy: being taller than the shortest friend is enough. "Taller than ALL of them" is hard: you must beat the tallest.</p>')}
<p>The IT salaries are 60000, 65000 and 38000:</p>
${R('subquery_db', `SELECT emp_name, salary
FROM employees
WHERE salary > ALL (SELECT salary FROM employees WHERE dept_id = 10);`)}
${B('see', '', '<p>Only Farah (70000): the one person who earns more than <b>every</b> IT salary, the largest being 65000.</p>')}
${R('subquery_db', `SELECT emp_name, salary
FROM employees
WHERE salary > ANY (SELECT salary FROM employees WHERE dept_id = 10);`)}
${B('see', '', '<p>7 people: everyone who earns more than <b>at least one</b> IT salary, which means more than the smallest (38000). Only Gokul, who earns exactly 38000, is left out.</p>')}
<p>One more useful fact: <code>= ANY (list)</code> means "equal to at least one value in the list", which is exactly what <code>IN (list)</code> does.</p>
${X('SOME, &lt;&gt; ANY and row subqueries', `<ul><li><b>SOME</b> is just another spelling of ANY.</li><li><b>Careful with &lt;&gt; ANY.</b> <code>x &lt;&gt; ANY (list)</code> means "x differs from at least one value", which is almost always true. It is <b>not</b> the same as NOT IN. The one that matches NOT IN is <code>&lt;&gt; ALL</code> ("differs from every value"), and it has the same NULL trap.</li></ul>
${R('subquery_db', `SELECT dept_name FROM departments
WHERE dept_id <> ANY (SELECT dept_id FROM employees);`)}
<p>All 5 departments come back, even IT, because IT's number (10) differs from at least one value in the list (20, for example).</p>
<p><b>Row subquery</b>: compare several columns at once. Who has the same salary <i>and</i> the same department as Charu? The subquery must return exactly one row.</p>
${R('subquery_db', `SELECT emp_name, salary, dept_id FROM employees
WHERE (salary, dept_id) = (SELECT salary, dept_id FROM employees WHERE emp_name = 'Charu');`)}
<p>Charu and Divya: both earn 40000 in department 20.</p>`)}
${Q('<code>salary &gt; ALL (60000, 65000, 38000)</code> is true for which salaries?', 'Only salaries above 65000, the largest value in the list.')}
${M('&gt; ANY = bigger than the smallest. &gt; ALL = bigger than the largest. = ANY is the same as IN.')}`,
      },
      {
        h: 'Subqueries in FROM and SELECT',
        html: `
<h4>A subquery in FROM: a derived table</h4>
<p>Question: how many employees does the biggest department have? You might try to put one aggregate inside another:</p>
${RC('subquery_db', `SELECT MAX(COUNT(*)) FROM employees GROUP BY dept_id;`)}
${B('see', '', '<p><b>ERROR 1111</b>: Invalid use of group function. MySQL cannot do MAX(COUNT(...)) in one go.</p>')}
<p>So do it in two steps. Count per department in a subquery, then take the MAX of those counts:</p>
${R('subquery_db', `SELECT MAX(staff) AS biggest_department
FROM (SELECT dept_id, COUNT(*) AS staff
      FROM employees
      GROUP BY dept_id) AS t;`)}
${L([['(SELECT dept_id, COUNT(*) AS staff FROM employees GROUP BY dept_id)', 'Step 1, the subquery: a small result table with one row per department. Department 10 has 3 people, 20 has 3, 30 has 2.'], ['AS t', 'Give that result table a name. MySQL insists on it.'], ['SELECT MAX(staff) AS biggest_department FROM ( ... ) AS t', 'Step 2, the outer query: read t like a normal table and take the largest count, 3.']])}
${Wd([['Derived table', 'A subquery in FROM. Its result is used as if it were a table, and it lives only while the query runs.']])}
<p>Forget the name and MySQL stops you:</p>
${RC('subquery_db', `SELECT * FROM (SELECT dept_id, COUNT(*) AS staff FROM employees GROUP BY dept_id);`)}
${B('see', '', '<p><b>ERROR 1248</b>: Every derived table must have its own alias. Add <code>AS t</code> (any name works) after the closing bracket.</p>')}
<h4>A subquery in SELECT: one extra value on every row</h4>
<p>A scalar subquery in the SELECT list adds the same value to every row. Each salary next to the company average, and the difference:</p>
${R('subquery_db', `SELECT emp_name, salary,
       (SELECT AVG(salary) FROM employees) AS company_avg,
       salary - (SELECT AVG(salary) FROM employees) AS diff
FROM employees;`)}
${B('see', '', '<p>Every row shows 52875 as company_avg. diff is positive for the people above the average and negative for the people below it.</p>')}
${X('A subquery in HAVING, a derived table in a JOIN, and WITH', `<p><b>In HAVING.</b> Departments whose total pay is above the average department total. The subquery has a derived table of its own:</p>
${R('subquery_db', `SELECT dept_id, SUM(salary) AS total_pay
FROM employees
GROUP BY dept_id
HAVING SUM(salary) > (SELECT AVG(dept_total)
                      FROM (SELECT SUM(salary) AS dept_total
                            FROM employees GROUP BY dept_id) AS t);`)}
<p>IT (163000) and HR (150000). The average department total is 141000.</p>
<p><b>In a JOIN.</b> A derived table can be joined like any other table:</p>
${R('subquery_db', `SELECT d.dept_name, t.avg_sal
FROM (SELECT dept_id, AVG(salary) AS avg_sal FROM employees GROUP BY dept_id) AS t
JOIN departments d ON t.dept_id = d.dept_id
WHERE t.avg_sal > 52000;`)}
<p><b>WITH.</b> When subqueries get deep, you can name one first with WITH and then use it like a table. This is called a CTE (Common Table Expression), and it is easier to read:</p>
${R('subquery_db', `WITH dept_avg AS (
  SELECT dept_id, AVG(salary) AS avg_sal FROM employees GROUP BY dept_id
)
SELECT d.dept_name, a.avg_sal
FROM dept_avg a
JOIN departments d ON a.dept_id = d.dept_id
WHERE a.avg_sal > 52000;`)}`)}
${Q('You see ERROR 1248. What is missing?', 'A name for the derived table: add <code>AS t</code> after the closing bracket of the subquery in FROM.')}
${M('A subquery in FROM is a derived table and needs a name (AS t). A scalar subquery in SELECT adds the same value to every row.')}`,
      },
      {
        h: 'Change data with a subquery',
        html: `
<p>Subqueries work inside UPDATE and DELETE too. Give everyone in IT a 10% raise, without typing IT's number. This is practice, so it runs inside a transaction and is undone at the end:</p>
${R('subquery_db', `START TRANSACTION;
UPDATE employees
SET salary = salary * 1.10
WHERE dept_id = (SELECT dept_id FROM departments WHERE dept_name = 'IT');
SELECT emp_name, salary FROM employees WHERE dept_id = 10;
ROLLBACK;`)}
${L([['UPDATE employees SET salary = salary * 1.10', 'Multiply each salary by 1.10, which adds 10%.'], ["WHERE dept_id = (SELECT dept_id FROM departments WHERE dept_name = 'IT')", "The subquery finds IT's number (10). Only those rows change."], ['ROLLBACK;', 'Undo it all. In real work you would check the result and then COMMIT.']])}
${B('see', '', '<p>Arun 66000, Bala 71500 and Gokul 41800 inside the transaction. After ROLLBACK the salaries are back to normal.</p>')}
${B('trick', 'Preview before you change', '<p>Before an UPDATE or DELETE with a subquery, run the same WHERE in a SELECT. You see exactly which rows will change.</p>')}
${X('ERROR 1093, and copying rows with INSERT ... SELECT', `<p>Delete the lowest-paid employee? This looks natural, but fails:</p>
${RC('subquery_db', `DELETE FROM employees
WHERE salary = (SELECT MIN(salary) FROM employees);`)}
<p><b>ERROR 1093</b>: You can't specify target table 'employees' for update in FROM clause. MySQL will not change a table while a subquery is reading the same table.</p>
<p>The usual workaround wraps the subquery in a derived table, so MySQL first saves its answer in a temporary table and only then deletes. It also needs safe update mode (Day 3) switched off for a moment, because salary is not a key. Again inside a transaction:</p>
${R('subquery_db', `START TRANSACTION;
SET SQL_SAFE_UPDATES = 0;
DELETE FROM employees
WHERE salary = (SELECT min_sal FROM (SELECT MIN(salary) AS min_sal FROM employees) AS t);
SET SQL_SAFE_UPDATES = 1;
SELECT emp_name FROM employees;
ROLLBACK;`)}
<p>Gokul (38000) is gone inside the transaction, and back after ROLLBACK.</p>
<p><b>INSERT ... SELECT</b> copies rows from a query into a table. <code>CREATE TABLE ... LIKE</code> makes an empty table with the same columns:</p>
${R('subquery_db', `DROP TABLE IF EXISTS high_earners;
CREATE TABLE high_earners LIKE employees;
INSERT INTO high_earners
SELECT * FROM employees WHERE salary > (SELECT AVG(salary) FROM employees);
SELECT emp_name FROM high_earners;`)}`)}
<h4>Subquery or JOIN?</h4>
<p>Many questions can be answered either way. A rough guide:</p>
${T(['Use a subquery when...', 'Use a JOIN when...'], [['you need one value or a list to filter with: the average, the top salary, a list of IDs', 'you need columns from both tables in the result'], ['the question says "has no ..." (use NOT EXISTS)', 'you build a report that combines tables'], ['you want to read the logic step by step', 'the same subquery would repeat for every row of a big table']])}
<h4>Mistakes to recognise</h4>
${T(['Mistake', 'What happens', 'Fix'], [['No brackets around the subquery', 'ERROR 1064', 'Put it in ( )'], ['= with a subquery that returns many rows', 'ERROR 1242', 'Use IN'], ['NOT IN with a NULL in the list', 'No rows, and no error', 'Use NOT EXISTS'], ['A derived table without a name', 'ERROR 1248', 'Add AS t'], ['UPDATE or DELETE that reads the same table', 'ERROR 1093', 'Wrap the subquery in a derived table']])}
${Q('Before running UPDATE ... WHERE dept_id = (subquery), what should you do first?', 'Run the subquery alone, then the same WHERE in a SELECT, so you see exactly which rows will change.')}
${M('Subqueries work in UPDATE and DELETE too. Preview with SELECT first, and practise inside a transaction you can ROLLBACK.')}`,
      },
      {
        h: 'Cybersecurity corner: Day 7',
        html: `
${B('plain', 'Security words in this part', `<ul><li><b>EDR</b> = Endpoint Detection and Response: security software on each laptop or server (the <i>endpoint</i>) that watches for attacks and can cut the machine off from the network.</li><li><b>False negative</b>: a check says "all clear" when there really is a problem. The opposite, a <b>false positive</b>, is an alarm about something harmless.</li><li><b>Coverage report</b>: a report that proves every machine has its protection, for example "every server has EDR".</li><li><b>MFA</b> = Multi-Factor Authentication: a password plus a second proof, such as a one-time code.</li><li><b>Incident response</b>: the steps a team follows after an attack is found: contain it, clean up, recover, learn.</li></ul>`)}
<p><b>The NOT IN trap is a silent false negative</b>, the worst kind of security bug. The <b>soc_lab</b> database lists the company's computers in <code>assets</code> and the installed EDR agents in <code>edr_agents</code>. Which computers have no EDR?</p>
${R('soc_lab', `SELECT a.hostname
FROM assets a
WHERE NOT EXISTS (SELECT 1 FROM edr_agents e WHERE e.host_id = a.host_id);`)}
${B('see', '', '<p>hr-laptop and dev-vm: two unprotected machines.</p>')}
<p>Now one broken agent record arrives, with a NULL host_id. Compare the two reports (inside a transaction, so nothing is kept):</p>
${R('soc_lab', `START TRANSACTION;
INSERT INTO edr_agents (host_id) VALUES (NULL);
SELECT hostname FROM assets
WHERE host_id NOT IN (SELECT host_id FROM edr_agents);
SELECT a.hostname FROM assets a
WHERE NOT EXISTS (SELECT 1 FROM edr_agents e WHERE e.host_id = a.host_id);
ROLLBACK;`)}
${B('see', '', '<p>The NOT IN report is empty: it says "every computer is protected" while two are exposed. The NOT EXISTS report still shows hr-laptop and dev-vm.</p>')}
<p>In every coverage report (users without MFA, servers without patches, computers without EDR), use NOT EXISTS.</p>
<h4>Two more subqueries a SOC analyst writes</h4>
<p>Every login event from an IP address that is on the threat list (ioc_ips, Day 6):</p>
${R('soc_lab', `SELECT event_time, username, src_ip, status
FROM auth_logs
WHERE src_ip IN (SELECT ip FROM ioc_ips);`)}
<p>Users whose number of failed logins is above the average user's (a derived table inside a HAVING):</p>
${R('soc_lab', `SELECT username, COUNT(*) AS failures
FROM auth_logs
WHERE status = 'FAILED'
GROUP BY username
HAVING COUNT(*) > (SELECT AVG(c)
                   FROM (SELECT COUNT(*) AS c FROM auth_logs
                         WHERE status = 'FAILED' GROUP BY username) AS t);`)}
${B('see', '', '<p>admin, with 4 failures: the scanner at 203.0.113.10 kept trying the admin account.</p>')}
${B('cyber', 'Test the inner query first, especially under pressure', '<p>During incident response you may run an UPDATE or DELETE with a subquery to lock accounts or isolate computers. A subquery that matches more than you think can lock out the wrong people. Run the inner query alone first, every time.</p>')}
${Q('Which is safe for a "computers without EDR" report: NOT IN or NOT EXISTS?', 'NOT EXISTS. One NULL in the agent list makes NOT IN return nothing: a silent false negative.')}
${M('Coverage reports ask "which X has no Y?". Answer them with NOT EXISTS.')}`,
      },
    ],
    recap: [
      'A <b>subquery</b> is a query in brackets inside another query. It runs first, and the outer query uses its answer.',
      'One value back (a <b>scalar</b> subquery)? Use = &gt; &lt;. Many values? Use <b>IN</b>. = with many rows gives ERROR 1242.',
      '<b>EXISTS</b> asks "is there at least one matching row?". A <b>correlated</b> subquery uses the outer row, so it runs once per outer row.',
      '<b>NOT IN</b> returns no rows at all if its list contains a NULL. Use <b>NOT EXISTS</b> for every "which X has no Y?" question.',
      '<b>&gt; ANY</b> = bigger than the smallest; <b>&gt; ALL</b> = bigger than the largest.',
      'A subquery in FROM is a <b>derived table</b> and needs a name: <code>( ... ) AS t</code>, or you get ERROR 1248.',
    ],
    exercises: [
      { id: 'd7e1', title: 'Below average', task: 'Show the <code>emp_name</code> of the employees who earn less than the company average.', starter: 'SELECT emp_name\nFROM employees\nWHERE salary < \n', solution: 'SELECT emp_name FROM employees WHERE salary < (SELECT AVG(salary) FROM employees);', check: { type: 'result' }, mustUse: [['\\(\\s*SELECT', 'Use a subquery for the average.']], hint: 'WHERE salary < (SELECT AVG(salary) FROM employees)' },
      { id: 'd7x1', title: 'Staff of IT and Finance', task: 'Show the <code>emp_name</code> of the employees who work in the departments named IT or Finance. Use IN with a subquery on departments, instead of typing the department numbers.', starter: 'SELECT emp_name\nFROM employees\nWHERE dept_id IN (\n', solution: "SELECT emp_name FROM employees WHERE dept_id IN (SELECT dept_id FROM departments WHERE dept_name IN ('IT', 'Finance'));", check: { type: 'result' }, mustUse: [['IN\\s*\\(\\s*SELECT', 'Use IN with a subquery: IN (SELECT dept_id FROM departments ...).']], hint: "WHERE dept_id IN (SELECT dept_id FROM departments WHERE dept_name IN ('IT', 'Finance'))" },
      { id: 'd7e2', title: "Top earner's department", task: 'Show the <code>dept_name</code> of the department where the highest-paid employee works. Use subqueries.', starter: 'SELECT dept_name\nFROM departments\nWHERE dept_id = \n', solution: 'SELECT dept_name FROM departments WHERE dept_id = (SELECT dept_id FROM employees WHERE salary = (SELECT MAX(salary) FROM employees));', check: { type: 'result' }, mustUse: [['\\(\\s*SELECT', 'Use a subquery.']], hint: 'A subquery inside a subquery: dept_id = (SELECT dept_id FROM employees WHERE salary = (SELECT MAX(salary) FROM employees)). Answer: HR.' },
      { id: 'd7e3', title: 'Who manages someone?', task: 'Show the <code>emp_name</code> of every employee who is a manager, meaning at least one other employee has that person\'s emp_id as their manager_id. Use EXISTS.', starter: 'SELECT m.emp_name\nFROM employees m\nWHERE EXISTS (\n', solution: 'SELECT m.emp_name FROM employees m WHERE EXISTS (SELECT 1 FROM employees e WHERE e.manager_id = m.emp_id);', check: { type: 'result' }, mustUse: [['EXISTS', 'Use EXISTS.']], hint: 'Inside the brackets: SELECT 1 FROM employees e WHERE e.manager_id = m.emp_id. Answer: Arun, Bala, Charu, Divya.' },
      { id: 'd7e4', title: 'Departments above the company average', task: 'Show each <code>dept_id</code> whose average salary is above the company average. (Day 5\'s GROUP BY and HAVING, plus a subquery.)', starter: 'SELECT dept_id\nFROM employees\nGROUP BY dept_id\nHAVING \n', solution: 'SELECT dept_id FROM employees GROUP BY dept_id HAVING AVG(salary) > (SELECT AVG(salary) FROM employees);', check: { type: 'result' }, hint: 'HAVING AVG(salary) > (SELECT AVG(salary) FROM employees)' },
      { id: 'd7e5', title: 'More than all of Finance', task: 'Show the <code>emp_name</code> of the employees who earn more than <b>every</b> Finance employee (dept_id 30).', starter: '', solution: 'SELECT emp_name FROM employees WHERE salary > ALL (SELECT salary FROM employees WHERE dept_id = 30);', check: { type: 'result' }, hint: 'WHERE salary > ALL (SELECT salary FROM employees WHERE dept_id = 30). Answer: Arun, Bala, Farah.' },
      { id: 'd7e6', title: 'SOC: unprotected hosts', db: 'soc_lab', setup: 'INSERT INTO edr_agents (host_id) VALUES (NULL);', task: '<b>soc_lab.</b> One EDR record has a NULL host_id (already added). List the <code>hostname</code> of the assets that have no EDR agent. Your answer must still be correct.', starter: 'SELECT hostname FROM assets WHERE host_id NOT IN (SELECT host_id FROM edr_agents);  -- returns nothing. Fix it.\n', solution: 'SELECT hostname FROM assets a WHERE NOT EXISTS (SELECT 1 FROM edr_agents e WHERE e.host_id = a.host_id);', check: { type: 'result' }, hint: 'Use NOT EXISTS, or add WHERE host_id IS NOT NULL inside the subquery.' },
    ],
    quiz: [
      { q: 'In WHERE salary > (SELECT AVG(salary) FROM employees), what runs first?', opts: ['The outer query', 'The subquery in brackets', 'Both at the same time', 'Whichever is shorter'], a: 1, why: 'The subquery works out the average; then the outer query compares each salary with it.' },
      { q: 'A subquery used with = returns 2 rows. What happens?', opts: ['The first row is used', 'ERROR 1242', 'ERROR 1248', 'An empty result'], a: 1, why: '= compares with one value. Use IN for many.' },
      { q: 'What does EXISTS (subquery) check?', opts: ['That a table exists', 'Whether the subquery returns at least one row', 'That a column is not NULL', 'That two values are equal'], a: 1, why: 'It is TRUE as soon as one matching row is found.' },
      { q: 'What makes a subquery "correlated"?', opts: ['It uses JOIN', 'It uses a column of the outer query, so it runs again for each outer row', 'It has GROUP BY', 'It is in FROM'], a: 1, why: 'Example: WHERE e.dept_id = d.dept_id, where d is the outer table.' },
      { q: 'The list inside NOT IN ( ... ) contains one NULL. What comes back?', opts: ['The correct rows', 'No rows at all', 'Every row', 'An error'], a: 1, why: 'Every check ends as UNKNOWN, never TRUE. Use NOT EXISTS.' },
      { q: 'salary > ALL (subquery) means...', opts: ['Bigger than the smallest value', 'Bigger than the largest value', 'Equal to one of the values', 'Bigger than the average'], a: 1, why: '> ANY means bigger than the smallest.' },
      { q: 'A subquery in FROM without AS name gives which error?', opts: ['1093', '1242', '1248', '1054'], a: 2, why: 'Every derived table must have its own alias.' },
      { q: 'For a "computers without EDR" report, which is safest?', opts: ['NOT IN', 'NOT EXISTS', '<> ANY', 'IN'], a: 1, why: 'NOT EXISTS is not fooled by NULLs; NOT IN can silently return nothing.' },
    ],
  });
})();

/* Day 8: views (saved queries) and indexes (fast lookups). */
(function () {
  const { R, RC, C, B, T, W, Wd, L, X, Q, M } = QC.h;

  QC.day({
    n: 8,
    id: 'views-indexes',
    db: 'view_db',
    title: 'Views and indexes',
    short: 'Views & indexes',
    mins: 65,
    goals: ['Explain what a view is: a saved SELECT with a name', 'Create, use, change and drop views', 'Change data through a view, and protect it WITH CHECK OPTION', 'Explain what an index is and create one', 'Read EXPLAIN to see whether MySQL used an index', 'Know when an index cannot help'],
    words: ['View', 'Base table', 'WITH CHECK OPTION', 'Index', 'Full table scan', 'B-tree', 'EXPLAIN', 'Composite index', 'Masking'],
    sections: [
      {
        h: 'What is a view?',
        html: `
<p>Today has two halves. A <b>view</b> saves a query under a name, so it can be reused like a table. An <b>index</b> helps MySQL find rows fast. The practice database <b>view_db</b> has the same departments and employees as Day 7, in its own copy, so whatever you build today stays separate.</p>
${B('story', 'A window', '<p>Through a window you see part of a room. The window holds nothing itself. Move the furniture and you see the change at once. A view is a window onto a table: it shows the rows and columns you chose, always as they are right now.</p>')}
<h4>Your first view</h4>
<p>Many people may look up their colleagues, but nobody should see salaries. Make a view without the salary column:</p>
${R('view_db', `CREATE OR REPLACE VIEW emp_public AS
SELECT emp_id, emp_name, dept_id FROM employees;
SELECT * FROM emp_public;`)}
${L([['CREATE OR REPLACE VIEW emp_public AS', 'Make a view called emp_public. <b>OR REPLACE</b> = if it already exists, replace it, so you can press Run more than once. (Plain CREATE VIEW works too, but the second time it gives ERROR 1050: already exists.)'], ['SELECT emp_id, emp_name, dept_id FROM employees;', 'The saved query. salary is simply not in the list.'], ['SELECT * FROM emp_public;', 'Use the view exactly like a table.']])}
${B('see', '', '<p>8 rows with three columns: emp_id, emp_name and dept_id. No salary.</p>')}
${Wd([['View', 'A saved SELECT with a name. It behaves like a table, but it stores no rows of its own.'], ['Base table', 'The real table that a view reads from. Here: employees.'], ['Virtual table', 'Another name for a view: it looks like a table but is not stored as one.']])}
<p>A normal view stores <b>only the query</b>, never a copy of the data. Each time you use it, MySQL runs the saved SELECT on the base table. (Some other databases also have <i>materialised views</i>, which keep a saved copy of the result. MySQL has none built in.)</p>
${T(['Why use a view?', 'In plain words'], [['Simplicity', 'Hide a long query (joins, grouping) behind a short name'], ['Security', 'Show only some columns or rows, such as everything except salary'], ['Reuse', 'Write a query once, use it everywhere'], ['Consistency', 'Everyone gets the same answer from the same definition']])}
${Q('Does a view store a copy of the data?', 'No. It stores only the SELECT. Every time you use it, it reads fresh data from the base table.')}
${M('A view is a saved SELECT with a name. Use it like a table; it holds no data of its own.')}`,
      },
      {
        h: 'Views always show current data',
        html: `
<p>Because a view only stores the query, it always shows the data as it is <b>right now</b>. Make a view of the IT staff, then add a new IT employee inside a transaction (Day 3) and look again:</p>
${R('view_db', `CREATE OR REPLACE VIEW v_it_staff AS
SELECT emp_name, salary FROM employees WHERE dept_id = 10;
SELECT * FROM v_it_staff;
START TRANSACTION;
INSERT INTO employees (emp_id, emp_name, salary, dept_id, manager_id)
VALUES (9, 'Indu', 48000, 10, 1);
SELECT * FROM v_it_staff;
ROLLBACK;`)}
${B('see', '', '<p>First Arun, Bala and Gokul. After the INSERT, Indu appears in the view automatically: nobody touched the view. ROLLBACK then removes Indu again.</p>')}
<h4>Hide a long query behind a short name</h4>
<p>A view can hold any SELECT, including joins and GROUP BY. Here is a department report with a LEFT JOIN (Day 6) and COUNT (Day 5):</p>
${R('view_db', `CREATE OR REPLACE VIEW dept_summary AS
SELECT d.dept_name,
       COUNT(e.emp_id) AS total_employees,
       AVG(e.salary)   AS avg_salary
FROM departments d
LEFT JOIN employees e ON d.dept_id = e.dept_id
GROUP BY d.dept_name;
SELECT * FROM dept_summary;`)}
${B('see', '', '<p>IT 3, HR 3, Finance 2, Sales 0 and Legal 0, each with its average salary. Now anyone can get this report with one short line, <code>SELECT * FROM dept_summary;</code>, without knowing anything about joins.</p>')}
<h4>Look after your views</h4>
${T(['Command', 'What it does'], [["<code>SHOW FULL TABLES WHERE Table_type = 'VIEW';</code>", 'List the views in the current database'], ['<code>SHOW CREATE VIEW dept_summary;</code>', 'Show the saved query of a view'], ['<code>CREATE OR REPLACE VIEW v AS SELECT ...;</code>', 'Change what a view shows (<code>ALTER VIEW v AS SELECT ...</code> does the same)'], ['<code>DROP VIEW IF EXISTS v;</code>', 'Delete the view. The base table and its rows are not touched.']])}
${R('view_db', `SHOW FULL TABLES WHERE Table_type = 'VIEW';
SHOW CREATE VIEW dept_summary;`)}
${B('see', '', '<p>The views you have made so far, then the saved query of dept_summary. MySQL adds a few words of its own to it, such as ALGORITHM and DEFINER; you can ignore them for now.</p>')}
${B('watch', 'Tables and views share names', '<p>A view cannot have the same name as a table in the same database (ERROR 1050). A common habit is to start view names with <b>v_</b>, as in v_it_staff.</p>')}
${Q('You run DROP VIEW emp_public. What happens to the employees table?', 'Nothing. Dropping a view removes only the saved query, never the base table or its rows.')}
${M('A view always shows current data. Dropping a view never deletes table data.')}`,
      },
      {
        h: 'Change data through a view',
        html: `
<p>A simple view (one table, no GROUP BY, no COUNT or SUM) can be used to change data. The change goes straight to the base table.</p>
${R('view_db', `CREATE OR REPLACE VIEW v_hr_staff AS
SELECT emp_id, emp_name, salary, dept_id FROM employees WHERE dept_id = 20;
UPDATE v_hr_staff SET salary = 42000 WHERE emp_id = 3;
SELECT emp_name, salary FROM employees WHERE emp_id = 3;`)}
${B('see', '', '<p>Charu (emp_id 3) now earns 42000 in the real employees table, although you updated the view.</p>')}
<h4>The escape problem</h4>
<p>v_hr_staff shows only department 20. What if someone uses it to move Charu to department 10?</p>
${R('view_db', `START TRANSACTION;
UPDATE v_hr_staff SET dept_id = 10 WHERE emp_id = 3;
SELECT * FROM v_hr_staff;
ROLLBACK;`)}
${B('see', '', "<p>The UPDATE works, and Charu vanishes from v_hr_staff: the row now belongs to IT, outside the view's WHERE. A row has escaped through the view. (ROLLBACK puts it back.)</p>")}
<h4>WITH CHECK OPTION: no escaping</h4>
${RC('view_db', `CREATE OR REPLACE VIEW v_hr_staff AS
SELECT emp_id, emp_name, salary, dept_id FROM employees WHERE dept_id = 20
WITH CHECK OPTION;
UPDATE v_hr_staff SET dept_id = 10 WHERE emp_id = 3;`)}
${L([['WHERE dept_id = 20', 'The view shows only department 20.'], ['WITH CHECK OPTION', "Every change made through this view must still match the view's WHERE. Otherwise MySQL refuses it."]])}
${B('see', '', "<p><b>ERROR 1369</b>: CHECK OPTION failed 'view_db.v_hr_staff'. The move is refused. Changes that keep the row inside the view, such as a new salary, still work.</p>")}
${Wd([['WITH CHECK OPTION', 'Added at the end of CREATE VIEW. It stops any INSERT or UPDATE through the view that would create a row the view itself could not show.']])}
<h4>Some views cannot be changed at all</h4>
<p>If a view shows calculated values, such as a COUNT per group, MySQL cannot know which real rows to change:</p>
${RC('view_db', `CREATE OR REPLACE VIEW v_dept_count AS
SELECT dept_id, COUNT(*) AS staff FROM employees GROUP BY dept_id;
UPDATE v_dept_count SET staff = 1 WHERE dept_id = 10;`)}
${B('see', '', '<p><b>ERROR 1288</b>: The target table v_dept_count of the UPDATE is not updatable. A view with GROUP BY, COUNT, SUM, AVG, DISTINCT or UNION is read-only.</p>')}
${X('LOCAL and CASCADED, and the limits of views', `<p>A view can be built on another view. <b>WITH CASCADED CHECK OPTION</b> (what plain WITH CHECK OPTION means) checks the rule of this view <i>and</i> the rules of the views it is built on. <b>WITH LOCAL CHECK OPTION</b> checks this view's rule, plus only those lower views that have a check option of their own.</p>
${T(['Views are good at', 'Views are not so good at'], [['Making complex queries simple', 'Some views cannot be updated'], ['Hiding columns and rows', 'A view on a view on a view gets slow and hard to follow'], ['Reusing one query', 'If the base table changes (a column is dropped), the view breaks'], ['Giving each user their own view', "A view has no index of its own: it uses the base table's indexes"]])}`)}
${Q('What does WITH CHECK OPTION stop?', "Changes made through the view that would move a row outside the view's WHERE. MySQL refuses them with ERROR 1369.")}
${M('Simple views can be updated, and the change goes to the base table. WITH CHECK OPTION stops rows from escaping the view.')}`,
      },
      {
        h: 'What is an index?',
        html: `
${B('story', 'The index at the back of a book', '<p>Your textbook has 500 pages. To find "foreign key", you do not read all 500 pages: you turn to the index at the back, where the words are sorted A to Z, and it says "page 212". A database index works the same way: a sorted list of values, each pointing to its row.</p>')}
<p>Without an index, MySQL finds <code>WHERE emp_name = 'Charu'</code> by reading every row from first to last. That is called a <b>full table scan</b>. Fine for 8 rows; painful for 8 million.</p>
${Wd([['Index', 'A sorted lookup list for one or more columns, so MySQL can jump to the matching rows instead of reading them all.'], ['Full table scan', 'Reading every row of a table, because no index helps.'], ['B-tree', 'The shape MySQL stores an index in: a short, wide, sorted tree. Finding one value takes only a few steps, even among millions of rows.']])}
<h4>Create an index</h4>
${RC('view_db', `CREATE INDEX idx_emp_name ON employees (emp_name);
SHOW INDEX FROM employees;`)}
${L([['CREATE INDEX idx_emp_name', 'Make an index called idx_emp_name. Starting index names with idx_ is a common habit.'], ['ON employees (emp_name);', 'It sorts the emp_name column of employees.'], ['SHOW INDEX FROM employees;', 'List every index on the table.']])}
${B('see', '', '<p>Three indexes: <b>PRIMARY</b> on emp_id (MySQL makes one for every primary key), your <b>idx_emp_name</b>, and <b>employees_ibfk_1</b> on dept_id (MySQL makes one for every foreign key; ibfk = InnoDB foreign key). Press Run again and the first line gives ERROR 1061, Duplicate key name, because the index already exists. That is fine.</p>')}
${T(['Kind of index', 'What it does', 'How you get it'], [['Primary key', 'Finds a row by its ID; no duplicates, no NULL', 'Automatically, with PRIMARY KEY'], ['Unique', 'Fast lookups, and no two rows may share a value', 'CREATE UNIQUE INDEX ..., or UNIQUE on the column'], ['Normal', 'Fast lookups; duplicates allowed', 'CREATE INDEX ...'], ['Composite', 'One index on two or more columns together', 'CREATE INDEX ... ON t (col1, col2)']])}
<p>A <b>unique</b> index also works as a rule, like the UNIQUE constraint on Day 2:</p>
${RC('view_db', `CREATE UNIQUE INDEX idx_unique_name ON employees (emp_name);
INSERT INTO employees (emp_id, emp_name) VALUES (30, 'Arun');
DROP INDEX idx_unique_name ON employees;`)}
${B('see', '', "<p><b>ERROR 1062</b>: Duplicate entry 'Arun'. The unique index blocked a second Arun. The last line removes the demo index again.</p>")}
${B('watch', 'Never make a name unique in real life', '<p>Two different people can share a name. Unique indexes belong on values that really are one of a kind: email addresses, usernames, ID card numbers.</p>')}
${T(['Indexes are good for', 'Indexes cost'], [['Faster WHERE, JOIN and ORDER BY', 'Extra disk space'], ['Enforcing unique values', 'Slower INSERT, UPDATE and DELETE, because every index must be updated too']])}
${X('How InnoDB stores a table and its indexes', `<ul><li><b>Clustered index</b>: InnoDB stores the rows themselves in primary key order. So the primary key index <i>is</i> the table, which is why a lookup by primary key is the fastest of all.</li><li><b>Secondary index</b>: every other index. Each entry holds the indexed value plus the row's primary key, and MySQL then uses that key to fetch the row.</li><li><b>Cardinality</b> of an index: how many different values the column has. High cardinality (email addresses) makes a great index; low cardinality (a Y/N column) makes a weak one.</li></ul>`)}
${Q("With no index on emp_name, how does MySQL find WHERE emp_name = 'Charu'?", 'It reads every row from first to last: a full table scan.')}
${M('An index is a sorted lookup list, like the index of a book. Reads get faster; writes get a little slower.')}`,
      },
      {
        h: 'EXPLAIN: did MySQL use an index?',
        html: `
<p>How do you know whether MySQL uses your index? Put <b>EXPLAIN</b> in front of a query. MySQL then shows its <b>plan</b> instead of running the query. The plan is chosen by the <b>optimizer</b>, the part of MySQL that decides how to run each query: which index to use, and in which order to read the tables.</p>
<p>First, a search on salary, which has no index:</p>
${R('view_db', `EXPLAIN SELECT * FROM employees WHERE salary = 58000;`)}
${B('see', '', '<p>type <b>ALL</b>, key <b>NULL</b>, rows <b>8</b>: a full table scan. MySQL would read all 8 rows.</p>')}
<p>Now a search on emp_name, which has idx_emp_name from the previous part:</p>
${R('view_db', `EXPLAIN SELECT * FROM employees WHERE emp_name = 'Elan';`)}
${B('see', '', '<p>type <b>ref</b>, key <b>idx_emp_name</b>, rows <b>1</b>: MySQL jumps straight to Elan through the index. (If key shows NULL, run the CREATE INDEX box in the previous part first.)</p>')}
${T(['Column', 'What it tells you'], [['type', 'How MySQL reaches the rows. ALL = it reads every row (the worst).'], ['possible_keys', 'The indexes that could help'], ['key', 'The index MySQL chose. NULL = none.'], ['rows', 'About how many rows MySQL expects to read'], ['Extra', 'Extra details, such as "Using where"']])}
${T(['type, from best to worst', 'Meaning'], [['const', 'At most one row, found by the primary key or a unique index'], ['ref', 'Rows found through a normal index'], ['range', "A range of values read from an index (BETWEEN, &gt;, LIKE 'Ch%')"], ['index', 'The whole index is read'], ['ALL', 'The whole table is read: a full table scan']])}
${B('lab', 'EXPLAIN on this site', '<p>The browser engine is not MySQL, so this site translates its own plan into MySQL-style columns, and shows the raw browser plan in an extra column, browser_plan. Real MySQL may decide differently on tiny tables: reading 8 rows can be cheaper than using an index.</p>')}
${Wd([['EXPLAIN', 'Put it before a SELECT to see the plan MySQL would use, without running the query.'], ['EXPLAIN ANALYZE', 'Runs the query for real and reports what each step did and how long it took.']])}
${Q('EXPLAIN shows type ALL and key NULL. What does that mean?', 'No index is used: MySQL reads every row (a full table scan).')}
${M('EXPLAIN shows the plan. Look at key (which index) and type (ALL = full table scan, the worst).')}`,
      },
      {
        h: 'Feel the difference: 100,000 rows',
        html: `
<p>On 8 rows nobody notices an index. Make a practice table with <b>100,000 rows</b> and the difference becomes easy to see. Run this setup box once; it takes about a second:</p>
${R('view_db', `SET SESSION cte_max_recursion_depth = 100000;
DROP TABLE IF EXISTS big_test;
CREATE TABLE big_test (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50), score INT);
INSERT INTO big_test (name, score)
WITH RECURSIVE numbers AS (
  SELECT 0 AS n UNION ALL SELECT n + 1 FROM numbers WHERE n < 99999
)
SELECT CONCAT('user', n), n % 100 FROM numbers;
SELECT COUNT(*) FROM big_test;`)}
${B('see', '', '<p>100000. The rows are named user0, user1, user2 and so on up to user99999. You do not need to understand how this box makes them; the optional part below explains it.</p>')}
<p>Find one user while there is no index on name. <b>EXPLAIN ANALYZE</b> runs the query for real and reports what it did:</p>
${R('view_db', `EXPLAIN ANALYZE SELECT * FROM big_test WHERE name = 'user77777';`)}
${B('see', '', '<p>A table scan: about 100,000 rows examined to find 1.</p>')}
<p>Now add an index and ask again:</p>
${RC('view_db', `CREATE INDEX idx_name ON big_test (name);
EXPLAIN ANALYZE SELECT * FROM big_test WHERE name = 'user77777';`)}
${B('see', '', '<p>An index lookup: about 1 row examined, in a much shorter time. (Press Run twice and the first line gives ERROR 1061, because the index already exists; the second line still runs.)</p>')}
${W('index-race')}
${X('How the setup box made 100,000 rows', `<ul><li><code>WITH RECURSIVE numbers AS (...)</code> builds a temporary list of numbers. It starts with 0 (<code>SELECT 0 AS n</code>) and keeps adding 1 (<code>SELECT n + 1 FROM numbers WHERE n &lt; 99999</code>) until it reaches 99999. A query that keeps using its own result like this is called <b>recursive</b>.</li><li>MySQL stops after 1000 rounds of recursion by default, as a safety limit. <code>SET SESSION cte_max_recursion_depth = 100000;</code> raises that limit for your session. It must run <b>before</b> the INSERT, or you get ERROR 3636.</li><li><code>CONCAT('user', n)</code> joins pieces of text: user0, user1 and so on. <code>n % 100</code> is the remainder after dividing by 100, so score goes from 0 to 99 and then starts again.</li></ul>`)}
${Q('Searching 100,000 rows by name: what does the index change in EXPLAIN ANALYZE?', 'The rows examined drop from about 100,000 (a table scan) to about 1 (an index lookup).')}
${M('On big tables, an index on the column in your WHERE turns a full scan into a quick lookup.')}`,
      },
      {
        h: 'When an index cannot help',
        html: `
<p>An index is sorted from the <b>start</b> of each value, like a dictionary. Anything that stops MySQL from using that order makes it read every row again. Test three searches on big_test (the index idx_name from the previous part must exist):</p>
${R('view_db', `EXPLAIN SELECT * FROM big_test WHERE name LIKE 'user7777%';
EXPLAIN SELECT * FROM big_test WHERE name LIKE '%7777';
EXPLAIN SELECT * FROM big_test WHERE UPPER(name) = 'USER77777';`)}
${B('see', '', "<p>The first uses idx_name (type <b>range</b>): the start of the value is known, so MySQL can jump to 'user7777' in the sorted list. The other two are type <b>ALL</b>: a full scan.</p>")}
${T(['Situation', 'Example', 'Why the index cannot help'], [['A wildcard at the start', "LIKE '%7777'", "The start of the value is unknown, so the sorted order is no use. (LIKE 'user7777%' is fine.)"], ['A function around the column', "UPPER(name) = 'USER77777'", 'The index stores name as it is, not UPPER(name)'], ['A tiny table', '8 rows', 'Reading 8 rows is cheaper than using the index'], ['Very few different values', 'A column that only holds Y or N', 'The index hardly narrows the search']])}
${B('trick', 'You rarely need UPPER() for searching', "<p>MySQL text comparisons ignore upper and lower case by default, so <code>emp_name = 'charu'</code> already finds 'Charu'. Wrapping the column in UPPER() only stops the index from working.</p>")}
<h4>Indexes on two columns: the phone book rule</h4>
<p>A <b>composite index</b> covers two or more columns together, in a fixed order. Make one on (dept_id, salary) and test it:</p>
${R('view_db', `CREATE INDEX idx_dept_salary ON employees (dept_id, salary);
EXPLAIN SELECT * FROM employees WHERE dept_id = 20 AND salary = 40000;
EXPLAIN SELECT * FROM employees WHERE salary = 40000;
DROP INDEX idx_dept_salary ON employees;`)}
${B('see', '', '<p>With dept_id and salary in the WHERE, MySQL uses idx_dept_salary. With salary alone it cannot (type ALL). The last line removes the demo index again.</p>')}
${B('story', 'The phone book', '<p>A phone book is sorted by surname, then by first name. You can find everyone called Kumar, or "Kumar, Asha", straight away. But you cannot find everyone whose first name is Asha without reading the whole book. An index on (dept_id, salary) works the same way: it helps when the WHERE uses dept_id, or dept_id and salary, but not salary alone. This is called the <b>left-most prefix rule</b>.</p>')}
${Wd([['Composite index', 'One index on two or more columns, sorted by the first column, then by the second. It helps only when the WHERE uses the first (left-most) column.']])}
${Q("Which of these can use an index on name: LIKE '%aru', LIKE 'Aru%' or UPPER(name) = 'ARU'?", "Only LIKE 'Aru%', because the start of the value is known.")}
${M('Indexes help when MySQL can use their sorted order: no wildcard at the start, no function around the column, and the left-most column first.')}`,
      },
      {
        h: 'Cybersecurity corner: Day 8',
        html: `
<p><b>Least privilege</b> (Day 1) means each account gets only what it needs. Views are one of the best tools for it: give an analyst a view, not the whole table.</p>
<h4>A masking view</h4>
<p><b>Masking</b> = showing only part of a value, so people can recognise it without seeing all of it, like 98******10 for a phone number.</p>
${R('view_db', `DROP TABLE IF EXISTS staff;
CREATE TABLE staff (id INT PRIMARY KEY, name VARCHAR(30), phone VARCHAR(16));
INSERT INTO staff VALUES (1, 'Asha', '9876543210'), (2, 'Ravi', '9123456789');
CREATE OR REPLACE VIEW v_staff_masked AS
SELECT id, name, CONCAT(LEFT(phone, 2), '******', RIGHT(phone, 2)) AS phone_masked
FROM staff;
SELECT * FROM v_staff_masked;`)}
${L([['LEFT(phone, 2)', 'The first 2 characters: 98.'], ['RIGHT(phone, 2)', 'The last 2 characters: 10.'], ["CONCAT(LEFT(phone, 2), '******', RIGHT(phone, 2))", 'Join the three pieces of text together: 98******10.']])}
${B('see', '', '<p>Asha 98******10 and Ravi 91******89. The full numbers stay in the staff table.</p>')}
<p>On a real server, you then let the analyst read the view and nothing else. <b>GRANT</b> gives a right to an account (Day 1):</p>
${C(`CREATE USER 'analyst'@'localhost' IDENTIFIED BY 'a-long-unique-passphrase-here';
GRANT SELECT ON view_db.v_staff_masked TO 'analyst'@'localhost';
-- analyst can now read the view, but SELECT on staff gives ERROR 1142 (access denied)`, 'on a real server')}
${X('Whose rights does a view use? DEFINER and INVOKER', `<p>The <b>definer</b> is the account that created a view; the <b>invoker</b> is the account that uses it. By default a view runs with <code>SQL SECURITY DEFINER</code>: the creator's rights. That is what lets analyst read v_staff_masked without any right on staff. It also means that a careless view made by an admin gives everyone who may use it the admin's reach. <code>SQL SECURITY INVOKER</code> makes the view use the caller's own rights instead. During an audit, check who defined each view and stored program (Day 9 shows how).</p>`)}
<h4>Indexes and security work</h4>
<p><b>Indexes make log searches fast.</b> soc_lab's auth_logs table has a composite index on (src_ip, event_time), so "all events from this IP since 9:00" is a quick lookup:</p>
${R('soc_lab', `EXPLAIN SELECT * FROM auth_logs
WHERE src_ip = '203.0.113.10' AND event_time >= '2026-11-20 09:00:00';`)}
${B('see', '', '<p>key <b>idx_ip_time</b>, type range: the index is used, with src_ip as its left-most column.</p>')}
<ul><li><b>Slow queries can be an attack.</b> Flooding a database with heavy queries that no index can help makes it too slow for real users. That is a <b>denial of service</b> (DoS): an attack on availability, the A of the CIA triad (Day 1).</li><li><b>Wildcard hunts are expensive.</b> <code>LIKE '%mimikatz%'</code> (mimikatz is a well-known password-stealing tool) has a wildcard at the start, so it scans the whole log table. That is why log tools such as SIEMs build their own search indexes.</li><li><b>Unique indexes protect integrity</b>, for example one account per email address, which also blocks duplicate-account tricks.</li></ul>
${Q('Why give an analyst a view instead of the table?', 'The view shows only what the job needs, such as a masked phone number. With GRANT on the view alone, the full table stays out of reach: least privilege.')}
${M('Views are a least-privilege tool: hide and mask columns, then GRANT the view, not the table.')}`,
      },
    ],
    recap: [
      'A <b>view</b> is a saved SELECT with a name. It stores no data, so it always shows the base table as it is right now.',
      '<code>CREATE OR REPLACE VIEW v AS SELECT ...;</code> makes or changes a view. <code>DROP VIEW</code> never touches the table data.',
      'Simple views can be updated. <b>WITH CHECK OPTION</b> refuses changes that would move a row outside the view (ERROR 1369). Views with GROUP BY or COUNT cannot be updated (ERROR 1288).',
      'An <b>index</b> is a sorted lookup list, like the index of a book. Without one, MySQL does a <b>full table scan</b>.',
      '<b>EXPLAIN</b> shows the plan: key = the index used (NULL = none), and type ALL = a full table scan.',
      'An index cannot help with a wildcard at the start, a function around the column, or a composite index whose first column is missing from the WHERE.',
    ],
    exercises: [
      { id: 'd8e1', title: 'A high_paid view', task: 'Create a view <code>high_paid</code> that shows <code>emp_name</code> and <code>salary</code> of the employees who earn more than 45,000.', starter: 'CREATE VIEW high_paid AS\n', solution: 'CREATE VIEW high_paid AS SELECT emp_name, salary FROM employees WHERE salary > 45000;', check: { type: 'state', verify: 'SELECT * FROM high_paid ORDER BY emp_name;' }, hint: 'CREATE VIEW high_paid AS SELECT ... FROM employees WHERE ...;' },
      { id: 'd8e2', title: 'Employee and manager view', task: 'Create a view <code>emp_manager_view</code> with two columns: <code>employee</code> (the employee\'s name) and <code>manager</code> (their manager\'s name, NULL for the top boss).', starter: 'CREATE VIEW emp_manager_view AS\n', solution: 'CREATE VIEW emp_manager_view AS SELECT e.emp_name AS employee, m.emp_name AS manager FROM employees e LEFT JOIN employees m ON e.manager_id = m.emp_id;', check: { type: 'state', verify: 'SELECT employee, manager FROM emp_manager_view ORDER BY employee;' }, hint: 'A self join from Day 6: employees e LEFT JOIN employees m ON e.manager_id = m.emp_id, with AS employee and AS manager.' },
      { id: 'd8e3', title: 'Protect a view', task: 'Create <code>v_finance</code> showing emp_id, emp_name, salary and dept_id of department 30, so that nobody can move a row out of department 30 through the view. Then prove it: try to set Elan\'s dept_id (emp_id 5) to 10 through the view.', starter: '', solution: "CREATE VIEW v_finance AS SELECT emp_id, emp_name, salary, dept_id FROM employees WHERE dept_id = 30 WITH CHECK OPTION;\nUPDATE v_finance SET dept_id = 10 WHERE emp_id = 5;", check: { type: 'error', code: 1369 }, mustUse: [['WITH\\s+(CASCADED\\s+|LOCAL\\s+)?CHECK\\s+OPTION', 'Add WITH CHECK OPTION.']], hint: 'End the CREATE VIEW with WITH CHECK OPTION. The UPDATE should then fail with ERROR 1369.' },
      { id: 'd8e5', title: 'Make EXPLAIN use an index', task: "Make <code>EXPLAIN SELECT * FROM employees WHERE salary &gt; 60000;</code> show an index in the <code>key</code> column. You need to create the right index first. Name it <code>idx_salary</code>.", starter: 'EXPLAIN SELECT * FROM employees WHERE salary > 60000;\n', solution: 'CREATE INDEX idx_salary ON employees (salary);\nEXPLAIN SELECT * FROM employees WHERE salary > 60000;', check: { type: 'result', cols: [0, 3, 5] }, hint: 'CREATE INDEX idx_salary ON employees (salary); then the EXPLAIN line.' },
      { id: 'd8x1', title: 'A two-column index', task: "Searches by department and salary together are slow. Create a composite index named <code>idx_dept_pay</code> on employees, with dept_id first and salary second. Then run <code>EXPLAIN SELECT * FROM employees WHERE dept_id = 30 AND salary &gt; 50000;</code> and check that key shows your index.", starter: '', solution: 'CREATE INDEX idx_dept_pay ON employees (dept_id, salary);\nEXPLAIN SELECT * FROM employees WHERE dept_id = 30 AND salary > 50000;', check: { type: 'result', cols: [0, 3, 5] }, mustUse: [['CREATE\\s+INDEX', 'Create the index first with CREATE INDEX.']], hint: 'CREATE INDEX idx_dept_pay ON employees (dept_id, salary); then the EXPLAIN line.' },
    ],
    quiz: [
      { q: 'Does a normal view store a copy of the data?', opts: ['Yes, a full copy', 'No, only the SELECT', 'Only the indexes', 'Only the first 100 rows'], a: 1, why: 'It reads fresh data from the base tables every time.' },
      { q: 'You DROP a view. What happens to the base table?', opts: ['It is deleted too', 'Nothing', 'Its rows are emptied', 'It becomes read-only'], a: 1, why: 'Dropping a view removes only the saved query.' },
      { q: 'What does WITH CHECK OPTION do?', opts: ['Speeds up the view', "Refuses changes through the view that would move a row outside its WHERE (ERROR 1369)", 'Checks the SQL for typing mistakes', 'Adds an index'], a: 1, why: 'Rows cannot escape the view.' },
      { q: 'Which view can NOT be updated?', opts: ['SELECT emp_id, emp_name FROM employees', 'SELECT dept_id, COUNT(*) FROM employees GROUP BY dept_id', 'SELECT * FROM employees WHERE dept_id = 20', 'SELECT emp_id, salary FROM employees'], a: 1, why: 'Grouped and counted values do not map back to single rows (ERROR 1288).' },
      { q: 'An index is most like...', opts: ['A copy of the table', 'The index at the back of a book', 'A backup', 'A view'], a: 1, why: 'A sorted list that points to where each value is.' },
      { q: 'In EXPLAIN, which type is the worst?', opts: ['const', 'ref', 'range', 'ALL'], a: 3, why: 'ALL means a full table scan: every row is read.' },
      { q: 'Which WHERE can use a normal index on name?', opts: ["LIKE '%aru'", "UPPER(name) = 'ARU'", "LIKE 'Aru%'", "LIKE '%a%'"], a: 2, why: 'Only a known start lets MySQL jump into the sorted index.' },
      { q: 'Why can WHERE salary = 50000 not use INDEX (dept_id, salary)?', opts: ['Numbers cannot be indexed', 'The left-most prefix rule: the index is sorted by dept_id first', 'It needs LIKE', 'The index is full'], a: 1, why: 'Like a phone book sorted by surname: you cannot search by first name alone.' },
    ],
  });
})();

/* Day 9: stored procedures, functions, triggers, and transactions with SAVEPOINT. */
(function () {
  const { R, RC, C, B, T, W, Wd, L, X, Q, M, S, RS } = QC.h;

  QC.day({
    n: 9,
    id: 'procedures',
    db: 'day9_db',
    title: 'Procedures, functions, triggers and transactions',
    short: 'Procedures',
    mins: 75,
    goals: ['Save SQL steps as a stored procedure and run them with CALL', 'Pass values in and out with IN and OUT parameters', 'Write a stored function and use it inside SELECT', 'Make a trigger run by itself on INSERT, UPDATE or DELETE', 'Undo part of a transaction with SAVEPOINT', 'Combine a procedure with a transaction, and stop SQL injection with prepared statements'],
    words: ['Stored procedure', 'Delimiter', 'Parameter', 'Stored function', 'DETERMINISTIC', 'Trigger', 'SIGNAL', 'SAVEPOINT', 'EXIT HANDLER', 'Prepared statement'],
    sections: [
      {
        h: 'What is a stored procedure?',
        html: `
${B('story', 'A recipe card', '<p>Instead of explaining every step to the cook each time, you write the recipe once, give it a name, and just say "make the masala dosa". A <b>stored procedure</b> is a recipe card for MySQL: SQL steps saved on the server under a name. <b>CALL</b> is "make it".</p>')}
<p>Today's practice database is <b>day9_db</b>:</p>
${R('day9_db', `SELECT * FROM employees;
SELECT * FROM accounts;`)}
${B('see', '', '<p>4 employees (Anu, Ravi, Meena and Karthik) and 2 bank accounts: Anu has 10000 and Ravi 5000. The accounts table has a CHECK rule (Day 2): a balance can never go below 0.</p>')}
<h4>The semicolon problem, and DELIMITER</h4>
<p>Before the first procedure, one small problem has to be solved:</p>
${S(['MySQL normally treats <code>;</code> as "end of command, run it now".', 'A procedure has commands inside it, and each ends with its own <code>;</code>.', 'So the first <code>;</code> inside the procedure would cut it in half.', 'The fix: for a moment, make <code>//</code> the end-of-command sign with <code>DELIMITER //</code>. Write the procedure, end it with <code>//</code>, then switch back with <code>DELIMITER ;</code>.'])}
<h4>Your first procedure</h4>
${R('day9_db', `DROP PROCEDURE IF EXISTS show_all_employees;
DELIMITER //
CREATE PROCEDURE show_all_employees()
BEGIN
  SELECT * FROM employees;
END //
DELIMITER ;
CALL show_all_employees();`)}
${L([['DROP PROCEDURE IF EXISTS show_all_employees;', 'Remove an older version if there is one, so you can press Run again. (CREATE PROCEDURE a second time gives ERROR 1304: already exists.) Every box today starts like this.'], ['DELIMITER //', 'From now on, // ends a command.'], ['CREATE PROCEDURE show_all_employees()', 'Make a procedure with this name. The empty brackets mean it takes no input.'], ['BEGIN', 'The steps start here.'], ['  SELECT * FROM employees;', 'The only step. This ; does not end the CREATE, because // is the end sign now.'], ['END //', 'The steps end here, and // sends the whole CREATE PROCEDURE to MySQL.'], ['DELIMITER ;', 'Back to normal: ; ends commands again.'], ['CALL show_all_employees();', 'Run the procedure.']])}
${B('see', '', '<p>The 4 employees, exactly as if you had typed the SELECT yourself. The procedure stays saved on the server until you DROP it.</p>')}
${Wd([['Stored procedure', 'A named set of SQL steps saved on the server and run with CALL.'], ['BEGIN ... END', 'The start and the end of the steps inside a procedure.'], ['Delimiter', 'The sign that ends a command, normally <code>;</code>. DELIMITER changes it.'], ['CALL', 'Runs a stored procedure.']])}
${B('real', 'DELIMITER is not SQL', '<p>DELIMITER is understood by the program you type into (MySQL Workbench, the mysql command line, and this site), not by the MySQL server. Programs that create a procedure from code, such as a Python app, do not need it.</p>')}
${B('exam', 'Why use stored procedures?', '<p>Good answers in an interview: <b>reuse</b> (write once, CALL many times), <b>one place to change</b> the logic, <b>access control</b> (a user may run a procedure without any right on its tables), and <b>fewer round trips</b> (a round trip is one message from the app to the server and back). Do not promise that procedures are always faster: in MySQL the gain comes mostly from the fewer round trips.</p>')}
${Q('Why do we write DELIMITER // before CREATE PROCEDURE?', 'The procedure has ; inside it. With // as the end sign for a moment, the whole procedure is sent as one command.')}
${M('A stored procedure is saved SQL with a name. Wrap it in DELIMITER // ... DELIMITER ; and run it with CALL.')}`,
      },
      {
        h: 'Parameters: send values in and out',
        html: `
<p>A recipe often has a blank: "dosa for ___ people". A procedure can have blanks too. They are called <b>parameters</b>, and you fill them in when you CALL it.</p>
<h4>IN: a value you send in</h4>
${R('day9_db', `DROP PROCEDURE IF EXISTS get_by_department;
DELIMITER //
CREATE PROCEDURE get_by_department(IN p_dept VARCHAR(30))
BEGIN
  SELECT * FROM employees WHERE department = p_dept;
END //
DELIMITER ;
CALL get_by_department('IT');`)}
${L([['get_by_department(IN p_dept VARCHAR(30))', 'One parameter: <b>IN</b> (a value comes in), named p_dept, holding text up to 30 characters.'], ['WHERE department = p_dept', 'Use the value that came in.'], ["CALL get_by_department('IT');", "Fill the blank with 'IT'."]])}
${B('see', '', "<p>Anu and Meena, the IT staff. Change 'IT' to 'HR' in the last line and run again: same procedure, different answer.</p>")}
${B('watch', 'Why the p_ in p_dept?', '<p>Never give a parameter the same name as a column. If this parameter were called <code>department</code>, MySQL would read <code>WHERE department = department</code> as the parameter on <b>both</b> sides. That is always true, so you would get every employee, with no error. The <b>p_</b> prefix (p for parameter) keeps the names apart.</p>')}
<h4>OUT: a value that comes back</h4>
${R('day9_db', `DROP PROCEDURE IF EXISTS count_employees;
DELIMITER //
CREATE PROCEDURE count_employees(OUT p_total INT)
BEGIN
  SELECT COUNT(*) INTO p_total FROM employees;
END //
DELIMITER ;
CALL count_employees(@result);
SELECT @result;`)}
${L([['count_employees(OUT p_total INT)', '<b>OUT</b>: this parameter carries a value back out to you.'], ['SELECT COUNT(*) INTO p_total FROM employees;', '<b>INTO</b> stores the answer in p_total instead of showing it.'], ['CALL count_employees(@result);', 'Run it, and catch what comes back in <code>@result</code>.'], ['SELECT @result;', 'Show what was caught: 4.']])}
${Wd([['Parameter', 'A value passed into or out of a procedure when you CALL it.'], ['@result', 'A <b>user variable</b>: a named box for one value. Its name starts with @, and it lasts until you disconnect.'], ['SELECT ... INTO', "Store a query's answer in a variable instead of showing it."]])}
${T(['Kind', 'Direction', 'Example'], [['IN', 'Into the procedure (the default if you write nothing)', 'IN p_dept VARCHAR(30)'], ['OUT', 'Out of the procedure, back to you', 'OUT p_total INT'], ['INOUT', 'In with a value, and back out changed', 'INOUT p_counter INT']])}
${Q('What does OUT mean on a parameter?', 'The procedure puts a value into it, and you receive that value after the CALL, for example in @result.')}
${M('Parameters are the blanks in a procedure. IN sends a value in; OUT brings one back. Start their names with p_.')}`,
      },
      {
        h: 'Variables and decisions: DECLARE and IF',
        html: `
<p>Inside a procedure you can keep a value for a moment and make decisions, like in a small program.</p>
${R('day9_db', `DROP PROCEDURE IF EXISTS check_salary;
DELIMITER //
CREATE PROCEDURE check_salary(IN p_id INT)
BEGIN
  DECLARE v_sal DECIMAL(10,2);
  SELECT salary INTO v_sal FROM employees WHERE emp_id = p_id;
  IF v_sal >= 55000 THEN
    SELECT 'High salary' AS category;
  ELSEIF v_sal >= 45000 THEN
    SELECT 'Medium salary' AS category;
  ELSE
    SELECT 'Low salary' AS category;
  END IF;
END //
DELIMITER ;
CALL check_salary(1);`)}
${L([['DECLARE v_sal DECIMAL(10,2);', 'Make a <b>local variable</b> called v_sal (v for variable). It exists only while the procedure runs.'], ['SELECT salary INTO v_sal ... WHERE emp_id = p_id;', 'Look up the salary of the employee asked for, and keep it in v_sal.'], ['IF v_sal >= 55000 THEN', 'If the salary is 55000 or more, do the next line.'], ['ELSEIF v_sal >= 45000 THEN', 'Otherwise, if it is 45000 or more, do this instead.'], ['ELSE', 'In every other case, do this.'], ['END IF;', 'The end of the IF.']])}
${B('see', '', '<p>Medium salary: employee 1 is Anu, who earns 50000. Change the 1 to 3 (Meena, 60000) and run again.</p>')}
<h4>Look after your procedures</h4>
${T(['Command', 'What it does'], [["<code>SHOW PROCEDURE STATUS WHERE Db = 'day9_db';</code>", 'List the procedures in day9_db'], ['<code>SHOW CREATE PROCEDURE check_salary;</code>', 'Show the code of one procedure'], ['<code>DROP PROCEDURE IF EXISTS check_salary;</code>', 'Delete it (no error if it does not exist)']])}
${R('day9_db', `SHOW PROCEDURE STATUS WHERE Db = 'day9_db';`)}
${B('see', '', '<p>One row for each procedure you have made so far, with its name and its definer (the account that created it, root@localhost here).</p>')}
${Q('What is the difference between v_sal and @result?', 'v_sal is a local variable made with DECLARE: it exists only while the procedure runs. @result is a user variable: it lasts until you disconnect.')}
${M('DECLARE makes a local variable. IF ... ELSEIF ... ELSE ... END IF makes decisions.')}`,
      },
      {
        h: 'Stored functions',
        html: `
<p>You already use built-in functions inside queries, such as <code>COUNT()</code> and <code>AVG()</code> (Day 5) or <code>NOW()</code> (Day 1). A <b>stored function</b> is one you write yourself. It always returns exactly <b>one value</b>, and you use it inside a query instead of with CALL.</p>
${R('day9_db', `DROP FUNCTION IF EXISTS annual_salary;
DELIMITER //
CREATE FUNCTION annual_salary(p_monthly DECIMAL(10,2))
RETURNS DECIMAL(12,2)
DETERMINISTIC
BEGIN
  RETURN p_monthly * 12;
END //
DELIMITER ;
SELECT emp_name, salary, annual_salary(salary) AS yearly
FROM employees;`)}
${L([['CREATE FUNCTION annual_salary(p_monthly DECIMAL(10,2))', 'A function with one input, a monthly salary. Function parameters are always IN, so you do not write IN.'], ['RETURNS DECIMAL(12,2)', 'What kind of value comes back: a number with 2 decimal places.'], ['DETERMINISTIC', 'A promise: the same input always gives the same output. 50000 always gives 600000.'], ['RETURN p_monthly * 12;', 'Send back the answer.'], ['annual_salary(salary)', 'Use it inside SELECT, like any built-in function. It runs once for each row.']])}
${B('see', '', '<p>Each employee with a yearly column: Anu 600000, Ravi 480000, Meena 720000 and Karthik 660000.</p>')}
<p>A function can use DECLARE and IF too. <code>SET</code> puts a value into a variable:</p>
${R('day9_db', `DROP FUNCTION IF EXISTS grade;
DELIMITER //
CREATE FUNCTION grade(p_sal DECIMAL(10,2))
RETURNS CHAR(1)
DETERMINISTIC
BEGIN
  DECLARE v_grade CHAR(1);
  IF p_sal >= 55000 THEN
    SET v_grade = 'A';
  ELSEIF p_sal >= 45000 THEN
    SET v_grade = 'B';
  ELSE
    SET v_grade = 'C';
  END IF;
  RETURN v_grade;
END //
DELIMITER ;
SELECT emp_name, salary, grade(salary) AS grade FROM employees;`)}
${B('see', '', '<p>Anu B, Ravi C, Meena A and Karthik A.</p>')}
${T(['', 'Stored procedure', 'Stored function'], [['How you run it', 'CALL name(...)', 'Inside a query: SELECT name(...)'], ['What comes back', 'Nothing, result tables, or values through OUT', 'Exactly one value, with RETURN'], ['Parameters', 'IN, OUT and INOUT', 'IN only'], ['Typical use', 'Doing a task: an insert, an update, a whole transfer', 'A calculation: a grade, a tax, a yearly salary']])}
${X('Why MySQL asks for DETERMINISTIC', `<p>Leave out DETERMINISTIC and MySQL may refuse to create the function:</p>
${RC('day9_db', `DROP FUNCTION IF EXISTS double_it;
DELIMITER //
CREATE FUNCTION double_it(p INT) RETURNS INT
BEGIN
  RETURN p * 2;
END //
DELIMITER ;`)}
<p><b>ERROR 1418</b>. When <b>binary logging</b> is on (a log of every change, used to copy and restore databases, and on by default in MySQL 8), MySQL must know whether a function can give different answers for the same input. Declare what is true: <b>DETERMINISTIC</b> (same input, same output), <b>NO SQL</b> (reads no tables) or <b>READS SQL DATA</b> (reads tables but never changes them). A function that uses NOW() or RAND() is NOT DETERMINISTIC.</p>
<p>The error message also mentions a server setting, log_bin_trust_function_creators. Switching it on hides the error by turning off this safety check for everyone, so declaring the right word is the better fix.</p>`)}
${Q('Can you CALL a stored function?', 'No. You use a function inside a query, for example SELECT grade(salary) FROM employees. CALL is for procedures.')}
${M('A stored function returns exactly one value and is used inside SELECT. Mark it DETERMINISTIC when the same input always gives the same output.')}`,
      },
      {
        h: 'Triggers: check data before it is saved',
        html: `
<p>Procedures and functions run when you ask. A <b>trigger</b> runs <b>by itself</b> whenever a row is inserted, updated or deleted in its table. You never CALL it.</p>
${B('story', 'A guard at the door', '<p>A guard checks every person who walks in. Nobody has to call the guard: the guard acts on every entry, every time. A BEFORE INSERT trigger is that guard for a table: it looks at each new row before the row gets in.</p>')}
${Wd([['Trigger', 'Code attached to a table that runs by itself on INSERT, UPDATE or DELETE.'], ['BEFORE / AFTER', 'When it runs: just before the change is saved, or just after.'], ['FOR EACH ROW', 'It runs once for every row that changes.'], ['NEW', 'The new values of the row. NEW.salary is the salary being saved.'], ['OLD', 'The values from before the change. OLD.salary is the salary that was there.']])}
${T(['The trigger fires on', 'NEW is', 'OLD is'], [['INSERT', 'the row being added', 'not available (there was no row before)'], ['UPDATE', 'the row after the change', 'the row before the change'], ['DELETE', 'not available (there is no new row)', 'the row being removed']])}
<h4>Reject a negative salary</h4>
${R('day9_db', `DROP TRIGGER IF EXISTS before_emp_insert;
DELIMITER //
CREATE TRIGGER before_emp_insert
BEFORE INSERT ON employees
FOR EACH ROW
BEGIN
  IF NEW.salary < 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Salary cannot be negative';
  END IF;
END //
DELIMITER ;
INSERT INTO employees (emp_name, department, salary) VALUES ('Test', 'IT', -500);`)}
${L([['CREATE TRIGGER before_emp_insert', 'Make a trigger with this name.'], ['BEFORE INSERT ON employees', 'It runs before every INSERT into employees.'], ['FOR EACH ROW', 'Once for every new row.'], ['IF NEW.salary < 0 THEN', 'If the salary of the new row is below 0...'], ["SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '...';", '...stop with an error of our own, with this message. The row is not saved.']])}
${B('see', '', '<p><b>ERROR 1644</b>: Salary cannot be negative. The INSERT was refused, and the employees table did not change. A normal salary, such as 45000, passes the check and is saved as usual.</p>')}
${B('plain', "Decoding SIGNAL SQLSTATE '45000'", `<ul><li><b>SIGNAL</b> = raise an error on purpose. It stops the statement.</li><li><b>SQLSTATE</b> = a five-character error code from the SQL standard, the same on every database. The first two characters are the class: 23 = a rule was broken, 42 = a syntax or access problem.</li><li><b>'45000'</b> = "an error you made up yourself". MySQL reports it as error 1644.</li><li><b>MESSAGE_TEXT</b> = the message the user sees.</li></ul>`)}
${X('Another style: quietly fix the value', `<p>A BEFORE trigger can also change NEW before the row is saved. This one turns a negative salary into 0, on a small scratch table:</p>
${R('day9_db', `DROP TABLE IF EXISTS pay_test;
CREATE TABLE pay_test (name VARCHAR(30), salary DECIMAL(10,2));
DELIMITER //
CREATE TRIGGER pay_test_fix BEFORE INSERT ON pay_test
FOR EACH ROW
BEGIN
  IF NEW.salary < 0 THEN
    SET NEW.salary = 0;
  END IF;
END //
DELIMITER ;
INSERT INTO pay_test VALUES ('Test', -500);
SELECT * FROM pay_test;`)}
<p>The row is saved with salary 0. It works, but quietly changing data hides mistakes: nobody learns that a wrong value was sent. Rejecting with SIGNAL is usually better. Dropping a table also drops its triggers, so this box can run again. (The browser engine imitates SET NEW by fixing the row straight after saving it, and shows a short note about that; the result is the same.)</p>`)}
${Q('In a BEFORE INSERT trigger, what is NEW.salary?', 'The salary of the row that is about to be inserted.')}
${M('A trigger runs by itself on INSERT, UPDATE or DELETE. BEFORE + SIGNAL rejects bad data before it is saved.')}`,
      },
      {
        h: 'Triggers: keep a record after a change',
        html: `
<p>An AFTER trigger runs once the change has happened. A classic use is an <b>audit log</b>: a table that records who changed what, and when.</p>
<p>First, the log table:</p>
${R('day9_db', `DROP TABLE IF EXISTS salary_log;
CREATE TABLE salary_log (
  log_id     INT PRIMARY KEY AUTO_INCREMENT,
  emp_id     INT,
  old_salary DECIMAL(10,2),
  new_salary DECIMAL(10,2),
  changed_at DATETIME,
  changed_by VARCHAR(100)
);`)}
<p>Then the trigger, and a test:</p>
${R('day9_db', `DROP TRIGGER IF EXISTS after_salary_update;
DELIMITER //
CREATE TRIGGER after_salary_update
AFTER UPDATE ON employees
FOR EACH ROW
BEGIN
  IF NOT (OLD.salary <=> NEW.salary) THEN
    INSERT INTO salary_log (emp_id, old_salary, new_salary, changed_at, changed_by)
    VALUES (OLD.emp_id, OLD.salary, NEW.salary, NOW(), CURRENT_USER());
  END IF;
END //
DELIMITER ;
UPDATE employees SET salary = 65000 WHERE emp_id = 1;
SELECT emp_id, old_salary, new_salary, changed_by FROM salary_log;`)}
${L([['AFTER UPDATE ON employees', 'Run after every UPDATE of employees.'], ['IF NOT (OLD.salary <=> NEW.salary) THEN', 'Only if the salary really changed. (&lt;=&gt; is explained below.)'], ['INSERT INTO salary_log (...)', 'Write one log row.'], ['VALUES (OLD.emp_id, OLD.salary, NEW.salary, NOW(), CURRENT_USER());', 'Which employee, the old and the new salary, the time (NOW()), and the account that made the change (CURRENT_USER()).']])}
${B('see', '', '<p>One log row: employee 1, from 50000 to 65000, changed by root@localhost. Nobody wrote to salary_log by hand: the trigger did it.</p>')}
${B('plain', 'Why &lt;=&gt; and not &lt;&gt;?', "<p>Remember Day 4: comparing with NULL gives UNKNOWN. If a salary were NULL, <code>OLD.salary &lt;&gt; NEW.salary</code> would be UNKNOWN, not TRUE, and that change would never be logged. <code>&lt;=&gt;</code> is MySQL's <b>NULL-safe equals</b>: it treats two NULLs as equal and never answers UNKNOWN. So <code>NOT (OLD.salary &lt;=&gt; NEW.salary)</code> means \"the salary really changed\", even when NULLs are involved.</p>")}
${B('watch', 'Every log should say who', '<p>An audit log without a "changed by" column tells only half the story. CURRENT_USER() records the account.</p>')}
${X('AFTER DELETE: keep a copy of deleted rows', `<p>In a DELETE trigger only OLD exists: the row being removed.</p>
${R('day9_db', `DROP TABLE IF EXISTS deleted_employees;
CREATE TABLE deleted_employees (emp_id INT, emp_name VARCHAR(50), deleted_at DATETIME);
DROP TRIGGER IF EXISTS after_emp_delete;
DELIMITER //
CREATE TRIGGER after_emp_delete
AFTER DELETE ON employees
FOR EACH ROW
BEGIN
  INSERT INTO deleted_employees VALUES (OLD.emp_id, OLD.emp_name, NOW());
END //
DELIMITER ;
START TRANSACTION;
DELETE FROM employees WHERE emp_id = 2;
SELECT emp_id, emp_name FROM deleted_employees;
ROLLBACK;`)}
<p>Ravi (emp_id 2) is copied into deleted_employees as the row is deleted. The demo runs inside a transaction, so ROLLBACK brings Ravi back. It also removes the copy, because the trigger's INSERT was part of the same transaction.</p>`)}
${Q('Which timing would you choose for an audit log, BEFORE or AFTER?', 'AFTER: the change has really happened, so the log records what was actually saved.')}
${M('AFTER triggers react to a change, for example by writing an audit log. OLD holds the values from before, NEW the values after.')}`,
      },
      {
        h: 'SAVEPOINT: undo part of a transaction',
        html: `
<p>A quick reminder from Day 3: <code>START TRANSACTION</code> begins a group of changes, <code>COMMIT</code> saves them all, and <code>ROLLBACK</code> throws them all away. Why banks care, in one picture:</p>
${W('bank-transfer')}
<p>Now the real thing. Move 2000 from Anu to Ravi:</p>
${R('day9_db', `START TRANSACTION;
UPDATE accounts SET balance = balance - 2000 WHERE acc_id = 1;
UPDATE accounts SET balance = balance + 2000 WHERE acc_id = 2;
COMMIT;
SELECT * FROM accounts;`)}
${B('see', '', '<p>Anu 8000 and Ravi 7000. The total is still 15000: no money appeared or vanished.</p>')}
<h4>SAVEPOINT: a bookmark inside a transaction</h4>
${B('story', 'Save points in a video game', '<p>In a game you save before the hard level. If you lose, you restart from the save point, not from the very beginning. A SAVEPOINT does that for a transaction.</p>')}
${R('day9_db', `START TRANSACTION;
UPDATE accounts SET balance = balance + 500 WHERE acc_id = 1;
SAVEPOINT step1;
UPDATE accounts SET balance = balance + 500 WHERE acc_id = 2;
ROLLBACK TO step1;
COMMIT;
SELECT * FROM accounts;`)}
${L([['UPDATE ... + 500 WHERE acc_id = 1;', 'Change 1: Anu gets 500.'], ['SAVEPOINT step1;', 'Put a bookmark called step1 here.'], ['UPDATE ... + 500 WHERE acc_id = 2;', 'Change 2: Ravi gets 500.'], ['ROLLBACK TO step1;', 'Undo everything after the bookmark, which is only change 2. The transaction is still open.'], ['COMMIT;', 'Save what is left: change 1.']])}
${B('see', '', '<p>Anu has 500 more and Ravi has not changed. After the first box, that is Anu 8500 and Ravi 7000.</p>')}
<p>Numbers different from these? You probably ran a box twice. Put day9_db back to its starting data, then run the boxes again: ${RS('day9_db')}</p>
<p>Press the buttons in any order to watch a transaction with a savepoint:</p>
${W('tx-timeline')}
${T(['Command', 'What it does'], [['START TRANSACTION', 'Begin a group of changes'], ['SAVEPOINT name', 'Put a bookmark'], ['ROLLBACK TO name', 'Undo only the changes after the bookmark'], ['COMMIT', 'Save everything still pending'], ['ROLLBACK', 'Undo everything since START TRANSACTION']])}
${X('When two transactions meet: lost updates, locks and deadlocks', `<ul><li><b>Lost update</b>: two people read the same balance, both change it, and the second write silently overwrites the first.</li><li><b>Locks</b> prevent it. Inside a transaction, <code>SELECT ... FOR UPDATE</code> locks the rows it reads; anyone else who wants to change them waits until you COMMIT or ROLLBACK.</li><li><b>Deadlock</b>: transaction 1 holds row A and waits for row B, while transaction 2 holds row B and waits for row A. Neither can move, so MySQL cancels one of them with ERROR 1213, and that one can simply try again.</li><li><b>Isolation level</b>: how strictly transactions running at the same time are kept apart. MySQL's default is REPEATABLE READ: while your transaction runs, reading the same row again gives the same answer.</li></ul>`)}
${Q('After ROLLBACK TO step1, is the transaction finished?', 'No, it is still open. You still need COMMIT (to save what is left) or ROLLBACK (to undo it all).')}
${M('SAVEPOINT puts a bookmark in a transaction; ROLLBACK TO undoes only the work after it.')}`,
      },
      {
        h: 'A safe money transfer: procedure + transaction',
        html: `
<p>Time to put the day together: a procedure that moves money inside a transaction, and undoes everything if anything goes wrong.</p>
${R('day9_db', `DROP PROCEDURE IF EXISTS transfer_money;
DELIMITER //
CREATE PROCEDURE transfer_money(IN p_from INT, IN p_to INT, IN p_amount DECIMAL(10,2))
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SELECT 'Transfer failed: nothing was changed' AS message;
  END;
  IF p_amount <= 0 THEN
    SELECT 'Amount must be more than 0' AS message;
  ELSE
    START TRANSACTION;
    UPDATE accounts SET balance = balance - p_amount WHERE acc_id = p_from;
    UPDATE accounts SET balance = balance + p_amount WHERE acc_id = p_to;
    COMMIT;
    SELECT 'Transfer successful' AS message;
  END IF;
END //
DELIMITER ;`)}
${L([['transfer_money(IN p_from INT, IN p_to INT, IN p_amount DECIMAL(10,2))', 'Three inputs: from which account, to which account, and how much.'], ['DECLARE EXIT HANDLER FOR SQLEXCEPTION', 'A safety net: if <b>any</b> SQL error happens from here on (SQLEXCEPTION = any error), run the BEGIN ... END below, then leave the procedure.'], ['  ROLLBACK;', 'The safety net undoes everything in the transaction...'], ["  SELECT 'Transfer failed: nothing was changed' AS message;", '...and says so.'], ['IF p_amount <= 0 THEN', 'Refuse a zero or negative amount before touching any account.'], ['START TRANSACTION; ... COMMIT;', 'Both updates happen together, or neither does.']])}
${Wd([['EXIT HANDLER', 'Code inside a procedure that runs when an error happens, and then leaves the procedure.'], ['SQLEXCEPTION', 'Short for "any SQL error".']])}
<p>Now try three transfers:</p>
${R('day9_db', `CALL transfer_money(1, 2, 1000);
CALL transfer_money(1, 2, 99999);
CALL transfer_money(1, 2, -50);
SELECT * FROM accounts;`)}
${B('see', '', "<ul><li><b>1000</b>: Transfer successful.</li><li><b>99999</b>: Transfer failed: nothing was changed. Taking 99,999 would push Anu's balance below 0. The CHECK rule on accounts turns that into an error (3819), the safety net catches it, and ROLLBACK undoes the transfer.</li><li><b>-50</b>: Amount must be more than 0.</li><li>The accounts show only the 1000 that moved.</li></ul>")}
${B('story', 'A safety net under a trapeze', '<p>The net does nothing while the act goes well. If the artist falls, it catches the fall. EXIT HANDLER is the net, and ROLLBACK puts everything back where it was.</p>')}
${B('watch', 'A safety net only catches errors', "<p>The handler runs only when an SQL error happens. Without the CHECK (balance &gt;= 0) on accounts, a negative balance would not be an error at all: the 99,999 transfer would report success and leave Anu's account deep below zero. Rules in the table (Day 2) and the handler work as a team.</p>")}
${T(['Object', 'Runs when', 'Gives back', 'Made with'], [['Stored procedure', 'You CALL it', 'Result tables or OUT values', 'CREATE PROCEDURE'], ['Stored function', 'It is used inside a query', 'Exactly one value', 'CREATE FUNCTION'], ['Trigger', 'By itself, on INSERT, UPDATE or DELETE', 'Nothing', 'CREATE TRIGGER'], ['Transaction', 'You start it', 'Nothing', 'START TRANSACTION, COMMIT, ROLLBACK']])}
${Q('In transfer_money, what makes the 99,999 transfer roll back?', 'The CHECK (balance &gt;= 0) on accounts turns the overdraft into an error, and the EXIT HANDLER catches that error and runs ROLLBACK.')}
${M('Procedure + transaction + error handler + table rules = a transfer that happens completely or not at all.')}`,
      },
      {
        h: 'Cybersecurity corner: Day 9',
        html: `
<h4>Prepared statements: the real fix for SQL injection</h4>
<p>On Day 4 you saw SQL injection: an attacker types SQL into a form, and the app glues it into its query. The real fix is a <b>prepared statement</b>: send the query's <b>shape</b> first, with <code>?</code> where the values go, and send the values separately. A value can then never become SQL.</p>
${Wd([['PREPARE', 'Get a query shape ready, with ? as placeholders for the values.'], ['EXECUTE ... USING', 'Run the prepared shape with these values.'], ['DEALLOCATE PREPARE', 'Throw the prepared shape away and free its memory.']])}
${R('soc_lab', `PREPARE stmt FROM 'SELECT username, status FROM auth_logs WHERE src_ip = ? AND status = ?';
SET @ip = '198.51.100.7';
SET @st = 'SUCCESS';
EXECUTE stmt USING @ip, @st;
SET @ip = "' OR '1'='1";
EXECUTE stmt USING @ip, @st;
DEALLOCATE PREPARE stmt;`)}
${B('see', '', "<p>The first EXECUTE finds asha | SUCCESS. The second sends the classic attack text <code>' OR '1'='1</code> as the IP, and finds nothing: MySQL treats it as a strange IP address, never as SQL.</p>")}
<p>Apps do the same through their database library, also with <code>?</code> placeholders. See both side by side in the <a href="#/labs/sqli">SQL injection lab</a>.</p>
${B('watch', 'Procedures can be injectable too', '<p>A procedure that builds SQL text with CONCAT() and then runs it (this is called <b>dynamic SQL</b>) is open to injection again. Inside procedures, use PREPARE with ? and USING as well.</p>')}
<h4>Procedures as a locked door</h4>
<p>You can let an analyst run one procedure and nothing else. They get the answers it gives, but no direct access to the table:</p>
${R('soc_lab', `DROP PROCEDURE IF EXISTS get_failed_logins;
DELIMITER //
CREATE PROCEDURE get_failed_logins(IN p_ip VARCHAR(15))
BEGIN
  SELECT event_time, username FROM auth_logs
  WHERE src_ip = p_ip AND status = 'FAILED';
END //
DELIMITER ;
CALL get_failed_logins('198.51.100.7');`)}
${C(`GRANT EXECUTE ON PROCEDURE soc_lab.get_failed_logins TO 'analyst'@'localhost';
-- analyst can CALL the procedure, but SELECT on auth_logs gives ERROR 1142 (access denied)`, 'on a real server')}
<h4>Triggers: an audit tool, and a hiding place</h4>
<p>Anyone who is allowed to create triggers can plant one that quietly copies data, or that brings back a deleted admin account. That is called <b>persistence</b>: a way for an attacker to keep access even after being found. During an investigation, list every trigger and stored program, and who made each one (the definer). information_schema is the catalogue you met on Day 4:</p>
${R('day9_db', `SELECT TRIGGER_NAME, EVENT_OBJECT_TABLE, ACTION_TIMING, EVENT_MANIPULATION, DEFINER
FROM information_schema.TRIGGERS
WHERE TRIGGER_SCHEMA = 'day9_db';
SELECT ROUTINE_NAME, ROUTINE_TYPE, DEFINER, SECURITY_TYPE
FROM information_schema.ROUTINES
WHERE ROUTINE_SCHEMA = 'day9_db';`)}
${B('see', '', '<p>The triggers, procedures and functions you made today, each with root@localhost as its definer. An unknown trigger, or one made by an unexpected account, deserves a closer look.</p>')}
<ul><li><b>Logs inside the database can be edited</b> by a powerful account. A serious audit trail is also sent to a separate system that cannot be changed afterwards, such as a SIEM.</li><li><b>Reject bad input; do not silently fix it.</b> Quiet corrections hide both bugs and attacks.</li><li><b>Two transfers at the same moment</b> can both read the same balance and both spend it. That is a <b>race condition</b> (here, a double spend). Real banking code locks the row with <code>SELECT ... FOR UPDATE</code> inside the transaction, and keeps the CHECK as the last safety net.</li></ul>
${Q("Why can the text <code>' OR '1'='1</code> not attack a prepared statement?", 'The query shape is fixed before the value arrives. The value is only ever data, so it is compared as an IP address and simply matches nothing.')}
${M('Prepared statements (? + USING) stop SQL injection. Review triggers and their definers during investigations.')}`,
      },
    ],
    recap: [
      'A <b>stored procedure</b> is saved SQL with a name, run with CALL. Wrap it in <code>DELIMITER //</code> ... <code>DELIMITER ;</code> because its body contains ;.',
      '<b>Parameters</b>: IN sends a value in, OUT brings one back (catch it in a user variable such as @result). Start their names with p_.',
      'A <b>stored function</b> returns exactly one value with RETURN and is used inside SELECT. Mark it DETERMINISTIC when the same input always gives the same output.',
      'A <b>trigger</b> runs by itself on INSERT, UPDATE or DELETE. BEFORE + SIGNAL rejects bad rows; AFTER suits audit logs. NEW = the values after, OLD = the values before.',
      '<b>SAVEPOINT</b> puts a bookmark in a transaction; ROLLBACK TO undoes only the work after it.',
      'An <b>EXIT HANDLER</b> catches errors inside a procedure and can ROLLBACK. <b>Prepared statements</b> (? + USING) stop SQL injection.',
    ],
    exercises: [
      { id: 'd9e1', title: 'Procedure with IN', task: 'Create a procedure <code>emp_above(IN p_min DECIMAL(10,2))</code> that selects <code>emp_name, salary</code> of the employees who earn more than p_min. Then <code>CALL emp_above(52000);</code>', starter: 'DELIMITER //\nCREATE PROCEDURE emp_above(IN p_min DECIMAL(10,2))\nBEGIN\n  \nEND //\nDELIMITER ;\nCALL emp_above(52000);\n', solution: 'DELIMITER //\nCREATE PROCEDURE emp_above(IN p_min DECIMAL(10,2))\nBEGIN\n  SELECT emp_name, salary FROM employees WHERE salary > p_min;\nEND //\nDELIMITER ;\nCALL emp_above(52000);', check: { type: 'result' }, hint: 'Between BEGIN and END: SELECT emp_name, salary FROM employees WHERE salary > p_min;' },
      { id: 'd9e2', title: 'Function: bonus', task: 'Create a function <code>bonus(p_sal DECIMAL(10,2))</code> that RETURNS DECIMAL(10,2), is DETERMINISTIC, and returns 10% of the salary. Then show <code>emp_name, bonus(salary)</code> for all employees.', starter: 'DELIMITER //\nCREATE FUNCTION bonus(p_sal DECIMAL(10,2))\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n  \nEND //\nDELIMITER ;\n', solution: 'DELIMITER //\nCREATE FUNCTION bonus(p_sal DECIMAL(10,2))\nRETURNS DECIMAL(10,2)\nDETERMINISTIC\nBEGIN\n  RETURN p_sal * 0.10;\nEND //\nDELIMITER ;\nSELECT emp_name, bonus(salary) FROM employees;', check: { type: 'result' }, hint: 'Inside: RETURN p_sal * 0.10; then SELECT emp_name, bonus(salary) FROM employees;' },
      { id: 'd9e3', title: 'Reject bad input', task: "Create a BEFORE INSERT trigger <code>before_emp_name</code> on employees that raises SQLSTATE '45000' with the message 'Name required' when NEW.emp_name IS NULL. Then prove it by inserting a row with no name.", starter: '', solution: "DELIMITER //\nCREATE TRIGGER before_emp_name BEFORE INSERT ON employees FOR EACH ROW\nBEGIN\n  IF NEW.emp_name IS NULL THEN\n    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Name required';\n  END IF;\nEND //\nDELIMITER ;\nINSERT INTO employees (department, salary) VALUES ('IT', 1000);", check: { type: 'error', code: 1644 }, mustUse: [['SIGNAL', 'Use SIGNAL SQLSTATE ...']], hint: "IF NEW.emp_name IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Name required'; END IF;" },
      { id: 'd9e4', title: 'Savepoint', task: 'In one transaction: add 1000 to account 1, set a SAVEPOINT <code>s1</code>, take 4000 from account 2, roll back to s1, then COMMIT. Account 1 should gain 1000 and account 2 should not change.', starter: 'START TRANSACTION;\n', solution: 'START TRANSACTION;\nUPDATE accounts SET balance = balance + 1000 WHERE acc_id = 1;\nSAVEPOINT s1;\nUPDATE accounts SET balance = balance - 4000 WHERE acc_id = 2;\nROLLBACK TO s1;\nCOMMIT;', check: { type: 'state', verify: 'SELECT * FROM accounts ORDER BY acc_id;' }, mustUse: [['SAVEPOINT', 'Use SAVEPOINT s1.'], ['ROLLBACK\\s+TO', 'Use ROLLBACK TO s1.']], hint: 'START TRANSACTION; UPDATE ...; SAVEPOINT s1; UPDATE ...; ROLLBACK TO s1; COMMIT;' },
      { id: 'd9e5', title: 'Prepared statement', db: 'soc_lab', task: '<b>soc_lab.</b> Prepare <code>q</code> as a SELECT of <code>event_time, username</code> from auth_logs where <code>src_ip = ?</code>. Set <code>@ip</code> to 10.0.0.15 and execute it.', starter: "PREPARE q FROM '...';\n", solution: "PREPARE q FROM 'SELECT event_time, username FROM auth_logs WHERE src_ip = ?';\nSET @ip = '10.0.0.15';\nEXECUTE q USING @ip;", check: { type: 'result' }, mustUse: [['PREPARE', 'Use PREPARE.'], ['USING\\s+@', 'Pass the value with USING @ip.']], hint: "PREPARE q FROM '... WHERE src_ip = ?'; SET @ip = '10.0.0.15'; EXECUTE q USING @ip;" },
    ],
    quiz: [
      { q: 'Procedure or function: which one do you run with CALL?', opts: ['A function', 'A procedure', 'Both', 'Neither'], a: 1, why: 'A function is used inside a query, such as SELECT grade(salary) FROM employees.' },
      { q: 'Why write DELIMITER // before CREATE PROCEDURE?', opts: ['It makes the procedure faster', 'The body contains ; so the client needs another end-of-command sign for a moment', 'InnoDB requires it', 'It turns on comments'], a: 1, why: 'DELIMITER is a client command, not SQL.' },
      { q: 'A parameter is named department, like a column. WHERE department = department returns...', opts: ['The right rows', 'Every row, because both sides are read as the parameter', 'An error', 'No rows'], a: 1, why: 'Start parameter names with p_ to keep them apart from columns.' },
      { q: 'What are NEW and OLD in a trigger?', opts: ['Table names', 'The row values after the change (NEW) and before it (OLD)', 'Two variables you declare', 'Two transactions'], a: 1, why: 'INSERT has only NEW, DELETE has only OLD, and UPDATE has both.' },
      { q: "What does SIGNAL SQLSTATE '45000' do in a BEFORE INSERT trigger?", opts: ['Saves the row twice', 'Raises your own error, so the row is not saved (ERROR 1644)', 'Only logs a warning', 'Commits the transaction'], a: 1, why: 'Use it to reject bad data.' },
      { q: 'What does ROLLBACK TO step1 do?', opts: ['Undoes everything', 'Undoes only the changes made after the savepoint', 'Commits up to step1', 'Deletes the table'], a: 1, why: 'The transaction stays open afterwards.' },
      { q: 'In transfer_money, why does the 99,999 transfer roll back?', opts: ['Because of DELIMITER', 'The CHECK on balance turns the overdraft into an error, and the EXIT HANDLER runs ROLLBACK', 'Because of SAVEPOINT', 'Procedures cannot change data'], a: 1, why: 'A handler only reacts to errors; the CHECK creates the error.' },
      { q: 'Why are prepared statements safer than gluing input into SQL?', opts: ['They are faster', 'The query shape is fixed before the values arrive, so values can never change the logic', 'They encrypt the data', 'They hide error messages'], a: 1, why: 'Values are always treated as data.' },
    ],
  });
})();

