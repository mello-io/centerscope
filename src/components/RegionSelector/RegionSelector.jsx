import { useRef, useState, useCallback, useEffect } from 'react'
import posthog from 'posthog-js'
import useRadarStore from '../../store/radarStore'
import REGIONS from '../../data/regions'
import styles from './RegionSelector.module.css'

const DEBOUNCE_MS = 400

// Group regions by their `group` field, preserving order
const GROUPS = REGIONS.reduce((acc, r) => {
  if (!acc[r.group]) acc[r.group] = []
  acc[r.group].push(r)
  return acc
}, {})

export default function RegionSelector({ compact = false }) {
  const selectedRegion = useRadarStore((s) => s.selectedRegion)
  const setRegion      = useRadarStore((s) => s.setRegion)

  const [open, setOpen] = useState(false)
  const triggerRef  = useRef(null)
  const listRef     = useRef(null)
  const debounceRef = useRef(null)

  const label = selectedRegion
    ? `${selectedRegion.icaoCode} — ${selectedRegion.name.toUpperCase()}`
    : 'SELECT REGION'

  const select = useCallback((region) => {
    // Debounce rapid selections (e.g. keyboard scrolling through list)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setRegion(region), DEBOUNCE_MS)
    posthog.capture('region_selected', { region_id: region.id, region_name: region.name })
    setOpen(false)
    triggerRef.current?.focus()
  }, [setRegion])

  // Cleanup debounce on unmount
  useEffect(() => () => clearTimeout(debounceRef.current), [])

  const toggle = () => setOpen((v) => !v)

  // Keyboard navigation on the trigger button
  const handleTriggerKey = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setOpen((v) => !v)
    }
    if (e.key === 'Escape') setOpen(false)
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !open) {
      e.preventDefault()
      setOpen(true)
    }
  }

  // Keyboard navigation within the list
  const handleListKey = (e) => {
    const items = listRef.current?.querySelectorAll('[role="option"]')
    if (!items?.length) return
    const active = document.activeElement
    const idx    = Array.from(items).indexOf(active)

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      items[(idx + 1) % items.length]?.focus()
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      items[(idx - 1 + items.length) % items.length]?.focus()
    }
    if (e.key === 'Escape') {
      setOpen(false)
      triggerRef.current?.focus()
    }
    if (e.key === 'Tab') {
      setOpen(false)
    }
  }

  // Close on outside click
  const handleBlur = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setOpen(false)
    }
  }

  return (
    <div
      className={styles.container}
      onBlur={handleBlur}
      aria-label="Center ATC region selector"
    >
      <button
        ref={triggerRef}
        className={styles.trigger}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Selected region: ${label}`}
        onClick={toggle}
        onKeyDown={handleTriggerKey}
        type="button"
      >
        <span className={styles.label}>{label}</span>
        <span className={`${styles.arrow} ${open ? styles.arrowOpen : ''}`} aria-hidden="true">
          ▼
        </span>
      </button>

      {open && (
        <ul
          ref={listRef}
          role="listbox"
          aria-label="Center ATC regions"
          className={`${styles.dropdown} ${compact ? styles.compact : ''}`}
          onKeyDown={handleListKey}
        >
          {Object.entries(GROUPS).map(([group, regions]) => (
            <li key={group} role="presentation">
              <span className={styles.groupHeader} role="presentation">
                {group}
              </span>
              <ul role="presentation">
                {regions.map((r) => {
                  const isSelected = selectedRegion?.id === r.id
                  const isViewOnly = !!r.viewOnly
                  return (
                    <li
                      key={r.id}
                      role="option"
                      aria-selected={isSelected}
                      tabIndex={0}
                      className={`${styles.option} ${isSelected ? styles.optionSelected : ''} ${isViewOnly ? styles.optionViewOnly : ''}`}
                      onClick={() => select(r)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          select(r)
                        }
                      }}
                    >
                      <span className={styles.optionCode}>{r.icaoCode}</span>
                      <span className={styles.optionName}>{r.name}</span>
                      {isViewOnly && (
                        <span className={styles.viewOnlyBadge}>VIEW ONLY</span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
