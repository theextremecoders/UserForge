import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'
import dayjs from 'dayjs'
import clsx from 'clsx'
import cityTimezones from 'city-timezones'
import tzLookup from 'tz-lookup'
import {
  BoltIcon,
  ClipboardDocumentIcon,
  DocumentTextIcon,
  EnvelopeIcon,
  EyeIcon,
  UserIcon,
  MapPinIcon,
  CalendarIcon,
  KeyIcon,
  PhoneIcon,
  GlobeAltIcon,
  XMarkIcon,
  BookmarkIcon,
  Cog6ToothIcon,
} from '@heroicons/react/24/solid'
import Typewriter from 'typewriter-effect'

const API_URL = '/randomuser-api'
const NATIONALITIES = [
  'AU',
  'BR',
  'CA',
  'CH',
  'DE',
  'DK',
  'ES',
  'FI',
  'FR',
  'GB',
  'IE',
  'IN',
  'IR',
  'MX',
  'NL',
  'NO',
  'NZ',
  'RS',
  'TR',
  'UA',
  'US',
]
const DEFAULT_NATIONALITIES = ['US', 'GB', 'CA']
const THEME_OPTIONS = ['night', 'business', 'dim', 'dracula', 'synthwave']

function formatDate(dateText) {
  if (!dateText) return '-'
  return dayjs(dateText).format('MMM D, YYYY HH:mm')
}

function resolveTimezone(user) {
  const city = user?.location?.city || ''
  const country = user?.location?.country || ''
  const lat = Number(user?.location?.coordinates?.latitude)
  const lon = Number(user?.location?.coordinates?.longitude)

  // Try to resolve via city-timezones using city + country
  try {
    const candidates = (city && cityTimezones.lookupViaCity(city)) || []
    if (Array.isArray(candidates) && candidates.length) {
      const byCountry = candidates.find((c) => c.country && country && c.country.toLowerCase().includes(country.toLowerCase()))
      const pick = byCountry || candidates[0]
      if (pick && pick.timezone) {
        try {
          const parts = new Intl.DateTimeFormat('en-US', { timeZone: pick.timezone, timeZoneName: 'short' }).formatToParts(new Date())
          const tzName = parts.find((p) => p.type === 'timeZoneName')?.value
          return `${pick.timezone} (${tzName || 'UTC'})`
        } catch {
          return pick.timezone
        }
      }
    }
  } catch (e) {
    // ignore and fallback
  }

  // Fallback: use coordinates with tz-lookup
  try {
    if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
      const tz = tzLookup(lat, lon)
      try {
        const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' }).formatToParts(new Date())
        const tzName = parts.find((p) => p.type === 'timeZoneName')?.value
        return `${tz} (${tzName || 'UTC'})`
      } catch {
        return tz
      }
    }
  } catch (e) {
    // ignore
  }

  return 'Unknown'
}

function userMeta(user) {
  const fullName = `${user.name.title} ${user.name.first} ${user.name.last}`.trim()
  const address = `${user.location.street.number} ${user.location.street.name}, ${user.location.city}, ${user.location.state}, ${user.location.country}`
  const coordinates = `${user.location.coordinates.latitude}, ${user.location.coordinates.longitude}`
  const timezone = resolveTimezone(user)
  const idLabel = user.id?.name || 'ID'
  const idValue = user.id?.value || '-'
  const mapsUrl = `https://maps.google.com/?q=${coordinates}`

  return { fullName, address, coordinates, timezone, idLabel, idValue, mapsUrl }
}

function Copyable({ label, value, mono, className, onCopy }) {
  const [showTooltip, setShowTooltip] = useState(false)
  const [pos, setPos] = useState({ left: 0, top: 0 })
  const elRef = useRef(null)
  const hideTimer = useRef(null)

  const showAt = (rect) => {
    setPos({ left: rect.left + rect.width / 2, top: rect.bottom + 8 })
    setShowTooltip(true)
  }

  const handlePointerEnter = () => {
    if (hideTimer.current) { clearTimeout(hideTimer.current); hideTimer.current = null }
    const rect = elRef.current?.getBoundingClientRect()
    if (rect) showAt(rect)
  }

  const handlePointerLeave = () => {
    hideTimer.current = setTimeout(() => setShowTooltip(false), 120)
  }

  const handleTooltipEnter = () => {
    if (hideTimer.current) { clearTimeout(hideTimer.current); hideTimer.current = null }
    setShowTooltip(true)
  }

  const handleTooltipLeave = () => setShowTooltip(false)

  useEffect(() => () => { if (hideTimer.current) clearTimeout(hideTimer.current) }, [])

  return (
    <div
      ref={elRef}
      className={clsx('relative', className)}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onFocus={handlePointerEnter}
      onBlur={handlePointerLeave}
    >
      <div
        className={clsx('truncate', mono && 'font-mono')}
        onClick={() => value && onCopy && onCopy(label, value)}
        role={value ? 'button' : undefined}
        tabIndex={value ? 0 : -1}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); value && onCopy && onCopy(label, value) } }}
        style={{ cursor: value ? 'pointer' : 'default' }}
      >
        {value || '-'}
      </div>

      {value && showTooltip && (
        <div
          role="button"
          tabIndex={0}
          onClick={(e) => { e.stopPropagation(); onCopy && onCopy(label, value) }}
          onPointerEnter={handleTooltipEnter}
          onPointerLeave={handleTooltipLeave}
          onFocus={handleTooltipEnter}
          onBlur={handleTooltipLeave}
          aria-label={`Copy ${label}`}
          style={{ left: pos.left, top: Math.max(8, pos.top) }}
          className="fixed -translate-x-1/2 z-[9999]"
        >
          <div className="flex items-start gap-2 rounded-md bg-base-100 border border-base-300 px-3 py-2 shadow-xl ring-1 ring-base-300 text-xs backdrop-blur-sm max-w-[40rem]">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
              <ClipboardDocumentIcon className="h-4 w-4 text-primary" />
            </div>
            <div className={clsx('text-left text-[13px] text-base-content', mono && 'font-mono')}>
              <div className="font-semibold">Copy</div>
              <div className="mt-1 whitespace-pre-wrap break-words text-[12px] text-base-content/90">'{value}'</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function DataRow({ label, value, mono, onCopy }) {
  return (
    <div className="flex items-center justify-between gap-4 p-2">
      <div className="text-xs text-base-content/60 font-semibold">{label}</div>
      <div className="min-w-0 max-w-[520px] text-right flex items-center justify-end gap-2">
        <div className={clsx('truncate', mono && 'font-mono', 'text-sm text-base-content/90')}> {value || '-'} </div>
        <button
          className="btn btn-ghost btn-xs"
          onClick={() => value && onCopy && onCopy(label, value)}
          aria-label={`Copy ${label}`}
          disabled={!value}
        >
          <ClipboardDocumentIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

function UserCard({ user, onCopy, onOpen, isSaved, onToggleSave }) {
  const { fullName, address, coordinates } = userMeta(user)

  return (
    <article className="relative flex flex-col overflow-hidden rounded-2xl border border-primary/30 bg-base-100 shadow-xl min-h-[320px] group">
      <div className="absolute right-3 top-3 z-10">
        <button
          className={clsx('btn btn-ghost btn-sm btn-circle', isSaved ? 'text-primary' : 'text-base-content/60')}
          onClick={() => onToggleSave && onToggleSave(user)}
          aria-pressed={Boolean(isSaved)}
          aria-label={isSaved ? 'Unsave profile' : 'Save profile'}
        >
          <BookmarkIcon className="h-4 w-4" />
        </button>
      </div>
      <div className="flex flex-col items-center bg-gradient-to-b from-primary/10 to-base-100 p-5 pb-3">
        <div className="avatar mb-2">
          <div className="w-20 h-20 rounded-full ring-4 ring-primary/60 ring-offset-2 ring-offset-base-100 shadow-lg">
            <img src={user.picture.large} alt={fullName} loading="lazy" />
          </div>
        </div>
        <div className="w-full text-center">
          <Copyable label="Full name" value={fullName} onCopy={onCopy} className="text-lg font-bold truncate w-full" />
        </div>
        <div className="mt-1 flex items-center gap-2 text-xs text-base-content/70">
          <EnvelopeIcon className="h-4 w-4 text-base-content/60" />
          <div className="min-w-0 max-w-[160px]">
            <Copyable label="Email" value={user.email} onCopy={onCopy} className="text-xs" />
          </div>
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <span className="badge badge-primary badge-outline text-xs px-2">{user.gender}</span>
          <span className="badge badge-secondary badge-outline text-xs px-2">{user.nat}</span>
          <span className="badge badge-accent badge-outline text-xs px-2">Age {user.dob.age}</span>
        </div>
      </div>
      <div className="flex-1 flex flex-col justify-between px-5 py-3">
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          <div>
            <div className="font-semibold text-base-content/60">Username</div>
            <Copyable label="Username" value={user.login.username} mono onCopy={onCopy} className="font-mono text-base-content/80" />
          </div>
          <div>
            <div className="font-semibold text-base-content/60">Phone</div>
            <Copyable label="Phone" value={user.phone} onCopy={onCopy} />
          </div>
          <div>
            <div className="font-semibold text-base-content/60">Cell</div>
            <Copyable label="Cell" value={user.cell} onCopy={onCopy} />
          </div>
          <div>
            <div className="font-semibold text-base-content/60">City</div>
            <Copyable label="City" value={user.location.city} onCopy={onCopy} />
          </div>
          <div>
            <div className="font-semibold text-base-content/60">State</div>
            <Copyable label="State" value={user.location.state} onCopy={onCopy} />
          </div>
          <div>
            <div className="font-semibold text-base-content/60">Country</div>
            <Copyable label="Country" value={user.location.country} onCopy={onCopy} />
          </div>
          <div className="col-span-2">
            <div className="font-semibold text-base-content/60">Address</div>
            <div className="truncate"><Copyable label="Address" value={address} onCopy={onCopy} /></div>
          </div>
          <div>
            <div className="font-semibold text-base-content/60">Registered</div>
            <Copyable label="Registered" value={formatDate(user.registered.date)} onCopy={onCopy} />
          </div>
          <div>
            <div className="font-semibold text-base-content/60">ID</div>
            <Copyable label="ID" value={user.id?.value || '-'} mono onCopy={onCopy} />
          </div>
        </div>
        <div className="flex items-center justify-center mt-4">
          <button
            className="btn btn-primary btn-md flex items-center gap-2 px-4"
            onClick={onOpen}
            aria-label="View full profile"
            title="View full profile"
          >
            <EyeIcon className="h-5 w-5" />
            <span className="font-semibold">View Profile</span>
          </button>
        </div>
      </div>
    </article>
  )
}

function UserModal({ user, open, onClose, onCopy }) {
  const [activeTab, setActiveTab] = useState('identity')

  useEffect(() => {
    if (user) setActiveTab('identity')
  }, [user])

  if (!open || !user) return null

  const { fullName, address, coordinates, timezone, idLabel, idValue, mapsUrl } = userMeta(user)
  const rawJson = JSON.stringify(user, null, 2)

  const copyAllText = [
    `Name: ${fullName}`,
    `Gender: ${user.gender}`,
    `Email: ${user.email}`,
    `Username: ${user.login.username}`,
    `Phone: ${user.phone}`,
    `Cell: ${user.cell}`,
    `Country: ${user.location.country}`,
    `Address: ${address}`,
    `${idLabel}: ${idValue}`,
    `Nationality: ${user.nat}`,
  ].join('\n')

  return (
    <dialog className="modal modal-open">
      <div className="modal-box w-11/12 max-w-5xl border border-primary/30 bg-base-100 p-0">
        <div className="sticky top-0 z-10 border-b border-base-300 bg-base-100/95 p-5 backdrop-blur">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="avatar">
                <div className="w-18 rounded-full ring ring-primary ring-offset-2 ring-offset-base-100">
                  <img src={user.picture.large} alt={fullName} />
                </div>
              </div>
              <div>
                <h3 className="text-xl font-bold">{fullName}</h3>
                <p className="text-sm text-base-content/70">{user.email}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <div className="badge badge-primary badge-outline">{user.gender}</div>
                  <div className="badge badge-secondary badge-outline">{user.nat}</div>
                  <div className="badge badge-accent badge-outline">Age {user.dob.age}</div>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-sm btn-primary" onClick={() => onCopy('Profile', copyAllText)}>
                <ClipboardDocumentIcon className="mr-2 h-4 w-4" />
                Copy profile
              </button>
              <button className="btn btn-sm btn-outline" onClick={() => onCopy('JSON', rawJson)}>
                <DocumentTextIcon className="mr-2 h-4 w-4" />
                Copy JSON
              </button>
              <button className="btn btn-sm btn-ghost" onClick={onClose}>
                <XMarkIcon className="mr-2 h-4 w-4" />
                Close
              </button>
            </div>
          </div>
        </div>

        <div className="p-5">
          <div role="tablist" className="tabs tabs-box mb-4 w-full bg-base-200 p-1">
            <button
              role="tab"
              className={clsx('tab flex-1', activeTab === 'identity' && 'tab-active')}
              onClick={() => setActiveTab('identity')}
            >
              <UserIcon className="mr-2 h-4 w-4" /> Identity
            </button>
            <button
              role="tab"
              className={clsx('tab flex-1', activeTab === 'contact' && 'tab-active')}
              onClick={() => setActiveTab('contact')}
            >
              <PhoneIcon className="mr-2 h-4 w-4" /> Contact & Location
            </button>
            <button
              role="tab"
              className={clsx('tab flex-1', activeTab === 'account' && 'tab-active')}
              onClick={() => setActiveTab('account')}
            >
              <KeyIcon className="mr-2 h-4 w-4" /> Account
            </button>
            <button
              role="tab"
              className={clsx('tab flex-1', activeTab === 'timeline' && 'tab-active')}
              onClick={() => setActiveTab('timeline')}
            >
              <CalendarIcon className="mr-2 h-4 w-4" /> Timeline & Media
            </button>
          </div>

          {activeTab === 'identity' && (
            <section className="grid gap-2 md:grid-cols-2">
              <DataRow label="Title" value={user.name.title} onCopy={() => onCopy('Title', user.name.title)} />
              <DataRow label="First Name" value={user.name.first} onCopy={() => onCopy('First Name', user.name.first)} />
              <DataRow label="Last Name" value={user.name.last} onCopy={() => onCopy('Last Name', user.name.last)} />
              <DataRow label={idLabel} value={idValue} onCopy={() => onCopy(idLabel, idValue)} />
              <DataRow label="Nationality" value={user.nat} onCopy={() => onCopy('Nationality', user.nat)} />
              <DataRow label="Country" value={user.location.country} onCopy={() => onCopy('Country', user.location.country)} />
            </section>
          )}

          {activeTab === 'contact' && (
            <section className="grid gap-2 md:grid-cols-2">
              <DataRow label="Email" value={user.email} onCopy={() => onCopy('Email', user.email)} />
              <DataRow label="Phone" value={user.phone} onCopy={() => onCopy('Phone', user.phone)} />
              <DataRow label="Cell" value={user.cell} onCopy={() => onCopy('Cell', user.cell)} />
              <DataRow label="Address" value={address} onCopy={() => onCopy('Address', address)} />
              <DataRow label="Coordinates" value={coordinates} onCopy={() => onCopy('Coordinates', coordinates)} mono />
              <DataRow label="Timezone" value={timezone} onCopy={() => onCopy('Timezone', timezone)} />
              <DataRow label="Google Maps" value={mapsUrl} onCopy={() => onCopy('Google Maps URL', mapsUrl)} mono />
            </section>
          )}

          {activeTab === 'account' && (
            <section className="grid gap-2 md:grid-cols-2">
              <DataRow label="Username" value={user.login.username} onCopy={() => onCopy('Username', user.login.username)} mono />
              <DataRow label="Password" value={user.login.password} onCopy={() => onCopy('Password', user.login.password)} mono />
              <DataRow label="UUID" value={user.login.uuid} onCopy={() => onCopy('UUID', user.login.uuid)} mono />
              <DataRow label="Salt" value={user.login.salt} onCopy={() => onCopy('Salt', user.login.salt)} mono />
              <DataRow label="MD5" value={user.login.md5} onCopy={() => onCopy('MD5', user.login.md5)} mono />
              <DataRow label="SHA1" value={user.login.sha1} onCopy={() => onCopy('SHA1', user.login.sha1)} mono />
              <DataRow label="SHA256" value={user.login.sha256} onCopy={() => onCopy('SHA256', user.login.sha256)} mono />
            </section>
          )}

          {activeTab === 'timeline' && (
            <section className="grid gap-2 md:grid-cols-2">
              <DataRow label="DOB" value={formatDate(user.dob.date)} onCopy={() => onCopy('DOB', user.dob.date)} />
              <DataRow label="DOB Age" value={String(user.dob.age)} onCopy={() => onCopy('DOB Age', String(user.dob.age))} />
              <DataRow
                label="Registered"
                value={formatDate(user.registered.date)}
                onCopy={() => onCopy('Registered', user.registered.date)}
              />
              <DataRow
                label="Registered Age"
                value={String(user.registered.age)}
                onCopy={() => onCopy('Registered Age', String(user.registered.age))}
              />
              <DataRow label="Thumbnail" value={user.picture.thumbnail} onCopy={() => onCopy('Thumbnail URL', user.picture.thumbnail)} mono />
              <DataRow label="Medium Photo" value={user.picture.medium} onCopy={() => onCopy('Medium Photo URL', user.picture.medium)} mono />
              <DataRow label="Large Photo" value={user.picture.large} onCopy={() => onCopy('Large Photo URL', user.picture.large)} mono />
            </section>
          )}
        </div>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button onClick={onClose}>close</button>
      </form>
    </dialog>
  )
}

function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('userforge:theme') || 'synthwave'
    } catch {
      return 'synthwave'
    }
  })
  const [highContrast, setHighContrast] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('userforge:highContrast') || 'false')
    } catch {
      return false
    }
  })
  const [users, setUsers] = useState([])
  const [apiInfo, setApiInfo] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [toasts, setToasts] = useState([])

  const showToast = (message, variant = 'success', timeout = 1800) => {
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,6)}`
    setToasts((s) => [...s, { id, message, variant }])
    setTimeout(() => setToasts((s) => s.filter((t) => t.id !== id)), timeout)
  }
  const [selectedUser, setSelectedUser] = useState(null)
  const [savedProfiles, setSavedProfiles] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('userforge:savedProfiles') || '[]')
    } catch {
      return []
    }
  })

  // track cards that are animating out when being removed
  const [removingIds, setRemovingIds] = useState([])
  // track cards whose bookmark was toggled and are pending removal
  const [toggledIds, setToggledIds] = useState([])

  // Footer typing: observe footer and mount Typewriter components when visible
  const footerRef = useRef(null)
  const [footerVisible, setFooterVisible] = useState(false)

  // control icons visibility so they appear with the typing
  const [envelopeVisible, setEnvelopeVisible] = useState(false)
  const [globeVisible, setGlobeVisible] = useState(false)
  const iconTimeouts = useRef([])

  useEffect(() => {
    const el = footerRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setFooterVisible(true)
          obs.disconnect()
        }
      },
      { threshold: 0.2 }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  // reveal icons in sync with typing pauses
  useEffect(() => {
    if (!footerVisible) return
    // email typed after ~2400ms, site after ~2500ms
    const t1 = setTimeout(() => setEnvelopeVisible(true), 2400)
    const t2 = setTimeout(() => setGlobeVisible(true), 2500)
    iconTimeouts.current.push(t1, t2)
    return () => {
      iconTimeouts.current.forEach((t) => clearTimeout(t))
      iconTimeouts.current = []
    }
  }, [footerVisible])

  // Always sync savedProfiles to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('userforge:savedProfiles', JSON.stringify(savedProfiles))
  }, [savedProfiles])

  const [resultsCount, setResultsCount] = useState(8)
  const [gender, setGender] = useState('all')
  // `appliedNationalities` are the filters used for API calls.
  const [appliedNationalities, setAppliedNationalities] = useState(DEFAULT_NATIONALITIES)
  // `modalSelection` is the temporary selection inside the modal.
  const [modalSelection, setModalSelection] = useState(DEFAULT_NATIONALITIES)
  const [keepSeed, setKeepSeed] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('userforge:keepSeed') || 'false')
    } catch {
      return false
    }
  })
  const [seed, setSeed] = useState(() => {
    try {
      return localStorage.getItem('userforge:seed') || ''
    } catch {
      return ''
    }
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem('userforge:theme', theme)
    } catch {}
  }, [theme])

  useEffect(() => {
    try {
      localStorage.setItem('userforge:highContrast', JSON.stringify(highContrast))
    } catch {}
    if (highContrast) document.documentElement.classList.add('high-contrast')
    else document.documentElement.classList.remove('high-contrast')
  }, [highContrast])

  // persist seed when it changes
  useEffect(() => {
    try {
      if (seed) localStorage.setItem('userforge:seed', seed)
      else localStorage.removeItem('userforge:seed')
    } catch {
      // ignore
    }
  }, [seed])

  // persist keepSeed when it changes
  useEffect(() => {
    try {
      localStorage.setItem('userforge:keepSeed', JSON.stringify(keepSeed))
    } catch {
      // ignore
    }
  }, [keepSeed])

  // Nationalities modal state
  const [nationalModalOpen, setNationalModalOpen] = useState(false)

  const selectedNatLabel = useMemo(() => {
    if (appliedNationalities.length === 0) return 'Any'
    if (appliedNationalities.length <= 4) return appliedNationalities.join(', ')
    return `${appliedNationalities.slice(0, 4).join(', ')} +${appliedNationalities.length - 4}`
  }, [appliedNationalities])

  // Save profile to localStorage
  const saveProfile = useCallback((user) => {
    setSavedProfiles((prev) => {
      const exists = prev.some((u) => u.login.uuid === user.login.uuid)
      if (exists) return prev
      return [...prev, user]
    })
    showToast('Profile saved', 'success')
  }, [])

  // Toggle save/unsave
  const toggleSave = useCallback((user) => {
    setSavedProfiles((prev) => {
      const exists = prev.some((u) => u.login.uuid === user.login.uuid)
      if (exists) return prev.filter((u) => u.login.uuid !== user.login.uuid)
      return [...prev, user]
    })
  }, [])

  // Remove with animation: first toggle button, wait, then animate out and remove
  const unsaveWithAnimation = useCallback((user) => {
    const id = user.login.uuid
    // show button toggled immediately
    setToggledIds((s) => (s.includes(id) ? s : [...s, id]))

    // after short pause, start removal animation
    setTimeout(() => {
      setRemovingIds((s) => (s.includes(id) ? s : [...s, id]))

      // after animation duration, remove the card and clear states
      setTimeout(() => {
        setSavedProfiles((prev) => prev.filter((u) => u.login.uuid !== id))
        setRemovingIds((s) => s.filter((x) => x !== id))
        setToggledIds((s) => s.filter((x) => x !== id))
      }, 300)
    }, 500)
  }, [])

  const copyToClipboard = useCallback(async (label, value) => {
    if (!value) return
    try {
      await navigator.clipboard.writeText(String(value))
      showToast(`${label} copied`, 'success')
    } catch {
      showToast('Clipboard blocked by browser', 'error', 2200)
    }
  }, [])

  const toggleNationality = (code) => {
    setModalSelection((current) =>
      current.includes(code) ? current.filter((item) => item !== code) : [...current, code],
    )
  }

  const generateUsers = useCallback(async (overrideNationalities = null) => {
    setLoading(true)
    setError('')
    try {
      const params = { results: resultsCount }
      if (gender !== 'all') params.gender = gender
      const natToUse = overrideNationalities ?? appliedNationalities
      if (natToUse.length > 0) params.nat = natToUse.join(',')
      if (keepSeed && seed.trim()) params.seed = seed.trim()

      const response = await axios.get(API_URL, {
        params,
        paramsSerializer: (p) =>
          Object.entries(p)
            .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v).replace(/%2C/gi, ',')}`)
            .join('&'),
      })
      setUsers(response.data.results)
      setApiInfo({
        ...response.data.info,
        fetchedAt: dayjs().toISOString(),
      })
      setSelectedUser(null)
    } catch {
      setError('Unable to reach RandomUser API. Try again in a moment.')
    } finally {
      setLoading(false)
    }
  }, [gender, keepSeed, appliedNationalities, resultsCount, seed])

  useEffect(() => {
    generateUsers()
  }, [generateUsers])

  // Render Saved Profiles panel
  // Move this panel above the main user grid, always visible, with a clear heading and visible View button

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-base-300">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/15 via-base-300 to-secondary/20 z-0 opacity-40" />
      <div className="pointer-events-none absolute -left-24 top-14 h-72 w-72 rounded-full bg-primary/20 blur-3xl z-0 opacity-50" />
      <div className="pointer-events-none absolute -right-24 bottom-20 h-72 w-72 rounded-full bg-secondary/20 blur-3xl z-0 opacity-50" />

      <div className="relative z-10 mx-auto w-full max-w-[1450px] space-y-6 p-4 md:p-6 lg:p-8">
        {/* Saved Profiles Panel - always visible, above main grid */}
        <section className="mb-8">
          <div className="mb-2 flex items-center gap-2">
            <UserIcon className="h-5 w-5 text-primary" />
            <span className="font-bold text-base">Saved Profiles</span>
            <span className="badge badge-xs badge-outline">{savedProfiles.length}</span>
          </div>
          {savedProfiles.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-base-content/60">
              <span>No profiles saved yet — click the <BookmarkIcon className="inline h-4 w-4 text-primary mx-1 " /> button on a card to save profiles.</span>
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {savedProfiles.map((user) => {
                const { fullName } = userMeta(user)
                const id = user.login.uuid
                return (
                  <div
                    key={id}
                    className={clsx(
                      'relative rounded-xl border border-base-300 bg-base-200 p-3 flex flex-col gap-2 transition-all duration-300 ease-in-out',
                      removingIds.includes(id) ? 'opacity-0 -translate-x-6 scale-95' : 'opacity-100 translate-x-0',
                    )}
                  >
                    <div className="absolute right-2 top-2 z-20">
                      <button
                        className={clsx('btn btn-ghost btn-xs btn-circle', toggledIds.includes(id) ? 'text-base-content/60' : 'text-primary')}
                        onClick={() => unsaveWithAnimation(user)}
                        aria-label="Unsave profile"
                      >
                        <BookmarkIcon className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="avatar">
                        <div className="w-10 h-10 rounded-full ring ring-primary ring-offset-2 ring-offset-base-100">
                          <img src={user.picture.thumbnail} alt={fullName} />
                        </div>
                      </div>
                      <div className="min-w-0">
                            <div className="truncate font-semibold text-sm">
                              <Copyable label="Full name" value={fullName} onCopy={copyToClipboard} className="text-sm" />
                            </div>
                            <div className="truncate text-xs text-base-content/60">
                              <Copyable label="Email" value={user.email} onCopy={copyToClipboard} className="text-xs" />
                            </div>
                          </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1">
                        <div className="flex items-center gap-2">
                                <span className="badge badge-primary badge-outline text-[10px] px-2">{user.gender}</span>
                                <span className="badge badge-secondary badge-outline text-[10px] px-2">{user.nat}</span>
                                <span className="badge badge-accent badge-outline text-[10px] px-2">Age {user.dob?.age ?? '-'}</span>
                              </div>
                      <div>
                        <button className="btn btn-xs btn-info" onClick={() => setSelectedUser(user)}>
                          <EyeIcon className="h-4 w-4 mr-1" />View
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* Main content continues here... */}
        <header className="rounded-box border border-primary/40 bg-base-100/80 shadow-2xl backdrop-blur">
          <div className="grid gap-5 p-5 lg:grid-cols-12 lg:p-7">
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <div className="badge badge-primary badge-lg gap-2">User Forge</div>
                <div className="badge badge-outline">RandomUser API Engine</div>
                <div className="badge badge-secondary badge-outline">Fixed Seeds</div>
              </div>
              <h1 className="text-3xl font-black leading-tight md:text-5xl">Build instant human test profiles with precision.</h1>
              <p className="max-w-3xl text-sm text-base-content/75 md:text-base">
                Generate realistic identities, inspect every field in a focused modal, and copy exactly what your workflow needs.
                Optimized for QA, demos, seed datasets, and development speed.
              </p>
              <div className="flex flex-wrap gap-2">
                <button className={clsx('btn btn-primary', loading && 'btn-disabled')} onClick={generateUsers}>
                  <BoltIcon className="mr-2 h-4 w-4" />
                  {loading ? 'Generating…' : 'Forge New Batch'}
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => copyToClipboard('Current API metadata', JSON.stringify(apiInfo, null, 2))}
                  disabled={!apiInfo}
                >
                  <ClipboardDocumentIcon className="mr-2 h-4 w-4" />
                  Copy API info
                </button>
                <a className="btn btn-ghost" href="https://randomuser.me/" target="_blank">
                  <DocumentTextIcon className="mr-2 h-4 w-4" />
                  API docs
                </a>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-5">
              <div className="stats border border-base-300 bg-base-200/80 shadow">
                <div className="stat py-3">
                    <div className="stat-title"><UserIcon className="inline h-4 w-4 mr-2" />Profiles</div>
                    <div className="stat-value text-3xl">{users.length}</div>
                    <div className="stat-desc">Current forged results</div>
                  </div>
              </div>
              <div className="stats border border-base-300 bg-base-200/80 shadow">
                <div className="stat py-3">
                      <div className="stat-title">
                        <KeyIcon className="inline h-4 w-4 mr-2" />Seed
                        <span className="ml-2 text-[11px] text-base-content/60">(locks results)</span>
                      </div>
                        <div className="stat-value max-w-[190px] truncate text-base">{apiInfo?.seed || (keepSeed ? seed || 'custom' : 'random')}</div>
                        <div className="stat-desc">Deterministic profile mode</div>
                  </div>
              </div>
              <div className="stats border border-base-300 bg-base-200/80 shadow sm:col-span-2">
                <div className="stat py-3">
                    <div className="stat-title"><Cog6ToothIcon className="inline h-4 w-4 mr-2" />Theme</div>
                    <div className="stat-value text-base">
                      <select className="select select-bordered select-sm w-full max-w-xs" value={theme} onChange={(event) => setTheme(event.target.value)}>
                        {THEME_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="stat-desc">Visual mode control</div>
                  </div>
              </div>
            </div>
          </div>
        </header>

        <section className="rounded-box border border-base-300 bg-base-100/90 p-4 shadow-xl backdrop-blur md:p-5">
          <div className="grid gap-4 lg:grid-cols-12">
            <label className="form-control lg:col-span-2">
              <div className="label pb-1">
                <span className="label-text">Results</span>
              </div>
              <input
                className="range range-primary"
                type="range"
                min="1"
                max="20"
                value={resultsCount}
                onChange={(event) => setResultsCount(Number(event.target.value))}
              />
              <div className="mt-1 text-xs text-base-content/70">{resultsCount} profiles</div>
            </label>

            <label className="form-control lg:col-span-2">
              <div className="label pb-1">
                <span className="label-text">Gender</span>
              </div>
              <select className="select select-bordered" value={gender} onChange={(event) => setGender(event.target.value)}>
                <option value="all">All</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </label>

            <div className="form-control lg:col-span-4 overflow-visible">
              <div className="label pb-1">
                <span className="label-text">Nationalities</span>
              </div>
              {/* Portal-based dropdown to avoid clipping by other sections */}
              <div className="w-full">
                <button
                  className="btn btn-outline w-full justify-start font-normal"
                  onClick={(e) => {
                    e.preventDefault()
                    // initialize modal selection from currently applied filters
                    setModalSelection(appliedNationalities)
                    setNationalModalOpen(true)
                  }}
                >
                  {selectedNatLabel}
                </button>
              </div>
            </div>

            <div className="form-control lg:col-span-2">
              <label className="label cursor-pointer justify-start gap-2 pb-1">
                <input
                  className="checkbox checkbox-primary"
                  type="checkbox"
                  checked={keepSeed}
                  onChange={(event) => {
                    const checked = event.target.checked
                    setKeepSeed(checked)
                    if (checked) {
                      if (!seed) {
                        // generate a short deterministic-looking seed
                        const generated = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`
                        setSeed(generated)
                      }
                    } else {
                      // turning off fixed seed should clear the seed and reset to non-seed mode
                      setSeed('')
                    }
                  }}
                />
                <span className="label-text">Fixed seed</span>
              </label>
              <input
                className="input input-bordered"
                type="text"
                placeholder="seed-text"
                value={seed}
                onChange={(event) => setSeed(event.target.value)}
                disabled={!keepSeed}
              />
            </div>

            <div className="form-control lg:col-span-2">
              <label className="label cursor-pointer justify-start gap-2 pb-1">
                <input
                  className="checkbox checkbox-warning"
                  type="checkbox"
                  checked={highContrast}
                  onChange={(e) => setHighContrast(e.target.checked)}
                />
                <span className="label-text">High contrast</span>
              </label>
              <div className="text-xs text-base-content/70">Toggle stronger colors for improved readability</div>
            </div>

            <div className="flex items-end gap-2 lg:col-span-2">
              <button className={clsx('btn btn-primary flex-1', loading && 'btn-disabled')} onClick={generateUsers}>
                <BoltIcon className="mr-2 h-4 w-4" />
                {loading ? 'Generating…' : 'Generate'}
              </button>
            </div>
          </div>

          {/* toasts will render in the fixed container at the app root */}
          {error && (
            <div className="alert alert-error mt-4 py-2 text-sm">
              <span>{error}</span>
            </div>
          )}
        </section>

        <section className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {users.map((user) => (
            <UserCard
              key={user.login.uuid}
              user={user}
              onCopy={copyToClipboard}
              onOpen={() => setSelectedUser(user)}
              isSaved={savedProfiles.some((u) => u.login.uuid === user.login.uuid)}
              onToggleSave={toggleSave}
            />
          ))}
        </section>
      </div>

      {nationalModalOpen && (
        <dialog className="modal modal-open">
          <div className="modal-box max-w-3xl">
            <h3 className="font-bold text-lg">Select Nationalities</h3>
            <div className="mt-2 mb-2 flex items-center justify-between">
              <div className="text-sm text-base-content/70">Pick one or more nationalities</div>
              <div>
                <button className="btn btn-xs btn-ghost mr-2" onClick={() => setModalSelection([...NATIONALITIES])}>Select All</button>
                <button className="btn btn-xs btn-ghost" onClick={() => setModalSelection([])}>Clear</button>
              </div>
            </div>
            <div className="mt-4 grid max-h-72 grid-cols-3 gap-2 overflow-auto">
              {NATIONALITIES.map((code) => (
                <label className="label cursor-pointer justify-start gap-2 py-0.5" key={code}>
                  <input
                    className="checkbox checkbox-xs"
                    type="checkbox"
                    checked={modalSelection.includes(code)}
                    onChange={() => toggleNationality(code)}
                  />
                  <span className="label-text text-xs">{code}</span>
                </label>
              ))}
            </div>
            <div className="modal-action">
              <button className="btn" onClick={() => setNationalModalOpen(false)}>Close</button>
              <button
                className={clsx('btn btn-primary', modalSelection.length === 0 && 'btn-disabled')}
                disabled={modalSelection.length === 0}
                onClick={async () => {
                  setAppliedNationalities(modalSelection)
                  setNationalModalOpen(false)
                  await generateUsers(modalSelection)
                }}
              >
                Done
              </button>
            </div>
          </div>
          <form method="dialog" className="modal-backdrop">
            <button onClick={() => setNationalModalOpen(false)}>close</button>
          </form>
        </dialog>
      )}

        {/* Toasts overlay */}
        {toasts.length > 0 && (
          <div className="fixed right-4 bottom-4 flex flex-col gap-2 z-50">
            {toasts.map((t) => (
              <div key={t.id} className={clsx('alert px-3 py-2 text-sm shadow-lg', t.variant === 'error' ? 'alert-error' : 'alert-success')}>
                <span>{t.message}</span>
              </div>
            ))}
          </div>
        )}

      <UserModal
        user={selectedUser}
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        onCopy={copyToClipboard}
      />
      {/* Subtle divider */}
      <div className="mx-auto w-full max-w-[1200px]">
        <div className="my-6 h-px bg-base-content/10 rounded-full" aria-hidden="true" />
      </div>
      {/* Rich footer */}
      <footer ref={footerRef} className="mt-6 border-t border-base-300 bg-base-300 bg-opacity-100 p-6 text-base-content">
        <div className="mx-auto w-full max-w-[1200px]">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 items-start">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary/20 flex items-center justify-center text-primary font-bold">EC</div>
                <div>
                  <div className="font-bold text-lg min-h-[1.75rem] flex items-center gap-0.5">
                    {footerVisible ? (
                      <Typewriter
                        options={{ cursor: '|', delay: 80 }}
                        onInit={(tw) => tw.pauseFor(2000).typeString('The Extreme Coders').start()}
                      />
                    ) : (
                      <span className="min-h-[1.75rem] block" />
                    )}
                  </div>
                  <div className="text-xs text-base-content/85">
                    {footerVisible ? (
                      <Typewriter
                        options={{ cursor: '', delay: 28 }}
                        onInit={(tw) => tw.pauseFor(2400).typeString('Futuristic tooling & developer experiences').start()}
                      />
                    ) : (
                      <span className="min-h-[1rem] block" />
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-3 text-sm text-base-content/90 max-w-sm">
                <div className="font-semibold text-base">{
                  footerVisible ? (
                    <Typewriter
                      options={{ cursor: '', delay: 28 }}
                      onInit={(tw) => tw.pauseFor(2600).typeString('Your vision, accelerated by AI.').start()}
                    />
                  ) : (
                    <span className="min-h-[1rem] block" />
                  )
                }</div>
                <div className="mt-1">{
                  footerVisible ? (
                    <Typewriter
                      options={{ cursor: '', delay: 18 }}
                      onInit={(tw) => tw.pauseFor(3000).typeString('Building data-rich web apps since 2012 — bridging legacy systems and generative intelligence.').start()}
                    />
                  ) : (
                    <span className="min-h-[1rem] block" />
                  )
                }</div>
              </div>
            </div>

            <div className="space-y-2">
              <div>
                {footerVisible ? (
                  <Typewriter
                    options={{ cursor: '', delay: 40 }}
                    onInit={(tw) => tw.pauseFor(2200).typeString('Contact').start()}
                  />
                ) : (
                  <div className="font-semibold min-h-[1rem] block" />
                )}
              </div>
              <a className="flex items-center gap-2 text-sm text-base-content hover:text-primary" href="mailto:hello@theextremecoders.com">
                {envelopeVisible ? (
                  <EnvelopeIcon className="h-4 w-4" aria-hidden />
                ) : (
                  <span className="inline-block h-4 w-4" />
                )}
                {footerVisible ? (
                  <Typewriter
                    options={{ cursor: '', delay: 28 }}
                    onInit={(tw) => tw.pauseFor(2400).typeString('hello@theextremecoders.com').start()}
                  />
                ) : (
                  <span className="min-h-[1rem] block" />
                )}
              </a>
              <a className="flex items-center gap-2 text-sm text-base-content hover:text-primary" href="https://theextremecoders.com" target="_blank" rel="noreferrer">
                {globeVisible ? (
                  <GlobeAltIcon className="h-4 w-4" aria-hidden />
                ) : (
                  <span className="inline-block h-4 w-4" />
                )}
                {footerVisible ? (
                  <Typewriter
                    options={{ cursor: '', delay: 28 }}
                    onInit={(tw) => tw.pauseFor(2500).typeString('theextremecoders.com').start()}
                  />
                ) : (
                  <span className="min-h-[1rem] block" />
                )}
              </a>
            </div>

            <div className="space-y-2">
              <div>
                {footerVisible ? (
                  <Typewriter
                    options={{ cursor: '', delay: 40 }}
                    onInit={(tw) => tw.pauseFor(2600).typeString('Project').start()}
                  />
                ) : (
                  <div className="font-semibold min-h-[1rem] block" />
                )}
              </div>
              <div className="text-sm text-base-content/90">{
                footerVisible ? (
                  <Typewriter
                    options={{ cursor: '', delay: 22 }}
                    onInit={(tw) => tw.pauseFor(2800).typeString('User Forge — Random user data playground').start()}
                  />
                ) : (
                  <span className="min-h-[1rem] block" />
                )
              }</div>
              <div className="text-sm text-base-content/85">{
                footerVisible ? (
                  <Typewriter
                    options={{ cursor: '', delay: 22 }}
                    onInit={(tw) => tw.pauseFor(3000).typeString('Produced by a tiny team of passionate engineers.').start()}
                  />
                ) : (
                  <span className="min-h-[1rem] block" />
                )
              }</div>
              <div className="mt-3 text-xs text-base-content/70">{
                footerVisible ? (
                  <Typewriter
                    options={{ cursor: '', delay: 18 }}
                    onInit={(tw) => tw.pauseFor(3200).typeString(`© ${new Date().getFullYear()} Extreme Coders. All rights reserved.`).start()}
                  />
                ) : (
                  <span className="min-h-[1rem] block" />
                )
              }</div>
            </div>
          </div>
        </div>
      </footer>
    </main>
  )
}

export default App
