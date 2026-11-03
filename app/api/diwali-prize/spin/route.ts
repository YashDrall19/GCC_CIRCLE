import { randomInt } from 'crypto';
import type { RowDataPacket } from 'mysql2';
import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { DIWALI_PRIZES, ensureDiwaliClaimsTable } from '@/lib/diwali-prizes';

export const runtime = 'nodejs';

const CLAIMS_TABLE = 'diwali_wheel_claims';
const LOCK_NAME = 'talentiser_diwali_wheel';

type ClaimRow = RowDataPacket & { prize_number: number };
type LockRow = RowDataPacket & { acquired: number | null };

const normalizeIdentity = (value: string) =>
  value.trim().toLowerCase().replace(/\s+/g, ' ');

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Please enter a valid name or ID.' }, { status: 400 });
  }

  const rawId =
    body && typeof body === 'object' && 'id' in body && typeof body.id === 'string'
      ? body.id
      : '';
  const participantId = normalizeIdentity(rawId);

  if (!participantId || participantId.length > 60) {
    return NextResponse.json(
      { error: 'Please enter a valid name or ID.' },
      { status: 400 }
    );
  }

  let connection;
  try {
    await ensureDiwaliClaimsTable();
    connection = await db.getConnection();

    const [lockRows] = await connection.query<LockRow[]>(
      'SELECT GET_LOCK(?, 10) AS acquired',
      [LOCK_NAME]
    );

    if (Number(lockRows[0]?.acquired) !== 1) {
      return NextResponse.json({ error: 'Busy, please try again.' }, { status: 503 });
    }

    try {
      const [existingRows] = await connection.execute<ClaimRow[]>(
        `SELECT prize_number FROM ${CLAIMS_TABLE} WHERE participant_id = ?`,
        [participantId]
      );

      const existing = existingRows[0];
      if (existing) {
        const prizeNumber = Number(existing.prize_number);
        return NextResponse.json({
          number: prizeNumber,
          gift: DIWALI_PRIZES[prizeNumber - 1],
          repeat: true,
        });
      }

      const [claimRows] = await connection.query<ClaimRow[]>(
        `SELECT prize_number FROM ${CLAIMS_TABLE}`
      );
      const claimedNumbers = new Set(claimRows.map((row) => Number(row.prize_number)));
      const availableNumbers = Array.from({ length: 62 }, (_, index) => index + 1).filter(
        (prizeNumber) => !claimedNumbers.has(prizeNumber)
      );

      if (availableNumbers.length === 0) {
        return NextResponse.json(
          { error: 'All numbers have been taken.' },
          { status: 410 }
        );
      }

      const prizeNumber = availableNumbers[randomInt(availableNumbers.length)];
      await connection.execute(
        `INSERT INTO ${CLAIMS_TABLE} (participant_id, prize_number) VALUES (?, ?)`,
        [participantId, prizeNumber]
      );

      return NextResponse.json({
        number: prizeNumber,
        gift: DIWALI_PRIZES[prizeNumber - 1],
        repeat: false,
      });
    } finally {
      await connection.query('SELECT RELEASE_LOCK(?)', [LOCK_NAME]);
    }
  } catch (error) {
    console.error('Diwali wheel spin error:', error);
    return NextResponse.json(
      { error: 'We could not save your spin. Please try again.' },
      { status: 500 }
    );
  } finally {
    connection?.release();
  }
}
