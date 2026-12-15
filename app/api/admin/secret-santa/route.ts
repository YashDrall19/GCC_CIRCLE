import { NextResponse } from 'next/server';
import { hasAdminSession } from '@/lib/admin-session';
import db from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const headers = { 'Cache-Control': 'private, no-store' };
  try {
    if (!(await hasAdminSession(request))) {
      return NextResponse.json({error: 'Please sign in again.'}, { status: 401, headers });
    }
    const [data] = await db.query(`
      SELECT e.id, e.name AS giver, d.name AS recipient, d.revealed_at
      FROM santa_employees e LEFT JOIN santa_draws d ON d.giver = e.id
      ORDER BY e.name, e.id
    `);
    return NextResponse.json({data}, {headers});
  } catch {
    return NextResponse.json({error:'Unable to load assignments.'}, {status:503, headers});
  }
}
