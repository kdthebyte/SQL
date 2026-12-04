/* QueryCraft lab databases. Built from the Days 1-9 study material.
   Every lab is a separate database, so a mistake in one never breaks another.
   Each `sql` is MySQL and runs through the browser engine when the lab is (re)built.
   IPs are from documentation ranges (192.0.2.x, 198.51.100.x, 203.0.113.x) or private 10.x. */
(function () {
  const QC = (window.QC = window.QC || {});

  QC.DATASETS = {
    company_db: {
      days: 'Days 1 to 3',
      title: 'Company database',
      desc: 'Departments, employees (first_name, last_name...), customers and orders. Your main practice database.',
      sql: `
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
INSERT INTO departments VALUES
 (10,'IT','Coimbatore'),(20,'HR','Chennai'),(30,'Finance','Bengaluru'),
 (40,'Marketing','Mumbai'),(50,'Security','Coimbatore');
INSERT INTO employees VALUES
 (1,'Asha','Kumar','asha@example.com','2020-03-15',55000,10,NULL),
 (2,'Ravi','Menon','ravi@example.com','2019-07-01',48000,20,1),
 (3,'Meena','Iyer','meena@example.com','2021-01-10',62000,10,1),
 (4,'Karthik','Raj','karthik@example.com','2018-11-23',72000,30,1),
 (5,'Divya','Nair','divya@example.com','2022-05-02',41000,40,4),
 (6,'Suresh','Babu','suresh@example.com','2017-09-18',83000,50,1),
 (7,'Priya','Sharma','priya@example.com','2023-02-27',39000,20,2),
 (8,'Arjun','Pillai','arjun@example.com','2020-12-05',58000,10,3),
 (9,'Lakshmi','Devi','lakshmi@example.com','2019-04-14',67000,30,4),
 (10,'Vikram','Singh',NULL,'2024-01-08',45000,50,6);
CREATE TABLE customers (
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
);
INSERT INTO customers (customer_name, email, city) VALUES
 ('Anitha Stores','anitha@shop.com','Coimbatore'),
 ('Bala Traders','bala@traders.com','Chennai'),
 ('Chitra Textiles','chitra@textiles.com','Madurai'),
 ('Deepak Electronics','deepak@elec.com','Coimbatore');
INSERT INTO orders (customer_id, order_date, amount, status) VALUES
 (1,'2026-10-01',2500.00,'Delivered'),
 (1,'2026-10-12',1200.00,'Pending'),
 (2,'2026-10-05',8000.00,'Delivered'),
 (2,'2026-10-20',450.00,'Cancelled'),
 (3,'2026-10-18',3100.00,'Shipped');
`,
    },

    select_db: {
      days: 'Day 4',
      title: 'SELECT practice',
      desc: 'One employees table (emp_name, department, salary, city, hire_date). Anitha has a NULL salary on purpose.',
      sql: `
CREATE TABLE employees (
  emp_id INT PRIMARY KEY,
  emp_name VARCHAR(50),
  department VARCHAR(30),
  salary DECIMAL(10,2),
  city VARCHAR(30),
  hire_date DATE
);
INSERT INTO employees VALUES
 (1,'Arun','IT',55000,'Coimbatore','2022-03-15'),
 (2,'Meena','HR',42000,'Chennai','2021-07-01'),
 (3,'Karthik','IT',68000,'Bangalore','2020-01-20'),
 (4,'Divya','Finance',51000,'Coimbatore','2023-05-10'),
 (5,'Suresh','IT',47000,'Chennai','2022-11-25'),
 (6,'Priya','HR',39000,'Madurai','2024-02-14'),
 (7,'Rahul','Finance',72000,'Bangalore','2019-09-03'),
 (8,'Anitha','IT',NULL,'Coimbatore','2024-06-30');
`,
    },

    agg_db: {
      days: 'Day 5',
      title: 'Aggregates',
      desc: 'employees_day5: 10 people with salary and bonus (some bonuses are NULL).',
      sql: `
CREATE TABLE employees_day5 (
  emp_id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(50),
  department VARCHAR(30),
  city VARCHAR(30),
  salary INT,
  bonus INT
);
INSERT INTO employees_day5 (name, department, city, salary, bonus) VALUES
 ('Arun','IT','Chennai',50000,5000), ('Bala','IT','Coimbatore',65000,NULL),
 ('Charu','HR','Chennai',40000,2000), ('Divya','HR','Madurai',42000,NULL),
 ('Elan','Finance','Chennai',58000,4000),('Farah','Finance','Coimbatore',61000,6000),
 ('Gokul','IT','Chennai',72000,7000), ('Hema','Sales','Madurai',35000,1500),
 ('Ilan','Sales','Chennai',38000,NULL), ('Janani','IT','Madurai',55000,3000);
`,
    },

    join_db: {
      days: 'Day 6',
      title: 'Joins',
      desc: 'departments, employees, projects. Legal has no staff, Ilan has no department, Audit has no department.',
      sql: `
CREATE TABLE departments (dept_id INT PRIMARY KEY, dept_name VARCHAR(30), location VARCHAR(30));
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
INSERT INTO projects VALUES (101,'Website',1),(102,'Payroll',3),(103,'Campaign',4),(104,'Audit',NULL);
`,
    },

    subquery_db: {
      days: 'Day 7',
      title: 'Subqueries',
      desc: 'departments and employees (emp_name, salary, dept_id, manager_id). Sales and Legal have no staff.',
      sql: `
CREATE TABLE departments (dept_id INT PRIMARY KEY, dept_name VARCHAR(30) NOT NULL);
CREATE TABLE employees (
  emp_id INT PRIMARY KEY, emp_name VARCHAR(50) NOT NULL, salary DECIMAL(10,2),
  dept_id INT, manager_id INT,
  FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);
INSERT INTO departments VALUES (10,'IT'),(20,'HR'),(30,'Finance'),(40,'Sales'),(50,'Legal');
INSERT INTO employees (emp_id, emp_name, salary, dept_id, manager_id) VALUES
 (1,'Arun',60000,10,NULL),(2,'Bala',65000,10,1),(3,'Charu',40000,20,1),
 (4,'Divya',40000,20,3),(5,'Elan',58000,30,1),
 (6,'Farah',70000,20,1),(7,'Gokul',38000,10,2),(8,'Hema',52000,30,4);
`,
    },

    view_db: {
      days: 'Day 8',
      title: 'Views and indexes',
      desc: 'Same data as Day 7, in its own database, so your views and indexes stay separate.',
      sql: `
CREATE TABLE departments (dept_id INT PRIMARY KEY, dept_name VARCHAR(30) NOT NULL);
CREATE TABLE employees (
  emp_id INT PRIMARY KEY, emp_name VARCHAR(50) NOT NULL, salary DECIMAL(10,2),
  dept_id INT, manager_id INT, FOREIGN KEY (dept_id) REFERENCES departments(dept_id)
);
INSERT INTO departments VALUES (10,'IT'),(20,'HR'),(30,'Finance'),(40,'Sales'),(50,'Legal');
INSERT INTO employees (emp_id, emp_name, salary, dept_id, manager_id) VALUES
 (1,'Arun',60000,10,NULL),(2,'Bala',65000,10,1),(3,'Charu',40000,20,1),(4,'Divya',40000,20,3),
 (5,'Elan',58000,30,1),(6,'Farah',70000,20,1),(7,'Gokul',38000,10,2),(8,'Hema',52000,30,4);
`,
    },

    day9_db: {
      days: 'Day 9',
      title: 'Procedures and transactions',
      desc: 'employees (emp_name, department, salary) and a bank-style accounts table with a CHECK on balance.',
      sql: `
CREATE TABLE employees (
  emp_id INT PRIMARY KEY AUTO_INCREMENT, emp_name VARCHAR(50),
  department VARCHAR(30), salary DECIMAL(10,2)
);
INSERT INTO employees (emp_name, department, salary) VALUES
 ('Anu','IT',50000),('Ravi','HR',40000),('Meena','IT',60000),('Karthik','Finance',55000);
CREATE TABLE accounts (
  acc_id INT PRIMARY KEY, holder VARCHAR(30) NOT NULL,
  balance DECIMAL(10,2) NOT NULL,
  CONSTRAINT chk_balance CHECK (balance >= 0)
);
INSERT INTO accounts VALUES (1,'Anu',10000),(2,'Ravi',5000);
`,
    },

    soc_lab: {
      days: 'Cyber labs',
      title: 'SOC log lab',
      desc: 'auth_logs (logins), ioc_ips (threat intel), assets and edr_agents. Safe documentation IPs only.',
      sql: `
CREATE TABLE auth_logs (
  log_id INT AUTO_INCREMENT PRIMARY KEY,
  event_time DATETIME NOT NULL, username VARCHAR(30), src_ip VARCHAR(15), status VARCHAR(10),
  INDEX idx_ip_time (src_ip, event_time)
);
INSERT INTO auth_logs (event_time, username, src_ip, status) VALUES
 ('2026-11-20 09:00:01','admin','203.0.113.10','FAILED'),('2026-11-20 09:00:03','admin','203.0.113.10','FAILED'),
 ('2026-11-20 09:00:05','root','203.0.113.10','FAILED'),('2026-11-20 09:00:07','test','203.0.113.10','FAILED'),
 ('2026-11-20 09:00:09','admin','203.0.113.10','FAILED'),('2026-11-20 09:00:11','admin','203.0.113.10','FAILED'),
 ('2026-11-20 09:15:00','asha','10.0.0.15','FAILED'),('2026-11-20 09:15:20','asha','10.0.0.15','SUCCESS'),
 ('2026-11-20 10:02:00','ravi','10.0.0.22','SUCCESS'),
 ('2026-11-20 10:30:00','meena','198.51.100.7','FAILED'),('2026-11-20 10:30:30','karthik','198.51.100.7','FAILED'),
 ('2026-11-20 10:31:00','priya','198.51.100.7','FAILED'),('2026-11-20 10:31:30','ravi','198.51.100.7','FAILED'),
 ('2026-11-20 10:32:00','asha','198.51.100.7','SUCCESS');
CREATE TABLE ioc_ips (ip VARCHAR(15) PRIMARY KEY, threat VARCHAR(40));
INSERT INTO ioc_ips VALUES ('203.0.113.10','Known scanner'),('192.0.2.99','C2 server');
CREATE TABLE assets (host_id INT PRIMARY KEY, hostname VARCHAR(30));
CREATE TABLE edr_agents (agent_id INT PRIMARY KEY AUTO_INCREMENT, host_id INT);
INSERT INTO assets VALUES (1,'web-01'),(2,'db-01'),(3,'hr-laptop'),(4,'dev-vm');
INSERT INTO edr_agents (host_id) VALUES (1),(2);
`,
    },

    shop_db: {
      days: 'SQLi lab',
      title: 'Vulnerable shop (practice target)',
      desc: 'A fake web shop: users with password hashes, products. The SQL injection lab attacks this, then fixes it.',
      sql: `
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(30) NOT NULL UNIQUE,
  password_hash CHAR(64) NOT NULL,
  role VARCHAR(10) NOT NULL DEFAULT 'customer',
  email VARCHAR(100)
);
INSERT INTO users (username, password_hash, role, email) VALUES
 ('admin',   SHA2('Adm1n#2026',256), 'admin',    'admin@shop.example'),
 ('asha',    SHA2('sunflower',256),  'customer', 'asha@shop.example'),
 ('ravi',    SHA2('ravi@123',256),   'customer', 'ravi@shop.example'),
 ('support', SHA2('Supp0rt!',256),   'staff',    'support@shop.example');
CREATE TABLE products (
  product_id INT PRIMARY KEY,
  name VARCHAR(50),
  category VARCHAR(20),
  price DECIMAL(10,2),
  is_public TINYINT DEFAULT 1
);
INSERT INTO products VALUES
 (1,'USB-C cable','gadgets',299,1),(2,'Wireless mouse','gadgets',799,1),
 (3,'Laptop stand','office',1499,1),(4,'Notebook pack','office',199,1),
 (5,'Prototype drone (internal)','gadgets',99999,0);
`,
    },
  };

  QC.DATASET_ORDER = ['company_db', 'select_db', 'agg_db', 'join_db', 'subquery_db', 'view_db', 'day9_db', 'soc_lab', 'shop_db'];
})();
