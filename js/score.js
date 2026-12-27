/*
 * Front Row: how the critics judge a show against its brief.
 * Scores run from 0 to 1. Nobody gets fewer than two stars: this is a kind audience.
 */

function fits(tags, theme) { return tags.some(function (tag) { return theme.tags.includes(tag); }); }

/** @private How well one look suits the theme: its shape, its fabric and its colors. */
function score_look(look, theme) {
  const dress = look.dress;
  const main = theme.colors.includes(dress.color);
  const second = FABRICS[dress.fabric].two || DRESSES[dress.item].bottom ? theme.colors.includes(dress.color_2) : main;
  return (fits(DRESSES[dress.item].tags, theme) ? 0.3 : 0.08) + (fits(FABRICS[dress.fabric].tags, theme) ? 0.3 : 0.08) + (main ? 0.25 : 0) + (second ? 0.15 : 0);
}

/** Score a whole show. */
function score_show(design, theme) {
  const looks = design.looks.map(function (look) { return score_look(look, theme); });
  const average = function (list) { return list.reduce(function (a, b) { return a + b; }, 0) / list.length; };
  const result = {
    looks: looks,
    clothes: average(looks),
    beauty: average(design.looks.map(function (look) { return fits(MAKEUP[look.makeup.look].tags, theme) ? 1 : 0.4; })),
    runway: (fits(BACKDROPS[design.backdrop].tags, theme) ? 0.5 : 0.1) + (fits(FLOORS[design.floor].tags, theme) ? 0.25 : 0.05) + (fits(EFFECTS[design.effect].tags, theme) ? 0.25 : 0.05),
    music: theme.tracks.includes(design.music.track) ? 1 : 0.35
  };
  const total = result.clothes * 0.48 + result.beauty * 0.16 + result.runway * 0.2 + result.music * 0.16;
  result.stars = total >= 0.88 ? 5 : total >= 0.7 ? 4 : total >= 0.48 ? 3 : 2;
  return result;
}

/** @private The name of something in a list that would suit the theme. */
function suggestion(list, theme) {
  const good = Object.keys(list).filter(function (key) { return fits(list[key].tags, theme); });
  return good.length ? list[good[Math.floor(Math.random() * good.length)]].name.toLowerCase() : '';
}

/** @private The piece people will remember from a look. */
function star_piece(look) {
  const dress = look.dress;
  return (dress.color + ' ' + FABRICS[dress.fabric].name + ' ' + DRESSES[dress.item].name).toLowerCase();
}

/** Four short reviews, each about something the player actually chose. */
function write_reviews(design, theme, result) {
  const best = design.looks[result.looks.indexOf(Math.max.apply(null, result.looks))];
  const name = MODELS[best.model].name;
  const clothes = result.clothes >= 0.75
    ? name + ' in that ' + star_piece(best) + '. I put down my pen and just looked. This is exactly what ' + theme.name + ' asked for.'
    : result.clothes >= 0.5
      ? name + "'s " + star_piece(best) + ' was the look of the night. A few of the others drifted from the brief. More ' + suggestion(FABRICS, theme) + ', please.'
      : 'Lovely clothes, but I kept checking the invitation. Next time try a ' + suggestion(DRESSES, theme) + ' in the colors from the brief.';
  const made_up = MAKEUP[best.makeup.look].name.toLowerCase();
  const beauty = result.beauty >= 0.8
    ? 'The close-ups! That ' + made_up + ' makeup on ' + name + ' stopped the room. I want the whole look by Friday.'
    : fits(MAKEUP[best.makeup.look].tags, theme)
      ? name + "'s " + made_up + ' makeup was just right. I wish the others had matched her.'
      : 'Beautiful faces, but the makeup was dressed for another night. Try the ' + suggestion(MAKEUP, theme) + ' look next time.';
  const set = result.runway >= 0.9
    ? 'The curtain went up and the whole room said "oh". ' + BACKDROPS[design.backdrop].name + ' with ' + FLOORS[design.floor].name.toLowerCase() + ' underfoot: perfect.'
    : fits(BACKDROPS[design.backdrop].tags, theme)
      ? BACKDROPS[design.backdrop].name + ' set the scene beautifully. ' + (fits(FLOORS[design.floor].tags, theme) ? 'A little more in the air would finish it: ' + suggestion(EFFECTS, theme) + ', perhaps.' : 'The floor let it down a little. Try ' + suggestion(FLOORS, theme) + ' next time.')
      : 'I liked the set, but it belonged to a different party. Picture this one in front of ' + suggestion(BACKDROPS, theme) + '.';
  const entrance = { solo: 'Each model had the runway to herself', line: 'One look rolled straight into the next', group: 'They came down side by side' }[design.formation];
  const sound = result.music === 1
    ? entrance + ', every step on the beat of ' + TRACKS[design.music.track].name + '. My foot is still tapping.'
    : entrance + ', and it looked wonderful. The music pulled the other way, though. I kept wishing for ' + TRACKS[theme.tracks[0]].name + '.';
  return [
    { critic: 'Odette Vale', paper: 'Hem & Seam', text: clothes },
    { critic: 'Juno Park', paper: 'The Vanity', text: beauty },
    { critic: 'Barnaby Flint', paper: 'The Evening Runway', text: set },
    { critic: 'Coco Marsh', paper: 'Curtain Up Radio', text: sound }
  ];
}
