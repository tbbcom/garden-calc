/* Baseboard/trim, stud and interior paint calculators: homegardenlot.com
   Trim types and framing rules arrive in data-config from the page build. */
(function () {
  'use strict';
  var roots = document.querySelectorAll('[data-hgt-fin]');
  if (!roots.length) return;

  function track(ev) {
    if (window.hgtGA4 && window.gtag) window.gtag('event', 'calc_result', ev);
    else if (window.dataLayer) window.dataLayer.push(Object.assign({ event: 'calc_result' }, ev));
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v) { var n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) && n >= 0 ? n : 0; }
  function fmt(n, d) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function money(n) { return '$' + fmt(n, n < 100 ? 2 : 0); }
  function stat(cls, name, value, hint) {
    return '<div class="hgt-stat' + (cls ? ' ' + cls : '') + '"><span class="hgt-stat__label">' + name +
      '</span><span class="hgt-stat__value">' + value + '</span>' + (hint ? '<span class="hgt-stat__hint">' + hint + '</span>' : '') + '</div>';
  }
  function readHash() {
    var o = {};
    location.hash.replace(/^#/, '').split('&').forEach(function (p) { var kv = p.split('='); if (kv[0]) o[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); });
    return o;
  }

  var KINDS = {
    trim: { dims: ['Length (ft)', 'Width (ft)'], label: 'Room', step: ['0.5', '0.5'] },
    studs: { dims: ['Length (ft)', 'Doors + windows'], label: 'Wall', step: ['0.5', '1'], optional: [1] },
    paint: { dims: ['Length (ft)', 'Width (ft)'], label: 'Room', step: ['0.5', '0.5'] },
  };
  // Whole 5-gallon pails plus single gallons, preferring a pail once 4+ gallons would be left over.
  function cans(gal) {
    var g = Math.ceil(gal - 1e-9), pails = Math.floor(g / 5), rest = g - pails * 5;
    if (rest >= 4) { pails++; rest = 0; }
    return { pails: pails, gallons: rest, total: pails * 5 + rest };
  }
  // Gallons to buy, with a quart in place of a whole gallon when only a little is left over.
  function buyText(gal) {
    var whole = Math.floor(gal + 1e-9), rem = gal - whole;
    if (rem > 1e-9 && rem <= 0.25 && whole > 0 && whole < 5) return { text: whole + ' gal + 1 qt', cost: whole + 0.35 };
    var c = cans(gal), parts = [];
    if (c.pails) parts.push(c.pails + ' × 5 gal');
    if (c.gallons) parts.push(c.gallons + ' gal');
    return { text: parts.join(' + ') || '0', cost: c.total };
  }

  function setup(root, cfg) {
    var kind = root.getAttribute('data-hgt-fin'), K = KINDS[kind];
    var form = root.querySelector('form'), out = root.querySelector('[data-out]'), rows = root.querySelector('[data-rows]');
    var f = function (n) { return form.elements[n]; };
    var embed = root.hasAttribute('data-embed');

    function rowHtml(i, vals) {
      return '<div class="hgt-calc__row" data-row>' + K.dims.map(function (d, k) {
        return '<label><span>' + (k === 0 ? K.label + ' ' + (i + 1) + ' ' + d.toLowerCase() : d) + '</span><input type="number" inputmode="decimal" min="0" step="' + K.step[k] + '" data-d="' + k + '" value="' + esc(vals[k] === undefined ? '' : vals[k]) + '"></label>';
      }).join('') + '<button type="button" class="hgt-calc__del" data-del aria-label="Remove ' + K.label.toLowerCase() + ' ' + (i + 1) + '">×</button></div>';
    }
    function readRows() {
      var list = [];
      Array.prototype.forEach.call(rows.querySelectorAll('[data-row]'), function (r) {
        var v = Array.prototype.map.call(r.querySelectorAll('[data-d]'), function (i) { return num(i.value); });
        if (v.every(function (x, k) { return x || (K.optional || []).indexOf(k) >= 0; })) list.push(v);
      });
      return list;
    }

    function calc() {
      var html = '', s = '', math = [], cost = 0, ev = { calc: kind }, list = readRows();
      if (!list.length) { out.hidden = true; return; }

      if (kind === 'trim') {
        var t = cfg.types[f('type').value], plen = num(f('plen').value), waste = num(f('waste').value) / 100;
        var per = list.reduce(function (a, r) { return a + 2 * (r[0] + r[1]); }, 0);
        var doors = t.doors ? num(f('doors').value) * num(f('doorw').value) : 0;
        var lf = Math.max(0, per - doors + num(f('extra').value));
        var buy = Math.ceil(lf * (1 + waste) - 1e-9), pieces = Math.ceil(buy / plen - 1e-9);
        cost = buy * num(f('pFt').value);
        html += '<h2 class="hgt-frost__head">You need about ' + fmt(buy) + ' linear feet of ' + esc(t.name.toLowerCase()) + '</h2>';
        s += stat('hgt-stat--frost', 'Pieces', fmt(pieces), plen + ' ft lengths · ' + fmt(pieces * plen) + ' ft total');
        s += stat('', 'Linear feet', fmt(buy), fmt(lf) + ' ft + ' + Math.round(waste * 100) + '% for cuts');
        s += stat('', 'Nails', fmt(Math.ceil(lf * cfg.nailsPerFt)), 'Finish or brad nails, ~2 per stud');
        if (cost) s += stat('hgt-stat--frost', 'Estimated cost', money(cost), 'Edit the price below');
        math.push('<li>Perimeter: ' + list.map(function (r) { return '2 × (' + r[0] + ' + ' + r[1] + ')'; }).join(' + ') + ' = ' + fmt(per, 1) + ' ft.</li>');
        math.push(t.doors ? '<li>Doorways: ' + num(f('doors').value) + ' × ' + num(f('doorw').value) + ' ft = ' + fmt(doors, 1) + ' ft removed.</li>' : '<li>Crown molding runs over doorways, so nothing is removed.</li>');
        math.push('<li>' + fmt(lf, 1) + ' ft × ' + (1 + waste).toFixed(2) + ' = ' + buy + ' ft ÷ ' + plen + ' ft pieces = ' + pieces + ' pieces.</li>');
        ev.feet = buy;
      }

      if (kind === 'studs') {
        var oc = num(f('oc').value), corners = num(f('corners').value), w2 = num(f('waste').value) / 100, pl = num(f('plen').value);
        var base = 0, open = 0, plateLf = 0;
        list.forEach(function (r) {
          var n = Math.floor(r[0] * 12 / oc + 1e-9) + 1;
          base += n; open += r[1]; plateLf += r[0] * cfg.plates;
          math.push('<li>Wall ' + r[0] + ' ft: ' + r[0] + ' × 12 ÷ ' + oc + ' = ' + fmt(r[0] * 12 / oc, 2) + ', rounded down + 1 = ' + n + ' studs' + (r[1] ? '; ' + r[1] + ' opening' + (r[1] > 1 ? 's' : '') : '') + '.</li>');
        });
        var raw = base + open * cfg.perOpening + corners * cfg.perCorner, studs = Math.ceil(raw * (1 + w2) - 1e-9);
        var plates = Math.ceil(plateLf * (1 + w2) / pl - 1e-9);
        cost = studs * num(f('pStud').value) + plates * num(f('pPlate').value);
        html += '<h2 class="hgt-frost__head">You need about ' + fmt(studs) + ' studs and ' + fmt(plates) + ' plate boards</h2>';
        s += stat('hgt-stat--frost', 'Studs', fmt(studs), cfg.heights[f('height').value].name.replace(/^.*\(/, '').replace(')', '') + ' · ' + oc + ' in on center');
        s += stat('', 'Plates', fmt(plates) + ' × ' + pl + ' ft', fmt(plateLf) + ' linear ft: 1 bottom + 2 top');
        s += stat('', 'Board feet (2×4)', fmt((studs * num(f('height').value) + plates * pl) * 8 / 12), 'Studs and plates together');
        if (cost) s += stat('hgt-stat--frost', 'Estimated lumber', money(cost), 'Edit prices below');
        math.push('<li>Openings and corners: ' + open + ' × ' + cfg.perOpening + ' + ' + corners + ' × ' + cfg.perCorner + ' = ' + (open * cfg.perOpening + corners * cfg.perCorner) + ' extra studs. Total ' + raw + ' × ' + (1 + w2).toFixed(2) + ' = ' + studs + '.</li>');
        math.push('<li>Plates: ' + fmt(plateLf) + ' ft × ' + (1 + w2).toFixed(2) + ' ÷ ' + pl + ' ft = ' + plates + ' boards. Use pressure-treated lumber for a bottom plate on concrete.</li>');
        ev.studs = studs;
      }

      if (kind === 'paint') {
        var hgt = num(f('height').value), coats = num(f('coats').value) || 1, sf = cfg.surfaces[f('surface').value];
        var nd = num(f('doors').value), nw = num(f('windows').value);
        var gross = list.reduce(function (a, r) { return a + 2 * (r[0] + r[1]) * hgt; }, 0);
        var floor = list.reduce(function (a, r) { return a + r[0] * r[1]; }, 0);
        var openA = nd * cfg.door + nw * cfg.window, wall = Math.max(0, gross - openA);
        var wGal = wall * coats / sf.cover, wBuy = buyText(wGal);
        cost = wBuy.cost * num(f('pGal').value);
        html += '<h2 class="hgt-frost__head">You need about ' + fmt(wGal, 1) + ' gallons of wall paint: buy ' + wBuy.text + '</h2>';
        s += stat('hgt-stat--frost', 'Wall paint', wBuy.text, fmt(wGal, 1) + ' gal for ' + coats + ' coat' + (coats > 1 ? 's' : ''));
        s += stat('', 'Wall area', fmt(wall) + ' sq ft', fmt(gross) + ' − ' + fmt(openA) + ' sq ft doors/windows');
        math.push('<li>Walls: ' + list.map(function (r) { return '2 × (' + r[0] + ' + ' + r[1] + ') × ' + hgt; }).join(' + ') + ' = ' + fmt(gross) + ' sq ft.</li>');
        math.push('<li>Openings: ' + nd + ' × ' + cfg.door + ' + ' + nw + ' × ' + cfg.window + ' = ' + fmt(openA) + ' sq ft, leaving ' + fmt(wall) + ' sq ft.</li>');
        math.push('<li>' + fmt(wall) + ' sq ft × ' + coats + ' coats ÷ ' + sf.cover + ' sq ft per gallon = ' + fmt(wGal, 2) + ' gal.</li>');
        if (f('ceiling').checked) {
          var cGal = floor * coats / cfg.ceilCover, cBuy = buyText(cGal);
          cost += cBuy.cost * num(f('pCeil').value);
          s += stat('', 'Ceiling paint', cBuy.text, fmt(floor) + ' sq ft · ' + fmt(cGal, 1) + ' gal');
          math.push('<li>Ceiling: ' + fmt(floor) + ' sq ft × ' + coats + ' ÷ ' + cfg.ceilCover + ' = ' + fmt(cGal, 2) + ' gal of flat ceiling paint.</li>');
        }
        if (f('primer').checked) {
          var pA = wall + (f('ceiling').checked ? floor : 0), pGal = pA / cfg.primerCover, pBuy = buyText(pGal);
          cost += pBuy.cost * num(f('pPrime').value);
          s += stat('', 'Primer', pBuy.text, '1 coat · ' + fmt(pGal, 1) + ' gal');
          math.push('<li>Primer: ' + fmt(pA) + ' sq ft ÷ ' + cfg.primerCover + ' = ' + fmt(pGal, 2) + ' gal, one coat.</li>');
        }
        if (f('trim').checked) {
          var tq = Math.max(1, Math.ceil(wGal * cfg.trimShare * 4 - 1e-9));
          cost += tq * num(f('pQt').value);
          s += stat('', 'Trim paint', tq >= 4 ? fmt(Math.ceil(tq / 4 - 1e-9)) + ' gal' : tq + ' qt', 'Semi-gloss for doors, casing, baseboard');
          math.push('<li>Trim: about ' + Math.round(cfg.trimShare * 100) + '% of the wall paint = ' + tq + ' quart' + (tq > 1 ? 's' : '') + '.</li>');
        }
        if (cost) s += stat('hgt-stat--frost', 'Estimated cost', money(cost), 'Edit prices below');
        ev.gallons = Math.ceil(wGal - 1e-9);
      }

      html += '<div class="hgt-frost__stats">' + s + '</div>';
      html += '<details class="hgt-calc__math"' + (embed ? '' : ' open') + '><summary>Show the math</summary><ul>' + math.join('') + '</ul></details>';
      if (!embed) html += '<div class="hgt-frost__actions"><button class="hgt-btn" type="button" data-print>Print shopping list</button><button class="hgt-btn hgt-btn--ghost" type="button" data-share>Copy link to this result</button></div>';
      out.innerHTML = html;
      out.hidden = false;
      if (history.replaceState && window.self === window.top) {
        var st = Array.prototype.map.call(form.elements, function (e) { return e.name; }).filter(function (k) { return k && !/^p[A-Z]/.test(k); });
        history.replaceState(null, '', '#rows=' + encodeURIComponent(list.map(function (r) { return r.join('x'); }).join(',')) + '&' +
          st.map(function (k) { var e = f(k); return k + '=' + encodeURIComponent(e.type === 'checkbox' ? (e.checked ? 1 : 0) : e.value); }).join('&'));
      }
      track(ev);
    }

    function relabel() {
      Array.prototype.forEach.call(rows.querySelectorAll('[data-row]'), function (r, i) { r.querySelector('label span').textContent = K.label + ' ' + (i + 1) + ' ' + K.dims[0].toLowerCase(); });
    }

    var h = readHash();
    Array.prototype.forEach.call(form.elements, function (e) {
      if (!e.name || h[e.name] === undefined) return;
      if (e.type === 'checkbox') e.checked = h[e.name] === '1'; else e.value = h[e.name];
    });
    var start = (h.rows || '').split(',').map(function (r) { return r.split('x'); }).filter(function (r) { return r.length === K.dims.length && num(r[0]); });
    if (!start.length) start = cfg.defaultRows || [cfg.defaultRow];
    rows.innerHTML = start.map(function (r, i) { return rowHtml(i, r); }).join('');
    root.querySelector('[data-add]').addEventListener('click', function () {
      rows.insertAdjacentHTML('beforeend', rowHtml(rows.querySelectorAll('[data-row]').length, []));
      rows.lastElementChild.querySelector('input').focus();
    });
    var timer;
    form.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(calc, 150); });
    form.addEventListener('change', calc);
    form.addEventListener('submit', function (e) { e.preventDefault(); calc(); });
    root.addEventListener('click', function (e) {
      var del = e.target.closest('[data-del]');
      if (del && rows.querySelectorAll('[data-row]').length > 1) { del.closest('[data-row]').remove(); relabel(); calc(); }
      if (e.target.closest('[data-print]')) window.print();
      var share = e.target.closest('[data-share]');
      if (share && navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { share.textContent = 'Link copied'; setTimeout(function () { share.textContent = 'Copy link to this result'; }, 2000); });
    });
    calc();
  }

  for (var i = 0; i < roots.length; i++) setup(roots[i], JSON.parse(roots[i].getAttribute('data-config')));
})();
