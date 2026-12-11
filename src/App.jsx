import { useEffect, useMemo, useState } from 'react'
import { Activity, Bell, Check, ChevronDown, CircleHelp, MapPin, MessageSquare, Radio, ShieldCheck, Users, Sparkles, RefreshCw } from 'lucide-react'
import { supabase } from './lib/supabase.js'
import IncidentMap from './IncidentMap.jsx'

const seedCheckins = [
  { id: '1', name: 'Maya R.', neighborhood: 'Mission District', status: 'safe', note: 'Sheltering with two neighbors. We have water and power.', latitude: 37.7599, longitude: -122.4148, time: '2 min ago', initials: 'MR', color: 'coral' },
  { id: '2', name: 'Jordan K.', neighborhood: 'SOMA', status: 'safe', note: 'Safe at home. Cell service is intermittent.', latitude: 37.7785, longitude: -122.4056, time: '4 min ago', initials: 'JK', color: 'blue' },
  { id: '3', name: 'Lena P.', neighborhood: 'Bernal Heights', status: 'needs help', note: 'Looking for medication pickup near Cortland Ave.', latitude: 37.7428, longitude: -122.4148, time: '7 min ago', initials: 'LP', color: 'gold' },
]

const seedResources = [
  { id: 'r1', name: 'Mission High Shelter', category: 'shelter', address: '3750 18th St', latitude: 37.7614, longitude: -122.4238, detail: 'Open · capacity available' },
  { id: 'r2', name: 'Zuckerberg General', category: 'hospital', address: '1001 Potrero Ave', latitude: 37.7562, longitude: -122.4065, detail: 'Emergency department' },
  { id: 'r3', name: 'SOMA Charging Hub', category: 'charging', address: '350 8th St', latitude: 37.7741, longitude: -122.4106, detail: 'Phone charging and water' },
]

function approximateCoordinate(value) {
  return Math.round(value * 1000) / 1000
}

function formatCheckin(row, time = 'recently') {
  return { ...row, time, initials: row.name.split(' ').map((part) => part[0]).join('').slice(0, 2), color: 'blue' }
}

function App() {
  const [checkins, setCheckins] = useState(seedCheckins)
  const [activeTab, setActiveTab] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [neighborhood, setNeighborhood] = useState('')
  const [status, setStatus] = useState('safe')
  const [note, setNote] = useState('')
  const [live, setLive] = useState(Boolean(supabase))
  const [selectedId, setSelectedId] = useState(null)
  const [resources, setResources] = useState(seedResources)
  const [resourceCategory, setResourceCategory] = useState('all')
  const [location, setLocation] = useState(null)
  const [locationStatus, setLocationStatus] = useState('')
  const [acknowledged, setAcknowledged] = useState(() => new Set())
  const [syncMessage, setSyncMessage] = useState(supabase ? 'Syncing live check-ins…' : 'Preview mode · add Supabase keys to enable live data')
  const [briefing, setBriefing] = useState(null)
  const [briefingState, setBriefingState] = useState('idle')
  const [briefingError, setBriefingError] = useState('')

  useEffect(() => {
    if (!supabase) return
    let mounted = true
    supabase.from('checkins').select('*').order('created_at', { ascending: false }).limit(50).then(({ data, error }) => {
      if (!mounted) return
      if (error) { setSyncMessage('Could not load live data · showing preview markers'); return }
      if (!data) return
      setCheckins(data.map((row) => formatCheckin(row)))
      setSyncMessage('Live data synced')
    })
    supabase.from('incident_resources').select('*').order('name').then(({ data }) => {
      if (mounted && data?.length) setResources(data)
    })
    const channel = supabase.channel('public:checkins')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'checkins' }, ({ eventType, new: row, old }) => {
        setCheckins((current) => {
          if (eventType === 'INSERT') return current.some((item) => String(item.id) === String(row.id)) ? current : [formatCheckin(row, 'just now'), ...current]
          if (eventType === 'UPDATE') return current.map((item) => String(item.id) === String(row.id) ? formatCheckin(row, 'just now') : item)
          if (eventType === 'DELETE') return current.filter((item) => String(item.id) !== String(old.id))
          return current
        })
      })
      .subscribe((channelStatus) => setLive(channelStatus === 'SUBSCRIBED'))
    return () => { mounted = false; supabase.removeChannel(channel) }
  }, [])

  const filtered = useMemo(() => activeTab === 'all' ? checkins : checkins.filter((item) => item.status === activeTab), [activeTab, checkins])
  const safeCount = checkins.filter((item) => item.status === 'safe').length
  const helpCount = checkins.filter((item) => item.status === 'needs help').length
  const visibleResources = resourceCategory === 'all' ? resources : resources.filter((resource) => resource.category === resourceCategory)

  async function submitCheckin(event) {
    event.preventDefault()
    if (!name.trim() || !neighborhood.trim()) return
    const record = { name: name.trim(), neighborhood: neighborhood.trim(), status, note: note.trim() || 'No additional message.', latitude: location?.latitude, longitude: location?.longitude, location_visibility: location ? 'approximate' : 'hidden', time: 'just now', initials: name.trim().split(' ').map((part) => part[0]).join('').slice(0, 2), color: 'green' }
    if (supabase) {
      const { data, error } = await supabase.from('checkins').insert({ name: record.name, neighborhood: record.neighborhood, status: record.status, note: record.note, latitude: record.latitude, longitude: record.longitude, location_visibility: record.location_visibility }).select().single()
      if (error) { window.alert('Could not save your check-in. Please try again.'); return }
      if (data) record.id = data.id
    }
    setCheckins((current) => [record, ...current])
    setName(''); setNeighborhood(''); setNote(''); setStatus('safe'); setLocation(null); setLocationStatus(''); setShowForm(false)
  }

  function useMyLocation() {
    if (!navigator.geolocation) { setLocationStatus('Location is not available in this browser.'); return }
    setLocationStatus('Finding your approximate area…')
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setLocation({ latitude: approximateCoordinate(coords.latitude), longitude: approximateCoordinate(coords.longitude) })
      setLocationStatus('Approximate location attached · precise coordinates are never stored.')
    }, () => setLocationStatus('Location permission was declined. You can still check in without it.'))
  }

  function toggleAcknowledge(id) {
    setAcknowledged((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  async function generateBriefing() {
    if (!checkins.length || briefingState === 'loading') return
    setBriefingState('loading')
    setBriefingError('')
    try {
      const result = await fetch('/api/briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkins: checkins.slice(0, 40).map(({ neighborhood: area, status: currentStatus, note: message, created_at: createdAt }) => ({ neighborhood: area, status: currentStatus, note: message, created_at: createdAt })) }),
      })
      const data = await result.json()
      if (!result.ok) throw new Error(data.error || 'Could not create the incident briefing.')
      setBriefing(data)
      setBriefingState('ready')
    } catch (error) {
      setBriefingError(error.message || 'Could not create the incident briefing.')
      setBriefingState('error')
    }
  }

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark"><Radio size={18} /></div><div><strong>SignalSafe</strong><span>community emergency check-ins</span></div></div>
      <div className="top-actions"><span className="live-pill"><span className="pulse-dot" /> {live ? 'Live updates on' : 'Preview mode'}</span><button className="icon-button" aria-label="Notifications"><Bell size={18} /></button><div className="avatar">Y</div></div>
    </header>
    <main>
      <section className="incident-banner"><div className="incident-icon"><Activity size={22} /></div><div className="incident-copy"><div className="eyebrow">ACTIVE INCIDENT <span>•</span> SAN FRANCISCO</div><h1>Earthquake response</h1><p>Stay connected. Share your status so neighbors know who is safe and who needs support.</p></div><button className="incident-menu">View details <ChevronDown size={16} /></button></section><div className="sync-message" role="status"><span className={live ? 'sync-dot live' : 'sync-dot'} />{syncMessage}</div>
      <section className="briefing-panel"><div className="briefing-heading"><div className="briefing-icon"><Sparkles size={17} /></div><div><div className="eyebrow">AI INCIDENT BRIEFING</div><h2>Understand the latest reports</h2></div><button className="briefing-button" onClick={generateBriefing} disabled={briefingState === 'loading' || !checkins.length}><RefreshCw size={14} className={briefingState === 'loading' ? 'spinning' : ''} />{briefing ? 'Refresh briefing' : 'Generate briefing'}</button></div>{briefingState === 'idle' && <p className="briefing-hint">Create a concise summary of recent check-ins and reported needs. It uses community reports only.</p>}{briefingState === 'loading' && <p className="briefing-hint" role="status">Reviewing recent community reports…</p>}{briefingState === 'error' && <p className="briefing-error" role="alert">{briefingError}</p>}{briefing && <div className="briefing-result"><p className="briefing-summary">{briefing.summary}</p>{briefing.needs?.length > 0 && <div className="briefing-tags"><strong>Reported needs</strong>{briefing.needs.map((need) => <span key={need}>{need}</span>)}</div>}{briefing.neighborhoods?.length > 0 && <div className="briefing-tags"><strong>Areas mentioned</strong>{briefing.neighborhoods.map((area) => <span key={area}>{area}</span>)}</div>}<p className="briefing-caveat">{briefing.caveat}</p></div>}</section>
      <section className="map-panel"><div className="section-heading"><div><div className="eyebrow">LIVE INCIDENT MAP</div><h2>See where support is needed</h2></div><span className="map-caption"><span className="pulse-dot" /> updates every few seconds</span></div><div className="map-filters">{[['all', 'All resources'], ['shelter', 'Shelters'], ['hospital', 'Hospitals'], ['charging', 'Charging']].map(([value, label]) => <button key={value} className={resourceCategory === value ? 'map-filter active' : 'map-filter'} onClick={() => setResourceCategory(value)}>{label}</button>)}</div><IncidentMap checkins={filtered} resources={visibleResources} selectedId={selectedId} onSelect={setSelectedId} /></section>
      <section className="stats-grid"><div className="stat-card"><div className="stat-icon green"><ShieldCheck size={20} /></div><div><span>Checked in safe</span><strong>{safeCount + 124}</strong><small><span className="up">↗ 18%</span> since last hour</small></div></div><div className="stat-card"><div className="stat-icon coral"><CircleHelp size={20} /></div><div><span>Need support</span><strong>{helpCount + 8}</strong><small>2 requests nearby</small></div></div><div className="stat-card"><div className="stat-icon blue"><Users size={20} /></div><div><span>Community online</span><strong>248</strong><small><span className="up">●</span> updating live</small></div></div></section>
      <section className="content-grid"><div className="feed-panel"><div className="section-heading"><div><div className="eyebrow">COMMUNITY FEED</div><h2>Latest check-ins</h2></div><button className="primary-button" onClick={() => setShowForm(true)}><Check size={17} /> Check in now</button></div><div className="filter-row">{[['all', 'All updates'], ['safe', 'Safe'], ['needs help', 'Needs help']].map(([value, label]) => <button key={value} className={activeTab === value ? 'filter active' : 'filter'} onClick={() => setActiveTab(value)}>{label}{value === 'all' ? ` ${checkins.length + 132}` : ''}</button>)}</div><div className="feed-list">{filtered.map((item) => <article className="checkin-card" key={item.id}><div className={`person-avatar ${item.color}`}>{item.initials}</div><div className="checkin-body"><div className="checkin-top"><div><strong>{item.name}</strong><span className={`status-tag ${item.status === 'safe' ? 'safe' : 'help'}`}>{item.status === 'safe' ? 'Safe' : 'Needs help'}</span></div><time>{item.time}</time></div><div className="location"><MapPin size={14} /> {item.neighborhood}</div><p>{item.note}</p><div className="card-actions"><button><MessageSquare size={14} /> Reply</button><button className={acknowledged.has(item.id) ? 'acknowledged' : ''} onClick={() => toggleAcknowledge(item.id)}><Check size={14} /> {acknowledged.has(item.id) ? 'Acknowledged' : 'Acknowledge'}</button></div></div></article>)}</div></div><aside className="aside-panel"><div className="section-heading compact"><div><div className="eyebrow">YOUR STATUS</div><h2>Let people know</h2></div></div><div className="status-preview"><div className="big-check"><Check size={25} /></div><strong>Not checked in yet</strong><p>A quick update helps your circle stay calm and coordinated.</p><button className="secondary-button" onClick={() => setShowForm(true)}>Share my status</button></div><div className="safety-note"><ShieldCheck size={18} /><div><strong>Your privacy matters</strong><p>Only your first name and neighborhood are shown publicly.</p></div></div></aside></section>
      <footer><span><Radio size={14} /> SignalSafe is a community coordination tool, not an emergency service.</span><span>Powered by <strong>Supabase</strong> · <a href="https://github.com/learnmv/emergency-check-in">Open source</a></span></footer>
    </main>
    {showForm && <div className="modal-backdrop" onClick={() => setShowForm(false)}><div className="modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setShowForm(false)}>×</button><div className="eyebrow">QUICK CHECK-IN</div><h2>How are you doing?</h2><p className="modal-subtitle">Your update will appear in the community feed.</p><form onSubmit={submitCheckin}><label>Name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="First name or initials" required /></label><label>Neighborhood<input value={neighborhood} onChange={(event) => setNeighborhood(event.target.value)} placeholder="e.g. Noe Valley" required /></label><label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="safe">I’m safe</option><option value="needs help">I need help</option></select></label><label>Message <span className="optional">optional</span><textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Anything neighbors should know?" rows="3" /></label><div className="location-sharing"><div><strong>Share approximate location</strong><span>{locationStatus || 'Rounds your location to a neighborhood-level point.'}</span></div><button type="button" className="location-button" onClick={useMyLocation}><MapPin size={14} /> {location ? 'Location added' : 'Use my location'}</button></div><button className="primary-button full" type="submit"><Check size={17} /> Post check-in</button></form></div></div>}
  </div>
}

export default App
