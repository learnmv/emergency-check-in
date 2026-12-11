import { CircleMarker, MapContainer, Popup, TileLayer, ZoomControl, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

const SAN_FRANCISCO = [37.7749, -122.4194]

const markerColor = (status) => status === 'needs help' ? '#d1765d' : '#4d9b73'

function LocateControl() {
  const map = useMap()
  function locate() {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(({ coords }) => map.flyTo([coords.latitude, coords.longitude], 14, { duration: 1 }))
  }
  return <button className="map-locate" type="button" onClick={locate}><span>⌖</span> Center on me</button>
}

export default function IncidentMap({ checkins, resources = [], selectedId, onSelect }) {
  return <div className="incident-map" aria-label="Live incident map of San Francisco">
    <MapContainer center={SAN_FRANCISCO} zoom={12} scrollWheelZoom={false} zoomControl={false}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ZoomControl position="bottomright" />
      <LocateControl />
      {resources.map((resource) => <CircleMarker
        key={`resource-${resource.id || resource.name}`}
        center={[resource.latitude, resource.longitude]}
        radius={7}
        pathOptions={{ color: '#547396', fillColor: '#dfeaf7', fillOpacity: 1, weight: 2 }}
      >
        <Popup><strong>{resource.name}</strong><br /><span>{resource.category} · {resource.address}</span><br /><small>{resource.detail}</small></Popup>
      </CircleMarker>)}
      {checkins.filter((item) => item.latitude && item.longitude).map((item) => <CircleMarker
        key={item.id}
        center={[item.latitude, item.longitude]}
        radius={selectedId === item.id ? 11 : 8}
        eventHandlers={{ click: () => onSelect?.(item.id) }}
        pathOptions={{ color: markerColor(item.status), fillColor: markerColor(item.status), fillOpacity: .92, weight: selectedId === item.id ? 4 : 2 }}
      >
        <Popup><strong>{item.name}</strong><br /><span>{item.status === 'safe' ? 'Safe' : 'Needs help'} · {item.neighborhood}</span><br /><small>{item.note}</small></Popup>
      </CircleMarker>)}
    </MapContainer>
    <div className="map-legend"><span><i className="legend-dot safe-dot" /> Safe</span><span><i className="legend-dot help-dot" /> Needs help</span><span><i className="legend-dot resource-dot" /> Resource</span></div>
  </div>
}
