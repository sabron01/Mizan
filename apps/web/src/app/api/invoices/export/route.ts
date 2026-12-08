import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { apiFetchResponse } from '@/lib/api'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const params = new URLSearchParams(url.searchParams)
  if (!params.get('locale')) {
    const cookieStore = await cookies()
    const locale = cookieStore.get('NEXT_LOCALE')?.value === 'ar' ? 'ar' : 'fr'
    params.set('locale', locale)
  }

  const response = await apiFetchResponse(`/invoices/export?${params.toString()}`)

  if (!response.ok) {
    return NextResponse.json({ error: 'EXPORT_FAILED' }, { status: response.status })
  }

  const csv = await response.text()
  const filename = params.get('locale') === 'ar' ? 'fawatir.csv' : 'factures.csv'
  return new NextResponse(csv, {
    status: 200,
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${filename}"`,
    },
  })
}
