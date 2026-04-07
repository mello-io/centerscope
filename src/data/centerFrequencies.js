/**
 * Representative primary frequencies for each supported ARTCC.
 * Source: IVAO US Division SOP / FAA NASR AFF reference.
 *
 * Frequencies marked `null` are pending confirmation — no label
 * will be rendered for those regions until a value is provided.
 */
export const CENTER_FREQUENCIES = {
  ZDV: { name: 'DENVER',        freq: '136.500' },
  ZJX: { name: 'JACKSONVILLE',  freq: '132.825' },
  ZLA: { name: 'LOS ANGELES',   freq: '135.800' },
  ZNY: { name: 'NEW YORK',      freq: null },   // pending
  ZSE: { name: 'SEATTLE',       freq: null },   // pending
}
