/* Siding, brick, wallpaper and carpet calculators: tools.homegardenlot.com
   Product sizes, coverage figures and allowances arrive in data-config from the page build. */
(function () {
  'use strict';
  var roots = document.querySelectorAll('[data-hgt-home]');
  if (!roots.length) return;

  function track(ev) {
    if (window.hgtGA4 && window.gtag) window.gtag('event', 'calc_result', ev);
    else if (window.dataLayer) window.dataLayer.push(Object.assign({ event: 'calc_result' }, ev));
  }
  function num(v) { var n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) && n >= 0 ? n : 0; }
  function fmt(n, d) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function money(n) { return '$' + fmt(n, n < 100 ? 2 : 0); }
  function up(x) { return Math.ceil(x - 1e-9); }
  function stat(cls, name, value, hint) {
    return '<div class="hgt-stat' + (cls ? ' ' + cls : '') + '"><span class="hgt-stat__label">' + name +
      '</span><span class="hgt-stat__value">' + value + '</span>' + (hint ? '<span class="hgt-stat__hint">' + hint + '</span>' : '') + '</div>';
  }

  // Each calculator returns { head, stats: [[cls, name, value, hint]], math: [..], ev } or null when inputs are empty.
  var CALC = {
    siding: function (f, cfg) {
      var L = num(f('len').value), W = num(f('wid').value), H = num(f('wallh').value);
      var walls = 2 * (L + W) * H;
      var gables = num(f('gables').value) * num(f('gw').value) * num(f('gr').value) / 2;
      var doors = num(f('doors').value), wins = num(f('windows').value), gar = num(f('garage').value);
      var open = doors * cfg.door.area + wins * cfg.window.area + gar * cfg.garage.area;
      var net = Math.max(0, walls + gables - open);
      if (!net) return null;
      var waste = num(f('waste').value) / 100, order = net * (1 + waste);
      var p = cfg.products[f('product').value], st = [], math = [];
      math.push('Walls: 2 × (' + L + ' + ' + W + ') × ' + H + ' ft = ' + fmt(walls) + ' sq ft.');
      if (gables) math.push('Gables: ' + f('gables').value + ' × ' + f('gw').value + ' × ' + f('gr').value + ' ÷ 2 = ' + fmt(gables) + ' sq ft.');
      if (open) math.push('Openings: ' + doors + ' doors × ' + cfg.door.area + ' + ' + wins + ' windows × ' + cfg.window.area + ' + ' + gar + ' garage doors × ' + cfg.garage.area + ' = ' + fmt(open) + ' sq ft.');
      math.push('Net siding area ' + fmt(net) + ' sq ft + ' + Math.round(waste * 100) + '% waste = ' + fmt(order) + ' sq ft (' + fmt(order / 100, 1) + ' squares).');
      var head, buyQty;
      if (p.box) {
        buyQty = up(order / p.box);
        head = buyQty + ' boxes of ' + p.name.toLowerCase();
        st.push(['hgt-stat--frost', 'Siding', fmt(order / 100, 1) + ' squares', fmt(order) + ' sq ft incl. ' + Math.round(waste * 100) + '% waste']);
        st.push(['', 'Boxes', String(buyQty), p.box + ' sq ft per box']);
        math.push('Boxes: ' + fmt(order) + ' ÷ ' + p.box + ' = ' + fmt(order / p.box, 2) + ' → ' + buyQty + '.');
      } else {
        var per = p.exposure / 12 * p.length;
        buyQty = up(order / per);
        head = fmt(buyQty) + ' ' + p.name.toLowerCase() + ' boards';
        st.push(['hgt-stat--frost', 'Boards', fmt(buyQty), p.length + ' ft long, ' + p.exposure + ' in exposure']);
        st.push(['', 'Area', fmt(order / 100, 1) + ' squares', fmt(order) + ' sq ft incl. waste']);
        math.push('Each board covers ' + p.exposure + ' in ÷ 12 × ' + p.length + ' ft = ' + fmt(per, 2) + ' sq ft, so ' + fmt(order) + ' ÷ ' + fmt(per, 2) + ' = ' + fmt(order / per, 1) + ' → ' + fmt(buyQty) + ' boards.');
      }
      var corners = num(f('corners').value), cornerPcs = corners * up(H / cfg.cornerLen);
      var starter = up(Math.max(0, 2 * (L + W) - gar * cfg.garage.width) / cfg.trimLen);
      var jft = doors * cfg.door.trim + wins * cfg.window.trim + gar * cfg.garage.trim + (gables ? num(f('gables').value) * 2 * Math.hypot(num(f('gw').value) / 2, num(f('gr').value)) : 0);
      var jpcs = up(jft * 1.1 / cfg.trimLen);
      var wrap = up((walls + gables) * 1.1 / cfg.wrapRoll);
      st.push(['', 'Outside corners', cornerPcs + ' pcs', corners + ' corners × ' + up(H / cfg.cornerLen) + ' (' + cfg.cornerLen + ' ft posts)']);
      st.push(['', 'Starter strip', starter + ' pcs', cfg.trimLen + ' ft lengths along the bottom']);
      st.push(['', p.box ? 'J-channel' : 'Trim around openings', jpcs + ' pcs', fmt(jft) + ' ft around openings' + (gables ? ' and gable rakes' : '') + ' + 10%']);
      st.push(['', 'House wrap', wrap + ' rolls', '9 × 150 ft rolls (' + cfg.wrapRoll + ' sq ft) + 10% overlap']);
      math.push('Corners: ' + corners + ' × ⌈' + H + ' ÷ ' + cfg.cornerLen + '⌉ = ' + cornerPcs + '. Starter: perimeter less garage doors ÷ ' + cfg.trimLen + ' ft = ' + starter + '. Trim: ' + fmt(jft) + ' ft × 1.1 ÷ ' + cfg.trimLen + ' = ' + jpcs + '.');
      var price = num(f('price').value);
      if (price) st.push(['hgt-stat--frost', 'Siding cost', money(order / 100 * price), money(price) + ' per square (100 sq ft), material only']);
      return { head: 'About ' + head, stats: st, math: math, ev: { calc: 'siding', sq: Math.round(order / 100) } };
    },

    brick: function (f, cfg) {
      var area = num(f('len').value) * num(f('height').value) - num(f('open').value);
      if (area <= 0) return null;
      var b = cfg.bricks[f('brick').value], j = num(f('joint').value);
      var face = (b.l + j) * (b.h + j) / 144, per = 1 / face, waste = num(f('waste').value) / 100;
      var bricks = area * per, order = up(bricks * (1 + waste));
      var mortarCuft = ((b.l + j) * (b.h + j) - b.l * b.h) * b.d / 1728 * bricks * (1 + cfg.mortarWaste);
      var perBag = num(f('perbag').value) || cfg.perBag;
      var bags = up(order / perBag), mcBags = up(mortarCuft / cfg.mcYield), sandTons = mcBags * cfg.sandCuftPerBag * cfg.sandLbCuft / 2000;
      var ties = up(area / cfg.tieArea);
      var st = [
        ['hgt-stat--frost', 'Bricks', fmt(order), fmt(per, 2) + ' per sq ft · ' + Math.round(waste * 100) + '% extra'],
        ['', 'Wall area', fmt(area) + ' sq ft', 'after openings'],
        ['', 'Mortar mix', bags + ' × 80 lb', 'at about ' + perBag + ' bricks per bag'],
        ['', 'Or site-mixed', mcBags + ' bags + ' + fmt(sandTons, 1) + ' t sand', 'masonry cement (70 lb) and mason sand'],
        ['', 'Brick ties', fmt(ties), 'veneer: 1 per ' + cfg.tieArea + ' sq ft (IRC R703.8.4)'],
        ['', 'Mortar volume', fmt(mortarCuft, 1) + ' cu ft', 'joint geometry + ' + Math.round(cfg.mortarWaste * 100) + '%'],
      ];
      var price = num(f('price').value);
      if (price) st.push(['hgt-stat--frost', 'Brick cost', money(order * price), money(price) + ' per brick']);
      var math = [
        'Wall: ' + f('len').value + ' × ' + f('height').value + ' ft − ' + num(f('open').value) + ' sq ft of openings = ' + fmt(area) + ' sq ft.',
        'Face with joint: (' + b.l + ' + ' + j + ') × (' + b.h + ' + ' + j + ') ÷ 144 = ' + fmt(face, 4) + ' sq ft, so ' + fmt(per, 2) + ' bricks per sq ft.',
        fmt(area) + ' × ' + fmt(per, 2) + ' = ' + fmt(bricks) + ' bricks + ' + Math.round(waste * 100) + '% = ' + fmt(order) + '.',
        'Mortar bags: ' + fmt(order) + ' ÷ ' + perBag + ' = ' + bags + '. Ties: ' + fmt(area) + ' ÷ ' + cfg.tieArea + ' = ' + ties + '.',
        'Site-mixed: ' + fmt(mortarCuft, 1) + ' cu ft of mortar ÷ ' + cfg.mcYield + ' cu ft per bag of masonry cement (1 : 3 with sand) = ' + mcBags + ' bags.',
      ];
      return { head: fmt(order) + ' ' + b.name.toLowerCase().replace(/ \(.*$/, '') + ' bricks', stats: st, math: math, ev: { calc: 'brick', n: order } };
    },

    wallpaper: function (f, cfg) {
      var per = num(f('perim').value) || 2 * (num(f('len').value) + num(f('wid').value));
      var H = num(f('wallh').value);
      if (!per || !H) return null;
      var roll = cfg.rolls[f('roll').value], rw = roll.w, rl = roll.l;
      if (f('roll').value === 'custom') { rw = num(f('cw').value); rl = num(f('cl').value); }
      if (!rw || !rl) return null;
      var rep = num(f('repeat').value), match = f('match').value;
      var raw = H * 12 + cfg.trim;
      // Strip length rounds up to whole repeats; a half-drop costs half a repeat more on average.
      var strip = rep ? Math.ceil(raw / rep) * rep + (match === 'drop' ? rep / 2 : 0) : raw;
      var stripsPerRoll = Math.floor(rl * 12 / strip);
      if (!stripsPerRoll) return { head: 'This roll is shorter than one strip', stats: [['', 'Strip length', fmt(strip / 12, 2) + ' ft', 'longer than the ' + rl + ' ft roll']], math: [], ev: { calc: 'wallpaper', rolls: 0 } };
      var doors = num(f('doors').value), wins = num(f('windows').value);
      var deduct = doors * cfg.doorDeduct + wins * cfg.windowDeduct;
      var width = Math.max(0, per - deduct), strips = up(width * 12 / rw);
      var rolls = up(strips / stripsPerRoll), spare = f('spare').checked ? 1 : 0;
      var area = width * H, waste = rolls * rw * rl / 12 - area;
      var st = [
        ['hgt-stat--frost', 'Rolls', String(rolls + spare), (spare ? rolls + ' + 1 spare from the same batch' : 'no spare')],
        ['', 'Strips', String(strips), fmt(strip, 1) + ' in each (' + fmt(strip / 12, 2) + ' ft)'],
        ['', 'Strips per roll', String(stripsPerRoll), rw + ' in × ' + rl + ' ft roll'],
        ['', 'Wall area papered', fmt(area) + ' sq ft', fmt(width, 1) + ' ft of wall × ' + H + ' ft'],
        ['', 'Offcut waste', Math.round(Math.max(0, waste) / Math.max(1, rolls * rw * rl / 12) * 100) + '%', 'roll ends and pattern matching'],
      ];
      if (f('paste').checked) st.push(['', 'Adhesive', up(area * 1.1 / cfg.pasteCover) + ' gal', 'premixed paste, about ' + cfg.pasteCover + ' sq ft per gallon']);
      var price = num(f('price').value);
      if (price) st.push(['hgt-stat--frost', 'Cost', money((rolls + spare) * price), money(price) + ' per roll']);
      var math = [
        'Wall width: ' + fmt(per, 1) + ' ft perimeter − ' + doors + ' doors × ' + cfg.doorDeduct + ' ft − ' + wins + ' windows × ' + cfg.windowDeduct + ' ft = ' + fmt(width, 1) + ' ft.',
        'Strips: ' + fmt(width, 1) + ' ft × 12 ÷ ' + rw + ' in = ' + fmt(width * 12 / rw, 2) + ' → ' + strips + '.',
        'Strip length: ' + H + ' ft + ' + cfg.trim + ' in trim = ' + fmt(raw) + ' in' + (rep ? ', rounded up to whole ' + rep + ' in repeats' + (match === 'drop' ? ' plus half a repeat for the half-drop' : '') + ' = ' + fmt(strip, 1) + ' in' : '') + '.',
        'Strips per roll: ' + rl + ' ft × 12 ÷ ' + fmt(strip, 1) + ' = ' + fmt(rl * 12 / strip, 2) + ' → ' + stripsPerRoll + '. Rolls: ' + strips + ' ÷ ' + stripsPerRoll + ' → ' + rolls + '.',
      ];
      return { head: (rolls + spare) + ' rolls of wallpaper', stats: st, math: math, ev: { calc: 'wallpaper', rolls: rolls } };
    },

    carpet: function (f, cfg, root) {
      var rw = num(f('rollw').value) || 12, trim = cfg.trim / 12;
      var rows = root.querySelectorAll('[data-room]'), lin = 0, area = 0, perim = 0, seams = 0, math = [];
      for (var i = 0; i < rows.length; i++) {
        var a = num(rows[i].querySelector('[name="l"]').value), b = num(rows[i].querySelector('[name="w"]').value);
        if (!a || !b) continue;
        // Try both directions; strips run the length of whichever uses less carpet.
        var o1 = { n: up(b / rw), run: a }, o2 = { n: up(a / rw), run: b };
        var best = (o1.n * (o1.run + trim) <= o2.n * (o2.run + trim)) ? o1 : o2;
        var len = best.n * (best.run + trim);
        lin += len; area += a * b; perim += 2 * (a + b); seams += best.n - 1;
        math.push('Room ' + (i + 1) + ': ' + a + ' × ' + b + ' ft → ' + best.n + ' strip' + (best.n > 1 ? 's' : '') + ' of ' + rw + ' ft × ' + fmt(best.run + trim, 2) + ' ft = ' + fmt(len, 2) + ' linear ft.');
      }
      var steps = num(f('steps').value), stepw = num(f('stepw').value);
      var stairSq = steps * (stepw + trim) * cfg.stepDepth / 12;
      if (!area && !stairSq) return null;
      var order = lin * rw + stairSq, sqyd = order / 9;
      var pad = area * (1 + cfg.padWaste) + stairSq * 0.8;
      var doors = num(f('doors').value), tack = up(Math.max(0, perim - doors * 3) / cfg.tackLen);
      var st = [
        ['hgt-stat--frost', 'Carpet to order', fmt(sqyd, 1) + ' sq yd', fmt(order) + ' sq ft off a ' + rw + ' ft roll'],
        ['', 'Room area', fmt(area) + ' sq ft', 'waste ' + (area ? Math.round((order - stairSq) / area * 100 - 100) : 0) + '% from roll width and trim'],
        ['', 'Linear feet', fmt(lin, 1) + ' ft', seams + ' seam' + (seams === 1 ? '' : 's')],
        ['', 'Pad', fmt(pad / 9, 1) + ' sq yd', 'room area + ' + Math.round(cfg.padWaste * 100) + '%' + (stairSq ? ', plus stairs' : '')],
        ['', 'Tack strip', tack + ' pcs', cfg.tackLen + ' ft strips; ' + doors + ' doorway' + (doors === 1 ? '' : 's') + ' left open'],
        ['', 'Transitions', String(doors), 'one per doorway to another floor'],
      ];
      if (stairSq) { st.splice(1, 0, ['', 'Stairs', fmt(stairSq) + ' sq ft', steps + ' steps × ' + stepw + ' ft wide (tread, riser and nosing)']); math.push('Stairs: ' + steps + ' × (' + stepw + ' ft + trim) × ' + cfg.stepDepth + ' in ÷ 12 = ' + fmt(stairSq) + ' sq ft.'); }
      var pc = num(f('pCarpet').value), pp = num(f('pPad').value), pi = num(f('pInstall').value);
      if (pc || pp || pi) {
        var cost = order * pc + pad * pp + order * pi;
        st.push(['hgt-stat--frost', 'Estimated cost', money(cost), money(pc) + ' carpet + ' + money(pp) + ' pad + ' + money(pi) + ' install per sq ft']);
      }
      math.push('Order: ' + fmt(lin, 2) + ' linear ft × ' + rw + ' ft' + (stairSq ? ' + ' + fmt(stairSq) + ' sq ft of stairs' : '') + ' = ' + fmt(order) + ' sq ft ÷ 9 = ' + fmt(sqyd, 1) + ' sq yd.');
      return { head: fmt(sqyd, 1) + ' square yards of carpet', stats: st, math: math, ev: { calc: 'carpet', sqyd: Math.round(sqyd) } };
    },
  };

  function setup(root, cfg) {
    var kind = root.getAttribute('data-hgt-home');
    var form = root.querySelector('form'), out = root.querySelector('[data-out]');
    var f = function (n) { return form.elements[n] || { value: '' }; };
    var embed = root.hasAttribute('data-embed');
    var box = root.querySelector('[data-rows]');

    function addRoom(l, w) {
      var n = box.children.length + 1;
      var d = document.createElement('div');
      d.className = 'hgt-calc__grid';
      d.setAttribute('data-room', '');
      d.innerHTML = '<label class="hgt-calc__field"><span>Room ' + n + ' length (ft)</span><input type="number" inputmode="decimal" min="0" step="0.25" name="l" value="' + (l || '') + '"></label>' +
        '<label class="hgt-calc__field"><span>Room ' + n + ' width (ft)</span><input type="number" inputmode="decimal" min="0" step="0.25" name="w" value="' + (w || '') + '"></label>';
      box.appendChild(d);
    }

    function calc() {
      var r = CALC[kind](f, cfg, root);
      if (!r) { out.hidden = true; return; }
      var s = r.stats.map(function (x) { return stat(x[0], x[1], x[2], x[3]); }).join('');
      var html = '<h2 class="hgt-frost__head">' + r.head + '</h2><div class="hgt-frost__stats">' + s + '</div>';
      if (r.math.length) html += '<details class="hgt-calc__math"' + (embed ? '' : ' open') + '><summary>Show the math</summary><ul>' + r.math.map(function (m) { return '<li>' + m + '</li>'; }).join('') + '</ul></details>';
      if (!embed) html += '<div class="hgt-frost__actions"><button class="hgt-btn hgt-btn--ghost" type="button" data-share>Copy link to this result</button><button class="hgt-btn hgt-btn--ghost" type="button" data-print>Print shopping list</button></div>';
      out.innerHTML = html;
      out.hidden = false;
      if (history.replaceState && window.self === window.top) {
        var keys = [], seen = {};
        Array.prototype.forEach.call(form.elements, function (e) { if (e.name && !seen[e.name] && e.name !== 'l' && e.name !== 'w') { seen[e.name] = 1; keys.push(e.name); } });
        var q = keys.map(function (k) { var e = form.elements[k]; return k + '=' + encodeURIComponent(e.type === 'checkbox' ? (e.checked ? 1 : 0) : e.value); });
        if (box) q.push('rooms=' + Array.prototype.map.call(box.children, function (d) { return d.querySelector('[name="l"]').value + 'x' + d.querySelector('[name="w"]').value; }).join(','));
        history.replaceState(null, '', '#' + q.join('&'));
      }
      track(r.ev);
    }

    var rooms = null;
    location.hash.replace(/^#/, '').split('&').forEach(function (kv) {
      var p = kv.split('='), k = decodeURIComponent(p[0] || ''), v = decodeURIComponent(p[1] || '');
      if (k === 'rooms') { rooms = v; return; }
      var e = k && form.elements[k];
      if (!e || (!e.options && e.length)) return;
      if (e.type === 'checkbox') e.checked = v === '1'; else e.value = v;
    });
    if (box) {
      if (rooms) rooms.split(',').forEach(function (r) { var x = r.split('x'); addRoom(x[0], x[1]); });
      else (cfg.firstRooms || [[12, 14]]).forEach(function (r) { addRoom(r[0], r[1]); });
    }
    function toggles() {
      var custom = form.elements.roll && form.elements.roll.value === 'custom';
      Array.prototype.forEach.call(root.querySelectorAll('[data-custom]'), function (el) { el.hidden = !custom; });
    }
    toggles();
    var timer;
    form.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(calc, 150); });
    form.addEventListener('change', function () { toggles(); calc(); });
    form.addEventListener('submit', function (e) { e.preventDefault(); calc(); });
    root.addEventListener('click', function (e) {
      if (e.target.closest('[data-add]')) { addRoom(); return; }
      if (e.target.closest('[data-print]')) { window.print(); return; }
      var share = e.target.closest('[data-share]');
      if (share && navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { share.textContent = 'Link copied'; setTimeout(function () { share.textContent = 'Copy link to this result'; }, 2000); });
    });
    calc();
  }

  for (var i = 0; i < roots.length; i++) setup(roots[i], JSON.parse(roots[i].getAttribute('data-config')));
})();
