/* Days 1 to 3: basics, tables and constraints, changing data. */
(function () {
  const { R, RC, C, B, T, W, K, D, G } = QC.h;

  /* ================================================================ DAY 1 */
  QC.day({
    n: 1,
    id: 'basics',
    db: 'company_db',
    title: 'Database basics and MySQL setup',
    short: 'Basics',
    mins: 45,
    goals: ['Explain data vs information, DBMS vs RDBMS and ACID', 'Name the 5 groups of SQL commands', 'Know how MySQL is built (layers, engines, port 3306)', 'Create, select and drop a database', 'Load the company_db sample data and look around'],
    sections: [
      {
        h: 'Data, information and databases',
        html: `
<p><b>Data</b> is raw facts with no meaning on their own. <b>Information</b> is data organised so it makes sense. A <b>database</b> is an organised collection of data that is easy to find, change and protect. Think of it as a digital cupboard where every table is a drawer.</p>
${T(['Data (raw)', 'Information (meaningful)'], [['101, Ravi, 45000', 'Employee 101, Ravi, earns ₹45,000'], ['28, 31, 35', 'Temperatures for 3 days in Coimbatore']])}
<h4>Why not just use Excel or text files?</h4>
${T(['Problem with files', 'How a database solves it'], [['Same data copied in many files (redundancy)', 'Stored once and linked'], ['Copies go out of sync', 'One place to update'], ['Slow to search a huge file', 'Fast search with indexes'], ['Anyone who opens the file can edit it', 'Users, passwords and permissions'], ['Two people editing at once corrupt it', 'Many users work safely at the same time'], ['No backup plan', 'Built-in backup, rollback and recovery']])}
${B('cyber', 'Data vs information in a SOC', '<p>One log line is <i>data</i>. An alert that says "6 failed logins from one IP in 11 seconds" is <i>information</i>. Turning one into the other is the SOC analyst\'s job, and SQL is one of the tools.</p>')}`,
      },
      {
        h: 'DBMS vs RDBMS, and ACID',
        html: `
<p>A <b>DBMS</b> is the software that stores and manages databases. An <b>RDBMS</b> is a DBMS that keeps data in <i>tables</i> linked by <i>keys</i>. MySQL, PostgreSQL, Oracle, SQL Server and MariaDB are all RDBMSs. First, what do the letters mean?</p>
${D('RDBMS', 'Relational Database Management System', [['R', 'Relational', 'Data is kept in tables, and the tables are linked to each other'], ['D', 'Data', 'The facts: names, salaries, log lines'], ['B', 'Base', 'Data + base = database: one organised home for the data'], ['M', 'Management', 'Storing, checking, protecting and finding the data'], ['S', 'System', 'The software (program) that does all of that']], `
<p><b>Why "Relational"?</b> In maths, a table of rows is called a <i>relation</i>. Edgar F. Codd at IBM used that word in 1970 when he invented this way of storing data, so "relational" literally means <b>built from tables</b>. In daily work you also <i>relate</i> tables to each other with keys: <code>employees.dept_id</code> points to <code>departments.dept_id</code>.</p>
<p><b>Take away the R</b> and you get <b>DBMS</b>, Database Management System: any software that manages data, even if it does not use tables.</p>`)}
${T(['Word', 'What it is', 'Library picture', 'On this site'], [['Data', 'The raw facts', 'The words printed in the books', "55000, 'Asha'"], ['Database', 'An organised collection of data', 'The library: books on labelled shelves', 'company_db'], ['DBMS / RDBMS', 'The software that runs databases', 'The librarian, plus the rules for borrowing', 'MySQL']])}
${B('exam', 'MySQL is not a database', '<p>Interviewers love this one. <b>MySQL is an RDBMS</b> (the software). <b>company_db is a database</b> (the data it manages). One MySQL server can hold many databases.</p>')}
${T(['Point', 'DBMS', 'RDBMS'], [['Storage', 'Files, trees, other formats', 'Tables (rows and columns)'], ['Relationships', 'Usually none', 'Primary and foreign keys'], ['Duplicate data', 'More', 'Less (normalisation)'], ['Many users', 'Limited', 'Fully supported'], ['Security', 'Basic', 'Users, roles, privileges'], ['ACID', 'Not always', 'Yes (with InnoDB)'], ['Examples', 'File systems, hierarchical DBs', 'MySQL, Oracle, SQL Server']])}
${B('fixed', 'MS Access is not a plain DBMS example', '<p>Access supports tables and relationships, so it is a small desktop <i>RDBMS</i>. In exams, give file systems or hierarchical databases as DBMS examples.</p>')}
<h4>ACID: the most asked interview question of Day 1</h4>
<p>ACID has nothing to do with chemistry here. It is made from the first letters of four promises an RDBMS keeps for every <b>transaction</b>.</p>
${B('plain', 'First: what is a transaction?', '<p>A <b>transaction</b> is a group of SQL steps that belong together as <b>one piece of work</b>. Sending ₹500 from Anu to Ravi is two steps: take ₹500 from Anu, then give ₹500 to Ravi. Together they are one transaction. Day 3 and Day 9 show the commands.</p>')}
${D('ACID', 'Atomicity, Consistency, Isolation, Durability', [['A', 'Atomicity', 'All the steps happen, or none of them do'], ['C', 'Consistency', 'Every rule is still true afterwards'], ['I', 'Isolation', 'Two users working at the same moment do not mix up each other\'s work'], ['D', 'Durability', 'Once saved, it stays saved, even after a crash']], '<p>Theo Härder and Andreas Reuter coined the name in 1983. Each card below follows one transfer of ₹500 from Anu, who has ₹1,000, to Ravi.</p>')}
${G([
  ['A', 'Atomicity', `<dl><dt>The word</dt><dd>From <i>atom</i>, Greek for "cannot be cut". The transaction is one piece that cannot be split.</dd><dt>In plain words</dt><dd>All the steps happen, or none of them do. Never half.</dd><dt>Bank example</dt><dd>The power fails after ₹500 leaves Anu but before it reaches Ravi. When the server restarts it cancels the half-done transfer, so Anu still has ₹1,000.</dd><dt>Without it</dt><dd>₹500 simply vanishes.</dd><dt>How MySQL does it</dt><dd>InnoDB keeps an <b>undo log</b>, a note of the old values. ROLLBACK, or crash recovery, uses it to put everything back.</dd></dl>`],
  ['C', 'Consistency', `<dl><dt>The word</dt><dd><i>Consistent</i> = always following the same rules.</dd><dt>In plain words</dt><dd>A transaction takes the data from one valid state to another valid state. Every rule you defined is still true at the end.</dd><dt>Bank example</dt><dd>The rule <code>CHECK (balance &gt;= 0)</code> stops Anu sending ₹1,500 when she has ₹1,000. Total money before = total money after.</dd><dt>Without it</dt><dd>Negative balances, or an order for a customer who does not exist.</dd><dt>How MySQL does it</dt><dd>Constraints (PRIMARY KEY, FOREIGN KEY, UNIQUE, NOT NULL, CHECK) are checked on every change. A change that breaks one fails with an error such as 3819 or 1452.</dd></dl>`],
  ['I', 'Isolation', `<dl><dt>The word</dt><dd><i>Isolated</i> = kept apart.</dd><dt>In plain words</dt><dd>Transactions running at the same moment do not see each other's half-finished work. The result is the same as if they had run one after the other.</dd><dt>Bank example</dt><dd>Anu takes ₹800 from an ATM while an ₹800 bill payment runs on the same ₹1,000 account in the same second. The second one waits, sees only ₹200 left, and is refused.</dd><dt>Without it</dt><dd>Both read ₹1,000, both succeed, and ₹1,600 leaves an account that only had ₹1,000 (a "lost update").</dd><dt>How MySQL does it</dt><dd>Row <b>locks</b>, plus <b>MVCC</b> (Multi-Version Concurrency Control: every reader sees a consistent snapshot of the data). The default isolation level is REPEATABLE READ.</dd></dl>`],
  ['D', 'Durability', `<dl><dt>The word</dt><dd><i>Durable</i> = long-lasting.</dd><dt>In plain words</dt><dd>Once COMMIT says OK, the change is permanent. A crash, power cut or restart cannot undo it.</dd><dt>Bank example</dt><dd>Ravi gets the SMS "₹500 credited". One second later the bank's server crashes. After the restart his ₹500 is still there.</dd><dt>Without it</dt><dd>Customers are told "done" and then the money is gone.</dd><dt>How MySQL does it</dt><dd>At COMMIT, InnoDB writes the change to the <b>redo log</b> on disk. After a crash it replays that log.</dd></dl>`],
])}
<p>You will run this exact transfer yourself, including a crash in the middle, on Day 9.</p>
${B('trick', 'Remember ACID', '<p><b>A</b>ll-or-nothing, <b>C</b>orrect rules, <b>I</b>ndependent users, <b>D</b>on\'t lose it.</p>')}`,
      },
      {
        h: 'Tables, rows, columns and keys',
        html: `
${T(['Term', 'Also called', 'Meaning', 'Example'], [['Table', 'Relation', 'One collection of related data', K('employees')], ['Row', 'Record, tuple', 'One complete entry', "Asha's whole line"], ['Column', 'Field, attribute', 'One kind of information', K('salary')], ['Cell', 'Value', 'One single piece of data', '55000'], ['Degree', '', 'Number of columns', '8'], ['Cardinality', '', 'Number of rows', '10']])}
${B('fixed', '"Cardinality" has two meanings', '<p>For a table it is the number of rows. In <b>ER diagrams</b> (Entity Relationship diagrams: drawings of the tables and how they connect) it means the relationship type: 1:1 one-to-one, 1:N one-to-many, M:N many-to-many. Exams use both.</p>')}
<ul><li><b>Primary key (PK)</b>: unique for every row and never empty, for example ${K('emp_id')}.</li><li><b>Foreign key (FK)</b>: a column that points to the primary key of another table, for example ${K('dept_id')} pointing to ${K('departments')}.</li></ul>
${B('plain', 'Why "key", why "primary", why "foreign"?', `<ul><li><b>Key</b>: a value that unlocks exactly one row, like a roll number in a class register.</li><li><b>Primary</b> = main. A table can have several unique columns (emp_id, email), but you pick one as the main identifier.</li><li><b>Foreign</b> = from somewhere else. The value in <code>employees.dept_id</code> really belongs to another table, <code>departments</code>. It is a borrowed key that links the two tables.</li><li><b>Tuple</b> is the maths word for an ordered list of values, so a row. <b>Attribute</b> means a property, so a column. <b>Degree</b> and <b>cardinality</b> are just counts of columns and rows.</li></ul>`)}
${W('schema-map', { db: 'company_db' })}`,
      },
      {
        h: 'What is SQL? The 5 command groups',
        html: `
<p><b>SQL</b> is the language you use to talk to a relational database. Say it "S-Q-L" or "sequel"; both are correct.</p>
${D('SQL', 'Structured Query Language', [['S', 'Structured', 'A fixed grammar: keywords and clauses in a set order'], ['Q', 'Query', 'A question you ask the data, like "who earns over 50,000?"'], ['L', 'Language', 'Words and rules that both you and the database understand']], `<p>Donald Chamberlin and Raymond Boyce designed it at IBM in the early 1970s and called it <b>SEQUEL</b> (Structured English Query Language). The name was changed because of a trademark, which is why many people still say "sequel". It became an ANSI standard in 1986 (ANSI = American National Standards Institute) and an ISO standard in 1987.</p>`)}
<p>SQL is <b>declarative</b>: you say <b>what</b> you want and the database works out <b>how</b>. It is like ordering "one masala dosa" at a restaurant instead of handing the cook a recipe. MySQL's optimizer is the cook.</p>
<ul><li>Keywords are not case sensitive (${K('select')} = ${K('SELECT')}), but the habit is UPPERCASE keywords.</li><li>Every statement ends with a semicolon ${K(';')}.</li><li>Each product has its own flavour (dialect): MySQL, T-SQL (Transact-SQL, Microsoft SQL Server), PL/SQL (Procedural Language/SQL, Oracle). The basics are the same everywhere. This site teaches MySQL 8.</li></ul>
${T(['Group', 'Full form', 'Purpose', 'Commands'], [['DDL', 'Data Definition Language', 'Create or change structure', 'CREATE, ALTER, DROP, TRUNCATE, RENAME'], ['DML', 'Data Manipulation Language', 'Change the data', 'INSERT, UPDATE, DELETE'], ['DQL', 'Data Query Language', 'Read data', 'SELECT'], ['DCL', 'Data Control Language', 'Control access', 'GRANT, REVOKE'], ['TCL', 'Transaction Control Language', 'Save or undo work', 'START TRANSACTION, COMMIT, ROLLBACK, SAVEPOINT']])}
${B('plain', 'The words inside the five names', `<ul><li>Every name ends in <b>L = Language</b>, and the first letter is mostly <b>D = Data</b>.</li><li><b>Definition</b> (DDL): describing the <i>shape</i> of the data: which tables, which columns, which types.</li><li><b>Manipulation</b> (DML): handling and changing the <i>contents</i>, the rows.</li><li><b>Query</b> (DQL): asking a question and reading the answer.</li><li><b>Control</b> (DCL): deciding <i>who</i> may do what.</li><li><b>Transaction Control</b> (TCL): saving or undoing a group of changes that belong together.</li></ul>`)}
${B('trick', 'One house, five jobs', '<p>DDL builds the house, DML moves the furniture, DQL looks at the furniture, DCL hands out keys, TCL saves or undoes your changes.</p>')}
<p>Some books put SELECT under DML. Exams follow their textbook, so mention both views.</p>
${W('sql-sorter')}`,
      },
      {
        h: 'How MySQL works inside',
        html: `
<p>A query travels down through layers and the result comes back up.</p>
${W('mysql-layers')}
${T(['Engine', 'Transactions', 'Foreign keys', 'Use'], [['InnoDB (default)', 'Yes', 'Yes', 'Almost everything'], ['MyISAM', 'No', 'No', 'Old, read-heavy tables'], ['MEMORY', 'No', 'No', 'Temporary fast tables in RAM']])}
${T(['Term', 'Meaning'], [['Server', 'The running MySQL program (mysqld)'], ['Client', 'Any tool that connects: Workbench, the mysql command line, Python, PHP'], ['Schema', 'In MySQL, "schema" and "database" mean the same thing'], ['Port / admin user', '3306 / root'], ['System databases (do not touch)', 'mysql, information_schema, performance_schema, sys']])}
${B('plain', 'Words on this page', `<ul><li><b>MySQL</b>: "My" is the name of co-founder Michael "Monty" Widenius's daughter, and SQL is the language. It was first released in 1995 by the Swedish company MySQL AB, and Oracle owns it today. MariaDB, a free copy (fork) of MySQL, is named after his younger daughter, Maria.</li><li><b>Storage engine</b>: the part of MySQL that actually writes rows to disk and reads them back. You can choose one per table.</li><li><b>InnoDB</b> is named after Innobase, the Finnish company that built it. <b>MyISAM</b> = "My" + ISAM (Indexed Sequential Access Method, an older IBM way of storing files).</li><li><b>mysqld</b>: the server program. The final <b>d</b> stands for <i>daemon</i>, a program that runs quietly in the background.</li><li><b>Port 3306</b>: a numbered "door" on the computer. The MySQL server waits for connections at door 3306.</li><li><b>RAM</b> (Random Access Memory): fast memory that is wiped when the power goes off. The disk keeps data after power off.</li></ul>`)}
${B('lab', 'What runs on this site', '<p>This site has a real SQL engine running inside your browser (SQLite compiled to WebAssembly) with a MySQL-style layer on top: MySQL error codes, safe update mode, procedures, triggers and more. It is great for learning, but a few things differ from a real server. Each lesson tells you when. Install real MySQL too (next section) and run the same scripts there.</p>')}`,
      },
      {
        h: 'Install MySQL on your own computer',
        html: `
<h4>Windows</h4>
<ol><li>Download <b>MySQL Installer for Windows</b> (the larger offline installer is easier on slow internet).</li><li>Choose <b>Custom</b>, select <b>MySQL Server 8.x</b> and <b>MySQL Workbench</b>, then Execute.</li><li>Config: Development Computer, port <b>3306</b>, Strong Password Encryption.</li><li>Set a <b>root password and write it down</b>. Forgetting it is the number one learner problem.</li><li>Keep "Start MySQL Server at System Startup" ticked.</li></ol>
<p>Check in Command Prompt with ${K('mysql --version')}. "not recognized" means you must add ${K('C:\\Program Files\\MySQL\\MySQL Server 8.x\\bin')} to PATH and reopen the window.</p>
<h4>Ubuntu / WSL</h4>
${C(`sudo apt update
sudo apt install mysql-server -y
sudo systemctl start mysql
sudo systemctl status mysql
sudo mysql_secure_installation
sudo mysql            # first login on Ubuntu uses the system account`, 'terminal')}
<h4>Connect</h4>
${C(`mysql -u root -p     # type the password; the prompt becomes mysql>
exit;                # or quit;`, 'terminal')}
<p>In Workbench: click <b>+</b> next to MySQL Connections, host ${K('127.0.0.1')}, port ${K('3306')}, user ${K('root')}, Test Connection. Ctrl + Enter runs the current statement, the lightning bolt runs everything.</p>
${B('plain', 'Words used in these steps', `<ul><li><b>Workbench</b>: MySQL's free graphical tool (a GUI, Graphical User Interface) for writing queries and seeing results in a grid.</li><li><b>Command line</b> (CLI, Command-Line Interface): typing commands as text, like <code>mysql -u root -p</code>.</li><li><b>PATH</b>: the list of folders Windows searches when you type a program's name.</li><li><b>WSL</b> (Windows Subsystem for Linux): runs a real Ubuntu inside Windows.</li><li><b>sudo</b> ("superuser do"): run one command as the administrator. <b>apt</b> (Advanced Package Tool): Ubuntu's app installer. <b>systemctl</b>: starts, stops and checks background services.</li><li><b>127.0.0.1</b>, also called <b>localhost</b>: "this same computer".</li><li><b>root</b>: the all-powerful admin account, in MySQL and in Linux.</li></ul>`)}`,
      },
      {
        h: 'First commands',
        html: `
<p>Press <b>Run</b> on each box. The result appears right below it, exactly like Workbench's result grid.</p>
${R('company_db', `SELECT VERSION();       -- server version
SELECT CURRENT_USER();  -- who am I logged in as
SELECT NOW();           -- current date and time
SHOW DATABASES;         -- list databases`)}
${R('company_db', `CREATE DATABASE IF NOT EXISTS practice_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE practice_db;        -- choose the database
SELECT DATABASE();      -- which one is selected?
SHOW TABLES;            -- empty for now`)}
${T(['Command / clause', 'What it does'], [['CREATE DATABASE', 'Makes a new empty database'], ['IF NOT EXISTS', 'No error if the name is taken (a warning instead)'], ['CHARACTER SET utf8mb4', 'Stores every language and emoji (Tamil, Hindi, English)'], ['USE', 'Picks the database the next commands work on'], ["-- (dash dash space), #, /* ... */", 'Comments: single line, single line, multi-line']])}
${B('fixed', 'Collation note', '<p>The notes used <code>utf8mb4_unicode_ci</code>. It works, but MySQL 8\'s default is <code>utf8mb4_0900_ai_ci</code>. A collation decides how text is compared and sorted. Names ending in <code>_ci</code> are case-insensitive, so \'A\' equals \'a\'.</p>')}
${B('plain', 'Decoding utf8mb4_0900_ai_ci', `<ul><li><b>utf8mb4</b>: UTF-8 (Unicode Transformation Format, 8-bit) is the standard way to store text in every language. <b>mb4</b> = multi-byte, up to <b>4</b> bytes per character, which emoji need. MySQL's older <code>utf8</code> stops at 3 bytes, so avoid it.</li><li><b>Collation</b>: the rules for comparing and sorting text. Is 'a' equal to 'A'? Does 'é' sort with 'e'?</li><li><b>0900</b>: uses the Unicode 9.0 sorting rules. <b>ai</b> = accent-insensitive ('é' = 'e'). <b>ci</b> = case-insensitive ('A' = 'a').</li></ul>`)}
<p>Dropping a database (only practise on a throwaway one):</p>
${R('company_db', `CREATE DATABASE temp_db;
DROP DATABASE temp_db;
DROP DATABASE IF EXISTS temp_db;   -- no error even though it is gone`)}
${B('watch', 'DROP DATABASE has no undo', '<p>It deletes every table inside, instantly. On a real server the only way back is a backup.</p>')}
<h4>Naming rules</h4>
<ul><li>Letters, digits and underscore. No spaces. Avoid reserved words like ${K('select')}, ${K('order')}, ${K('group')}.</li><li>Use lowercase with underscores: ${K('company_db')}, ${K('order_items')}.</li><li>On Linux, database and table names are case sensitive; on Windows they are not. Lowercase keeps you safe everywhere.</li></ul>`,
      },
      {
        h: 'The sample database: company_db',
        html: `
<p>Every lab on this site is its own database, already loaded for you. Day 1 to 3 use <b>company_db</b>. On your own MySQL, save this as <code>company_db.sql</code> and run it (Workbench: File, Open SQL Script, lightning bolt; or <code>SOURCE C:/path/company_db.sql;</code> with forward slashes).</p>
${C(`CREATE DATABASE IF NOT EXISTS company_db;
USE company_db;
CREATE TABLE departments (
  dept_id INT PRIMARY KEY,
  dept_name VARCHAR(50) NOT NULL,
  location VARCHAR(50)
);
CREATE TABLE employees (
  emp_id INT PRIMARY KEY,
  first_name VARCHAR(50) NOT NULL,
  last_name VARCHAR(50),
  email VARCHAR(100),
  hire_date DATE,
  salary DECIMAL(10,2),
  dept_id INT,
  manager_id INT,
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);
-- ...plus 5 departments and 10 employees (open the Data sets page to copy the full script)`, 'company_db.sql (start)')}
<p>Check it the way the notes do: 4 tables here (the notes have 2 on Day 1; customers and orders come on Day 2), 8 columns in employees and a count of 10.</p>
${R('company_db', `USE company_db;
SHOW TABLES;
DESCRIBE employees;
SELECT COUNT(*) FROM employees;`)}
${R('company_db', `SELECT * FROM departments;`)}
${T(['Error', 'Meaning', 'Fix'], [['1045 Access denied', 'Wrong password', 'Re-enter or reset it'], ["2003 Can't connect", 'Server not running or wrong port', 'Start the service (services.msc / systemctl start mysql)'], ["1007 Can't create database", 'Name already taken', 'IF NOT EXISTS'], ['1049 Unknown database', 'Wrong name', 'SHOW DATABASES; check spelling'], ['1046 No database selected', 'Forgot USE', 'USE company_db;'], ['1064 Syntax error', 'Typo, missing comma or semicolon', 'Read the text after "near"']])}`,
      },
      {
        h: 'Cybersecurity corner: Day 1',
        html: `
<p>Map today to the <b>CIA triad</b>, the three goals of all security work. It has nothing to do with the spy agency: <i>triad</i> just means a group of three.</p>
${D('CIA', 'Confidentiality, Integrity, Availability', [['C', 'Confidentiality', 'Only the right people can read the data. In SQL: users, passwords, GRANT (DCL)'], ['I', 'Integrity', 'The data stays correct and untampered. In SQL: constraints and ACID'], ['A', 'Availability', 'The data is there when it is needed. In SQL: durability, backups, recovery']])}
${B('cyber', 'Hardening a new MySQL server (what a VAPT report checks)', `<p><b>VAPT</b> = Vulnerability Assessment and Penetration Testing: finding weaknesses (assessment), then safely trying to break in through them (penetration testing). <b>Hardening</b> = closing those weaknesses before an attacker finds them.</p><ul><li>Run <code>mysql_secure_installation</code>, set a strong root password, remove anonymous users and the test database.</li><li>Keep <code>bind-address = 127.0.0.1</code> unless remote access is truly needed. Never expose 3306 to the internet. Attackers constantly scan database ports: 3306 MySQL, 5432 PostgreSQL, 1433 SQL Server, 27017 MongoDB.</li><li>Apps must never connect as <code>root</code>. One account per app, with only the rights it needs (least privilege).</li><li>Use the modern password plugin <code>caching_sha2_password</code>; <code>mysql_native_password</code> is legacy.</li></ul>`)}
<p>Audit queries worth knowing. They work here too:</p>
${R('company_db', `SELECT user, host FROM mysql.user;          -- who can log in, and from where
SHOW GRANTS FOR 'root'@'localhost';         -- what can they do`)}
${R('company_db', `SELECT table_name, column_name
FROM information_schema.columns
WHERE column_name LIKE '%pass%' OR column_name LIKE '%email%';   -- hunt for sensitive columns`)}
<p><b>information_schema</b> is a read-only catalogue of every table and column. Defenders use it to find sensitive data; attackers use it during SQL injection to map your database. Same table, two sides. You will see the attacker's side in the SQL injection lab.</p>`,
      },
    ],
    exercises: [
      {
        id: 'd1e1', title: 'Count the employees',
        task: 'Show how many rows the <code>employees</code> table has.',
        starter: '-- count the rows in employees\n',
        solution: 'SELECT COUNT(*) FROM employees;',
        check: { type: 'result' },
        hint: 'COUNT(*) counts rows: SELECT COUNT(*) FROM table_name;',
      },
      {
        id: 'd1e2', title: 'Your own database',
        task: 'Create a database called <code>practice_db</code>, switch to it, and confirm the switch with <code>SELECT DATABASE();</code> as the last line.',
        starter: '-- 1. create practice_db\n-- 2. switch to it\n-- 3. confirm\n',
        solution: 'CREATE DATABASE practice_db;\nUSE practice_db;\nSELECT DATABASE();',
        check: { type: 'result' },
        hint: 'Three statements: CREATE DATABASE ...; USE ...; SELECT DATABASE();',
      },
      {
        id: 'd1e3', title: 'Read an error on purpose',
        task: 'company_db already exists. Try to create it again <b>without</b> IF NOT EXISTS and read the error MySQL gives you.',
        starter: '-- create company_db again\n',
        solution: 'CREATE DATABASE company_db;',
        check: { type: 'error', code: 1007 },
        hint: 'Just CREATE DATABASE company_db; and look at the error number.',
      },
      {
        id: 'd1e4', title: 'Three kinds of comment',
        task: 'Show the number of departments. Put all three comment styles somewhere in your code: <code>-- </code>, <code>#</code> and <code>/* */</code>.',
        starter: 'SELECT COUNT(*) FROM departments;\n',
        solution: '-- single line comment\n# another single line comment\n/* a multi-line\n   comment */\nSELECT COUNT(*) FROM departments;',
        check: { type: 'result' },
        mustUse: [['--\\s', 'Add a -- comment (two dashes then a space).'], ['#', 'Add a # comment.'], ['/\\*[\\s\\S]*\\*/', 'Add a /* ... */ comment.']],
        hint: 'A comment can sit on its own line above the SELECT.',
      },
      {
        id: 'd1e5', title: 'Look inside the catalogue',
        task: 'Using <code>information_schema.tables</code>, list the <code>table_name</code> of every table in <code>company_db</code> (filter on <code>table_schema</code>).',
        starter: "SELECT table_name\nFROM information_schema.tables\nWHERE \n",
        solution: "SELECT table_name FROM information_schema.tables WHERE table_schema = 'company_db';",
        check: { type: 'result' },
        hint: "WHERE table_schema = 'company_db'",
      },
    ],
    quiz: [
      { q: 'Which SQL group does GRANT belong to?', opts: ['DDL', 'DML', 'DCL', 'TCL'], a: 2, why: 'GRANT and REVOKE control access: Data Control Language.' },
      { q: 'A transfer debits account A but the power fails before B is credited. Which ACID property makes the database cancel the whole transfer?', opts: ['Atomicity', 'Consistency', 'Isolation', 'Durability'], a: 0, why: 'Atomicity: all or nothing.' },
      { q: 'What does USE company_db; do?', opts: ['Creates company_db', 'Selects company_db for the next commands', 'Shows the tables', 'Locks the database'], a: 1, why: 'USE sets the default database. Without it you get error 1046.' },
      { q: 'Which is the default MySQL port?', opts: ['1433', '5432', '3306', '27017'], a: 2, why: '3306 is MySQL. 1433 is SQL Server, 5432 PostgreSQL, 27017 MongoDB.' },
      { q: 'You run CREATE DATABASE company_db; but it already exists. What happens?', opts: ['It is replaced', 'ERROR 1007', 'A warning only', 'ERROR 1046'], a: 1, why: 'Without IF NOT EXISTS you get ERROR 1007. With it you get a warning.' },
      { q: 'Which storage engine is the default and supports transactions and foreign keys?', opts: ['MyISAM', 'MEMORY', 'InnoDB', 'ARCHIVE'], a: 2, why: 'InnoDB is the default and the only common engine with full ACID and foreign keys.' },
      { q: 'Why should a web app never connect to MySQL as root?', opts: ['root is slower', 'If the app is hacked, the attacker gets full control of every database', 'root cannot run SELECT', 'It is not allowed by SQL'], a: 1, why: 'Least privilege limits the damage of a compromise or a SQL injection.' },
    ],
  });

  /* ================================================================ DAY 2 */
  QC.day({
    n: 2,
    id: 'tables',
    db: 'company_db',
    title: 'Tables, data types and constraints',
    short: 'Tables',
    mins: 60,
    goals: ['Choose the right data type (DECIMAL for money, VARCHAR for phone numbers)', 'Understand NULL vs 0 vs empty text', 'Write PRIMARY KEY, FOREIGN KEY, NOT NULL, UNIQUE, DEFAULT and CHECK', 'Build parent and child tables with ON DELETE CASCADE', 'Alter tables and explain DELETE vs TRUNCATE vs DROP'],
    sections: [
      {
        h: 'Designing a table',
        html: `
<ol><li>Decide what <b>one row</b> represents (one employee, one order).</li><li>List the columns.</li><li>Pick a data type for each.</li><li>Choose a primary key.</li><li>Add constraints to protect the data.</li><li>Link it to other tables.</li></ol>
<p>Creating or changing structure is <b>DDL</b> (Data Definition Language: it <i>defines</i> the shape of your data).</p>`,
      },
      {
        h: 'Data types',
        html: `
<h4>Numbers</h4>
${T(['Type', 'Meaning', 'Use'], [['TINYINT', 'Very small whole number (-128 to 127; UNSIGNED 0 to 255)', 'Flags, age'], ['SMALLINT', 'Bigger than TINYINT', 'Small quantities'], ['INT', 'Standard whole number (about ±2.1 billion)', 'IDs'], ['BIGINT', 'Very large whole number', 'Huge counters'], ['DECIMAL(p,s)', 'Exact decimal', 'Money, salary'], ['FLOAT, DOUBLE', 'Approximate decimals', 'Scientific values'], ['BOOLEAN', 'Stored as TINYINT(1): 0 or 1', 'Active flag']])}
<p><b>DECIMAL(10,2)</b> = 10 digits in total, 2 after the point, so up to 8 before it (max 99999999.99). Use DECIMAL for money. FLOAT can drift:</p>
${C(`mysql> CREATE TABLE t (f FLOAT, d DECIMAL(10,2));
mysql> INSERT INTO t VALUES (0.1, 0.1);
mysql> SELECT f * 3, d * 3 FROM t;
+---------------------+------+
| f * 3               | d * 3|
+---------------------+------+
| 0.30000000447034836 | 0.30 |
+---------------------+------+`, 'real MySQL output')}
<p>FLOAT cannot hold 0.1 exactly, so tiny errors creep in. A balance that drifts by a fraction of a paisa on every <span class="nt">transaction</span> is an integrity bug. Money is always DECIMAL.</p>
<h4>Text, dates and others</h4>
${T(['Type', 'Meaning', 'Example'], [['CHAR(n)', 'Fixed length', "PIN code CHAR(6)"], ['VARCHAR(n)', 'Variable length up to n', 'Name, email, city'], ['TEXT', 'Long text', 'Comments'], ['DATE', 'Date only', "'2026-10-28'"], ['TIME', 'Time only', "'14:30:00'"], ['DATETIME', 'Date and time, stored as written', 'Event time'], ['TIMESTAMP', 'Stored in UTC, shown in your time zone; 1970 to 2038', 'Row creation time'], ['JSON, BLOB', 'JSON documents, binary data', 'Config, files']])}
${B('fixed', 'TIMESTAMP explained properly', '<p>TIMESTAMP is converted to UTC when saved and back to the session time zone when read, and only covers 1970 to 2038 (it is stored as a count of seconds since 1 January 1970, and that counter runs out in January 2038). DATETIME stores exactly what you give it.</p>')}
${B('plain', 'What the type names mean', `<ul><li><b>INT</b> = integer, a whole number with no decimal point. <b>TINY</b>, <b>SMALL</b> and <b>BIG</b> describe the size: TINYINT uses 1 byte, SMALLINT 2, INT 4 and BIGINT 8.</li><li><b>UNSIGNED</b> = no minus sign allowed, so the range moves up: TINYINT UNSIGNED holds 0 to 255.</li><li><b>DECIMAL(p, s)</b>: <b>p</b> = precision, the total number of digits; <b>s</b> = scale, the digits after the point. Stored exactly, digit by digit.</li><li><b>FLOAT</b> = floating point: the decimal point "floats" so one type can hold huge and tiny numbers, at the cost of small rounding errors. <b>DOUBLE</b> = double precision: more digits, still approximate.</li><li><b>CHAR</b> = character, always exactly n characters (short text is padded with spaces). <b>VARCHAR</b> = <i>variable</i> character: uses only the space the text needs, up to n.</li><li><b>BLOB</b> = Binary Large OBject: raw bytes such as an image. <b>JSON</b> = JavaScript Object Notation: structured text like <code>{"theme": "dark"}</code>.</li><li><b>UTC</b> = Coordinated Universal Time, the world's reference clock. India is UTC+05:30.</li><li><b>BOOLEAN</b> is named after George Boole, who wrote the maths of true/false in the 1800s. MySQL stores it as TINYINT(1).</li></ul>`)}
<p><b>Why is a phone number text?</b> You never do maths on it, it can start with 0 or contain +. Use VARCHAR(16) (15 digits plus +). For big files, keep the file elsewhere and store only its path.</p>`,
      },
      {
        h: 'NULL: the missing value',
        html: `
<p><b>NULL</b> means missing, unknown or not applicable. It is <b>not</b> zero and <b>not</b> an empty string. (The word comes from the Latin <i>nullus</i>, "none".)</p>
${T(['Value', 'Meaning'], [['0', 'A number equal to zero'], ["''", 'An empty piece of text'], ['NULL', 'No known value']])}
<p>Test it with ${K('IS NULL')}, never ${K('= NULL')}. Vikram has no email. Compare the two queries:</p>
${R('company_db', `SELECT first_name FROM employees WHERE email = NULL;    -- 0 rows: NULL = NULL is unknown
SELECT first_name FROM employees WHERE email IS NULL;   -- Vikram`)}
<p><b>Why does <code>= NULL</code> fail?</b> NULL means "I don't know". Is an unknown value equal to another unknown value? Nobody knows, so the answer is not TRUE and not FALSE but <b>UNKNOWN</b>. WHERE keeps a row only when the answer is TRUE. That is called three-valued logic: TRUE, FALSE and UNKNOWN.</p>
${W('null-logic')}`,
      },
      {
        h: 'Constraints: rules MySQL enforces',
        html: `
${T(['Constraint', 'Purpose', 'Example'], [['NOT NULL', 'A value is required', 'name VARCHAR(50) NOT NULL'], ['UNIQUE', 'No duplicate (non-NULL) values', 'email VARCHAR(100) UNIQUE'], ['PRIMARY KEY', 'Identifies each row', 'student_id INT PRIMARY KEY'], ['FOREIGN KEY', 'Links to another table', 'dept_id references departments'], ['DEFAULT', 'Used when no value is given', "city VARCHAR(40) DEFAULT 'Coimbatore'"], ['CHECK', 'A condition must be true', 'CHECK (salary > 0)'], ['AUTO_INCREMENT', 'MySQL picks the next number', 'id INT AUTO_INCREMENT']])}
<ul><li>A primary key is unique, never NULL, one per table (it may span several columns), and MySQL builds an index on it.</li><li>With AUTO_INCREMENT, deleted IDs are not reused. Gaps are normal.</li></ul>
${B('plain', 'Words in this section', `<ul><li><b>Constraint</b> = a restriction. The database refuses any change that breaks it.</li><li><b>AUTO_INCREMENT</b> = automatically increase: each new row gets the previous number + 1.</li><li><b>Index</b>: a sorted lookup list that finds rows fast, like the index at the back of a book (Day 8).</li><li><b>Composite key</b>: a key made of two or more columns together, for example (student_id, course_id).</li><li><b>DEFAULT</b>: the value used when you do not give one.</li><li><b>CHECK</b>: a yes/no test every new or changed row must pass.</li></ul>`)}
${T(['Feature', 'PRIMARY KEY', 'UNIQUE'], [['Purpose', 'Identifies each row', 'Prevents duplicate values'], ['NULL allowed?', 'No', 'Yes, and several NULLs are allowed'], ['How many per table', 'One', 'Many']])}
${B('fixed', 'Details the notes skipped', `<ul><li>DEFAULT is used when you <b>leave the column out</b> (or write the keyword DEFAULT). Explicitly inserting NULL stores NULL, not the default.</li><li>CHECK treats NULL as "unknown", and unknown <b>passes</b>. CHECK (a &gt; 0) accepts NULL. Add NOT NULL if NULL must be rejected.</li><li>CHECK is enforced from MySQL 8.0.16. Older versions silently ignore it. Check with SELECT VERSION();</li></ul>`)}`,
      },
      {
        h: 'Practical A: the students table',
        html: `
<p>Create the table, then look at what MySQL built.</p>
${R('company_db', `CREATE TABLE students (
  student_id INT AUTO_INCREMENT PRIMARY KEY,
  full_name  VARCHAR(60) NOT NULL,
  email      VARCHAR(100) UNIQUE,
  age        TINYINT UNSIGNED,
  city       VARCHAR(40) DEFAULT 'Coimbatore',
  fee        DECIMAL(10,2) DEFAULT 0,
  joined_on  DATE,
  is_active  BOOLEAN DEFAULT TRUE,
  CONSTRAINT chk_student_age CHECK (age >= 18)
);
DESCRIBE students;`, 'Run it twice and you get ERROR 1050 (table already exists). Use "Reset company_db" in the side panel to start over.')}
${R('company_db', `INSERT INTO students (full_name, email, age, joined_on)
VALUES ('Asha Kumar', 'asha@mail.com', 20, '2026-10-01');
SELECT * FROM students;   -- id, city, fee and is_active were filled for you`)}
<p>Now break each rule on purpose and read the error. Run them one at a time (put the cursor on a line and press Ctrl+Enter, or select it and Run).</p>
${RC('company_db', `INSERT INTO students (full_name, email, age) VALUES ('Ravi', 'asha@mail.com', 22);  -- A: duplicate email
INSERT INTO students (full_name, email, age) VALUES (NULL, 'x@mail.com', 22);      -- B: missing name
INSERT INTO students (full_name, email, age) VALUES ('Kid', 'kid@mail.com', 15);   -- C: under 18
INSERT INTO students (full_name, email, age) VALUES ('Neg', 'neg@mail.com', -5);   -- D: negative age`, 'This box keeps going after an error so you can see all four: 1062, 1048, 3819, 1264.')}
${T(['Test', 'Error', 'Meaning'], [['A duplicate email', '1062', 'Duplicate entry'], ['B missing name', '1048', 'Column cannot be null'], ['C age below 18', '3819', 'Check constraint violated'], ['D negative age', '1264', 'Out of range (UNSIGNED column)']])}
<p><b>Constraints are rules the database enforces, not suggestions from the programmer.</b></p>`,
      },
      {
        h: 'Practical B: parent and child tables',
        html: `
<p>One customer can have many orders. <b>customers</b> is the parent, <b>orders</b> the child, and ${K('customer_id')} connects them. Keeping those links correct (no order pointing to a customer who does not exist) is called <b>referential integrity</b>. Both are already in company_db:</p>
${C(`CREATE TABLE customers (
  customer_id INT AUTO_INCREMENT PRIMARY KEY,
  customer_name VARCHAR(80) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  city VARCHAR(50)
);
CREATE TABLE orders (
  order_id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  order_date DATE NOT NULL,
  amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
  status VARCHAR(20) DEFAULT 'Pending',
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id)
    REFERENCES customers(customer_id) ON DELETE CASCADE
);`, 'already loaded')}
${W('fk-demo')}
${R('company_db', `INSERT INTO orders (customer_id, order_date, amount) VALUES (99, '2026-10-02', 500.00);  -- no customer 99: 1452`)}
<p>CASCADE demo with a throwaway customer:</p>
${R('company_db', `INSERT INTO customers (customer_name, email, city) VALUES ('Temporary Customer','temp@x.com','Coimbatore');
SET @test_customer_id = LAST_INSERT_ID();
INSERT INTO orders (customer_id, order_date, amount) VALUES (@test_customer_id, '2026-10-03', 999.00);
SELECT COUNT(*) AS orders_before FROM orders;
DELETE FROM customers WHERE customer_id = @test_customer_id;   -- its order disappears too
SELECT COUNT(*) AS orders_after FROM orders;`)}
${T(['Action', 'Meaning'], [['RESTRICT / NO ACTION', 'Block the change if child rows exist (identical in MySQL)'], ['CASCADE', 'Delete or update the child rows too (cascade = waterfall: the change flows down from parent to children)'], ['SET NULL', "Set the child's foreign key to NULL (column must allow NULL)"]])}
${B('fixed', 'SET DEFAULT', '<p>Textbooks mention SET DEFAULT. MySQL parses it but InnoDB does not support it. SET NULL on a NOT NULL column fails with ERROR 1830.</p>')}
${B('watch', 'CASCADE can delete many rows with one command', '<p>Use it only when that is exactly what you want.</p>')}`,
      },
      {
        h: 'Managing tables: ALTER, DELETE vs TRUNCATE vs DROP',
        html: `
${R('company_db', `CREATE TABLE courses (course_id INT PRIMARY KEY, course_name VARCHAR(80) NOT NULL);
SHOW TABLES;                 -- list tables
DESCRIBE courses;            -- columns, types, keys
SHOW CREATE TABLE courses;   -- the full CREATE statement`)}
${R('company_db', `ALTER TABLE students ADD COLUMN phone VARCHAR(15) AFTER full_name;
ALTER TABLE students MODIFY COLUMN phone VARCHAR(20);
ALTER TABLE students RENAME COLUMN phone TO mobile;
ALTER TABLE students ADD CONSTRAINT chk_name CHECK (CHAR_LENGTH(full_name) > 1);
ALTER TABLE students DROP CHECK chk_name;
ALTER TABLE students DROP COLUMN mobile;
DESCRIBE students;`, 'Needs the students table from Practical A.')}
<p>Before making a column NOT NULL, fix existing NULLs first, or you get ERROR 1138.</p>
<p><b>ALTER</b> = change. <b>TRUNCATE</b> = cut short: it empties the whole table in one go. In the table below, <b>DML</b> (Data Manipulation Language) changes rows and <b>DDL</b> (Data Definition Language) changes structure. An <b>implicit commit</b> means MySQL saves (commits) the work at once by itself, so ROLLBACK cannot undo it.</p>
${T(['Feature', 'DELETE', 'TRUNCATE TABLE', 'DROP TABLE'], [['Removes', 'Chosen rows (or all)', 'All rows', 'The whole table'], ['Keeps structure', 'Yes', 'Yes', 'No'], ['WHERE allowed', 'Yes', 'No', 'No'], ['Resets AUTO_INCREMENT', 'No', 'Yes', 'Table is gone'], ['Category', 'DML', 'DDL', 'DDL'], ['Can be rolled back', 'Yes (inside a transaction)', 'No (implicit commit)', 'No']])}
${RC('company_db', `TRUNCATE TABLE customers;   -- 1701: orders points at customers
DROP TABLE departments;     -- 3730: employees points at departments`, 'Foreign keys protect parent tables from TRUNCATE and DROP.')}
<h4>Errors of the day</h4>
${T(['Code', 'Meaning', 'Fix'], [['1050', 'Table already exists', 'New name, or DROP TABLE IF EXISTS'], ['1146', "Table doesn't exist", 'Check name and selected database'], ['1062', 'Duplicate key value', 'Use a different value'], ['1048', 'Column cannot be NULL', 'Supply a value'], ['3819', 'Check constraint violated', 'Use a valid value'], ['1264', 'Out of range', 'Fit the type (check UNSIGNED)'], ['1452', 'Child row has no parent', 'Insert the parent first'], ['1451', 'Parent row has children', 'Handle children or review the FK action'], ['1215 / 3780', 'Foreign key definition problem', 'Match types and signedness'], ['1830', 'SET NULL on a NOT NULL column', 'Make the column nullable'], ['1068', 'Multiple primary keys', 'One PK (it may be composite)'], ['1138', 'Invalid use of NULL', 'Fix existing NULLs first'], ['1701', 'Cannot truncate a referenced table', 'Remove the FK dependency'], ['3730', 'Cannot drop a referenced table', 'Drop the child first']])}`,
      },
      {
        h: 'Cybersecurity corner: Day 2',
        html: `
${B('cyber', 'Constraints are server-side input validation', '<p>Never trust the web form to validate. An attacker can skip the app and talk to the server directly. NOT NULL, CHECK, UNIQUE, FK and correct types are your last line of defence for <b>integrity</b>, the I in CIA.</p>')}
<ul><li><b>Pick types that limit abuse.</b> A CHAR(6) PIN or TINYINT UNSIGNED age rejects oversized input at the source. A FLOAT balance is an integrity bug waiting to happen.</li><li><b>Passwords are never stored as plain text.</b> Store only a slow, salted hash (bcrypt, scrypt, Argon2), never MD5 or SHA-1, never reversible encryption. A typical column: <code>password_hash VARCHAR(255) NOT NULL</code>.</li><li><b>Collect less, protect more.</b> Do not keep card numbers or national IDs you do not need. India's DPDP Act 2023 expects reasonable security safeguards for personal data.</li><li><b>CASCADE and DROP are blast-radius commands.</b> App accounts should not hold DROP, TRUNCATE or ALTER rights, and backups must be tested.</li></ul>
${B('plain', 'Security words here', `<ul><li><b>Hash</b>: a one-way fingerprint of some text. Easy to compute, practically impossible to turn back into the text.</li><li><b>Salt</b>: a random value added to each password before hashing, so two users with the same password get different hashes.</li><li><b>MD5</b> = Message Digest 5. <b>SHA</b> = Secure Hash Algorithm (SHA-1, SHA-256 and so on). Both are fast, and fast helps attackers try billions of guesses per second.</li><li><b>bcrypt, scrypt, Argon2</b>: deliberately slow, salted hashing methods built for passwords.</li><li><b>Plain text</b>: stored exactly as typed, readable by anyone who sees the table.</li><li><b>DPDP Act</b>: India's Digital Personal Data Protection Act, 2023.</li></ul>`)}
${R('company_db', `-- Why MD5 is not a password hash: the same input always gives the same output,
-- so attackers pre-compute huge tables of common passwords.
SELECT MD5('password123') AS md5_hash, SHA2('password123', 256) AS sha256_hash;`, 'Both are fast hashes, which is exactly what you do NOT want for passwords. Real apps use bcrypt or Argon2 in the application code.')}`,
      },
    ],
    exercises: [
      {
        id: 'd2e1', title: 'Create a courses table',
        task: 'Create a table <code>courses</code> with: <code>course_id</code> INT AUTO_INCREMENT primary key, <code>course_name</code> VARCHAR(80) NOT NULL, <code>fee</code> DECIMAL(10,2) with a CHECK that it is 0 or more.',
        starter: 'CREATE TABLE courses (\n  \n);\n',
        solution: 'CREATE TABLE courses (\n  course_id INT AUTO_INCREMENT PRIMARY KEY,\n  course_name VARCHAR(80) NOT NULL,\n  fee DECIMAL(10,2) CHECK (fee >= 0)\n);',
        check: { type: 'state', verify: "DESCRIBE courses; INSERT INTO courses (course_name, fee) VALUES ('SQL', 500); INSERT INTO courses (course_name, fee) VALUES ('Bad', -1); SELECT course_id, course_name, fee FROM courses;", continueOnError: true },
        hint: 'Remember the CHECK goes after the type: fee DECIMAL(10,2) CHECK (fee >= 0)',
      },
      {
        id: 'd2e2', title: 'Trigger a foreign key error',
        task: 'Insert an order for <code>customer_id = 50</code> (who does not exist). Get the foreign key error.',
        starter: '-- insert an order for customer 50\n',
        solution: "INSERT INTO orders (customer_id, order_date, amount) VALUES (50, '2026-11-01', 100);",
        check: { type: 'error', code: 1452 },
        hint: 'INSERT INTO orders (customer_id, order_date, amount) VALUES (...);',
      },
      {
        id: 'd2e3', title: 'Find the missing email',
        task: 'Show the <code>first_name</code> of every employee who has <b>no</b> email.',
        starter: 'SELECT first_name FROM employees WHERE email = NULL;  -- returns nothing. Fix it.\n',
        solution: 'SELECT first_name FROM employees WHERE email IS NULL;',
        check: { type: 'result' },
        hint: '= NULL is never true. Use IS NULL.',
      },
      {
        id: 'd2e4', title: 'Add a column',
        task: 'Add a column <code>phone</code> VARCHAR(16) to <code>customers</code>, placed right after <code>customer_name</code>.',
        starter: 'ALTER TABLE customers \n',
        solution: 'ALTER TABLE customers ADD COLUMN phone VARCHAR(16) AFTER customer_name;',
        check: { type: 'state', verify: 'DESCRIBE customers;' },
        hint: 'ALTER TABLE t ADD COLUMN col TYPE AFTER other_col;',
      },
      {
        id: 'd2e5', title: 'Default vs explicit NULL',
        task: "Insert two customers: <code>('Kavya Foods', 'kavya@foods.com')</code> leaving out city, and <code>('Lotus Mart', 'lotus@mart.com', NULL)</code> with city as NULL. Then show <code>customer_name, city</code> for those two.",
        setup: "ALTER TABLE customers MODIFY city VARCHAR(50) DEFAULT 'Coimbatore';",
        starter: "-- city now has DEFAULT 'Coimbatore'\n",
        solution: "INSERT INTO customers (customer_name, email) VALUES ('Kavya Foods', 'kavya@foods.com');\nINSERT INTO customers (customer_name, email, city) VALUES ('Lotus Mart', 'lotus@mart.com', NULL);\nSELECT customer_name, city FROM customers WHERE customer_name IN ('Kavya Foods', 'Lotus Mart');",
        check: { type: 'result' },
        hint: 'The first INSERT names only customer_name and email. The second names city too and gives NULL. Notice that only the first one gets the default.',
      },
    ],
    quiz: [
      { q: 'Which type should a salary column use?', opts: ['FLOAT', 'DOUBLE', 'DECIMAL(10,2)', 'VARCHAR(10)'], a: 2, why: 'DECIMAL stores exact values. FLOAT and DOUBLE can drift.' },
      { q: 'Can a UNIQUE column hold NULL? Can a primary key?', opts: ['Both yes', 'UNIQUE yes (even several), PK never', 'UNIQUE no, PK yes', 'Both no'], a: 1, why: 'A primary key is always NOT NULL. UNIQUE allows multiple NULLs in MySQL.' },
      { q: 'An INSERT fails with error 1452. What happened?', opts: ['Duplicate key', 'The foreign key value has no matching parent row', 'Column cannot be null', 'Syntax error'], a: 1, why: 'Insert the parent row first.' },
      { q: 'Which of DELETE, TRUNCATE, DROP can use WHERE?', opts: ['All three', 'DELETE and TRUNCATE', 'Only DELETE', 'Only DROP'], a: 2, why: 'TRUNCATE empties the whole table; DROP removes the table.' },
      { q: "A column has DEFAULT 'Coimbatore'. You INSERT the value NULL into it explicitly. What is stored?", opts: ["'Coimbatore'", 'NULL', "''", 'Error 1048'], a: 1, why: 'DEFAULT only applies when the column is left out (or you write DEFAULT).' },
      { q: 'CHECK (age >= 18) and you insert age = NULL. What happens?', opts: ['Error 3819', 'It is accepted', 'age becomes 18', 'Error 1048'], a: 1, why: 'NULL makes the check unknown, and unknown passes. Add NOT NULL to block it.' },
      { q: 'How should passwords be stored?', opts: ['Plain text so support can read them', 'MD5 hash', 'A slow salted hash like bcrypt or Argon2', 'AES encryption'], a: 2, why: 'Fast hashes (MD5, SHA) are cracked quickly; encryption can be reversed.' },
    ],
  });

  /* ================================================================ DAY 3 */
  QC.day({
    n: 3,
    id: 'dml',
    db: 'company_db',
    title: 'INSERT, UPDATE, DELETE and transactions',
    short: 'Changing data',
    mins: 60,
    goals: ['Insert one row, many rows and rows copied from a SELECT', 'Use upserts (ON DUPLICATE KEY UPDATE) and know the danger of INSERT IGNORE / REPLACE', 'Update and delete safely with WHERE, LIMIT and safe update mode', 'Use soft delete', 'Protect changes with START TRANSACTION, COMMIT and ROLLBACK'],
    sections: [
      {
        h: 'DML and CRUD',
        html: `
<p><b>DML</b> = Data Manipulation Language: the commands that change the <i>rows</i> inside tables. <b>CRUD</b> is the short form developers use for the four things every app does with data. Say it "crud".</p>
${T(['CRUD', 'Operation', 'SQL', 'Online shop example'], [['C', 'Create', 'INSERT', 'Register a customer'], ['R', 'Read', 'SELECT', 'View customer details'], ['U', 'Update', 'UPDATE', 'Change delivery address'], ['D', 'Delete', 'DELETE', 'Remove an account']])}
${B('note', 'Practise on a copy', '<p>Make a practice copy first. <code>CREATE TABLE ... LIKE</code> copies columns and indexes but <b>not</b> foreign keys. Run these three lines whenever you want a fresh copy.</p>')}
${R('company_db', `DROP TABLE IF EXISTS emp_practice;
CREATE TABLE emp_practice LIKE employees;
INSERT INTO emp_practice SELECT * FROM employees;
SELECT COUNT(*) FROM emp_practice;   -- 10`)}`,
      },
      {
        h: 'INSERT',
        html: `
${T(['Data type', 'How to write it', 'Example'], [['Integer, decimal', 'No quotes', '500, 55000.50'], ['VARCHAR, TEXT, DATE', 'Single quotes', "'Asha', '2026-10-31'"], ['NULL', 'No quotes', 'NULL'], ['Boolean', 'TRUE / FALSE', 'TRUE']])}
${R('company_db', `-- 1. Single row
INSERT INTO emp_practice (emp_id, first_name, salary) VALUES (13, 'Priya', 50000);
-- 2. Many rows in one statement
INSERT INTO emp_practice (emp_id, first_name, salary)
VALUES (14,'Arun',40000), (15,'Meena',45000), (16,'Karthik',55000);
-- 3. DEFAULT keyword (NULL if the column has no default)
INSERT INTO emp_practice (emp_id, first_name, salary) VALUES (17, 'Asha', DEFAULT);
SELECT emp_id, first_name, salary FROM emp_practice WHERE emp_id >= 13;`, 'Needs emp_practice from the box above.')}
${R('company_db', `-- 4. Without column names: fragile, breaks when the table changes
INSERT INTO departments VALUES (70, 'Legal', 'Delhi');
-- 5. INSERT ... SELECT: copy rows from another table
DROP TABLE IF EXISTS it_staff;
CREATE TABLE it_staff LIKE employees;
INSERT INTO it_staff SELECT * FROM employees WHERE dept_id = 10;
SELECT emp_id, first_name FROM it_staff;`)}
${T(['Column you skip', 'Result'], [['AUTO_INCREMENT', 'Next number'], ['Has DEFAULT', 'The default'], ['Allows NULL', 'NULL'], ['NOT NULL, no default', 'Error 1364 (strict mode, the MySQL 8 default)']])}
<p><b>LAST_INSERT_ID()</b> returns the AUTO_INCREMENT value just generated in your connection; <b>ROW_COUNT()</b> returns the rows affected by the previous statement.</p>
${B('fixed', 'The LAST_INSERT_ID example would fail', "<p>The notes inserted only <code>customer_name</code>, but email is NOT NULL with no default: ERROR 1364. Corrected:</p>")}
${RC('company_db', `INSERT INTO customers (customer_name) VALUES ('Temp Company');                      -- 1364
INSERT INTO customers (customer_name, email) VALUES ('Temp Company', 'temp@co.com'); -- works
SELECT LAST_INSERT_ID();`, 'Keeps going after the first error.')}`,
      },
      {
        h: 'Advanced INSERT: IGNORE, upsert, REPLACE',
        html: `
<p><b>Upsert</b> is a made-up word: <b>up</b>date + in<b>sert</b>. Insert the row, or update it if the key already exists. <b>IGNORE</b> = skip a row that would cause an error. <b>REPLACE</b> = throw the old row away and insert the new one.</p>
${R('company_db', `CREATE TABLE product_stock (product_id INT PRIMARY KEY, stock INT);
INSERT INTO product_stock VALUES (1, 50);
-- INSERT IGNORE: skip rows that cause errors (with a warning)
INSERT IGNORE INTO employees (emp_id, first_name) VALUES (1, 'Ravi');
SHOW WARNINGS;
-- UPSERT: insert, or update if the key already exists
INSERT INTO product_stock (product_id, stock) VALUES (1, 10) AS new_row
ON DUPLICATE KEY UPDATE stock = product_stock.stock + new_row.stock;   -- 50 becomes 60
SELECT * FROM product_stock;
-- REPLACE: delete the old row, then insert the new one
REPLACE INTO product_stock (product_id, stock) VALUES (1, 100);
SELECT * FROM product_stock;`)}
${B('fixed', 'The upsert gave an error', '<p>The notes wrote <code>stock = stock + new.stock</code>. MySQL 8 says ERROR 1052 "Column \'stock\' is ambiguous" because the table and the alias both have <code>stock</code>. Qualify it (<code>product_stock.stock</code>) and avoid the alias name <code>new</code>. ROW_COUNT() after an upsert: 1 = inserted, 2 = updated, 0 = nothing changed.</p>')}
${B('watch', 'INSERT IGNORE and REPLACE are sharper than they look', '<p>INSERT IGNORE also turns data-truncation and NULL errors into warnings, so bad data slips in silently. REPLACE is really DELETE + INSERT: it fires delete triggers and can cascade-delete child rows.</p>')}`,
      },
      {
        h: 'UPDATE',
        html: `
${C('UPDATE table_name SET column = new_value WHERE condition;', 'syntax')}
${R('company_db', `UPDATE emp_practice SET salary = 60000 WHERE emp_id = 5;                          -- one row
UPDATE emp_practice SET salary = 50000, dept_id = 30, manager_id = 4 WHERE emp_id = 5; -- many columns
UPDATE emp_practice SET manager_id = NULL WHERE emp_id = 2;                      -- set to NULL
SELECT emp_id, first_name, salary, dept_id, manager_id FROM emp_practice WHERE emp_id IN (2, 5);`)}
<p>The CASE raise: 15% below 45,000, 8% from 45,000 to below 60,000, 5% for the rest.</p>
${R('company_db', `UPDATE emp_practice
SET salary = CASE
  WHEN salary < 45000 THEN salary * 1.15
  WHEN salary < 60000 THEN salary * 1.08
  ELSE salary * 1.05
END
WHERE emp_id > 0;
SELECT first_name, salary FROM emp_practice ORDER BY emp_id LIMIT 5;`)}
${B('fixed', 'Wording mismatch', '<p>The notes said "increase every employee\'s salary by 10%" above a query with <code>WHERE dept_id = 10</code>. That raises department 10 only. Without WHERE it would change everyone.</p>')}
<p><b>Matched vs changed:</b> MySQL may say <i>Rows matched: 3 Changed: 2</i>. Three rows met the WHERE, but one already held the new value. Run this twice and watch the message:</p>
${R('company_db', `UPDATE emp_practice SET dept_id = 20 WHERE emp_id IN (2, 7, 9);`)}`,
      },
      {
        h: 'Safe update mode',
        html: `
<p>Workbench (and this site) blocks UPDATE and DELETE whose WHERE does not use a key column (primary key or indexed column) or a LIMIT. Error <b>1175</b>. It is a protection, not a bug. In MySQL its setting is called <code>SQL_SAFE_UPDATES</code>; on the mysql command line the same thing is called <code>--safe-updates</code> (nicknamed "I am a dummy" mode).</p>
${RC('company_db', `UPDATE emp_practice SET salary = 0 WHERE salary > 100000;   -- salary is not a key: 1175
UPDATE emp_practice SET salary = 60000 WHERE emp_id = 5;     -- primary key: allowed`)}
${C(`SET SQL_SAFE_UPDATES = 0;   -- turn off (practice databases only)
SET SQL_SAFE_UPDATES = 1;   -- turn on again`, 'toggle')}
${W('safe-update')}`,
      },
      {
        h: 'DELETE and soft delete',
        html: `
${R('company_db', `DELETE FROM emp_practice WHERE emp_id = 5;                 -- one row
DELETE FROM emp_practice ORDER BY salary ASC LIMIT 1;       -- the lowest-paid employee
SELECT COUNT(*) FROM emp_practice;`)}
<p><b>Soft delete</b> keeps the row and flips a flag (a yes/no column). A normal DELETE is then called a <b>hard delete</b>.</p>
${R('company_db', `ALTER TABLE emp_practice ADD COLUMN is_active BOOLEAN DEFAULT TRUE;   -- add the column first
UPDATE emp_practice SET is_active = FALSE WHERE emp_id = 7;
SELECT emp_id, first_name FROM emp_practice WHERE is_active = TRUE;    -- only active employees`)}
${B('fixed', 'Soft delete used a column that does not exist', '<p>The notes ran <code>UPDATE employees SET is_active = FALSE</code> on a table with no is_active column: ERROR 1054. Add the column with ALTER TABLE first.</p>')}
<p>Soft delete keeps history and allows recovery, but a flag is <b>not</b> a tamper-proof audit trail: anyone with UPDATE rights can flip it back.</p>
<h4>DELETE vs TRUNCATE and AUTO_INCREMENT</h4>
${R('company_db', `CREATE TABLE log_test (id INT AUTO_INCREMENT PRIMARY KEY, msg VARCHAR(20));
INSERT INTO log_test (msg) VALUES ('a'), ('b'), ('c');
DELETE FROM log_test WHERE id > 0;          -- passes safe mode (id is the key)
INSERT INTO log_test (msg) VALUES ('d');
SELECT * FROM log_test;                     -- id continues: 4
TRUNCATE TABLE log_test;
INSERT INTO log_test (msg) VALUES ('e');
SELECT * FROM log_test;                     -- id restarts: 1
DROP TABLE log_test;`)}
${B('fixed', 'DELETE FROM log_test; is blocked in Workbench', '<p>A DELETE with no WHERE gives ERROR 1175 while safe update mode is on. Either SET SQL_SAFE_UPDATES = 0; first, or write <code>WHERE id &gt; 0</code> as above.</p>')}
${T(['#', 'Golden rule', 'Why'], [['1', 'SELECT first', 'Preview the rows you will change'], ['2', 'Never forget WHERE', 'Otherwise every row changes'], ['3', 'Use a practice table', 'Do not experiment on real data'], ['4', 'Use transactions', 'ROLLBACK if it looks wrong'], ['5', 'Take backups', 'The only undo for DROP / TRUNCATE'], ['6', 'Use LIMIT', 'Cap the damage'], ['7', 'Check rows affected', 'Does it match what you expected?'], ['8', 'Keep safe update mode on', 'Blocks accidental mass changes']])}`,
      },
      {
        h: 'Transactions',
        html: `
<p>A <b>transaction</b> groups statements into one unit. Bank transfer: debit A and credit B. If only one step works, the data is wrong. This is the <b>A</b> (Atomicity) of ACID from Day 1.</p>
${B('plain', 'What the commands mean in plain English', `<ul><li><b>COMMIT</b>: to commit = to promise for good. It makes every change since START TRANSACTION permanent.</li><li><b>ROLLBACK</b>: roll back = go back. It throws away every change since START TRANSACTION.</li><li><b>SAVEPOINT</b>: a bookmark inside a transaction, so you can roll back only part of the way.</li><li><b>Autocommit</b> = automatic commit. MySQL normally saves each statement the moment it finishes. START TRANSACTION switches that off until you COMMIT or ROLLBACK.</li><li><b>TCL</b> = Transaction Control Language, the group these commands belong to.</li><li><b>Debit</b> = take money out of an account. <b>Credit</b> = put money in.</li></ul>`)}
${T(['Command', 'Purpose'], [['START TRANSACTION', 'Begin'], ['COMMIT', 'Save permanently'], ['ROLLBACK', 'Undo everything since the start'], ['SAVEPOINT name / ROLLBACK TO name', 'Partial undo (Day 9)']])}
<p>The UPDATE disaster demo, safely inside a transaction:</p>
${R('company_db', `SELECT @@autocommit;                         -- 1 = every statement saves itself
START TRANSACTION;
SET SQL_SAFE_UPDATES = 0;
UPDATE emp_practice SET salary = 0;           -- no WHERE: every salary is 0
SELECT first_name, salary FROM emp_practice LIMIT 4;
ROLLBACK;                                    -- salaries restored
SET SQL_SAFE_UPDATES = 1;
SELECT first_name, salary FROM emp_practice LIMIT 4;`)}
${W('tx-timeline')}
${B('watch', 'DDL causes an implicit commit', '<p>CREATE, ALTER, DROP and TRUNCATE commit automatically and cannot be rolled back. If you run one inside a transaction, everything before it is committed too.</p>')}
<h4>Challenge from the notes: safely delete old cancelled orders</h4>
${R('company_db', `-- 1. Preview
SELECT * FROM orders WHERE status = 'Cancelled' AND order_date < CURDATE() - INTERVAL 1 YEAR;
-- 2. Backup FIRST (CREATE TABLE ... AS SELECT is DDL: it commits, so do it before the transaction)
DROP TABLE IF EXISTS orders_cancelled_backup;
CREATE TABLE orders_cancelled_backup AS
  SELECT * FROM orders WHERE status = 'Cancelled' AND order_date < CURDATE() - INTERVAL 1 YEAR;
-- 3. Transaction
START TRANSACTION;
DELETE FROM orders WHERE order_id IN (SELECT order_id FROM orders_cancelled_backup);
SELECT ROW_COUNT();
SELECT COUNT(*) FROM orders;
-- 4. Happy? COMMIT;  Not happy? ROLLBACK;
ROLLBACK;`, 'Our only cancelled order is from October 2026, so nothing is older than a year yet. The DELETE goes through order_id (the key), which keeps safe update mode happy.')}
${T(['Code', 'Meaning', 'Solution'], [['1062', 'Duplicate entry', 'Use a new key'], ['1364', 'Required column has no default', 'Include the column'], ['1136', "Column count doesn't match value count", 'Match them'], ['1054', 'Unknown column', 'Check spelling or add the column'], ['1292', 'Incorrect date value', 'YYYY-MM-DD'], ['1366', 'Incorrect value for the type', 'Correct the type'], ['1406', 'Data too long', 'Shorten it or widen the column'], ['1451', 'Cannot delete parent row', 'Check child rows'], ['1175', 'Safe update mode', 'Key column in WHERE, or LIMIT']])}`,
      },
      {
        h: 'Cybersecurity corner: Day 3',
        html: `
${B('cyber', '"UPDATE without WHERE" is also an attack pattern', "<p>In SQL injection an attacker makes your WHERE always true (<code>' OR '1'='1</code>), turning a one-row change into a mass update or delete. \"Never forget WHERE\" is the same idea from the defender's side. The real fix is parameterised queries (Day 9) plus an account that cannot do mass damage.</p>")}
<ul><li><b>Log deletion is anti-forensics</b> (MITRE ATT&amp;CK T1070, Indicator Removal). Give app accounts no DELETE / UPDATE on log tables and ship logs to a SIEM the DBA cannot rewrite.</li><li><b>You cannot roll back a DROP.</b> Recovery depends on backups: 3-2-1 (3 copies, 2 media, 1 off-site) and tested restores. That is the ransomware lesson too.</li><li><b>Least privilege in DCL:</b> an app usually needs only SELECT, INSERT, UPDATE on specific tables, never DROP, TRUNCATE, ALTER or GRANT.</li><li><b>Transactions protect integrity.</b> A half-done transfer is a data-tampering bug; attackers try race conditions to double-spend.</li><li><b>Preview, change, verify</b> is what SOC and IT teams call change management.</li></ul>
${B('plain', 'Security words here', `<ul><li><b>SOC</b> = Security Operations Center: the team (and room) that watches alerts around the clock. <b>L1</b> analysts do the first check of each alert.</li><li><b>SIEM</b> = Security Information and Event Management: one system that collects logs from everywhere and raises alerts. Splunk, Microsoft Sentinel and Wazuh are examples.</li><li><b>MITRE ATT&amp;CK</b>: a free public catalogue of how attackers behave. ATT&amp;CK = Adversarial Tactics, Techniques and Common Knowledge. Each technique has an ID, such as <b>T1070</b> (Indicator Removal: deleting or changing logs).</li><li><b>Anti-forensics</b>: hiding the traces that investigators would use.</li><li><b>DBA</b> = Database Administrator, the person who runs the database servers.</li><li><b>Race condition</b>: two requests arrive at the same moment and the app checks and updates in the wrong order, for example spending the same balance twice.</li><li><b>Ransomware</b>: malware that encrypts your files and demands payment. Tested backups are the cure.</li></ul>`)}`,
      },
    ],
    exercises: [
      {
        id: 'd3e1', title: 'Insert two employees',
        task: "Insert two employees into <code>employees</code> using column names: emp 11 <code>Nila</code> in dept 10 earning 52000, and emp 12 <code>Omar</code> in dept 50 earning 61000. (Fill emp_id, first_name, salary, dept_id.)",
        starter: 'INSERT INTO employees (emp_id, first_name, salary, dept_id)\nVALUES \n',
        solution: "INSERT INTO employees (emp_id, first_name, salary, dept_id) VALUES (11, 'Nila', 52000, 10), (12, 'Omar', 61000, 50);",
        check: { type: 'state', verify: 'SELECT emp_id, first_name, salary, dept_id FROM employees ORDER BY emp_id;' },
        hint: 'One INSERT with two brackets of values separated by a comma.',
      },
      {
        id: 'd3e2', title: '5% raise for HR',
        task: 'Give every HR employee (dept_id 20) a 5% raise.',
        starter: 'UPDATE employees\n',
        solution: 'UPDATE employees SET salary = salary * 1.05 WHERE dept_id = 20;',
        check: { type: 'state', verify: 'SELECT emp_id, salary FROM employees ORDER BY emp_id;' },
        hint: 'dept_id is indexed (it is a foreign key), so safe update mode allows WHERE dept_id = 20. salary = salary * 1.05',
      },
      {
        id: 'd3e3', title: 'Delete the lowest-paid order',
        task: 'Delete the order with the smallest <code>amount</code> using ORDER BY and LIMIT (no hard-coded id).',
        starter: 'DELETE FROM orders\n',
        solution: 'DELETE FROM orders ORDER BY amount ASC LIMIT 1;',
        check: { type: 'state', verify: 'SELECT order_id FROM orders ORDER BY order_id;' },
        mustUse: [['LIMIT', 'Use LIMIT 1 so only one row can go.'], ['ORDER\\s+BY', 'Sort by amount first.']],
        hint: 'DELETE FROM t ORDER BY col ASC LIMIT 1;',
      },
      {
        id: 'd3e4', title: 'Upsert stock',
        task: 'The table <code>product_stock</code> has product 1 with 50 units. In <b>one</b> statement, add 10 units to product 1 (it exists) using ON DUPLICATE KEY UPDATE. Then, in a second statement, do the same for product 2 with 30 units (it is new).',
        setup: 'CREATE TABLE product_stock (product_id INT PRIMARY KEY, stock INT); INSERT INTO product_stock VALUES (1, 50);',
        starter: 'INSERT INTO product_stock (product_id, stock) VALUES (1, 10) AS new_row\nON DUPLICATE KEY UPDATE \n',
        solution: 'INSERT INTO product_stock (product_id, stock) VALUES (1, 10) AS new_row\nON DUPLICATE KEY UPDATE stock = product_stock.stock + new_row.stock;\nINSERT INTO product_stock (product_id, stock) VALUES (2, 30) AS new_row\nON DUPLICATE KEY UPDATE stock = product_stock.stock + new_row.stock;',
        check: { type: 'state', verify: 'SELECT * FROM product_stock ORDER BY product_id;' },
        mustUse: [['ON\\s+DUPLICATE\\s+KEY', 'Use ON DUPLICATE KEY UPDATE.']],
        hint: 'stock = product_stock.stock + new_row.stock (qualify the table column to avoid error 1052).',
      },
      {
        id: 'd3e5', title: 'Undo a mistake',
        task: 'Inside a transaction, delete <b>all</b> orders, check the count, then undo it. The orders table must end up unchanged.',
        starter: 'START TRANSACTION;\n\n',
        solution: 'START TRANSACTION;\nDELETE FROM orders WHERE order_id > 0;\nSELECT COUNT(*) FROM orders;\nROLLBACK;',
        check: { type: 'state', verify: 'SELECT COUNT(*) FROM orders;' },
        mustUse: [['DELETE', 'You need a DELETE inside the transaction.'], ['ROLLBACK', 'Finish with ROLLBACK.']],
        hint: 'DELETE FROM orders WHERE order_id > 0; passes safe update mode. Then ROLLBACK;',
      },
    ],
    quiz: [
      { q: 'What does "Rows matched: 3 Changed: 2" mean?', opts: ['One update failed', 'Three rows met the WHERE, one already had the new value', 'Two rows were deleted', 'A warning was raised'], a: 1, why: 'MySQL does not rewrite a value that is already the same.' },
      { q: 'Why can TRUNCATE not be rolled back?', opts: ['It is too fast', 'It is DDL, which causes an implicit commit', 'It needs a WHERE', 'InnoDB does not support it'], a: 1, why: 'All DDL commits automatically.' },
      { q: 'Error 1175 appears. What is it?', opts: ['Duplicate entry', 'Safe update mode blocked an UPDATE/DELETE without a key in WHERE', 'Deadlock', 'Unknown column'], a: 1, why: 'Use a key column in WHERE, or a LIMIT.' },
      { q: 'What is the weakness of soft delete?', opts: ['It deletes too much', 'The flag can be changed back, so it is not a tamper-proof audit trail', 'It cannot be queried', 'It resets AUTO_INCREMENT'], a: 1, why: 'Real audit trails go to an append-only system such as a SIEM.' },
      { q: 'Why does REPLACE INTO need caution?', opts: ['It is slow', 'It deletes the old row then inserts, firing delete triggers and cascades', 'It ignores primary keys', 'It cannot insert new rows'], a: 1, why: 'ROW_COUNT shows 2 for a replaced row: one delete plus one insert.' },
      { q: 'With AUTOCOMMIT on and no START TRANSACTION, you run UPDATE without WHERE. Can ROLLBACK save you?', opts: ['Yes', 'No, it was already committed', 'Only within 5 minutes', 'Only for InnoDB'], a: 1, why: 'Each statement commits itself when autocommit is on.' },
      { q: 'An attacker uses MITRE T1070 after a break-in. What are they doing?', opts: ['Brute forcing passwords', 'Deleting or editing logs to hide', 'Scanning ports', 'Phishing'], a: 1, why: 'Indicator Removal. Defence: append-only remote logs, no DELETE rights on log tables.' },
    ],
  });
})();
