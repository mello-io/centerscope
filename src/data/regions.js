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

  {
    id: 'ZOA',
    name: 'Oakland Center',
    icaoCode: 'ZOA',
    group: 'North America',
    bounds: { lamin: 34.5, lamax: 41.5, lomin: -127.0, lomax: -117.0 },
    center: [-122.0, 37.9],
    defaultZoom: 6,
    approachAirports: ['KSFO', 'KOAK', 'KSJC', 'KSMF', 'KFAT', 'KRNO', 'KSTE'],
  },
  {
    id: 'ZLC',
    name: 'Salt Lake City Center',
    icaoCode: 'ZLC',
    group: 'North America',
    bounds: { lamin: 37.0, lamax: 49.0, lomin: -119.5, lomax: -103.0 },
    center: [-111.3, 43.2],
    defaultZoom: 5,
    approachAirports: ['KSLC', 'KBOI', 'KBZN', 'KFCA', 'KBTM', 'KPSC', 'KPVU'],
  },
  {
    id: 'ZAB',
    name: 'Albuquerque Center',
    icaoCode: 'ZAB',
    group: 'North America',
    bounds: { lamin: 29.0, lamax: 37.5, lomin: -114.0, lomax: -100.0 },
    center: [-107.0, 33.2],
    defaultZoom: 5,
    approachAirports: ['KABQ', 'KTUS', 'KELP', 'KPHX', 'KROW', 'KSAF', 'KFHU'],
  },
  {
    id: 'ZMP',
    name: 'Minneapolis Center',
    icaoCode: 'ZMP',
    group: 'North America',
    bounds: { lamin: 39.5, lamax: 49.0, lomin: -103.5, lomax: -82.0 },
    center: [-92.7, 44.2],
    defaultZoom: 5,
    approachAirports: ['KMSP', 'KFAR', 'KBIS', 'KDLH', 'KEAU', 'KFSD', 'KGFK'],
  },
  {
    id: 'ZKC',
    name: 'Kansas City Center',
    icaoCode: 'ZKC',
    group: 'North America',
    bounds: { lamin: 35.5, lamax: 41.0, lomin: -103.0, lomax: -88.0 },
    center: [-95.3, 38.1],
    defaultZoom: 6,
    approachAirports: ['KMCI', 'KOMA', 'KDSM', 'KTUL', 'KICT', 'KSTL', 'KTOP'],
  },
  {
    id: 'ZFW',
    name: 'Fort Worth Center',
    icaoCode: 'ZFW',
    group: 'North America',
    bounds: { lamin: 31.0, lamax: 36.0, lomin: -104.0, lomax: -91.5 },
    center: [-97.8, 33.5],
    defaultZoom: 6,
    approachAirports: ['KDFW', 'KDAL', 'KSAT', 'KAUS', 'KLBB', 'KAMA', 'KHOU'],
  },
  {
    id: 'ZAU',
    name: 'Chicago Center',
    icaoCode: 'ZAU',
    group: 'North America',
    bounds: { lamin: 40.0, lamax: 44.5, lomin: -94.0, lomax: -84.5 },
    center: [-89.1, 42.1],
    defaultZoom: 6,
    approachAirports: ['KORD', 'KMDW', 'KMKE', 'KGRB', 'KRFD', 'KSBN', 'KMSN'],
  },
  {
    id: 'ZID',
    name: 'Indianapolis Center',
    icaoCode: 'ZID',
    group: 'North America',
    bounds: { lamin: 36.0, lamax: 41.0, lomin: -88.5, lomax: -80.0 },
    center: [-84.4, 38.5],
    defaultZoom: 6,
    approachAirports: ['KIND', 'KCVG', 'KSDF', 'KCMH', 'KLEX', 'KDAY', 'KFWA'],
  },
  {
    id: 'ZOB',
    name: 'Cleveland Center',
    icaoCode: 'ZOB',
    group: 'North America',
    bounds: { lamin: 39.0, lamax: 44.0, lomin: -85.5, lomax: -76.5 },
    center: [-80.9, 41.5],
    defaultZoom: 6,
    approachAirports: ['KCLE', 'KPIT', 'KCMH', 'KBUF', 'KERI', 'KYNG', 'KAKR'],
  },
  {
    id: 'ZBW',
    name: 'Boston Center',
    icaoCode: 'ZBW',
    group: 'North America',
    bounds: { lamin: 39.5, lamax: 47.5, lomin: -77.0, lomax: -67.0 },
    center: [-71.9, 43.6],
    defaultZoom: 6,
    approachAirports: ['KBOS', 'KPVD', 'KBDL', 'KMHT', 'KBGR', 'KACK', 'KORH'],
  },
  {
    id: 'ZDC',
    name: 'Washington Center',
    icaoCode: 'ZDC',
    group: 'North America',
    bounds: { lamin: 33.0, lamax: 40.5, lomin: -81.0, lomax: -73.0 },
    center: [-77.0, 36.7],
    defaultZoom: 6,
    approachAirports: ['KDCA', 'KIAD', 'KBWI', 'KRDU', 'KRIC', 'KCLT', 'KORF'],
  },
  {
    id: 'ZME',
    name: 'Memphis Center',
    icaoCode: 'ZME',
    group: 'North America',
    bounds: { lamin: 31.5, lamax: 37.5, lomin: -95.5, lomax: -85.0 },
    center: [-90.4, 34.6],
    defaultZoom: 6,
    approachAirports: ['KMEM', 'KLIT', 'KJAN', 'KTYS', 'KHSV', 'KBNA', 'KNBV'],
  },
  {
    id: 'ZTL',
    name: 'Atlanta Center',
    icaoCode: 'ZTL',
    group: 'North America',
    bounds: { lamin: 31.0, lamax: 37.5, lomin: -88.5, lomax: -79.5 },
    center: [-84.0, 34.3],
    defaultZoom: 6,
    approachAirports: ['KATL', 'KBHM', 'KGSP', 'KTYS', 'KHSV', 'KCHA', 'KAHN'],
  },
  {
    id: 'ZHU',
    name: 'Houston Center',
    icaoCode: 'ZHU',
    group: 'North America',
    bounds: { lamin: 25.5, lamax: 32.5, lomin: -103.0, lomax: -87.0 },
    center: [-95.0, 29.1],
    defaultZoom: 6,
    approachAirports: ['KIAH', 'KHOU', 'KMSY', 'KBRO', 'KCRP', 'KTXK', 'KLCH'],
  },
  {
    id: 'ZMA',
    name: 'Miami Center',
    icaoCode: 'ZMA',
    group: 'North America',
    bounds: { lamin: 24.0, lamax: 30.5, lomin: -85.5, lomax: -76.0 },
    center: [-80.8, 27.1],
    defaultZoom: 6,
    approachAirports: ['KMIA', 'KFLL', 'KPBI', 'KEYW', 'KRSW', 'KNQX', 'KOPF'],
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
