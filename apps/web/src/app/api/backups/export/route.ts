import { NextResponse } from 'next/server'
import { apiFetch } from '@/lib/api'

export async function GET() {
  try {
    const snapshot = await apiFetch<Record<string, unknown>>('/backups/export')
    const date = new Date().toISOString().slice(0, 10)
    return new NextResponse(JSON.stringify(snapshot, null, 2), {
      status: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'content-disposition': `attachment; filename="mizan-backup-${date}.json"`,
      },
    })
  } catch {
    return NextResponse.json({ error: 'EXPORT_FAILED' }, { status: 502 })
  }
}
