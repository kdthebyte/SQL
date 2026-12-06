/* Jargon buster: every short form and tricky word on the site, in plain English.
   full: letters in [brackets] are the ones that make the short form.
   o.re: custom match pattern for tap-to-explain (case-sensitive unless o.ci), o.auto: false = never auto-link. */
(function () {
  const QC = (window.QC = window.QC || {});
  QC.GLOSS_CATS = { db: 'Database basics', lang: 'SQL language', types: 'Data types', keys: 'Keys and rules', tx: 'Transactions', perf: 'Views and indexes', prog: 'Stored programs', sec: 'Security', tools: 'Setup and tools' };
  const L = [];
  const g = (t, full, cat, day, means, eg, o) => L.push(Object.assign({ t, full, cat, day, means, eg: eg || '' }, o || {}));
  const NO = { auto: false };

  /* ---------------- database basics */
  g('Data', '', 'db', 1, 'Raw facts with no meaning on their own.', "55000, 'Asha', 203.0.113.10", NO);
  g('Information', '', 'db', 1, 'Data organised so that it means something.', '"Asha earns ₹55,000 a month"', NO);
  g('Database', '', 'db', 1, 'An organised collection of data that is easy to find, change and protect. In MySQL a database is also called a schema.', 'company_db', NO);
  g('DBMS', '[D]ata[b]ase [M]anagement [S]ystem', 'db', 1, 'The software that stores data, checks the rules, controls who can see what and answers your queries.', 'MySQL, MongoDB, Oracle', { re: 'DBMSs?' });
  g('RDBMS', '[R]elational [D]ata[b]ase [M]anagement [S]ystem', 'db', 1, 'A DBMS that keeps data in tables that are linked by keys. "Relational" comes from relation, the maths word for a table (Edgar F. Codd, IBM, 1970).', 'MySQL, PostgreSQL, Oracle, SQL Server, MariaDB', { re: 'RDBMSs?' });
  g('Relation', '', 'db', 1, 'The maths word for a table: a set of rows that all have the same columns. It gave relational databases their name.', '', NO);
  g('Tuple', '', 'db', 1, 'The maths word for a row: an ordered list of values.', "(1, 'Asha', 55000)", { re: 'tuples?', ci: true });
  g('Attribute', '', 'db', 1, 'Another word for a column: one property that every row has.', 'salary', NO);
  g('Degree', '', 'db', 1, 'The number of columns in a table.', 'employees has degree 8', NO);
  g('Cardinality', '', 'db', 1, 'The number of rows in a table. In ER diagrams it means the relationship type (1:1, 1:N, M:N). For an index it means how many different values the column has.', '', { ci: true });
  g('Schema', '', 'db', 1, 'In MySQL, exactly the same as a database (CREATE SCHEMA = CREATE DATABASE). In general it can also mean the design of a database.', '', { re: 'schemas?', ci: true });
  g('ER diagram', '[E]ntity [R]elationship diagram', 'db', 1, 'A drawing of the tables (entities) and how they connect (relationships), used to design a database before building it.', 'customers 1 ─── N orders', { re: 'ER diagrams?' });
  g('Entity', '', 'db', 1, 'A thing you store data about. Each entity usually becomes one table.', 'employee, department, order', NO);
  g('Redundancy', '', 'db', 1, 'The same fact stored in more than one place, so the copies can start to disagree.', '', { ci: true });
  g('Normalisation', '', 'db', 1, 'Splitting data into linked tables so each fact is stored only once. It removes redundancy.', 'The department name lives once in departments, not in every employee row', { re: 'normali[sz]ation', ci: true });
  g('MySQL', 'My + SQL', 'db', 1, 'The free, open-source RDBMS this site teaches. "My" is the name of co-founder Monty Widenius\'s daughter. First released in 1995; owned by Oracle today.', '', NO);
  g('MariaDB', '', 'db', 1, 'A free fork (a copy that went its own way) of MySQL, started by the same founder and named after his younger daughter, Maria. Almost the same commands.', '');
  g('Storage engine', '', 'db', 1, 'The part of MySQL that actually writes rows to disk and reads them back. You choose one per table.', 'InnoDB, MyISAM, MEMORY', { re: 'storage engines?', ci: true });
  g('InnoDB', '', 'db', 1, 'MySQL\'s default storage engine, with transactions, row locks, foreign keys and crash recovery. Named after Innobase, the Finnish company that built it.', '');
  g('MyISAM', 'My + [I]ndexed [S]equential [A]ccess [M]ethod', 'db', 1, 'MySQL\'s old storage engine. No transactions and no foreign keys.', '');
  g('information_schema', '', 'db', 4, 'A read-only catalogue of every database, table and column on the server. Defenders use it to find sensitive data; attackers use it to map a database during SQL injection.', 'SELECT table_name FROM information_schema.tables;');
  g('Collation', '', 'db', 1, 'The rules for comparing and sorting text. Is \'a\' equal to \'A\'? Does \'é\' sort with \'e\'?', 'utf8mb4_0900_ai_ci: ai = accent-insensitive, ci = case-insensitive', { re: 'collations?', ci: true });
  g('utf8mb4', 'UTF-8, [m]ulti-[b]yte, up to [4] bytes', 'db', 1, 'The character set that can store every language and emoji. MySQL\'s older "utf8" stops at 3 bytes per character, so emoji break.', 'CHARACTER SET utf8mb4');
  g('Unicode', '', 'db', 1, 'One numbering system for every character in every language: Tamil, Hindi, English, emoji. UTF-8 is the usual way to store it.', '');

  /* ---------------- SQL language */
  g('SQL', '[S]tructured [Q]uery [L]anguage', 'lang', 1, 'The language for talking to relational databases. Say "S-Q-L" or "sequel". Designed at IBM in the early 1970s, first called SEQUEL.', 'SELECT * FROM employees;');
  g('ANSI', '[A]merican [N]ational [S]tandards [I]nstitute', 'lang', 1, 'The US standards body that made SQL an official standard in 1986 (ISO followed in 1987). Every product adds its own extras on top.', '');
  g('T-SQL', '[T]ransact-[SQL]', 'lang', 1, 'Microsoft SQL Server\'s flavour (dialect) of SQL.', '', { re: 'T-SQL' });
  g('PL/SQL', '[P]rocedural [L]anguage / SQL', 'lang', 1, 'Oracle\'s flavour of SQL, with loops, variables and error handling.', '', { re: 'PL/SQL' });
  g('Declarative', '', 'lang', 1, 'You describe the result you want, not the steps to get it. The database decides how.', 'Ordering a dosa instead of cooking it', { ci: true });
  g('Query', '', 'lang', 1, 'A question you ask the database, written in SQL. Usually a SELECT.', '', NO);
  g('Clause', '', 'lang', 5, 'One part of a statement that starts with a keyword.', 'SELECT ..., FROM ..., WHERE ... are three clauses', { re: 'clauses?', ci: true });
  g('DDL', '[D]ata [D]efinition [L]anguage', 'lang', 1, 'Commands that create or change structure: CREATE, ALTER, DROP, TRUNCATE, RENAME.', '');
  g('DML', '[D]ata [M]anipulation [L]anguage', 'lang', 3, 'Commands that change the rows: INSERT, UPDATE, DELETE.', '');
  g('DQL', '[D]ata [Q]uery [L]anguage', 'lang', 4, 'The command that reads data: SELECT.', '');
  g('DCL', '[D]ata [C]ontrol [L]anguage', 'lang', 1, 'Commands that give or take away rights: GRANT, REVOKE.', '');
  g('TCL', '[T]ransaction [C]ontrol [L]anguage', 'lang', 1, 'Commands that save or undo a group of changes: START TRANSACTION, COMMIT, ROLLBACK, SAVEPOINT.', '');
  g('CRUD', '[C]reate, [R]ead, [U]pdate, [D]elete', 'lang', 3, 'The four basic things every app does with data. In SQL: INSERT, SELECT, UPDATE, DELETE.', '');
  g('Alias', '', 'lang', 4, 'A temporary nickname for a column or table inside one query, given with AS.', 'salary AS pay,  employees e', { re: 'alias(es)?', ci: true });
  g('Wildcard', '', 'lang', 4, 'A symbol in a LIKE pattern that stands for any character: % = any number of characters, _ = exactly one.', "WHERE emp_name LIKE 'A%'", { re: 'wildcards?', ci: true });
  g('ASC', '[Asc]ending', 'lang', 4, 'Sort small to big, A to Z, old to new. The default in ORDER BY.', 'ORDER BY salary ASC');
  g('DESC', '[Desc]ending', 'lang', 4, 'Sort big to small, Z to A, new to old. At the start of a statement, DESC is also short for DESCRIBE.', 'ORDER BY salary DESC');
  g('DISTINCT', '', 'lang', 4, 'Distinct = different from each other. Removes duplicate rows from the result.', 'SELECT DISTINCT department FROM employees;', NO);
  g('Three-valued logic', '', 'lang', 4, 'SQL conditions can be TRUE, FALSE or UNKNOWN. Any comparison with NULL is UNKNOWN, and WHERE keeps only TRUE rows.', 'NULL = NULL gives UNKNOWN', { ci: true });
  g('Aggregate function', '', 'lang', 5, 'A function that turns many rows into one value: COUNT, SUM, AVG, MIN, MAX.', 'SELECT AVG(salary) FROM employees;', { re: 'aggregate functions?|aggregates?', ci: true });
  g('AVG', '[Av]era[g]e', 'lang', 5, 'The average (mean) of a column. NULLs are ignored.', 'AVG(salary)');
  g('MIN / MAX', '[Min]imum / [Max]imum', 'lang', 5, 'The smallest / largest value in a column.', 'MAX(salary)', { re: 'MIN|MAX' });
  g('GROUP BY', '', 'lang', 5, 'Puts rows with the same value into one bucket, so each bucket gets its own summary row.', 'GROUP BY department', NO);
  g('HAVING', '', 'lang', 5, 'Filters groups after GROUP BY. WHERE filters single rows before grouping.', 'HAVING COUNT(*) > 2', NO);
  g('COALESCE', '', 'lang', 5, 'Returns the first value in its list that is not NULL. From Latin for "to grow together".', 'COALESCE(bonus, 0)');
  g('JOIN', '', 'lang', 6, 'Puts rows from two tables side by side where a column matches. INNER keeps only matches; LEFT and RIGHT also keep the unmatched rows of one side.', 'employees e JOIN departments d ON e.dept_id = d.dept_id', NO);
  g('Cartesian product', '', 'lang', 6, 'Every row of one table paired with every row of another, which is what CROSS JOIN gives. Named after René Descartes.', '8 employees × 4 projects = 32 rows', { re: 'cartesian( products?)?', ci: true });
  g('Anti-join', '', 'lang', 6, 'Rows that have no match on the other side, written as LEFT JOIN + IS NULL, or with NOT EXISTS.', '', { re: 'anti-joins?', ci: true });
  g('UNION', '', 'lang', 6, 'Stacks two results on top of each other (adds rows). UNION removes duplicates; UNION ALL keeps them.', '', NO);
  g('Subquery', '', 'lang', 7, 'A query inside another query, in brackets. Also called an inner or nested query.', 'WHERE salary > (SELECT AVG(salary) FROM employees)', { re: 'subquer(y|ies)', ci: true });
  g('Scalar', '', 'lang', 7, 'A single value. A scalar subquery returns exactly one row and one column.', '', { ci: true });
  g('Correlated subquery', '', 'lang', 7, 'A subquery that uses a column from the outer query, so it runs again for every outer row.', '', { re: 'correlated( subquer(y|ies))?', ci: true });
  g('Derived table', '', 'lang', 7, 'A subquery in FROM, used as if it were a table. MySQL requires it to have an alias.', 'FROM (SELECT ...) AS t', { re: 'derived tables?', ci: true });
  g('CTE', '[C]ommon [T]able [E]xpression', 'lang', 7, 'A named subquery written first with WITH and then used like a table. Easier to read than deep nesting.', 'WITH t AS (SELECT ...) SELECT * FROM t;');
  g('NOT IN', '', 'lang', 7, 'Keeps the rows whose value is not in a list. Careful: if the list contains a NULL, NOT IN returns no rows at all. NOT EXISTS is the safe choice.', 'WHERE dept_id NOT IN (SELECT dept_id FROM employees WHERE dept_id IS NOT NULL)', NO);
  g('ANY / ALL', '', 'lang', 7, 'Compare one value with every value a subquery returns. > ANY = bigger than at least one (the smallest); > ALL = bigger than every one (the largest). SOME is another spelling of ANY.', 'WHERE salary > ALL (SELECT salary FROM employees WHERE dept_id = 30)', NO);
  g('Upsert', '[Up]date + in[sert]', 'lang', 3, 'Insert a row, or update it if its key already exists. In MySQL: INSERT ... ON DUPLICATE KEY UPDATE.', '', { re: 'upserts?', ci: true });
  g('Soft delete', '', 'lang', 3, 'Hide a row by flipping a flag (is_active = FALSE) instead of deleting it. A real DELETE is then called a hard delete.', '', { re: 'soft[- ]delete', ci: true });
  g('Safe update mode', '', 'lang', 3, 'A setting (SQL_SAFE_UPDATES) that blocks UPDATE and DELETE unless WHERE uses a key column or there is a LIMIT. Error 1175.', '', { ci: true });

  /* ---------------- data types */
  g('INT', '[Int]eger', 'types', 2, 'A whole number with no decimal point, up to about ±2.1 billion. TINYINT, SMALLINT and BIGINT are smaller and bigger sizes.', 'emp_id INT');
  g('TINYINT', 'Tiny [int]eger', 'types', 2, 'A 1-byte whole number: -128 to 127, or 0 to 255 when UNSIGNED.', 'age TINYINT UNSIGNED');
  g('UNSIGNED', '', 'types', 2, 'No minus sign allowed, so the range starts at 0 and goes twice as high.', '');
  g('DECIMAL', '', 'types', 2, 'An exact number: DECIMAL(p, s) has p = precision (total digits) and s = scale (digits after the point). Use it for money.', 'DECIMAL(10,2) holds up to 99999999.99');
  g('FLOAT / DOUBLE', 'Floating point / double precision', 'types', 2, 'Approximate decimals. The point "floats" so one type can hold huge and tiny numbers, with small rounding errors. Never use them for money.', '0.1 * 3 = 0.30000000447', { re: 'FLOAT|DOUBLE' });
  g('CHAR', '[Char]acter', 'types', 2, 'Fixed-length text: always exactly n characters.', 'pin_code CHAR(6)');
  g('VARCHAR', '[Var]iable [char]acter', 'types', 2, 'Text of variable length, up to n characters. Uses only the space the text needs.', 'email VARCHAR(100)');
  g('BLOB', '[B]inary [L]arge [OB]ject', 'types', 2, 'Raw bytes such as an image or a file. Usually it is better to keep the file elsewhere and store only its path.', '');
  g('JSON', '[J]ava[S]cript [O]bject [N]otation', 'types', 2, 'A text format for structured data, and also a MySQL column type.', '{"theme": "dark"}');
  g('ENUM', '[Enum]eration', 'types', 2, 'A column that accepts only the values in a fixed list.', "status ENUM('Pending', 'Shipped')");
  g('BOOLEAN', '', 'types', 2, 'True or false. MySQL stores it as TINYINT(1): 1 = TRUE, 0 = FALSE. Named after the mathematician George Boole.', 'is_active BOOLEAN');
  g('UTC', '[C]oordinated [U]niversal [T]ime', 'types', 2, 'The world\'s reference clock. India is UTC+05:30. The letters are in an odd order because the English (CUT) and French (TUC) short forms were combined.', '');

  /* ---------------- keys and rules */
  g('NULL', '', 'keys', 2, 'No known value: missing, unknown or not applicable. Not 0 and not an empty string. Test it with IS NULL, never = NULL.', 'WHERE email IS NULL', { re: 'NULLs?' });
  g('Primary key', '', 'keys', 2, 'The column (or columns) that identifies each row: unique and never NULL. One per table. Short form PK.', 'emp_id INT PRIMARY KEY', NO);
  g('PK', '[P]rimary [K]ey', 'keys', 1, 'The main identifier of each row: unique, never NULL, one per table.', 'emp_id', { re: 'PKs?' });
  g('Foreign key', '', 'keys', 2, 'A column that points to the primary key of another table, so every link points to a row that really exists. Short form FK.', 'orders.customer_id → customers.customer_id', NO);
  g('FK', '[F]oreign [K]ey', 'keys', 1, 'A "borrowed" key: a column whose value is the primary key of another table, linking the two.', 'employees.dept_id', { re: 'FKs?' });
  g('Constraint', '', 'keys', 2, 'A rule the database checks on every change: NOT NULL, UNIQUE, PRIMARY KEY, FOREIGN KEY, CHECK, DEFAULT.', '', NO);
  g('AUTO_INCREMENT', '', 'keys', 2, 'MySQL fills the column with the next number for each new row. Deleted numbers are not reused, so gaps are normal.', 'id INT AUTO_INCREMENT PRIMARY KEY');
  g('Composite key', '', 'keys', 2, 'A key made of two or more columns together.', '(student_id, course_id)', { re: 'composite keys?', ci: true });
  g('CASCADE', '', 'keys', 2, 'Cascade = waterfall. ON DELETE CASCADE deletes the child rows automatically when their parent row is deleted.', 'FOREIGN KEY ... ON DELETE CASCADE');
  g('Referential integrity', '', 'keys', 2, 'Every foreign key points to a row that really exists. Foreign keys enforce it.', '', { ci: true });
  g('Strict mode', '', 'keys', 2, 'MySQL 8\'s default: bad data (too long, wrong type, missing required value) gives an error instead of being quietly changed.', '', { ci: true });

  /* ---------------- transactions */
  g('Transaction', '', 'tx', 3, 'A group of SQL steps that must all succeed or all fail together, like the two halves of a bank transfer.', 'START TRANSACTION; ...; COMMIT;', { re: 'transactions?', ci: true });
  g('ACID', '[A]tomicity, [C]onsistency, [I]solation, [D]urability', 'tx', 1, 'The four promises an RDBMS keeps for every transaction: all or nothing, the rules always hold, users at the same moment do not disturb each other, and saved data survives crashes.', '');
  g('Atomicity', '', 'tx', 1, 'All the steps of a transaction happen, or none of them do. From atom, Greek for "cannot be cut".', 'A failed transfer leaves both balances unchanged', { ci: true });
  g('Consistency', '', 'tx', 1, 'The C of ACID: after a transaction every rule (constraint) still holds.', 'CHECK (balance >= 0) is never broken', NO);
  g('Isolation', '', 'tx', 1, 'The I of ACID: transactions running at the same time do not see each other\'s unfinished work.', '', { ci: true });
  g('Durability', '', 'tx', 1, 'The D of ACID: once committed, a change survives crashes and power cuts.', '', { ci: true });
  g('COMMIT', '', 'tx', 3, 'Makes every change since START TRANSACTION permanent. To commit = to promise for good.', '', NO);
  g('ROLLBACK', '', 'tx', 3, 'Throws away every change since START TRANSACTION. Roll back = go back.', '', NO);
  g('SAVEPOINT', '', 'tx', 9, 'A bookmark inside a transaction. ROLLBACK TO it undoes only the work after it.', 'SAVEPOINT s1; ... ROLLBACK TO s1;', NO);
  g('Autocommit', '', 'tx', 3, 'Automatic commit: MySQL saves each statement the moment it finishes. ON by default.', 'SELECT @@autocommit;', { ci: true });
  g('Implicit commit', '', 'tx', 3, 'A commit MySQL does by itself, for example around DDL such as CREATE, DROP or TRUNCATE. It cannot be rolled back.', '', { re: 'implicit commits?', ci: true });
  g('Undo log', '', 'tx', 1, 'InnoDB\'s record of the old values, used to roll back and to show readers a consistent snapshot.', '', { re: 'undo logs?', ci: true });
  g('Redo log', '', 'tx', 1, 'InnoDB\'s on-disk record of committed changes, replayed after a crash. It provides durability.', '', { re: 'redo logs?', ci: true });
  g('MVCC', '[M]ulti-[V]ersion [C]oncurrency [C]ontrol', 'tx', 1, 'Readers see a consistent snapshot of the data while writers keep working, so reading and writing do not block each other.', '');
  g('Isolation level', '', 'tx', 9, 'How strictly transactions are kept apart: READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ (MySQL\'s default), SERIALIZABLE.', '', { re: 'isolation levels?', ci: true });
  g('Deadlock', '', 'tx', 9, 'Two transactions each wait for a lock the other one holds. MySQL cancels one of them with error 1213.', '', { re: 'deadlocks?', ci: true });
  g('Lost update', '', 'tx', 9, 'Two users read the same value and both write, so one change silently overwrites the other.', '', { re: 'lost updates?', ci: true });

  /* ---------------- views and indexes */
  g('View', '', 'perf', 8, 'A saved SELECT with a name. It behaves like a table but stores no data of its own.', 'CREATE VIEW emp_public AS SELECT emp_id, emp_name FROM employees;', NO);
  g('Base table', '', 'perf', 8, 'The real table that a view reads its rows from.', 'employees is the base table of emp_public', NO);
  g('WITH CHECK OPTION', '', 'perf', 8, 'Added at the end of CREATE VIEW. Refuses any INSERT or UPDATE through the view that would create a row the view could not show (ERROR 1369).', 'CREATE VIEW v_hr AS SELECT * FROM employees WHERE dept_id = 20 WITH CHECK OPTION;', NO);
  g('Materialised view', '', 'perf', 8, 'A view that keeps a saved copy of its result. MySQL does not have them built in.', '', { re: 'materiali[sz]ed views?', ci: true });
  g('Index', '', 'perf', 8, 'A sorted lookup structure that finds rows without reading the whole table, like the index at the back of a book.', 'CREATE INDEX idx_name ON employees (emp_name);', NO);
  g('Composite index', '', 'perf', 8, 'One index on two or more columns, sorted by the first column, then the second. It helps only when the WHERE uses the first (left-most) column.', 'CREATE INDEX idx_dept_salary ON employees (dept_id, salary);', { re: 'composite index(es)?', ci: true });
  g('B-tree', '', 'perf', 8, 'The sorted, balanced tree structure InnoDB uses for indexes. Every lookup takes only a few steps, even in millions of rows.', '', { re: 'B-trees?' });
  g('Full table scan', '', 'perf', 8, 'Reading every row from first to last because no index helps. Shows as type ALL in EXPLAIN.', '', { re: 'full (table )?scans?', ci: true });
  g('Clustered index', '', 'perf', 8, 'In InnoDB the rows are stored in primary key order, so the primary key index is the table itself.', '', { re: 'clustered( index(es)?)?', ci: true });
  g('EXPLAIN', '', 'perf', 8, 'Shows the plan MySQL will use for a query (which index, how many rows) without running it.', 'EXPLAIN SELECT * FROM employees WHERE emp_name = \'Charu\';', NO);
  g('Optimizer', '', 'perf', 8, 'The part of MySQL that decides how to run a query: which index to use and in which order to join tables.', '', { re: 'optimi[sz]er', ci: true });

  /* ---------------- stored programs */
  g('Stored procedure', '', 'prog', 9, 'A named block of SQL saved on the server and run with CALL.', 'CALL show_all_employees();', { re: 'stored procedures?', ci: true });
  g('Stored function', '', 'prog', 9, 'Saved code that returns exactly one value and can be used inside a query.', 'SELECT annual_salary(salary) FROM employees;', { re: 'stored functions?', ci: true });
  g('Trigger', '', 'prog', 9, 'Code that runs by itself BEFORE or AFTER an INSERT, UPDATE or DELETE on a table. NEW and OLD hold the row\'s values.', '', NO);
  g('Delimiter', '', 'prog', 9, 'The symbol that ends a command, normally ;. DELIMITER // changes it, so a procedure body full of ; can be sent in one piece.', 'DELIMITER //', { re: 'DELIMITER' });
  g('Parameter', '', 'prog', 9, 'A value passed to a procedure. IN = goes in, OUT = comes back, INOUT = goes in and comes back changed.', 'CREATE PROCEDURE p(IN p_dept VARCHAR(30))', { re: 'parameters?', ci: true });
  g('INOUT', '', 'prog', 9, 'A procedure parameter that goes in with a value and comes back changed.', '');
  g('DETERMINISTIC', '', 'prog', 9, 'Marks a function that always returns the same output for the same input.', '');
  g('SQLSTATE', '', 'prog', 9, 'A five-character error code from the SQL standard. \'45000\' means an error you raised yourself with SIGNAL.', "SIGNAL SQLSTATE '45000'");
  g('SIGNAL', '', 'prog', 9, 'Raises an error on purpose, which stops the statement.', "SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No!'", { re: 'SIGNAL' });
  g('EXIT HANDLER', '', 'prog', 9, 'Code inside a procedure that runs when an error happens and then leaves the procedure. FOR SQLEXCEPTION means for any SQL error.', 'DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; END;', NO);
  g('User variable', '', 'prog', 9, 'A variable whose name starts with @. It lives until you disconnect.', 'SET @x = 5;', { re: 'user variables?', ci: true });
  g('Dynamic SQL', '', 'prog', 9, 'SQL text built while a program runs, for example with CONCAT(). Dangerous when user input goes into it.', '', { ci: true });

  /* ---------------- security */
  g('SQL injection', 'SQLi', 'sec', 4, 'Sneaking SQL code into an app through an input box so the database runs it. Caused by gluing user input into the query text.', "' OR '1'='1", { re: 'SQL injection|SQLi', ci: true });
  g('Prepared statement', '', 'sec', 9, 'A query sent first with ? placeholders and run later with the values sent separately, so input can never change the SQL. The main fix for SQL injection. Also called a parameterised query.', "PREPARE s FROM 'SELECT * FROM users WHERE id = ?';", { re: 'prepared statements?|parameteri[sz]ed quer(y|ies)', ci: true });
  g('String concatenation', '', 'sec', 4, 'Gluing pieces of text together. Building SQL this way from user input causes SQL injection.', '', { re: '(string )?concatenation', ci: true });
  g('OWASP', '[O]pen [W]orldwide [A]pplication [S]ecurity [P]roject', 'sec', 4, 'A non-profit that publishes free web security guides, including the OWASP Top 10 list of the biggest web app risks. Injection is A05 in the 2025 edition.', '');
  g('WAF', '[W]eb [A]pplication [F]irewall', 'sec', 4, 'A filter in front of a website that blocks requests that look like attacks. A useful extra layer, never the only fix.', '');
  g('Allow-list', '', 'sec', 4, 'Accept only known-good input (for example, one of five category names) instead of trying to block every bad input.', '', { re: 'allow-?lists?', ci: true });
  g('Least privilege', '', 'sec', 1, 'Give each account only the rights it needs and nothing more. It limits the damage when that account is hacked.', '', { re: 'least[- ]privilege', ci: true });
  g('CIA triad', '[C]onfidentiality, [I]ntegrity, [A]vailability', 'sec', 1, 'The three goals of security: keep data away from the wrong people, keep it correct, and keep it available.', '', { re: 'CIA( triad)?' });
  g('VAPT', '[V]ulnerability [A]ssessment and [P]enetration [T]esting', 'sec', 1, 'Finding weaknesses in a system, then safely trying to exploit them with permission, and reporting how to fix them.', '');
  g('Hardening', '', 'sec', 1, 'Closing weaknesses: removing defaults, turning off what is not needed and tightening settings.', '', { ci: true });
  g('SOC', '[S]ecurity [O]perations [C]enter', 'sec', 'soc', 'The team that watches security alerts around the clock and responds to attacks. L1 analysts do the first check of each alert.', '');
  g('SIEM', '[S]ecurity [I]nformation and [E]vent [M]anagement', 'sec', 3, 'A system that collects logs from everywhere, lets you search them and raises alerts.', 'Splunk, Microsoft Sentinel, Wazuh', { re: 'SIEMs?' });
  g('IOC', '[I]ndicator [o]f [C]ompromise', 'sec', 6, 'A clue that an attacker has been on a system: a bad IP address, domain name or file hash.', '203.0.113.10 on a threat list', { re: 'IOCs?' });
  g('Threat intelligence', '', 'sec', 6, 'Information about attackers, such as lists of known-bad IP addresses, domains and file hashes.', '', { re: 'threat intel(ligence)?', ci: true });
  g('EDR', '[E]ndpoint [D]etection and [R]esponse', 'sec', 7, 'Security software on each laptop or server (the endpoint) that watches for attacks and can isolate the machine.', 'Microsoft Defender for Endpoint, CrowdStrike Falcon');
  g('MFA', '[M]ulti-[F]actor [A]uthentication', 'sec', 7, 'Logging in with a password plus a second proof, such as an OTP or an app prompt.', '');
  g('MITRE ATT&CK', '[A]dversarial [T]actics, [T]echniques and [C]ommon [K]nowledge', 'sec', 3, 'A free public catalogue of how attackers behave. Each technique has an ID, such as T1070 (Indicator Removal).', '', { re: 'MITRE ATT&CK|ATT&CK' });
  g('IP address', '[I]nternet [P]rotocol address', 'sec', 5, 'The number that identifies a device on a network.', '203.0.113.10', { re: 'IP address(es)?|IPs?' });
  g('Documentation IPs', '', 'sec', 5, 'The ranges 192.0.2.x, 198.51.100.x and 203.0.113.x are reserved for examples (RFC 5737). They never belong to real computers, so labs use them safely.', '', { re: 'documentation (IPs?|ranges?)', ci: true });
  g('Brute force', '', 'sec', 5, 'Trying many passwords against one account until one works.', '', { re: 'brute[- ]force', ci: true });
  g('Password spraying', '', 'sec', 5, 'Trying one or two common passwords against many accounts, to avoid account lockouts.', '', { ci: true });
  g('Hash', '', 'sec', 2, 'A one-way fingerprint of some data. Easy to compute, practically impossible to turn back.', "SHA2('password123', 256)", { re: 'hash(es)?', ci: true });
  g('Salt', '', 'sec', 2, 'A random value added to each password before hashing, so two equal passwords get different hashes.', '', { re: 'salt(ed)?', ci: true });
  g('MD5', '[M]essage [D]igest [5]', 'sec', 2, 'An old, fast hash function. Broken for security and never right for passwords.', '');
  g('SHA', '[S]ecure [H]ash [A]lgorithm', 'sec', 2, 'A family of hash functions (SHA-1, SHA-256 and others). Fast, so not suitable on their own for passwords.', "SHA2('text', 256)", { re: 'SHA(-1|-256|2)?' });
  g('bcrypt / Argon2', '', 'sec', 2, 'Deliberately slow, salted hashing methods made for storing passwords.', '', { re: 'bcrypt|argon2|scrypt', ci: true });
  g('DPDP Act', '[D]igital [P]ersonal [D]ata [P]rotection Act', 'sec', 2, 'India\'s 2023 law on handling personal data. It expects reasonable security safeguards.', '', { re: 'DPDP( Act)?' });
  g('Anti-forensics', '', 'sec', 3, 'Hiding the traces that investigators would use, such as deleting logs.', '', { ci: true });
  g('Race condition', '', 'sec', 9, 'Two actions happen at almost the same moment and the result depends on which goes first, for example spending the same balance twice.', '', { re: 'race conditions?', ci: true });
  g('Ransomware', '', 'sec', 3, 'Malware that encrypts files and demands payment. Tested backups are the cure.', '', { ci: true });
  g('3-2-1 backup', '', 'sec', 3, '3 copies of your data, on 2 different kinds of storage, with 1 copy off-site.', '', { re: '3-2-1' });
  g('False positive / negative', '', 'sec', 7, 'A false positive is an alarm about something harmless (noise). A false negative is worse: the check says "all clear" while a real problem slips through.', 'NOT IN with a NULL returns no rows: a false negative.', { re: 'false (negatives?|positives?)', ci: true });
  g('Masking', '', 'sec', 8, 'Showing only part of a value, so it can be recognised but not read in full.', '98******10', { re: 'masking|masked', ci: true });
  g('DEFINER / INVOKER', '', 'sec', 8, 'The account that created a view or procedure (definer) and the account that uses it (invoker). SQL SECURITY decides whose rights apply.', '', { re: 'DEFINERs?|INVOKER' });
  g('GRANT / REVOKE', '', 'sec', 1, 'The DCL commands that give rights to an account and take them back.', "GRANT SELECT ON view_db.v_staff_masked TO 'analyst'@'localhost';", NO);
  g('DVWA', '[D]amn [V]ulnerable [W]eb [A]pplication', 'sec', 4, 'A deliberately broken website for legal attack practice.', '');
  g('SPL', '[S]earch [P]rocessing [L]anguage', 'sec', 5, 'Splunk\'s query language.', 'stats count by src_ip');
  g('KQL', '[K]usto [Q]uery [L]anguage', 'sec', 5, 'The query language of Microsoft Sentinel and Microsoft Defender.', 'summarize count() by src_ip');
  g('HTTP 500', '[H]yper[t]ext [T]ransfer [P]rotocol error 500', 'sec', 'sqli', '"Internal Server Error": the web server failed. Detailed database errors on a 500 page help attackers.', '', { re: 'HTTP 500' });

  /* ---------------- setup and tools */
  g('Server / client', '', 'tools', 1, 'The server is the running MySQL program that holds the data. A client is any tool that connects to it: Workbench, the mysql command line, your app.', '', NO);
  g('mysqld', 'mysql + [d]aemon', 'tools', 1, 'The MySQL server program. A daemon is a program that runs quietly in the background.', '');
  g('Port', '', 'tools', 1, 'A numbered door on a computer where a server waits for connections. MySQL uses 3306.', '', NO);
  g('Workbench', 'MySQL Workbench', 'tools', 1, 'MySQL\'s free graphical tool for writing queries and seeing results in a grid.', '');
  g('CLI', '[C]ommand-[L]ine [I]nterface', 'tools', 1, 'Typing commands as text instead of clicking buttons.', 'mysql -u root -p');
  g('GUI', '[G]raphical [U]ser [I]nterface', 'tools', 1, 'Windows, buttons and menus that you click.', 'MySQL Workbench');
  g('WSL', '[W]indows [S]ubsystem for [L]inux', 'tools', 1, 'Runs a real Linux, such as Ubuntu, inside Windows.', 'wsl --install');
  g('PATH', '', 'tools', 1, 'The list of folders your computer searches when you type a program\'s name.', '');
  g('localhost', '', 'tools', 1, '"This same computer". Its IP address is 127.0.0.1.', '', { re: 'localhost|127\\.0\\.0\\.1', ci: true });
  g('root', '', 'tools', 1, 'The all-powerful admin account in MySQL and in Linux. Apps should never use it.', '', NO);
  g('sudo', '[s]uper[u]ser [do]', 'tools', 1, 'Runs one Linux command as the administrator.', 'sudo apt install mysql-server');
  g('DBA', '[D]ata[b]ase [A]dministrator', 'tools', 3, 'The person who installs, tunes, backs up and secures database servers.', '');
  g('RAM', '[R]andom [A]ccess [M]emory', 'tools', 1, 'Fast working memory that is wiped when the power goes off.', '');
  g('SQLite', '', 'tools', 1, 'A small SQL database engine that keeps a whole database in one file. This site runs SQLite inside your browser and makes it answer like MySQL.', '');
  g('WebAssembly', '', 'tools', 1, 'A fast format that lets browsers run programs written in languages like C. This site runs SQLite through it.', '', { re: 'WebAssembly|WASM' });
  g('CSV', '[C]omma-[S]eparated [V]alues', 'tools', 'pg', 'A plain-text table: one row per line, values separated by commas. Opens in Excel.', '');
  g('Fork', '', 'tools', 1, 'A copy of a software project that continues on its own path.', 'MariaDB is a fork of MySQL', NO);

  /* ---------------- round 3: everyday words the beginner lessons lean on */
  g('Table', '', 'db', 1, 'A grid that holds one kind of thing, like an Excel sheet: one row per item, one column per piece of information.', 'employees, departments', NO);
  g('Row', '', 'db', 1, 'One line of a table: everything about one item. Also called a record or a tuple.', "Asha's whole line in employees", NO);
  g('Column', '', 'db', 1, 'One kind of information that every row has. Also called a field or an attribute.', 'salary, email, city', NO);
  g('Cell', '', 'db', 1, 'One box in a table: where one row meets one column. It holds a single value.', '55000', NO);
  g('Comment', '', 'lang', 1, 'A note for humans inside SQL code. MySQL skips it. Three styles: -- (two dashes and a space), # and /* ... */.', '-- this line is a comment', NO);
  g('Function', '', 'lang', 1, 'A ready-made helper with brackets after its name. You give it values inside the brackets (or none) and it gives back one answer.', 'NOW(), VERSION(), UPPER(\'abc\')', NO);
  g('DESCRIBE', '', 'lang', 1, 'Shows the design of a table: each column, its data type, whether it may be empty (NULL) and which keys it has. It does not show the rows.', 'DESCRIBE employees;', NO);
  g('SELECT', '', 'lang', 1, 'The command that reads data and shows it to you. SELECT * FROM table shows every column and every row.', 'SELECT * FROM departments;', NO);
  g('Data type', '', 'types', 2, 'The kind of value a column may hold: whole numbers (INT), exact money values (DECIMAL), text (VARCHAR), dates (DATE) and so on.', 'salary DECIMAL(10,2)', NO);
  g('ON DELETE', '', 'keys', 2, 'The part of a foreign key that says what happens to child rows when their parent row is deleted: RESTRICT (refuse), CASCADE (delete them too) or SET NULL (keep them, empty the link).', 'ON DELETE CASCADE', NO);
  g('INSERT', '', 'lang', 3, 'Adds new rows to a table. Name the columns, then give the values in the same order.', "INSERT INTO departments (dept_id, dept_name) VALUES (60, 'Legal');", NO);
  g('WHERE', '', 'lang', 3, 'A filter: only the rows where the condition is true are shown, changed or deleted.', 'WHERE emp_id = 5', NO);
  g('UPDATE', '', 'lang', 3, 'Changes values in rows that already exist. Always add a WHERE, or every row changes.', 'UPDATE employees SET salary = 60000 WHERE emp_id = 5;', NO);
  g('DELETE', '', 'lang', 3, 'Removes rows from a table. The table itself stays. Always add a WHERE, or every row goes.', 'DELETE FROM orders WHERE order_id = 4;', NO);
  g('ORDER BY', '', 'lang', 4, 'Sorts the result. ASC = smallest first (the default), DESC = largest first.', 'ORDER BY salary DESC', NO);
  g('LIMIT', '', 'lang', 4, 'Keeps only the first few rows of the result.', 'LIMIT 3', NO);
  g('LIKE', '', 'lang', 4, 'Matches text against a pattern. % means any number of characters, _ means exactly one.', "WHERE first_name LIKE 'A%'", NO);
  g('BETWEEN', '', 'lang', 4, 'Keeps values inside a range, and includes both ends.', 'salary BETWEEN 40000 AND 60000', NO);
  g('INNER JOIN', '', 'lang', 6, 'Joins two tables and keeps only the rows that have a match on both sides.', 'employees e JOIN departments d ON e.dept_id = d.dept_id', NO);
  g('LEFT JOIN', '', 'lang', 6, 'Keeps every row of the left table, with the matching right-side data, or NULL where there is no match.', 'departments d LEFT JOIN employees e ON ...', NO);
  g('Self join', '', 'lang', 6, 'Joining a table to itself, with two different aliases, for example to put each employee next to their manager.', 'employees e JOIN employees m ON e.manager_id = m.emp_id', NO);
  g('Cross join', '', 'lang', 6, 'Pairs every row of one table with every row of another. 3 rows x 4 rows = 12 rows.', '', NO);
  g('EXISTS', '', 'lang', 7, 'Asks "is there at least one matching row?" and answers TRUE or FALSE. NOT EXISTS is the opposite.', 'WHERE EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id)', NO);
  g('COUNT', '', 'lang', 5, 'Counts rows. COUNT(*) counts every row; COUNT(column) counts only the rows where that column is not NULL.', 'SELECT COUNT(*) FROM employees;', NO);
  g('SUM', '', 'lang', 5, 'Adds up the values of a column. NULLs are skipped.', 'SUM(salary)', NO);
  g('IS NULL', '', 'lang', 4, 'The way to test for a missing value. = NULL never matches, because NULL = NULL is unknown, not true. IS NOT NULL is the opposite.', 'WHERE salary IS NULL', NO);
  L.forEach((e, i) => { e.id = e.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 't' + i; e.plainFull = e.full.replace(/[[\]]/g, ''); });
  QC.GLOSSARY = L;
})();
