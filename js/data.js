/*
 * Front Row: everything the player can choose from.
 * Tags on each item are what the critics look for in a theme.
 * To add an item, add one entry here (and a drawing case in figure.js or stage.js).
 */

const COLORS = {
  white: '#ffffff', cream: '#f6e6c8', silver: '#c9ced8', black: '#26222b',
  gold: '#e3b23c', yellow: '#ffd84a', orange: '#ff8f3a', coral: '#ff7a6b',
  red: '#e0243b', burgundy: '#7d1734', fuchsia: '#e8178a', pink: '#ff9cc8',
  lilac: '#c3a4f0', violet: '#7a3fc4', navy: '#26336f', sky: '#7cc7f5',
  teal: '#1fa7a0', lime: '#b4dd4a', green: '#2f8f57', brown: '#8a5a3c'
};

const FABRICS = {
  solid: { name: 'Plain', tags: [] },
  satin: { name: 'Satin', tags: ['formal', 'romantic'] },
  sequins: { name: 'Sequins', tags: ['party', 'formal', 'disco', 'space'], two: false },
  denim: { name: 'Denim', tags: ['street', 'rock'] },
  stripes: { name: 'Stripes', tags: ['beach', 'candy', 'retro'], two: true },
  dots: { name: 'Dots', tags: ['retro', 'candy'], two: true },
  plaid: { name: 'Plaid', tags: ['street', 'winter', 'rock'], two: true },
  floral: { name: 'Floral', tags: ['garden', 'romantic', 'beach'], two: true },
  leopard: { name: 'Leopard', tags: ['wild', 'rock'], two: true },
  leaves: { name: 'Leaves', tags: ['wild', 'garden'], two: true },
  stars: { name: 'Stars', tags: ['space', 'party'], two: true },
  hearts: { name: 'Hearts', tags: ['candy', 'romantic'], two: true }
};

const NONE = { name: 'None', tags: [] };

/* Wardrobe slots, in the order they appear in the studio. */
const SLOTS = {
  dress: { name: 'Dress', items: {
    none: NONE,
    slip: { name: 'Slip dress', tags: ['romantic', 'party', 'beach'] },
    skater: { name: 'Swing dress', tags: ['retro', 'candy', 'garden', 'party'] },
    column: { name: 'Column gown', tags: ['formal', 'space'] },
    ball: { name: 'Ball gown', tags: ['royal', 'formal', 'romantic'] },
    tiered: { name: 'Ruffle dress', tags: ['garden', 'candy', 'romantic', 'beach'] },
    jumpsuit: { name: 'Jumpsuit', tags: ['disco', 'space', 'party'] }
  } },
  top: { name: 'Top', items: {
    none: NONE,
    tee: { name: 'T-shirt', tags: ['street', 'rock'] },
    cami: { name: 'Cami', tags: ['beach', 'party'] },
    blouse: { name: 'Puff blouse', tags: ['garden', 'romantic', 'royal', 'retro'] },
    turtle: { name: 'Turtleneck', tags: ['winter', 'space'] },
    bardot: { name: 'Off-shoulder', tags: ['beach', 'romantic', 'retro'] },
    shirt: { name: 'Shirt', tags: ['formal', 'street', 'wild'] }
  } },
  bottom: { name: 'Bottom', items: {
    none: NONE,
    mini: { name: 'Mini skirt', tags: ['party', 'rock', 'candy', 'disco'] },
    pleated: { name: 'Pleated skirt', tags: ['retro', 'street', 'candy'] },
    maxi: { name: 'Maxi skirt', tags: ['garden', 'romantic', 'beach', 'royal'] },
    skinny: { name: 'Slim trousers', tags: ['rock', 'street', 'formal'] },
    wide: { name: 'Flared trousers', tags: ['disco', 'retro', 'street'] },
    shorts: { name: 'Shorts', tags: ['beach', 'wild', 'street'] }
  } },
  outer: { name: 'Jacket', items: {
    none: NONE,
    blazer: { name: 'Blazer', tags: ['formal', 'street', 'disco'] },
    moto: { name: 'Biker jacket', tags: ['rock', 'street'] },
    puffer: { name: 'Puffer', tags: ['winter', 'space', 'street'] },
    coat: { name: 'Long coat', tags: ['winter', 'formal', 'wild'] },
    cape: { name: 'Cape', tags: ['royal', 'space', 'winter'] }
  } },
  shoes: { name: 'Shoes', items: {
    pumps: { name: 'Heels', tags: ['formal', 'party', 'royal', 'romantic', 'retro'] },
    platform: { name: 'Platforms', tags: ['disco', 'space', 'candy'] },
    sneakers: { name: 'Sneakers', tags: ['street', 'candy'] },
    ankle: { name: 'Ankle boots', tags: ['rock', 'wild', 'street'] },
    boots: { name: 'Tall boots', tags: ['winter', 'rock', 'space', 'disco'] },
    sandals: { name: 'Sandals', tags: ['beach', 'garden', 'wild'] }
  } },
  hat: { name: 'Hat', items: {
    none: NONE,
    sunhat: { name: 'Sun hat', tags: ['beach', 'garden', 'wild'] },
    beret: { name: 'Beret', tags: ['street', 'retro'] },
    beanie: { name: 'Bobble hat', tags: ['winter', 'street'] },
    crown: { name: 'Tiara', tags: ['royal', 'formal'] },
    bow: { name: 'Big bow', tags: ['candy', 'retro', 'romantic'] },
    flowers: { name: 'Flower crown', tags: ['garden', 'romantic', 'wild'] }
  } },
  neck: { name: 'Neck', items: {
    none: NONE,
    pearls: { name: 'Pearls', tags: ['retro', 'royal', 'formal'] },
    pendant: { name: 'Pendant', tags: ['party', 'disco', 'space'] },
    choker: { name: 'Choker', tags: ['rock', 'party'] },
    scarf: { name: 'Scarf', tags: ['winter', 'street'] }
  } },
  glasses: { name: 'Glasses', items: {
    none: NONE,
    round: { name: 'Round', tags: ['street', 'disco', 'rock'] },
    hearts: { name: 'Hearts', tags: ['candy', 'party'] },
    cat: { name: 'Cat-eye', tags: ['retro', 'beach', 'formal'] },
    visor: { name: 'Visor', tags: ['space'] }
  } },
  bag: { name: 'Bag', items: {
    none: NONE,
    clutch: { name: 'Clutch', tags: ['formal', 'party', 'royal'] },
    tote: { name: 'Tote', tags: ['beach', 'street', 'garden'] },
    round: { name: 'Round bag', tags: ['candy', 'retro', 'disco'] }
  } }
};

const HAIR = {
  long: { name: 'Sleek', tags: ['formal', 'space', 'street'] },
  waves: { name: 'Beach waves', tags: ['beach', 'romantic', 'wild'] },
  glam: { name: 'Old Hollywood', tags: ['formal', 'royal', 'retro'] },
  curls: { name: 'Big curls', tags: ['disco', 'party', 'wild'] },
  fringe: { name: 'Long with bangs', tags: ['rock', 'disco', 'street'] },
  bob: { name: 'Bob', tags: ['street', 'space', 'retro', 'candy'] },
  pixie: { name: 'Pixie', tags: ['rock', 'space', 'street'] },
  pony: { name: 'High ponytail', tags: ['party', 'candy', 'street', 'retro'] },
  half: { name: 'Romantic', tags: ['garden', 'romantic', 'royal'] },
  updo: { name: 'Chignon', tags: ['royal', 'formal', 'garden', 'winter'] },
  bun: { name: 'Top bun', tags: ['winter', 'street', 'formal'] },
  buns: { name: 'Two buns', tags: ['candy', 'space'] },
  afro: { name: 'Afro', tags: ['disco', 'party', 'rock'] },
  braids: { name: 'Braids', tags: ['garden', 'wild', 'winter'] },
  locs: { name: 'Locs', tags: ['street', 'wild', 'rock', 'beach'] },
  crop: { name: 'Short crop', tags: ['street', 'formal', 'winter'] }
};

const HAIR_COLORS = {
  black: '#2a2026', espresso: '#4a2c22', chestnut: '#7c4527', copper: '#c1592a', honey: '#d99a45', blonde: '#f0cf7c',
  platinum: '#f3ead6', silver: '#c4c9d6', cherry: '#a81d3c', pink: '#ff86bd', violet: '#8d5ad6', blue: '#4a86e0', teal: '#2fb3ad'
};

const LIPS = {
  natural: null, nude: '#c98272', rose: '#d9547c', red: '#cf1f38', fuchsia: '#e0188a', berry: '#8c1f4d',
  coral: '#f36f5a', plum: '#5e2350', violet: '#7a45b8', gold: '#d9a441', black: '#2b1a24'
};

const SHADOWS = {
  none: null, champagne: '#f0cfa0', bronze: '#a8663a', rose: '#e0688f', fuchsia: '#e8178a', violet: '#8a4fd0',
  blue: '#3f86e8', ice: '#a8dcf7', teal: '#17a79f', green: '#3f9a58', gold: '#e8b22c', silver: '#c9d0e0', smoke: '#4a3a50'
};

const LINERS = { soft: 'Soft', winged: 'Winged', smoky: 'Smoky', graphic: 'Graphic' };
const BLUSH = { none: null, peach: '#ff8a65', pink: '#ff5f94', berry: '#c8326e', bronze: '#b3602f' };
const FACE_EXTRAS = { none: 'None', freckles: 'Freckles', mark: 'Beauty mark', glitter: 'Glitter', gems: 'Gems', stars: 'Stars' };

/* Finished makeup looks. The player starts from one, then changes any part. */
const MAKEUP = {
  fresh: { name: 'Fresh', tags: ['garden', 'beach', 'romantic'], lips: 'rose', shadow: 'champagne', liner: 'soft', blush: 'pink', extra: 'none' },
  classic: { name: 'Red lip', tags: ['retro', 'formal', 'royal'], lips: 'red', shadow: 'champagne', liner: 'winged', blush: 'pink', extra: 'none' },
  smoky: { name: 'Smoky', tags: ['rock', 'party', 'street', 'formal'], lips: 'nude', shadow: 'smoke', liner: 'smoky', blush: 'bronze', extra: 'none' },
  glitter: { name: 'Glitter', tags: ['disco', 'party'], lips: 'fuchsia', shadow: 'violet', liner: 'winged', blush: 'pink', extra: 'glitter' },
  frost: { name: 'Frosted', tags: ['winter', 'space'], lips: 'berry', shadow: 'ice', liner: 'winged', blush: 'pink', extra: 'gems' },
  candy: { name: 'Candy pop', tags: ['candy', 'party'], lips: 'fuchsia', shadow: 'blue', liner: 'graphic', blush: 'pink', extra: 'stars' },
  golden: { name: 'Golden hour', tags: ['beach', 'wild', 'royal', 'disco'], lips: 'coral', shadow: 'gold', liner: 'soft', blush: 'bronze', extra: 'freckles' },
  jungle: { name: 'Emerald', tags: ['wild', 'royal'], lips: 'plum', shadow: 'green', liner: 'winged', blush: 'bronze', extra: 'none' },
  neon: { name: 'Graphic', tags: ['street', 'space', 'rock'], lips: 'nude', shadow: 'teal', liner: 'graphic', blush: 'peach', extra: 'none' },
  starlet: { name: 'Starlet', tags: ['formal', 'royal', 'retro', 'romantic'], lips: 'berry', shadow: 'rose', liner: 'winged', blush: 'berry', extra: 'mark' }
};

/* Body numbers are half-widths used by figure.js. */
const BODY_SLIM = { shoulder: 22.5, bust: 18, waist: 11.5, hip: 18.5, leg: 0.82, arm: 0.76, tall: 1.03 };
const BODY_CURVE = { shoulder: 24, bust: 22, waist: 13.5, hip: 24, leg: 0.98, arm: 0.88, tall: 1.01 };
const BODY_SOFT = { shoulder: 23, bust: 19.5, waist: 12.5, hip: 20.5, leg: 0.88, arm: 0.8, tall: 1 };
const BODY_BROAD = { shoulder: 30, bust: 24, waist: 17, hip: 18, leg: 0.95, arm: 1.02, tall: 1.06 };

const MODELS = {
  imani: { name: 'Imani', skin: '#7a4a30', body: BODY_SLIM, hair: 'afro', hair_color: 'black', eyes: '#7a4a1e', note: 'Never misses a beat' },
  sofia: { name: 'Sofia', skin: '#e8b48e', body: BODY_CURVE, hair: 'waves', hair_color: 'chestnut', eyes: '#5b7a3a', note: 'Lives for a big finish' },
  mei: { name: 'Mei', skin: '#f3cfae', body: BODY_SLIM, hair: 'bob', hair_color: 'black', eyes: '#3a2418', note: 'Cool under any light' },
  kofi: { name: 'Kofi', strong: true, skin: '#5d3826', body: BODY_BROAD, hair: 'locs', hair_color: 'espresso', eyes: '#2c1a12', note: 'Dancer turned model' },
  freya: { name: 'Freya', skin: '#fadcc8', body: BODY_SOFT, hair: 'glam', hair_color: 'copper', eyes: '#4a8a86', note: 'Laughs before every show' },
  priya: { name: 'Priya', skin: '#b87a50', body: BODY_SOFT, hair: 'braids', hair_color: 'black', eyes: '#4a2c1a', note: 'Sews her own hems' },
  mateo: { name: 'Mateo', strong: true, skin: '#cf9468', body: BODY_BROAD, hair: 'crop', hair_color: 'espresso', eyes: '#6a8a4a', note: 'Smiles on count four' },
  zuri: { name: 'Zuri', skin: '#8f5a3a', body: BODY_CURVE, hair: 'curls', hair_color: 'espresso', eyes: '#8a5a22', note: 'Owns the turn' },
  leilani: { name: 'Leilani', skin: '#c98d62', body: BODY_SLIM, hair: 'pony', hair_color: 'espresso', eyes: '#4a2c1a', note: 'Walks like the tide' },
  june: { name: 'June', skin: '#f6d2b8', body: BODY_SOFT, hair: 'buns', hair_color: 'blonde', eyes: '#5a86c4', note: 'Collects sunglasses' }
};

const BACKDROPS = {
  curtain: { name: 'Velvet curtain', tags: ['formal', 'royal', 'romantic'] },
  city: { name: 'City at night', tags: ['street', 'party', 'rock'] },
  garden: { name: 'Rose arches', tags: ['garden', 'romantic'] },
  beach: { name: 'Sunset beach', tags: ['beach'] },
  peaks: { name: 'Snowy peaks', tags: ['winter'] },
  space: { name: 'Planets', tags: ['space'] },
  disco: { name: 'Mirror ball', tags: ['disco', 'party'] },
  palace: { name: 'Palace hall', tags: ['royal', 'formal'] },
  candy: { name: 'Candy land', tags: ['candy'] },
  jungle: { name: 'Jungle', tags: ['wild'] },
  diner: { name: 'Neon diner', tags: ['retro', 'street'] },
  amps: { name: 'Amp stacks', tags: ['rock'] }
};

const FLOORS = {
  white: { name: 'White gloss', tags: ['formal', 'winter', 'space'], color: '#f3eef6', gloss: 0.22 },
  pink: { name: 'Pink lacquer', tags: ['candy', 'romantic', 'party'], color: '#f783b8', gloss: 0.2 },
  black: { name: 'Black mirror', tags: ['rock', 'formal', 'street', 'space'], color: '#2a2434', gloss: 0.32 },
  tiles: { name: 'Light-up tiles', tags: ['disco', 'party'], color: '#5c3aa8', gloss: 0.1 },
  checker: { name: 'Checkerboard', tags: ['retro', 'royal'], color: '#ffffff', gloss: 0.14 },
  wood: { name: 'Boardwalk', tags: ['beach', 'wild', 'street'], color: '#c08a58', gloss: 0 },
  grass: { name: 'Lawn', tags: ['garden', 'wild'], color: '#6fb75a', gloss: 0 },
  carpet: { name: 'Red carpet', tags: ['royal', 'formal'], color: '#c01f3a', gloss: 0 },
  ice: { name: 'Ice', tags: ['winter', 'space'], color: '#bfe6f7', gloss: 0.34 }
};

const SHAPES = { straight: 'Straight', tee: 'T-stage', round: 'Round end', diamond: 'Diamond end' };

const LIGHTS = {
  white: { name: 'Bright white', colors: ['#ffffff'] },
  gold: { name: 'Warm gold', colors: ['#ffd98a'] },
  pink: { name: 'Hot pink', colors: ['#ff6fb5'] },
  blue: { name: 'Ice blue', colors: ['#8ad4ff'] },
  violet: { name: 'Violet', colors: ['#a77bff'] },
  rainbow: { name: 'Rainbow', colors: ['#ff6fb5', '#ffd84a', '#5fe0b0', '#6fb7ff', '#a77bff'] }
};

const EFFECTS = {
  none: { name: 'None', tags: [] },
  petals: { name: 'Petals', tags: ['garden', 'romantic', 'royal'] },
  snow: { name: 'Snow', tags: ['winter'] },
  confetti: { name: 'Confetti', tags: ['party', 'candy', 'disco'] },
  bubbles: { name: 'Bubbles', tags: ['beach', 'candy', 'retro'] },
  sparkle: { name: 'Sparkles', tags: ['formal', 'space', 'royal', 'disco'] },
  fog: { name: 'Fog', tags: ['rock', 'wild', 'space', 'street'] }
};

const WALKS = {
  classic: { name: 'Classic', tags: ['formal', 'street', 'beach', 'winter', 'garden'], sway: 4.5, lift: 20, bob: 2, swing: 10, cross: 5 },
  strut: { name: 'Strut', tags: ['disco', 'party', 'wild', 'retro'], sway: 9, lift: 24, bob: 3, swing: 14, cross: 3, hand_on_hip: true },
  glide: { name: 'Glide', tags: ['royal', 'formal', 'space', 'romantic', 'winter'], sway: 1.5, lift: 9, bob: 0, swing: 4, cross: 6 },
  bounce: { name: 'Bounce', tags: ['candy', 'retro', 'party', 'beach'], sway: 4, lift: 30, bob: 8, swing: 20, cross: 9 },
  stomp: { name: 'Stomp', tags: ['rock', 'street', 'space', 'wild'], sway: 2, lift: 32, bob: 5, swing: 24, cross: 11 },
  dreamy: { name: 'Dreamy', tags: ['garden', 'romantic', 'beach'], sway: 7, lift: 13, bob: 2, swing: 6, cross: 5 }
};

const POSES = {
  hip: 'Hand on hip', wave: 'Wave', kiss: 'Blow a kiss', twirl: 'Twirl', sky: 'Arm up high', cool: 'Arms crossed'
};

const FORMATIONS = {
  solo: { name: 'One at a time', note: 'Every look gets the whole runway' },
  passing: { name: 'Passing', note: 'The next model sets off as the last one turns' },
  group: { name: 'All together', note: 'Everyone comes down in one group' }
};

/*
 * The assignments, in the order the invitations arrive.
 * `tags` are the feel the client wants, `colors` their palette.
 */
const THEMES = [
  { id: 'garden', name: 'Garden Party', client: 'The Rosewater Conservatory', tags: ['garden', 'romantic'], colors: ['pink', 'white', 'green', 'lilac', 'yellow', 'cream'], tracks: ['bossa', 'waltz'],
    brief: 'Our roses are out and so are the teacups. Bring us soft colors, flowers everywhere, and a walk as light as the breeze.' },
  { id: 'street', name: 'City Lights', client: 'Night Bus Magazine', tags: ['street'], colors: ['black', 'white', 'silver', 'red', 'navy', 'orange'], tracks: ['lofi', 'pop'],
    brief: 'Dress the people we see from the top deck at midnight. Denim, sneakers, good jackets. Make the pavement jealous.' },
  { id: 'beach', name: 'Endless Summer', client: 'Hotel Marisol', tags: ['beach'], colors: ['sky', 'coral', 'white', 'yellow', 'teal', 'orange'], tracks: ['bossa', 'pop'],
    brief: 'The sun is going down and nobody wants to leave. We want sandals, sun hats and stripes, with the sea right behind you.' },
  { id: 'disco', name: 'Disco Fever', client: 'Club Saturn', tags: ['disco', 'party'], colors: ['gold', 'silver', 'fuchsia', 'violet', 'orange', 'yellow'], tracks: ['disco'],
    brief: 'If it does not sparkle, it does not get in. Flares, platforms, sequins, and a floor that lights up.' },
  { id: 'winter', name: 'First Snow', client: 'Alpenglow Lodge', tags: ['winter'], colors: ['white', 'silver', 'sky', 'navy', 'burgundy', 'cream'], tracks: ['bells', 'waltz'],
    brief: 'Snow is falling and the fire is lit. Wrap everyone up in coats, scarves and tall boots, then send them down the ice.' },
  { id: 'candy', name: 'Sugar Rush', client: 'Pip & Plum Sweets', tags: ['candy'], colors: ['pink', 'fuchsia', 'lilac', 'yellow', 'sky', 'lime', 'white'], tracks: ['pop'],
    brief: 'Imagine the whole sweet shop got up and went for a walk. Bows, dots, stripes, hearts. Too much is just right.' },
  { id: 'rock', name: 'Encore', client: 'Static Records', tags: ['rock'], colors: ['black', 'red', 'silver', 'violet', 'burgundy', 'white'], tracks: ['rock'],
    brief: 'The band is late and the crowd is loud. Give us biker jackets, boots and a stomp they feel in the back row.' },
  { id: 'retro', name: 'Soda Shop Hop', client: 'The Cherry Counter', tags: ['retro'], colors: ['red', 'white', 'sky', 'black', 'pink', 'yellow'], tracks: ['swing'],
    brief: 'Two straws, one milkshake, and a full jukebox. Swing dresses, polka dots, cat-eye glasses and plenty of bounce.' },
  { id: 'wild', name: 'Into the Wild', client: 'Canopy Trust', tags: ['wild'], colors: ['green', 'brown', 'gold', 'orange', 'lime', 'cream', 'teal'], tracks: ['jungle'],
    brief: 'We protect the rainforest, and tonight it comes indoors. Leaves, leopard spots, earthy colors and a little mist.' },
  { id: 'space', name: 'Orbit', client: 'The Lunar Society', tags: ['space'], colors: ['silver', 'white', 'violet', 'navy', 'black', 'teal'], tracks: ['synth'],
    brief: 'What will we wear when we live up there? Show us metal shine, tall boots, visors, and models who seem to float.' },
  { id: 'premiere', name: 'Premiere Night', client: 'The Majestic Cinema', tags: ['formal'], colors: ['black', 'gold', 'red', 'silver', 'white', 'navy', 'burgundy'], tracks: ['synth', 'waltz'],
    brief: 'The cameras are waiting outside. We want long gowns, sharp blazers and one look that makes every photographer shout.' },
  { id: 'royal', name: 'The Midnight Ball', client: 'The Palace of Bellamere', tags: ['royal', 'formal'], colors: ['gold', 'violet', 'burgundy', 'navy', 'lilac', 'white', 'cream'], tracks: ['waltz'],
    brief: 'The biggest night of the year, and you have the last dance. Ball gowns, capes, tiaras. They will talk about it for a century.' }
];

const OPEN_THEME = { id: 'open', name: 'Open Studio', client: 'You', tags: [], colors: [], tracks: [],
  brief: 'No client and no critics tonight. Make any show you like.' };
