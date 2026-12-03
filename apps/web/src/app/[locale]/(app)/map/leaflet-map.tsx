'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export interface MapMarker {
  id: string
  code: string
  sonedeNumber: string | null
  status: string | null
  latitude: number | null
  longitude: number | null
  locationVerified: boolean
}

const STATUS_COLORS: Record<string, string> = {
  active: '#10b981',
  stopped: '#f59e0b',
  cancelled: '#6b7280',
}

const DEFAULT_COLOR = '#0ea5e9'

export function LeafletMap({ markers }: { markers: MapMarker[] }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<{ remove: () => void } | null>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const map = L.map(el).setView([33.86, 10.78], 11)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map)

    for (const m of markers) {
      if (m.latitude == null || m.longitude == null) continue
      const color = STATUS_COLORS[m.status ?? ''] ?? DEFAULT_COLOR
      const layer = L.circleMarker([m.latitude, m.longitude] as [number, number], {
        radius: m.locationVerified ? 8 : 6,
        color,
        weight: 2,
        fillColor: color,
        fillOpacity: 0.85,
      }).addTo(map)
      layer.bindTooltip(m.code, { direction: 'top', offset: [0, -8] })
    }

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [markers])

  if (markers.length === 0) {
    return <div ref={containerRef} className="h-96 w-full rounded-lg border border-slate-200 bg-slate-50" />
  }

  return <div ref={containerRef} className="h-96 w-full rounded-lg border border-slate-200" />
}
