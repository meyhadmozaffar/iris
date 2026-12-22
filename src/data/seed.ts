import { afArtworks, afExhibitions, afVenues } from './artforum';
import { Artwork, Exhibition, Venue } from './types';

// The built-in show catalog. Most artworks are public-domain paintings with images bundled in
// assets/art. Lévy Gorvy Dayan, The Met, the Louvre and MUNCH listings are real; the others, and Lumen Projects and
// Ninth Street Gallery, are sample listings. People and posts live in Firebase.

/** Where the Featured row centers when the device location is unavailable. */
export const DEFAULT_LOCATION = { lat: 40.7536, lng: -73.9832, label: 'New York' };

export const venues: Venue[] = [
  { id: 'v_getty', name: 'Getty Center', city: 'Los Angeles', kind: 'museum', lat: 34.078, lng: -118.4741 },
  { id: 'v_moma', name: 'MoMA', city: 'New York', kind: 'museum', lat: 40.7614, lng: -73.9776 },
  { id: 'v_met', name: 'The Met', city: 'New York', kind: 'museum', lat: 40.7794, lng: -73.9632 },
  { id: 'v_sfmoma', name: 'SFMOMA', city: 'San Francisco', kind: 'museum', lat: 37.7857, lng: -122.4011 },
  { id: 'v_gulbenkian', name: 'Calouste Gulbenkian Museum', city: 'Lisbon', kind: 'museum', lat: 38.7372, lng: -9.1546 },
  { id: 'v_aic', name: 'Art Institute of Chicago', city: 'Chicago', kind: 'museum', lat: 41.8796, lng: -87.6237 },
  { id: 'v_oslo', name: 'National Museum', city: 'Oslo', kind: 'museum', lat: 59.9114, lng: 10.729 },
  { id: 'v_marmottan', name: 'Musée Marmottan Monet', city: 'Paris', kind: 'museum', lat: 48.8592, lng: 2.2673 },
  { id: 'v_lumen', name: 'Lumen Projects', city: 'Chelsea, NYC', kind: 'gallery', lat: 40.7465, lng: -74.005 },
  { id: 'v_ninth', name: 'Ninth Street Gallery', city: 'Lower East Side, NYC', kind: 'gallery', lat: 40.7203, lng: -73.988 },
  { id: 'v_lgd', name: 'Lévy Gorvy Dayan', city: 'Upper East Side, NYC', kind: 'gallery', lat: 40.7671, lng: -73.9701 },
  { id: 'v_louvre', name: 'The Louvre', city: 'Paris', kind: 'museum', lat: 48.8606, lng: 2.3376 },
  { id: 'v_munch', name: 'MUNCH (Munch Museum)', city: 'Oslo', kind: 'museum', lat: 59.906, lng: 10.7553 },
];

export const artworks: Artwork[] = [
  { id: 'a_starry', title: 'The Starry Night', artist: 'Vincent van Gogh', year: '1889', aspect: 1.6, image: require('../../assets/art/starry.jpg'), palette: ['#212434', '#33557F', '#3F7FAF', '#D9D589'] },
  { id: 'a_nightcafe', title: 'The Night Café', artist: 'Vincent van Gogh', year: '1888', aspect: 1.27, image: require('../../assets/art/night_cafe.jpg'), palette: ['#5D211A', '#785924', '#B38923', '#DBBB43'] },
  { id: 'a_vgself', title: 'Self-Portrait with Straw Hat', artist: 'Vincent van Gogh', year: '1887', aspect: 0.82, image: require('../../assets/art/vg_self.jpg'), palette: ['#89674F', '#9F8C71', '#CA8D63', '#C39E70'] },
  { id: 'a_wheat', title: 'Wheat Field with Cypresses', artist: 'Vincent van Gogh', year: '1889', aspect: 1.26, image: require('../../assets/art/wheat_field.jpg'), palette: ['#435234', '#718D8E', '#A5902E', '#BDC6C3'] },
  { id: 'a_olive', title: 'Olive Trees', artist: 'Vincent van Gogh', year: '1889', aspect: 1.27, image: require('../../assets/art/olive_trees.jpg'), palette: ['#613E2D', '#B96D36', '#9AB3A2', '#C5CEC2'] },
  { id: 'a_wave', title: 'The Great Wave off Kanagawa', artist: 'Katsushika Hokusai', year: 'c. 1831', aspect: 1.81, image: require('../../assets/art/great_wave.jpg'), palette: ['#41535F', '#789D93', '#BDBBA0', '#C8C0A3'] },
  { id: 'a_scream', title: 'The Scream', artist: 'Edvard Munch', year: '1893', aspect: 0.79, image: require('../../assets/art/scream.jpg'), palette: ['#1D2822', '#5F5A45', '#AE5F30', '#BE8F57'] },
  { id: 'a_lilies', title: 'Water Lilies', artist: 'Claude Monet', year: '1919', aspect: 1.52, image: require('../../assets/art/water_lilies.jpg'), palette: ['#35524D', '#4F5C6A', '#6D7774', '#8B8B88'] },
  { id: 'a_parliament', title: 'Houses of Parliament, Sunset', artist: 'Claude Monet', year: '1903', aspect: 1.17, image: require('../../assets/art/parliament.jpg'), palette: ['#20498B', '#6B788A', '#9E7C6F', '#C17762'] },
  { id: 'a_shipwreck', title: 'The Wreck of a Transport Ship', artist: 'J. M. W. Turner', year: 'c. 1810', aspect: 1.45, image: require('../../assets/art/shipwreck.jpg'), palette: ['#12181F', '#424F39', '#566546', '#767C51'] },
  { id: 'a_hat', title: 'Woman with a Hat', artist: 'Henri Matisse', year: '1905', aspect: 0.74, image: require('../../assets/art/woman_hat.jpg'), palette: ['#3A273B', '#4E667C', '#939BA4', '#CDBEC4'] },
  { id: 'a_comp7', title: 'Composition VII', artist: 'Wassily Kandinsky', year: '1913', aspect: 1.33, image: require('../../assets/art/composition_vii.jpg'), palette: ['#644248', '#647869', '#B17952', '#A7A186'] },
  { id: 'a_udnie', title: 'Udnie (Young American Girl, The Dance)', artist: 'Francis Picabia', year: '1913', aspect: 1, image: require('../../assets/art/udnie.jpg'), palette: ['#192022', '#5F5956', '#7E8380', '#A7ACAC'] },
  { id: 'a_edtaonisl', title: 'Edtaonisl (Ecclesiastic)', artist: 'Francis Picabia', year: '1913', aspect: 1.03, image: require('../../assets/art/edtaonisl.jpg'), palette: ['#1B2025', '#6C4C4C', '#977660', '#CCA782'] },
  // Bacon / de Kooning at Lévy Gorvy Dayan: works from the gallery's checklist. Still in copyright, so no images are bundled; visitors add their own photos.
  { id: 'a_fb_selfportrait', title: 'Study for Self-Portrait', artist: 'Francis Bacon', year: '1973', aspect: 0.86, palette: ['#1B1B22', '#4B3A57', '#B5704A', '#E2B08F'] },
  { id: 'a_dk_xiii', title: 'Untitled XIII', artist: 'Willem de Kooning', year: '1977', aspect: 1.11, palette: ['#2F4F7A', '#D46A4E', '#F0C04A', '#F4EEE2'] },
  { id: 'a_fb_portraits', title: 'Three Studies for Portraits (including Self-Portrait)', artist: 'Francis Bacon', year: '1969', aspect: 2.1, palette: ['#2A1F2E', '#6E3B5B', '#C97B4E', '#E7B79A'] },
  { id: 'a_dk_xiv', title: 'Untitled XIV', artist: 'Willem de Kooning', year: '1977', aspect: 1.07, palette: ['#3A5D8F', '#C2577A', '#E9D25A', '#F6F1E6'] },
  { id: 'a_fb_henrietta', title: 'Three Studies of Henrietta Moraes', artist: 'Francis Bacon', year: '1969', aspect: 2.29, palette: ['#1F2A3A', '#3E5F86', '#C98A6A', '#E8C3A8'] },
  { id: 'a_dk_notitle', title: '[no title]', artist: 'Willem de Kooning', year: '1978', aspect: 0.9, palette: ['#3B4A6B', '#C8505A', '#E7B4A0', '#F2E6C9'] },
  { id: 'a_fb_dyer', title: 'Three Studies for Portrait of George Dyer (on light ground)', artist: 'Francis Bacon', year: '1964', aspect: 2.35, palette: ['#3A3440', '#8A7F7A', '#D7C9B2', '#EFE6D6'] },
  { id: 'a_dk_1958', title: 'Untitled', artist: 'Willem de Kooning', year: '1958', aspect: 0.79, palette: ['#2B2A2E', '#7A5236', '#C99A55', '#EADFC8'] },
  // Krasner and Pollock at The Met: the checklist isn't in Iris yet, so each artist has a stand-in.
  // The Louvre's permanent collection. The works are public domain, but no images are bundled yet; posts use visitors' own photos.
  { id: 'a_mona_lisa', title: 'Mona Lisa', artist: 'Leonardo da Vinci', year: 'c. 1503–1519', aspect: 0.69, palette: ['#2B2A1C', '#5E5A35', '#A08A4E', '#C9B178'] },
  { id: 'a_virgin_rocks', title: 'The Virgin of the Rocks', artist: 'Leonardo da Vinci', year: '1483–1486', aspect: 0.61, palette: ['#1C2220', '#3D4A3E', '#7E7A5A', '#C8B48C'] },
  { id: 'a_cana', title: 'The Wedding at Cana', artist: 'Paolo Veronese', year: '1563', aspect: 1.47, palette: ['#3B4A5C', '#8C6A48', '#C9A56E', '#E6D7B8'] },
  { id: 'a_lacemaker', title: 'The Lacemaker', artist: 'Johannes Vermeer', year: 'c. 1669–1670', aspect: 0.87, palette: ['#2E3326', '#6F6A3A', '#C9A43B', '#E9DDB4'] },
  { id: 'a_coronation', title: 'The Coronation of Napoleon', artist: 'Jacques-Louis David', year: '1805–1807', aspect: 1.58, palette: ['#2A1E1A', '#6B2B23', '#B58B4A', '#E3D3B0'] },
  { id: 'a_horatii', title: 'Oath of the Horatii', artist: 'Jacques-Louis David', year: '1784', aspect: 1.29, palette: ['#2A2622', '#5E4B3C', '#A33A2A', '#D8C3A0'] },
  { id: 'a_medusa', title: 'The Raft of the Medusa', artist: 'Théodore Géricault', year: '1818–1819', aspect: 1.46, palette: ['#1A1712', '#4A3B28', '#8C7046', '#C8AE7A'] },
  { id: 'a_liberty', title: 'Liberty Leading the People', artist: 'Eugène Delacroix', year: '1830', aspect: 1.25, palette: ['#2C2A26', '#5B5446', '#2D4E8A', '#C9A86A'] },
  { id: 'a_odalisque', title: 'Grande Odalisque', artist: 'Jean-Auguste-Dominique Ingres', year: '1814', aspect: 1.78, palette: ['#1E2A3A', '#3B5A7A', '#C9A07A', '#EAD8C2'] },
  { id: 'a_victory', title: 'Winged Victory of Samothrace', artist: 'Unknown Greek sculptor', year: 'c. 190 BC', aspect: 0.6, palette: ['#5A5A58', '#8E8C86', '#C7C3BA', '#E9E6DF'] },
  { id: 'a_venus_milo', title: 'Venus de Milo', artist: 'Alexandros of Antioch', year: 'c. 150–125 BC', aspect: 0.45, palette: ['#4A4A48', '#8A8780', '#CFCAC0', '#EEEAE2'] },
  { id: 'a_dying_slave', title: 'Dying Slave', artist: 'Michelangelo', year: '1513–1516', aspect: 0.4, palette: ['#545250', '#8F8B84', '#C9C4BB', '#ECE8E1'] },
  { id: 'a_psyche', title: 'Psyche Revived by Cupid’s Kiss', artist: 'Antonio Canova', year: '1787–1793', aspect: 1.0, palette: ['#4E5052', '#8E8F8C', '#D1CEC6', '#F0EDE6'] },
  { id: 'a_hammurabi', title: 'Code of Hammurabi', artist: 'Babylonian', year: 'c. 1754 BC', aspect: 0.4, palette: ['#121212', '#2A2A2A', '#4A4744', '#6E6A65'] },

  // MUNCH in Oslo holds the collection Munch left to the city. Public domain; each image is MUNCH's own version.
  { id: 'a_munch_scream', title: 'The Scream', artist: 'Edvard Munch', year: '1910', aspect: 0.79, image: require('../../assets/art/munch_scream.jpg'), palette: ['#333A3B', '#74503E', '#9F7451', '#BD9C68'] },
  { id: 'a_munch_anxiety', title: 'Anxiety', artist: 'Edvard Munch', year: '1894', aspect: 0.78, image: require('../../assets/art/munch_anxiety.jpg'), palette: ['#0D282F', '#492A34', '#5F4446', '#B4935E'] },
  { id: 'a_munch_madonna', title: 'Madonna', artist: 'Edvard Munch', year: '1894', aspect: 0.76, image: require('../../assets/art/munch_madonna.jpg'), palette: ['#2A3339', '#4F443D', '#5A5B52', '#9F8969'] },
  { id: 'a_munch_vampire', title: 'Vampire (Love and Pain)', artist: 'Edvard Munch', year: '1895', aspect: 1.22, image: require('../../assets/art/munch_vampire.jpg'), palette: ['#1B1C2D', '#392831', '#4B383E', '#7B605B'] },
  { id: 'a_munch_kiss', title: 'The Kiss', artist: 'Edvard Munch', year: '1897', aspect: 0.82, image: require('../../assets/art/munch_kiss.jpg'), palette: ['#1D191C', '#2C1B1E', '#312B2F', '#5A5F62'] },
  { id: 'a_munch_inheritance', title: 'Inheritance', artist: 'Edvard Munch', year: '1897–1899', aspect: 0.85, image: require('../../assets/art/munch_inheritance.jpg'), palette: ['#282825', '#423930', '#514A3C', '#897A5C'] },
  { id: 'a_munch_seine', title: 'The Seine at Saint-Cloud', artist: 'Edvard Munch', year: '1890', aspect: 0.81, image: require('../../assets/art/munch_seine.jpg'), palette: ['#596F65', '#8D9F92', '#A5B5A3', '#BFCFBA'] },
  { id: 'a_munch_brothel', title: 'Christmas in the Brothel', artist: 'Edvard Munch', year: '1903–1904', aspect: 1.45, image: require('../../assets/art/munch_brothel.jpg'), palette: ['#33282E', '#7A4242', '#B07F62', '#E3CE9C'] },
  { id: 'a_munch_model', title: 'Model by the Wicker Chair', artist: 'Edvard Munch', year: '1919–1921', aspect: 0.81, palette: ['#3A3F3A', '#7A6A4E', '#C08A55', '#E0C9A0'] },

  { id: 'a_krasner', title: 'A work by Lee Krasner', artist: 'Lee Krasner', year: '', aspect: 1.25, palette: ['#1E1A17', '#5B3A29', '#C9873B', '#E9DCC4'], standIn: true },
  { id: 'a_pollock', title: 'A work by Jackson Pollock', artist: 'Jackson Pollock', year: '', aspect: 1.6, palette: ['#141414', '#4A4038', '#B8A68C', '#EDE6D6'], standIn: true },
];

// Dates are relative to today so "closing soon" stays true whenever the app runs.
const daysFromNow = (d: number) => new Date(Date.now() + d * 86400_000).toISOString();

export const exhibitions: Exhibition[] = [
  { id: 'e_fields', title: 'Van Gogh in the Fields', venueId: 'v_getty', artworkIds: ['a_wheat', 'a_olive'], tags: ['Post-Impressionism', 'Landscapes', 'Van Gogh'], opens: daysFromNow(-45), closes: daysFromNow(83), blurb: 'Wheat, cypresses, and olive groves from Van Gogh’s year in Saint-Rémy.' },
  { id: 'e_starry', title: 'Starry Nights', venueId: 'v_moma', artworkIds: ['a_starry', 'a_nightcafe'], tags: ['Post-Impressionism', 'Night', 'Van Gogh'], opens: daysFromNow(-24), closes: daysFromNow(118), blurb: 'Van Gogh after dark, from an all-night café in Arles to the sky over Saint-Rémy.' },
  { id: 'e_wave', title: 'Hokusai: Waves of the Floating World', venueId: 'v_met', artworkIds: ['a_wave'], tags: ['Ukiyo-e', 'Prints', 'Seascapes'], opens: daysFromNow(-68), closes: daysFromNow(12), blurb: 'Woodblock prints from the Thirty-six Views of Mount Fuji.' },
  { id: 'e_matisse', title: 'Matisse: The Wild Beasts', venueId: 'v_sfmoma', artworkIds: ['a_hat'], tags: ['Fauvism', 'Portraits'], opens: daysFromNow(-56), closes: daysFromNow(69), blurb: 'The 1905 portrait that got the Fauves their name, and their reputation.' },
  { id: 'e_turner', title: 'Turner: Sea & Storm', venueId: 'v_gulbenkian', artworkIds: ['a_shipwreck'], tags: ['Romanticism', 'Moody landscapes', 'Seascapes'], opens: daysFromNow(-17), closes: daysFromNow(125), blurb: 'Storms, shipwrecks, and the sublime.' },
  { id: 'e_vgparis', title: 'Van Gogh in Paris', venueId: 'v_aic', artworkIds: ['a_vgself'], tags: ['Post-Impressionism', 'Portraits', 'Van Gogh'], blurb: 'The two years in Paris when Van Gogh found color, and kept painting himself.' },
  { id: 'e_munch', title: 'Munch: The Scream & Beyond', venueId: 'v_oslo', artworkIds: ['a_scream'], tags: ['Expressionism', 'Sad boi art'], opens: daysFromNow(-52), closes: daysFromNow(6), blurb: 'Anxiety, love, and the Norwegian sky.' },
  { id: 'e_monet', title: 'Monet: Water & Fog', venueId: 'v_marmottan', artworkIds: ['a_lilies', 'a_parliament'], tags: ['Impressionism', 'Monet', 'Moody landscapes'], blurb: 'Giverny’s lily pond and London’s fog, side by side.' },
  { id: 'e_picabia', title: 'Picabia: Dance & Machine', venueId: 'v_lumen', artworkIds: ['a_udnie', 'a_edtaonisl'], tags: ['Abstraction', 'Cubism', 'Modernism'], opens: daysFromNow(-11), closes: daysFromNow(33), blurb: 'Two 1913 canvases that turned a dancer and a priest into pure rhythm.' },
  { id: 'e_kandinsky', title: 'Kandinsky: Composition VII', venueId: 'v_ninth', artworkIds: ['a_comp7'], tags: ['Abstraction', 'Color', 'Modernism'], opens: daysFromNow(-25), closes: daysFromNow(19), blurb: 'One canvas, a whole room of color. Kandinsky called it his most complex work.' },
  { id: 'e_bacon_dekooning', title: 'Bacon / de Kooning', venueId: 'v_lgd', artworkIds: ['a_fb_selfportrait', 'a_dk_xiii', 'a_fb_portraits', 'a_dk_xiv', 'a_fb_henrietta', 'a_dk_notitle', 'a_fb_dyer', 'a_dk_1958'], tags: ['Postwar', 'Abstract Expressionism', 'Figuration', 'Portraits'], opens: '2026-11-04T10:00:00-05:00', closes: '2026-12-19T18:00:00-05:00', blurb: 'Francis Bacon and Willem de Kooning side by side for the first time, in a 1932 townhouse at 19 East 64th Street. Mostly small paintings from the late 1960s and 70s — Bacon’s 14-by-12-inch heads, de Kooning’s 60-by-55-inch canvases — chosen for their human scale.' },
  // The Louvre's permanent collection, grouped by where people head first.
  { id: 'e_louvre_paintings', title: 'Louvre: Leonardo to Vermeer', venueId: 'v_louvre', artworkIds: ['a_mona_lisa', 'a_virgin_rocks', 'a_cana', 'a_lacemaker'], tags: ['Renaissance', 'Old Masters', 'Portraits'], blurb: 'The Mona Lisa and the giant Wedding at Cana facing it in the Salle des États, Leonardo’s Virgin of the Rocks in the Grande Galerie, and Vermeer’s tiny Lacemaker in the Richelieu wing.' },
  { id: 'e_louvre_french', title: 'Louvre: David to Delacroix', venueId: 'v_louvre', artworkIds: ['a_coronation', 'a_horatii', 'a_medusa', 'a_liberty', 'a_odalisque'], tags: ['Neoclassicism', 'Romanticism', 'History painting'], blurb: 'The huge French canvases of the Denon wing’s red rooms: Napoleon’s coronation, the Horatii’s oath, Géricault’s raft and Delacroix’s Liberty.' },
  { id: 'e_louvre_sculpture', title: 'Louvre: Sculpture & Antiquities', venueId: 'v_louvre', artworkIds: ['a_victory', 'a_venus_milo', 'a_dying_slave', 'a_psyche', 'a_hammurabi'], tags: ['Sculpture', 'Antiquities', 'Classical'], blurb: 'The Winged Victory at the top of the Daru staircase, the Venus de Milo, Michelangelo’s Slaves, Canova’s Psyche and the Code of Hammurabi.' },
  // MUNCH's own collection, in two groups. Displays rotate, so not every work is up every day.
  { id: 'e_munch_love', title: 'MUNCH: Love and Angst', venueId: 'v_munch', artworkIds: ['a_munch_scream', 'a_munch_anxiety', 'a_munch_madonna', 'a_munch_vampire', 'a_munch_kiss'], tags: ['Expressionism', 'Symbolism', 'Munch'], blurb: 'The Scream, Anxiety, Madonna, Vampire and The Kiss, from the collection Munch left to Oslo. Works rotate, so not every piece is on view every day.' },
  { id: 'e_munch_life', title: 'MUNCH: Life, Death & Paris', venueId: 'v_munch', artworkIds: ['a_munch_inheritance', 'a_munch_brothel', 'a_munch_seine', 'a_munch_model'], tags: ['Expressionism', 'Impressionism', 'Munch'], blurb: 'From an early, light-filled view of the Seine to the raw Inheritance and the late Model by the Wicker Chair. Works rotate, so not every piece is on view every day.' },
  { id: 'e_krasner_pollock', title: 'Krasner and Pollock: Past Continuous', venueId: 'v_met', artworkIds: ['a_krasner', 'a_pollock'], tags: ['Abstract Expressionism', 'Postwar', 'Krasner', 'Pollock'], datesPending: true, blurb: 'Lee Krasner and Jackson Pollock, the painter couple at the heart of Abstract Expressionism, shown together at The Met.' },
];

/** Editorial picks for the Our picks row on Home. */
export const ourPicks: { exhibitionId: string; label: string; note: string }[] = [
  { exhibitionId: 'e_picabia', label: 'Gallery pick', note: 'The Chelsea show everyone is posting' },
  { exhibitionId: 'e_kandinsky', label: "Editor's pick", note: 'One canvas, a whole room of color' },
  { exhibitionId: 'e_wave', label: 'Staff pick', note: 'Bring binoculars for the tiny boats' },
  { exhibitionId: 'e_turner', label: 'New on view', note: 'Storms, shipwrecks, and the sublime' },
  { exhibitionId: 'e_munch', label: 'Trending', note: 'Top of the Sad boi art list' },
  { exhibitionId: 'e_fields', label: 'Road trip', note: 'Van Gogh’s wheat fields and olive groves' },
];

/** Shown first on Log a visit, in this order. Closed shows stay up for a week as "Just closed". */
export const logHighlights = ['e_munch_love', 'e_munch_life', 'e_louvre_paintings', 'e_louvre_french', 'e_louvre_sculpture', 'e_krasner_pollock', 'e_bacon_dekooning'];

// Current New York, Los Angeles and San Francisco gallery and museum shows from Artforum's Artguide
// (refresh with `python3 tools/artforum_pull.py`).
venues.push(...afVenues);
artworks.push(...afArtworks);
exhibitions.push(...afExhibitions);
