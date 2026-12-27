/*
 * Front Row: everything the player can choose from.
 * Tags on each item are what the critics look for in a theme.
 * Every dress and every head has its own pictures in art/. tools/README.md explains how to make more.
 */

const COLORS = {
  white: '#ffffff', cream: '#f6e6c8', silver: '#c9ced8', black: '#26222b',
  gold: '#e3b23c', yellow: '#ffd84a', orange: '#ff8f3a', coral: '#ff7a6b',
  red: '#e0243b', burgundy: '#7d1734', fuchsia: '#e8178a', pink: '#ff9cc8',
  lilac: '#c3a4f0', violet: '#7a3fc4', navy: '#26336f', sky: '#7cc7f5',
  teal: '#1fa7a0', lime: '#b4dd4a', green: '#2f8f57', brown: '#8a5a3c'
};

/* Fabrics marked `two` use a second color. */
const FABRICS = {
  crepe: { name: 'Crepe', tags: ['garden', 'winter', 'beach', 'street', 'wild'] },
  satin: { name: 'Satin', tags: ['formal', 'royal', 'winter', 'disco', 'rock', 'space'] },
  sequins: { name: 'Sequins', tags: ['disco', 'formal', 'space'] },
  stripes: { name: 'Stripes', tags: ['beach', 'candy', 'retro', 'street', 'rock'], two: true },
  dots: { name: 'Dots', tags: ['retro', 'candy'], two: true },
  floral: { name: 'Floral', tags: ['garden', 'beach', 'wild'], two: true }
};

/* bottom: the part that takes the second color. Dresses do not have one. */
const DRESSES = {
  slip: { name: 'Midi dress', tags: ['beach', 'formal', 'disco', 'winter'] },
  swing: { name: 'Swing dress', tags: ['garden', 'candy', 'retro', 'beach', 'disco'] },
  gown: { name: 'Long gown', tags: ['formal', 'royal', 'winter', 'garden'] },
  sheath: { name: 'Belted dress', tags: ['wild', 'retro', 'winter', 'rock'] },
  moto: { name: 'Biker jacket', tags: ['rock', 'street', 'wild'], bottom: 'Pants' },
  belted: { name: 'Field jacket', tags: ['wild', 'street', 'rock'], bottom: 'Jeans' },
  hoodie: { name: 'Hoodie', tags: ['street', 'candy'], bottom: 'Shorts' },
  suit: { name: 'Trouser suit', tags: ['formal', 'street', 'space'], bottom: 'Trousers' },
  knit: { name: 'Wrap cardigan', tags: ['winter', 'garden', 'wild'], bottom: 'Jeans' },
  tunic: { name: 'Tunic', tags: ['space', 'garden', 'beach', 'disco'], bottom: 'Leggings' },
  mini: { name: 'Mini skirt', tags: ['disco', 'rock', 'retro', 'candy'], bottom: 'Skirt' },
  shorts: { name: 'Shorts set', tags: ['beach', 'candy', 'space', 'disco'], bottom: 'Shorts' }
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
  classic: { name: 'Red lip', tags: ['retro', 'formal', 'royal'], lips: 'red', shadow: 'champagne', blush: 'pink' },
  smoky: { name: 'Smoky', tags: ['formal', 'disco', 'rock', 'street'], lips: 'nude', shadow: 'smoke', blush: 'bronze' },
  party: { name: 'Party', tags: ['disco', 'space', 'rock'], lips: 'fuchsia', shadow: 'violet', blush: 'pink' },
  frost: { name: 'Frosted', tags: ['winter', 'space'], lips: 'berry', shadow: 'ice', blush: 'pink' },
  candy: { name: 'Candy pop', tags: ['candy'], lips: 'fuchsia', shadow: 'blue', blush: 'pink' },
  golden: { name: 'Golden hour', tags: ['beach', 'disco', 'wild'], lips: 'coral', shadow: 'gold', blush: 'bronze' },
  emerald: { name: 'Emerald', tags: ['royal', 'wild'], lips: 'plum', shadow: 'green', blush: 'bronze' },
  starlet: { name: 'Starlet', tags: ['formal', 'royal', 'retro', 'winter'], lips: 'berry', shadow: 'rose', blush: 'berry' }
};

/* skin: how much red, green and blue to keep from the shared body, so it matches her face. */
const MODELS = {
  imani: { name: 'Imani', note: 'Never misses a beat', skin: [0.87, 0.78, 0.68] },
  mei: { name: 'Mei', note: 'Cool under any light', skin: [0.96, 0.93, 0.92] },
  freya: { name: 'Freya', note: 'Laughs before every show', skin: [0.97, 0.96, 0.95] },
  lucia: { name: 'Lucia', note: 'Always first to rehearsal', skin: [0.97, 0.94, 0.91] },
  rowan: { name: 'Rowan', note: 'Hums along backstage', skin: [1.00, 0.97, 0.97] },
  elsie: { name: 'Elsie', note: 'Collects vintage pins', skin: [0.97, 0.95, 0.94] },
  clara: { name: 'Clara', note: 'Trained as a dancer', skin: [0.99, 0.98, 0.97] },
  priya: { name: 'Priya', note: 'Knows everyone by name', skin: [0.88, 0.81, 0.76] },
  zuri: { name: 'Zuri', note: 'Calm in any crowd', skin: [0.76, 0.70, 0.65] },
  nia: { name: 'Nia', note: 'Saves her smile for last', skin: [0.77, 0.69, 0.63] },
  noor: { name: 'Noor', note: 'Sketches between fittings', skin: [0.96, 0.94, 0.93] },
  sloane: { name: 'Sloane', note: 'Loves a bold color', skin: [1.03, 1.04, 1.06] },
  hana: { name: 'Hana', note: 'Brings snacks for the crew', skin: [0.98, 0.97, 0.96] },
  june: { name: 'June', note: 'New hair every season', skin: [0.97, 0.97, 0.98] }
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

const FORMATIONS = {
  solo: { name: 'One at a time', note: 'Every look gets the whole runway' },
  line: { name: 'In a line', note: 'The next model sets off while the last is still walking' },
  group: { name: 'All together', note: 'Everyone comes down side by side' }
};

/*
 * The assignments, in the order the invitations arrive.
 * `tags` are the feel the client wants, `colors` their palette. Only ask for things the wardrobe has.
 */
const THEMES = [
  { id: 'garden', name: 'Garden Party', client: 'The Rosewater Conservatory', tags: ['garden'], colors: ['pink', 'white', 'green', 'lilac', 'yellow', 'cream'], tracks: ['bossa', 'waltz'],
    brief: 'Our roses are out and so are the teacups. Bring us soft colors, flowers everywhere, and skirts that catch the breeze.' },
  { id: 'street', name: 'City Lights', client: 'Night Bus Magazine', tags: ['street'], colors: ['black', 'white', 'silver', 'red', 'navy', 'orange'], tracks: ['lofi', 'pop'],
    brief: 'Dress the people we see from the top deck at midnight. Hoodies, good jackets, easy pants. Make the pavement jealous.' },
  { id: 'beach', name: 'Endless Summer', client: 'Hotel Marisol', tags: ['beach'], colors: ['sky', 'coral', 'white', 'yellow', 'teal', 'orange'], tracks: ['bossa', 'pop'],
    brief: 'The sun is going down and nobody wants to leave. We want easy dresses, stripes and sunset colors, with the sea right behind you.' },
  { id: 'disco', name: 'Disco Fever', client: 'Club Saturn', tags: ['disco'], colors: ['gold', 'silver', 'fuchsia', 'violet', 'orange', 'yellow'], tracks: ['disco'],
    brief: 'If it does not sparkle, it does not get in. Sequins, satin, minis, bold eyes, and a floor that lights up.' },
  { id: 'rock', name: 'Encore', client: 'Static Records', tags: ['rock'], colors: ['black', 'red', 'silver', 'violet', 'burgundy', 'white'], tracks: ['rock'],
    brief: 'The band is late and the crowd is loud. Give us biker jackets, tall boots and smoky eyes they can see from the back row.' },
  { id: 'retro', name: 'Soda Shop Hop', client: 'The Cherry Counter', tags: ['retro'], colors: ['red', 'white', 'sky', 'black', 'pink', 'yellow'], tracks: ['swing'],
    brief: 'Two straws, one milkshake, and a full jukebox. Swing dresses, polka dots and a proper red lip.' },
  { id: 'winter', name: 'First Snow', client: 'Alpenglow Lodge', tags: ['winter'], colors: ['white', 'silver', 'sky', 'navy', 'burgundy', 'cream'], tracks: ['bells', 'waltz'],
    brief: 'Snow is falling and the fire is lit. Wrap cardigans, long gowns and frosted eyes, then send them down the ice.' },
  { id: 'candy', name: 'Sugar Rush', client: 'Pip & Plum Sweets', tags: ['candy'], colors: ['pink', 'fuchsia', 'lilac', 'yellow', 'sky', 'lime', 'white'], tracks: ['pop'],
    brief: 'Imagine the whole sweet shop got up and went for a walk. Dots, stripes, bright lips. Too much is just right.' },
  { id: 'wild', name: 'Into the Wild', client: 'Canopy Trust', tags: ['wild'], colors: ['green', 'brown', 'gold', 'orange', 'lime', 'cream', 'teal'], tracks: ['jungle'],
    brief: 'We protect the rainforest, and tonight it comes indoors. Field jackets, big flowers, earthy colors and a little mist.' },
  { id: 'space', name: 'Orbit', client: 'The Lunar Society', tags: ['space'], colors: ['silver', 'white', 'violet', 'navy', 'black', 'teal'], tracks: ['synth'],
    brief: 'What will we wear when we live up there? Show us shine, white boots, sharp suits and frosted eyes.' },
  { id: 'premiere', name: 'Premiere Night', client: 'The Majestic Cinema', tags: ['formal'], colors: ['black', 'gold', 'red', 'silver', 'white', 'navy', 'burgundy'], tracks: ['synth', 'waltz'],
    brief: 'The cameras are waiting outside. We want long gowns, sharp suits, and one look that makes every photographer shout.' },
  { id: 'royal', name: 'The Midnight Ball', client: 'The Palace of Bellamere', tags: ['royal'], colors: ['gold', 'violet', 'burgundy', 'navy', 'lilac', 'white', 'cream'], tracks: ['waltz'],
    brief: 'The biggest night of the year, and you have the last dance. Satin gowns in jewel colors. They will talk about it for a century.' }
];

const OPEN_THEME = { id: 'open', name: 'Open Studio', client: 'You', tags: [], colors: [], tracks: [],
  brief: 'No client and no critics tonight. Make any show you like.' };
