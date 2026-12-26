/*
 * Front Row: how the critics judge a show against its brief.
 * Scores run from 0 to 1. Nobody gets fewer than two stars: this is a kind audience.
 */

function fits(tags, theme) { return tags.some(function (tag) { return theme.tags.includes(tag); }); }

/** @private How well one look suits the theme. */
function score_look(look, theme) {
  const worth = { dress: 2, top: 1, bottom: 1, outer: 1, shoes: 1, hat: 0.7, neck: 0.5, glasses: 0.5, bag: 0.5 };
  const dressed = look.dress.item !== 'none';
  let points = 0;
  let fabric_points = 0;
  let pieces = 0;
  let in_palette = 0;
  Object.keys(worth).forEach(function (slot) {
    const piece = look[slot];
    if (piece.item === 'none') return;
    if (dressed && (slot === 'top' || slot === 'bottom')) return;
    if (fits(SLOTS[slot].items[piece.item].tags, theme)) points += worth[slot];
    if (fits(FABRICS[piece.fabric].tags, theme)) fabric_points += 0.7;
    pieces++;
    if (theme.colors.includes(piece.color)) in_palette++;
  });
  let score = Math.min(1, (points + Math.min(1.4, fabric_points)) / 4) * 0.65 + in_palette / pieces * 0.35;
  if (!dressed && (look.top.item === 'none' || look.bottom.item === 'none')) score *= 0.6;
  return score;
}

/** Score a whole show. */
function score_show(design, theme) {
  const looks = design.looks.map(function (look) { return score_look(look, theme); });
  const average = function (list) { return list.reduce(function (a, b) { return a + b; }, 0) / list.length; };
  const result = {
    looks: looks,
    clothes: average(looks),
    beauty: average(design.looks.map(function (look) { return (fits(HAIR[look.hair].tags, theme) ? 0.5 : 0.2) + (fits(MAKEUP[look.makeup.look].tags, theme) ? 0.5 : 0.15); })),
    runway: (fits(BACKDROPS[design.backdrop].tags, theme) ? 0.5 : 0.1) + (fits(FLOORS[design.floor].tags, theme) ? 0.25 : 0.05) + (fits(EFFECTS[design.effect].tags, theme) ? 0.25 : 0.05),
    music: theme.tracks.includes(design.music.track) ? 1 : 0.35,
    walk: average(design.looks.map(function (look) { return fits(WALKS[look.walk].tags, theme) ? 1 : 0.4; }))
  };
  const total = result.clothes * 0.42 + result.beauty * 0.16 + result.runway * 0.16 + result.music * 0.13 + result.walk * 0.13;
  result.stars = total >= 0.82 ? 5 : total >= 0.66 ? 4 : total >= 0.48 ? 3 : 2;
  return result;
}

/** @private The name of something in a list that would suit the theme. */
function suggestion(list, theme) {
  const good = Object.keys(list).filter(function (key) { return fits(list[key].tags, theme); });
  return good.length ? list[good[Math.floor(Math.random() * good.length)]].name.toLowerCase() : '';
}

/** @private The piece people will remember from a look. */
function star_piece(look) {
  const slot = look.dress.item !== 'none' ? 'dress' : look.outer.item !== 'none' ? 'outer' : look.bottom.item !== 'none' ? 'bottom' : 'shoes';
  const piece = look[slot];
  const fabric = piece.fabric === 'solid' ? '' : FABRICS[piece.fabric].name.toLowerCase() + ' ';
  return (piece.color + ' ' + fabric + SLOTS[slot].items[piece.item].name).toLowerCase();
}

/** Four short reviews, each about something the player actually chose. */
function write_reviews(design, theme, result) {
  const best = design.looks[result.looks.indexOf(Math.max.apply(null, result.looks))];
  const name = MODELS[best.model].name;
  const clothes = result.clothes >= 0.75
    ? name + ' in that ' + star_piece(best) + '. I put down my pen and just looked. This is exactly what ' + theme.name + ' asked for.'
    : result.clothes >= 0.5
      ? name + "'s " + star_piece(best) + ' was the look of the night. A few of the others drifted from the brief. More ' + suggestion(FABRICS, theme) + ', please.'
      : 'Lovely clothes, but I kept checking the invitation. Next time reach for ' + suggestion(Object.assign({}, SLOTS.dress.items, SLOTS.outer.items), theme) + ' shapes and the colors in the brief.';
  const made_up = MAKEUP[best.makeup.look].name.toLowerCase();
  const beauty = result.beauty >= 0.8
    ? 'The close-ups! ' + HAIR[best.hair].name + ' hair and that ' + made_up + ' makeup on ' + name + '. I want the whole look by Friday.'
    : fits(MAKEUP[best.makeup.look].tags, theme)
      ? 'The ' + made_up + ' makeup was just right. For the hair, I would have gone with ' + suggestion(HAIR, theme) + '.'
      : 'Beautiful faces, but the makeup was dressed for another night. Try the ' + suggestion(MAKEUP, theme) + ' look next time.';
  const set = result.runway >= 0.9
    ? 'The curtain went up and the whole room said "oh". ' + BACKDROPS[design.backdrop].name + ' with ' + FLOORS[design.floor].name.toLowerCase() + ' underfoot: perfect.'
    : fits(BACKDROPS[design.backdrop].tags, theme)
      ? BACKDROPS[design.backdrop].name + ' set the scene beautifully. ' + (fits(FLOORS[design.floor].tags, theme) ? 'A little more in the air would finish it: ' + suggestion(EFFECTS, theme) + ', perhaps.' : 'I would swap the floor for ' + suggestion(FLOORS, theme) + '.')
      : 'I liked the set, but it belonged to a different party. Picture this one in front of ' + suggestion(BACKDROPS, theme) + '.';
  const sound = result.music === 1 && result.walk >= 0.8
    ? TRACKS[design.music.track].name + ' and a ' + WALKS[best.walk].name.toLowerCase() + ' walk, right on the beat. My foot is still tapping.'
    : result.music === 1
      ? TRACKS[design.music.track].name + ' was the right song. The walk could match it better. Try a ' + suggestion(WALKS, theme) + '.'
      : result.walk >= 0.8
        ? 'Great walking, every one of them. The music pulled the other way, though. I kept wishing for ' + TRACKS[theme.tracks[0]].name + '.'
        : 'Good energy from start to finish. A ' + suggestion(WALKS, theme) + ' walk to ' + TRACKS[theme.tracks[0]].name + ' would tie it all together.';
  return [
    { critic: 'Odette Vale', paper: 'Hem & Seam', text: clothes },
    { critic: 'Juno Park', paper: 'The Vanity', text: beauty },
    { critic: 'Barnaby Flint', paper: 'The Evening Runway', text: set },
    { critic: 'Coco Marsh', paper: 'Curtain Up Radio', text: sound }
  ];
}
