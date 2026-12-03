import { NextResponse } from 'next/server'
import { apiFetchResponse } from '@/lib/api'

export async function GET(request: Request) {
  const search = new URL(request.url).search
  const response = await apiFetchResponse(`/invoices/export${search}`)

  if (!response.ok) {
    return NextResponse.json({ error: 'EXPORT_FAILED' }, { status: response.status })
  }

  const csv = await response.text()
  return new NextResponse(csv, {
    status: 200,
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="factures.csv"',
    },
  })
}
