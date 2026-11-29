import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = getDb();
  db.prepare("DELETE FROM journal_entries WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
