/* python3 scripts/santa-roster.py roster.pdf | node --env-file=.env scripts/import-santa.cjs */
const fs = require('node:fs');
const mysql = require('mysql2/promise');

async function run() {
  const people = JSON.parse(fs.readFileSync(0, 'utf8'));
  if (people.length < 2 || new Set(people.map(p => p.name)).size !== people.length)
    throw Error('Need at least two distinct employees');
  const db = await mysql.createConnection({
    host: process.env.MYSQL_HOST || 'localhost', database: process.env.MYSQL_DATABASE || 'gcc_circle',
    user: process.env.MYSQL_USER, password: process.env.MYSQL_PASSWORD
  });
  try {
    await db.query(`CREATE TABLE IF NOT EXISTS santa_employees (
      id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(180) UNIQUE NOT NULL,
      address TEXT NOT NULL, phones JSON NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    await db.query(`CREATE TABLE IF NOT EXISTS santa_draws (
      giver INT PRIMARY KEY, recipient INT UNIQUE NOT NULL, name VARCHAR(180) NOT NULL,
      address TEXT NOT NULL, phones JSON NOT NULL, revealed_at TIMESTAMP NULL DEFAULT NULL,
      FOREIGN KEY (giver) REFERENCES santa_employees(id),
      FOREIGN KEY (recipient) REFERENCES santa_employees(id), CHECK (giver <> recipient)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    await db.beginTransaction();
    const [existing] = await db.query('SELECT id FROM santa_employees FOR UPDATE');
    if (existing.length) throw Error('Roster already imported');
    for (const person of people) {
      await db.execute('INSERT INTO santa_employees (name,address,phones) VALUES (?,?,?)',
        [person.name,person.address,JSON.stringify(person.phones)]);
    }
    const [rows] = await db.query('SELECT name,address,phones FROM santa_employees ORDER BY id');
    for (const [i,row] of rows.entries()) {
      const phones = typeof row.phones === 'string' ? JSON.parse(row.phones) : row.phones;
      if (JSON.stringify({name:row.name,address:row.address,phones}) !== JSON.stringify(people[i]))
        throw Error('Roster verification failed');
    }
    await db.commit();
    console.log('Verified employees:', rows.length, 'Phones:', people.flatMap(p=>p.phones).length);
  } catch (error) {
    await db.rollback();
    throw error;
  } finally { await db.end(); }
}
run().catch(error => {console.error(error.code || error.message); process.exitCode = 1;});
