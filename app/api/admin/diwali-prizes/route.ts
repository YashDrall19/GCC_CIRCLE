import type { RowDataPacket } from 'mysql2';
import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { DIWALI_PRIZES, ensureDiwaliClaimsTable } from '@/lib/diwali-prizes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type DiwaliClaimRow = RowDataPacket & {
  participant_id: string;
  prize_number: number;
};

export async function GET() {
  try {
    await ensureDiwaliClaimsTable();
    const [rows] = await db.execute<DiwaliClaimRow[]>(
      `SELECT participant_id, prize_number
       FROM diwali_wheel_claims
       ORDER BY created_at DESC`
    );

    return NextResponse.json({
      success: true,
      data: rows.map((row) => {
        const number = Number(row.prize_number);
        return {
          name: row.participant_id,
          number,
          prize: DIWALI_PRIZES[number - 1] || 'No prize',
        };
      }),
    });
  } catch (error) {
    console.error('Get Diwali prize claims error:', error);
    return NextResponse.json(
      { success: false, error: 'Could not load Diwali prize claims.' },
      { status: 500 }
    );
  }
}
