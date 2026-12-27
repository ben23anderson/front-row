/*
 * Front Row: everything the player can choose from.
 * Tags on each item are what the client looks for in a theme.
 * Anything with a `mesh` is a 3D piece in art/doll.txt. The rest is modeled in code.
 */

const COLORS = {
  white: '#ffffff', cream: '#f6e6c8', silver: '#c9ced8', black: '#26222b',
  gold: '#e3b23c', yellow: '#ffd84a', orange: '#ff8f3a', coral: '#ff7a6b',
  red: '#e0243b', burgundy: '#7d1734', fuchsia: '#e8178a', pink: '#ff9cc8',
  lilac: '#c3a4f0', violet: '#7a3fc4', navy: '#26336f', sky: '#7cc7f5',
  teal: '#1fa7a0', lime: '#b4dd4a', green: '#2f8f57', brown: '#8a5a3c'
};

/* What the cloth is made of: how rough and how metallic it looks. */
const FABRICS = {
  cotton: { name: 'Cotton', tags: ['garden', 'beach', 'street', 'retro', 'candy'], rough: 0.85, metal: 0 },
  satin: { name: 'Satin', tags: ['formal', 'royal', 'disco', 'space'], rough: 0.3, metal: 0.08 },
  sequins: { name: 'Sequins', tags: ['disco', 'formal', 'space', 'royal'], rough: 0.32, metal: 0.55 },
  denim: { name: 'Denim', tags: ['street', 'rock', 'wild'], rough: 0.92, metal: 0 },
  leather: { name: 'Leather', tags: ['rock', 'street', 'space'], rough: 0.36, metal: 0.05 },
  knit: { name: 'Knit', tags: ['winter', 'wild', 'garden'], rough: 0.96, metal: 0 }
};

/* Prints. Everything but plain uses a second color. */
const PATTERNS = {
  plain: { name: 'Plain', tags: ['formal', 'royal', 'street', 'winter', 'rock', 'space', 'beach', 'disco'] },
  stripes: { name: 'Stripes', tags: ['beach', 'candy', 'retro', 'street'] },
  dots: { name: 'Dots', tags: ['retro', 'candy'] },
  floral: { name: 'Floral', tags: ['garden', 'beach', 'wild'] },
  plaid: { name: 'Plaid', tags: ['winter', 'rock', 'street', 'retro'] },
  leopard: { name: 'Leopard', tags: ['wild', 'rock', 'disco'] },
  hearts: { name: 'Hearts', tags: ['candy', 'retro', 'garden'] },
  stars: { name: 'Stars', tags: ['space', 'disco', 'winter'] },
  zebra: { name: 'Zebra', tags: ['wild', 'disco', 'rock'] },
  swirl: { name: 'Swirls', tags: ['royal', 'formal', 'garden'] }
};

const DRESSES = {
  swing: { name: 'Swing dress', mesh: 'dress_swing', tags: ['garden', 'candy', 'retro', 'beach', 'disco'] },
  slip: { name: 'Midi dress', mesh: 'dress_slip', tags: ['beach', 'formal', 'disco', 'winter'] },
  gown: { name: 'Ball gown', mesh: 'dress_gown', tags: ['formal', 'royal', 'winter', 'garden'] },
  sheath: { name: 'Sweater dress', mesh: 'dress_sheath', tags: ['wild', 'retro', 'winter', 'rock'] }
};

const TOPS = {
  tee: { name: 'Scoop tee', mesh: 'top_tee', tags: ['street', 'beach', 'candy', 'retro'] },
  tank: { name: 'Tank top', mesh: 'top_tank', tags: ['beach', 'street', 'rock', 'wild', 'space'] },
  cami: { name: 'Lace cami', mesh: 'top_cami', tags: ['disco', 'garden', 'formal', 'beach'] },
  fitted: { name: 'Party top', mesh: 'top_top', tags: ['disco', 'space', 'candy', 'formal'] },
  shirt: { name: 'Camp shirt', mesh: 'top_shirt', tags: ['retro', 'wild', 'beach', 'candy'] },
  blouse: { name: 'Blouse', mesh: 'top_blouse', tags: ['formal', 'garden', 'royal', 'street'] },
  sweater: { name: 'Sweater', mesh: 'top_sweater', tags: ['winter', 'retro'] },
  tunic: { name: 'Tunic', mesh: 'top_tunic', tags: ['garden', 'beach', 'space', 'wild'] }
};

/* bare: her legs show. */
const BOTTOMS = {
  jeans: { name: 'Jeans', mesh: 'bottom_jeans', tags: ['street', 'rock', 'wild'] },
  skinny: { name: 'Skinny jeans', mesh: 'bottom_skinny', tags: ['rock', 'street'] },
  trousers: { name: 'Wide trousers', mesh: 'bottom_trousers', tags: ['formal', 'space', 'disco'] },
  cargo: { name: 'Cargo pants', mesh: 'bottom_cargo', tags: ['street', 'wild'] },
  joggers: { name: 'Joggers', mesh: 'bottom_joggers', tags: ['street', 'space'] },
  leggings: { name: 'Leggings', mesh: 'bottom_leggings', tags: ['space', 'winter', 'disco'] },
  shorts: { name: 'Shorts', mesh: 'bottom_shorts', tags: ['beach', 'candy', 'disco'], bare: true },
  bermudas: { name: 'Long shorts', mesh: 'bottom_bermudas', tags: ['street', 'beach', 'wild'], bare: true },
  mini: { name: 'Mini skirt', mesh: 'bottom_mini', tags: ['disco', 'rock', 'retro', 'candy', 'space'], bare: true },
  pencil: { name: 'Pencil skirt', mesh: 'bottom_pencil', tags: ['formal', 'retro', 'street'], bare: true },
  flared: { name: 'Full skirt', mesh: 'bottom_flared', tags: ['retro', 'garden', 'candy'], bare: true },
  maxi: { name: 'Maxi skirt', mesh: 'bottom_maxi', tags: ['garden', 'royal', 'winter', 'beach', 'formal'], bare: true }
};

const JACKETS = {
  biker: { name: 'Hooded biker', mesh: 'jacket_biker', tags: ['rock', 'street', 'wild'] },
  blazer: { name: 'Cropped blazer', mesh: 'jacket_blazer', tags: ['formal', 'space', 'candy', 'retro'] },
  suit: { name: 'Suit jacket', mesh: 'jacket_suit', tags: ['formal', 'space', 'street'] },
  field: { name: 'Field jacket', mesh: 'jacket_field', tags: ['wild', 'street', 'rock'] },
  hoodie: { name: 'Hoodie', mesh: 'jacket_hoodie', tags: ['street', 'candy'] },
  wrap: { name: 'Wrap cardigan', mesh: 'jacket_wrap', tags: ['winter', 'garden'] },
  long: { name: 'Long cardigan', mesh: 'jacket_long', tags: ['winter', 'wild', 'garden'] }
};

const SHOES = {
  heels: { name: 'Strappy heels', mesh: 'shoes_heels', tags: ['formal', 'disco', 'royal', 'garden', 'beach'] },
  pumps: { name: 'Peep-toe pumps', mesh: 'shoes_pumps', tags: ['retro', 'formal', 'candy', 'royal'] },
  flats: { name: 'Ballet flats', mesh: 'shoes_flats', tags: ['garden', 'retro', 'beach', 'candy'] },
  ankle: { name: 'Ankle boots', mesh: 'shoes_ankle', tags: ['street', 'winter', 'wild', 'rock'] },
  tall: { name: 'Tall boots', mesh: 'shoes_tall', tags: ['rock', 'winter', 'space', 'wild', 'disco'] },
  sneakers: { name: 'High-tops', mesh: 'shoes_sneakers', tags: ['street', 'candy', 'space'] }
};

const NECKLACES = {
  pearls: { name: 'Pearls', tags: ['royal', 'formal', 'retro', 'garden'] },
  pendant: { name: 'Pendant', tags: ['garden', 'beach', 'street', 'winter'] },
  choker: { name: 'Choker', tags: ['rock', 'disco', 'candy', 'space'] },
  collar: { name: 'Jewel collar', tags: ['royal', 'formal', 'disco', 'space', 'wild'] },
  beads: { name: 'Long beads', tags: ['wild', 'beach', 'retro', 'candy'] }
};

const EARRINGS = {
  hoops: { name: 'Hoops', tags: ['street', 'disco', 'beach', 'wild'] },
  studs: { name: 'Studs', tags: ['retro', 'formal', 'garden', 'winter'] },
  drops: { name: 'Long drops', tags: ['royal', 'formal', 'disco', 'winter'] },
  stars: { name: 'Stars', tags: ['space', 'candy', 'rock'] }
};

const BRACELETS = {
  bangles: { name: 'Bangles', tags: ['beach', 'wild', 'disco', 'garden'] },
  cuff: { name: 'Cuff', tags: ['rock', 'space', 'formal'] },
  pearls: { name: 'Pearl bracelet', tags: ['royal', 'retro', 'formal', 'winter'] }
};

const BELTS = {
  slim: { name: 'Slim belt', tags: ['formal', 'garden', 'retro', 'street'] },
  wide: { name: 'Wide belt', tags: ['rock', 'wild', 'disco', 'space', 'winter'] },
  sash: { name: 'Sash and bow', tags: ['garden', 'candy', 'royal', 'retro'] }
};

const BAGS = {
  handbag: { name: 'Handbag', tags: ['retro', 'formal', 'street', 'garden'] },
  clutch: { name: 'Clutch', tags: ['formal', 'royal', 'disco', 'space'] },
  tote: { name: 'Tote', tags: ['beach', 'wild', 'street'] },
  heart: { name: 'Heart bag', tags: ['candy', 'retro', 'rock'] }
};

const GLASSES = {
  cat: { name: 'Cat-eye', tags: ['retro', 'formal', 'candy'] },
  round: { name: 'Round', tags: ['rock', 'wild', 'garden'] },
  big: { name: 'Big shades', tags: ['beach', 'street', 'disco'] },
  visor: { name: 'Visor', tags: ['space', 'disco'] }
};

const HATS = {
  sun: { name: 'Sun hat', tags: ['beach', 'garden', 'wild'] },
  beret: { name: 'Beret', tags: ['retro', 'street', 'rock'] },
  band: { name: 'Headband', tags: ['retro', 'candy', 'garden', 'disco'] },
  bow: { name: 'Hair bow', tags: ['candy', 'retro', 'garden'] },
  tiara: { name: 'Tiara', tags: ['royal', 'formal', 'winter'] },
  beanie: { name: 'Beanie', tags: ['street', 'winter'] },
  flower: { name: 'Flower', tags: ['garden', 'beach', 'wild'] }
};

/* Everything she can wear, by the slot it fills. cloth: takes a fabric and a pattern. */
const SLOTS = {
  dress: { name: 'Dresses', items: DRESSES, cloth: true },
  top: { name: 'Tops', items: TOPS, cloth: true },
  bottom: { name: 'Bottoms', items: BOTTOMS, cloth: true },
  jacket: { name: 'Jackets', items: JACKETS, cloth: true },
  necklace: { name: 'Necklaces', items: NECKLACES },
  earrings: { name: 'Earrings', items: EARRINGS },
  bracelet: { name: 'Bracelets', items: BRACELETS },
  belt: { name: 'Belts', items: BELTS },
  bag: { name: 'Bags', items: BAGS },
  glasses: { name: 'Glasses', items: GLASSES },
  hat: { name: 'Hats', items: HATS },
  shoes: { name: 'Shoes', items: SHOES, cloth: true }
};

/* What the client looks for in each hairstyle. The shapes are in hair.js. */
const HAIR_TAGS = {
  long: ['beach', 'garden', 'street', 'formal'], waves: ['formal', 'disco', 'royal', 'retro', 'beach'], bob: ['retro', 'candy', 'space'], blunt: ['space', 'street', 'rock', 'formal'],
  pony: ['retro', 'street', 'candy', 'disco'], low_pony: ['formal', 'street', 'space', 'winter'], bun: ['royal', 'formal', 'winter', 'garden'], space: ['space', 'candy'], pixie: ['rock', 'space', 'winter'],
  curls: ['disco', 'wild', 'royal', 'rock'], afro: ['disco', 'wild', 'garden'], braids: ['garden', 'wild', 'winter', 'beach', 'candy'], crop: ['rock', 'space', 'formal']
};

const HAIR_COLORS = {
  black: '#1d1719', espresso: '#3a241c', chestnut: '#6b3a22', caramel: '#a4683a', honey: '#d9a24e', blonde: '#efd08c', platinum: '#f2ead8', copper: '#c0502a',
  ruby: '#8c1a34', rose: '#ee8fb4', pink: '#e8408f', violet: '#7d4cc4', blue: '#3a6fd0', teal: '#1d9c9c', mint: '#8fdcc0', silver: '#c4c8d4'
};

const LIPS = {
  natural: null, nude: '#c98272', rose: '#d9547c', red: '#cf1f38', fuchsia: '#e0188a',
  berry: '#8c1f4d', coral: '#f36f5a', plum: '#5e2350', violet: '#7a45b8'
};

const SHADOWS = {
  none: null, champagne: '#f0cfa0', bronze: '#a8663a', rose: '#e0688f', fuchsia: '#e8178a', violet: '#8a4fd0',
  blue: '#3f86e8', ice: '#a8dcf7', teal: '#17a79f', green: '#3f9a58', gold: '#e8b22c', silver: '#c9d0e0', smoke: '#3a2c40'
};

const BLUSH = { none: null, peach: '#ff8a65', pink: '#ff5f94', berry: '#c8326e', bronze: '#b3602f' };

/* Finished makeup looks. The player starts from one, then changes any part. */
const MAKEUP = {
  fresh: { name: 'Fresh', tags: ['garden', 'beach', 'street'], lips: 'rose', shadow: 'champagne', blush: 'pink' },
  classic: { name: 'Red lip', tags: ['retro', 'formal', 'royal'], lips: 'red', shadow: 'champagne', blush: 'pink', liner: 1 },
  smoky: { name: 'Smoky', tags: ['formal', 'disco', 'rock', 'street'], lips: 'nude', shadow: 'smoke', blush: 'bronze', liner: 1 },
  party: { name: 'Party', tags: ['disco', 'space', 'rock'], lips: 'fuchsia', shadow: 'violet', blush: 'pink', liner: 1 },
  frost: { name: 'Frosted', tags: ['winter', 'space'], lips: 'berry', shadow: 'ice', blush: 'pink' },
  candy: { name: 'Candy pop', tags: ['candy'], lips: 'fuchsia', shadow: 'blue', blush: 'pink' },
  golden: { name: 'Golden hour', tags: ['beach', 'disco', 'wild'], lips: 'coral', shadow: 'gold', blush: 'bronze' },
  emerald: { name: 'Emerald', tags: ['royal', 'wild'], lips: 'plum', shadow: 'green', blush: 'bronze', liner: 1 },
  starlet: { name: 'Starlet', tags: ['formal', 'royal', 'retro', 'winter'], lips: 'berry', shadow: 'rose', blush: 'berry', liner: 1 }
};

/* The cast. head: the face she has. hair and hair_color: how she arrives. */
const MODELS = {
  imani: { name: 'Imani', note: 'Never misses a beat', skin: '#8a5638', eyes: '#5a351c', hair: 'afro', hair_color: 'black' },
  mei: { name: 'Mei', note: 'Cool under any light', skin: '#f3cfb0', eyes: '#4a2f1e', hair: 'blunt', hair_color: 'black' },
  freya: { name: 'Freya', note: 'Laughs before every show', skin: '#ffd9c2', eyes: '#4a90d0', hair: 'waves', hair_color: 'blonde' },
  lucia: { name: 'Lucia', note: 'Always first to rehearsal', skin: '#dba27a', eyes: '#7a4e22', hair: 'long', hair_color: 'espresso' },
  rowan: { name: 'Rowan', note: 'Hums along backstage', skin: '#ffd6bf', eyes: '#4f9a5c', hair: 'braids', hair_color: 'copper' },
  elsie: { name: 'Elsie', note: 'Collects vintage pins', skin: '#f9cfb2', eyes: '#6a9ab8', hair: 'pixie', hair_color: 'honey' },
  clara: { name: 'Clara', note: 'Trained as a dancer', skin: '#f6c8a8', eyes: '#4c8a96', hair: 'bun', hair_color: 'caramel' },
  priya: { name: 'Priya', note: 'Knows everyone by name', skin: '#b97a50', eyes: '#4a2c18', hair: 'low_pony', hair_color: 'black' },
  zuri: { name: 'Zuri', note: 'Calm in any crowd', skin: '#6e432d', eyes: '#4a2a18', hair: 'crop', hair_color: 'black' },
  nia: { name: 'Nia', note: 'Saves her smile for last', skin: '#5c3626', eyes: '#3f2414', hair: 'curls', hair_color: 'espresso' },
  noor: { name: 'Noor', note: 'Sketches between fittings', skin: '#e8b48c', eyes: '#7a7a34', hair: 'bob', hair_color: 'chestnut' },
  sloane: { name: 'Sloane', note: 'Loves a bold color', skin: '#ffdcc8', eyes: '#7c90a8', hair: 'pony', hair_color: 'platinum' },
  hana: { name: 'Hana', note: 'Brings snacks for the crew', skin: '#f0c49e', eyes: '#4a2c1c', hair: 'pony', hair_color: 'black' },
  june: { name: 'June', note: 'New hair every season', skin: '#fbd3b8', eyes: '#7a5ab0', hair: 'space', hair_color: 'pink' }
};

/* What the client looks for in the set. The shapes and scenes are in stage.js. */
const SHAPES = { straight: { name: 'Classic runway' }, tee: { name: 'T-stage' }, round: { name: 'Round finish' }, cross: { name: 'Crossroads' }, star: { name: 'Star finish' } };

const BACKDROPS = {
  curtain: { name: 'Velvet curtain', tags: ['formal', 'royal'] },
  screen: { name: 'Light wall', tags: ['street', 'space', 'disco'] },
  city: { name: 'City at night', tags: ['street', 'rock'] },
  garden: { name: 'Rose arches', tags: ['garden'] },
  beach: { name: 'Sunset sea', tags: ['beach'] },
  peaks: { name: 'Snowy peaks', tags: ['winter'] },
  space: { name: 'Planets', tags: ['space'] },
  disco: { name: 'Mirror balls', tags: ['disco'] },
  palace: { name: 'Palace hall', tags: ['royal', 'formal'] },
  candy: { name: 'Candy land', tags: ['candy'] },
  jungle: { name: 'Jungle', tags: ['wild'] },
  diner: { name: 'Neon diner', tags: ['retro'] },
  amps: { name: 'Amp stacks', tags: ['rock'] }
};

const FLOORS = {
  white: { name: 'White gloss', tags: ['formal', 'winter', 'space'], color: '#f6f1f8', gloss: 0.18 },
  pink: { name: 'Pink lacquer', tags: ['candy', 'disco'], color: '#f98abd', gloss: 0.2 },
  black: { name: 'Black mirror', tags: ['rock', 'formal', 'street', 'space'], color: '#241f2c', gloss: 0.12 },
  tiles: { name: 'Light-up tiles', tags: ['disco', 'space'], color: '#8a5ad8', gloss: 0.4 },
  checker: { name: 'Checkerboard', tags: ['retro', 'royal'], color: '#ffffff', gloss: 0.25 },
  wood: { name: 'Boardwalk', tags: ['beach', 'wild', 'street'], color: '#c99663', gloss: 0.8 },
  grass: { name: 'Lawn', tags: ['garden', 'wild'], color: '#79bd62', gloss: 1 },
  carpet: { name: 'Red carpet', tags: ['royal', 'formal'], color: '#c01f3a', gloss: 1 },
  ice: { name: 'Ice', tags: ['winter', 'space'], color: '#cdeefb', gloss: 0.08 }
};

/* Things that stand along the runway. */
const PROPS = {
  none: { name: 'Nothing', tags: [] },
  flowers: { name: 'Flower urns', tags: ['garden', 'royal', 'formal'] },
  columns: { name: 'Columns', tags: ['royal', 'formal'] },
  palms: { name: 'Palm trees', tags: ['beach', 'wild', 'retro'] },
  balloons: { name: 'Balloons', tags: ['candy', 'disco', 'retro'] },
  neon: { name: 'Neon arrows', tags: ['street', 'retro', 'rock', 'disco'] },
  speakers: { name: 'Speakers', tags: ['rock', 'street', 'disco'] },
  trees: { name: 'Snowy pines', tags: ['winter'] },
  lollipops: { name: 'Lollipops', tags: ['candy'] },
  crystals: { name: 'Crystals', tags: ['space', 'winter', 'disco'] },
  lanterns: { name: 'Lanterns', tags: ['garden', 'beach', 'wild', 'winter'] }
};

const LIGHTS = {
  white: { name: 'Bright white', colors: ['#ffffff'] },
  gold: { name: 'Warm gold', colors: ['#ffd98a'] },
  pink: { name: 'Hot pink', colors: ['#ff6fb5'] },
  blue: { name: 'Ice blue', colors: ['#8ad4ff'] },
  violet: { name: 'Violet', colors: ['#a77bff'] },
  sunset: { name: 'Sunset', colors: ['#ff8f5a', '#ff6fb5'] },
  rainbow: { name: 'Rainbow', colors: ['#ff6fb5', '#ffd84a', '#5fe0b0', '#6fb7ff', '#a77bff'] }
};

const EFFECTS = {
  none: { name: 'None', tags: [] },
  petals: { name: 'Petals', tags: ['garden', 'royal'] },
  snow: { name: 'Snow', tags: ['winter'] },
  confetti: { name: 'Confetti', tags: ['candy', 'disco'] },
  bubbles: { name: 'Bubbles', tags: ['beach', 'candy', 'retro'] },
  sparkle: { name: 'Sparkles', tags: ['formal', 'space', 'royal', 'disco'] },
  leaves: { name: 'Leaves', tags: ['wild'] },
  beams: { name: 'Laser beams', tags: ['rock', 'street', 'space'] }
};

/*
 * The assignments, in the order the invitations arrive.
 * `tags` are the feel the client wants, `colors` their palette. Only ask for things the wardrobe has.
 */
const THEMES = [
  { id: 'garden', name: 'Garden Party', client: 'The Rosewater Conservatory', tags: ['garden'], colors: ['pink', 'white', 'green', 'lilac', 'yellow', 'cream'], tracks: ['bossa', 'waltz'],
    brief: 'Our roses are out and so are the teacups. Bring us soft colors, flowers everywhere, and skirts that catch the breeze.' },
  { id: 'street', name: 'City Lights', client: 'Night Bus Magazine', tags: ['street'], colors: ['black', 'white', 'silver', 'red', 'navy', 'orange'], tracks: ['lofi'],
    brief: 'Dress the people we see from the top deck at midnight. Hoodies, good jackets, denim and sneakers. Make the pavement jealous.' },
  { id: 'beach', name: 'Endless Summer', client: 'Hotel Marisol', tags: ['beach'], colors: ['sky', 'coral', 'white', 'yellow', 'teal', 'orange'], tracks: ['bossa', 'pop'],
    brief: 'The sun is going down and nobody wants to leave. We want sun hats, stripes and sunset colors, with the sea right behind you.' },
  { id: 'disco', name: 'Disco Fever', client: 'Club Saturn', tags: ['disco'], colors: ['gold', 'silver', 'fuchsia', 'violet', 'orange', 'yellow'], tracks: ['disco'],
    brief: 'If it does not sparkle, it does not get in. Sequins, minis, big hoops, bigger hair, and a floor that lights up.' },
  { id: 'rock', name: 'Encore', client: 'Static Records', tags: ['rock'], colors: ['black', 'red', 'silver', 'violet', 'burgundy', 'white'], tracks: ['rock'],
    brief: 'The band is late and the crowd is loud. Give us biker jackets, tall boots and smoky eyes they can see from the back row.' },
  { id: 'retro', name: 'Soda Shop Hop', client: 'The Cherry Counter', tags: ['retro'], colors: ['red', 'white', 'sky', 'black', 'pink', 'yellow'], tracks: ['swing'],
    brief: 'Two straws, one milkshake, and a full jukebox. Full skirts, polka dots, high ponytails and a proper red lip.' },
  { id: 'winter', name: 'First Snow', client: 'Alpenglow Lodge', tags: ['winter'], colors: ['white', 'silver', 'sky', 'navy', 'burgundy', 'cream'], tracks: ['bells', 'waltz'],
    brief: 'Snow is falling and the fire is lit. Wrap cardigans, long gowns and frosted eyes, then send them down the ice.' },
  { id: 'candy', name: 'Sugar Rush', client: 'Pip & Plum Sweets', tags: ['candy'], colors: ['pink', 'fuchsia', 'lilac', 'yellow', 'sky', 'lime', 'white'], tracks: ['pop'],
    brief: 'Imagine the whole sweet shop got up and went for a walk. Hearts, stripes, bright lips and brighter hair. Too much is just right.' },
  { id: 'wild', name: 'Into the Wild', client: 'Canopy Trust', tags: ['wild'], colors: ['green', 'brown', 'gold', 'orange', 'lime', 'cream', 'teal'], tracks: ['jungle'],
    brief: 'We protect the rainforest, and tonight it comes indoors. Field jackets, big flowers, earthy colors and big natural hair.' },
  { id: 'space', name: 'Orbit', client: 'The Lunar Society', tags: ['space'], colors: ['silver', 'white', 'violet', 'navy', 'black', 'teal'], tracks: ['synth'],
    brief: 'What will we wear when we live up there? Show us shine, tall boots, sharp blazers, space buns and frosted eyes.' },
  { id: 'premiere', name: 'Premiere Night', client: 'The Majestic Cinema', tags: ['formal'], colors: ['black', 'gold', 'red', 'silver', 'white', 'navy', 'burgundy'], tracks: ['synth', 'waltz'],
    brief: 'The cameras are waiting outside. We want long gowns, sharp suits, and one look that makes every photographer shout.' },
  { id: 'royal', name: 'The Midnight Ball', client: 'The Palace of Bellamere', tags: ['royal'], colors: ['gold', 'violet', 'burgundy', 'navy', 'lilac', 'white', 'cream'], tracks: ['waltz'],
    brief: 'The biggest night of the year, and you have the last dance. Gowns in jewel colors, pearls, and every hair in place. They will talk about it for a century.' }
];

const OPEN_THEME = { id: 'open', name: 'Open Studio', client: 'You', tags: [], colors: [], tracks: [],
  brief: 'No client and no critics tonight. Make any show you like.' };
