"""Iris art emoji: original, simplified drawings of public-domain artworks, plus a few Iris originals.

Each entry is (id, title, artist, year, svg body drawn on a 64x64 tile).
Run `python3 tools/emoji_build.py` to write the SVGs and PNGs into assets/emoji.
"""

def tile(bg, body, frame='#C9A24B'):
    # A rounded "mini canvas" with a thin gold frame, clipped so nothing spills over.
    return (f'<defs><clipPath id="t"><rect width="64" height="64" rx="12"/></clipPath></defs>'
            f'<g clip-path="url(#t)"><rect width="64" height="64" fill="{bg}"/>{body}</g>'
            f'<rect x="1.5" y="1.5" width="61" height="61" rx="10.5" fill="none" stroke="{frame}" stroke-width="3"/>')

ART = [
 ('mona_lisa', 'Mona Lisa', 'Leonardo da Vinci', 'c. 1503–1519', tile('#5B6B44',
  '<path d="M0 40 Q16 30 30 38 T64 34 V64 H0Z" fill="#3E4A2E"/><path d="M0 22 Q20 14 40 24 T64 18 V30 Q40 30 22 34 T0 34Z" fill="#7C8A5A" opacity=".7"/>'
  '<path d="M18 64 Q18 44 32 42 Q46 44 46 64Z" fill="#2B2418"/>'
  '<path d="M20 30 Q19 12 32 11 Q45 12 44 30 Q46 44 44 50 L40 36 Q32 40 24 36 L20 50 Q18 44 20 30Z" fill="#2A1B10"/>'
  '<ellipse cx="32" cy="27" rx="8.5" ry="11" fill="#D6A867"/>'
  '<path d="M27.5 25.5 h3 M33.5 25.5 h3" stroke="#4A3218" stroke-width="1.4" stroke-linecap="round"/>'
  '<path d="M29 32.5 Q32 34.5 35.5 32" stroke="#8A4E2A" stroke-width="1.3" fill="none" stroke-linecap="round"/>'
  '<path d="M24 58 Q32 52 40 58 Q32 61 24 58Z" fill="#D6A867"/>')),
 ('scream', 'The Scream', 'Edvard Munch', '1893', tile('#E2682E',
  '<path d="M0 8 Q16 2 32 9 T64 7 V16 Q48 11 32 17 T0 16Z" fill="#F2A33A"/><path d="M0 20 Q20 14 36 22 T64 19 V27 Q46 22 30 29 T0 27Z" fill="#C93E2C"/>'
  '<path d="M64 28 Q46 30 40 40 Q34 52 64 50Z" fill="#2E4D8A"/><path d="M0 64 L64 30 V38 L10 64Z" fill="#8A5A34"/><path d="M0 46 L64 26" stroke="#5A3A22" stroke-width="1.5"/>'
  '<path d="M20 64 Q16 50 24 44 Q20 38 24 30 Q30 24 36 30 Q40 38 36 44 Q44 50 40 64Z" fill="#1F2438"/>'
  '<path d="M23 30 Q22 18 30 16 Q38 18 37 30 Q36 40 30 42 Q24 40 23 30Z" fill="#E8D9A0"/>'
  '<path d="M21 26 Q18 36 24 42 M39 26 Q42 36 36 42" stroke="#E8D9A0" stroke-width="4.5" fill="none" stroke-linecap="round"/>'
  '<ellipse cx="27" cy="26" rx="1.8" ry="2.4" fill="#3A3020"/><ellipse cx="33" cy="26" rx="1.8" ry="2.4" fill="#3A3020"/><ellipse cx="30" cy="34" rx="2" ry="3.2" fill="#3A3020"/>')),
 ('starry_night', 'The Starry Night', 'Vincent van Gogh', '1889', tile('#1C3A78',
  '<path d="M4 26 Q16 16 28 24 T52 22" stroke="#6E9BD6" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M10 34 Q24 26 36 32 T60 30" stroke="#4E7CC0" stroke-width="3" fill="none" stroke-linecap="round"/>'
  '<circle cx="50" cy="12" r="7" fill="#F2D04A" opacity=".35"/><path d="M47 7 A6 6 0 1 0 55 15 A7 7 0 0 1 47 7Z" fill="#F7D842"/>'
  '<g fill="#F7E27A"><circle cx="16" cy="12" r="2.6"/><circle cx="30" cy="9" r="2"/><circle cx="38" cy="18" r="2.2"/><circle cx="24" cy="18" r="1.6"/></g>'
  '<g fill="none" stroke="#F7E27A" stroke-width="1" opacity=".6"><circle cx="16" cy="12" r="4.5"/><circle cx="38" cy="18" r="4"/></g>'
  '<path d="M0 50 Q18 40 34 46 T64 42 V64 H0Z" fill="#2B4A8C"/><g fill="#1A2440"><rect x="34" y="48" width="6" height="6"/><rect x="42" y="50" width="7" height="5"/><rect x="51" y="48" width="5" height="7"/><path d="M44 50 v-7 h1 v7z"/></g><g fill="#F7D842"><rect x="36" y="50" width="1.5" height="1.5"/><rect x="45" y="52" width="1.5" height="1.5"/></g>'
  '<path d="M14 64 Q8 44 12 30 Q13 18 16 10 Q20 22 21 34 Q24 48 22 64Z" fill="#14221A"/>')),
 ('le_brun', "Self-Portrait in a Straw Hat", 'Élisabeth Vigée Le Brun', '1782', tile('#7FA9C6',
  '<path d="M0 34 Q8 28 16 36 Q12 44 0 44Z" fill="#C9B8B4"/><path d="M64 24 Q52 28 50 40 L64 44Z" fill="#A99AA6"/><path d="M21 22 Q15 38 22 44 H43 Q49 38 43 22Z" fill="#8A6A48"/><path d="M9 64 Q11 45 32 44 Q53 45 55 64Z" fill="#C77F88"/><path d="M7 64 Q6 50 16 47 Q20 56 17 64Z M48 48 Q58 52 58 64 H52Z" fill="#2B2733"/><path d="M28 36 h8 l3 8 l-7 6 l-7-6Z" fill="#E9BE9F"/><path d="M17 45 Q22 38 27 41 L32 49 L37 41 Q42 38 47 45 Q41 52 34 51 L32 56 L30 51 Q23 52 17 45Z" fill="#F6F0E4"/><ellipse cx="32" cy="29" rx="7.6" ry="9.4" fill="#F6D2B8"/><path d="M28 28.5 h2 M34 28.5 h2" stroke="#3A2418" stroke-width="1.2" stroke-linecap="round"/><path d="M30.5 33.7 h3" stroke="#C9524E" stroke-width="1.2" stroke-linecap="round"/><ellipse cx="32" cy="19" rx="23" ry="5.4" fill="#D9A94E"/><path d="M21 18 Q22 7 32 7 Q42 7 43 18 Q32 21 21 18Z" fill="#EBC675"/><path d="M38 14 Q42 3 53 5 Q60 9 56 18 Q53 11 47 11 Q42 12 38 14Z" fill="#F6F0E4"/><circle cx="27" cy="15.6" r="2.8" fill="#C93A3A"/><circle cx="22.6" cy="16.4" r="2" fill="#F6F0E4"/><circle cx="32" cy="16.4" r="2" fill="#4F6FAE"/><path d="M36 60 Q40 52 50 53 Q60 55 59 61 L56 64 H38Z" fill="#9A5A2E"/><g><circle cx="45" cy="56.5" r="1.6" fill="#C93A3A"/><circle cx="50" cy="56.6" r="1.6" fill="#F0C04A"/><circle cx="54.6" cy="58.6" r="1.6" fill="#F6F0E4"/></g>')),
 ('sunflowers', 'Sunflowers', 'Vincent van Gogh', '1888', tile('#E8C547',
  '<rect y="48" width="64" height="16" fill="#D99A2B"/><path d="M22 62 Q18 48 24 42 H40 Q46 48 42 62Z" fill="#F0C84A" stroke="#B8862A" stroke-width="1.5"/><path d="M24 48 h16" stroke="#3E6EB8" stroke-width="2"/>'
  '<g stroke="#6C8A2E" stroke-width="2"><path d="M30 42 L22 24 M32 42 L34 16 M34 42 L46 26 M30 42 L16 38"/></g>'
  + ''.join(f'<g transform="translate({x} {y})"><g fill="#F5A623">' + ''.join(f'<ellipse rx="2.2" ry="5" transform="rotate({a}) translate(0 -5)"/>' for a in range(0, 360, 36)) + f'</g><circle r="{r}" fill="#7A4A1E"/></g>'
           for x, y, r in [(22, 22, 4), (34, 14, 4.5), (46, 24, 4), (16, 36, 3.5)]))),
 ('pearl_earring', 'Girl with a Pearl Earring', 'Johannes Vermeer', 'c. 1665', tile('#121212',
  '<path d="M12 64 Q14 48 30 46 Q44 46 50 64Z" fill="#B8862E"/><path d="M28 48 Q34 52 40 48" stroke="#F2EAD0" stroke-width="2" fill="none"/>'
  '<path d="M22 32 Q22 18 34 18 Q44 20 44 32 Q44 44 34 46 Q24 44 22 32Z" fill="#E8C7A0"/>'
  '<path d="M20 26 Q20 10 34 10 Q46 12 46 24 Q40 18 32 20 Q24 22 22 32Z" fill="#2D5BA8"/><path d="M34 10 Q42 8 46 14 L44 22 Q40 14 34 10Z" fill="#203F7A"/>'
  '<path d="M44 18 Q52 24 50 44 Q46 36 44 30Z" fill="#E9C653"/>'
  '<ellipse cx="29" cy="30" rx="2" ry="2.4" fill="#2E2416"/><ellipse cx="37.5" cy="30" rx="1.6" ry="2.2" fill="#2E2416"/><path d="M30 39 Q33 41 36 39" stroke="#C04A3A" stroke-width="2" stroke-linecap="round" fill="none"/>'
  '<circle cx="24" cy="40" r="2.6" fill="#F4F1EA"/><circle cx="23.3" cy="39.3" r=".9" fill="#fff"/>')),
 ('great_wave', 'The Great Wave off Kanagawa', 'Katsushika Hokusai', 'c. 1831', tile('#EFE3C6',
  '<path d="M40 50 L48 38 L56 50Z" fill="#6E86A8"/><path d="M45 42.5 L48 38 L51 42.5 Q48 41 45 42.5Z" fill="#fff"/>'
  '<path d="M0 64 V44 Q6 22 24 14 Q40 8 46 18 Q38 14 32 20 Q28 26 34 30 Q24 30 22 40 Q20 52 30 56 Q44 58 52 50 Q60 56 64 52 V64Z" fill="#1D3E6E"/>'
  '<path d="M6 40 Q10 26 22 20 Q16 30 14 42Z" fill="#4E7AAE"/>'
  '<g fill="#fff"><circle cx="45" cy="18" r="2.2"/><circle cx="41" cy="15" r="1.8"/><circle cx="37" cy="15" r="1.6"/><circle cx="34" cy="19" r="1.4"/><circle cx="33" cy="24" r="1.4"/></g>'
  '<path d="M18 52 Q30 48 40 54" stroke="#E8DCC0" stroke-width="2.5" fill="none" stroke-linecap="round"/>', '#8A6A3A')),
 ('the_kiss', 'The Kiss', 'Gustav Klimt', '1907–1908', tile('#C8A040',
  '<g fill="#B08A2E" opacity=".6"><circle cx="8" cy="10" r="1.5"/><circle cx="56" cy="14" r="1.5"/><circle cx="12" cy="40" r="1.5"/><circle cx="54" cy="44" r="1.5"/></g>'
  '<path d="M10 64 Q14 54 22 56 Q28 58 34 64Z" fill="#3E8A4A"/><g fill="#E8508A"><circle cx="14" cy="60" r="1.6"/><circle cx="20" cy="58" r="1.6"/><circle cx="26" cy="61" r="1.6"/></g>'
  '<path d="M24 64 Q20 40 28 22 Q36 12 46 16 Q52 26 48 44 Q46 56 44 64Z" fill="#E6C24A"/>'
  '<g fill="#1E1E1E"><rect x="36" y="24" width="4" height="7"/><rect x="42" y="30" width="3.5" height="8"/><rect x="38" y="40" width="4" height="7"/><rect x="44" y="46" width="3" height="7"/></g>'
  '<g fill="#F4F1EA"><rect x="41" y="22" width="3" height="5"/><rect x="36" y="34" width="3" height="5"/><rect x="40" y="52" width="3" height="5"/></g>'
  '<g fill="#D9534F"><circle cx="28" cy="40" r="2.4"/><circle cx="30" cy="50" r="2"/></g><g fill="#4A7AC0"><circle cx="32" cy="32" r="2"/><circle cx="27" cy="56" r="2"/></g>'
  '<ellipse cx="40" cy="15" rx="6" ry="5" fill="#2A2018"/><ellipse cx="28" cy="22" rx="5" ry="5.5" fill="#F0D0B0" transform="rotate(-30 28 22)"/><path d="M22 14 Q24 10 30 14 Q26 18 23 20Z" fill="#D06A2A"/>')),
 ('birth_of_venus', 'The Birth of Venus', 'Sandro Botticelli', 'c. 1485', tile('#BFD8CF',
  '<rect y="40" width="64" height="24" fill="#6FA69A"/><path d="M0 46 l6 -2 l6 2 l6 -2 l6 2 l6 -2 l6 2 l6 -2 l6 2 l6 -2 l6 2 l4 -1" stroke="#9CC6BC" fill="none"/>'
  '<path d="M14 58 Q32 40 50 58Z" fill="#E7C9A0"/><g stroke="#C9A27A" stroke-width="1.2"><path d="M32 46 L20 58 M32 46 L26 58 M32 46 L32 58 M32 46 L38 58 M32 46 L44 58"/></g>'
  '<path d="M27 50 Q26 34 28 26 Q32 22 36 26 Q38 34 37 50Z" fill="#F2DCC4"/>'
  '<circle cx="32" cy="18" r="5" fill="#F2DCC4"/>'
  '<path d="M27 16 Q30 9 36 12 Q40 18 38 30 Q40 42 34 50 Q38 38 34 28 Q36 20 32 14 Q29 16 27 22Z" fill="#D8843A"/>')),
 ('creation_of_adam', 'The Creation of Adam', 'Michelangelo', 'c. 1512', tile('#CFC3A6',
  '<path d="M44 0 Q64 2 64 20 V30 Q54 26 46 18Z" fill="#B85C6A"/><path d="M40 0 Q50 6 60 4" stroke="#E8E4DA" stroke-width="3" fill="none"/>'
  '<path d="M64 22 Q52 22 42 26" stroke="#E8BE96" stroke-width="9" fill="none" stroke-linecap="round"/>'
  '<path d="M43 23 L33 24.5" stroke="#E8BE96" stroke-width="4" stroke-linecap="round"/><path d="M44 27 Q40 30 38 30 M46 29 Q43 32 41 33" stroke="#E8BE96" stroke-width="3.4" stroke-linecap="round"/>'
  '<path d="M0 50 Q10 44 20 40" stroke="#D9A87C" stroke-width="9" fill="none" stroke-linecap="round"/>'
  '<path d="M19 39 Q24 36 28 35.5" stroke="#D9A87C" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M18 42 Q22 43 24 46 M16 44 Q19 47 20 50" stroke="#D9A87C" stroke-width="3.2" stroke-linecap="round"/>'
  '<path d="M29.5 35 L31.5 26" stroke="#F7E8A8" stroke-width="1" stroke-dasharray="1 1.5" opacity=".9"/>'
  '<g stroke="#9A8A6E" stroke-width=".8" fill="none"><path d="M22 41 q2 -1 4 -1 M48 25 q-2 0 -4 1"/></g>')),
 ('american_gothic', 'American Gothic', 'Grant Wood', '1930', tile('#AFC6D9',
  '<path d="M6 34 L32 8 L58 34Z" fill="#F2EEE4"/><path d="M28 26 Q32 16 36 26 V32 H28Z" fill="#2E3A4A"/><path d="M6 34 H58 V64 H6Z" fill="#E6DCCB"/>'
  '<path d="M12 64 Q12 48 26 46 Q36 48 38 64Z" fill="#1E2430"/><path d="M22 46 L26 56 L30 46" fill="#F4F1EA"/>'
  '<ellipse cx="25" cy="36" rx="7" ry="9" fill="#E0B898"/><path d="M18 32 Q19 24 25 24 Q31 24 32 32 Q28 28 25 28 Q22 28 18 32Z" fill="#D9D2C2"/>'
  '<g fill="none" stroke="#3A3A3A" stroke-width="1.2"><circle cx="22.5" cy="35" r="2.2"/><circle cx="28" cy="35" r="2.2"/><path d="M24.7 35 h1"/></g><path d="M23 41.5 h5" stroke="#8A5A4A" stroke-width="1.2"/>'
  '<path d="M44 64 Q44 52 50 50 Q58 52 60 64Z" fill="#2A2A2A"/><ellipse cx="50" cy="44" rx="5" ry="6.5" fill="#E4C0A0"/><path d="M45 42 Q46 36 50 36 Q55 36 55 42 Q52 39 50 39 Q48 39 45 42Z" fill="#B8703A"/>'
  '<g stroke="#8A8A8A" stroke-width="1.6" stroke-linecap="round" fill="none"><path d="M38 64 V40"/><path d="M34 40 V34 M38 40 V33 M42 40 V34 M34 40 H42"/></g>')),
 ('water_lilies', 'Water Lilies', 'Claude Monet', '1899', tile('#4E8A7A',
  '<path d="M0 0 H64 V20 Q32 12 0 20Z" fill="#2F5E3E"/><path d="M4 30 Q32 4 60 30" stroke="#7FB069" stroke-width="4" fill="none"/><g stroke="#7FB069" stroke-width="1.8"><path d="M12 22 v8 M20 16 v14 M28 13 v17 M36 13 v17 M44 16 v14 M52 22 v8"/></g>'
  '<g fill="#7FB069"><ellipse cx="14" cy="44" rx="9" ry="3.5"/><ellipse cx="40" cy="40" rx="8" ry="3"/><ellipse cx="30" cy="54" rx="11" ry="4"/><ellipse cx="54" cy="52" rx="7" ry="3"/></g>'
  '<g fill="#F2A8C0"><circle cx="16" cy="42" r="2.2"/><circle cx="32" cy="52" r="2.6"/><circle cx="54" cy="50" r="2"/></g><g fill="#fff" opacity=".8"><circle cx="40" cy="38.5" r="1.8"/></g>'
  '<path d="M6 34 h10 M44 30 h12 M20 62 h16" stroke="#8EC4C0" stroke-width="1.2" stroke-linecap="round"/>')),
 ('impression_sunrise', 'Impression, Sunrise', 'Claude Monet', '1872', tile('#7E93A6',
  '<path d="M0 0 H64 V30 Q40 24 0 32Z" fill="#9AA8B0"/><g fill="#5E7084" opacity=".8"><rect x="6" y="20" width="2" height="14"/><rect x="12" y="24" width="1.5" height="10"/><rect x="44" y="18" width="1.5" height="12"/><rect x="52" y="22" width="2" height="10"/></g>'
  '<circle cx="38" cy="22" r="5" fill="#F26B2A"/><g stroke="#F26B2A" stroke-width="2" stroke-linecap="round"><path d="M35 36 h6 M34 41 h8 M36 46 h5 M35 51 h7"/></g>'
  '<path d="M14 48 Q20 46 26 48 L24 51 H16Z" fill="#2A3442"/><path d="M19 47 L21 40" stroke="#2A3442" stroke-width="1.4"/>'
  '<path d="M44 56 Q48 54 52 56 L51 58 H45Z" fill="#3A4656"/><path d="M8 40 h10 M46 44 h10 M10 58 h14" stroke="#A8B8C4" stroke-width="1.4" stroke-linecap="round"/>')),
 ('milkmaid', 'The Milkmaid', 'Johannes Vermeer', 'c. 1658', tile('#D8CFB8',
  '<path d="M48 6 h12 v18 h-12z" fill="#BFB8A0"/><path d="M0 46 H64 V64 H0Z" fill="#6A7A54"/>'
  '<path d="M18 64 Q16 40 22 32 H42 Q48 40 46 64Z" fill="#3C5FA0"/><path d="M22 32 Q24 24 32 24 Q40 24 42 32 L40 42 H24Z" fill="#E8C24A"/>'
  '<path d="M22 34 L14 40 L22 44 M42 34 L46 40 L42 44" stroke="#E8C24A" stroke-width="5" fill="none" stroke-linecap="round"/>'
  '<circle cx="32" cy="17" r="7" fill="#E8C7A0"/><path d="M24 16 Q24 6 32 7 Q40 6 40 16 Q36 11 32 11 Q28 11 24 16Z" fill="#F4F1EA"/>'
  '<path d="M10 40 h12 l-2 6 h-8z" fill="#B8864A"/><path d="M46 38 L52 36 L54 44 L48 46Z" fill="#B8704A"/><path d="M47 44 Q42 46 20 41" stroke="#F4F1EA" stroke-width="1.4" fill="none"/>', '#8A6A3A')),
 ('whistlers_mother', "Whistler's Mother", 'James McNeill Whistler', '1871', tile('#9A9890',
  '<path d="M0 0 H14 V64 H0Z" fill="#26262A"/><g fill="#F4F1EA" opacity=".5"><circle cx="5" cy="14" r="1.2"/><circle cx="9" cy="30" r="1.2"/><circle cx="5" cy="46" r="1.2"/></g>'
  '<rect x="22" y="8" width="18" height="13" fill="#2A2A2A"/><rect x="24" y="10" width="14" height="9" fill="#DAD6CC"/><rect y="52" width="64" height="12" fill="#5A5850"/>'
  '<path d="M30 58 Q28 42 36 34 Q42 30 46 36 Q52 46 54 58Z" fill="#1A1A1E"/><path d="M28 58 h28" stroke="#3A3A3A" stroke-width="3"/>'
  '<ellipse cx="44" cy="28" rx="4.5" ry="5.5" fill="#E6CCB4"/><path d="M41 22 Q44 19 48 22 L49 30 Q46 27 44 26 Q42 24 41 22Z" fill="#F4F1EA"/><path d="M40 36 Q36 40 38 44" stroke="#F4F1EA" stroke-width="2" fill="none"/>')),
 ('arnolfini', 'The Arnolfini Portrait', 'Jan van Eyck', '1434', tile('#7A5A3A',
  '<circle cx="32" cy="16" r="6" fill="#C9A24B"/><circle cx="32" cy="16" r="4" fill="#9AB0B8"/>'
  '<path d="M38 64 Q40 40 46 32 Q54 40 58 64Z" fill="#2F7A3A"/><circle cx="46" cy="27" r="4" fill="#E8D0B8"/><path d="M42 25 Q46 20 50 25" stroke="#F4F1EA" stroke-width="2.4" fill="none"/>'
  '<path d="M10 64 Q10 42 20 36 Q28 42 28 64Z" fill="#3A2418"/><path d="M14 40 L26 40 L24 64 L16 64Z" fill="#5A3A5A"/>'
  '<circle cx="20" cy="31" r="3.8" fill="#E0C4A8"/><path d="M10 28 Q20 14 30 28 Q20 25 10 28Z" fill="#141414"/><path d="M14 28 h12 v-3 h-12z" fill="#141414"/>'
  '<path d="M26 40 Q32 36 40 38" stroke="#E0C4A8" stroke-width="2" fill="none"/><path d="M28 60 Q32 56 36 60 L34 63 H30Z" fill="#A87A4A"/>')),
 ('garden_of_delights', 'The Garden of Earthly Delights', 'Hieronymus Bosch', 'c. 1490–1510', tile('#9FC08A',
  '<path d="M0 0 H64 V18 Q32 10 0 18Z" fill="#B8D4E0"/><path d="M46 20 Q50 8 54 20 Q54 30 50 32 Q46 30 46 20Z" fill="#E8A0B8"/><path d="M48 18 Q50 12 52 18" stroke="#4A7AC0" stroke-width="1.2" fill="none"/>'
  '<path d="M18 30 Q32 26 44 34 Q50 48 38 58 Q26 62 18 52 Q12 40 18 30Z" fill="#D9342B"/><path d="M18 30 Q24 22 32 28 Q38 22 44 34 Q32 30 18 30Z" fill="#3E8A3A"/>'
  '<g fill="#F2D04A"><circle cx="24" cy="38" r="1"/><circle cx="32" cy="36" r="1"/><circle cx="38" cy="42" r="1"/><circle cx="26" cy="48" r="1"/><circle cx="34" cy="50" r="1"/><circle cx="40" cy="52" r="1"/></g>'
  '<g fill="#F2D2BC"><circle cx="12" cy="56" r="2.4"/><path d="M10 58 h4 l1 5 h-6z"/><circle cx="52" cy="56" r="2.4"/><path d="M50 58 h4 l1 5 h-6z"/></g>')),
 # Two Iris originals, like the four further down: a flower filling the frame, and dots all over.
 ('giant_bloom', 'Giant Bloom', 'Iris original (Modernism)', '2026', tile('#3E6E6A',
  ''.join(f'<path d="M33 34 C{x1} {y1} {x2} {y2} 33 34Z" fill="{c}" stroke="#D77A72" stroke-width=".8"/>' for x1, y1, x2, y2, c in [(-14, -26, 62, -36, '#F3B8A6'), (30, -40, 104, 0, '#F7CDB8'), (84, -10, 84, 74, '#EFA898'), (88, 50, 22, 106, '#F9D8C6'), (44, 104, -28, 82, '#F3B8A6'), (-24, 78, -24, 0, '#F7CDB8')])
  + '<g fill="#A93B55">' + ''.join(f'<ellipse rx="4" ry="8.5" transform="translate(33 34) rotate({a}) translate(0 -7)"/>' for a in range(0, 360, 60)) + '</g><circle cx="33" cy="34" r="6.5" fill="#7A2342"/><circle cx="33" cy="34" r="4" fill="#F2C24B"/><g fill="#F6DC8C">' + ''.join(f'<circle r="1" transform="translate(33 34) rotate({a}) translate(0 -8)"/>' for a in range(0, 360, 45)) + '</g>')),
 ('dotted_pear', 'Dotted Pear', 'Iris original (Polka dots)', '2026', tile('#E85A8C',
  '<g fill="#F7B2C8">' + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}"/>' for x, y, r in [(8, 9, 3.6), (18, 7, 1.8), (9, 21, 2), (7, 33, 3.2), (10, 45, 1.8), (8, 57, 3.6), (56, 8, 3.6), (46, 6, 1.8), (55, 21, 2), (57, 33, 3.4), (55, 45, 1.8), (56, 57, 3.8), (20, 17, 2.6), (47, 16, 2.2)]) + '</g>'
  '<path d="M32 15 Q39 16 41 26 Q42 33 47 39 Q54 50 45 56 Q32 63 19 56 Q10 50 17 39 Q22 33 23 26 Q25 16 32 15Z" fill="#2BA39B"/><path d="M41 26 Q42 33 47 39 Q54 50 45 56 Q40 59 34 59.6 Q46 48 38 34 Q36 24 34 15.4 Q39 17 41 26Z" fill="#1C7C7C"/><path d="M32 16 Q31 9 36 5" stroke="#5B3420" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M33 10 Q40 3 49 8 Q42 14 33 10Z" fill="#8CBF3F"/>'
  '<g fill="#2A1F45">' + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}"/>' for x, y, r in [(31, 20, 1.4), (28, 25, 1.2), (36, 26, 1.8), (31, 31, 2.2), (39, 34, 1.6), (25, 35, 1.7), (33, 40, 3.4), (22, 43, 2.5), (43, 42, 2.6), (18, 49, 1.4), (28, 51, 3), (38, 51, 2.8), (46, 49, 1.7), (33, 57, 1.4)]) + '</g>')),
 ('ruysch', "Vase with Flowers", 'Rachel Ruysch', '1700', tile('#231D1C',
  '<rect y="55" width="64" height="9" fill="#8A6242"/><path d="M32 32 Q14 42 7 34 Q18 28 32 32Z M32 32 Q50 42 58 35 Q48 28 32 32Z M30 24 Q14 18 12 6 Q26 10 30 24Z M35 24 Q48 18 54 6 Q38 8 35 24Z" fill="#4E7A4A"/><path d="M25 43 H40 Q46 52 39 59 H26 Q19 52 25 43Z" fill="#7FA7A2"/><path d="M26 46 Q23 51 26 55" stroke="#B9D3CC" stroke-width="1.6" fill="none" stroke-linecap="round"/><g fill="#7566C4"><ellipse cx="47" cy="13" rx="3" ry="6"/><ellipse cx="42.6" cy="19" rx="3" ry="6" transform="rotate(50 42.6 19)"/><ellipse cx="51.4" cy="19" rx="3" ry="6" transform="rotate(-50 51.4 19)"/></g><path d="M47 18 v5" stroke="#F0C04A" stroke-width="2" stroke-linecap="round"/><path d="M28 18 Q25 9 30 5 L32.5 8 L35 4 Q40 9 36 18Z" fill="#E3A92F"/><path d="M32.5 8 L35 4 Q40 9 36 18 H33Z" fill="#C9452F"/><circle cx="18" cy="19" r="7.6" fill="#D9502E"/><circle cx="18.6" cy="19.6" r="5.2" fill="#EE7A4A"/><circle cx="18" cy="19" r="2.9" fill="#3A2320"/><circle cx="33" cy="29" r="10" fill="#F3C9C4"/><circle cx="33.6" cy="29.6" r="6.8" fill="#E29C9C"/><circle cx="33" cy="29" r="3.8" fill="#F9E1DA"/><circle cx="20" cy="33" r="6.6" fill="#F6F0E4"/><circle cx="20.6" cy="33.6" r="4.5" fill="#DAD1BF"/><circle cx="20" cy="33" r="2.5" fill="#F9F5EB"/><circle cx="47" cy="33" r="5.6" fill="#F2C24B"/><circle cx="47.6" cy="33.6" r="3.8" fill="#E39A1F"/><circle cx="47" cy="33" r="2.1" fill="#A8601F"/><circle cx="38" cy="41" r="3.6" fill="#F6EFE6"/><circle cx="38.6" cy="41.6" r="2.4" fill="#E9CDCB"/><circle cx="38" cy="41" r="1.4" fill="#C4577A"/><circle cx="9.6" cy="26" r="3" fill="#F6EFE6"/><circle cx="10.2" cy="26.6" r="2.0" fill="#E9CDCB"/><circle cx="9.6" cy="26" r="1.1" fill="#C4577A"/><circle cx="55" cy="27" r="3" fill="#F6EFE6"/><circle cx="55.6" cy="27.6" r="2.0" fill="#E9CDCB"/><circle cx="55" cy="27" r="1.1" fill="#C4577A"/>')),
 ('wanderer', 'Wanderer above the Sea of Fog', 'Caspar David Friedrich', 'c. 1818', tile('#C9D2D8',
  '<path d="M0 30 Q8 22 16 28 L24 22 Q32 28 40 24 L52 18 Q58 24 64 22 V40 H0Z" fill="#8A98A6"/>'
  '<g fill="#E8ECEE"><ellipse cx="14" cy="40" rx="14" ry="5"/><ellipse cx="44" cy="36" rx="16" ry="5"/><ellipse cx="54" cy="46" rx="12" ry="4"/><ellipse cx="8" cy="50" rx="10" ry="4"/></g>'
  '<path d="M10 64 L22 46 L34 44 L44 52 L50 64Z" fill="#3A3430"/>'
  '<path d="M28 46 L30 32 Q32 26 36 32 L38 46 L35 46 L34 40 L33 46Z" fill="#1E2A2A"/><circle cx="33" cy="24" r="3" fill="#5A3A22"/>'
  '<path d="M38 36 L44 48" stroke="#3A2A1A" stroke-width="1.4"/>')),
 ('liberty', 'Liberty Leading the People', 'Eugène Delacroix', '1830', tile('#B8A07A',
  '<g fill="#D8C8A0" opacity=".7"><ellipse cx="14" cy="20" rx="14" ry="8"/><ellipse cx="50" cy="40" rx="14" ry="10"/></g>'
  '<path d="M38 8 V30" stroke="#5A4A3A" stroke-width="2"/><path d="M38 8 L46 6 L46 18 L38 20Z" fill="#2A4CA8"/><path d="M46 6 L54 4 L54 16 L46 18Z" fill="#F4F1EA"/><path d="M54 4 L62 2 L62 14 L54 16Z" fill="#D9342B"/>'
  '<path d="M20 64 Q20 46 28 40 Q34 38 38 44 Q42 52 40 64Z" fill="#E8DCB8"/><path d="M34 32 L38 22" stroke="#EAC8A0" stroke-width="3.5" stroke-linecap="round"/>'
  '<circle cx="30" cy="32" r="5" fill="#EAC8A0"/><path d="M25 30 Q26 24 32 25 Q35 26 36 30 Q32 28 25 30Z" fill="#C9342B"/><path d="M25 34 Q22 38 24 42" stroke="#4A3220" stroke-width="2" fill="none"/>'
  '<path d="M0 58 Q16 52 24 60 L20 64 H0Z" fill="#4A3A2A"/>')),
 ('grande_jatte', 'A Sunday on La Grande Jatte', 'Georges Seurat', '1884–1886', tile('#8FB86A',
  '<rect width="64" height="18" fill="#BFD8E0"/><rect y="14" width="64" height="8" fill="#6AA0C0"/>'
  + ''.join(f'<circle cx="{x}" cy="{y}" r="0.9" fill="#{c}"/>' for x, y, c in [(6,28,'C8E08A'),(14,34,'5E8A3A'),(22,30,'C8E08A'),(10,44,'5E8A3A'),(26,48,'C8E08A'),(16,56,'5E8A3A'),(6,60,'C8E08A'),(28,60,'5E8A3A'),(20,40,'C8E08A'),(4,50,'5E8A3A')]) +
  '<path d="M44 26 Q36 20 30 26" fill="#E8508A"/><path d="M30 26 Q37 18 44 26Z" fill="#E8508A"/><path d="M37 25 V40" stroke="#3A2A2A" stroke-width="1.2"/>'
  '<path d="M38 64 Q36 44 40 38 Q44 36 46 40 Q54 50 56 64Z" fill="#2A2A3A"/><path d="M46 46 Q56 46 56 56" fill="#2A2A3A"/>'
  '<circle cx="42" cy="34" r="3" fill="#E8C8A8"/><path d="M39 32 Q42 27 46 32Z" fill="#2A2A3A"/>'
  '<path d="M30 60 Q26 58 24 60 Q26 63 30 62Z" fill="#3A2A1A"/><path d="M30 60 Q34 56 38 54" stroke="#3A2A1A" stroke-width=".8" fill="none"/>')),
 ('the_dance', 'Dance', 'Henri Matisse', '1910', tile('#2B4CA8',
  '<path d="M0 40 Q32 28 64 40 V64 H0Z" fill="#3E8A3A"/>'
  + ''.join(f'<g transform="translate({x} {y}) rotate({r})" fill="#E0582E"><circle cx="0" cy="-10" r="3.2"/><path d="M-3 -7 Q0 -8 3 -7 L4 4 L7 12 L4 12 L1 5 L-2 12 L-5 12 L-3 4Z"/></g>'
           for x, y, r in [(12, 40, -20), (24, 34, 10), (38, 36, -10), (50, 40, 20), (32, 50, 0)]) +
  '<g stroke="#E0582E" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M15 31 Q19 26 22 27 M27 27 Q31 24 35 29 M41 29 Q45 26 47 33 M12 34 Q20 46 28 44 M36 44 Q44 46 50 34"/></g>')),
 ('mondrian', 'Composition with Red, Blue and Yellow', 'Piet Mondrian', '1930', tile('#F4F1EA',
  '<rect x="18" y="0" width="46" height="40" fill="#D9342B"/><rect x="0" y="44" width="16" height="20" fill="#2A4CA8"/><rect x="56" y="54" width="8" height="10" fill="#F2D04A"/>'
  '<g fill="#141414"><rect x="16" y="0" width="3" height="64"/><rect x="0" y="40" width="64" height="3.5"/><rect x="0" y="20" width="16" height="3"/><rect x="54" y="43" width="2.5" height="21"/><rect x="54" y="52" width="10" height="2.5"/></g>', '#141414')),
 ('swan', 'The Swan, No. 9', 'Hilma af Klint', '1915', tile('#D9503F',
  '<path d="M0 32 H64" stroke="#8E2F2A" stroke-width=".8"/>'
  + ''.join(f'<g transform="{t}"><path d="M32 17 Q34 32 46 32 Q60 31 61 5 L55 2 L49 5 Q48 25 42 25 Q36 25 32 17Z" fill="#EFE4CE" stroke="{o}" stroke-width="1.2" stroke-linejoin="round"/><path d="M36 25 L39 30 L42 25 L47 31 L48 21 L56 24 L49.6 13 L60 14 L55 4" fill="none" stroke="#B59A6A" stroke-width=".8"/><path d="M55 4 v7 M51 7 h8" stroke="{k}" stroke-width="1.3"/></g><path d="M32 {17 if o == '#7FA3CF' else 47} {c}" fill="{f}"/>'
            for t, o, k, c, f in [('', '#7FA3CF', '#FFFFFF', 'Q23 8 14 14 Q7 20 7 32 H18 Q18 19 32 17Z', '#25211F'), ('matrix(1 0 0 -1 0 64)', '#E3B23C', '#25211F', 'Q23 56 14 50 Q7 44 7 32 H18 Q18 45 32 47Z', '#FFFFFF')])
  + '<path d="M32 17 Q23 8 14 14 Q11 17 9 22 L19 24 Q23 18 32 17Z" fill="#EFEBE2"/><path d="M32 47 Q23 56 14 50 Q11 47 9 42 L19 40 Q23 46 32 47Z" fill="#6E6965"/>'
  '<g stroke-width="1.4" stroke-linecap="round">' + ''.join(f'<path d="M12.5 29 V23" stroke="{["#E3B23C", "#7FA3CF", "#F3A79A"][i % 3]}" transform="rotate({i * 30} 12.5 32)"/>' for i in range(12)) + '</g><circle cx="12.5" cy="32" r="2" fill="#D9503F"/><circle cx="32" cy="17" r="1.3" fill="#FFF"/><circle cx="32" cy="47" r="1.3" fill="#25211F"/>')),
 ('ballerina', 'The Dance Class', 'Edgar Degas', '1874', tile('#9AAE8A',
  '<rect y="44" width="64" height="20" fill="#C9A878"/><path d="M0 44 H64" stroke="#8A6A44"/>'
  '<path d="M16 42 Q32 30 48 42 Q40 46 32 44 Q24 46 16 42Z" fill="#F4F1EA"/><path d="M18 42 Q32 34 46 42" stroke="#E8DCE8" stroke-width="2" fill="none"/>'
  '<path d="M28 36 Q30 24 32 22 Q34 24 36 36Z" fill="#F2DCC4"/><path d="M29 30 h6" stroke="#5AA0C0" stroke-width="3"/>'
  '<path d="M31 44 L29 60 M33 44 L36 60" stroke="#F2DCC4" stroke-width="2.4" stroke-linecap="round"/><path d="M27 60 h4 M35 60 h4" stroke="#F2B8C8" stroke-width="2" stroke-linecap="round"/>'
  '<path d="M30 26 Q22 20 20 12 M34 26 Q42 22 46 18" stroke="#F2DCC4" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
  '<circle cx="32" cy="18" r="4" fill="#F2DCC4"/><path d="M28 16 Q32 12 36 16 Q34 13 32 13 Q30 13 28 16Z" fill="#5A3A22"/><circle cx="35" cy="15" r="1.4" fill="#E8508A"/>')),
 ('venus_de_milo', 'Venus de Milo', 'Alexandros of Antioch', 'c. 150–125 BCE', tile('#4E5A6E',
  '<path d="M22 64 Q20 52 26 46 Q22 40 24 30 Q28 24 32 24 Q38 24 40 30 Q42 40 38 46 Q46 52 42 64Z" fill="#ECE8E0"/>'
  '<path d="M24 46 Q32 42 40 46 Q42 54 36 56 Q30 52 24 50Z" fill="#D8D2C6"/><path d="M26 50 Q32 54 38 50 M28 56 Q32 58 36 56" stroke="#BEB6A8" stroke-width="1.2" fill="none"/>'
  '<circle cx="32" cy="18" r="6" fill="#ECE8E0"/><path d="M27 15 Q32 10 37 15 Q36 12 32 11 Q28 12 27 15Z" fill="#D8D2C6"/><circle cx="32" cy="12" r="2.4" fill="#D8D2C6"/>'
  '<g fill="#BEB6A8"><circle cx="28" cy="34" r="1"/><circle cx="36" cy="34" r="1"/></g>')),
 ('david', 'David', 'Michelangelo', '1501–1504', tile('#7E8A9A',
  '<path d="M18 64 Q20 50 26 48 L28 40 H38 L40 48 Q48 50 50 64Z" fill="#EEEBE4"/>'
  '<path d="M22 28 Q22 12 33 12 Q44 12 44 28 Q44 40 34 42 Q24 40 22 28Z" fill="#EEEBE4"/>'
  '<g fill="#D8D2C6">' + ''.join(f'<circle cx="{x}" cy="{y}" r="3.2"/>' for x, y in [(24, 18), (28, 13), (33, 11), (38, 12), (42, 16), (44, 22), (22, 24)]) + '</g>'
  '<path d="M37 26 h4 M29 26 h3" stroke="#8A8478" stroke-width="1.6" stroke-linecap="round"/><path d="M36 28 L37 33 L35 33" stroke="#BEB6A8" stroke-width="1.2" fill="none"/><path d="M33 37 h4" stroke="#BEB6A8" stroke-width="1.4"/>')),
 ('thinker', 'The Thinker', 'Auguste Rodin', '1904', tile('#C9D4DC',
  '<rect x="8" y="52" width="48" height="12" fill="#8A8478"/>'
  '<path d="M18 52 Q16 40 22 32 Q26 26 32 28 Q38 32 36 42 L42 40 Q48 42 48 52Z" fill="#3A4A44"/>'
  '<path d="M34 38 Q40 34 40 28 L38 24" stroke="#3A4A44" stroke-width="5" fill="none" stroke-linecap="round"/>'
  '<circle cx="34" cy="20" r="6" fill="#3A4A44"/><path d="M40 50 L42 62 M24 52 L22 62" stroke="#3A4A44" stroke-width="5" stroke-linecap="round"/>'
  '<path d="M26 30 Q30 28 32 32" stroke="#5E7068" stroke-width="1.4" fill="none"/>')),
 ('winged_victory', 'Winged Victory of Samothrace', 'Unknown Greek sculptor', 'c. 190 BCE', tile('#3E4A5E',
  '<path d="M14 64 L18 52 H46 L50 64Z" fill="#9A9488"/>'
  '<path d="M26 52 Q24 38 28 28 Q32 24 36 28 Q40 38 38 52Z" fill="#ECE8E0"/><path d="M28 34 Q32 40 36 34 M27 44 Q32 48 37 44" stroke="#C8C0B2" stroke-width="1.2" fill="none"/>'
  '<path d="M34 28 Q44 14 58 6 Q56 18 50 24 Q54 26 52 30 Q44 30 38 32Z" fill="#ECE8E0"/><path d="M40 26 L54 12 M42 28 L56 18" stroke="#C8C0B2" stroke-width="1"/>'
  '<path d="M30 28 Q22 18 14 14 Q16 22 22 28Z" fill="#D8D2C6"/>')),
 ('nefertiti', 'Bust of Nefertiti', 'Thutmose', 'c. 1345 BCE', tile('#2E3E5E',
  '<path d="M18 64 Q18 52 28 50 H40 Q50 52 50 64Z" fill="#3E8A7A"/><path d="M20 58 Q34 52 48 58" stroke="#E8B83A" stroke-width="2.5" fill="none"/><path d="M22 62 Q34 56 46 62" stroke="#D9342B" stroke-width="2" fill="none"/>'
  '<path d="M30 50 L30 40 H38 L38 50Z" fill="#C88A5A"/>'
  '<path d="M26 30 Q26 22 32 22 Q38 22 39 30 L40 36 Q38 42 33 42 Q28 42 27 38Z" fill="#C88A5A"/>'
  '<path d="M26 24 L22 6 Q34 0 46 6 L40 26Z" fill="#2E5A9A"/><path d="M24 14 Q34 10 44 14" stroke="#E8B83A" stroke-width="2.2" fill="none"/><path d="M26 22 H40" stroke="#E8B83A" stroke-width="2"/>'
  '<path d="M34 30 h4" stroke="#1A1A1A" stroke-width="1.6" stroke-linecap="round"/><path d="M34 37 h3" stroke="#9A3A2A" stroke-width="1.6" stroke-linecap="round"/>')),
 ('the_swing', 'The Swing', 'Jean-Honoré Fragonard', '1767', tile('#3E6A3A',
  '<g fill="#5E8A4A"><circle cx="10" cy="10" r="14"/><circle cx="54" cy="8" r="14"/><circle cx="34" cy="4" r="10"/></g><g fill="#8EB46A" opacity=".7"><circle cx="20" cy="16" r="6"/><circle cx="46" cy="18" r="5"/></g>'
  '<path d="M26 0 L30 34 M44 0 L40 34" stroke="#5A3A22" stroke-width="1.2"/>'
  '<path d="M20 44 Q24 30 34 32 Q46 32 48 42 Q36 50 20 44Z" fill="#F2A8B8"/><path d="M24 42 Q34 38 44 42" stroke="#E888A0" stroke-width="1.4" fill="none"/>'
  '<circle cx="34" cy="26" r="4" fill="#F4DCC8"/><path d="M30 24 Q34 20 38 24 L40 22 Q34 16 28 22Z" fill="#E8D0A0"/><path d="M38 24 l4 -2" stroke="#F2A8B8" stroke-width="2"/>'
  '<path d="M44 42 L52 46" stroke="#F4DCC8" stroke-width="2.4" stroke-linecap="round"/><path d="M56 34 q3 -1 4 2 l-3 1z" fill="#F2A8B8"/>'
  '<path d="M0 64 Q20 54 40 60 T64 56 V64Z" fill="#2E4A2A"/>')),
 ('las_meninas', 'Las Meninas', 'Diego Velázquez', '1656', tile('#4A3E32',
  '<rect x="40" y="6" width="16" height="12" fill="#6A5A48"/><rect x="42" y="8" width="12" height="8" fill="#D8C8A0" opacity=".5"/>'
  '<path d="M10 62 Q8 44 20 42 H44 Q56 44 54 62Z" fill="#E8DCC4"/><path d="M14 52 h36 M16 58 h32" stroke="#C9B898" stroke-width="1.2"/>'
  '<path d="M26 42 Q28 32 32 32 Q36 32 38 42Z" fill="#E8DCC4"/><g fill="#E8508A"><circle cx="28" cy="40" r="1.4"/><circle cx="36" cy="40" r="1.4"/></g>'
  '<circle cx="32" cy="25" r="5.5" fill="#F4DCC8"/><path d="M26 24 Q26 16 32 16 Q38 16 38 24 L40 32 Q38 28 36 24 Q34 20 30 22 Q28 26 24 32Z" fill="#E8C878"/>'
  '<path d="M30 25 h1 M33.5 25 h1" stroke="#3A2A1A" stroke-width="1.4" stroke-linecap="round"/>')),
 ('leyster', "Self-Portrait", 'Judith Leyster', 'c. 1630', tile('#8E846C',
  '<path d="M44 16 L64 11 V59 L43 56Z" fill="#CDB98C"/><path d="M49 52 Q48 32 57 30 Q64 31 64 52Z" fill="#5F86A8"/><circle cx="56.5" cy="25" r="4" fill="#E3B08C"/><path d="M51 24 Q52 17 58 18 Q63 20 61.6 24Z" fill="#456A8C"/><path d="M52 40 Q54 35 60 36 Q61 41 54 42Z" fill="#A8562A"/><path d="M4 64 Q5 42 22 41 Q40 42 42 64Z" fill="#2A2726"/><path d="M0 44 Q8 38 12 46 L28 47 L29 53 L10 58 L0 60Z" fill="#A8607A"/><ellipse cx="24" cy="39" rx="19" ry="7" fill="#F7F3EA"/><path d="M9 41 l5-3 M17 45 l2.4-4 M31 45 l-2.4-4 M39 41 l-5-3" stroke="#C9C1B1" stroke-width="1"/><path d="M12 32 Q8 9 25 8 Q40 9 37 32Z" fill="#F7F3EA"/><path d="M15 22 Q17 12 25 12 Q34 12 35 22Z" fill="#4A3020"/><ellipse cx="25" cy="25" rx="9" ry="10.4" fill="#F0C6A4"/><path d="M20.2 24.5 h2 M27.8 24.5 h2" stroke="#3A2418" stroke-width="1.2" stroke-linecap="round"/><path d="M23.5 30.2 h3" stroke="#B5524A" stroke-width="1.2" stroke-linecap="round"/><path d="M21 30 Q25 34 29 30Z" fill="#B5443E"/><path d="M34 46 L50 55" stroke="#3A2620" stroke-width="1.6" stroke-linecap="round"/><circle cx="32" cy="49" r="4" fill="#F0C6A4"/><circle cx="50" cy="55" r="1.6" fill="#C9452F"/>')),
 ('temeraire', 'The Fighting Temeraire', 'J. M. W. Turner', '1839', tile('#E8A848',
  '<path d="M0 0 H64 V20 Q40 14 0 24Z" fill="#9AB0C0"/><circle cx="52" cy="34" r="6" fill="#F26B2A"/><path d="M0 36 Q32 30 64 38 V64 H0Z" fill="#C88A4A"/>'
  '<g stroke="#F26B2A" stroke-width="2" stroke-linecap="round"><path d="M46 44 h12 M44 50 h14"/></g>'
  '<g stroke="#E8E4D8" stroke-width="1.4"><path d="M14 40 V10 M22 40 V8 M30 40 V12"/><path d="M10 16 h8 M18 14 h8 M26 18 h8 M11 24 h6 M19 22 h6 M27 26 h6"/></g>'
  '<path d="M6 40 L36 40 L34 46 L10 46Z" fill="#E8E4D8"/><path d="M36 44 L46 44 L44 48 L38 48Z" fill="#2A2420"/><path d="M42 44 V38" stroke="#2A2420" stroke-width="2"/><path d="M42 38 Q38 30 30 30" stroke="#5A4A44" stroke-width="3" fill="none" opacity=".7"/>')),
 ('judith', 'Judith Slaying Holofernes', 'Artemisia Gentileschi', 'c. 1620', tile('#2A211D',
  '<path d="M0 43 Q10 42 18 50 L16 57 H0Z" fill="#8E2028"/><path d="M0 55 Q22 49 40 52 T64 50 V64 H0Z" fill="#F0EADC"/><path d="M19 54 Q26 56 25 64 H19Z" fill="#A8232B"/>'
  '<path d="M7 45 Q9 26 21 24 Q33 25 34 42 Q28 48 7 45Z" fill="#33548A"/><ellipse cx="22" cy="18.5" rx="6" ry="7" fill="#E3B08C"/><path d="M14.5 23 Q12 6 22 5.5 Q32 6 30 22 Q28 13 22 12.5 Q17 13 14.5 23Z" fill="#F0EADC"/><path d="M18.6 18.5 h2 M23 18.5 h2" stroke="#4A3218" stroke-width="1.2" stroke-linecap="round"/><path d="M12 32 L21 40" stroke="#E3B08C" stroke-width="4" stroke-linecap="round"/>'
  '<path d="M36 55 Q36 31 48 28 Q61 30 62 55Z" fill="#D9A232"/><path d="M42 30 Q48 34 55 30 L52 24 H45Z" fill="#E9BB97"/><circle cx="49" cy="15" r="9" fill="#4A2A1C"/><ellipse cx="47" cy="17" rx="6" ry="7.5" fill="#F2CBAA"/><path d="M41 15 Q43 7 50 9 Q55 11 53 18 Q50 11 41 15Z" fill="#4A2A1C"/><path d="M43.4 17 h2 M47.8 17 h2" stroke="#3A2418" stroke-width="1.2" stroke-linecap="round"/><path d="M44.6 21.4 h2.8" stroke="#A8483C" stroke-width="1.1" stroke-linecap="round"/>'
  '<path d="M27 49 Q28 44 35 45 Q42 47 41 54 Q38 60 31 59 Q25 56 27 49Z" fill="#32201A"/><ellipse cx="33.5" cy="52" rx="4.6" ry="3.6" fill="#D9A683"/>'
  '<path d="M21 42 L24 63" stroke="#D5DADD" stroke-width="2.4"/><path d="M16.5 43.6 L27 42" stroke="#D9A232" stroke-width="1.8" stroke-linecap="round"/><path d="M38 34 L23 40" stroke="#F2CBAA" stroke-width="4.4" stroke-linecap="round"/><path d="M43 31 L37 34.4" stroke="#EFC058" stroke-width="7.4" stroke-linecap="round"/><path d="M48 44 L37 49" stroke="#F2CBAA" stroke-width="4.2" stroke-linecap="round"/><path d="M53 41 L47.4 44.4" stroke="#EFC058" stroke-width="7" stroke-linecap="round"/>')),
 ('the_cradle', "The Cradle", 'Berthe Morisot', '1872', tile('#B9BCC0',
  '<rect x="36" width="28" height="44" fill="#3A302C"/><path d="M0 56 Q2 36 16 34 Q29 36 30 56Z" fill="#2F3440"/><path d="M11 36 Q16 33 18 35 L22 42 L26 35 Q28 34 30 37 L22 50Z" fill="#F3EEE4"/><path d="M18.6 29 h7 l1 6 l-4.4 7 l-4.4-7Z" fill="#F0C8AA"/><circle cx="13" cy="9.6" r="5.6" fill="#4A2F22"/><circle cx="12.4" cy="9" r="3" fill="#6B4632"/><path d="M8 41 Q12 34 11 26 Q8 9 21 9 Q31 10 30 21 L18 30 Q17 40 8 41Z" fill="#4A2F22"/><ellipse cx="23" cy="23" rx="7" ry="8.6" fill="#F0C8AA"/><path d="M19.2 22.5 h2 M24.8 22.5 h2" stroke="#3A2418" stroke-width="1.2" stroke-linecap="round"/><path d="M21.5 27.3 h3" stroke="#B5524A" stroke-width="1.2" stroke-linecap="round"/><path d="M15.6 20 Q18 12 25 13 Q30 15 30 20 Q24 16 15.6 20Z" fill="#4A2F22"/><path d="M18.4 33.4 Q22 34.6 26 33.4" stroke="#1E222B" stroke-width="1" fill="none"/><path d="M33 42 Q34 34 30.6 29" stroke="#F0C8AA" stroke-width="3.8" fill="none" stroke-linecap="round"/><path d="M33 43 v-4" stroke="#F3EEE4" stroke-width="5"/><path d="M0 54 L64 49 V64 H0Z" fill="#F3EEE4"/><path d="M46 4 H51 Q58 22 64 38 V55 L20 57 Q38 44 46 4Z" fill="#ECE9E2"/><path d="M46 4 Q40 42 20 57 Q42 50 49 4Z" fill="#FFF"/><path d="M51 6 Q54 28 51 40 M54 14 Q61 34 61 48" stroke="#CFCBC3" stroke-width="1" fill="none"/><circle cx="48.4" cy="4.6" r="3" fill="#E79A9A"/><path d="M36 51 Q40 43 50 43 Q59 45 59 53 Q48 57 36 51Z" fill="#FFF"/><circle cx="48" cy="48.6" r="4.6" fill="#F0C8AA"/><path d="M45 48.8 q1 .9 2 0 M49 48.8 q1 .9 2 0" stroke="#6B4632" stroke-width=".9" fill="none"/>')),
 ('childs_bath', "The Child's Bath", 'Mary Cassatt', '1893', tile('#7E9470',
  '<rect y="40" width="64" height="24" fill="#A8563C"/><g fill="#D9A0A0"><circle cx="8" cy="9" r="1.8"/><circle cx="54" cy="9" r="1.8"/><circle cx="57" cy="20" r="1.6"/></g><path d="M5 56 Q7 26 22 23 Q34 26 50 34 Q60 42 59 57Z" fill="#EFE9E4"/><g fill="none" stroke-width="3"><path d="M12 32 Q9 44 10 56 M43 33 Q50 44 51 57" stroke="#9A7FA8"/><path d="M18 26 Q16 40 17 56 M50 37 Q56 46 57 56" stroke="#5F8F7E"/></g><path d="M25 31 Q33 25 41 31 L45 43 Q34 51 24 44Z" fill="#FFF"/><path d="M27 31 Q34 24 40 31 Q34 35 27 31Z" fill="#F2C6AC"/><path d="M41 30 Q50 31 49 37 L44 40" stroke="#F2C6AC" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="19" cy="6" r="3.6" fill="#33262A"/><circle cx="20" cy="14.6" r="8" fill="#33262A"/><ellipse cx="22" cy="17.6" rx="5.4" ry="6.6" fill="#EDB99C"/><path d="M19 17.1 h2 M23 17.1 h2" stroke="#3A2418" stroke-width="1.2" stroke-linecap="round"/><path d="M20.5 20.900000000000002 h3" stroke="#B5524A" stroke-width="1.2" stroke-linecap="round"/><path d="M27.4 24 Q26 10 35 9.6 Q44 10 42.6 24Z" fill="#5A3426"/><ellipse cx="35" cy="19.4" rx="5.6" ry="6.4" fill="#F6D2BA"/><path d="M31.799999999999997 18.9 h2 M36.2 18.9 h2" stroke="#3A2418" stroke-width="1.2" stroke-linecap="round"/><path d="M33.5 22.599999999999998 h3" stroke="#B5524A" stroke-width="1.2" stroke-linecap="round"/><path d="M29 17.6 Q30 11.6 35 11.6 Q40 11.6 41 17.6 Q35 14.6 29 17.6Z" fill="#5A3426"/><path d="M29 46 L26 56 M37 46 L36 56" stroke="#F2C6AC" stroke-width="4" stroke-linecap="round"/><ellipse cx="29" cy="56" rx="16" ry="5" fill="#B79AC0"/><ellipse cx="29" cy="55.4" rx="13.6" ry="3.7" fill="#F4F1EE"/><ellipse cx="29" cy="55.8" rx="11" ry="2.6" fill="#A9CBDC"/><path d="M28 49 L26.4 55 M37 49 L36 55" stroke="#F2C6AC" stroke-width="4" stroke-linecap="round"/><path d="M13 39 Q16 48 22 54.6" stroke="#EDB99C" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M48 47 H55 L54 50 Q59 56 56 61 H47 Q44 56 49 50Z" fill="#F7F7F4"/><path d="M55 49 Q61 49 58 56" stroke="#F7F7F4" stroke-width="1.6" fill="none"/><circle cx="50.6" cy="56" r="1.6" fill="#D9607A"/>')),
 ('melting_clock', 'Melting Clock', 'Iris original (Surrealism)', '2026', tile('#EFB58E',
  '<path d="M0 34 Q16 24 32 32 T64 28 V46 H0Z" fill="#8A66A0"/><rect y="43" width="64" height="21" fill="#4C3A72"/><rect x="19" y="37" width="26" height="4" rx="1" fill="#F4F0E6"/><rect x="21" y="41" width="22" height="23" fill="#D8D0BE"/>'
  '<path d="M11 28 Q12 14 32 13 Q53 14 54 30 Q55 42 52 52 Q49 58 47 51 Q46 38 43 37 H22 Q18 44 14 39 Q10 34 11 28Z" fill="#D9A43A"/><path d="M14 28 Q15 17 32 16 Q50 17 51 30 Q52 42 50 49 Q48 38 44 34 H21 Q15 36 14 28Z" fill="#FAF3E0"/>'
  '<path d="M32 26 L25 20 M32 26 Q41 27 45 33" stroke="#3A2F4E" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="32" cy="26" r="1.6" fill="#C9452F"/><g stroke="#3A2F4E" stroke-width="1.2" stroke-linecap="round"><path d="M32 18 v2 M17 25 l2 .6 M47 24 l-2 .8 M22 32 l1-1.6"/></g>')),
 ('pop_portrait', 'Pop Portrait', 'Iris original (Pop Art)', '2026', tile('#F2C230',
  ''.join(f'<g transform="translate({x} {y})"><rect width="32" height="32" fill="{b}"/><path d="M6 25 Q3 6 16 4 Q29 6 26 25 Q16 29 6 25Z" fill="{h}"/><path d="M4 32 Q8 26 16 26 Q24 26 28 32Z" fill="{g}"/><ellipse cx="16" cy="17" rx="6.6" ry="8.2" fill="{f}"/><path d="M8.6 15 Q10 6 17 8 Q23 8 23.6 15 Q18 9 8.6 15Z" fill="{h}"/><circle cx="13" cy="16" r="2.9" fill="{g}"/><circle cx="19.4" cy="16" r="2.9" fill="{g}"/><path d="M13.4 21.6 Q16 23.8 18.8 21.6 Q16 20.4 13.4 21.6Z" fill="{m}"/></g>'
          for x, y, b, f, h, g, m in [(0, 0, '#F2C230', '#F6A6BE', '#4B2A8C', '#1E9E9A', '#D8342B'), (32, 0, '#E8508A', '#F7E08A', '#1F6FB2', '#2A1F45', '#E2562B'), (0, 32, '#29A6A6', '#F9C9A0', '#E2562B', '#4B2A8C', '#D81E6A'), (32, 32, '#5B3BA8', '#B9E3D0', '#F2C230', '#E8508A', '#D8342B')]))),
 ('school_of_athens', 'The School of Athens (Plato and Aristotle)', 'Raphael', '1509–1511', tile('#D8C9A8',
  '<path d="M9 64 V26 Q10 6 32 5 Q54 6 55 26 V64Z" fill="#CFE0E6"/><path d="M9 64 V26 Q10 6 32 5 Q54 6 55 26 V64" fill="none" stroke="#A8966C" stroke-width="2"/>'
  '<path d="M11 64 Q11 42 21 39 Q31 42 31 64Z" fill="#8E8396"/><path d="M12 64 Q18 56 23 40 Q31 43 31 64Z" fill="#D9603B"/><path d="M13 45 Q8 42 9.5 32" stroke="#8E8396" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M9.5 32 L9 24" stroke="#E3B594" stroke-width="2.4" stroke-linecap="round"/>'
  '<circle cx="21" cy="27" r="7" fill="#A8A092"/><ellipse cx="22" cy="28" rx="5" ry="6" fill="#E3B594"/><path d="M17 30 Q22 28.5 27 30 Q28 39 22.5 43 Q17 39 17 30Z" fill="#EDE7DA"/><path d="M20 27 h1.6 M24 27 h1.6" stroke="#4A3218" stroke-width="1.2" stroke-linecap="round"/>'
  '<path d="M33 64 Q33 42 43 39 Q54 42 54 64Z" fill="#6B4630"/><path d="M34 46 Q42 36 50 41 Q56 48 54 64 H48 Q46 52 34 50Z" fill="#7F9FC0"/><path d="M36 51 L29 49" stroke="#D9A077" stroke-width="3" stroke-linecap="round"/>'
  '<circle cx="43" cy="26" r="7.4" fill="#4A2E22"/><ellipse cx="42" cy="28" rx="5" ry="6" fill="#D9A077"/><path d="M37 30 Q42 28.5 47.4 30 Q47 37 42 37 Q37.4 36 37 30Z" fill="#4A2E22"/><path d="M39 27 h1.6 M43 27 h1.6" stroke="#2A1A10" stroke-width="1.2" stroke-linecap="round"/><rect x="42" y="54" width="10" height="6" rx="1" fill="#8A3B28" transform="rotate(-10 47 57)"/>')),
 ('two_sisters', 'The Two Sisters', 'Théodore Chassériau', '1843', tile('#3F5A4A',
  ''.join(f'<g transform="translate({x} 0)"><path d="M6 64 Q5 42 17 39 Q29 42 28 64Z" fill="#D8BC83"/><path d="M10 43 Q17 38 24 43 Q17 47 10 43Z" fill="#F1ECE0"/><rect x="14.5" y="33" width="5" height="8" fill="#D9A98A"/><ellipse cx="17" cy="24" rx="8.6" ry="9.6" fill="#2A1B18"/><ellipse cx="17" cy="26.5" rx="6" ry="8" fill="#F0CBAE"/><path d="M10.4 25 Q11 17 17 17 Q23 17 23.6 25 Q22 19.6 17 18.6 Q12 19.6 10.4 25Z" fill="#2A1B18"/><path d="M13.4 26 h2 M18.8 26 h2" stroke="#3A2418" stroke-width="1.3" stroke-linecap="round"/><path d="M15.4 31 h3.2" stroke="#B5524A" stroke-width="1.3" stroke-linecap="round"/><circle cx="9.6" cy="21" r="2" fill="#C23B34"/></g>' for x in (0, 30))
  + '<path d="M4 64 Q4 46 10 43 Q14 52 12 64Z" fill="#C23B34"/><path d="M60 64 Q60 46 54 43 Q50 52 52 64Z" fill="#C23B34"/><path d="M27 64 Q26 50 32 47 Q38 50 37 64Z" fill="#A92A30"/><path d="M20 55 Q32 50 43 55" stroke="#F0CBAE" stroke-width="3.4" fill="none" stroke-linecap="round"/>')),
 ('drip_painting', 'Drip Painting', 'Iris original (Abstract Expressionism)', '2026', tile('#DCCBA8',
  '<g fill="none" stroke-linecap="round"><g stroke="#A9896A" stroke-width="1.6"><path d="M2 14 Q20 2 30 22 T62 12 M4 50 Q22 64 34 44 T62 52"/></g>'
  '<g stroke="#26211F" stroke-width="2"><path d="M0 26 Q12 6 24 28 T44 18 T64 30 M6 60 Q10 34 26 46 T46 34 T62 60 M14 2 Q30 24 18 36 T34 60 M50 2 Q34 16 48 32 T44 62"/></g>'
  '<g stroke="#F8F3E8" stroke-width="1.6"><path d="M2 38 Q18 18 30 36 T62 22 M8 8 Q26 14 22 30 T44 48 T60 42 M4 54 Q24 38 36 56 T60 32 M36 4 Q26 24 40 30 T56 58"/></g>'
  '<g stroke="#26211F" stroke-width="1"><path d="M4 18 Q26 32 40 10 T60 40 M10 44 Q28 26 44 42 T62 16 M22 4 Q12 28 30 40 T50 58"/></g><g stroke="#3F7F8C" stroke-width="1.4"><path d="M6 30 Q20 48 34 28 T60 48"/></g><path d="M12 56 Q24 42 38 22 T58 8" stroke="#B5502F" stroke-width="1.2"/></g>'
  '<g fill="#26211F"><circle cx="13" cy="22" r="2"/><circle cx="46" cy="25" r="2.4"/><circle cx="28" cy="52" r="2"/><circle cx="54" cy="52" r="1.6"/></g><g fill="#F8F3E8"><circle cx="35" cy="14" r="1.8"/><circle cx="18" cy="46" r="1.6"/><circle cx="50" cy="38" r="1.6"/></g><circle cx="40" cy="50" r="1.6" fill="#B5502F"/>')),
 ('street_mask', 'Street Mask', 'Iris original (Neo-Expressionism)', '2026', tile('#F0B92E',
  '<path d="M0 0 H30 L22 18 L0 26Z" fill="#2E7FB0"/><path d="M64 38 L46 48 L42 64 H64Z" fill="#D8442F"/><g stroke="#1B1A1D" stroke-width="1.8" stroke-linecap="round" fill="none"><path d="M24 12 L20 5 M30 10 L29 4 M36 10 L38 4 M42 13 L47 6 M6 54 l5-4 l-1 6 l5-3"/></g>'
  '<path d="M14 30 Q15 11 32 10 Q50 11 50 30 Q49 50 40 56 Q30 60 23 55 Q14 46 14 30Z" fill="#1B1A1D"/><path d="M17 30 Q18 14 32 13 V32 Q24 34 20 40 Q17 36 17 30Z" fill="#D8442F"/><path d="M32 13 Q46 14 47 30 Q47 36 44 40 Q38 33 32 32Z" fill="#F5F0E4"/><path d="M20 40 Q32 28 44 40 L41 46 H23Z" fill="#3BA08E"/>'
  '<circle cx="25" cy="27" r="4.4" fill="#F5F0E4"/><circle cx="25" cy="27" r="1.8" fill="#1B1A1D"/><rect x="35" y="23" width="9" height="7.5" rx="1" fill="#F0B92E"/><circle cx="39.5" cy="27" r="2" fill="#D8442F"/><path d="M20 21 l9-1.4 M35 19.6 l9 1.6" stroke="#1B1A1D" stroke-width="1.8" stroke-linecap="round"/><path d="M31 30 L33.6 30 L35 36 H29.4Z" fill="#1B1A1D"/>'
  '<rect x="22" y="42" width="20" height="9" rx="1.5" fill="#F5F0E4"/><path d="M22 46.5 h20 M26 42 v9 M30 42 v9 M34 42 v9 M38 42 v9" stroke="#1B1A1D" stroke-width="1.2"/><path d="M50 14 h8 M51 18 h5" stroke="#F5F0E4" stroke-width="1.8" stroke-linecap="round"/>')),
 ('young_hare', 'Young Hare', 'Albrecht Dürer', '1502', tile('#EFE6D0',
  '<path d="M14 58 Q10 40 22 32 Q30 28 36 30 L44 22 Q50 20 50 28 Q50 36 46 42 Q50 52 44 58Z" fill="#8A6440"/>'
  '<path d="M40 24 Q36 6 40 4 Q44 6 44 22Z" fill="#7A5434"/><path d="M45 24 Q46 8 52 6 Q54 10 48 26Z" fill="#6A4A2E"/>'
  '<g stroke="#5A3E22" stroke-width=".8" fill="none"><path d="M18 44 q2 -2 4 0 M22 50 q2 -2 4 0 M28 40 q2 -2 4 0 M30 50 q2 -2 4 0 M36 46 q2 -2 4 0"/></g>'
  '<circle cx="45" cy="30" r="2.2" fill="#1A1410"/><circle cx="45.6" cy="29.4" r=".6" fill="#fff"/><path d="M50 36 l3 -1 M50 37 l3 1" stroke="#3A2A1A" stroke-width=".7"/>'
  '<path d="M18 58 h10 M34 58 h10" stroke="#5A3E22" stroke-width="3" stroke-linecap="round"/>', '#8A6A3A')),
 ('goldfinch', 'The Goldfinch', 'Carel Fabritius', '1654', tile('#E6DCC4',
  '<path d="M20 24 h2 v36 h-2z M20 24 h18 v2 h-18z M20 42 h20 v2 h-20z" fill="#7A5A3A"/><circle cx="38" cy="25" r="1.6" fill="#7A5A3A"/>'
  '<path d="M26 40 Q24 30 32 26 Q40 24 42 30 Q44 38 36 42Z" fill="#B8A07A"/><path d="M30 34 Q36 30 42 34 Q40 40 32 40Z" fill="#E8C24A"/>'
  '<path d="M30 38 L22 46 L26 40Z" fill="#2A2420"/><path d="M33 33 Q37 31 41 33" stroke="#2A2420" stroke-width="2"/>'
  '<circle cx="38" cy="27" r="4.4" fill="#D9342B"/><circle cx="37" cy="27" r="2" fill="#F4F1EA"/><circle cx="38.5" cy="26.5" r="1" fill="#141414"/><path d="M42 27 l3 1 l-3 1z" fill="#C8B8A0"/>'
  '<path d="M33 42 L32 46 M36 42 L36 46" stroke="#5A4A3A" stroke-width="1"/>', '#8A6A3A')),
 ('chess_game', "The Chess Game", 'Sofonisba Anguissola', '1555', tile('#B9CDC8',
  '<path d="M0 20 Q12 8 26 18 T50 14 L64 20 V40 H0Z" fill="#6E8F86"/><path d="M50 40 Q50 24 58 23 L64 24 V40Z" fill="#3A3430"/><path d="M52.4 19 Q53 10 59 10 L64 11 V20Z" fill="#F3EEE2"/><ellipse cx="59" cy="18" rx="4" ry="5" fill="#D9B091"/><g transform="translate(32 20)"><path d="M-12 32 Q-12 12 0 11 Q12 12 12 32Z" fill="#5B7A3A"/><path d="M-5 13 Q0 9 5 13 Q0 17 -5 13Z" fill="#F3EEE2"/><ellipse cy="1" rx="7.4" ry="8.6" fill="#5A3424"/><ellipse cx="0" cy="3" rx="5.4" ry="6.6" fill="#F5D0B4"/><path d="M-3.1 2.5 h2 M1.1 2.5 h2" stroke="#3A2418" stroke-width="1.2" stroke-linecap="round"/><path d="M-1.5 6.3 h3" stroke="#B5524A" stroke-width="1.2" stroke-linecap="round"/><path d="M-6 1 Q-5 -5 0 -5 Q5 -5 6 1 Q0 -3 -6 1Z" fill="#5A3424"/><path d="M-6 -2.6 Q0 -8 6 -2.6" stroke="#F3EEE2" stroke-width="1.2" fill="none"/></g><path d="M29.6 26.2 Q32 29 34.4 26.2Z" fill="#B5443E"/><g transform="translate(14 25)"><path d="M-12 32 Q-12 12 0 11 Q12 12 12 32Z" fill="#D3A544"/><path d="M-5 13 Q0 9 5 13 Q0 17 -5 13Z" fill="#F3EEE2"/><ellipse cy="1" rx="7.4" ry="8.6" fill="#6B3E26"/><ellipse cx="0" cy="3" rx="5.4" ry="6.6" fill="#F5D0B4"/><path d="M-3.1 2.5 h2 M1.1 2.5 h2" stroke="#3A2418" stroke-width="1.2" stroke-linecap="round"/><path d="M-1.5 6.3 h3" stroke="#B5524A" stroke-width="1.2" stroke-linecap="round"/><path d="M-6 1 Q-5 -5 0 -5 Q5 -5 6 1 Q0 -3 -6 1Z" fill="#6B3E26"/><path d="M-6 -2.6 Q0 -8 6 -2.6" stroke="#F3EEE2" stroke-width="1.2" fill="none"/></g><g transform="translate(49 28)"><path d="M-12 32 Q-12 12 0 11 Q12 12 12 32Z" fill="#A8323A"/><path d="M-5 13 Q0 9 5 13 Q0 17 -5 13Z" fill="#F3EEE2"/><ellipse cy="1" rx="7.4" ry="8.6" fill="#7A4A2C"/><ellipse cx="0" cy="3" rx="5.4" ry="6.6" fill="#F5D0B4"/><path d="M-3.1 2.5 h2 M1.1 2.5 h2" stroke="#3A2418" stroke-width="1.2" stroke-linecap="round"/><path d="M-1.5 6.3 h3" stroke="#B5524A" stroke-width="1.2" stroke-linecap="round"/><path d="M-6 1 Q-5 -5 0 -5 Q5 -5 6 1 Q0 -3 -6 1Z" fill="#7A4A2C"/><path d="M-6 -2.6 Q0 -8 6 -2.6" stroke="#F3EEE2" stroke-width="1.2" fill="none"/></g><path d="M11 53 H53 L64 64 H0Z" fill="#A8432F"/><path d="M21 47 H43 L48.4 60 H15.6Z" fill="#F3EEE2"/><path d="M24.7 47.0 L28.3 47.0 L27.9 50.2 L23.8 50.2Z" fill="#3A2620"/><path d="M32.0 47.0 L35.7 47.0 L36.1 50.2 L32.0 50.2Z" fill="#3A2620"/><path d="M39.3 47.0 L43.0 47.0 L44.3 50.2 L40.2 50.2Z" fill="#3A2620"/><path d="M19.6 50.2 L23.8 50.2 L22.9 53.5 L18.3 53.5Z" fill="#3A2620"/><path d="M27.9 50.2 L32.0 50.2 L32.0 53.5 L27.4 53.5Z" fill="#3A2620"/><path d="M36.1 50.2 L40.2 50.2 L41.1 53.5 L36.6 53.5Z" fill="#3A2620"/><path d="M22.9 53.5 L27.4 53.5 L27.0 56.8 L22.0 56.8Z" fill="#3A2620"/><path d="M32.0 53.5 L36.6 53.5 L37.0 56.8 L32.0 56.8Z" fill="#3A2620"/><path d="M41.1 53.5 L45.7 53.5 L47.1 56.8 L42.0 56.8Z" fill="#3A2620"/><path d="M16.9 56.8 L22.0 56.8 L21.1 60.0 L15.6 60.0Z" fill="#3A2620"/><path d="M27.0 56.8 L32.0 56.8 L32.0 60.0 L26.5 60.0Z" fill="#3A2620"/><path d="M37.0 56.8 L42.0 56.8 L42.9 60.0 L37.5 60.0Z" fill="#3A2620"/><path d="M17 46 L23 49.6 M46 46 L41 49" stroke="#F5D0B4" stroke-width="3.2" stroke-linecap="round"/><g fill="#D9502E"><path d="M29 53 h3 l-1.5-5Z"/><path d="M37 51.6 h3 l-1.5-5Z"/></g><path d="M33 57.6 h3 l-1.5-5Z" fill="#D9A43A"/>')),
 ('woman_parasol', 'Woman with a Parasol', 'Claude Monet', '1875', tile('#9CC4E0',
  '<g fill="#F4F1EA" opacity=".8"><ellipse cx="14" cy="14" rx="12" ry="5"/><ellipse cx="50" cy="26" rx="12" ry="4"/></g>'
  '<path d="M0 50 Q32 40 64 52 V64 H0Z" fill="#8EB46A"/><g stroke="#C8E08A" stroke-width="1.4" stroke-linecap="round"><path d="M6 56 l2 -4 M16 52 l2 -4 M48 54 l2 -4 M56 58 l2 -4"/></g>'
  '<path d="M20 20 Q34 4 50 16 Q36 14 20 20Z" fill="#3E7A4A"/><path d="M35 13 L36 34" stroke="#5A4A3A" stroke-width="1"/>'
  '<path d="M26 52 Q28 36 32 30 Q38 30 40 36 Q44 46 46 52Z" fill="#F4F1EA"/><path d="M30 36 Q40 40 44 50" stroke="#D8DCE8" stroke-width="1.4" fill="none"/>'
  '<circle cx="34" cy="26" r="3.6" fill="#E8C8A8"/><path d="M30 24 Q34 18 38 24 Q34 22 30 24Z" fill="#E8C24A"/><path d="M38 24 Q46 26 48 32" stroke="#F4F1EA" stroke-width="1.6" fill="none"/>')),
 ('cezanne_apples', 'Still Life with Apples', 'Paul Cézanne', '1890s', tile('#5E6E7A',
  '<path d="M0 40 L64 36 V64 H0Z" fill="#8A5A3A"/><path d="M4 44 Q20 34 44 40 Q60 42 62 56 Q40 62 20 60 Q4 56 4 44Z" fill="#F4F1EA"/><path d="M14 50 Q30 46 46 52" stroke="#C8CCD8" stroke-width="1.4" fill="none"/>'
  '<path d="M44 40 Q42 24 50 20 Q58 24 56 40Z" fill="#E8DCC4" stroke="#B8AA90" stroke-width="1"/><path d="M47 22 h6" stroke="#7A8AB8" stroke-width="2"/>'
  + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/><path d="M{x} {y-r+1} l1 -2" stroke="#4A3A2A" stroke-width="1"/>' for x, y, r, c in [(18, 44, 5, '#D9342B'), (28, 46, 5.5, '#E8882E'), (22, 52, 5, '#9AB83A'), (36, 50, 5, '#D9342B'), (14, 54, 4.5, '#E8B83A')]))),
]

# Ids people pick as reactions show a short label in the picker.
assert len(ART) == len({a[0] for a in ART}), 'duplicate ids'
