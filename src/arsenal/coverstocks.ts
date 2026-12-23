// Storm and Brunswick covers, strongest to mildest, by how the makers describe them.
// Neither maker publishes a ranked list. Storm gives each cover a relative strength and a
// tier; for Brunswick it is the base (HK22C2, HK22C, HK22, older) and the level of ball it
// goes on. The grades from 1 to 5 are this app's reading of that. `estimated` marks a cover
// the maker hasn't compared with the others.
export type Coverstock = {
  name: string
  brand: 'Storm' | 'Brunswick'
  grade: number
  about: string
  match: RegExp
  estimated?: true
}

export const COVERSTOCKS: Coverstock[] = [
  { name: 'ARC', brand: 'Storm', grade: 5, about: 'Highest friction of any Storm cover', match: /\bARC\b/i },
  { name: 'EXO', brand: 'Storm', grade: 5, about: 'Maximum traction', match: /\bEXO/i },
  { name: 'NeX', brand: 'Storm', grade: 4.75, about: 'Very high traction, hooks earlier than NRG', match: /\bNeX/i },
  { name: 'GI-21', brand: 'Storm', grade: 4.5, about: 'Aggressive traction with control', match: /\bGI-?2\d/i },
  { name: 'NRG Pro', brand: 'Storm', grade: 4.5, about: 'Heavy traction, smooth shape', match: /\bNRG.?PRO/i },
  { name: 'NRG', brand: 'Storm', grade: 4, about: 'Proven traction baseline', match: /\bNRG/i },
  { name: 'TX-25', brand: 'Storm', grade: 3.5, about: 'Newest of the TX family', match: /\bTX-?25/i, estimated: true },
  { name: 'TX-23', brand: 'Storm', grade: 3.5, about: 'High traction with backend', match: /\bTX-?2[0-4]/i },
  { name: 'TX-16', brand: 'Storm', grade: 3.5, about: 'Strong midlane read', match: /\bTX-?16/i },
  { name: 'ReX / RX', brand: 'Storm', grade: 3.25, about: 'Balanced', match: /\bRe?X\b/i },
  { name: 'R4S', brand: 'Storm', grade: 3.25, about: 'Clean, angular backend', match: /\bR4S/i },
  { name: 'R3X / R3S', brand: 'Storm', grade: 2.75, about: 'Controlled and smooth', match: /\bR3[XS]/i },
  { name: 'R2S / R2X', brand: 'Storm', grade: 2.5, about: 'Benchmark control', match: /\bR2[XS]/i },
  { name: 'A2S / A1S', brand: 'Storm', grade: 2, about: 'Clean, for lighter oil', match: /\bA[12]S/i },
  { name: 'Stabilyze', brand: 'Storm', grade: 1, about: 'Urethane, 78 hardness, more shape than Controll', match: /stabil[iy][sz]e/i, estimated: true },
  { name: 'Controll', brand: 'Storm', grade: 1, about: 'Urethane, smooth and predictable', match: /control{1,2}\b/i },

  { name: 'HK22C2 Alpha Premier', brand: 'Brunswick', grade: 5, about: 'Built for the most traction in oil', match: /HK22C(2|²).*alpha/i },
  { name: 'HK22C2', brand: 'Brunswick', grade: 4.75, about: 'Newest base: length with traction', match: /HK22C(2|²)/i },
  { name: 'Alpha Premier', brand: 'Brunswick', grade: 4.5, about: 'Strong traction, smooth', match: /alpha premier/i },
  { name: 'HK22C', brand: 'Brunswick', grade: 4.25, about: 'Evo and Savvy Hook 4.0, on the pro level balls', match: /HK22C/i },
  { name: 'HK22 Evolution / A.X.H.', brand: 'Brunswick', grade: 3.5, about: 'Same base as Savvy Hook, a stronger blend', match: /HK22.*(evolution|A\.?X\.?H)/i, estimated: true },
  { name: 'HK22 Savvy Hook', brand: 'Brunswick', grade: 3, about: 'Clean traction that never overreacts: a control cover', match: /HK22.*savvy/i },
  { name: 'HK22 PowerKoil 26 and 27', brand: 'Brunswick', grade: 2.75, about: 'One level down: medium oil', match: /HK22.*(powe?r ?koil|PK)/i },
  { name: 'Savvy Hook, no HK22', brand: 'Brunswick', grade: 2.75, about: 'The older version, medium hook', match: /savvy/i },
  { name: 'Activator / ACT', brand: 'Brunswick', grade: 2.5, about: 'Older, a step below', match: /activator|\bACT\b/i, estimated: true },
  { name: 'PowerKoil / PK', brand: 'Brunswick', grade: 2.25, about: 'Light to medium oil', match: /powe?r ?koil|\bPK/i },
]

// The first that fits: the list goes from specific names to general ones within a family.
export const findCoverstock = (text: string | undefined): Coverstock | null =>
  (text && COVERSTOCKS.find((c) => c.match.test(text))) || null
