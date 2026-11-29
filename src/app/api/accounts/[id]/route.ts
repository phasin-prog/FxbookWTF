import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json();
  const db = getDb();

  const existing = db.prepare("SELECT * FROM accounts WHERE id = ?").get(id);
  if (!existing) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const fields: string[] = [];
  const values: (string | number)[] = [];

  for (const key of [
    "name",
    "is_public",
    "hide_balance",
    "hide_lots",
    "auto_sync_hours",
  ] as const) {
    if (body[key] !== undefined) {
      fields.push(`${key} = ?`);
      values.push(body[key]);
    }
  }

  if (fields.length > 0) {
    values.push(id);
    db.prepare(`UPDATE accounts SET ${fields.join(", ")} WHERE id = ?`).run(
      ...values
    );
  }

  const updated = db.prepare("SELECT * FROM accounts WHERE id = ?").get(id);
  return NextResponse.json({ account: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = getDb();
  db.prepare("DELETE FROM accounts WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
