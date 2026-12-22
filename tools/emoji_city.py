"""Iris city emoji: round "passport stamps" with each city's landmark.

Each entry is (id, city, landmark, aliases, svg body drawn on a 64x64 circle).
"""

def stamp(sky, body, ground=None, ring='#4A2E8A'):
    g = f'<path d="M0 50 H64 V64 H0Z" fill="{ground}"/>' if ground else ''
    return (f'<defs><clipPath id="c"><circle cx="32" cy="32" r="30"/></clipPath></defs>'
            f'<g clip-path="url(#c)"><rect width="64" height="64" fill="{sky}"/>{g}{body}</g>'
            f'<circle cx="32" cy="32" r="30" fill="none" stroke="{ring}" stroke-width="3"/>'
            f'<circle cx="32" cy="32" r="26.5" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="2 2" opacity=".7"/>')

CITIES = [
 ('paris', 'Paris', 'Eiffel Tower', ['paris'], stamp('#BFD8F0',
  '<path d="M32 8 L34 22 L38 38 L46 58 H40 Q36 48 32 48 Q28 48 24 58 H18 L26 38 L30 22Z" fill="#6A5A48"/>'
  '<path d="M27 36 H37 M29 26 H35 M23 46 H41" stroke="#4A3E32" stroke-width="2"/><path d="M31 8 h2 v-3 h-2z" fill="#4A3E32"/>'
  '<path d="M27 58 Q32 50 37 58" fill="#BFD8F0"/>', '#7FB069')),
 ('new_york', 'New York', 'Empire State Building', ['new york', 'nyc', 'manhattan', 'brooklyn', 'queens', 'bronx', 'chelsea', 'tribeca', 'soho'], stamp('#F2C46A',
  '<g fill="#8A8EA6"><rect x="6" y="36" width="10" height="28"/><rect x="48" y="30" width="10" height="34"/><rect x="14" y="44" width="8" height="20"/><rect x="42" y="42" width="8" height="22"/></g>'
  '<path d="M24 64 V34 H26 V28 H28 V20 H30 V14 H34 V20 H36 V28 H38 V34 H40 V64Z" fill="#3E3A5A"/><path d="M31.5 14 V5 h1 V14z" fill="#3E3A5A"/>'
  '<g fill="#F7E27A"><rect x="27" y="38" width="2" height="2"/><rect x="31" y="42" width="2" height="2"/><rect x="35" y="38" width="2" height="2"/><rect x="31" y="30" width="2" height="2"/><rect x="27" y="50" width="2" height="2"/><rect x="35" y="54" width="2" height="2"/></g>')),
 ('london', 'London', 'Big Ben', ['london'], stamp('#A8C4D8',
  '<path d="M24 64 V24 H40 V64Z" fill="#C9A878"/><path d="M24 24 L32 8 L40 24Z" fill="#4A5A6A"/><path d="M31.5 8 V3 h1 V8z" fill="#4A5A6A"/>'
  '<circle cx="32" cy="31" r="5.5" fill="#F4F1EA" stroke="#5A4A3A" stroke-width="1.2"/><path d="M32 31 V27.5 M32 31 L34.5 32.5" stroke="#2A2420" stroke-width="1.2"/>'
  '<g stroke="#8A6E4A" stroke-width="1"><path d="M28 40 V62 M32 40 V62 M36 40 V62"/></g><path d="M6 56 Q20 52 32 56 T58 56 V64 H6Z" fill="#5A7A9A"/>')),
 ('rome', 'Rome', 'Colosseum', ['rome', 'roma'], stamp('#F2D9A8',
  '<path d="M6 58 V30 Q32 18 58 30 V58Z" fill="#D9A86A"/><path d="M42 58 V24 Q52 26 58 30 V58Z" fill="#C8945A"/>'
  + ''.join(f'<path d="M{x} {y} v-5 a2.5 2.5 0 0 1 5 0 v5z" fill="#8A5A34"/>' for y in (39, 50, 58) for x in range(9, 56, 7)) +
  '<path d="M6 30 Q32 18 58 30" stroke="#B8844A" stroke-width="1.5" fill="none"/>', '#9AB86A')),
 ('amsterdam', 'Amsterdam', 'Canal houses', ['amsterdam'], stamp('#BFD8F0',
  ''.join(f'<path d="M{x} 50 V{y+6} L{x+5} {y} L{x+10} {y+6} V50Z" fill="{c}"/><rect x="{x+3}" y="{y+10}" width="4" height="4" fill="#F4F1EA"/><rect x="{x+3}" y="{y+18}" width="4" height="4" fill="#F4F1EA"/>'
          for x, y, c in [(6, 20, '#B8442A'), (16, 16, '#3E5A7A'), (26, 22, '#E8B83A'), (36, 14, '#6A3A2A'), (46, 20, '#3E7A5A')]) +
  '<path d="M0 50 H64 V64 H0Z" fill="#4E7AAE"/><path d="M10 56 h12 M30 58 h16" stroke="#9CC6E0" stroke-width="1.5"/>')),
 ('florence', 'Florence', 'Duomo', ['florence', 'firenze'], stamp('#BFD8F0',
  '<path d="M14 60 V40 H50 V60Z" fill="#F2EEE4"/><path d="M18 40 Q18 18 32 14 Q46 18 46 40Z" fill="#C8542A"/>'
  '<g stroke="#F2EEE4" stroke-width="1.4"><path d="M32 14 V40 M25 17 Q22 28 22 40 M39 17 Q42 28 42 40"/></g><path d="M29 14 h6 v-5 h-6z" fill="#F2EEE4"/><path d="M31.5 9 V5 h1 V9z" fill="#C9A24B"/>'
  '<g fill="#3E7A5A"><rect x="18" y="46" width="3" height="10"/><rect x="26" y="46" width="3" height="10"/><rect x="35" y="46" width="3" height="10"/><rect x="43" y="46" width="3" height="10"/></g>', '#C8B898')),
 ('madrid', 'Madrid', 'Puerta de Alcalá', ['madrid'], stamp('#A8D0F0',
  '<path d="M6 58 V30 H58 V58Z" fill="#E8DCC0"/><path d="M20 30 L32 20 L44 30Z" fill="#D8C8A0"/><path d="M6 30 H58" stroke="#C8B48A" stroke-width="2"/>'
  + ''.join(f'<path d="M{x} 58 v-14 a{w/2} {w/2} 0 0 1 {w} 0 v14z" fill="#8A7A5A"/>' for x, w in [(10, 7), (19, 7), (28.5, 7), (38, 7), (47, 7)]), '#7FB069')),
 ('berlin', 'Berlin', 'Brandenburg Gate', ['berlin'], stamp('#BFD0E0',
  '<path d="M8 26 H56 V32 H8Z" fill="#C8B48A"/><path d="M8 32 V58 M17 32 V58 M26 32 V58 M38 32 V58 M47 32 V58 M56 32 V58" stroke="#D8C8A0" stroke-width="4"/>'
  '<path d="M24 26 L26 18 H38 L40 26Z" fill="#C8B48A"/><path d="M28 18 q4 -8 8 0" fill="#3E7A6A"/><path d="M30 14 L34 14 L33 10" stroke="#3E7A6A" stroke-width="2" fill="none"/>', '#9AB86A')),
 ('oslo', 'Oslo', 'Oslo Opera House', ['oslo'], stamp('#BFD8EA',
  '<path d="M2 48 L26 30 L44 30 L62 46 V52 H2Z" fill="#F4F1EA"/><path d="M28 30 L30 20 L42 20 L44 30Z" fill="#E0DCD2"/><path d="M26 30 L44 30" stroke="#C8C4BA"/>'
  '<g stroke="#9AA8B8" stroke-width="1"><path d="M30 24 h12 M30 27 h13"/></g><path d="M0 52 H64 V64 H0Z" fill="#3E6A9A"/><path d="M8 57 h14 M30 59 h18" stroke="#8EB8D8" stroke-width="1.5"/>')),
 ('lisbon', 'Lisbon', 'Tram 28', ['lisbon', 'lisboa'], stamp('#BFE0F0',
  '<g fill="#F4E8D8"><rect x="0" y="12" width="14" height="30"/><rect x="50" y="8" width="14" height="34"/></g><g fill="#5AA0C0"><rect x="3" y="18" width="3" height="4"/><rect x="8" y="26" width="3" height="4"/><rect x="54" y="16" width="3" height="4"/><rect x="58" y="26" width="3" height="4"/></g>'
  '<path d="M30 14 L32 6 L34 14" stroke="#3A3A3A" stroke-width="1.2" fill="none"/><path d="M6 6 L58 4" stroke="#3A3A3A" stroke-width=".8"/>'
  '<rect x="12" y="20" width="40" height="28" rx="4" fill="#F2C42E"/><rect x="12" y="38" width="40" height="5" fill="#F4F1EA"/>'
  '<g fill="#A8D0E8"><rect x="16" y="24" width="7" height="9" rx="1"/><rect x="26" y="24" width="7" height="9" rx="1"/><rect x="36" y="24" width="7" height="9" rx="1"/></g><rect x="45" y="24" width="4" height="16" fill="#C8942A"/>'
  '<g fill="#2A2420"><circle cx="20" cy="50" r="3"/><circle cx="44" cy="50" r="3"/></g><path d="M0 54 H64" stroke="#8A8A8A" stroke-width="2"/>', '#B8B0A0')),
 ('chicago', 'Chicago', 'Willis Tower', ['chicago'], stamp('#9CC4E8',
  '<g fill="#8A9AB0"><rect x="4" y="34" width="10" height="30"/><rect x="50" y="28" width="10" height="36"/><rect x="40" y="38" width="8" height="26"/></g>'
  '<path d="M18 64 V26 H24 V14 H30 V8 H36 V18 H42 V34 H46 V64Z" fill="#1E2028"/><path d="M28 8 V2 M33 8 V3" stroke="#1E2028" stroke-width="1.5"/>'
  '<g stroke="#4A4E5A" stroke-width=".8"><path d="M18 34 H46 M18 44 H46 M18 54 H46"/></g><path d="M0 58 H64 V64 H0Z" fill="#4E7AAE"/>')),
 ('los_angeles', 'Los Angeles', 'Palms at sunset', ['los angeles', 'la', 'hollywood', 'santa monica', 'culver city', 'beverly hills', 'venice beach', 'pasadena'], stamp('#F2A26A',
  '<path d="M0 0 H64 V24 H0Z" fill="#E8708A" opacity=".6"/><circle cx="32" cy="44" r="12" fill="#F7D04A"/><path d="M0 44 H64" stroke="#F7D04A" stroke-width="0"/>'
  '<path d="M0 48 Q16 44 32 48 T64 48 V64 H0Z" fill="#4E7AAE"/><path d="M6 54 h14 M36 56 h16" stroke="#8EB8D8" stroke-width="1.5"/>'
  '<g stroke="#2A2030" stroke-width="2" fill="none" stroke-linecap="round"><path d="M18 52 Q16 32 20 16"/><path d="M46 52 Q48 36 44 22"/></g>'
  '<g fill="#2A2030"><path d="M20 16 Q12 12 6 16 Q14 14 20 18Z"/><path d="M20 16 Q28 10 34 14 Q26 14 20 18Z"/><path d="M20 16 Q16 8 18 4 Q20 10 21 16Z"/><path d="M20 16 Q26 18 28 24 Q24 18 20 18Z"/>'
  '<path d="M44 22 Q36 18 32 22 Q38 20 44 24Z"/><path d="M44 22 Q52 18 56 22 Q50 20 44 24Z"/><path d="M44 22 Q42 14 46 10 Q46 16 45 22Z"/></g>')),
 ('san_francisco', 'San Francisco', 'Golden Gate Bridge', ['san francisco', 'sf', 'oakland', 'berkeley', 'bay area'], stamp('#CFE0EC',
  '<g fill="#F4F1EA" opacity=".85"><ellipse cx="14" cy="38" rx="16" ry="5"/><ellipse cx="50" cy="40" rx="16" ry="5"/></g>'
  '<path d="M0 48 H64 V64 H0Z" fill="#3E6A9A"/><path d="M0 40 H64" stroke="#C8442A" stroke-width="3"/>'
  '<path d="M16 54 V12 M48 54 V12" stroke="#C8442A" stroke-width="4"/><path d="M14 18 h4 M14 28 h4 M46 18 h4 M46 28 h4" stroke="#A8341E" stroke-width="2"/>'
  '<path d="M0 30 Q8 38 16 14 Q32 40 48 14 Q56 38 64 30" stroke="#C8442A" stroke-width="1.5" fill="none"/>'
  '<g stroke="#C8442A" stroke-width=".8"><path d="M22 40 V27 M28 40 V33 M36 40 V33 M42 40 V27 M8 40 V30 M56 40 V30"/></g>')),
 ('tokyo', 'Tokyo', 'Tokyo Tower', ['tokyo'], stamp('#BFD8F0',
  '<path d="M44 64 L54 40 L64 64Z" fill="#8AA0B8"/><path d="M47 48 L54 40 L58 48Z" fill="#F4F1EA"/>'
  '<path d="M32 6 L34 18 L40 40 L46 60 H40 L36 46 H28 L24 60 H18 L24 40 L30 18Z" fill="#E8542A"/>'
  '<path d="M26 34 H38 M25 40 H39" stroke="#F4F1EA" stroke-width="2.4"/><path d="M28 22 H36 V26 H28Z" fill="#F4F1EA"/><path d="M31.5 6 V2 h1 V6z" fill="#E8542A"/>', '#9AB86A')),
 ('venice', 'Venice', 'Gondola', ['venice', 'venezia'], stamp('#F2D9A8',
  '<g fill="#E8B88A"><rect x="0" y="10" width="16" height="34"/><rect x="48" y="6" width="16" height="38"/></g><g fill="#8A3A2A"><path d="M3 20 v-4 a2 2 0 0 1 4 0 v4z M9 20 v-4 a2 2 0 0 1 4 0 v4z M52 18 v-4 a2 2 0 0 1 4 0 v4z M58 18 v-4 a2 2 0 0 1 4 0 v4z"/></g>'
  '<path d="M0 44 H64 V64 H0Z" fill="#3E8A8A"/><path d="M8 54 h10 M44 58 h12" stroke="#8EC4C4" stroke-width="1.5"/>'
  '<path d="M8 46 Q30 54 54 44 Q56 40 58 38 Q56 44 52 48 Q30 56 10 50Z" fill="#141414"/><path d="M38 46 L44 24" stroke="#5A3A22" stroke-width="1.5"/>'
  '<circle cx="40" cy="30" r="2.6" fill="#E8C8A8"/><path d="M37 28 h6 v-1.6 h-6z" fill="#E8C24A"/><path d="M38 33 h4 v10 h-4z" fill="#F4F1EA"/><path d="M38 35 h4 M38 37 h4 M38 39 h4" stroke="#C8241C"/>')),
 ('athens', 'Athens', 'Parthenon', ['athens'], stamp('#A8D0F0',
  '<path d="M0 50 Q32 40 64 50 V64 H0Z" fill="#C8A878"/><path d="M10 26 L32 16 L54 26Z" fill="#E8DCC0"/><path d="M8 26 H56 V30 H8Z" fill="#D8C8A0"/>'
  '<path d="M12 30 V46 M19 30 V46 M26 30 V46 M33 30 V46 M40 30 V46 M47 30 V46 M53 30 V46" stroke="#EEE4CC" stroke-width="3.5"/><path d="M8 46 H56 V50 H8Z" fill="#D8C8A0"/>')),
 ('cairo', 'Cairo', 'Pyramids of Giza', ['cairo', 'giza'], stamp('#F7D88A',
  '<circle cx="48" cy="16" r="6" fill="#F2A23A"/><path d="M0 52 H64 V64 H0Z" fill="#E8C078"/>'
  '<path d="M4 52 L22 24 L40 52Z" fill="#D8A458"/><path d="M22 24 L40 52 H30Z" fill="#B8844A"/><path d="M30 52 L44 32 L58 52Z" fill="#D8A458"/><path d="M44 32 L58 52 H50Z" fill="#B8844A"/>')),
 ('sydney', 'Sydney', 'Sydney Opera House', ['sydney'], stamp('#9CC8EC',
  '<path d="M0 46 H64 V64 H0Z" fill="#2E6AA8"/><path d="M6 46 H58 V50 H6Z" fill="#C8B898"/>'
  '<path d="M10 46 Q12 30 26 24 Q22 34 22 46Z" fill="#F4F1EA"/><path d="M20 46 Q24 26 38 20 Q34 32 34 46Z" fill="#F4F1EA"/><path d="M32 46 Q36 30 50 26 Q46 36 46 46Z" fill="#F4F1EA"/><path d="M44 46 Q46 38 54 34 Q52 40 52 46Z" fill="#F4F1EA"/>'
  '<g stroke="#C8C4BA" stroke-width="1" fill="none"><path d="M14 46 Q16 34 24 27 M26 46 Q28 30 36 23 M38 46 Q40 34 48 28"/></g>')),
 ('barcelona', 'Barcelona', 'Sagrada Família', ['barcelona'], stamp('#F2C890',
  ''.join(f'<path d="M{x-3} 64 V{y+8} Q{x-3} {y} {x} {y-4} Q{x+3} {y} {x+3} {y+8} V64Z" fill="#C8A070"/><circle cx="{x}" cy="{y-5}" r="1.6" fill="#E8542A"/>'
          for x, y in [(14, 22), (22, 14), (32, 8), (42, 14), (50, 22)]) +
  '<g fill="#8A6A44">' + ''.join(f'<rect x="{x-1}" y="{y}" width="2" height="2"/>' for x in (14, 22, 32, 42, 50) for y in (34, 42)) + '</g>'
  '<path d="M8 64 V44 H56 V64Z" fill="#B88E60"/><path d="M26 64 v-12 a6 6 0 0 1 12 0 v12z" fill="#6A4E32"/>')),
]

assert len(CITIES) == len({c[0] for c in CITIES})
