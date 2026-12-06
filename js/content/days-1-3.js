/* QueryCraft lessons (one source file per day, joined). */
/* Day 1: what a database is, the big words, and your first commands. */
(function () {
  const { R, RC, C, B, T, W, K, D, G, Wd, L, X, Q, M, S, RS } = QC.h;

  QC.day({
    n: 1,
    id: 'basics',
    db: 'company_db',
    title: 'Database basics and your first commands',
    short: 'Basics',
    mins: 50,
    goals: ['Say what a database, a table, a row and a column are', 'Explain what each letter of RDBMS, ACID and SQL stands for', 'Name the 5 groups of SQL commands', 'Create, open and delete a database', 'Look inside a table with SHOW TABLES, DESCRIBE and SELECT *'],
    words: ['Database', 'Table', 'Row', 'Column', 'Primary key', 'Foreign key', 'RDBMS', 'ACID', 'SQL'],
    sections: [
      {
        h: 'Data, information and databases',
        html: `
${B('note', 'How to study with this site', S([
  'Read one part at a time. Each part explains <b>one idea</b>, shows the smallest example, then lets you run it.',
  'Press <b>Run</b> on every code box. The answer appears right under it. Change the code and run it again: that is how you learn.',
  'Tap a word with a <span class="term demo">dotted underline</span> to see what it means.',
  'Boxes called <b>Go deeper (optional)</b> hold extra detail. Skip them on your first read. Nothing later depends on them.',
  'You cannot break anything. A <b>Reset</b> button puts the practice data back the way it was.',
]))}
${Wd([['Data', 'Raw facts: numbers, names, dates. On their own they mean very little.'], ['Information', 'Data that is organised so it means something.'], ['Database', 'An organised collection of data that is easy to find, change and protect.']])}
${T(['Data (raw facts)', 'Information (facts with meaning)'], [['101, Ravi, 45000', 'Employee 101 is Ravi, and he earns ₹45,000 a month'], ['28, 31, 35', 'The temperature in Coimbatore on 3 days, in °C']])}
${B('story', 'A cupboard with labelled drawers', '<p>Think of a database as a big cupboard. Each drawer holds one kind of thing (employees in one, departments in another) and has a label, so you always know where to look and nothing gets lost.</p>')}
<h4>Why not just use Excel or text files?</h4>
<p>Files are fine for a small list. They start to hurt when the data grows and many people use it at the same time:</p>
${T(['Problem with files', 'How a database solves it'], [['The same data is copied into many files', 'Each fact is stored once, in one place'], ['Copies go out of date and disagree', 'Change it once and everyone sees the change'], ['Searching a huge file is slow', 'It finds the right rows fast, even among millions'], ['Anyone who opens the file can change it', 'Users, passwords and permissions'], ['Two people editing at once can damage the file', 'Many users can work at the same time safely'], ['No backup plan', 'Built-in backup, undo and recovery']])}
${B('cyber', 'Data vs information in a SOC', '<p>A <b>SOC</b> (Security Operations Center) is the team that watches security alerts. One log line is <i>data</i>. An alert that says "6 failed logins from one IP address in 11 seconds" is <i>information</i>. Turning one into the other is the SOC analyst\'s job, and SQL is one of the tools.</p>')}
${Q('Is "28, 31, 35" data or information?', 'Data. Nobody knows what the numbers mean. "The temperature in Coimbatore on 3 days: 28 °C, 31 °C, 35 °C" is information.')}
${M('Data = raw facts. Information = facts with meaning. A database = an organised home for data.')}`,
      },
      {
        h: 'Tables, rows, columns and keys',
        html: `
<p>Inside a database, data lives in <b>tables</b>. A table looks like a sheet in Excel. Here are 4 of the 10 employees of this site's practice company:</p>
${T(['emp_id', 'first_name', 'last_name', 'salary', 'dept_id'], [['1', 'Asha', 'Kumar', '55000', '10'], ['2', 'Ravi', 'Menon', '48000', '20'], ['3', 'Meena', 'Iyer', '62000', '10'], ['4', 'Karthik', 'Raj', '72000', '30']])}
${Wd([['Table', 'The whole grid. This one is called <code>employees</code>.'], ['Row', 'One line across: everything about one employee. Asha\'s line is one row. Also called a <i>record</i>.'], ['Column', 'One heading down: one kind of information. <code>salary</code> is a column. Also called a <i>field</i>.'], ['Cell (value)', 'One box, where a row meets a column. Asha\'s salary cell holds 55000.']])}
<h4>Primary key: the ID of each row</h4>
<p>Two employees could have the same name. So every table needs one column whose value is <b>never repeated</b> and <b>never empty</b>. That column is the <b>primary key</b> (PK for short). In <code>employees</code> it is <code>emp_id</code>.</p>
${B('story', 'Your roll number in class', '<p>Two students can both be called Priya, but they never share a roll number. The roll number is the class register\'s primary key. "Primary" just means main: it is the main way to point at one row.</p>')}
<h4>Foreign key: a link to another table</h4>
<p>Look at Asha's <code>dept_id</code>: it is 10. What is 10? The answer is in a second table, <code>departments</code>:</p>
${T(['dept_id', 'dept_name', 'location'], [['10', 'IT', 'Coimbatore'], ['20', 'HR', 'Chennai'], ['30', 'Finance', 'Bengaluru']])}
<p>Department 10 is IT, in Coimbatore. So <code>employees.dept_id</code> <b>points to</b> the primary key of another table. A column like that is a <b>foreign key</b> (FK for short). "Foreign" means "from somewhere else": its values belong to the <code>departments</code> table.</p>
<p>Why not just write "IT, Coimbatore" in every employee's row? Because then the same words would be copied many times, and if IT moved to Chennai you would have to fix every copy. With the link, the department's details are stored <b>once</b>. Keeping the same fact in many places is called <b>redundancy</b>; splitting data into linked tables so that each fact is stored once is called <b>normalisation</b>.</p>
${W('schema-map', { db: 'company_db' })}
${X('Exam words for the same things', `${T(['Everyday word', 'Exam / textbook word', 'Meaning'], [['Table', 'Relation', 'One collection of related data'], ['Row', 'Record, tuple', 'One complete entry'], ['Column', 'Field, attribute', 'One kind of information'], ['Number of columns', 'Degree', 'employees has degree 8'], ['Number of rows', 'Cardinality', 'employees has cardinality 10']])}
<p><b>Tuple</b> is the maths word for an ordered list of values, so a row. <b>Attribute</b> means a property, so a column.</p>
<p>"Cardinality" has a second meaning. In an <b>ER diagram</b> (Entity Relationship diagram: a drawing of the tables and how they connect) it means the type of link: 1:1 (one-to-one), 1:N (one-to-many: one department has many employees) or M:N (many-to-many: students and courses). Exams use both meanings.</p>`)}
${Q('In the <code>employees</code> table, which column is the primary key, and which column is a foreign key?', '<code>emp_id</code> is the primary key: every employee has a different one. <code>dept_id</code> is a foreign key: it points to <code>departments.dept_id</code>.')}
${M('Table = the grid. Row = one record. Column = one kind of information. Primary key = the unique ID of a row. Foreign key = a column that points to another table\'s primary key.')}`,
      },
      {
        h: 'DBMS and RDBMS: the software',
        html: `
<p>You never open a database file and edit it by hand. A program does that for you. It stores the data, checks the rules, decides who may see what, and answers your questions. That program is called a <b>DBMS</b>. The one this site teaches, MySQL, is an <b>RDBMS</b>. First, what do the letters mean?</p>
${D('RDBMS', 'Relational Database Management System', [['R', 'Relational', 'Data is kept in tables, and the tables are linked to each other'], ['D', 'Data', 'The facts: names, salaries, log lines'], ['B', 'Base', 'Data + base = database: one organised home for the data'], ['M', 'Management', 'Storing, checking, protecting and finding the data'], ['S', 'System', 'The software (program) that does all of that']], `
<p><b>Why "Relational"?</b> In maths, a table of rows is called a <i>relation</i>. Edgar F. Codd at IBM used that word in 1970 when he invented this way of storing data, so "relational" literally means <b>built from tables</b>. And in daily work you <i>relate</i> tables to each other with keys, like <code>employees.dept_id</code> pointing to <code>departments.dept_id</code>.</p>
<p><b>Take away the R</b> and you get <b>DBMS</b>, Database Management System: any software that manages data, even if it does not use tables.</p>`)}
${T(['Word', 'What it is', 'Library picture', 'On this site'], [['Data', 'The raw facts', 'The words printed in the books', "55000, 'Asha'"], ['Database', 'An organised collection of data', 'The library: books on labelled shelves', 'company_db'], ['DBMS / RDBMS', 'The software that runs databases', 'The librarian, plus the rules for borrowing', 'MySQL']])}
${B('exam', 'MySQL is not a database', '<p>Interviewers love this one. <b>MySQL is an RDBMS</b> (the software). <b>company_db is a database</b> (the data it manages). One MySQL server can hold many databases.</p>')}
${T(['Point', 'DBMS (any kind)', 'RDBMS (relational)'], [['How data is stored', 'Files, trees or other formats', 'Tables of rows and columns'], ['Links between data', 'Usually none', 'Primary keys and foreign keys'], ['Copies of the same fact', 'More', 'Fewer: each fact is stored once'], ['Many users at once', 'Limited', 'Fully supported'], ['Security', 'Basic', 'Users, passwords and permissions'], ['Examples', 'A file system, an old "family tree" (hierarchical) database', 'MySQL, PostgreSQL, Oracle, SQL Server, MariaDB']])}
${B('exam', 'Giving a DBMS example', '<p>If an exam asks for a DBMS that is <i>not</i> relational, give a file system or a hierarchical database (data stored like a family tree, parent above child). MS Access is better called a small desktop RDBMS, because it has tables and relationships.</p>')}
${Q('What does the R in RDBMS stand for, and what does it mean?', '<b>Relational.</b> The data is kept in tables (relations), and the tables are linked to each other with keys.')}
${M('MySQL = an RDBMS, the software. company_db = a database, the data. RDBMS = Relational Database Management System.')}`,
      },
      {
        h: 'ACID: four promises a database keeps',
        html: `
<p>ACID has nothing to do with chemistry here. It is made from the first letters of four promises an RDBMS keeps every time it changes data. It is the most asked interview question of Day 1. One word first:</p>
${B('plain', 'What is a transaction?', '<p>A <b>transaction</b> is a group of SQL steps that belong together as <b>one piece of work</b>. Sending ₹500 from Anu to Ravi is two steps: take ₹500 from Anu, then give ₹500 to Ravi. Together they are one transaction. You will run one yourself on Day 3.</p>')}
${D('ACID', 'Atomicity, Consistency, Isolation, Durability', [['A', 'Atomicity', 'All the steps happen, or none of them do'], ['C', 'Consistency', 'Every rule is still true afterwards'], ['I', 'Isolation', 'Two users working at the same moment do not mix up each other\'s work'], ['D', 'Durability', 'Once saved, it stays saved, even after a crash']], '<p>The name was made up in 1983 by Theo Härder and Andreas Reuter. Each card below follows the same transfer of ₹500 from Anu, who has ₹1,000, to Ravi.</p>')}
${G([
  ['A', 'Atomicity', `<dl><dt>The word</dt><dd>From <i>atom</i>, Greek for "cannot be cut". The transaction is one piece that cannot be split.</dd><dt>In plain words</dt><dd>All the steps happen, or none of them do. Never half.</dd><dt>Bank example</dt><dd>The power fails after ₹500 leaves Anu but before it reaches Ravi. When the server restarts, it cancels the half-done transfer, so Anu still has ₹1,000.</dd><dt>Without it</dt><dd>₹500 simply vanishes.</dd></dl>`],
  ['C', 'Consistency', `<dl><dt>The word</dt><dd><i>Consistent</i> = always following the same rules.</dd><dt>In plain words</dt><dd>A transaction takes the data from one correct state to another correct state. Every rule you set is still true at the end.</dd><dt>Bank example</dt><dd>The bank has a rule: "a balance can never go below zero". So Anu cannot send ₹1,500 when she has ₹1,000: the database refuses the whole transfer. And the total money before = the total money after.</dd><dt>Without it</dt><dd>Negative balances, or an order for a customer who does not exist.</dd></dl>`],
  ['I', 'Isolation', `<dl><dt>The word</dt><dd><i>Isolated</i> = kept apart.</dd><dt>In plain words</dt><dd>Transactions running at the same moment do not see each other's half-finished work. The result is the same as if they had run one after the other.</dd><dt>Bank example</dt><dd>Anu takes ₹800 from an ATM while an ₹800 bill payment runs on the same ₹1,000 account in the same second. The second one waits, sees only ₹200 left, and is refused.</dd><dt>Without it</dt><dd>Both read ₹1,000, both succeed, and ₹1,600 leaves an account that only had ₹1,000.</dd></dl>`],
  ['D', 'Durability', `<dl><dt>The word</dt><dd><i>Durable</i> = long-lasting.</dd><dt>In plain words</dt><dd>Once the database says "saved", the change is permanent. A crash, a power cut or a restart cannot undo it.</dd><dt>Bank example</dt><dd>Ravi gets the SMS "₹500 credited". One second later the bank's server crashes. After the restart his ₹500 is still there.</dd><dt>Without it</dt><dd>Customers are told "done", and then the money is gone.</dd></dl>`],
])}
${B('trick', 'Remember ACID', '<p><b>A</b>ll-or-nothing, <b>C</b>orrect rules, <b>I</b>ndependent users, <b>D</b>on\'t lose it.</p>')}
${X('How MySQL keeps each promise', `<p>These belong to <b>InnoDB</b>, MySQL's default storage engine (the part of MySQL that writes rows to disk).</p>
${T(['Promise', 'How InnoDB keeps it'], [['Atomicity', 'An <b>undo log</b>: a note of the old values. If the transaction fails or you cancel it, InnoDB uses the note to put everything back.'], ['Consistency', '<b>Constraints</b>: rules on columns, such as "never empty" or "must be above 0", checked on every change. You will write them on Day 2.'], ['Isolation', '<b>Locks</b> (a row being changed is held until the work is finished) and <b>MVCC</b>, Multi-Version Concurrency Control: every reader sees a consistent snapshot of the data. The default isolation level is called REPEATABLE READ.'], ['Durability', 'A <b>redo log</b> on disk. The change is written there when you save, and after a crash InnoDB replays it.']])}
<p>You will run this same transfer yourself, including a crash in the middle, on Day 9.</p>`)}
${Q('Ravi gets an SMS that ₹500 arrived. A second later the server crashes. After the restart the ₹500 is still there. Which letter of ACID is that?', '<b>D, Durability</b>: once saved, it stays saved.')}
${M('A = all or nothing. C = the rules stay true. I = users do not disturb each other. D = saved means saved.')}`,
      },
      {
        h: 'What is SQL? The 5 command groups',
        html: `
<p><b>SQL</b> is the language you use to talk to a relational database. You can say it "S-Q-L" or "sequel"; both are correct.</p>
${D('SQL', 'Structured Query Language', [['S', 'Structured', 'A fixed grammar: keywords in a set order'], ['Q', 'Query', 'A question you ask the data, like "who earns over 50,000?"'], ['L', 'Language', 'Words and rules that both you and the database understand']], '<p>Donald Chamberlin and Raymond Boyce designed it at IBM in the early 1970s and called it <b>SEQUEL</b> (Structured English Query Language). The name was later shortened, which is why many people still say "sequel".</p>')}
<p>SQL is <b>declarative</b>: you say <b>what</b> you want, and the database works out <b>how</b> to get it. It is like ordering "one masala dosa" at a restaurant instead of handing the cook a recipe.</p>
<ul><li>Keywords are not case sensitive: ${K('select')} works the same as ${K('SELECT')}. The habit is to write keywords in CAPITALS so they stand out.</li><li>Every command ends with a semicolon ${K(';')}.</li></ul>
<h4>The 5 groups of commands</h4>
<p>SQL commands are sorted into five groups by the job they do. Every group name ends in L for Language.</p>
${T(['Group', 'Full form', 'Its job', 'Commands'], [['DDL', 'Data Definition Language', 'Build or change the structure (databases, tables)', 'CREATE, ALTER, DROP, TRUNCATE, RENAME'], ['DML', 'Data Manipulation Language', 'Change the rows inside tables', 'INSERT, UPDATE, DELETE'], ['DQL', 'Data Query Language', 'Read data', 'SELECT'], ['DCL', 'Data Control Language', 'Decide who may do what', 'GRANT, REVOKE'], ['TCL', 'Transaction Control Language', 'Save or undo a group of changes', 'START TRANSACTION, COMMIT, ROLLBACK, SAVEPOINT']])}
${B('plain', 'The words inside the five names', `<ul><li><b>Definition</b> (DDL): describing the <i>shape</i> of the data: which tables, which columns.</li><li><b>Manipulation</b> (DML): handling and changing the <i>contents</i>, the rows.</li><li><b>Query</b> (DQL): asking a question and reading the answer.</li><li><b>Control</b> (DCL): deciding <i>who</i> may do what.</li><li><b>Transaction Control</b> (TCL): saving or undoing a group of changes that belong together.</li></ul>`)}
${B('trick', 'One house, five jobs', '<p>DDL builds the house, DML moves the furniture, DQL looks at the furniture, DCL hands out the keys, TCL saves or undoes your changes.</p>')}
<p>Today you only need the five names. You will use the commands step by step: CREATE and DROP today and on Day 2, INSERT, UPDATE, DELETE, COMMIT and ROLLBACK on Day 3, SELECT in depth from Day 4, GRANT on Day 8.</p>
${B('exam', 'Where does SELECT belong?', '<p>Some books put SELECT under DML instead of DQL. Exams follow their own textbook, so mention both views.</p>')}
${W('sql-sorter')}
${X('SQL standards and dialects', `<p>SQL became an official standard in 1986 (ANSI, the American National Standards Institute) and 1987 (ISO, the International Organization for Standardization). Each product still adds its own flavour, called a <b>dialect</b>:</p>
<ul><li><b>MySQL</b>: what this site teaches (MySQL 8).</li><li><b>T-SQL</b> (Transact-SQL): Microsoft SQL Server.</li><li><b>PL/SQL</b> (Procedural Language/SQL): Oracle.</li></ul><p>The basics (SELECT, INSERT, UPDATE, DELETE, CREATE TABLE) are the same everywhere.</p>`)}
${Q('Which group does SELECT belong to? And GRANT?', 'SELECT is <b>DQL</b>, Data Query Language (some books say DML). GRANT is <b>DCL</b>, Data Control Language, because it decides who may do what.')}
${M('DDL shapes, DML changes rows, DQL reads, DCL controls access, TCL saves or undoes.')}`,
      },
      {
        h: 'Your first commands',
        html: `
<p>Three things to know before you run anything:</p>
${S(['Every command ends with a semicolon <code>;</code>. It tells MySQL "this command is finished".', 'Text after <code>--</code> (two dashes and a space) is a <b>comment</b>: a note for you. MySQL skips it.', '<code>SELECT</code> means "show me". A word followed by brackets, like <code>NOW()</code>, is a <b>function</b>: a ready-made helper that hands back an answer.'])}
<p>Now press <b>Run</b>:</p>
${R('company_db', `SELECT VERSION();   -- which MySQL version is this?
SELECT NOW();       -- the date and time right now
SHOW DATABASES;     -- list the databases on this server`)}
${B('see', '', '<p>Three small results. <code>VERSION()</code> shows 8.0.36: this site behaves like MySQL 8. <code>NOW()</code> shows the date and time. <code>SHOW DATABASES</code> lists <code>company_db</code> (and other practice databases of this site), plus four that belong to MySQL itself: <code>information_schema</code>, <code>mysql</code>, <code>performance_schema</code> and <code>sys</code>. Never change those four.</p>')}
<h4>Make your own database</h4>
${R('company_db', `CREATE DATABASE practice_db;`)}
${L([['CREATE DATABASE', 'Make a new, empty database.'], ['practice_db', 'The name you choose for it.'], [';', 'The end of the command.']])}
${B('see', '', '<p><code>Query OK, 1 row affected</code>. That means it worked.</p>')}
<p>Now press <b>Run</b> on the same box a second time. MySQL answers with an error:</p>
${C(`ERROR 1007 (HY000): Can't create database 'practice_db'; database exists`, 'error')}
<p>Two databases cannot have the same name. Reading errors is a skill worth learning early: the <b>number</b> (1007) tells you the kind of problem, and the <b>text</b> tells you which thing caused it. To say "create it only if it is not there yet", add <code>IF NOT EXISTS</code>:</p>
${R('company_db', `CREATE DATABASE IF NOT EXISTS practice_db;`)}
${B('see', '', '<p><code>Query OK ... 1 warning</code>. A <b>warning</b> is only a note ("it already exists"), not an error. Nothing failed.</p>')}
<h4>Open it and look inside</h4>
${R('company_db', `USE practice_db;
SELECT DATABASE();
SHOW TABLES;`)}
${L([['USE practice_db;', 'Open this database. The next commands work inside it, like opening a folder.'], ['SELECT DATABASE();', 'Which database is open right now?'], ['SHOW TABLES;', 'List the tables inside the open database.']])}
${B('see', '', '<p><code>practice_db</code>, then <code>Empty set</code>: a new database has no tables yet. You will build tables on Day 2.</p>')}
<h4>Delete a database</h4>
${R('company_db', `CREATE DATABASE temp_db;
DROP DATABASE temp_db;`)}
${L([['CREATE DATABASE temp_db;', 'Make a throwaway database to practise on.'], ['DROP DATABASE temp_db;', 'Delete it, together with everything inside it.']])}
<p>Like CREATE, DROP has a polite version: <code>DROP DATABASE IF EXISTS temp_db;</code> gives only a warning if the database is already gone.</p>
${B('watch', 'DROP DATABASE has no undo', '<p>It deletes every table inside, instantly, with no "Are you sure?". On a real server the only way back is a backup. Practise only on throwaway databases.</p>')}
<h4>Comments: messages to yourself inside your code</h4>
${R('company_db', `-- a comment: two dashes and a space
# another comment, one line
/* this comment can
   cover many lines */
SELECT NOW();`)}
<p>MySQL skips the comments and runs only <code>SELECT NOW();</code>. Use comments to explain to yourself why you wrote something.</p>
<h4>Naming rules</h4>
<ul><li>Use letters, digits and the underscore <code>_</code>. No spaces.</li><li>Use lowercase words joined by underscores: <code>company_db</code>, <code>order_items</code>.</li><li>Do not use SQL keywords as names, like <code>select</code>, <code>order</code> or <code>group</code>.</li><li>On Linux, database and table names are case sensitive; on Windows they are not. Lowercase keeps you safe everywhere.</li></ul>
<h4>Reading errors</h4>
<p>This box has two mistakes on purpose: a spelling mistake in SELECT, and a database name that does not exist. It keeps going after the first error, so you see both:</p>
${RC('company_db', `SELEC NOW();
USE practise_db;`)}
${T(['Error', 'What it means', 'What to do'], [['1064', 'Syntax error: MySQL could not understand the command', 'Look at the words right after "near" in the message: the mistake is there or just before it'], ['1049', 'Unknown database', 'Check the spelling with SHOW DATABASES;'], ['1007', 'The database already exists', 'Use another name, or IF NOT EXISTS'], ['1046', 'No database selected', 'Open one first with USE name;']])}
${X('Character sets and collation', `<p>When you create a database on a real server you will often see this:</p>
${C(`CREATE DATABASE practice_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;`, 'real MySQL')}
<ul><li><b>Character set</b>: how text is stored as bytes. <b>utf8mb4</b> = UTF-8 (Unicode Transformation Format, 8-bit), the standard way to store text in every language, with up to <b>4</b> bytes per character (<b>mb4</b> = multi-byte 4). It stores Tamil, Hindi, English and emoji. MySQL's older <code>utf8</code> stops at 3 bytes, so avoid it.</li><li><b>Collation</b>: the rules for comparing and sorting text. Is 'a' equal to 'A'? Does 'é' sort with 'e'?</li><li>In <b>utf8mb4_0900_ai_ci</b>: <b>0900</b> = the Unicode 9.0 sorting rules, <b>ai</b> = accent-insensitive ('é' = 'e'), <b>ci</b> = case-insensitive ('A' = 'a'). It is MySQL 8's default. You will also see <code>utf8mb4_unicode_ci</code>, an older choice that also works.</li></ul>`)}
${Q('You run <code>CREATE DATABASE shop;</code> twice. What happens the second time, and how can you avoid it?', 'ERROR 1007: the database exists. Write <code>CREATE DATABASE IF NOT EXISTS shop;</code> to get only a warning.')}
${M('CREATE DATABASE makes it. USE opens it. SHOW TABLES lists what is inside. DROP DATABASE deletes it forever.')}`,
      },
      {
        h: 'Look inside company_db',
        html: `
<p>Days 1 to 3 use <b>company_db</b>, a small made-up company that is already loaded for you. It has 4 tables: <code>departments</code>, <code>employees</code>, <code>customers</code> and <code>orders</code>. Let us explore it in three steps.</p>
<h4>Step 1: which tables are there?</h4>
${R('company_db', `USE company_db;
SHOW TABLES;`)}
${B('see', '', '<p>The four table names. (If you made extra tables while practising, they show up here too.)</p>')}
<h4>Step 2: what does one table look like inside?</h4>
<p><b>DESCRIBE</b> shows the design of a table: its columns, not its rows.</p>
${R('company_db', `DESCRIBE employees;`)}
${T(['Result column', 'What it tells you'], [['Field', 'The column name, such as <code>first_name</code>'], ['Type', 'The kind of data the column holds. <code>int</code> = a whole number, <code>varchar(50)</code> = text up to 50 characters, <code>date</code> = a date, <code>decimal(10,2)</code> = an exact number with 2 decimal places. Day 2 explains types.'], ['Null', '<b>YES</b> = this cell may be left empty. <b>NO</b> = a value is required.'], ['Key', '<b>PRI</b> = primary key. <b>MUL</b> = a foreign key or other column where values may repeat. <b>UNI</b> = unique: no two rows may share a value.'], ['Default', 'The value MySQL uses when you do not give one'], ['Extra', 'Special behaviour, such as <code>auto_increment</code>: MySQL numbers new rows for you']])}
<h4>Step 3: show the rows</h4>
${R('company_db', `SELECT * FROM departments;`)}
${L([['SELECT', 'Show me...'], ['*', '...every column. The star means "all".'], ['FROM departments', '...from this table.'], [';', 'The end of the command.']])}
<p>This is the only form of SELECT you need until Day 4. On Day 4 you will learn to choose columns, filter rows and sort them. Now look at the employees:</p>
${R('company_db', `SELECT * FROM employees;`)}
${B('see', '', '<p>10 rows, one per employee. Vikram (emp_id 10) shows <code>NULL</code> in the email column. <b>NULL</b> means "no value here". Day 2 explains it.</p>')}
${X('Build company_db on your own MySQL', `<p>On your own computer, save the script from the <a href="#/datasets">Data sets</a> page as <code>company_db.sql</code> and run it (in Workbench: File, Open SQL Script, then the lightning bolt). It starts like this. You will learn every line of it on Day 2; for now just know that it builds the tables and fills them.</p>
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
  ...
);`, 'company_db.sql (start)')}`)}
${Q('How many columns does <code>employees</code> have, and which one is the primary key?', '8 columns (DESCRIBE shows 8 rows, one per column). The primary key is <code>emp_id</code>: its Key says PRI.')}
${M('SHOW TABLES lists the tables. DESCRIBE shows a table\'s columns. SELECT * FROM shows its rows.')}`,
      },
      {
        h: 'Install MySQL on your own computer (optional)',
        html: `
<p>You do <b>not</b> need this to follow the lessons: everything runs inside your browser. Install MySQL when you are ready to practise on a real server too. The same commands work there.</p>
<h4>Windows</h4>
<ol><li>Download <b>MySQL Installer for Windows</b> (the larger offline installer is easier on slow internet).</li><li>Choose <b>Custom</b>, select <b>MySQL Server 8.x</b> and <b>MySQL Workbench</b>, then Execute.</li><li>Config: Development Computer, port <b>3306</b>, Strong Password Encryption.</li><li>Set a <b>root password and write it down</b>. Forgetting it is the number one learner problem.</li><li>Keep "Start MySQL Server at System Startup" ticked.</li></ol>
<p>Check in Command Prompt with ${K('mysql --version')}. If it says "not recognized", add ${K('C:\\Program Files\\MySQL\\MySQL Server 8.x\\bin')} to PATH and open a new window.</p>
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
<p>In Workbench: click <b>+</b> next to MySQL Connections, host ${K('127.0.0.1')}, port ${K('3306')}, user ${K('root')}, then Test Connection. Ctrl + Enter runs the current command; the lightning bolt runs everything.</p>
${B('plain', 'Words used in these steps', `<ul><li><b>Workbench</b>: MySQL's free program with windows and buttons (a GUI, Graphical User Interface) for writing queries and seeing results in a grid.</li><li><b>Command line</b> (CLI, Command-Line Interface): typing commands as text, like <code>mysql -u root -p</code>.</li><li><b>Port 3306</b>: a numbered "door" on the computer. The MySQL server waits for connections at door 3306.</li><li><b>root</b>: the all-powerful admin account, in MySQL and in Linux.</li><li><b>PATH</b>: the list of folders Windows searches when you type a program's name.</li><li><b>WSL</b> (Windows Subsystem for Linux): runs a real Ubuntu inside Windows.</li><li><b>sudo</b> ("superuser do"): run one command as the administrator. <b>apt</b> (Advanced Package Tool): Ubuntu's app installer. <b>systemctl</b>: starts, stops and checks background services.</li><li><b>127.0.0.1</b>, also called <b>localhost</b>: "this same computer".</li></ul>`)}
${T(['Error on a real server', 'Meaning', 'Fix'], [['1045 Access denied', 'Wrong user name or password', 'Type it again, or reset the password'], ["2003 Can't connect", 'The server is not running, or the port is wrong', 'Start the MySQL service (Windows: services.msc; Ubuntu: sudo systemctl start mysql)']])}
${B('lab', 'What runs on this site', '<p>This site has a real SQL engine running inside your browser (SQLite, made to run in the browser with WebAssembly), with a layer on top that makes it answer like MySQL: the same error numbers, safe update mode, procedures, triggers and more. A few small things differ from a real server; the lessons say when.</p>')}
${X('How MySQL works inside', `<p>When you press Run on a real server, your query travels down through layers, and the result comes back up. Press the button to follow it:</p>
${W('mysql-layers')}
<p>The bottom layer, the <b>storage engine</b>, is the part that writes rows to disk. You can choose one per table:</p>
${T(['Engine', 'Can undo changes (transactions)', 'Foreign keys', 'Use'], [['InnoDB (default)', 'Yes', 'Yes', 'Almost everything'], ['MyISAM', 'No', 'No', 'Old, read-heavy tables'], ['MEMORY', 'No', 'No', 'Temporary fast tables in RAM (fast memory that is wiped when the power goes off)']])}
<ul><li><b>Server</b>: the running MySQL program, called <code>mysqld</code> (the final <b>d</b> stands for <i>daemon</i>, a program that runs quietly in the background). <b>Client</b>: any tool that connects to it, such as Workbench, the mysql command line, Python or PHP.</li><li><b>Schema</b>: in MySQL, "schema" and "database" mean the same thing.</li><li>The name <b>MySQL</b>: "My" is the name of co-founder Michael "Monty" Widenius's daughter. It was first released in 1995; Oracle owns it today. <b>MariaDB</b>, a free copy of MySQL that went its own way (a <b>fork</b>), is named after his younger daughter, Maria.</li><li><b>InnoDB</b> is named after Innobase, the Finnish company that built it. <b>MyISAM</b> = "My" + ISAM (Indexed Sequential Access Method, an older IBM way of storing files).</li></ul>`)}
${M('Not needed for this site. On a real server: port 3306, user root, and write the root password down.')}`,
      },
      {
        h: 'Cybersecurity corner: Day 1',
        html: `
<p>Security work has three goals, called the <b>CIA triad</b>. It has nothing to do with the spy agency: <i>triad</i> just means a group of three.</p>
${D('CIA', 'Confidentiality, Integrity, Availability', [['C', 'Confidentiality', 'Only the right people can read the data. In SQL: users, passwords and GRANT (DCL)'], ['I', 'Integrity', 'The data stays correct and nobody tampers with it. In SQL: keys, rules and ACID'], ['A', 'Availability', 'The data is there when it is needed. In SQL: durability, backups and recovery']])}
${B('cyber', 'Hardening a new MySQL server', `<p><b>Hardening</b> = closing weak spots before an attacker finds them. These are the first things a security check of a database server looks at:</p><ul><li>Run <code>mysql_secure_installation</code>: it sets a strong root password, removes anonymous users and removes the test database.</li><li>Never open port 3306 to the internet. Attackers constantly scan for database ports: 3306 MySQL, 5432 PostgreSQL, 1433 SQL Server, 27017 MongoDB.</li><li>Apps must never connect as <code>root</code>. Give each app its own account with only the rights it needs. This idea is called <b>least privilege</b>.</li></ul>`)}
${B('cyber', 'One catalogue, two sides', '<p>MySQL keeps a read-only catalogue of every table and column, called <code>information_schema</code>. Defenders search it for sensitive columns such as passwords. Attackers read it during SQL injection to map your database. You will query it yourself on Day 4.</p>')}
${X('Two audit commands and the password plugin', `<p>An audit means checking who has access and what they can do:</p>
${R('company_db', `SELECT user, host FROM mysql.user;     -- who can log in, and from where
SHOW GRANTS FOR 'root'@'localhost';    -- what that account may do`)}
<p><code>SELECT user, host FROM</code> means "show only these two columns". You will learn to choose columns on Day 4. <code>'root'@'localhost'</code> means "the root account, logging in from this same computer".</p>
<p>On a real server, keep <code>bind-address = 127.0.0.1</code> in the settings file unless other computers truly need to connect, and use the modern password method <code>caching_sha2_password</code>; the older <code>mysql_native_password</code> is legacy.</p>
<p><b>VAPT</b> (Vulnerability Assessment and Penetration Testing) reports check exactly these points: first finding weaknesses (assessment), then safely trying to break in through them (penetration testing).</p>`)}
${Q('A company keeps a tested backup of its database. Which letter of CIA does that protect most?', '<b>A, Availability</b>: if the server dies, the data can come back. (It also helps Integrity, because you can restore data that was damaged.)')}
${M('CIA = Confidentiality, Integrity, Availability. Never let an app log in as root.')}`,
      },
    ],
    recap: [
      'A <b>database</b> is an organised collection of data. <b>MySQL</b> is the software that runs it: an <b>RDBMS</b>, Relational Database Management System.',
      'Data lives in <b>tables</b>. A <b>row</b> is one record, a <b>column</b> is one kind of information.',
      'A <b>primary key</b> is the unique ID of each row. A <b>foreign key</b> points to the primary key of another table.',
      '<b>ACID</b> = Atomicity, Consistency, Isolation, Durability: four promises for every transaction.',
      'SQL commands come in 5 groups: <b>DDL</b> (structure), <b>DML</b> (rows), <b>DQL</b> (reading), <b>DCL</b> (access), <b>TCL</b> (save or undo).',
      'Today\'s commands: <code>CREATE DATABASE</code>, <code>USE</code>, <code>SHOW DATABASES</code>, <code>SHOW TABLES</code>, <code>DESCRIBE</code>, <code>SELECT * FROM</code>, <code>DROP DATABASE</code>.',
    ],
    exercises: [
      {
        id: 'd1x1', title: 'See every department',
        task: 'Show every row and every column of the <code>departments</code> table.',
        starter: '-- show the departments table\n',
        solution: 'SELECT * FROM departments;',
        check: { type: 'result' },
        hint: 'SELECT * FROM table_name;  The star means every column.',
      },
      {
        id: 'd1e2', title: 'Your own database',
        task: 'Create a database called <code>practice_db</code>, open it, and confirm with <code>SELECT DATABASE();</code> as the last line.',
        starter: '-- 1. create practice_db\n-- 2. open it\n-- 3. confirm\n',
        solution: 'CREATE DATABASE practice_db;\nUSE practice_db;\nSELECT DATABASE();',
        check: { type: 'result' },
        hint: 'Three commands: CREATE DATABASE ...;  USE ...;  SELECT DATABASE();',
      },
      {
        id: 'd1e3', title: 'Read an error on purpose',
        task: '<code>company_db</code> already exists. Try to create it again <b>without</b> IF NOT EXISTS, and read the error MySQL gives you.',
        starter: '-- create company_db again\n',
        solution: 'CREATE DATABASE company_db;',
        check: { type: 'error', code: 1007 },
        hint: 'Just CREATE DATABASE company_db; and look at the error number.',
      },
      {
        id: 'd1x2', title: 'What is inside customers?',
        task: 'Show the design of the <code>customers</code> table: its columns, their types and keys (not its rows).',
        starter: '-- show the columns of customers\n',
        solution: 'DESCRIBE customers;',
        check: { type: 'result' },
        hint: 'DESCRIBE table_name;',
      },
      {
        id: 'd1x3', title: 'Three kinds of comment',
        task: 'Show every row of <code>departments</code>. Put all three comment styles somewhere in your code: <code>-- </code>, <code>#</code> and <code>/* */</code>.',
        starter: 'SELECT * FROM departments;\n',
        solution: '-- a one-line comment\n# another one-line comment\n/* a comment that can\n   cover many lines */\nSELECT * FROM departments;',
        check: { type: 'result' },
        mustUse: [['--\\s', 'Add a -- comment (two dashes, then a space).'], ['#', 'Add a # comment.'], ['/\\*[\\s\\S]*\\*/', 'Add a /* ... */ comment.']],
        hint: 'Each comment can sit on its own line above the SELECT.',
      },
    ],
    quiz: [
      { q: 'What does the R in RDBMS stand for?', opts: ['Remote', 'Relational', 'Reliable', 'Record'], a: 1, why: 'Relational: the data is kept in tables (relations) that are linked by keys.' },
      { q: 'Which sentence is correct?', opts: ['MySQL is a database', 'MySQL is an RDBMS: the software that manages databases', 'MySQL is a table', 'MySQL is a programming language like Python'], a: 1, why: 'MySQL is the software. company_db is a database it manages.' },
      { q: 'A transfer takes money from account A, but the power fails before account B gets it. Which ACID promise makes the database cancel the whole transfer?', opts: ['Atomicity', 'Consistency', 'Isolation', 'Durability'], a: 0, why: 'Atomicity: all of it, or none of it.' },
      { q: 'Which SQL group does GRANT belong to?', opts: ['DDL', 'DML', 'DCL', 'TCL'], a: 2, why: 'GRANT and REVOKE control who may do what: Data Control Language.' },
      { q: 'What does USE company_db; do?', opts: ['Creates company_db', 'Opens company_db, so the next commands work inside it', 'Shows the tables', 'Deletes company_db'], a: 1, why: 'USE chooses the database the next commands work on.' },
      { q: 'You run CREATE DATABASE company_db; but it already exists. What happens?', opts: ['It is replaced', 'ERROR 1007', 'Only a warning', 'ERROR 1064'], a: 1, why: 'Without IF NOT EXISTS you get ERROR 1007. With it, only a warning.' },
      { q: 'What does DESCRIBE employees; show?', opts: ['Every row of employees', 'The columns of employees, with their types and keys', 'How many rows there are', 'Who created the table'], a: 1, why: 'DESCRIBE shows the design (columns). SELECT * FROM employees; shows the rows.' },
      { q: 'In SELECT * FROM departments; what does the * mean?', opts: ['Multiply', 'Every column', 'Only the first row', 'A comment'], a: 1, why: 'The star means "all columns".' },
      { q: 'Why should a web app never connect to MySQL as root?', opts: ['root is slower', 'If the app is hacked, the attacker gets full control of every database', 'root cannot run SELECT', 'SQL does not allow it'], a: 1, why: 'Least privilege: give the app only the rights it needs, so a break-in does less damage.' },
    ],
  });
})();

/* Day 2: build tables, choose data types, add rules (constraints) and link tables with foreign keys. */
(function () {
  const { R, RC, C, B, T, W, K, Wd, L, X, Q, M, S, RS } = QC.h;

  QC.day({
    n: 2,
    id: 'tables',
    db: 'company_db',
    title: 'Tables, data types and constraints',
    short: 'Tables',
    mins: 70,
    goals: ['Plan a table and choose a data type for each column', 'Create a table and add rows to it', 'Understand NULL: a missing value', 'Protect data with rules: NOT NULL, UNIQUE, PRIMARY KEY, DEFAULT and CHECK', 'Link two tables with a FOREIGN KEY, and choose what happens on delete: RESTRICT, CASCADE or SET NULL', 'Change a table with ALTER, and tell DELETE, TRUNCATE and DROP apart'],
    words: ['Data type', 'VARCHAR', 'DECIMAL', 'NULL', 'Constraint', 'AUTO_INCREMENT', 'Foreign key', 'ON DELETE', 'CASCADE'],
    sections: [
      {
        h: 'Plan a table before you build it',
        html: `
<p>Before you type any SQL, plan the table on paper. Example: a coaching centre wants a table of its students.</p>
${S(['Decide what <b>one row</b> means. Here: one row = one student.', 'List the <b>columns</b>: an ID number, the full name, email, age and home city.', 'Pick a <b>data type</b> for each column: is it a number, text or a date? (Next part.)', 'Choose the <b>primary key</b>: the ID number.', 'Add <b>rules</b> that protect the data: a name is required, no two students share an email, every student is 18 or older.', 'Link it to other tables if needed, with a <b>foreign key</b>.'])}
${T(['Column', 'What it holds', 'Rule in plain words'], [['student_id', 'A number for each student', 'Unique, never empty, numbered automatically'], ['full_name', 'The student\'s name', 'Must be given'], ['email', 'Email address', 'No two students may share one'], ['age', 'Age in years', '18 or more'], ['city', 'Home city', '"Coimbatore" if nobody types one']])}
<p>By the end of today you will build exactly this table. Creating or changing a table's structure belongs to <b>DDL</b>, Data Definition Language, from Day 1.</p>
${M('Decide what one row means first. Everything else follows from that.')}`,
      },
      {
        h: 'Data types: what kind of value goes in each column',
        html: `
<p>Every column has a <b>data type</b>: the kind of value it may hold. MySQL uses it to store the value well and to reject values that do not fit.</p>
${B('story', 'A bank form', '<p>On a bank form the age box takes only numbers, the name box takes letters and the date-of-birth box has a calendar. Data types are those rules, one for each column.</p>')}
<h4>The 6 types you need first</h4>
${T(['Type', 'Holds', 'Example values', 'Use it for'], [['INT', 'Whole numbers (no decimal point)', '1, 42, 55000', 'IDs, age, quantity'], ['DECIMAL(10,2)', 'Exact numbers with decimals', '55000.50', 'Money: salary, price, balance'], ['VARCHAR(n)', 'Text, up to n characters', "'Asha', 'asha@mail.com'", 'Names, emails, cities, phone numbers'], ['CHAR(n)', 'Text of exactly n characters', "'641001'", 'PIN codes and other fixed-length codes'], ['DATE', "A date, written 'YYYY-MM-DD'", "'2026-10-28'", 'Birthdays, order dates'], ['BOOLEAN', 'True or false (stored as 1 or 0)', 'TRUE, FALSE', 'Yes/no flags such as is_active']])}
${B('plain', 'What the type names mean', `<ul><li><b>INT</b> = integer, a whole number.</li><li><b>DECIMAL(10,2)</b>: 10 digits in total, 2 of them after the point. So the biggest value is 99999999.99. DECIMAL stores the number exactly, digit by digit, which is why money always uses it.</li><li><b>VARCHAR</b> = <i>variable</i> character: it uses only the space the text needs, up to n. <b>CHAR</b> = character: always exactly n.</li><li><b>BOOLEAN</b> is named after George Boole, who worked out the maths of true and false in the 1800s.</li></ul>`)}
<p>Two more you will meet: <b>TEXT</b> for long text such as comments, and <b>DATETIME</b> for a date with a time, like <code>'2026-10-28 14:30:00'</code>.</p>
<h4>How to write values</h4>
${T(['Kind of value', 'How to write it', 'Example'], [['Numbers', 'No quotes', '500, 55000.50'], ['Text and dates', 'Inside single quotes', "'Asha', '2026-10-31'"], ['True / false', 'No quotes', 'TRUE, FALSE'], ['No value', 'No quotes', 'NULL (explained soon)']])}
<p><b>Why is a phone number text, not a number?</b> You never do maths on it, it can start with 0 or contain +, and it can be 15 digits long. Use <code>VARCHAR(16)</code>: 15 digits plus the +.</p>
${X('All the other types', `${T(['Type', 'Meaning'], [['TINYINT', 'A very small whole number: -128 to 127'], ['SMALLINT', 'A small whole number: about ±32,000'], ['BIGINT', 'A very large whole number, for huge counters'], ['UNSIGNED', 'Added after a number type: no minus sign allowed, so the range moves up. TINYINT UNSIGNED holds 0 to 255. A negative value gives ERROR 1264 (out of range).'], ['FLOAT, DOUBLE', 'Approximate decimals for science values. FLOAT = floating point: the decimal point "floats", so one type holds huge and tiny numbers, with small rounding errors. DOUBLE = double precision: more digits, still approximate.'], ['TEXT', 'Long text'], ['ENUM', "One value from a fixed list you choose, such as ENUM('Pending', 'Shipped')"], ['TIME', "A time only: '14:30:00'"], ['DATETIME', 'Date and time, stored exactly as you give it'], ['TIMESTAMP', 'Date and time, stored in UTC (Coordinated Universal Time, the world\'s reference clock; India is UTC+05:30) and shown in your time zone. It only covers the years 1970 to 2038.'], ['JSON', 'Structured text (JavaScript Object Notation), like {"theme": "dark"}'], ['BLOB', 'Binary Large OBject: raw bytes such as an image. Usually you store the file elsewhere and keep only its path.']])}
<p>MySQL 8 works in <b>strict mode</b> by default: a value that does not fit its column, such as text longer than VARCHAR(10) allows, gives an error (1406) instead of being quietly cut short.</p>
<p>Why money is never FLOAT, on a real server:</p>
${C(`mysql> CREATE TABLE t (f FLOAT, d DECIMAL(10,2));
mysql> INSERT INTO t VALUES (0.1, 0.1);
mysql> SELECT f * 3, d * 3 FROM t;
+---------------------+------+
| f * 3               | d * 3|
+---------------------+------+
| 0.30000000447034836 | 0.30 |
+---------------------+------+`, 'real MySQL output')}
<p>FLOAT cannot hold 0.1 exactly, so tiny errors creep in. A balance that drifts a little on every payment is a real bug.</p>`)}
${Q('Which type would you choose for: a salary like 55000.50, a phone number like +919876543210, and a birthday?', 'Salary: <code>DECIMAL(10,2)</code>. Phone: <code>VARCHAR(16)</code>. Birthday: <code>DATE</code>.')}
${M('Money = DECIMAL. Whole numbers = INT. Text = VARCHAR. Dates = DATE.')}`,
      },
      {
        h: 'Your first table: CREATE TABLE and INSERT',
        html: `
<p>Let us build the smallest useful table: <code>pets</code>, with three columns.</p>
${R('company_db', `CREATE TABLE pets (
  pet_id   INT,
  pet_name VARCHAR(30),
  born     DATE
);`)}
${L([['CREATE TABLE pets (', 'Make a new table called pets. The list of columns starts after the bracket.'], ['  pet_id   INT,', 'Column 1: pet_id holds whole numbers. A comma separates one column from the next.'], ['  pet_name VARCHAR(30),', 'Column 2: text up to 30 characters.'], ['  born     DATE', 'Column 3: a date. No comma after the last column.'], [');', 'Close the list and end the command.']])}
${B('see', '', '<p><code>Query OK, 0 rows affected</code>: the table exists, and it is empty. Check it with <code>DESCRIBE pets;</code> if you like.</p>')}
<p>Press Run on the same box a second time and you get <b>ERROR 1050: Table 'pets' already exists</b>. Two tables in one database cannot share a name.</p>
<h4>Put a row in: INSERT</h4>
<p>A new table is empty. To add a row you use <b>INSERT</b>. Day 3 covers it fully; here is its basic shape:</p>
${R('company_db', `INSERT INTO pets (pet_id, pet_name, born)
VALUES (1, 'Rocky', '2021-04-15');
SELECT * FROM pets;`)}
${L([['INSERT INTO pets', 'Add a new row to the pets table.'], ['(pet_id, pet_name, born)', 'The columns you are filling, in this order.'], ["VALUES (1, 'Rocky', '2021-04-15');", 'The values, in the same order. Text and dates go inside single quotes; numbers do not.'], ['SELECT * FROM pets;', 'Show the table, to check.']])}
${B('see', '', '<p>One row: <code>1 | Rocky | 2021-04-15</code>.</p>')}
${Q("In <code>INSERT INTO pets (pet_id, pet_name, born) VALUES (2, 'Mittu', '2022-01-09');</code> which value goes into <code>pet_name</code>?", "<code>'Mittu'</code>. pet_name is second in the column list, and 'Mittu' is second in VALUES.")}
${M('CREATE TABLE builds a table. INSERT INTO ... VALUES adds a row. SELECT * FROM shows the rows.')}`,
      },
      {
        h: 'NULL: when a value is missing',
        html: `
<p>What if you do not know a pet's birthday? Leave that column out of the INSERT:</p>
${R('company_db', `INSERT INTO pets (pet_id, pet_name)
VALUES (2, 'Mittu');
SELECT * FROM pets;`)}
${B('see', '', '<p>Mittu\'s <code>born</code> shows <b>NULL</b>.</p>')}
<p><b>NULL</b> means the value is missing, unknown or does not apply. It is <b>not</b> zero and <b>not</b> empty text. (The word comes from the Latin <i>nullus</i>, "none".)</p>
${T(['Value', 'Meaning', 'Everyday example'], [['0', 'A number equal to zero', 'My balance is ₹0'], ["'' (two quotes)", 'Text with nothing in it', 'A nickname box filled with nothing on purpose'], ['NULL', 'No value: unknown or not given', 'Date of birth: not given']])}
${B('story', 'A blank box on a form', '<p>Someone leaves "Middle name" blank on a form. You cannot say their middle name is zero. You simply do not have a value. That is NULL.</p>')}
${B('watch', 'Finding NULLs needs special words', '<p>You cannot find NULLs with <code>= NULL</code>. Day 4 shows the right way: <code>IS NULL</code>.</p>')}
${Q('Is NULL the same as 0?', 'No. 0 is a real value (zero). NULL means there is no value at all.')}
${M('NULL = no value. It is not 0 and not empty text.')}`,
      },
      {
        h: 'Constraints: rules that protect your data',
        html: `
<p>Right now <code>pets</code> accepts anything: two pets with the same ID, a pet with no name. Real tables need rules. A <b>constraint</b> is a rule on a column. MySQL checks it on every INSERT and every change, and refuses anything that breaks it, with an error.</p>
${B('story', 'Rules at a cinema counter', '<p>You must give a name. Two people cannot get the same seat. Some films are only for people 18 or older. The counter refuses a ticket that breaks a rule. Constraints are the database\'s counter rules.</p>')}
${T(['Constraint', 'The rule in plain words', 'Example'], [['NOT NULL', 'A value is required: the cell can never be empty', 'full_name VARCHAR(60) NOT NULL'], ['UNIQUE', 'No two rows may have the same value', 'email VARCHAR(100) UNIQUE'], ['PRIMARY KEY', 'The ID of each row: unique and never empty (UNIQUE + NOT NULL together)', 'student_id INT PRIMARY KEY'], ['AUTO_INCREMENT', 'MySQL numbers new rows for you: 1, 2, 3...', 'student_id INT AUTO_INCREMENT PRIMARY KEY'], ['DEFAULT', 'The value used when you do not give one', "city VARCHAR(40) DEFAULT 'Coimbatore'"], ['CHECK', 'A yes/no test every row must pass', 'age INT CHECK (age >= 18)']])}
<p>There is one more, <b>FOREIGN KEY</b>, the link between two tables. It gets its own part next.</p>
<h4>Build the students table</h4>
${R('company_db', `CREATE TABLE students (
  student_id INT AUTO_INCREMENT PRIMARY KEY,
  full_name  VARCHAR(60) NOT NULL,
  email      VARCHAR(100) UNIQUE,
  age        INT CHECK (age >= 18),
  city       VARCHAR(40) DEFAULT 'Coimbatore'
);
DESCRIBE students;`)}
${L([['student_id INT AUTO_INCREMENT PRIMARY KEY,', 'The ID: a whole number that MySQL fills in for you, unique and never empty.'], ['full_name  VARCHAR(60) NOT NULL,', 'Text up to 60 characters, and a name must always be given.'], ['email      VARCHAR(100) UNIQUE,', 'Text up to 100 characters, and no two students may share an email.'], ['age        INT CHECK (age >= 18),', 'A whole number that must be 18 or more. >= means "greater than or equal to".'], ["city       VARCHAR(40) DEFAULT 'Coimbatore'", 'Text; if you do not give a city, MySQL writes Coimbatore.']], 'Read it line by line: name, type, then rules')}
<h4>A row that follows every rule</h4>
${R('company_db', `INSERT INTO students (full_name, email, age)
VALUES ('Asha Kumar', 'asha@mail.com', 20);
SELECT * FROM students;`)}
${B('see', '', '<p><code>student_id</code> is 1 (AUTO_INCREMENT numbered it) and <code>city</code> is Coimbatore (DEFAULT filled it), even though you typed neither.</p>')}
<h4>Now break each rule on purpose</h4>
<p>Run the box above first. Then run each box below and read the error. The error tells you exactly which rule was broken.</p>
<p><b>1. No name</b> (breaks NOT NULL):</p>
${R('company_db', `INSERT INTO students (full_name, email, age)
VALUES (NULL, 'ravi@mail.com', 22);`)}
<p><b>2. An email that is already used</b> (breaks UNIQUE):</p>
${R('company_db', `INSERT INTO students (full_name, email, age)
VALUES ('Ravi', 'asha@mail.com', 22);`)}
<p><b>3. Too young</b> (breaks CHECK):</p>
${R('company_db', `INSERT INTO students (full_name, email, age)
VALUES ('Kavin', 'kavin@mail.com', 15);`)}
<p><b>4. An ID that is already taken</b> (breaks PRIMARY KEY):</p>
${R('company_db', `INSERT INTO students (student_id, full_name, email, age)
VALUES (1, 'Meena', 'meena@mail.com', 25);`)}
${T(['Rule broken', 'Error', 'The message says'], [['NOT NULL', '1048', "Column 'full_name' cannot be null"], ['UNIQUE', '1062', "Duplicate entry 'asha@mail.com' for key 'students.email'"], ['CHECK', '3819', "Check constraint 'students_chk_1' is violated (MySQL gave the rule this name)"], ['PRIMARY KEY', '1062', "Duplicate entry '1' for key 'students.PRIMARY'"]])}
${B('trick', 'The big idea', '<p>Constraints are rules the database <b>enforces</b>, not suggestions. Bad data gets an error instead of a place in your table.</p>')}
<h4>PRIMARY KEY or UNIQUE?</h4>
${T(['', 'PRIMARY KEY', 'UNIQUE'], [['Job', 'Identifies each row', 'Stops duplicate values'], ['Empty (NULL) allowed?', 'Never', 'Yes, even in several rows'], ['How many per table?', 'One', 'As many as you need']])}
${X('Details worth knowing about constraints', `<ul><li><b>DEFAULT</b> is used only when you <i>leave the column out</i> (or write the word DEFAULT). If you insert NULL on purpose, NULL is stored, not the default.</li><li><b>CHECK and NULL</b>: a check like <code>age &gt;= 18</code> cannot be answered for NULL, and an unanswered check <b>passes</b>. Add NOT NULL as well if the value must be given.</li><li><b>CHECK</b> works from MySQL 8.0.16. Older versions read it and silently ignore it. Check your version with <code>SELECT VERSION();</code>.</li><li><b>AUTO_INCREMENT</b> never reuses a number. Delete student 3 and the next student is still 4. Gaps are normal.</li><li><b>Composite key</b>: a primary key made of two columns together, such as <code>PRIMARY KEY (student_id, course_id)</code> in a table of who takes which course.</li><li><b>Naming a rule</b>: <code>CONSTRAINT chk_student_age CHECK (age &gt;= 18)</code> gives the rule your own name, which then shows in error messages.</li></ul>`)}
${Q('Which constraint stops two students from using the same email?', '<b>UNIQUE</b> (on the email column). A second student with that email gets ERROR 1062.')}
${M('Constraints are rules MySQL checks on every change: NOT NULL, UNIQUE, PRIMARY KEY, DEFAULT, CHECK. Break one and you get an error, not bad data.')}`,
      },
      {
        h: 'Foreign keys: linking two tables',
        html: `
<p>A shop has customers, and each customer can place many orders. Where do you record <i>who</i> placed each order?</p>
<p>You could copy the customer's name, email and city into every order. But then the same details are stored many times, and when a customer changes their email you must fix every copy. Instead, each order stores one small thing: the customer's number, <code>customer_id</code>. That number is the link.</p>
${R('company_db', `SELECT * FROM customers;
SELECT * FROM orders;`)}
${B('see', '', '<p>Follow the link by hand. Order 1 has customer_id 1. Find customer 1 in customers: Anitha Stores. Orders 1 and 2 both belong to Anitha Stores. Orders 3 and 4 belong to customer 2, Bala Traders. Order 5 belongs to customer 3, Chitra Textiles.</p>')}
${Wd([['Parent table', 'The table that is pointed at. Here: <code>customers</code>. A customer can exist with no orders.'], ['Child table', 'The table that holds the link. Here: <code>orders</code>. Every order needs a customer.'], ['Foreign key', 'The link column in the child: <code>orders.customer_id</code>. Each value must exist in the parent\'s primary key, <code>customers.customer_id</code>.'], ['Referential integrity', 'The promise that every link points to a row that really exists. "Referential" comes from <i>refer</i>: one row refers to another.']])}
${B('story', 'A parent and children', '<p>One customer (the parent) can have many orders (the children). But every order must belong to a customer who exists, just as every child has a parent.</p>')}
<h4>How the link is written</h4>
<p>This is how <code>orders</code> was created. It is already loaded, so you do not need to run it:</p>
${C(`CREATE TABLE orders (
  order_id    INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  order_date  DATE NOT NULL,
  amount      DECIMAL(10,2) NOT NULL CHECK (amount > 0),
  status      VARCHAR(20) DEFAULT 'Pending',
  CONSTRAINT fk_orders_customer
    FOREIGN KEY (customer_id)
    REFERENCES customers(customer_id)
    ON DELETE CASCADE
);`, 'already in company_db')}
${L([['order_id INT AUTO_INCREMENT PRIMARY KEY,', "Each order's own ID, numbered by MySQL."], ['customer_id INT NOT NULL,', 'The link column: which customer placed the order. It must have a value.'], ['amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),', 'Money, required, and it must be more than 0.'], ["status VARCHAR(20) DEFAULT 'Pending',", 'Text; Pending if not given.'], ['CONSTRAINT fk_orders_customer', 'Give this rule a name (optional). Error messages will show it.'], ['FOREIGN KEY (customer_id)', 'This column is a foreign key...'], ['REFERENCES customers(customer_id)', '...so each value must exist in customers.customer_id.'], ['ON DELETE CASCADE', 'If a customer is deleted, delete their orders too. The next part explains this.']])}
${B('trick', 'The pattern to remember', '<p><code>FOREIGN KEY (column_in_child) REFERENCES parent_table(its_primary_key)</code></p>')}
<h4>What the foreign key protects</h4>
<p>An order must point to a customer who exists. There is no customer 99:</p>
${R('company_db', `INSERT INTO orders (customer_id, order_date, amount)
VALUES (99, '2026-11-01', 500);`)}
${B('see', '', '<p><b>ERROR 1452</b>: Cannot add or update a child row: a foreign key constraint fails. In plain words: "there is no parent for this child". Fix it by adding the customer first, or by using a customer who exists.</p>')}
${R('company_db', `INSERT INTO orders (customer_id, order_date, amount)
VALUES (2, '2026-11-01', 500);
SELECT * FROM orders;`)}
${B('see', '', '<p>It works. The new order gets the next order_id, and its status is Pending (the DEFAULT).</p>')}
${Q('In company_db, <code>employees.dept_id</code> points to <code>departments.dept_id</code>. Which table is the parent and which is the child?', '<code>departments</code> is the parent (it is pointed at). <code>employees</code> is the child (it holds the link column).')}
${M('The child table holds the link column. FOREIGN KEY ... REFERENCES ... makes MySQL check every link. No parent = ERROR 1452.')}`,
      },
      {
        h: 'ON DELETE: what happens to the children?',
        html: `
<p>The foreign key protects new orders. But what if you delete a parent that still has children? Delete customer 1, and orders 1 and 2 would point to nobody. You choose what should happen, with <b>ON DELETE</b>. There are three choices.</p>
${B('plain', 'One command you need for the demos: DELETE', '<p><code>DELETE FROM customers WHERE customer_id = 3;</code> means "remove the customer whose customer_id is 3". <code>WHERE</code> picks which rows. Day 3 covers DELETE fully.</p>')}
${T(['Choice', 'What happens to the children', 'Picture it'], [['RESTRICT (the default)', 'Nothing happens: MySQL <b>refuses</b> to delete the parent while it has children', 'A school will not close a class while students are still in it'], ['CASCADE', 'They are <b>deleted too</b>, automatically', 'A customer closes their account, and their order history goes with it'], ['SET NULL', 'They <b>stay</b>, but their link is emptied (set to NULL)', 'A team breaks up: the players stay in the club, with no team']])}
<h4>1. RESTRICT: "not while children exist"</h4>
<p>In company_db, <code>employees.dept_id</code> points to <code>departments</code>, and that foreign key has no ON DELETE part. Then MySQL uses the default, RESTRICT. Department 10 (IT) still has employees (Asha, Meena and Arjun):</p>
${R('company_db', `DELETE FROM departments WHERE dept_id = 10;`)}
${B('see', '', '<p><b>ERROR 1451</b>: Cannot delete or update a parent row: a foreign key constraint fails. Nothing was deleted. To remove IT you would first have to move or remove its employees.</p>')}
<p>In MySQL, <code>ON DELETE RESTRICT</code>, <code>ON DELETE NO ACTION</code> and leaving ON DELETE out all mean the same thing.</p>
<h4>2. CASCADE: "delete the children too"</h4>
<p><i>Cascade</i> means a waterfall: the delete flows down from the parent to its children. The orders table was built with <code>ON DELETE CASCADE</code>. Customer 3, Chitra Textiles, has one order: order 5. Delete the customer and watch the orders:</p>
${R('company_db', `DELETE FROM customers WHERE customer_id = 3;
SELECT * FROM orders;`)}
${B('see', '', '<p>Order 5 is gone too. You deleted one row, and MySQL deleted its child for you.</p>')}
${B('watch', 'CASCADE can delete many rows with one command', '<p>Delete a customer who has 500 orders and 501 rows disappear. Use CASCADE only when the children mean nothing without their parent.</p>')}
<h4>3. SET NULL: "keep the children, cut the link"</h4>
<p>company_db has no SET NULL link, so build a tiny one: teams and their players.</p>
${R('company_db', `CREATE TABLE teams (
  team_id   INT PRIMARY KEY,
  team_name VARCHAR(30) NOT NULL
);
CREATE TABLE players (
  player_id   INT PRIMARY KEY,
  player_name VARCHAR(30) NOT NULL,
  team_id     INT,
  FOREIGN KEY (team_id) REFERENCES teams(team_id)
    ON DELETE SET NULL
);
INSERT INTO teams (team_id, team_name)
VALUES (1, 'Tigers'), (2, 'Lions');
INSERT INTO players (player_id, player_name, team_id)
VALUES (1, 'Kavin', 1), (2, 'Selvi', 1), (3, 'Mani', 2);`)}
${L([['team_id INT,', 'The link column. It has no NOT NULL, because SET NULL must be able to empty it.'], ['FOREIGN KEY (team_id) REFERENCES teams(team_id)', 'Every player\'s team_id must be a real team.'], ['ON DELETE SET NULL', 'If a team is deleted, set its players\' team_id to NULL.'], ["VALUES (1, 'Tigers'), (2, 'Lions');", 'Two rows in one INSERT: each row in its own brackets, with a comma between them.']])}
${R('company_db', `DELETE FROM teams WHERE team_id = 1;
SELECT * FROM players;`)}
${B('see', '', '<p>Kavin and Selvi are still there, but their team_id is now NULL. Mani still plays for team 2.</p>')}
<h4>Which one should I use?</h4>
${T(['Choice', 'Use it when', 'Example'], [['RESTRICT', 'The children matter and must be dealt with first', 'Employees of a department'], ['CASCADE', 'The children mean nothing without their parent', 'The items of an order, the comments of a deleted post'], ['SET NULL', 'The children should stay, just without the link', 'Players of a team that broke up, tickets of a staff member who left']])}
<p>Try all of it with buttons. Each button runs one command on a private copy, so your own data does not change:</p>
${W('fk-demo')}
${B('note', 'Want your data back?', `<p>The demos above changed your copy of company_db: customer 3 and order 5 are gone, and there is an extra order. This button puts everything back as it was: ${RS('company_db')}</p>`)}
${X('More about ON DELETE', `<ul><li><b>SET DEFAULT</b>: some textbooks list it as a fourth choice. MySQL accepts the words, but its main storage engine, InnoDB, does not support it.</li><li><b>SET NULL on a NOT NULL column</b> fails when you create the table, with ERROR 1830. The link column must allow NULL.</li><li><b>ON UPDATE</b> works the same way for changes: <code>ON UPDATE CASCADE</code> means "if a parent's key number changes, change it in the children too".</li><li>The child column and the parent's key must have the <b>same type</b> (INT with INT). If not, creating the foreign key fails with ERROR 3780 or 1215.</li></ul>`)}
${Q('A library deletes a member. It wants to keep that member\'s old loan records, just without a member attached. Which ON DELETE choice fits?', '<b>SET NULL</b>. The loan rows stay, and their member_id becomes NULL. (So member_id in the loans table must allow NULL.)')}
${M('RESTRICT = refuse (ERROR 1451). CASCADE = delete the children too. SET NULL = keep the children, empty the link.')}`,
      },
      {
        h: 'Change or remove a table: ALTER, TRUNCATE, DROP',
        html: `
<p>Tables change over time: a new column, a longer text limit, a column nobody uses. <b>ALTER TABLE</b> changes the structure and keeps the rows. These boxes use the <code>students</code> table you built earlier today.</p>
${R('company_db', `ALTER TABLE students ADD COLUMN phone VARCHAR(16) AFTER full_name;
DESCRIBE students;`)}
${L([['ALTER TABLE students', 'Change the structure of students...'], ['ADD COLUMN phone VARCHAR(16)', '...by adding a column called phone: text up to 16 characters...'], ['AFTER full_name', '...placed right after full_name. Without AFTER, it goes at the end.']])}
${R('company_db', `ALTER TABLE students MODIFY COLUMN phone VARCHAR(20);
ALTER TABLE students RENAME COLUMN phone TO mobile;
ALTER TABLE students DROP COLUMN mobile;
DESCRIBE students;`)}
${L([['MODIFY COLUMN phone VARCHAR(20)', 'Change the column\'s type: now it allows 20 characters.'], ['RENAME COLUMN phone TO mobile', 'Give the column a new name.'], ['DROP COLUMN mobile', 'Remove the column, with all its values.']])}
<h4>Three ways to empty or remove</h4>
${B('story', 'Clearing a notebook', '<p>Tear out some pages: <b>DELETE</b>. Tear out every page but keep the cover: <b>TRUNCATE</b>. Throw the whole notebook away: <b>DROP</b>.</p>')}
${T(['', 'DELETE', 'TRUNCATE TABLE', 'DROP TABLE'], [['What goes', 'The rows you choose with WHERE (or all)', 'Every row', 'The whole table: rows and structure'], ['Is the table still there?', 'Yes', 'Yes, empty', 'No'], ['Can use WHERE?', 'Yes', 'No', 'No'], ['Group', 'DML', 'DDL', 'DDL'], ['Can be undone inside a transaction (Day 3)?', 'Yes', 'No', 'No']])}
${R('company_db', `CREATE TABLE scratch (id INT, note VARCHAR(20));
INSERT INTO scratch (id, note) VALUES (1, 'a'), (2, 'b');
TRUNCATE TABLE scratch;
SELECT * FROM scratch;
DROP TABLE scratch;
SHOW TABLES;`)}
${B('see', '', '<p>After TRUNCATE: <code>Empty set</code>, but the table still exists. After DROP: <code>scratch</code> is no longer in the SHOW TABLES list.</p>')}
<h4>Foreign keys protect parent tables</h4>
<p>MySQL will not let you empty or drop a parent table that a foreign key points to. This box keeps going after the first error, so you see both:</p>
${RC('company_db', `TRUNCATE TABLE customers;   -- orders points at customers
DROP TABLE departments;     -- employees points at departments`)}
${B('see', '', '<p><b>ERROR 1701</b> (cannot truncate a table that a foreign key points to) and <b>ERROR 3730</b> (cannot drop it). To drop a parent table, drop its child table first.</p>')}
<h4>Errors of the day</h4>
${T(['Code', 'Meaning', 'What to do'], [['1050', 'Table already exists', 'Choose another name, or drop the old table first'], ['1146', "Table doesn't exist", 'Check the spelling, and that the right database is open'], ['1048', 'Column cannot be NULL', 'Give a value'], ['1062', 'Duplicate entry', 'Use a value that is not taken'], ['3819', 'Check constraint is violated', 'Give a value that passes the check'], ['1452', 'The child has no parent', 'Insert the parent row first'], ['1451', 'The parent still has children', 'Deal with the children first, or use another ON DELETE choice'], ['1701 / 3730', 'Cannot truncate / drop a parent table', 'Remove the child table or its foreign key first']])}
${X('More ALTER and DROP details', `<ul><li><code>SHOW CREATE TABLE students;</code> shows the full CREATE TABLE command, rules included.</li><li><code>ALTER TABLE students ADD CONSTRAINT chk_name CHECK (CHAR_LENGTH(full_name) &gt; 1);</code> adds a rule to an existing table, and <code>ALTER TABLE students DROP CHECK chk_name;</code> removes it. (CHAR_LENGTH counts the characters in a text.)</li><li>Making a column NOT NULL while some rows hold NULL fails with ERROR 1138. Fill those NULLs first.</li><li>TRUNCATE also restarts AUTO_INCREMENT at 1. DELETE does not.</li><li><code>DROP TABLE IF EXISTS scratch;</code> gives only a warning when the table is already gone.</li><li>CREATE, ALTER, DROP and TRUNCATE save themselves at once and cannot be undone. Day 3 explains why.</li></ul>`)}
${Q('You want to empty a big log table but keep the table for new logs. Which command?', '<code>TRUNCATE TABLE</code> (for example <code>TRUNCATE TABLE app_logs;</code>). The table stays, empty. DROP would remove the table itself.')}
${M('ALTER changes columns. DELETE removes chosen rows. TRUNCATE empties the table. DROP removes the table.')}`,
      },
      {
        h: 'Cybersecurity corner: Day 2',
        html: `
${B('cyber', 'Constraints are input checking on the server', '<p>Never trust the web form to check the data. An attacker can skip the form and send data straight to the server. NOT NULL, CHECK, UNIQUE, foreign keys and the right data types are your last line of defence for <b>integrity</b>, the I in CIA.</p>')}
<ul><li><b>Pick types that limit abuse.</b> A <code>CHAR(6)</code> PIN code column cannot hold a 5,000-character attack string: MySQL rejects text that is too long.</li><li><b>Passwords are never stored as plain text.</b> Store only a slow, salted hash (bcrypt, scrypt or Argon2), never MD5 or SHA-1, and never something that can be decrypted. A typical column: <code>password_hash VARCHAR(255) NOT NULL</code>.</li><li><b>Collect less, protect more.</b> Do not keep card numbers or national ID numbers you do not need. India's DPDP Act 2023 expects reasonable security safeguards for personal data.</li><li><b>CASCADE and DROP have a big "blast radius"</b>: one command can remove a lot. App accounts should not have DROP, TRUNCATE or ALTER rights, and backups must be tested.</li></ul>
${B('plain', 'Security words here', `<ul><li><b>Hash</b>: a one-way fingerprint of some text. Easy to compute, practically impossible to turn back into the text.</li><li><b>Salt</b>: a random value added to each password before hashing, so two users with the same password get different hashes.</li><li><b>MD5</b> = Message Digest 5. <b>SHA</b> = Secure Hash Algorithm (SHA-1, SHA-256 and so on). Both are fast, and fast helps attackers try billions of guesses per second.</li><li><b>bcrypt, scrypt, Argon2</b>: deliberately slow, salted hashing methods built for passwords.</li><li><b>Plain text</b>: stored exactly as typed, readable by anyone who sees the table.</li><li><b>DPDP Act</b>: India's Digital Personal Data Protection Act, 2023.</li></ul>`)}
<p>See why a fast hash is a weak password store. <code>MD5()</code> and <code>SHA2()</code> are functions that turn text into a hash. <code>AS md5_hash</code> just gives the result column a name.</p>
${R('company_db', `SELECT MD5('password123') AS md5_hash,
       SHA2('password123', 256) AS sha256_hash;`)}
${B('see', '', '<p>Two long strings of letters and digits. Run it again: exactly the same strings. The same password always gives the same hash, so attackers keep huge ready-made lists of the hashes of common passwords and simply look them up. Real apps use bcrypt or Argon2 in the application code.</p>')}
${Q('Why is MD5 a bad way to store passwords?', 'It is fast, and the same password always gives the same hash. Attackers can try billions of guesses per second, or look the hash up in a ready-made list. Use a slow, salted hash such as bcrypt or Argon2.')}
${M('The database is the last line of defence: rules on columns, hashed passwords, and no DROP rights for apps.')}`,
      },
    ],
    recap: [
      'Plan first: decide what <b>one row</b> means, then the columns.',
      'Data types: <code>INT</code> for whole numbers, <code>DECIMAL(10,2)</code> for money, <code>VARCHAR(n)</code> for text, <code>DATE</code> for dates.',
      '<code>CREATE TABLE name (column TYPE rules, ...);</code> builds a table. <code>INSERT INTO name (columns) VALUES (values);</code> adds a row.',
      '<b>NULL</b> = no value. It is not 0 and not empty text.',
      'Constraints: <b>NOT NULL</b>, <b>UNIQUE</b>, <b>PRIMARY KEY</b>, <b>AUTO_INCREMENT</b>, <b>DEFAULT</b>, <b>CHECK</b>.',
      '<code>FOREIGN KEY (col) REFERENCES parent(col)</code> links a child table to its parent. No parent = ERROR 1452.',
      '<b>ON DELETE</b>: RESTRICT refuses (ERROR 1451), CASCADE deletes the children too, SET NULL keeps them and empties the link.',
      '<b>ALTER TABLE</b> changes columns. <b>DELETE</b> removes rows, <b>TRUNCATE</b> empties a table, <b>DROP</b> removes it.',
    ],
    exercises: [
      {
        id: 'd2e1', title: 'Create a courses table',
        task: 'Create a table <code>courses</code> with: <code>course_id</code> INT AUTO_INCREMENT primary key, <code>course_name</code> VARCHAR(80) NOT NULL, and <code>fee</code> DECIMAL(10,2) with a CHECK that it is 0 or more.',
        starter: 'CREATE TABLE courses (\n  \n);\n',
        solution: 'CREATE TABLE courses (\n  course_id INT AUTO_INCREMENT PRIMARY KEY,\n  course_name VARCHAR(80) NOT NULL,\n  fee DECIMAL(10,2) CHECK (fee >= 0)\n);',
        check: { type: 'state', verify: "DESCRIBE courses; INSERT INTO courses (course_name, fee) VALUES ('SQL', 500); INSERT INTO courses (course_name, fee) VALUES ('Bad', -1); SELECT course_id, course_name, fee FROM courses;", continueOnError: true },
        hint: 'One column per line, separated by commas. The CHECK goes after the type: fee DECIMAL(10,2) CHECK (fee >= 0)',
      },
      {
        id: 'd2x1', title: 'Add a customer',
        task: "Add a customer called <code>Zara Books</code> with email <code>zara@books.com</code> and city <code>Salem</code>. Let AUTO_INCREMENT choose the customer_id. Then show every customer.",
        starter: 'INSERT INTO customers (customer_name, email, city)\nVALUES \n',
        solution: "INSERT INTO customers (customer_name, email, city)\nVALUES ('Zara Books', 'zara@books.com', 'Salem');\nSELECT * FROM customers;",
        check: { type: 'result' },
        hint: "Text goes inside single quotes: ('Zara Books', 'zara@books.com', 'Salem'). Finish with SELECT * FROM customers;",
      },
      {
        id: 'd2e2', title: 'Get a foreign key error',
        task: 'Insert an order for <code>customer_id = 50</code>, a customer who does not exist. You should get the foreign key error.',
        starter: '-- insert an order for customer 50\n',
        solution: "INSERT INTO orders (customer_id, order_date, amount) VALUES (50, '2026-11-01', 100);",
        check: { type: 'error', code: 1452 },
        hint: "INSERT INTO orders (customer_id, order_date, amount) VALUES (50, '2026-11-01', 100);",
      },
      {
        id: 'd2x2', title: 'Watch CASCADE work',
        task: 'Delete customer 2 (Bala Traders). Then show every order. Because orders uses ON DELETE CASCADE, that customer\'s orders should be gone too.',
        starter: '-- 1. delete customer 2\n-- 2. show all orders\n',
        solution: 'DELETE FROM customers WHERE customer_id = 2;\nSELECT * FROM orders;',
        check: { type: 'result' },
        hint: 'DELETE FROM customers WHERE customer_id = 2;  then  SELECT * FROM orders;',
      },
      {
        id: 'd2e4', title: 'Add a column',
        task: 'Add a column <code>phone</code> VARCHAR(16) to <code>customers</code>, placed right after <code>customer_name</code>.',
        starter: 'ALTER TABLE customers \n',
        solution: 'ALTER TABLE customers ADD COLUMN phone VARCHAR(16) AFTER customer_name;',
        check: { type: 'state', verify: 'DESCRIBE customers;' },
        hint: 'ALTER TABLE table ADD COLUMN column TYPE AFTER other_column;',
      },
    ],
    quiz: [
      { q: 'Which type should a salary column use?', opts: ['VARCHAR(10)', 'INT', 'DECIMAL(10,2)', 'DATE'], a: 2, why: 'DECIMAL stores money exactly, with the decimals. INT would drop the paise.' },
      { q: 'What does NULL mean?', opts: ['Zero', 'Empty text', 'No value: missing or unknown', 'The word "NULL"'], a: 2, why: 'NULL is not 0 and not empty text. It means there is no value.' },
      { q: 'Can a UNIQUE column hold NULL? Can a primary key?', opts: ['Both yes', 'UNIQUE yes (even several), primary key never', 'UNIQUE no, primary key yes', 'Both no'], a: 1, why: 'A primary key is never empty. UNIQUE only stops duplicate real values.' },
      { q: 'An INSERT into orders fails with error 1452. What happened?', opts: ['The same ID was used twice', 'The customer_id has no matching customer (no parent)', 'A required column was empty', 'A spelling mistake'], a: 1, why: 'The child points to a parent that does not exist. Insert the parent first.' },
      { q: 'Which ON DELETE choice removes the child rows automatically when the parent is deleted?', opts: ['RESTRICT', 'CASCADE', 'SET NULL', 'NO ACTION'], a: 1, why: 'CASCADE: the delete flows down from the parent to its children.' },
      { q: 'You delete a department that still has employees, and the foreign key has no ON DELETE part. What happens?', opts: ['The employees are deleted too', 'The employees get dept_id NULL', 'ERROR 1451: MySQL refuses', 'The department is deleted and the employees keep the old number'], a: 2, why: 'With no ON DELETE part MySQL uses RESTRICT: no deleting a parent that has children.' },
      { q: 'Which of DELETE, TRUNCATE and DROP can use WHERE?', opts: ['All three', 'DELETE and TRUNCATE', 'Only DELETE', 'Only DROP'], a: 2, why: 'TRUNCATE empties the whole table, and DROP removes the table.' },
      { q: 'How should passwords be stored?', opts: ['As plain text, so support staff can read them', 'As an MD5 hash', 'As a slow, salted hash such as bcrypt or Argon2', 'They should not be stored at all'], a: 2, why: 'Fast hashes like MD5 are cracked quickly. Slow, salted hashes are built for passwords.' },
    ],
  });
})();

/* Day 3: change data safely with INSERT, UPDATE and DELETE, and undo mistakes with transactions. */
(function () {
  const { R, RC, C, B, T, W, K, D, Wd, L, X, Q, M, S, RS } = QC.h;

  QC.day({
    n: 3,
    id: 'dml',
    db: 'company_db',
    title: 'INSERT, UPDATE, DELETE and transactions',
    short: 'Changing data',
    mins: 60,
    goals: ['Add rows with INSERT: one row, and many rows at once', 'Pick rows with a simple WHERE', 'Change rows with UPDATE and remove rows with DELETE, safely', 'Know why safe update mode blocks some commands (error 1175)', 'Undo a mistake with START TRANSACTION and ROLLBACK, or keep the work with COMMIT'],
    words: ['DML', 'CRUD', 'INSERT', 'WHERE', 'UPDATE', 'DELETE', 'Safe update mode', 'Transaction', 'ROLLBACK', 'COMMIT'],
    sections: [
      {
        h: 'CRUD: the four things every app does',
        html: `
<p>Yesterday you built tables. Today you change the rows inside them. Commands that change rows belong to <b>DML</b>, Data Manipulation Language. Every app, from a shop to a bank, does just four things with its data:</p>
${D('CRUD', 'Create, Read, Update, Delete', [['C', 'Create', 'Add new rows: INSERT'], ['R', 'Read', 'Look at rows: SELECT'], ['U', 'Update', 'Change rows: UPDATE'], ['D', 'Delete', 'Remove rows: DELETE']], '<p>Developers say it like the word "crud".</p>')}
${T(['CRUD', 'SQL command', 'Online shop example'], [['Create', 'INSERT', 'A new customer registers'], ['Read', 'SELECT', 'The customer views their details'], ['Update', 'UPDATE', 'The customer changes their delivery address'], ['Delete', 'DELETE', 'The customer closes their account']])}
${B('note', 'Experiment freely', `<p>Today's commands change your own copy of company_db. That is the point: try things. Whenever you want the starting data back, press this button (it is also in the side panel): ${RS('company_db')}</p>`)}
${M('CRUD = Create (INSERT), Read (SELECT), Update (UPDATE), Delete (DELETE).')}`,
      },
      {
        h: 'INSERT: add new rows',
        html: `
${C(`INSERT INTO table_name (column1, column2, ...)
VALUES (value1, value2, ...);`, 'the shape')}
<p>You met this on Day 2. Name the columns, then give the values in the <b>same order</b>. Numbers have no quotes; text and dates go inside single quotes.</p>
<h4>One row</h4>
${R('company_db', `INSERT INTO departments (dept_id, dept_name, location)
VALUES (60, 'Legal', 'Delhi');
SELECT * FROM departments;`)}
${L([['INSERT INTO departments', 'Add a row to departments.'], ['(dept_id, dept_name, location)', 'These three columns, in this order.'], ["VALUES (60, 'Legal', 'Delhi');", '60 goes into dept_id, Legal into dept_name, Delhi into location.']])}
${B('see', '', '<p>A sixth department: <code>60 | Legal | Delhi</code>. Run the box again and you get <b>ERROR 1062</b>: Duplicate entry \'60\'. dept_id is the primary key, and 60 is now taken.</p>')}
<h4>Many rows in one command</h4>
${R('company_db', `INSERT INTO customers (customer_name, email, city)
VALUES ('Eswar Mart', 'eswar@mart.com', 'Erode'),
       ('Fathima Foods', 'fathima@foods.com', 'Coimbatore');
SELECT * FROM customers;`)}
${L([["('Eswar Mart', 'eswar@mart.com', 'Erode'),", 'The first new row. A comma, then the next row.'], ["('Fathima Foods', 'fathima@foods.com', 'Coimbatore');", 'The second new row. The semicolon ends the whole command.'], ['(customer_id is not listed)', 'It has AUTO_INCREMENT, so MySQL gives each new customer the next number.']])}
<h4>What if you leave a column out?</h4>
${T(['The column you leave out...', 'MySQL puts'], [['has AUTO_INCREMENT', 'The next number'], ['has a DEFAULT', 'The default value'], ['allows NULL', 'NULL'], ['is NOT NULL and has no default', 'Nothing: you get ERROR 1364']])}
${R('company_db', `INSERT INTO customers (customer_name)
VALUES ('Ghost Ltd');`)}
${B('see', '', "<p><b>ERROR 1364</b>: Field 'email' doesn't have a default value. The email column is NOT NULL and has no default, so MySQL cannot guess a value.</p>")}
${B('watch', 'Always name the columns', "<p><code>INSERT INTO departments VALUES (70, 'Sales', 'Pune');</code> also works: with no column list, the values must match <i>every</i> column in table order. But it breaks the day someone adds a column. Naming the columns keeps your INSERT working.</p>")}
${X('More ways to insert', `<h4>Copy rows from another table</h4>
${R('company_db', `DROP TABLE IF EXISTS it_staff;
CREATE TABLE it_staff LIKE employees;          -- same columns, no rows
INSERT INTO it_staff
SELECT * FROM employees WHERE dept_id = 10;    -- copy only the IT staff
SELECT * FROM it_staff;`)}
<p><code>CREATE TABLE ... LIKE</code> copies the columns and keys of a table, but not its rows and not its foreign keys. <code>INSERT INTO ... SELECT</code> copies the rows a SELECT finds.</p>
<h4>Which number did AUTO_INCREMENT just give?</h4>
<p><code>SELECT LAST_INSERT_ID();</code> right after an INSERT shows the number your own connection just got. Apps use it to insert the matching child rows.</p>
<h4>When the key already exists: IGNORE, upsert and REPLACE</h4>
${R('company_db', `DROP TABLE IF EXISTS product_stock;
CREATE TABLE product_stock (product_id INT PRIMARY KEY, stock INT);
INSERT INTO product_stock (product_id, stock) VALUES (1, 50);
-- INSERT IGNORE: skip a row that would cause an error, with only a warning
INSERT IGNORE INTO product_stock (product_id, stock) VALUES (1, 999);
-- upsert: insert, or update if the key already exists
INSERT INTO product_stock (product_id, stock) VALUES (1, 10) AS new_row
ON DUPLICATE KEY UPDATE stock = product_stock.stock + new_row.stock;   -- 50 becomes 60
-- REPLACE: delete the old row, then insert the new one
REPLACE INTO product_stock (product_id, stock) VALUES (1, 100);
SELECT * FROM product_stock;`)}
<ul><li><b>Upsert</b> is a made-up word: <b>up</b>date + in<b>sert</b>. <code>AS new_row</code> gives the new values a name, so <code>new_row.stock</code> means "the stock you are inserting" and <code>product_stock.stock</code> means "the stock already in the table".</li><li><b>INSERT IGNORE</b> also turns other errors into warnings, so bad data can slip in quietly.</li><li><b>REPLACE</b> is really DELETE + INSERT. With ON DELETE CASCADE it can remove child rows.</li></ul>`)}
${Q('You insert a customer and leave out <code>customer_id</code>. What does MySQL put there?', 'The next number, because customer_id has AUTO_INCREMENT.')}
${M('INSERT INTO table (columns) VALUES (values); Several rows: (row 1), (row 2). Always name the columns.')}`,
      },
      {
        h: 'WHERE: choose which rows',
        html: `
<p><b>WHERE</b> is a filter. It keeps only the rows where a condition is true. It works the same way with SELECT, UPDATE and DELETE, so you learn it once, here.</p>
${T(['Operator', 'Means', 'Example'], [['=', 'equal to', 'dept_id = 10'], ['&lt;&gt;', 'not equal to (!= also works)', 'dept_id &lt;&gt; 10'], ['&gt;', 'greater than', 'salary &gt; 60000'], ['&lt;', 'less than', 'salary &lt; 45000'], ['&gt;=', 'greater than or equal to', 'salary &gt;= 55000'], ['&lt;=', 'less than or equal to', 'salary &lt;= 48000']])}
${R('company_db', `SELECT * FROM employees WHERE dept_id = 10;`)}
${L([['SELECT * FROM employees', 'Show every column of employees...'], ['WHERE dept_id = 10;', '...but only the rows whose dept_id is 10.']])}
${B('see', '', '<p>Three people: Asha, Meena and Arjun, the IT department.</p>')}
${R('company_db', `SELECT * FROM employees WHERE salary > 60000;`)}
${R('company_db', `SELECT * FROM customers WHERE city = 'Coimbatore';`)}
${B('see', '', "<p>The customers in Coimbatore. Text goes inside single quotes: <code>'Coimbatore'</code>. A number does not: <code>10</code>.</p>")}
<p>Day 4 adds more filters: AND, OR, LIKE, BETWEEN and IN. For today, these simple comparisons are enough.</p>
${Q('Write the WHERE that keeps only order number 4.', '<code>WHERE order_id = 4</code>')}
${M('WHERE column operator value. Text in single quotes, numbers without.')}`,
      },
      {
        h: 'UPDATE: change existing rows',
        html: `
${C(`UPDATE table_name
SET column = new_value
WHERE which_rows;`, 'the shape')}
${B('story', 'Correcting a register', '<p>You find a mistake in one line of a register. You fix that line only, not the whole page. In UPDATE, <b>SET</b> is the correction and <b>WHERE</b> points at the line.</p>')}
<p>Good habit: <b>look first</b> with SELECT, then change, then look again.</p>
${R('company_db', `SELECT * FROM employees WHERE emp_id = 5;
UPDATE employees SET salary = 43000 WHERE emp_id = 5;
SELECT * FROM employees WHERE emp_id = 5;`)}
${L([['SELECT * FROM employees WHERE emp_id = 5;', 'Look first: Divya earns 41000.'], ['UPDATE employees', 'Change rows in employees...'], ['SET salary = 43000', '...put 43000 in the salary column...'], ['WHERE emp_id = 5;', '...only in the row whose emp_id is 5.'], ['SELECT * ... WHERE emp_id = 5;', 'Look again to check.']])}
${B('see', '', '<p>The UPDATE says <code>Query OK, 1 row affected</code> and <code>Rows matched: 1 Changed: 1</code>: one row met the WHERE and was changed. Divya now earns 43000.</p>')}
<h4>Change two columns at once</h4>
${R('company_db', `UPDATE employees
SET salary = 50000, dept_id = 30
WHERE emp_id = 2;
SELECT * FROM employees WHERE emp_id = 2;`)}
<p>Separate the changes with a comma. Ravi now earns 50000 and works in department 30 (Finance).</p>
<h4>Calculate the new value</h4>
${R('company_db', `UPDATE employees SET salary = salary * 1.10 WHERE emp_id = 7;
SELECT * FROM employees WHERE emp_id = 7;`)}
<p><code>salary * 1.10</code> means "take the current salary and multiply it by 1.10", which adds 10%. Priya's 39000 becomes 42900.</p>
${B('watch', 'Two meanings of *', '<p>Right after SELECT, <code>*</code> means "every column". Between two numbers, <code>*</code> means "multiply".</p>')}
${B('watch', 'UPDATE without WHERE changes every row', '<p><code>UPDATE employees SET salary = 0;</code> sets <b>everyone\'s</b> salary to 0. The next part shows the seat belt that stops this.</p>')}
${X('Matched vs changed, and a raise by salary band', `<p>Run this box twice and read the message each time:</p>
${R('company_db', `UPDATE employees SET dept_id = 20 WHERE emp_id = 7;`)}
<p>The second time MySQL says <code>Rows matched: 1 Changed: 0</code>. The row met the WHERE, but it already held 20, so nothing was rewritten.</p>
<p><b>CASE</b> chooses a value with if/then rules. Here: 15% raise below 45,000, 8% from 45,000 to below 60,000, 5% for everyone else:</p>
${R('company_db', `UPDATE employees
SET salary = CASE
  WHEN salary < 45000 THEN salary * 1.15
  WHEN salary < 60000 THEN salary * 1.08
  ELSE salary * 1.05
END
WHERE emp_id > 0;
SELECT * FROM employees;`)}
<p>CASE checks the WHEN lines from top to bottom and uses the first one that is true; ELSE catches the rest. <code>WHERE emp_id &gt; 0</code> matches every row through the primary key, which keeps safe update mode (next part) happy.</p>`)}
${Q("Write an UPDATE that sets the status of order 2 to 'Shipped'.", "<code>UPDATE orders SET status = 'Shipped' WHERE order_id = 2;</code>")}
${M('UPDATE table SET column = value WHERE which rows. Look first with SELECT, then change, then check.')}`,
      },
      {
        h: 'Safe update mode: a seat belt',
        html: `
<p>MySQL Workbench, and this site, switch on <b>safe update mode</b>. It blocks an UPDATE or DELETE whose WHERE does not use a <b>key column</b>, with <b>ERROR 1175</b>. A key column is the primary key, or another column MySQL keeps a fast lookup list for (an index, Day 8), such as a foreign key column like <code>dept_id</code>.</p>
${B('story', 'A seat belt', '<p>A seat belt does not stop you driving. It stops one mistake from becoming a disaster. Safe update mode stops one missing or vague WHERE from changing a whole table.</p>')}
<p>This box keeps going after the first error, so you see both answers:</p>
${RC('company_db', `UPDATE employees SET salary = 0 WHERE salary > 100000;   -- salary is not a key
UPDATE employees SET salary = 84000 WHERE emp_id = 6;     -- emp_id is the primary key`)}
${B('see', '', '<p>The first command gets <b>ERROR 1175</b>, because salary is not a key column. The second works, because emp_id is the primary key.</p>')}
<p>Try the buttons. <code>LIMIT 1</code> means "change at most one row" (you will meet LIMIT on Day 4). Untick the box to see what happens with safe mode switched off:</p>
${W('safe-update')}
${X('Switching it off and on', `${C(`SET SQL_SAFE_UPDATES = 0;   -- switch off (practice databases only)
SET SQL_SAFE_UPDATES = 1;   -- switch on again`, 'the setting')}
<p>On the mysql command line the same protection is switched on with <code>--safe-updates</code>, nicknamed "I am a dummy" mode. It is a protection, not a bug: leave it on.</p>`)}
${Q("Why is <code>WHERE emp_id = 5</code> allowed, but <code>WHERE first_name = 'Asha'</code> blocked?", '<code>emp_id</code> is the primary key, a key column. <code>first_name</code> is not a key, so safe update mode refuses with ERROR 1175.')}
${M('ERROR 1175 = safe update mode. Put a key column (like the primary key) in the WHERE.')}`,
      },
      {
        h: 'DELETE: remove rows',
        html: `
${C(`DELETE FROM table_name
WHERE which_rows;`, 'the shape')}
${R('company_db', `SELECT * FROM orders WHERE order_id = 4;
DELETE FROM orders WHERE order_id = 4;
SELECT * FROM orders;`)}
${L([['SELECT * FROM orders WHERE order_id = 4;', 'Look first: order 4 is the cancelled one.'], ['DELETE FROM orders', 'Remove rows from orders...'], ['WHERE order_id = 4;', '...only the row whose order_id is 4.'], ['SELECT * FROM orders;', 'Check: order 4 is gone, the others are still there.']])}
${B('watch', 'DELETE without WHERE removes every row', '<p><code>DELETE FROM orders;</code> empties the table (the table itself stays). Safe update mode blocks it, which is one more reason to keep it on.</p>')}
<h4>Golden rules for changing data</h4>
${T(['#', 'Rule', 'Why'], [['1', 'SELECT first', 'See exactly which rows you are about to change'], ['2', 'Never forget WHERE', 'Without it, every row changes'], ['3', 'Practise on copies', 'Never experiment on real data'], ['4', 'Use a transaction', 'You can still undo with ROLLBACK (next part)'], ['5', 'Keep backups', 'The only way back after DROP or TRUNCATE'], ['6', 'Read "rows affected"', 'Does the number match what you expected?'], ['7', 'Keep safe update mode on', 'It blocks accidental changes to a whole table']])}
${X('Soft delete, numbering after DELETE, and deleting "the smallest one"', `<p><b>Soft delete</b>: instead of removing a row, keep it and switch a yes/no column off. A normal DELETE is then called a <b>hard delete</b>.</p>
${R('company_db', `ALTER TABLE customers ADD COLUMN is_active BOOLEAN DEFAULT TRUE;
UPDATE customers SET is_active = FALSE WHERE customer_id = 4;
SELECT * FROM customers WHERE is_active = TRUE;`)}
<p>Soft delete keeps history and allows recovery, but anyone who can UPDATE can switch the flag back, so it is not a tamper-proof record. (Run the box twice and you get ERROR 1060: the column already exists.)</p>
<p><b>AUTO_INCREMENT after DELETE</b>: numbers are never reused. Delete the row with id 3 and the next row still gets 4. TRUNCATE restarts the numbering at 1.</p>
<p><b>Delete "the smallest one"</b> without knowing its id: <code>DELETE FROM orders ORDER BY amount ASC LIMIT 1;</code> sorts the rows by amount (ORDER BY, Day 4) and deletes only the first (LIMIT 1).</p>`)}
${Q('What is the difference between <code>DELETE FROM orders;</code> and <code>DROP TABLE orders;</code>?', 'DELETE removes the rows and the empty table stays. DROP removes the table itself.')}
${M('DELETE FROM table WHERE which rows. SELECT first, and never forget WHERE.')}`,
      },
      {
        h: 'Transactions: undo before you save',
        html: `
<p>On Day 1 you met the idea: a <b>transaction</b> is a group of steps that belong together, and the A of ACID (Atomicity) says all of them happen or none do. Now you will control one yourself.</p>
<p>Normally MySQL saves every command the moment it finishes. This is called <b>autocommit</b> (automatic commit), and it means there is no undo. <code>START TRANSACTION</code> pauses that: your changes stay "pending" until you decide what to do with them.</p>
${T(['Command', 'What it does', 'The word'], [['START TRANSACTION', 'Begin a group of changes', ''], ['COMMIT', 'Save all of them for good', 'To commit = to promise, for keeps'], ['ROLLBACK', 'Throw all of them away', 'Roll back = go back to how it was']])}
<h4>Make a mistake, then undo it</h4>
${R('company_db', `START TRANSACTION;
DELETE FROM orders WHERE order_id = 1;
SELECT * FROM orders;
ROLLBACK;
SELECT * FROM orders;`)}
${L([['START TRANSACTION;', 'From here on, nothing is final.'], ['DELETE FROM orders WHERE order_id = 1;', 'Delete order 1 (pretend this was a mistake).'], ['SELECT * FROM orders;', 'Order 1 is missing.'], ['ROLLBACK;', 'Undo everything since START TRANSACTION.'], ['SELECT * FROM orders;', 'Order 1 is back.']])}
<h4>Keep the change</h4>
${R('company_db', `START TRANSACTION;
UPDATE customers SET city = 'Tiruppur' WHERE customer_id = 4;
COMMIT;
SELECT * FROM customers;`)}
${B('see', '', '<p>Deepak Electronics is now in Tiruppur. After COMMIT the change is permanent: a ROLLBACK now has nothing left to undo.</p>')}
<p>Play with a transaction using buttons. This one uses a tiny bank table, <code>accounts</code>, with Anu and Ravi. Press START TRANSACTION, make a payment, then choose COMMIT or ROLLBACK and watch the balances:</p>
${W('tx-timeline', { basic: true })}
${B('watch', 'No START TRANSACTION, no undo', '<p>With autocommit on, each command saves itself as soon as it finishes. If you forget START TRANSACTION, ROLLBACK cannot help you.</p>')}
${B('watch', 'Some commands save at once', '<p>CREATE, ALTER, DROP and TRUNCATE (the DDL commands) save immediately and cannot be rolled back. Run one inside a transaction and everything before it is saved too. This is called an <b>implicit commit</b>: a save you did not ask for.</p>')}
<h4>Errors of the day</h4>
${T(['Code', 'Meaning', 'What to do'], [['1062', 'Duplicate entry', 'Use a value that is not taken'], ['1364', 'A required column has no default', 'Include that column in the INSERT'], ['1136', 'Column count does not match value count', 'Give one value for each listed column'], ['1054', 'Unknown column', 'Check the spelling'], ['1292', 'Incorrect date value', "Write dates as 'YYYY-MM-DD'"], ['1406', 'Data too long for the column', 'Shorten it, or make the column wider'], ['1451 / 1452', 'Foreign key problem (parent has children / child has no parent)', 'See Day 2'], ['1175', 'Safe update mode', 'Use a key column in WHERE']])}
${X('The "forgot WHERE" disaster, safely', `<p>Here is the classic mistake, inside a transaction, so you can watch it and undo it. <code>@@autocommit</code> shows the autocommit setting (1 = on). Safe update mode is switched off for the demo and on again at the end.</p>
${R('company_db', `SELECT @@autocommit;
START TRANSACTION;
SET SQL_SAFE_UPDATES = 0;
UPDATE employees SET salary = 0;        -- no WHERE: every salary is now 0
SELECT * FROM employees;
ROLLBACK;                               -- all salaries come back
SET SQL_SAFE_UPDATES = 1;
SELECT * FROM employees;`)}
<p>On Day 9 you will meet <b>SAVEPOINT</b>: a bookmark inside a transaction, so you can roll back only part of the way.</p>`)}
${Q('You typed START TRANSACTION; and then deleted the wrong row. What do you type next?', '<code>ROLLBACK;</code> The row comes back.')}
${M('START TRANSACTION, make changes, then COMMIT to keep them or ROLLBACK to throw them away.')}`,
      },
      {
        h: 'Cybersecurity corner: Day 3',
        html: `
${B('cyber', '"UPDATE without WHERE" is also an attack pattern', "<p><b>SQL injection</b> is an attack where someone types SQL into a website's input box. A classic trick adds <code>' OR '1'='1</code>, which makes the WHERE true for <i>every</i> row, so a one-row change becomes a change to the whole table. \"Never forget WHERE\" is the same idea from the defender's side. Day 4 and the SQL injection lab show it in action.</p>")}
<ul><li><b>Deleting logs hides an attack.</b> Attackers delete or edit logs after a break-in. Hiding traces like this is called <b>anti-forensics</b>. Defenders give app accounts no DELETE or UPDATE rights on log tables, and copy logs to a separate system the attacker cannot reach.</li><li><b>You cannot roll back a DROP.</b> Recovery depends on backups: the 3-2-1 rule means 3 copies, on 2 kinds of storage, 1 of them off-site. Test that restores work. That is the ransomware lesson too.</li><li><b>Least privilege</b>: an app usually needs only SELECT, INSERT and UPDATE on a few tables, never DROP, TRUNCATE, ALTER or GRANT.</li><li><b>Preview, change, verify</b> (SELECT, then UPDATE, then SELECT again) is what IT teams call change management.</li></ul>
${B('plain', 'Security words here', `<ul><li><b>SOC</b> = Security Operations Center: the team that watches alerts around the clock. <b>L1</b> analysts do the first check of each alert.</li><li><b>SIEM</b> = Security Information and Event Management: one system that collects logs from everywhere and raises alerts. Splunk, Microsoft Sentinel and Wazuh are examples.</li><li><b>MITRE ATT&amp;CK</b>: a free public catalogue of how attackers behave. ATT&amp;CK = Adversarial Tactics, Techniques and Common Knowledge. Each technique has an ID, such as <b>T1070</b>, Indicator Removal: deleting or changing logs to hide.</li><li><b>Ransomware</b>: malware that locks your files and demands payment. Tested backups are the cure.</li><li><b>DBA</b> = Database Administrator, the person who runs the database servers.</li></ul>`)}
${Q('An attacker deletes the login logs after breaking in. What is that called, and what is the defence?', 'Hiding their tracks (MITRE ATT&amp;CK T1070, Indicator Removal). Defence: app accounts get no DELETE rights on log tables, and logs are copied to a SIEM the attacker cannot change.')}
${M('Least privilege + tested backups + logs kept somewhere safe.')}`,
      },
    ],
    recap: [
      '<b>CRUD</b> = Create (INSERT), Read (SELECT), Update (UPDATE), Delete (DELETE). The changing commands are DML.',
      '<code>INSERT INTO table (columns) VALUES (row 1), (row 2);</code> adds rows. Columns you leave out get AUTO_INCREMENT, the DEFAULT, or NULL.',
      '<code>WHERE</code> picks rows: <code>=</code>, <code>&lt;&gt;</code>, <code>&gt;</code>, <code>&lt;</code>, <code>&gt;=</code>, <code>&lt;=</code>. Text in single quotes.',
      '<code>UPDATE table SET column = value WHERE ...;</code> changes rows. <code>DELETE FROM table WHERE ...;</code> removes rows. SELECT first, and never forget WHERE.',
      'Safe update mode blocks UPDATE and DELETE without a key column in the WHERE: <b>ERROR 1175</b>.',
      '<code>START TRANSACTION</code>, then <code>COMMIT</code> to keep or <code>ROLLBACK</code> to undo. CREATE, ALTER, DROP and TRUNCATE save at once.',
    ],
    exercises: [
      {
        id: 'd3e1', title: 'Insert two employees',
        task: "Insert two employees into <code>employees</code> in <b>one</b> INSERT, naming the columns: emp 11 <code>Nila</code> in dept 10 earning 52000, and emp 12 <code>Omar</code> in dept 50 earning 61000. (Fill emp_id, first_name, salary and dept_id.)",
        starter: 'INSERT INTO employees (emp_id, first_name, salary, dept_id)\nVALUES \n',
        solution: "INSERT INTO employees (emp_id, first_name, salary, dept_id)\nVALUES (11, 'Nila', 52000, 10),\n       (12, 'Omar', 61000, 50);",
        check: { type: 'state', verify: 'SELECT emp_id, first_name, salary, dept_id FROM employees ORDER BY emp_id;' },
        hint: "Two rows in brackets, separated by a comma: (11, 'Nila', 52000, 10), (12, 'Omar', 61000, 50)",
      },
      {
        id: 'd3e2', title: '5% raise for HR',
        task: 'Give every HR employee (dept_id 20) a 5% raise.',
        starter: 'UPDATE employees\n',
        solution: 'UPDATE employees SET salary = salary * 1.05 WHERE dept_id = 20;',
        check: { type: 'state', verify: 'SELECT emp_id, salary FROM employees ORDER BY emp_id;' },
        hint: 'SET salary = salary * 1.05 WHERE dept_id = 20. dept_id is a foreign key column, so safe update mode allows it.',
      },
      {
        id: 'd3x1', title: 'Delete a cancelled order',
        task: 'Order 4 was cancelled. Delete it, then show every order.',
        starter: '-- 1. delete order 4\n-- 2. show all orders\n',
        solution: 'DELETE FROM orders WHERE order_id = 4;\nSELECT * FROM orders;',
        check: { type: 'result' },
        hint: 'DELETE FROM orders WHERE order_id = 4;  then  SELECT * FROM orders;',
      },
      {
        id: 'd3x2', title: 'A customer moved',
        task: 'Chitra Textiles (customer 3) moved to <code>Trichy</code>. Change the city, then show only that customer.',
        starter: '-- 1. change the city of customer 3\n-- 2. show customer 3\n',
        solution: "UPDATE customers SET city = 'Trichy' WHERE customer_id = 3;\nSELECT * FROM customers WHERE customer_id = 3;",
        check: { type: 'result' },
        hint: "UPDATE customers SET city = 'Trichy' WHERE customer_id = 3;  then  SELECT * FROM customers WHERE customer_id = 3;",
      },
      {
        id: 'd3x3', title: 'Undo a mistake',
        task: 'Start a transaction, delete order 1, then undo it. At the end, the orders table must be exactly as it started.',
        starter: 'START TRANSACTION;\n\n',
        solution: 'START TRANSACTION;\nDELETE FROM orders WHERE order_id = 1;\nROLLBACK;',
        check: { type: 'state', verify: 'SELECT order_id FROM orders ORDER BY order_id;' },
        mustUse: [['START\\s+TRANSACTION', 'Begin with START TRANSACTION.'], ['DELETE', 'Delete order 1 inside the transaction.'], ['ROLLBACK', 'Finish with ROLLBACK.']],
        hint: 'START TRANSACTION;  DELETE FROM orders WHERE order_id = 1;  ROLLBACK;',
      },
    ],
    quiz: [
      { q: 'What does CRUD stand for?', opts: ['Create, Read, Update, Delete', 'Copy, Run, Undo, Drop', 'Create, Remove, Use, Describe', 'Connect, Read, Update, Disconnect'], a: 0, why: 'The four things every app does with data: INSERT, SELECT, UPDATE, DELETE.' },
      { q: 'You insert a row and leave out a column that is NOT NULL and has no DEFAULT. What happens?', opts: ['MySQL puts 0', 'MySQL puts NULL', 'ERROR 1364', 'The column is skipped'], a: 2, why: 'MySQL has no value to use, so it refuses with ERROR 1364.' },
      { q: 'With safe update mode off, what does UPDATE employees SET salary = 0; do?', opts: ['Changes only the first row', 'Changes every row', 'Gives a syntax error', 'Nothing'], a: 1, why: 'No WHERE means every row. That is why safe update mode exists.' },
      { q: 'Error 1175 appears. What is it?', opts: ['Duplicate entry', 'Safe update mode blocked an UPDATE or DELETE without a key column in the WHERE', 'Unknown column', 'Table does not exist'], a: 1, why: 'Put a key column, such as the primary key, in the WHERE.' },
      { q: 'You ran START TRANSACTION; then DELETE FROM orders WHERE order_id = 1;. Which command brings the row back?', opts: ['COMMIT;', 'UNDO;', 'ROLLBACK;', 'RESTORE;'], a: 2, why: 'ROLLBACK throws away every change since START TRANSACTION.' },
      { q: 'With autocommit on and no START TRANSACTION, you run a wrong UPDATE. Can ROLLBACK save you?', opts: ['Yes', 'No, it was already saved', 'Only within 5 minutes', 'Only for small tables'], a: 1, why: 'With autocommit, each command saves itself the moment it finishes.' },
      { q: 'Why can TRUNCATE not be rolled back?', opts: ['It is too fast', 'It is DDL, and DDL saves itself at once (implicit commit)', 'It needs a WHERE', 'It only works on empty tables'], a: 1, why: 'CREATE, ALTER, DROP and TRUNCATE all commit automatically.' },
      { q: 'After a break-in, an attacker deletes the login logs. What are they doing?', opts: ['Brute forcing passwords', 'Hiding their tracks (MITRE T1070, Indicator Removal)', 'Scanning ports', 'Phishing'], a: 1, why: 'Defence: no DELETE rights on log tables, and logs copied to a SIEM the attacker cannot change.' },
    ],
  });
})();

