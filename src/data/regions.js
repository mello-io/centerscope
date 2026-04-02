/**
 * Center ATC region configuration.
 * Each entry defines the bounding box, map center, default zoom, and
 * the major approach airports within the region (used for TRACON ring
 * fallback when OpenAIP key is absent).
 *
 * Bounds follow OpenSky convention: lamin/lamax (lat), lomin/lomax (lon).
 * GeoJSON boundary files live at src/data/geojson/centers/{id}.json
 */

/** @type {RegionConfig[]} */
const REGIONS = [
  // ── North America ─────────────────────────────────────────────
  {
    id: 'ZLA',
    name: 'Los Angeles Center',
    icaoCode: 'ZLA',
    group: 'North America',
    bounds: { lamin: 32.5, lamax: 37.0, lomin: -121.0, lomax: -114.0 },
    center: [-118.0, 34.5],
    defaultZoom: 6,
    approachAirports: ['KLAX', 'KSAN', 'KONT', 'KSNA', 'KVNY', 'KBUR', 'KLGB'],
  },
  {
    id: 'ZNY',
    name: 'New York Center',
    icaoCode: 'ZNY',
    group: 'North America',
    bounds: { lamin: 39.5, lamax: 45.0, lomin: -77.0, lomax: -66.0 },
    center: [-73.5, 41.5],
    defaultZoom: 6,
    approachAirports: ['KJFK', 'KLGA', 'KEWR', 'KBOS', 'KPHL', 'KBDL', 'KHVN'],
  },
  {
    id: 'ZSE',
    name: 'Seattle Center',
    icaoCode: 'ZSE',
    group: 'North America',
    bounds: { lamin: 45.5, lamax: 49.5, lomin: -124.5, lomax: -116.0 },
    center: [-121.5, 47.5],
    defaultZoom: 6,
    approachAirports: ['KSEA', 'KPDX', 'KBFI', 'KSFO', 'KOAK', 'KSJC'],
  },
  {
    id: 'ZDV',
    name: 'Denver Center',
    icaoCode: 'ZDV',
    group: 'North America',
    bounds: { lamin: 37.0, lamax: 42.0, lomin: -109.0, lomax: -102.0 },
    center: [-105.5, 39.5],
    defaultZoom: 6,
    approachAirports: ['KDEN', 'KCOS', 'KGJT', 'KPUB', 'KASE', 'KEGE'],
  },
  {
    id: 'ZJX',
    name: 'Jacksonville Center',
    icaoCode: 'ZJX',
    group: 'North America',
    bounds: { lamin: 24.5, lamax: 33.5, lomin: -87.5, lomax: -78.0 },
    center: [-82.5, 29.5],
    defaultZoom: 6,
    approachAirports: ['KMIA', 'KMCO', 'KTPA', 'KJAX', 'KRSW', 'KFLL', 'KPBI'],
  },

  // ── Europe ────────────────────────────────────────────────────
  {
    id: 'EGTT',
    name: 'London Centre (NATS)',
    icaoCode: 'EGTT',
    group: 'Europe',
    bounds: { lamin: 50.0, lamax: 58.0, lomin: -6.0, lomax: 3.0 },
    center: [-1.5, 53.5],
    defaultZoom: 6,
    approachAirports: ['EGLL', 'EGKK', 'EGGW', 'EGSS', 'EGLC', 'EGNX', 'EGCC'],
  },
  {
    id: 'LFPG',
    name: 'Paris Centre (CRNA Nord)',
    icaoCode: 'LFPG',
    group: 'Europe',
    bounds: { lamin: 43.5, lamax: 51.5, lomin: -5.0, lomax: 7.5 },
    center: [2.5, 47.5],
    defaultZoom: 6,
    approachAirports: ['LFPG', 'LFPO', 'LFBD', 'LFML', 'LFMN', 'LFLY'],
  },

  // ── Asia-Pacific ──────────────────────────────────────────────
  {
    id: 'YSSY',
    name: 'Melbourne Centre',
    icaoCode: 'YSSY',
    group: 'Asia-Pacific',
    bounds: { lamin: -44.0, lamax: -28.0, lomin: 135.0, lomax: 155.0 },
    center: [145.0, -35.0],
    defaultZoom: 5,
    approachAirports: ['YSSY', 'YMML', 'YBBN', 'YPAD', 'YMHB', 'YMEN'],
  },
]

export default REGIONS

/**
 * @typedef {Object} RegionConfig
 * @property {string} id
 * @property {string} name
 * @property {string} icaoCode
 * @property {'North America'|'Europe'|'Asia-Pacific'} group
 * @property {{ lamin: number, lamax: number, lomin: number, lomax: number }} bounds
 * @property {[number, number]} center  [lon, lat]
 * @property {number} defaultZoom
 * @property {string[]} approachAirports
 */
