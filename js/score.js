/*
 * How the critics judge a show against its brief. Scores run from 0 to 1.
 * Nobody gets fewer than two stars: this is a kind audience.
 */

function fits(tags, theme) { return tags.some(function (tag) { return theme.tags.includes(tag); }); }

const average = function (list) { return list.length ? list.reduce(function (a, b) { return a + b; }, 0) / list.length : 0; };

/** @private The clothes she has on, as [slot, piece] pairs. */
function pieces_of(look) {
  return ['dress', 'top', 'bottom', 'jacket'].filter(function (s) { return look.wear[s] && !(look.wear.dress && (s === 'top' || s === 'bottom')); }).map(function (s) { return [s, look.wear[s]]; });
}

/** @private How well one look suits the theme. */
function score_look(look, theme) {
  const clothes = average(pieces_of(look).map(function (p) {
    const w = p[1];
    return (fits(SLOTS[p[0]].items[w.item].tags, theme) ? 0.35 : 0.1) + (fits(FABRICS[w.fabric].tags, theme) || fits(PATTERNS[w.pattern].tags, theme) ? 0.25 : 0.08) + (theme.colors.includes(w.color) ? 0.4 : 0.05);
  }));
  const extras = ['necklace', 'earrings', 'bracelet', 'belt', 'bag', 'glasses', 'hat'].filter(function (s) { return look.wear[s] && fits(SLOTS[s].items[look.wear[s].item].tags, theme); }).length;
  return Math.min(1, clothes * 0.88 + Math.min(3, extras) * 0.05);
}

/** Score a whole show. photos: what the player shot. */
function score_show(design, theme, photos) {
  const looks = design.looks.map(function (l) { return score_look(l, theme); });
  const r = {
    looks: looks,
    clothes: average(looks),
    beauty: average(design.looks.map(function (l) { return (fits(HAIR_TAGS[l.hair], theme) ? 0.4 : 0.12) + (fits(SHOES[l.wear.shoes.item].tags, theme) ? 0.25 : 0.08) + (l.makeup.look && fits(MAKEUP[l.makeup.look].tags, theme) ? 0.35 : 0.12); })),
    stage: (fits(BACKDROPS[design.backdrop].tags, theme) ? 0.4 : 0.08) + (fits(FLOORS[design.floor].tags, theme) ? 0.15 : 0.03) + (fits(PROPS[design.prop].tags, theme) ? 0.15 : 0.03) + (fits(EFFECTS[design.effect].tags, theme) ? 0.1 : 0.02) + (theme.tracks.includes(design.music.track) ? 0.2 : 0.05),
    photos: photos.reduce(function (a, p) { return a + p.score; }, 0) / PHOTOS
  };
  const total = r.clothes * 0.42 + r.beauty * 0.2 + r.stage * 0.18 + r.photos * 0.2;
  r.stars = total >= 0.84 ? 5 : total >= 0.66 ? 4 : total >= 0.45 ? 3 : 2;
  return r;
}

/** @private The name of something in a list that would suit the theme. */
function suggestion(list, theme) {
  const good = Object.keys(list).filter(function (k) { return fits(list[k].tags, theme); });
  return good.length ? list[good[Math.floor(Math.random() * good.length)]].name.toLowerCase() : '';
}

/** @private The piece people will remember from a look. */
function star_piece(look) {
  const p = pieces_of(look)[0][1], slot = pieces_of(look)[0][0];
  const cloth = p.pattern !== 'plain' ? PATTERNS[p.pattern].name : FABRICS[p.fabric].name;
  return (p.color + ' ' + cloth + ' ' + SLOTS[slot].items[p.item].name).toLowerCase();
}

/** Four short reviews, each about something the player actually chose. */
function write_reviews(design, theme, r, photos) {
  const best = design.looks[r.looks.indexOf(Math.max.apply(null, r.looks))];
  const name = MODELS[best.model].name;
  const clothes = r.clothes >= 0.8 ? 'The ' + star_piece(best) + ' on ' + name + '! I put down my pen and just looked. This is exactly what ' + theme.name + ' asked for.'
    : r.clothes >= 0.52 ? name + "'s " + star_piece(best) + ' was the look of the night. A few others drifted from the brief. More ' + suggestion(PATTERNS, theme) + ' ' + suggestion(FABRICS, theme) + ', please.'
    : 'Lovely clothes, but I kept checking the invitation. Next time try a ' + suggestion(DRESSES, theme) + ' in the colors from the brief.';
  const good_hair = fits(HAIR_TAGS[best.hair], theme), good_face = best.makeup.look && fits(MAKEUP[best.makeup.look].tags, theme);
  const styles = Object.keys(HAIR).filter(function (h) { return fits(HAIR_TAGS[h], theme); });
  const hair = HAIR[best.hair].name.toLowerCase();
  const beauty = good_hair && good_face ? 'Head to toe, ' + name + ' was finished. The ' + hair + ', the ' + MAKEUP[best.makeup.look].name.toLowerCase() + ' makeup, the ' + SHOES[best.wear.shoes.item].name.toLowerCase() + '. I want it all by Friday.'
    : good_hair ? name + "'s " + hair + ' was perfect. The makeup belonged to another night. Try the ' + suggestion(MAKEUP, theme) + ' look.'
    : 'Beautiful faces. For this theme I pictured different hair, though: ' + HAIR[styles[Math.floor(Math.random() * styles.length)]].name.toLowerCase() + ', perhaps.';
  const set = fits(BACKDROPS[design.backdrop].tags, theme)
    ? (r.stage >= 0.85 ? 'The lights came up on ' : 'I liked the ') + BACKDROPS[design.backdrop].name.toLowerCase() + (r.stage >= 0.85 ? ' and the whole room said "oh". Every detail belonged.' : ' behind them. ' + (theme.tracks.includes(design.music.track) ? 'A little more along the runway would finish it: ' + suggestion(PROPS, theme) + ', perhaps.' : 'The music pulled the other way. I kept wishing for ' + TRACKS[theme.tracks[0]].name + '.'))
    : 'A handsome set for a different party. Picture this one in front of ' + suggestion(BACKDROPS, theme) + '.';
  const caught = photos.filter(function (p) { return p.score === 1; }).length;
  const pictures = caught >= 5 ? caught + ' pictures, all caught right on the pose. We are running every one of them.'
    : caught >= 2 ? caught + ' of the pictures caught the pose perfectly. Wait for the flash of gold around the frame, then press.'
    : photos.length ? 'A few blurry strides, but I like the energy. Press the shutter while she holds her pose.' : 'Such a show, and nobody took a picture! Bring a camera next time.';
  return [{ critic: 'Odette Vale', paper: 'Hem & Seam', text: clothes }, { critic: 'Juno Park', paper: 'The Vanity', text: beauty }, { critic: 'Barnaby Flint', paper: 'The Evening Runway', text: set }, { critic: 'Coco Marsh', paper: 'Snap', text: pictures }];
}
