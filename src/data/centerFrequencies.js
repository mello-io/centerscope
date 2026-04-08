/**
 * Representative primary frequencies for each supported ARTCC.
 * Source: IVAO US Division SOP / FAA NASR AFF reference.
 *
 * Frequencies marked `null` are pending confirmation — no label
 * will be rendered for those regions until a value is provided.
 */
export const CENTER_FREQUENCIES = {
  ZAB: { name: 'ALBUQUERQUE',   freq: null },   // pending
  ZAU: { name: 'CHICAGO',       freq: null },   // pending
  ZBW: { name: 'BOSTON',        freq: null },   // pending
  ZDC: { name: 'WASHINGTON',    freq: null },   // pending
  ZDV: { name: 'DENVER',        freq: '136.500' },
  ZFW: { name: 'FORT WORTH',    freq: null },   // pending
  ZHU: { name: 'HOUSTON',       freq: '126.425' },
  ZID: { name: 'INDIANAPOLIS',  freq: '128.375' },
  ZJX: { name: 'JACKSONVILLE',  freq: '132.825' },
  ZKC: { name: 'KANSAS CITY',   freq: '133.800' },
  ZLA: { name: 'LOS ANGELES',   freq: '135.800' },
  ZLC: { name: 'SALT LAKE CITY', freq: '135.800' },
  ZMA: { name: 'MIAMI',         freq: '126.325' },
  ZME: { name: 'MEMPHIS',       freq: null },   // pending
  ZMP: { name: 'MINNEAPOLIS',   freq: null },   // pending
  ZNY: { name: 'NEW YORK',      freq: null },   // pending
  ZOA: { name: 'OAKLAND',       freq: null },   // pending
  ZOB: { name: 'CLEVELAND',     freq: null },   // pending
  ZSE: { name: 'SEATTLE',       freq: null },   // pending
  ZTL: { name: 'ATLANTA',       freq: null },   // pending
}
