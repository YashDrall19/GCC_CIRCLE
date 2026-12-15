import { randomInt } from 'node:crypto';
import { NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2';
import db from '@/lib/db';

function reply(data: object, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    if (body?.action === 'list') {
      const [people] = await db.query<RowDataPacket[]>('SELECT id,name FROM santa_employees ORDER BY name');
      return reply({ people });
    }
    if (body?.action !== 'draw' || !Number.isSafeInteger(body.id) || body.id < 1) {
      return reply({error:'Please select a valid employee.'}, 400);
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      // Serialize the first draw and create the entire cycle so the last giver always has a match.
      const [people] = await conn.query<RowDataPacket[]>('SELECT id FROM santa_employees ORDER BY id FOR UPDATE');
      if (!people.some(person => person.id === body.id)) {
        await conn.rollback();
        return reply({error:'This employee is no longer in the draw.'}, 404);
      }
      const [existing] = await conn.query<RowDataPacket[]>('SELECT giver FROM santa_draws LIMIT 1');
      if (!existing.length && people.length >= 2) {
        for (let i = people.length - 1; i > 0; i--) {
          const j = randomInt(i + 1);
          [people[i],people[j]] = [people[j],people[i]];
        }
        for (const [i, person] of people.entries()) {
          await conn.execute(`INSERT INTO santa_draws (giver,recipient,name,address,phones)
            SELECT ?,id,name,address,phones FROM santa_employees WHERE id=?`,
            [person.id, people[(i+1) % people.length].id]);
        }
      }
      const [rows] = await conn.execute<RowDataPacket[]>('SELECT name,address,phones FROM santa_draws WHERE giver=?',[body.id]);
      if (!rows.length) throw Error('Incomplete draw');
      const {name,address,phones} = rows[0];
      const numbers = typeof phones === 'string' ? JSON.parse(phones) : phones;
      await conn.execute('UPDATE santa_draws SET revealed_at=COALESCE(revealed_at,NOW()) WHERE giver=?',[body.id]);
      await conn.commit();
      return reply({name,address,phones:numbers});
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally { conn.release(); }
  } catch {
    return reply({error:'The gift exchange is unavailable. Please try again shortly.'},503);
  }
}
