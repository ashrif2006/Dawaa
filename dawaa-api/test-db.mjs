import 'dotenv/config';
import pg from 'pg';

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 15000,
});

try {
  await client.connect();
  const res = await client.query('select now()');
  console.log('OK', res.rows[0]);
} catch (e) {
  console.error('FAILED:', e.code, e.message);
} finally {
  await client.end().catch(() => {});
}