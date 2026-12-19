import { Artwork, Exhibition, Post, ReactionKey, User, Venue } from './types';

// Mock data for the beta. Every artwork is a real public-domain painting with its image bundled
// in assets/art; the exhibitions built around them, the two galleries, and the people are fictional.

export const ME = 'u_me';

/** Where the Featured row centers when the device location is unavailable. */
export const DEFAULT_LOCATION = { lat: 40.7536, lng: -73.9832, label: 'New York' };

// Stock portraits from the MIT-licensed Tabler UI kit (github.com/tabler/tabler).
export const users: User[] = [
  { id: ME, name: 'Sasha Lin', handle: 'sasha.sees', bio: 'Weekend museum-hopper. Post-Impressionism apologist. Always at the gift shop.', kind: 'friend', avatarColor: '#6342B5', photo: require('../../assets/avatars/sasha.jpg'), bannerArtworkId: 'a_lilies', followers: 214 },
  { id: 'u_maya', name: 'Maya Chen', handle: 'mayasees', bio: 'Painter by night, gallery regular by day.', kind: 'friend', avatarColor: '#C2185B', photo: require('../../assets/avatars/maya.jpg'), bannerArtworkId: 'a_comp7', followers: 1302 },
  { id: 'u_jonah', name: 'Jonah Brooks', handle: 'jonah.b', bio: 'Here for the benches and the brushwork.', kind: 'friend', avatarColor: '#2E7D6B', photo: require('../../assets/avatars/jonah.jpg'), bannerArtworkId: 'a_nightcafe', followers: 388 },
  { id: 'u_priya', name: 'Priya Raman', handle: 'priyaatthemet', bio: 'Member since 2016. Ask me about arms & armor.', kind: 'friend', avatarColor: '#E08E0B', photo: require('../../assets/avatars/priya.jpg'), bannerArtworkId: 'a_wave', followers: 942 },
  { id: 'u_leo', name: 'Leo Duarte', handle: 'leodraws', bio: 'Sketchbook always open.', kind: 'friend', avatarColor: '#3A5BA0', photo: require('../../assets/avatars/leo.jpg'), bannerArtworkId: 'a_shipwreck', followers: 517 },
  { id: 'u_ines', name: 'Inès Moreau', handle: 'inesm', bio: 'Paris ⇄ New York. Color theory nerd.', kind: 'influencer', avatarColor: '#8E44AD', photo: require('../../assets/avatars/ines.jpg'), bannerArtworkId: 'a_udnie', followers: 48200 },
  { id: 'u_theo', name: 'Theo Park', handle: 'theo.curates', bio: 'Independent curator. Lists of moody landscapes.', kind: 'curator', avatarColor: '#5D4037', photo: require('../../assets/avatars/theo.jpg'), bannerArtworkId: 'a_scream', followers: 12900 },
  { id: 'u_lumen', name: 'Lumen Projects', handle: 'lumenprojects', bio: 'Gallery in Chelsea. Openings every other Thursday.', kind: 'gallery', avatarColor: '#1E1036', bannerArtworkId: 'a_edtaonisl', followers: 8600 },
];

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
  { id: 'e_krasner_pollock', title: 'Krasner and Pollock: Past Continuous', venueId: 'v_met', artworkIds: ['a_krasner', 'a_pollock'], tags: ['Abstract Expressionism', 'Postwar', 'Krasner', 'Pollock'], datesPending: true, blurb: 'Lee Krasner and Jackson Pollock, the painter couple at the heart of Abstract Expressionism, shown together at The Met.' },
];

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

const r = (heart: number, love = 0, mind = 0, sad = 0, laugh = 0, gross = 0): Record<ReactionKey, number> => ({ heart, love, mind, sad, laugh, gross });

let commentSeq = 0;
const c = (userId: string, text: string, h: number) => ({ id: `c${++commentSeq}`, userId, text, createdAt: hoursAgo(h) });

export const seedPosts: Post[] = [
  // Friends & people you follow
  { id: 'p1', userId: 'u_maya', exhibitionId: 'e_kandinsky', artworkId: 'a_comp7', status: 'seen', verdict: 'loved', caption: 'Opening night at Ninth Street. Composition VII takes up the whole wall and I swear you can hear it.', tags: ['Abstraction', 'Color'], reactions: r(48, 22, 9), comments: [c('u_jonah', 'Going Saturday, save me a spot', 3), c('u_ines', 'Those colors are unreal in person', 2)], createdAt: hoursAgo(4) },
  { id: 'p2', userId: 'u_jonah', exhibitionId: 'e_starry', artworkId: 'a_nightcafe', status: 'seen', verdict: 'loved', caption: 'Van Gogh said he wanted to paint a place where you could go mad. Stood here for twenty minutes. Mission accomplished.', tags: ['Sad boi art', 'Night'], reactions: r(61, 4, 3, 18, 12), comments: [c('u_priya', 'the most relatable painting ever made', 5)], createdAt: hoursAgo(9), withUserIds: [ME] },
  { id: 'p3', userId: 'u_priya', exhibitionId: 'e_wave', artworkId: 'a_wave', status: 'seen', verdict: 'loved', caption: 'Third visit to the Hokusai show. Bring binoculars for the tiny boats.', tags: ['Ukiyo-e', 'Seascapes'], reactions: r(37, 8, 14), comments: [c(ME, 'binoculars is genius', 20)], createdAt: hoursAgo(22) },
  { id: 'p4', userId: 'u_leo', exhibitionId: 'e_turner', artworkId: 'a_shipwreck', status: 'seen', caption: 'Sketched the shipwreck from the bench. Gallery was quiet, the painting was loud.', tags: ['Moody landscapes', 'Romanticism'], reactions: r(29, 6, 2, 3), comments: [], createdAt: hoursAgo(30) },
  { id: 'p5', userId: 'u_ines', exhibitionId: 'e_picabia', artworkId: 'a_udnie', status: 'seen', verdict: 'loved', caption: 'Udnie in person is doing something illegal. Up for a few more weeks, so go before it’s a line around the block.', tags: ['Cubism', 'Abstraction'], reactions: r(812, 340, 120, 0, 8), comments: [c('u_maya', 'adding to my want-to-see', 12), c('u_theo', 'Strongest show in Chelsea this fall.', 10)], createdAt: hoursAgo(14) },
  { id: 'p6', userId: 'u_theo', exhibitionId: 'e_munch', artworkId: 'a_scream', status: 'seen', verdict: 'loved', caption: 'New list: “Paintings that understand me.” This is #1, obviously.', tags: ['Sad boi art', 'Expressionism'], reactions: r(402, 40, 66, 120, 210), comments: [c('u_leo', 'lol the list is so real', 30)], createdAt: hoursAgo(40) },
  { id: 'p7', userId: 'u_lumen', exhibitionId: 'e_picabia', artworkId: 'a_edtaonisl', status: 'seen', caption: 'Picabia: Dance & Machine is on view now. Curator walkthrough this Thursday, 6pm.', tags: ['Modernism', 'Opening'], reactions: r(220, 31, 12), comments: [], createdAt: hoursAgo(18) },
  { id: 'p8', userId: 'u_maya', exhibitionId: 'e_fields', artworkId: 'a_wheat', status: 'want', caption: 'Flying to LA in Dec and this is the whole itinerary.', tags: ['Landscapes', 'Van Gogh'], reactions: r(33, 10), comments: [c(ME, 'those cypresses!! 💜', 26)], createdAt: hoursAgo(28) },
  { id: 'p9', userId: 'u_priya', exhibitionId: 'e_matisse', artworkId: 'a_hat', status: 'seen', caption: 'Smaller than I imagined, louder than I imagined.', tags: ['Fauvism', 'Portraits'], reactions: r(54, 19, 6), comments: [], createdAt: hoursAgo(55) },
  { id: 'p10', userId: 'u_jonah', exhibitionId: 'e_monet', artworkId: 'a_parliament', status: 'seen', caption: 'Respect it. Could not tell where the fog ends and the building starts.', tags: ['Impressionism'], reactions: r(18, 1, 22, 0, 44, 9), comments: [c('u_leo', 'that is literally the point lol', 60)], createdAt: hoursAgo(70) },

  // Your own log — this is what fills your gallery wall
  { id: 'm1', userId: ME, exhibitionId: 'e_starry', artworkId: 'a_starry', status: 'seen', verdict: 'loved', caption: 'Finally saw it without a crowd (Friday, 10am, go early).', tags: ['Post-Impressionism', 'Night'], reactions: r(42, 9, 4), comments: [c('u_maya', 'jealous!!', 50)], createdAt: hoursAgo(48) },
  { id: 'm2', userId: ME, exhibitionId: 'e_vgparis', artworkId: 'a_vgself', status: 'seen', verdict: 'loved', caption: 'Got close enough to see every dash of paint, and a guard got close enough to see me. He looks like he’s about to say something.', tags: ['Post-Impressionism', 'Portraits'], reactions: r(30, 2, 1, 0, 15), comments: [], createdAt: hoursAgo(24 * 9) },
  { id: 'm3', userId: ME, exhibitionId: 'e_monet', artworkId: 'a_lilies', status: 'seen', verdict: 'loved', caption: 'Water lilies, take 1 of 250. Could sit in that room all day.', tags: ['Impressionism'], reactions: r(51, 12, 20), comments: [], createdAt: hoursAgo(24 * 21) },
  { id: 'm4', userId: ME, exhibitionId: 'e_monet', artworkId: 'a_parliament', status: 'seen', caption: 'The sun is the same color as the fog. Monet, you trickster.', tags: ['Impressionism'], reactions: r(22, 3, 7), comments: [], createdAt: hoursAgo(24 * 21 + 2) },
  { id: 'm5', userId: ME, exhibitionId: 'e_turner', artworkId: 'a_shipwreck', status: 'seen', caption: 'Lisbon, day two. The size of a wall and twice as loud.', tags: ['Seascapes'], reactions: r(19, 0, 6, 2), comments: [], createdAt: hoursAgo(24 * 40) },
  { id: 'm6', userId: ME, exhibitionId: 'e_matisse', artworkId: 'a_hat', status: 'seen', verdict: 'loved', caption: 'SFMOMA on a rainy Sunday. That hat. Those green shadows.', tags: ['Fauvism', 'Portraits'], reactions: r(64, 18, 3, 5), comments: [], createdAt: hoursAgo(24 * 75) },
  { id: 'm7', userId: ME, exhibitionId: 'e_starry', artworkId: 'a_nightcafe', status: 'seen', verdict: 'loved', caption: 'The reds and greens actually hurt, in a good way.', tags: ['Post-Impressionism', 'Night'], reactions: r(27, 4), comments: [], createdAt: hoursAgo(48 + 1), withUserIds: ['u_jonah'] },
  { id: 'm9', userId: ME, exhibitionId: 'e_picabia', artworkId: 'a_udnie', status: 'want', caption: 'Everyone keeps posting this. Going next week.', tags: ['Abstraction'], reactions: r(8, 1), comments: [], createdAt: hoursAgo(6) },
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
export const logHighlights = ['e_krasner_pollock', 'e_bacon_dekooning'];
