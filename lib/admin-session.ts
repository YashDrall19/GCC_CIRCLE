import { createHash } from 'node:crypto';
import type { RowDataPacket } from 'mysql2';
import db from './db';

function digest(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function readToken(request: Request) {
  return request.headers.get('authorization')?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
}

async function ensureSessions() {
  await db.query(`CREATE TABLE IF NOT EXISTS gcc_admin_sessions (
    token_hash CHAR(64) PRIMARY KEY,
    user_id BIGINT NOT NULL,
    expires_at DATETIME NOT NULL,
    INDEX (expires_at)
  ) ENGINE=InnoDB`);
}

export async function saveSession(userId: number, token: string) {
  await ensureSessions();
  await db.query('DELETE FROM gcc_admin_sessions WHERE expires_at <= UTC_TIMESTAMP()');
  await db.execute(
    'INSERT INTO gcc_admin_sessions VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL 12 HOUR)',
    [digest(token), userId]
  );
}

export async function hasAdminSession(request: Request) {
  const token = readToken(request);
  if (!token) return false;
  try {
    const [rows] = await db.execute<RowDataPacket[]>(
      `SELECT u.id FROM gcc_admin_sessions s JOIN users u ON s.user_id=u.id
       WHERE s.token_hash=? AND s.expires_at > UTC_TIMESTAMP() AND u.role IN ('admin','superadmin')`,
      [digest(token)]
    );
    return rows.length === 1;
  } catch (error) {
    // A login issued before server-side sessions were introduced needs renewing.
    if ((error as {code?: string}).code === 'ER_NO_SUCH_TABLE') return false;
    throw error;
  }
}

export async function revokeSession(request: Request) {
  const token = readToken(request);
  if (token) await db.execute('DELETE FROM gcc_admin_sessions WHERE token_hash=?', [digest(token)]);
}
