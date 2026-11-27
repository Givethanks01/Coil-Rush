/* MotoMart — Sell wizard (VIN/plate auto-fill, guided photos), seller dashboard, boosts. */
(function () {
  var ui = MM.ui, icon = ui.icon, esc = ui.esc, t = MM.t;
  var S = function () { return MM.store.state; };

  var CAR_SHOTS = [
    ['front', 'Front ¾ view', true, 'Stand at the front corner so we see the front and one side.'],
    ['back', 'Back view', true, 'Show the rear lights and plate area.'],
    ['left', 'Left side', false, 'Full side profile, wheels visible.'],
    ['right', 'Right side', false, 'Full side profile from the other side.'],
    ['interior', 'Interior (front seats)', true, 'Open the driver door; show seats and steering.'],
    ['dash', 'Dashboard & odometer', true, 'Engine on, so mileage and warning lights are visible.'],
    ['engine', 'Engine bay', false, 'Bonnet open, daylight.'],
    ['tyres', 'Tyres', false, 'Close-up of one tyre showing tread.']
  ];
  var PART_SHOTS = [
    ['main', 'Main photo', true, 'Plain background, whole part visible.'],
    ['label', 'Part number / label', true, 'Close-up so buyers can match the part number.'],
    ['angle', 'Another angle', false, 'Side or back of the part.'],
    ['box', 'In packaging', false, 'If new, show the box or brand label.']
  ];

  /* Phone OTP verification (demo code 123456) */
  MM.verifyPhone = function (cb) {
    var u = S().user;
    ui.modal({
      title: 'Verify your phone',
      body: '<p class="muted">Buyers trust verified sellers. We\'ll text you a 6-digit code.</p>' +
        '<label class="fld"><span>Phone number</span><div class="phone-in"><span>+234</span><input id="vp" inputmode="tel" placeholder="803 123 4567" value="' + esc((u.phone || '').replace(/^0/, '')) + '"></div></label>' +
        '<div id="otp-wrap" hidden><label class="fld"><span>Enter code</span><input id="otp" inputmode="numeric" maxlength="6" class="mono otp" placeholder="••••••"></label><p class="muted sm">Demo code: <b class="mono">123456</b></p></div>',
      foot: '<button class="btn" id="vp-go">Send code</button>',
      onOpen: function (w) {
        var step = 1, btn = w.querySelector('#vp-go');
        btn.onclick = function () {
          var ph = w.querySelector('#vp').value.replace(/\D/g, '');
          if (step === 1) {
            if (ph.length < 10) { ui.toast('Enter a valid Nigerian number', 'error'); return; }
            w.querySelector('#otp-wrap').hidden = false; btn.textContent = 'Verify'; step = 2; w.querySelector('#otp').focus();
            ui.toast('Code sent by SMS');
          } else {
            if (w.querySelector('#otp').value !== '123456') { ui.toast('Wrong code. Use 123456 in the demo.', 'error'); return; }
            u.phone = '0' + ph.slice(-10); u.verified.phone = true; S().sellers.ME.verified = u.verified;
            MM.store.save(); ui.close(); ui.toast('Phone verified'); if (cb) cb();
          }
        };
      }
    });
  };

  /* ---------------- SELL WIZARD ---------------- */
  var draft = null;
  function newDraft(type) {
    var u = S().user;
    return {
      type: type, step: 2, photos: {}, state: u.state, lga: u.lga, area: u.area,
      negotiable: true, pickup: true, dispatch: type !== 'car', safePay: true, boost: 'none',
      condition: type === 'car' ? 'foreign_used' : 'new', compat: [], universal: type === 'accessory',
      transmission: 'Automatic', fuel: 'Petrol', dutyPaid: true, registered: false, accidentFree: true
    };
  }

  MM.route('/sell', function (view, _, q) {
    if (q.new) draft = null;
    if (!draft) {
      view.innerHTML = '<div class="page narrow sell">' +
        '<h1 class="page-h">' + t('post_ad') + '</h1><p class="muted">Free to post. Most ads go live in under 10 minutes.</p>' +
        '<div class="sell-types">' +
        '<button data-type="car" class="sell-type"><span class="st-img" style="background-image:url(' + MM.CAT.photo('toyotaSedan', 0, 500) + ')"></span><b>' + t('cars') + '</b><small>Auto-fill from VIN or plate number</small></button>' +
        '<button data-type="part" class="sell-type"><span class="st-img" style="background-image:url(' + MM.CAT.photo('engine', 0, 500) + ')"></span><b>' + t('parts') + '</b><small>Add which cars it fits</small></button>' +
        '<button data-type="accessory" class="sell-type"><span class="st-img" style="background-image:url(' + MM.CAT.photo('tyres', 0, 500) + ')"></span><b>' + t('accessories') + '</b><small>Tyres, batteries, audio, trackers…</small></button>' +
        '</div><div class="tips box">' + icon('info') + '<div><b>Sell faster on MotoMart</b><ul><li>Ads with 6+ photos get 4× more chats</li><li>Turn on Safe Pay. Buyers trust it and pay faster.</li><li>Verify your NIN to get the blue badge</li></ul></div></div></div>';
      view.querySelectorAll('[data-type]').forEach(function (b) { b.onclick = function () { draft = newDraft(b.getAttribute('data-type')); MM.go('#/sell'); }; });
      return;
    }
    drawWizard(view);
  });

  function quality(d) {
    var shots = d.type === 'car' ? CAR_SHOTS : PART_SHOTS;
    var got = shots.filter(function (s) { return d.photos[s[0]]; }).length;
    var score = Math.round(got / shots.length * 45);
    if (d.price) score += 15;
    if ((d.description || '').length > 60) score += 15;
    if (d.type === 'car' ? d.vin : (d.compat.length || d.universal || d.tyreSize)) score += 15;
    if (d.safePay) score += 10;
    return Math.min(100, score);
  }

  function drawWizard(view) {
    var d = draft;
    var steps = ['Type', 'Details', 'Photos', 'Price & location', 'Publish'];
    var q = quality(d);
    view.innerHTML = '<div class="page narrow sell">' +
      '<div class="wiz-top"><button class="icon-btn" id="wz-back" aria-label="Back">' + icon('back') + '</button><div class="wiz-steps">' + steps.map(function (s, i) {
        return '<span class="' + (i + 1 < d.step ? 'done' : i + 1 === d.step ? 'cur' : '') + '"><i>' + (i + 1 < d.step ? icon('check') : i + 1) + '</i><small>' + s + '</small></span>';
      }).join('') + '</div></div>' +
      '<div class="quality"><div class="q-bar"><i style="width:' + q + '%"></i></div><small>Ad quality <b>' + q + '%</b>' + (q < 70 ? ' · add more photos and details to sell faster' : ' · great ad!') + '</small></div>' +
      '<div id="wz-body"></div></div>';
    var body = view.querySelector('#wz-body');
    view.querySelector('#wz-back').onclick = function () {
      if (d.step <= 2) { ui.ask('Discard this ad? Your details and photos will be lost.', 'Discard', function () { draft = null; MM.render(); }); return; }
      d.step--; drawWizard(view);
    };
    ({ 2: stepDetails, 3: stepPhotos, 4: stepPrice, 5: stepPublish })[d.step](body, view);
    window.scrollTo(0, 0);
  }

  function next(view) { draft.step++; drawWizard(view); }

  /* Step 2: details */
  function stepDetails(body, view) {
    var d = draft;
    if (d.type === 'car') {
      var md = d.make ? MM.CAT.makes.filter(function (m) { return m.make === d.make; })[0] : null;
      var model = d.make && d.model ? MM.CAT.model(d.make, d.model) : null;
      body.innerHTML =
        '<section class="box autofill"><h3>' + icon('bolt') + 'Auto-fill your car details</h3>' +
        '<div class="seg small" id="af-mode"><button type="button" class="on" data-m="vin">VIN</button><button type="button" data-m="plate">Plate number</button></div>' +
        '<div class="af-row"><input id="af-in" class="mono up" placeholder="17-character VIN" value="' + esc(d.vin || '') + '"><button class="btn" id="af-go" type="button">Auto-fill</button></div>' +
        '<p class="muted sm" id="af-hint">Try: ' + MM.CAT.sampleVins.slice(0, 2).map(function (v) { return '<button type="button" class="link-btn mono" data-s="' + v + '">' + v + '</button>'; }).join(' ') + '</p>' +
        '<div id="af-res"></div></section>' +
        '<section class="box form-grid">' +
        fld('Make', '<select id="f-make"><option value="">Select make</option>' + MM.CAT.makes.map(function (m) { return '<option' + (d.make === m.make ? ' selected' : '') + '>' + esc(m.make) + '</option>'; }).join('') + '</select>') +
        fld('Model', '<select id="f-model"' + (md ? '' : ' disabled') + '><option value="">Select model</option>' + (md ? md.models.map(function (m) { return '<option' + (d.model === m.m ? ' selected' : '') + '>' + esc(m.m) + '</option>'; }).join('') : '') + '</select>') +
        fld('Year', '<select id="f-year"><option value="">Year</option>' + range(model ? model.y[1] : 2026, model ? model.y[0] : 1998).map(function (y) { return '<option' + (+d.year === y ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select>') +
        fld('Trim (optional)', '<input id="f-trim" placeholder="e.g. XLE, Sport" value="' + esc(d.trim || '') + '">') +
        fld('Condition', '<select id="f-cond">' + MM.CAT.conditions.car.map(function (c) { return '<option value="' + c.id + '"' + (d.condition === c.id ? ' selected' : '') + '>' + c.label + '</option>'; }).join('') + '</select>') +
        fld('Mileage (km)', '<input id="f-mil" type="number" inputmode="numeric" placeholder="e.g. 85000" value="' + esc(d.mileage || '') + '">') +
        fld('Transmission', '<select id="f-trans">' + ['Automatic', 'Manual'].map(function (x) { return '<option' + (d.transmission === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>') +
        fld('Fuel', '<select id="f-fuel">' + ['Petrol', 'Diesel', 'Hybrid', 'CNG', 'Electric'].map(function (x) { return '<option' + (d.fuel === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>') +
        fld('Engine', '<select id="f-eng">' + (model ? model.eng : ['1.6L', '1.8L', '2.0L', '2.4L', '2.5L', '3.0L V6', '3.5L V6', '4.0L V6', '5.7L V8']).map(function (x) { return '<option' + (d.engine === x ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>') +
        fld('Colour', '<select id="f-col">' + MM.CAT.colors.map(function (x) { return '<option' + (d.color === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>') +
        '</section><section class="box"><label class="switch"><input type="checkbox" id="f-duty"' + (d.dutyPaid ? ' checked' : '') + '><span></span>Customs duty paid (papers available)</label>' +
        '<label class="switch"><input type="checkbox" id="f-reg"' + (d.registered ? ' checked' : '') + '><span></span>Registered in Nigeria</label>' +
        '<label class="switch"><input type="checkbox" id="f-acc"' + (d.accidentFree ? ' checked' : '') + '><span></span>No major accident</label></section>' +
        '<button class="btn block lg" id="nx">' + t('continue') + '</button>';

      var mode = 'vin';
      body.querySelectorAll('#af-mode button').forEach(function (b) {
        b.onclick = function () {
          mode = b.getAttribute('data-m');
          body.querySelectorAll('#af-mode button').forEach(function (x) { x.classList.toggle('on', x === b); });
          var inp = body.querySelector('#af-in'); inp.value = ''; inp.placeholder = mode === 'vin' ? '17-character VIN' : 'e.g. KJA-542HL';
          var list = mode === 'vin' ? MM.CAT.sampleVins.slice(0, 2) : MM.CAT.samplePlates.slice(0, 3);
          body.querySelector('#af-hint').innerHTML = 'Try: ' + list.map(function (v) { return '<button type="button" class="link-btn mono" data-s="' + v + '">' + v + '</button>'; }).join(' ');
          bindSamples();
        };
      });
      function bindSamples() { body.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { body.querySelector('#af-in').value = b.getAttribute('data-s'); body.querySelector('#af-go').click(); }; }); }
      bindSamples();
      body.querySelector('#af-go').onclick = function () {
        var v = body.querySelector('#af-in').value;
        var r = mode === 'vin' ? MM.CAT.decodeVin(v) : MM.CAT.lookupPlate(v);
        var res = body.querySelector('#af-res');
        if (!r.ok) { res.innerHTML = '<div class="notice warn">' + icon('info') + esc(r.error) + '</div>'; return; }
        capture();
        d.vin = r.vin;
        if (r.make) d.make = r.make;
        if (r.model) d.model = r.model;
        if (r.year) d.year = r.year;
        if (r.engine) d.engine = r.engine;
        if (r.transmission) d.transmission = r.transmission;
        if (r.fuel) d.fuel = r.fuel;
        if (r.color) d.color = r.color;
        if (r.plate) { d.plate = r.plate; d.registered = true; d.condition = 'nigerian_used'; }
        drawWizard(view);
        var res2 = document.querySelector('#af-res');
        if (res2) res2.innerHTML = '<div class="notice ok">' + icon('check') + (r.full ? 'Filled in: <b>' + esc(r.year + ' ' + r.make + ' ' + r.model + ', ' + r.engine) + '</b>' + (r.plate ? ' · Registered in ' + esc(MM.LOC.lga(r.regState, r.regLga).name) : '') + '. Check and adjust below.' : esc(r.note)) + '</div>';
        var inp2 = document.querySelector('#af-in'); if (inp2) inp2.value = r.plate ? v.toUpperCase() : r.vin;
      };

      function capture() {
        d.make = val('f-make'); d.model = val('f-model'); d.year = +val('f-year') || ''; d.trim = val('f-trim'); d.condition = val('f-cond');
        d.mileage = +val('f-mil') || ''; d.transmission = val('f-trans'); d.fuel = val('f-fuel'); d.engine = val('f-eng'); d.color = val('f-col');
        d.dutyPaid = chk('f-duty'); d.registered = chk('f-reg'); d.accidentFree = chk('f-acc');
      }
      body.querySelector('#f-make').onchange = function () { capture(); d.model = ''; drawWizard(view); };
      body.querySelector('#f-model').onchange = function () { capture(); drawWizard(view); };
      body.querySelector('#nx').onclick = function () {
        capture();
        if (!d.make || !d.model || !d.year) { ui.toast('Choose make, model and year', 'error'); return; }
        if (d.condition !== 'brand_new' && !d.mileage) { ui.toast('Enter the mileage', 'error'); return; }
        if (d.condition === 'brand_new') d.mileage = 0;
        next(view);
      };
    } else {
      var cats = d.type === 'part' ? MM.CAT.partCats : MM.CAT.accCats;
      var cat = d.category ? MM.CAT.cat(d.category) : null;
      var isTyre = cat && cat.id === 'tyres' && /tyres/i.test(d.item || '');
      body.innerHTML = '<section class="box form-grid">' +
        fld('Category', '<select id="f-cat"><option value="">Select category</option>' + cats.map(function (c) { return '<option value="' + c.id + '"' + (d.category === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select>') +
        fld('What is it?', '<select id="f-item"' + (cat ? '' : ' disabled') + '><option value="">Select item</option>' + (cat ? cat.items.map(function (it) { return '<option' + (d.item === it[0] ? ' selected' : '') + '>' + esc(it[0]) + '</option>'; }).join('') + '<option value="__other"' + (d.itemOther ? ' selected' : '') + '>Other…</option>' : '') + '</select>') +
        (d.itemOther ? fld('Item name', '<input id="f-oth" value="' + esc(d.itemCustom || '') + '" placeholder="e.g. Power steering pump">') : '') +
        fld('Condition', '<select id="f-cond">' + MM.CAT.conditions.part.map(function (c) { return '<option value="' + c.id + '"' + (d.condition === c.id ? ' selected' : '') + '>' + c.label + '</option>'; }).join('') + '</select>') +
        (d.type === 'part' ? fld('Brand', '<select id="f-brand">' + MM.CAT.partBrands.concat(['Other']).map(function (b) { return '<option' + (d.brand === b ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select>') : '') +
        (d.type === 'part' ? fld('Part number (optional)', '<input id="f-pn" class="mono" placeholder="e.g. 04465-33450" value="' + esc(d.partNo || '') + '">') : '') +
        (isTyre ? fld('Tyre size', '<input id="f-ts" class="mono" placeholder="e.g. 215/55 R17" value="' + esc(d.tyreSize || '') + '">') : '') +
        '</section>' +
        (!isTyre ? '<section class="box"><h3>' + icon('garage') + 'Which cars does it fit?</h3><p class="muted sm">Buyers with My Garage see a ✓ Fits badge. Correct fitment means fewer returns.</p>' +
          '<label class="switch"><input type="checkbox" id="f-univ"' + (d.universal ? ' checked' : '') + '><span></span>Universal, fits most cars</label>' +
          (d.universal ? '' : '<div class="compat-list">' + d.compat.map(function (c, i) { return '<span class="chip on">' + esc(c.make + ' ' + c.model + ' ' + c.from + '–' + c.to) + '<button data-rmc="' + i + '" aria-label="Remove">' + icon('x', 'sm') + '</button></span>'; }).join('') + '</div>' +
            '<div class="compat-add"><select id="c-make"><option value="">Make</option>' + MM.CAT.makes.map(function (m) { return '<option>' + esc(m.make) + '</option>'; }).join('') + '</select><select id="c-model" disabled><option>Model</option></select><select id="c-from"><option value="">From</option>' + range(2026, 2000).map(function (y) { return '<option>' + y + '</option>'; }).join('') + '</select><select id="c-to"><option value="">To</option>' + range(2026, 2000).map(function (y) { return '<option>' + y + '</option>'; }).join('') + '</select><button class="btn sm" id="c-add" type="button">' + icon('plus') + 'Add</button></div>') +
          '</section>' : '') +
        '<button class="btn block lg" id="nx">' + t('continue') + '</button>';
      function capture() {
        d.category = val('f-cat'); var it = val('f-item');
        d.itemOther = it === '__other'; d.item = d.itemOther ? '' : it; d.itemCustom = val('f-oth') || d.itemCustom;
        d.condition = val('f-cond'); d.brand = val('f-brand'); d.partNo = val('f-pn'); d.tyreSize = val('f-ts');
        var u = document.getElementById('f-univ'); if (u) d.universal = u.checked;
      }
      body.querySelector('#f-cat').onchange = function () { capture(); d.item = ''; drawWizard(view); };
      body.querySelector('#f-item').onchange = function () { capture(); drawWizard(view); };
      var univ = body.querySelector('#f-univ'); if (univ) univ.onchange = function () { capture(); drawWizard(view); };
      var cm = body.querySelector('#c-make');
      if (cm) {
        cm.onchange = function () {
          var mk = MM.CAT.makes.filter(function (m) { return m.make === cm.value; })[0];
          var sel = body.querySelector('#c-model'); sel.disabled = !mk;
          sel.innerHTML = mk ? mk.models.map(function (m) { return '<option>' + esc(m.m) + '</option>'; }).join('') : '<option>Model</option>';
        };
        body.querySelector('#c-add').onclick = function () {
          var mk = cm.value, mo = body.querySelector('#c-model').value, fr = +body.querySelector('#c-from').value, to = +body.querySelector('#c-to').value;
          if (!mk || !fr || !to) { ui.toast('Choose make, model and year range', 'error'); return; }
          capture(); d.compat.push({ make: mk, model: mo, from: Math.min(fr, to), to: Math.max(fr, to) }); drawWizard(view);
        };
        body.querySelectorAll('[data-rmc]').forEach(function (b) { b.onclick = function () { capture(); d.compat.splice(+b.getAttribute('data-rmc'), 1); drawWizard(view); }; });
      }
      body.querySelector('#nx').onclick = function () {
        capture();
        if (!d.category || (!d.item && !d.itemCustom)) { ui.toast('Choose a category and item', 'error'); return; }
        var tyre = d.category === 'tyres' && /tyres/i.test(d.item || '');
        if (tyre && !/^\d{3}\/\d{2}\s?R\d{2}$/i.test((d.tyreSize || '').trim())) { ui.toast('Enter tyre size like 215/55 R17', 'error'); return; }
        if (!tyre && !d.universal && !d.compat.length) { ui.toast('Add at least one car it fits, or mark it universal', 'error'); return; }
        next(view);
      };
    }
  }

  /* Step 3: guided photos */
  function stepPhotos(body, view) {
    var d = draft;
    var shots = d.type === 'car' ? CAR_SHOTS : PART_SHOTS;
    var req = shots.filter(function (s) { return s[2]; });
    body.innerHTML = '<section class="box"><h3>' + icon('camera') + 'Photo checklist</h3><p class="muted sm">Follow the guide. Clear, daylight photos sell faster. Required shots are marked <b class="gold-t">★</b>.</p>' +
      '<div class="shots">' + shots.map(function (s) {
        var ph = d.photos[s[0]];
        return '<label class="shot' + (ph ? ' has' : '') + '">' + (ph ? '<img src="' + ph + '" alt="">' : '<span class="shot-ph">' + icon('camera') + '</span>') +
          '<span class="shot-l"><b>' + (s[2] ? '<i class="gold-t">★</i> ' : '') + esc(s[1]) + '</b><small>' + esc(s[3]) + '</small></span>' +
          '<input type="file" accept="image/*" capture="environment" data-shot="' + s[0] + '" hidden>' + (ph ? '<span class="shot-ok">' + icon('check') + '</span>' : '') + '</label>';
      }).join('') + '</div>' +
      '<button class="btn ghost block" id="demo-ph" type="button">' + icon('bolt') + 'Demo: fill with sample photos</button></section>' +
      '<button class="btn block lg" id="nx">' + t('continue') + '</button>';
    body.querySelectorAll('input[data-shot]').forEach(function (inp) {
      inp.onchange = function () {
        var f = inp.files[0]; if (!f) return;
        ui.compress(f, 900, function (url) { if (url) { d.photos[inp.getAttribute('data-shot')] = url; drawWizard(view); } else ui.toast('Could not read that image', 'error'); });
      };
    });
    body.querySelector('#demo-ph').onclick = function () {
      var grp = d.type === 'car' ? (MM.CAT.model(d.make, d.model) || {}).ph || 'sedanDark' : null;
      var cat = d.category ? MM.CAT.cat(d.category) : null;
      shots.forEach(function (s, i) {
        if (d.photos[s[0]]) return;
        if (d.type === 'car') d.photos[s[0]] = s[0] === 'engine' ? MM.CAT.photo('engineBay', 0) : s[0] === 'interior' || s[0] === 'dash' ? MM.CAT.photo('garage', 0) : s[0] === 'tyres' ? MM.CAT.photo('tyres', 0) : MM.CAT.photo(grp, i);
        else d.photos[s[0]] = MM.CAT.photo(cat ? cat.ph : 'engine', i);
      });
      drawWizard(view);
    };
    body.querySelector('#nx').onclick = function () {
      var missing = req.filter(function (s) { return !d.photos[s[0]]; });
      if (missing.length) { ui.toast('Add required photo: ' + missing[0][1], 'error'); return; }
      next(view);
    };
  }

  /* Step 4: price & location */
  function stepPrice(body, view) {
    var d = draft;
    var similar = MM.store.state.listings.filter(function (l) {
      return l.status === 'active' && l.type === d.type && (d.type === 'car' ? l.make === d.make && l.model === d.model && Math.abs(l.year - d.year) <= 2 : l.category === d.category && l.item === d.item);
    }).map(function (l) { return l.price; }).sort(function (a, b) { return a - b; });
    var guide = d.type === 'car' ? MM.CAT.priceGuide(d.make, d.model, d.year, d.condition) : null;
    var hint = guide ? 'MotoMart price guide for a ' + esc(MM.CAT.condLabel(d.condition)) + ' ' + d.year + ' ' + esc(d.model) + ': <b>' + ui.naira(guide.low) + ' – ' + ui.naira(guide.high) + '</b>. Cars priced in this range sell fastest.' : similar.length >= 2 ? 'Similar ' + (d.type === 'car' ? d.make + ' ' + d.model + 's' : 'items') + ' on MotoMart: <b>' + ui.naira(similar[Math.floor(similar.length * 0.2)]) + ' – ' + ui.naira(similar[Math.floor(similar.length * 0.8)]) + '</b> (' + similar.length + ' ads)' : 'Not enough similar ads yet for a price guide.';
    var lga = MM.LOC.lga(d.state, d.lga);
    var u = S().user;
    body.innerHTML = '<section class="box"><h3>' + t('price') + '</h3><div class="price-in"><span>₦</span><input id="f-price" type="number" inputmode="numeric" placeholder="' + (guide ? guide.mid : 0) + '" value="' + esc(d.price || '') + '"></div>' +
      '<p class="muted sm">' + icon('chart', 'sm') + hint + '</p><label class="switch"><input type="checkbox" id="f-neg"' + (d.negotiable ? ' checked' : '') + '><span></span>Price is negotiable</label></section>' +
      '<section class="box"><h3>' + t('description') + '</h3><textarea id="f-desc" rows="5" placeholder="Condition, history, what\'s included…">' + esc(d.description || '') + '</textarea><button class="link-btn" id="gen" type="button">' + icon('bolt') + 'Write it for me</button></section>' +
      '<section class="box form-grid"><h3 class="full">' + t('location') + '</h3>' +
      fld('State', '<select id="f-state">' + ui.stateOptions(d.state) + '</select>') +
      fld('LGA', '<select id="f-lga">' + ui.lgaOptions(d.state, d.lga) + '</select>') +
      fld('Area / town', '<select id="f-area">' + (lga ? lga.areas : []).map(function (a) { return '<option' + (a === d.area ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('') + '</select>') +
      '</section>' +
      '<section class="box"><h3>' + t('delivery') + '</h3><label class="switch"><input type="checkbox" id="f-pick"' + (d.pickup ? ' checked' : '') + '><span></span>' + (d.type === 'car' ? 'Buyer can inspect &amp; pick up' : 'Buyer can pick up') + '</label>' +
      '<label class="switch"><input type="checkbox" id="f-disp"' + (d.dispatch ? ' checked' : '') + '><span></span>' + (d.type === 'car' ? 'Offer MotoMart driver delivery' : 'I can deliver (same-state &amp; interstate dispatch)') + '</label></section>' +
      '<section class="box sp-toggle"><label class="switch"><input type="checkbox" id="f-sp"' + (d.safePay ? ' checked' : '') + '><span></span><b>Accept Safe Pay</b></label><p class="muted sm">Buyer pays into escrow; you get paid as soon as they confirm. Fee: 2.5% (max ₦150,000), only when you sell. ' + '<span id="comm">' + (d.price ? 'On this price: <b>' + ui.naira(MM.store.commission(+d.price)) + '</b>.' : '') + '</span></p>' +
      (!u.verified.phone ? '<div class="notice warn">' + icon('phone') + 'You need a verified phone to post. <button class="link-btn" id="vph" type="button">Verify now</button></div>' : '') + '</section>' +
      '<button class="btn block lg" id="nx">' + t('continue') + '</button>';
    function capture() {
      d.price = +val('f-price') || ''; d.negotiable = chk('f-neg'); d.description = val('f-desc');
      d.state = val('f-state'); d.lga = val('f-lga'); d.area = val('f-area');
      d.pickup = chk('f-pick'); d.dispatch = chk('f-disp'); d.safePay = chk('f-sp');
    }
    body.querySelector('#f-state').onchange = function () { capture(); d.lga = MM.LOC.state(d.state).lgas[0].id; d.area = MM.LOC.state(d.state).lgas[0].areas[0]; drawWizard(view); };
    body.querySelector('#f-lga').onchange = function () { capture(); d.area = MM.LOC.lga(d.state, d.lga).areas[0]; drawWizard(view); };
    body.querySelector('#f-price').oninput = function () { var v = +this.value; body.querySelector('#comm').innerHTML = v ? 'On this price: <b>' + ui.naira(MM.store.commission(v)) + '</b>.' : ''; };
    var vph = body.querySelector('#vph'); if (vph) vph.onclick = function () { capture(); MM.verifyPhone(function () { drawWizard(view); }); };
    body.querySelector('#gen').onclick = function () {
      capture();
      var c = MM.CAT.condLabel(d.condition);
      d.description = d.type === 'car'
        ? c + ' ' + d.year + ' ' + d.make + ' ' + d.model + (d.trim ? ' ' + d.trim : '') + ', ' + (d.color || '').toLowerCase() + ', ' + (d.transmission || '').toLowerCase() + ', ' + d.engine + '. ' + (d.mileage ? 'Mileage ' + (+d.mileage).toLocaleString() + ' km. ' : 'Zero mileage. ') + (d.dutyPaid ? 'Customs duty fully paid. ' : '') + (d.registered ? 'Registered with complete papers. ' : '') + (d.accidentFree ? 'No accident history. ' : '') + 'Inspection welcome at ' + d.area + '. Safe Pay accepted.'
        : (d.item || d.itemCustom) + (d.brand ? ' by ' + d.brand : '') + '. ' + c + '. ' + (d.universal ? 'Fits most cars. ' : d.compat.length ? 'Fits ' + d.compat.map(function (x) { return x.make + ' ' + x.model + ' ' + x.from + '–' + x.to; }).join(', ') + '. ' : '') + (d.tyreSize ? 'Size ' + d.tyreSize + '. ' : '') + (d.partNo ? 'Part number ' + d.partNo + '. ' : '') + (d.dispatch ? 'Delivery available across Lagos, Ogun & Oyo. ' : '') + 'Pickup at ' + d.area + '.';
      drawWizard(view);
    };
    body.querySelector('#nx').onclick = function () {
      capture();
      if (!d.price || d.price < 500) { ui.toast('Enter a price', 'error'); return; }
      if (!d.pickup && !d.dispatch) { ui.toast('Choose pickup and/or delivery', 'error'); return; }
      if (!S().user.verified.phone) { MM.verifyPhone(function () { next(view); }); return; }
      next(view);
    };
  }

  /* Step 5: boost & publish */
  function stepPublish(body, view) {
    var d = draft;
    var shots = d.type === 'car' ? CAR_SHOTS : PART_SHOTS;
    var photos = shots.map(function (s) { return d.photos[s[0]]; }).filter(Boolean);
    var title = d.type === 'car' ? d.year + ' ' + d.make + ' ' + d.model + (d.trim ? ' ' + d.trim : '') :
      (d.item || d.itemCustom) + (d.tyreSize ? ' ' + d.tyreSize : '') + (Array.isArray(d.compat) && d.compat.length && !d.universal ? ' — ' + d.compat[0].make + ' ' + d.compat[0].model + ' ' + d.compat[0].from + '–' + d.compat[0].to : '');
    var preview = { id: 'preview', type: d.type, title: title, price: d.price, negotiable: d.negotiable, condition: d.condition, photos: photos, sellerId: 'ME', state: d.state, lga: d.lga, area: d.area, createdAt: Date.now(), safePay: d.safePay, year: d.year, mileage: d.mileage, transmission: d.transmission, category: d.category, boost: d.boost !== 'none' ? { plan: d.boost, until: Date.now() + 1e9 } : null, delivery: {} };
    body.innerHTML = '<div class="pub-grid"><div><h3>Preview</h3><div class="preview-card">' + ui.card(preview).replace(/href="#\/l\/preview"/, '') + '</div></div>' +
      '<div><h3>' + icon('rocket') + 'Sell faster with a boost</h3><div class="radios col">' +
      '<label class="radio card-radio"><input type="radio" name="boost" value="none"' + (d.boost === 'none' ? ' checked' : '') + '><span><b>Free listing</b><small>Standard placement in search and your LGA page.</small></span></label>' +
      MM.CAT.BOOSTS.map(function (b) { return '<label class="radio card-radio"><input type="radio" name="boost" value="' + b.id + '"' + (d.boost === b.id ? ' checked' : '') + '><span><b>' + esc(b.name) + ' · ' + ui.naira(b.price) + '</b><small>' + esc(b.desc) + '</small></span></label>'; }).join('') +
      '</div></div></div>' +
      '<p class="muted sm">' + icon('shield', 'sm') + ' By posting you agree to MotoMart\'s rules: real photos, honest condition, no payment requests outside Safe Pay. Our team reviews every ad.</p>' +
      '<button class="btn gold block lg" id="pub">' + icon('check') + t('publish') + '</button>';
    body.querySelectorAll('input[name=boost]').forEach(function (r) { r.onchange = function () { d.boost = r.value; drawWizard(view); }; });
    body.querySelector('#pub').onclick = function () {
      var st = S();
      var l = {
        id: 'L' + (20000 + Math.floor(Math.random() * 79999)), type: d.type, sellerId: 'ME', title: title,
        price: +d.price, negotiable: d.negotiable, condition: d.condition, photos: photos,
        state: d.state, lga: d.lga, area: d.area, createdAt: Date.now(), views: 0, saves: 0, chatsCount: 0,
        status: 'pending', boost: null, safePay: d.safePay, delivery: { pickup: d.pickup, dispatch: d.dispatch }, description: d.description || title
      };
      if (d.type === 'car') {
        var md = MM.CAT.model(d.make, d.model) || {};
        Object.assign(l, { make: d.make, model: d.model, year: +d.year, body: md.body || 'Sedan', mileage: +d.mileage || 0, engine: d.engine, transmission: d.transmission, fuel: d.fuel, color: d.color, vin: d.vin || '', dutyPaid: d.dutyPaid, registered: d.registered, accidentFree: d.accidentFree });
      } else {
        Object.assign(l, { category: d.category, item: d.item || d.itemCustom, brand: d.brand || null, partNo: d.partNo || '' });
        if (d.category === 'tyres' && d.tyreSize) { l.compat = 'tyre'; l.tyreSize = d.tyreSize.toUpperCase().replace(/\s?R/, ' R'); }
        else l.compat = d.universal ? 'universal' : d.compat;
      }
      function finish() {
        st.listings.push(l);
        MM.store.notify('Your ad "' + l.title + '" was submitted and is under review.', '#/dashboard', 'info');
        MM.store.save();
        draft = null;
        ui.toast('Ad submitted. It goes live after a quick review.');
        MM.go('#/dashboard');
      }
      if (d.boost !== 'none') {
        var B = MM.CAT.BOOSTS.filter(function (b) { return b.id === d.boost; })[0];
        MM.payBoost(l, B, finish, true);
      } else finish();
    };
  }

  /* ---------------- BOOST ---------------- */
  MM.payBoost = function (l, B, done, silent) {
    var body = '<p>' + esc(B.name) + ' for <b>' + esc(l.title) + '</b></p><div class="summary box"><div><span>' + esc(B.name) + ' (' + B.days + ' day' + (B.days > 1 ? 's' : '') + ')</span><b>' + ui.naira(B.price) + '</b></div></div>' +
      '<div class="pay-grid">' + [['card', 'Card', 'cash'], ['transfer', 'Transfer', 'doc'], ['wallet', 'MotoMart wallet', 'lock']].map(function (m, i) { return '<label class="pay-opt"><input type="radio" name="bp" value="' + m[0] + '"' + (i === 0 ? ' checked' : '') + '><span>' + icon(m[2]) + m[1] + '</span></label>'; }).join('') + '</div>';
    ui.modal({
      title: 'Boost your ad', body: body, foot: '<button class="btn gold block" id="bp-go">Pay ' + ui.naira(B.price) + '</button>',
      onOpen: function (w) {
        w.querySelector('#bp-go').onclick = function () {
          var b = this; b.disabled = true; b.innerHTML = '<span class="spin"></span> Processing…';
          setTimeout(function () {
            var st = S();
            l.boost = { plan: B.id, until: Date.now() + B.days * 86400000 };
            if (B.id === 'bump') l.createdAt = Date.now();
            st.boosts.unshift({ id: MM.store.uid('BST'), listingId: l.id, plan: B.id, amount: B.price, ts: Date.now() });
            MM.store.save(); ui.close(); if (!silent) ui.toast(B.name + ' activated!');
            if (done) done();
          }, 1200);
        };
      }
    });
  };

  MM.route('/boost/:id', function (view, p) {
    var l = MM.store.listing(p.id);
    if (!l || l.sellerId !== 'ME') return MM.go('#/dashboard');
    var active = l.boost && l.boost.until > Date.now();
    view.innerHTML = '<div class="page narrow"><a class="back-link" href="#/dashboard">' + icon('back') + t('dashboard') + '</a><h1 class="page-h">' + icon('rocket') + 'Boost “' + esc(l.title) + '”</h1>' +
      (active ? '<div class="notice ok">' + icon('check') + 'Active: ' + esc(MM.CAT.BOOSTS.filter(function (b) { return b.id === l.boost.plan; })[0].name) + ' until ' + new Date(l.boost.until).toLocaleDateString('en-NG') + '</div>' : '') +
      '<div class="boost-grid">' + MM.CAT.BOOSTS.map(function (b, i) {
        return '<div class="boost-card' + (i === 1 ? ' pop' : '') + '">' + (i === 1 ? '<span class="pop-tag">Most popular</span>' : '') + '<h3>' + esc(b.name) + '</h3><div class="b-price">' + ui.naira(b.price) + '<small>/' + b.days + ' day' + (b.days > 1 ? 's' : '') + '</small></div><p>' + esc(b.desc) + '</p><ul><li>' + ['Up to 2× views', 'Up to 5× views', 'Up to 10× views'][i] + '</li><li>' + ['Fresh "Just listed" placement', 'Homepage + search carousel', '#1 in ' + MM.LOC.lga(l.state, l.lga).name + ' for ' + (l.type === 'car' ? 'cars' : 'this category')][i] + '</li></ul><button class="btn ' + (i === 1 ? 'gold' : 'ghost') + ' block" data-b="' + b.id + '">Choose</button></div>';
      }).join('') + '</div></div>';
    view.querySelectorAll('[data-b]').forEach(function (btn) {
      btn.onclick = function () { MM.payBoost(l, MM.CAT.BOOSTS.filter(function (b) { return b.id === btn.getAttribute('data-b'); })[0], function () { MM.go('#/dashboard?tab=boosts'); }); };
    });
  });

  /* ---------------- DASHBOARD ---------------- */
  MM.route('/dashboard', function (view, _, q) {
    var st = S(), tab = q.tab || 'listings';
    var mine = st.listings.filter(function (l) { return l.sellerId === 'ME'; }).sort(function (a, b) { return b.createdAt - a.createdAt; });
    var offersIn = st.offers.filter(function (o) { return o.sellerId === 'ME'; }).sort(function (a, b) { return b.ts - a.ts; });
    var sales = st.orders.filter(function (o) { return o.sellerId === 'ME'; });
    var boosts = st.boosts.filter(function (b) { var l = MM.store.listing(b.listingId); return l && l.sellerId === 'ME'; });
    var views = mine.reduce(function (a, l) { return a + (l.views || 0); }, 0);
    var chats = mine.reduce(function (a, l) { return a + (l.chatsCount || 0); }, 0);
    var earned = sales.filter(function (o) { return o.status === 'released'; }).reduce(function (a, o) { return a + o.amount - o.commission; }, 0);
    var escrow = sales.filter(function (o) { return o.status !== 'released' && o.status !== 'refunded'; }).reduce(function (a, o) { return a + o.amount - o.commission; }, 0);
    var u = st.user;
    var pendingOffers = offersIn.filter(function (o) { return o.status === 'pending'; }).length;

    view.innerHTML = '<div class="page">' +
      '<div class="dash-h"><div><h1 class="page-h">' + t('dashboard') + '</h1><p class="muted">' + esc(u.name) + ' · ' + esc(MM.LOC.label(u.state, u.lga, u.area)) + '</p></div><a class="btn" href="#/sell?new=1">' + icon('plus') + t('post_ad') + '</a></div>' +
      (!u.verified.nin ? '<a class="notice gold" href="#/account">' + icon('badge') + '<span><b>Get the blue Verified badge</b> by adding your NIN. Verified sellers get up to 3× more chats.</span>' + icon('chev') + '</a>' : '') +
      '<div class="kpis">' +
      kpi('Active ads', mine.filter(function (l) { return l.status === 'active'; }).length, 'tag') + kpi('Total views', views.toLocaleString(), 'eye') +
      kpi('Chats & calls', chats, 'chat') + kpi('Offers waiting', pendingOffers, 'cash') +
      kpi('Paid out', ui.naira(earned), 'check') + kpi('In escrow', ui.naira(escrow), 'lock') + '</div>' +
      '<div class="type-tabs">' + [['listings', 'My ads (' + mine.length + ')'], ['offers', 'Offers' + (pendingOffers ? ' (' + pendingOffers + ')' : '')], ['sales', 'Safe Pay sales'], ['boosts', 'Boosts']].map(function (x) {
        return '<a class="tab' + (tab === x[0] ? ' on' : '') + '" href="#/dashboard?tab=' + x[0] + '">' + x[1] + '</a>';
      }).join('') + '</div><div id="dash-body"></div></div>';

    var b = view.querySelector('#dash-body');
    if (tab === 'listings') {
      b.innerHTML = mine.length ? '<div class="my-list">' + mine.map(function (l) {
        var bo = l.boost && l.boost.until > Date.now() ? MM.CAT.BOOSTS.filter(function (x) { return x.id === l.boost.plan; })[0] : null;
        return '<div class="my-row">' + '<a href="#/l/' + l.id + '">' + ui.img(l.photos[0], '', 'thumb', l.type) + '</a>' +
          '<div class="mr-main"><a href="#/l/' + l.id + '"><b>' + esc(l.title) + '</b></a><span class="mr-price">' + ui.naira(l.price) + '</span>' +
          '<span class="mr-stats">' + icon('eye', 'sm') + (l.views || 0) + ' ' + icon('heart', 'sm') + (l.saves || 0) + ' ' + icon('chat', 'sm') + (l.chatsCount || 0) + (bo ? ' <span class="tag feat">' + esc(bo.name) + '</span>' : '') + '</span></div>' +
          '<span class="st-pill ' + l.status + '">' + ({ active: 'Live', pending: 'In review', sold: 'Sold', rejected: 'Rejected' }[l.status] || l.status) + '</span>' +
          '<div class="mr-act">' + (l.status === 'active' ? '<a class="btn sm gold" href="#/boost/' + l.id + '">' + icon('rocket') + 'Boost</a><button class="btn sm ghost" data-price="' + l.id + '">' + icon('edit') + 'Price</button><button class="btn sm ghost" data-sold="' + l.id + '">Mark sold</button>' : '') +
          (l.status === 'rejected' && l.rejectReason ? '<small class="bad-t">' + esc(l.rejectReason) + '</small>' : '') +
          '<button class="icon-btn" data-del="' + l.id + '" aria-label="Delete">' + icon('trash') + '</button></div></div>';
      }).join('') + '</div>' : ui.empty('tag', 'No ads yet', 'Post your first ad. It\'s free.', '<a class="btn" href="#/sell?new=1">' + t('post_ad') + '</a>');
      b.querySelectorAll('[data-sold]').forEach(function (x) { x.onclick = function () { var l = MM.store.listing(x.getAttribute('data-sold')); l.status = 'sold'; MM.store.save(); ui.toast('Marked as sold. Congrats!'); MM.render(); }; });
      b.querySelectorAll('[data-del]').forEach(function (x) { x.onclick = function () { ui.ask('Delete this ad permanently?', 'Delete ad', function () { st.listings = st.listings.filter(function (l) { return l.id !== x.getAttribute('data-del'); }); MM.store.save(); ui.toast('Ad deleted'); MM.render(); }); }; });
      b.querySelectorAll('[data-price]').forEach(function (x) {
        x.onclick = function () {
          var l = MM.store.listing(x.getAttribute('data-price'));
          ui.modal({ title: 'Edit price', body: '<div class="price-in"><span>₦</span><input id="np" type="number" value="' + l.price + '"></div><p class="muted sm">Price drops alert buyers who saved this ad.</p>', foot: '<button class="btn" id="np-go">Save</button>', onOpen: function (w) {
            w.querySelector('#np-go').onclick = function () { var v = +w.querySelector('#np').value; if (v > 0) { var drop = v < l.price; l.price = v; MM.store.save(); ui.close(); ui.toast(drop ? 'Price dropped. Interested buyers will be notified.' : 'Price updated'); MM.render(); } };
          } });
        };
      });
    } else if (tab === 'offers') {
      b.innerHTML = offersIn.length ? '<div class="offer-list">' + offersIn.map(function (o) {
        var l = MM.store.listing(o.listingId); if (!l) return '';
        var buyer = MM.store.seller(o.buyerId);
        var pct = Math.round((1 - o.amount / l.price) * 100);
        return '<div class="offer-row">' + ui.img(l.photos[0], '', 'thumb', l.type) + '<div class="or-main"><b>' + ui.naira(o.amount) + '</b> <small class="muted">(' + pct + '% below ' + ui.naira(l.price) + ')</small><small>' + esc(l.title) + '</small><small>From ' + esc(buyer.name) + ' ' + ui.sellerBadges(buyer, true) + ' · ' + ui.ago(o.ts) + '</small></div>' +
          (o.status === 'pending' ? '<div class="or-act"><button class="btn sm gold" data-acc="' + o.id + '">Accept</button><button class="btn sm ghost" data-ctr="' + o.id + '">Counter</button><button class="btn sm ghost" data-rej="' + o.id + '">Decline</button></div>' : '<span class="st-pill ' + o.status + '">' + o.status + (o.counter ? ' · ' + ui.nairaShort(o.counter) : '') + '</span>') + '</div>';
      }).join('') + '</div>' : ui.empty('tag', 'No offers yet', 'When buyers make offers on your ads, they appear here.');
      function find(id) { return st.offers.filter(function (o) { return o.id === id; })[0]; }
      b.querySelectorAll('[data-acc]').forEach(function (x) {
        x.onclick = function () {
          var o = find(x.getAttribute('data-acc')); o.status = 'accepted'; o.history.push({ by: 'ME', action: 'accepted', ts: Date.now() });
          MM.store.save(); ui.toast('Offer accepted. The buyer has been asked to pay via Safe Pay.'); MM.render();
          setTimeout(function () { buyerPays(o.id); }, 5000);
        };
      });
      b.querySelectorAll('[data-rej]').forEach(function (x) { x.onclick = function () { var o = find(x.getAttribute('data-rej')); o.status = 'rejected'; MM.store.save(); MM.render(); }; });
      b.querySelectorAll('[data-ctr]').forEach(function (x) {
        x.onclick = function () {
          var o = find(x.getAttribute('data-ctr')), l = MM.store.listing(o.listingId);
          var sug = Math.round((o.amount + l.price) / 2 / (l.price > 1e6 ? 50000 : 500)) * (l.price > 1e6 ? 50000 : 500);
          ui.modal({ title: 'Counter-offer', body: '<p class="muted">Buyer offered ' + ui.naira(o.amount) + '. Asking ' + ui.naira(l.price) + '.</p><div class="price-in"><span>₦</span><input id="ct" type="number" value="' + sug + '"></div>', foot: '<button class="btn" id="ct-go">Send counter</button>', onOpen: function (w) {
            w.querySelector('#ct-go').onclick = function () {
              o.counter = +w.querySelector('#ct').value; o.status = 'countered'; MM.store.save(); ui.close(); ui.toast('Counter sent'); MM.render();
              setTimeout(function () { if (o.status === 'countered' && Math.random() < 0.75) { o.amount = o.counter; o.status = 'accepted'; MM.store.notify('Buyer accepted your counter of ' + ui.naira(o.counter), '#/dashboard?tab=offers', 'offer'); MM.store.save(); MM.render(); setTimeout(function () { buyerPays(o.id); }, 4000); } }, 5000);
            };
          } });
        };
      });
    } else if (tab === 'sales') {
      b.innerHTML = '<div class="box sp-explain">' + icon('lock') + '<div><b>How payouts work</b><small>Buyer pays into escrow → you hand over or dispatch → buyer confirms → payout to your bank minus 2.5% (max ₦150,000).</small></div></div>' +
        (sales.length ? '<div class="order-list">' + sales.map(function (o) {
          var l = MM.store.listing(o.listingId) || { title: 'Item', photos: [''], type: 'part' };
          return '<a class="order-row" href="#/order/' + o.id + '">' + ui.img(l.photos[0], '', 'thumb', l.type) + '<span><b>' + esc(l.title) + '</b><small>' + o.id + ' · ' + ui.ago(o.ts) + ' · fee ' + ui.naira(o.commission) + '</small></span><span class="o-r"><b>' + ui.naira(o.amount - o.commission) + '</b><span class="st-pill ' + o.status + '">' + MM.orderStatusLabel(o) + '</span></span></a>';
        }).join('') + '</div>' : ui.empty('lock', 'No Safe Pay sales yet', 'Accept an offer to see the escrow flow from the seller side.', '<a class="btn" href="#/dashboard?tab=offers">View offers</a>'));
    } else {
      b.innerHTML = boosts.length ? '<div class="order-list">' + boosts.map(function (x) {
        var l = MM.store.listing(x.listingId); var B = MM.CAT.BOOSTS.filter(function (y) { return y.id === x.plan; })[0];
        var lift = { bump: 2.1, featured: 4.6, top: 8.3 }[x.plan];
        return '<div class="order-row">' + ui.img(l.photos[0], '', 'thumb', l.type) + '<span><b>' + esc(B.name) + ' · ' + esc(l.title) + '</b><small>' + ui.ago(x.ts) + ' · ' + ui.naira(x.amount) + '</small></span><span class="o-r"><b class="ok-t">+' + Math.round((lift - 1) * 100) + '% views</b><small>vs. before boost</small></span></div>';
      }).join('') + '</div>' : ui.empty('rocket', 'No boosts yet', 'Boost from ₦1,500 to reach more buyers.', '');
    }
  });

  function buyerPays(offerId) {
    var st = S(), o = st.offers.filter(function (x) { return x.id === offerId; })[0];
    if (!o || o.status !== 'accepted') return;
    var l = MM.store.listing(o.listingId);
    var ord = { id: 'MM' + (70000 + Math.floor(Math.random() * 29999)), listingId: l.id, buyerId: o.buyerId, sellerId: 'ME', amount: o.amount, deliveryFee: 0, commission: MM.store.commission(o.amount), status: 'paid', deliveryMode: 'pickup', ts: Date.now(), timeline: [{ status: 'paid', ts: Date.now() }] };
    st.orders.unshift(ord); o.status = 'paid';
    MM.store.notify('Buyer paid ' + ui.naira(o.amount) + ' into Safe Pay for "' + l.title + '". Hand over to complete.', '#/order/' + ord.id, 'order');
    MM.store.save(); ui.toast('Buyer paid into escrow. Open the order to continue.'); MM.render();
  }

  /* helpers */
  function fld(label, input) { return '<label class="fld"><span>' + esc(label) + '</span>' + input + '</label>'; }
  function kpi(l, v, ic) { return '<div class="kpi">' + icon(ic) + '<b>' + v + '</b><small>' + esc(l) + '</small></div>'; }
  function val(id) { var e = document.getElementById(id); return e ? e.value : ''; }
  function chk(id) { var e = document.getElementById(id); return e ? e.checked : false; }
  function range(a, b) { var r = []; for (var i = a; i >= b; i--) r.push(i); return r; }
})();
