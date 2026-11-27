/* MotoMart — Catalog: makes/models, part & accessory categories, photos, VIN/plate demo data. */
window.MM = window.MM || {};

MM.CAT = (function () {
  var U = function (id, w) { return 'https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&w=' + (w || 800) + '&q=70'; };

  /* Stock photos (Unsplash) grouped by what they show. */
  var PH = {
    toyotaSedan: ['1621007947382-bb3c3994e3fb'],
    toyotaSuv: ['1617469767053-d3b523a0b982'],
    sedanDark: ['1619767886558-efdc259cde1a', '1485291571150-772bcfc10da5'],
    bmw: ['1555215695-3004980ad54e', '1601362840469-51e4d8d58785', '1580273916550-e323be2ae537', '1502877338535-766e1452684a'],
    mercSedan: ['1570733577524-3a047079e80d'],
    mercSuv: ['1590362891991-f776e747a588'],
    rangeRover: ['1563720223185-11003d516935'],
    fordSuv: ['1533473359331-0135ef1b58bf'],
    audi: ['1517524008697-84bbe3c3fd98', '1592840062661-a5a7f78e2056', '1606664515524-ed2f786a0bd6', '1616422285623-13ff0162193c'],
    vw: ['1541899481282-d53bffe3c35d'],
    nissanSuv: ['1609521263047-f8f205293f24'],
    muscle: ['1494976388531-d1058494cdd8', '1611016186353-9af58c69a533', '1612544448445-b8232cff3b6c'],
    engineBay: ['1625047509248-ec889cbff17f'],
    engine: ['1486262715619-67b85e0b08d3'],
    oil: ['1487754180451-c456f719a1fc'],
    wrench: ['1619642751034-765dfdf7c58e'],
    workshop: ['1530046339160-ce3e530c7d2f'],
    tyres: ['1578844251758-2f71da64c96f'],
    lights: ['1606577924006-27d39b132ae2'],
    wiring: ['1599256872237-5dcc0fbe9668'],
    mechanic: ['1504222490345-c075b6008014', '1615906655593-ad0386982a0f'],
    tools: ['1558618666-fcd25c85cd64'],
    garage: ['1492144534655-ae79c964c9d7'],
    payment: ['1620714223084-8fcacc6dfd8d'],
    hero: ['1563720223185-11003d516935']
  };
  function photo(group, i, w) { var g = PH[group] || PH.sedanDark; return U(g[(i || 0) % g.length], w); }

  /* Makes & models popular in Lagos/Ogun/Oyo.
   *
   * PRICES (simple rule): `p` = typical Lagos asking price in ₦ MILLIONS for a clean
   * Tokunbo (foreign-used) unit of that model year, researched from Nigerian listings
   * and price guides in late 2026 (Carlots, Autochek, CheckPrice, Cars.ng, Jiji, Sellatease,
   * Monderides and Lagos dealer price lists). Years in between are interpolated.
   *   Nigerian-used = 70% of Tokunbo.   Brand new = `n` (dealer price, ₦m), only where sold new.
   *   local: true = assembled in Nigeria (no Tokunbo); `p` is then the used price.
   * Asking prices move with the dollar rate; refresh this table every quarter.
   * tyre = common OEM tyre size (used by My Garage to match tyres). */
  var MAKES = [
    { make: 'Toyota', models: [
      { m: 'Corolla', body: 'Sedan', y: [2005, 2026], eng: ['1.8L 4-cyl'], tyre: '205/55 R16', ph: 'toyotaSedan', p: { 2006: 8.8, 2010: 10.8, 2012: 12.5, 2014: 13.5, 2018: 16.8, 2020: 18, 2022: 22 }, n: 40 },
      { m: 'Camry', body: 'Sedan', y: [2007, 2026], eng: ['2.5L 4-cyl', '3.5L V6'], tyre: '215/55 R17', ph: 'toyotaSedan', p: { 2008: 9.5, 2010: 10.5, 2012: 13, 2014: 15, 2016: 18, 2018: 27, 2020: 29, 2022: 38 }, n: 50 },
      { m: 'Avalon', body: 'Sedan', y: [2008, 2022], eng: ['3.5L V6'], tyre: '215/55 R17', ph: 'toyotaSedan', p: { 2008: 9, 2012: 15, 2016: 24, 2019: 38 } },
      { m: 'Venza', body: 'Crossover', y: [2009, 2016], eng: ['2.7L 4-cyl', '3.5L V6'], tyre: '245/50 R20', ph: 'toyotaSuv', p: { 2009: 15.5, 2010: 17.5, 2012: 21, 2015: 25 } },
      { m: 'RAV4', body: 'SUV', y: [2008, 2026], eng: ['2.5L 4-cyl'], tyre: '225/65 R17', ph: 'toyotaSuv', p: { 2008: 9, 2012: 13, 2016: 20, 2019: 32, 2022: 45 }, n: 60 },
      { m: 'Highlander', body: 'SUV', y: [2007, 2026], eng: ['3.5L V6'], tyre: '245/60 R18', ph: 'toyotaSuv', p: { 2007: 12.3, 2008: 15, 2011: 21, 2014: 29.5, 2017: 38, 2020: 55 }, n: 85 },
      { m: 'Sienna', body: 'Minivan', y: [2006, 2022], eng: ['3.5L V6'], tyre: '235/60 R17', ph: 'toyotaSuv', p: { 2007: 10, 2010: 15, 2013: 20, 2016: 23, 2019: 34 } },
      { m: 'Hilux', body: 'Pickup', y: [2010, 2026], eng: ['2.7L 4-cyl', '2.8L Diesel'], tyre: '265/65 R17', ph: 'toyotaSuv', p: { 2012: 18, 2016: 28, 2020: 40, 2023: 55 }, n: 65 },
      { m: 'Land Cruiser Prado', body: 'SUV', y: [2010, 2026], eng: ['4.0L V6', '2.4L Turbo'], tyre: '265/60 R18', ph: 'toyotaSuv', p: { 2010: 28, 2014: 40, 2018: 60, 2022: 90 }, n: 112 },
      { m: '4Runner', body: 'SUV', y: [2010, 2024], eng: ['4.0L V6'], tyre: '265/70 R17', ph: 'toyotaSuv', p: { 2010: 18, 2014: 28, 2018: 42, 2021: 60 } }
    ] },
    { make: 'Lexus', models: [
      { m: 'RX 350', body: 'SUV', y: [2007, 2026], eng: ['3.5L V6'], tyre: '235/55 R20', ph: 'toyotaSuv', p: { 2008: 11, 2011: 15, 2013: 22.5, 2016: 36, 2018: 40, 2020: 50, 2022: 70 }, n: 95 },
      { m: 'ES 350', body: 'Sedan', y: [2007, 2026], eng: ['3.5L V6'], tyre: '215/55 R17', ph: 'sedanDark', p: { 2008: 9, 2012: 14, 2016: 24, 2019: 35, 2022: 50 }, n: 85 },
      { m: 'GX 460', body: 'SUV', y: [2010, 2023], eng: ['4.6L V8'], tyre: '265/60 R18', ph: 'toyotaSuv', p: { 2010: 25, 2014: 38, 2018: 55, 2021: 75 } },
      { m: 'LX 570', body: 'SUV', y: [2008, 2021], eng: ['5.7L V8'], tyre: '285/50 R20', ph: 'rangeRover', p: { 2008: 40, 2013: 65, 2016: 95, 2020: 150 } },
      { m: 'IS 250', body: 'Sedan', y: [2006, 2015], eng: ['2.5L V6'], tyre: '225/45 R17', ph: 'sedanDark', p: { 2007: 7, 2010: 9, 2014: 13 } }
    ] },
    { make: 'Honda', models: [
      { m: 'Accord', body: 'Sedan', y: [2003, 2026], eng: ['2.4L 4-cyl', '3.5L V6', '1.5L Turbo'], tyre: '225/50 R17', ph: 'sedanDark', p: { 2005: 5, 2008: 7, 2010: 8.5, 2013: 11, 2016: 15, 2018: 21, 2020: 26 }, n: 55 },
      { m: 'Civic', body: 'Sedan', y: [2006, 2026], eng: ['1.8L 4-cyl', '2.0L 4-cyl'], tyre: '215/55 R16', ph: 'sedanDark', p: { 2008: 6, 2012: 8, 2016: 13, 2019: 18 } },
      { m: 'CR-V', body: 'SUV', y: [2007, 2026], eng: ['2.4L 4-cyl', '1.5L Turbo'], tyre: '225/65 R17', ph: 'toyotaSuv', p: { 2008: 7.5, 2012: 11, 2016: 17, 2019: 25 }, n: 58 },
      { m: 'Pilot', body: 'SUV', y: [2009, 2024], eng: ['3.5L V6'], tyre: '245/60 R18', ph: 'fordSuv', p: { 2009: 9, 2012: 13, 2016: 21, 2019: 30 } },
      { m: 'Odyssey', body: 'Minivan', y: [2008, 2022], eng: ['3.5L V6'], tyre: '235/65 R17', ph: 'fordSuv', p: { 2008: 8, 2011: 11, 2015: 17, 2018: 24 } }
    ] },
    { make: 'Acura', models: [
      { m: 'MDX', body: 'SUV', y: [2007, 2024], eng: ['3.7L V6', '3.5L V6'], tyre: '255/55 R18', ph: 'fordSuv', p: { 2008: 10, 2011: 12.5, 2014: 18, 2017: 26, 2020: 38 } },
      { m: 'RDX', body: 'SUV', y: [2010, 2024], eng: ['2.3L Turbo', '3.5L V6', '2.0L Turbo'], tyre: '235/60 R18', ph: 'nissanSuv', p: { 2010: 9, 2013: 12, 2016: 16, 2019: 26 } },
      { m: 'TL', body: 'Sedan', y: [2004, 2014], eng: ['3.2L V6', '3.5L V6'], tyre: '235/45 R17', ph: 'sedanDark', p: { 2006: 5.5, 2009: 7.5, 2013: 10 } },
      { m: 'TLX', body: 'Sedan', y: [2015, 2024], eng: ['2.4L 4-cyl', '2.0L Turbo'], tyre: '225/55 R17', ph: 'sedanDark', p: { 2015: 12, 2018: 18, 2021: 28 } }
    ] },
    { make: 'Mercedes-Benz', models: [
      { m: 'C300', body: 'Sedan', y: [2008, 2026], eng: ['3.0L V6', '2.0L Turbo'], tyre: '225/45 R18', ph: 'mercSedan', p: { 2008: 6.5, 2012: 9.5, 2015: 15, 2018: 27, 2020: 35, 2022: 48 } },
      { m: 'E350', body: 'Sedan', y: [2010, 2020], eng: ['3.5L V6'], tyre: '245/45 R18', ph: 'mercSedan', p: { 2010: 10, 2013: 15, 2016: 25, 2019: 38 } },
      { m: 'GLK 350', body: 'SUV', y: [2010, 2015], eng: ['3.5L V6'], tyre: '235/50 R19', ph: 'mercSuv', p: { 2010: 10, 2013: 15, 2015: 18 } },
      { m: 'GLE 350', body: 'SUV', y: [2016, 2026], eng: ['3.5L V6', '2.0L Turbo'], tyre: '255/50 R19', ph: 'mercSuv', p: { 2016: 38, 2017: 42, 2018: 46, 2020: 80, 2022: 110 } },
      { m: 'ML 350', body: 'SUV', y: [2006, 2015], eng: ['3.5L V6'], tyre: '255/55 R18', ph: 'mercSuv', p: { 2008: 8, 2012: 14, 2015: 22 } }
    ] },
    { make: 'Hyundai', models: [
      { m: 'Elantra', body: 'Sedan', y: [2008, 2026], eng: ['1.8L 4-cyl', '2.0L 4-cyl'], tyre: '205/55 R16', ph: 'sedanDark', p: { 2010: 5.5, 2014: 7.5, 2017: 10, 2020: 15 }, n: 38 },
      { m: 'Sonata', body: 'Sedan', y: [2008, 2024], eng: ['2.4L 4-cyl'], tyre: '215/55 R17', ph: 'sedanDark', p: { 2010: 5.5, 2012: 7, 2015: 9.5, 2019: 15 } },
      { m: 'Santa Fe', body: 'SUV', y: [2008, 2026], eng: ['2.4L 4-cyl', '3.3L V6'], tyre: '235/60 R18', ph: 'fordSuv', p: { 2010: 7.5, 2013: 14.8, 2017: 19, 2020: 28 }, n: 62 },
      { m: 'Tucson', body: 'SUV', y: [2008, 2026], eng: ['2.0L 4-cyl'], tyre: '225/60 R17', ph: 'nissanSuv', p: { 2011: 6.5, 2015: 10, 2019: 17 }, n: 48 }
    ] },
    { make: 'Kia', models: [
      { m: 'Rio', body: 'Hatchback', y: [2010, 2024], eng: ['1.6L 4-cyl'], tyre: '185/65 R15', ph: 'vw', p: { 2012: 4.5, 2016: 6.5, 2019: 9 }, n: 25 },
      { m: 'Optima', body: 'Sedan', y: [2011, 2020], eng: ['2.4L 4-cyl'], tyre: '215/55 R17', ph: 'sedanDark', p: { 2012: 6.5, 2015: 9, 2018: 13 } },
      { m: 'Sorento', body: 'SUV', y: [2010, 2026], eng: ['2.4L 4-cyl', '3.3L V6'], tyre: '235/60 R18', ph: 'fordSuv', p: { 2011: 7, 2014: 10, 2018: 15, 2021: 24 }, n: 60 },
      { m: 'Sportage', body: 'SUV', y: [2011, 2026], eng: ['2.4L 4-cyl', '2.0L 4-cyl'], tyre: '225/60 R17', ph: 'nissanSuv', p: { 2012: 6.5, 2016: 10, 2019: 15 }, n: 45 }
    ] },
    { make: 'Ford', models: [
      { m: 'Explorer', body: 'SUV', y: [2011, 2024], eng: ['3.5L V6', '2.3L EcoBoost'], tyre: '245/60 R18', ph: 'fordSuv', p: { 2012: 11, 2016: 18, 2018: 21, 2020: 30 } },
      { m: 'Edge', body: 'SUV', y: [2010, 2022], eng: ['3.5L V6', '2.0L EcoBoost'], tyre: '245/60 R18', ph: 'fordSuv', p: { 2011: 8, 2015: 12, 2018: 17 } },
      { m: 'Escape', body: 'SUV', y: [2010, 2022], eng: ['2.5L 4-cyl', '1.6L EcoBoost'], tyre: '235/55 R17', ph: 'fordSuv', p: { 2010: 5, 2014: 8, 2018: 12 } },
      { m: 'Mustang', body: 'Coupe', y: [2010, 2023], eng: ['5.0L V8', '2.3L EcoBoost'], tyre: '255/40 R19', ph: 'muscle', p: { 2012: 14, 2016: 22, 2019: 32 } }
    ] },
    { make: 'Nissan', models: [
      { m: 'Altima', body: 'Sedan', y: [2008, 2024], eng: ['2.5L 4-cyl'], tyre: '215/55 R17', ph: 'sedanDark', p: { 2008: 5, 2012: 7.3, 2016: 11, 2019: 15 } },
      { m: 'Pathfinder', body: 'SUV', y: [2008, 2024], eng: ['3.5L V6'], tyre: '235/65 R18', ph: 'nissanSuv', p: { 2008: 7, 2014: 12.5, 2017: 17, 2020: 25 } },
      { m: 'Rogue', body: 'SUV', y: [2010, 2026], eng: ['2.5L 4-cyl'], tyre: '225/65 R17', ph: 'nissanSuv', p: { 2010: 6, 2014: 9.5, 2017: 13, 2020: 19 }, n: 30 },
      { m: 'Juke', body: 'Crossover', y: [2011, 2019], eng: ['1.6L Turbo'], tyre: '215/55 R17', ph: 'nissanSuv', p: { 2012: 6, 2016: 8.5 } }
    ] },
    { make: 'BMW', models: [
      { m: '3 Series', body: 'Sedan', y: [2008, 2024], eng: ['2.0L Turbo'], tyre: '225/45 R18', ph: 'bmw', p: { 2010: 7, 2014: 11, 2018: 20, 2021: 32 } },
      { m: '5 Series', body: 'Sedan', y: [2010, 2024], eng: ['2.0L Turbo', '3.0L 6-cyl'], tyre: '245/45 R18', ph: 'bmw', p: { 2011: 9, 2015: 15, 2019: 30 } },
      { m: 'X5', body: 'SUV', y: [2008, 2024], eng: ['3.0L 6-cyl'], tyre: '255/50 R19', ph: 'bmw', p: { 2008: 9, 2012: 15, 2016: 26, 2020: 50 } }
    ] },
    { make: 'Land Rover', models: [
      { m: 'Range Rover Sport', body: 'SUV', y: [2008, 2024], eng: ['3.0L V6 S/C', '5.0L V8'], tyre: '275/45 R21', ph: 'rangeRover', p: { 2008: 9, 2012: 25, 2015: 45.5, 2018: 70, 2021: 120 } },
      { m: 'Range Rover Evoque', body: 'SUV', y: [2012, 2024], eng: ['2.0L Turbo'], tyre: '235/55 R19', ph: 'rangeRover', p: { 2012: 12, 2016: 20, 2020: 38 } }
    ] },
    { make: 'Audi', models: [
      { m: 'A4', body: 'Sedan', y: [2008, 2022], eng: ['2.0L TFSI'], tyre: '225/50 R17', ph: 'audi', p: { 2010: 6, 2014: 9, 2018: 16 } },
      { m: 'Q5', body: 'SUV', y: [2010, 2023], eng: ['2.0L TFSI'], tyre: '235/60 R18', ph: 'audi', p: { 2010: 8, 2014: 13, 2018: 22 } },
      { m: 'Q7', body: 'SUV', y: [2009, 2023], eng: ['3.0L TFSI'], tyre: '255/55 R19', ph: 'audi', p: { 2010: 10, 2015: 20, 2018: 32 } }
    ] },
    { make: 'Volkswagen', models: [
      { m: 'Golf', body: 'Hatchback', y: [2006, 2021], eng: ['1.4L TSI', '2.0L'], tyre: '205/55 R16', ph: 'vw', p: { 2008: 4.5, 2014: 7, 2018: 11 } },
      { m: 'Passat', body: 'Sedan', y: [2008, 2021], eng: ['1.8L TSI', '2.5L'], tyre: '215/55 R17', ph: 'vw', p: { 2010: 5, 2014: 7.5, 2018: 11 } },
      { m: 'Touareg', body: 'SUV', y: [2008, 2020], eng: ['3.6L V6'], tyre: '255/55 R18', ph: 'audi', p: { 2010: 9, 2014: 15, 2018: 24 } }
    ] },
    { make: 'Peugeot', models: [
      { m: '406', body: 'Sedan', y: [1999, 2004], eng: ['2.0L 4-cyl'], tyre: '195/65 R15', ph: 'sedanDark', local: true, p: { 2000: 2.8, 2004: 3.5 } },
      { m: '508', body: 'Sedan', y: [2012, 2026], eng: ['1.6L Turbo'], tyre: '215/55 R17', ph: 'sedanDark', p: { 2013: 7, 2016: 10, 2020: 17 }, n: 32 },
      { m: '3008', body: 'SUV', y: [2012, 2026], eng: ['1.6L Turbo'], tyre: '225/55 R18', ph: 'nissanSuv', p: { 2012: 6, 2017: 13, 2021: 22 }, n: 36 }
    ] },
    { make: 'Innoson', models: [
      { m: 'IVM G5', body: 'SUV', y: [2017, 2026], eng: ['1.5L Turbo'], tyre: '225/60 R17', ph: 'nissanSuv', local: true, p: { 2018: 8, 2022: 14 }, n: 25 },
      { m: 'IVM Ikenga', body: 'SUV', y: [2019, 2026], eng: ['2.0L 4-cyl'], tyre: '235/60 R17', ph: 'fordSuv', local: true, p: { 2020: 14, 2023: 20 }, n: 32 }
    ] }
  ];

  /* ₦ price for a model, year and condition. Returns null when that combination isn't sold. */
  function carPrice(md, year, cond) {
    if (!md || !md.p) return null;
    if (cond === 'brand_new') return md.n ? md.n * 1e6 : null;
    var ys = Object.keys(md.p).map(Number).sort(function (a, b) { return a - b; });
    var first = ys[0], last = ys[ys.length - 1], v;
    if (year <= first) v = md.p[first] * Math.pow(0.93, first - year);
    else if (year >= last) v = md.p[last] * Math.pow(1.08, year - last);
    else {
      for (var i = 0; i < ys.length - 1; i++) {
        if (year >= ys[i] && year <= ys[i + 1]) { v = md.p[ys[i]] + (md.p[ys[i + 1]] - md.p[ys[i]]) * (year - ys[i]) / (ys[i + 1] - ys[i]); break; }
      }
    }
    v *= 1e6;
    if (cond === 'nigerian_used' && !md.local) v *= 0.7;
    if (cond === 'foreign_used' && md.local) return null;
    return v;
  }
  function round(n) { return n >= 1e6 ? Math.round(n / 50000) * 50000 : Math.round(n / 5000) * 5000; }
  /* Typical asking range shown to buyers & sellers: ±10% around the guide price. */
  function priceGuide(make, model, year, cond) {
    var v = carPrice(modelIndex[make + '|' + model], +year, cond);
    return v ? { low: round(v * 0.9), mid: round(v), high: round(v * 1.1) } : null;
  }

  var modelIndex = {};
  MAKES.forEach(function (mk) { mk.models.forEach(function (md) { md.make = mk.make; modelIndex[mk.make + '|' + md.m] = md; }); });

  var CONDITIONS = {
    car: [
      { id: 'brand_new', label: 'Brand New' },
      { id: 'foreign_used', label: 'Foreign Used (Tokunbo)' },
      { id: 'nigerian_used', label: 'Nigerian Used' }
    ],
    part: [
      { id: 'new', label: 'New' },
      { id: 'foreign_used', label: 'Tokunbo (Foreign Used)' },
      { id: 'refurbished', label: 'Refurbished' },
      { id: 'nigerian_used', label: 'Nigerian Used' }
    ]
  };

  /* Spare parts. fit: 'model' = fits specific make/model/years. */
  var PART_CATS = [
    { id: 'engine', name: 'Engine & Filters', icon: 'engine', ph: 'engine', items: [
      ['Complete engine', 900e3, 4.5e6, 'engineBay'], ['Oil filter', 4e3, 15e3, 'oil'], ['Air filter', 6e3, 22e3, 'oil'],
      ['Spark plugs (set of 4)', 12e3, 45e3, 'engine'], ['Timing belt kit', 45e3, 160e3, 'engine'],
      ['Fuel pump', 35e3, 120e3, 'engine'], ['Engine mounting', 18e3, 75e3, 'wrench'], ['Head gasket', 15e3, 60e3, 'engine']
    ] },
    { id: 'brakes', name: 'Brakes', icon: 'disc', ph: 'wrench', items: [
      ['Front brake pads', 15e3, 55e3, 'wrench'], ['Brake discs (pair)', 45e3, 140e3, 'wrench'],
      ['Brake caliper', 35e3, 110e3, 'wrench'], ['ABS sensor', 15e3, 50e3, 'wiring']
    ] },
    { id: 'suspension', name: 'Suspension & Steering', icon: 'spring', ph: 'mechanic', items: [
      ['Shock absorbers (pair)', 55e3, 220e3, 'mechanic'], ['Lower control arm', 25e3, 90e3, 'wrench'],
      ['Ball joint', 10e3, 35e3, 'wrench'], ['Steering rack', 90e3, 380e3, 'mechanic'], ['Stabilizer link (pair)', 12e3, 40e3, 'wrench']
    ] },
    { id: 'electrical', name: 'Electrical & Lighting', icon: 'bolt', ph: 'wiring', items: [
      ['Alternator', 60e3, 220e3, 'wiring'], ['Starter motor', 45e3, 160e3, 'wiring'], ['Headlamp (right)', 60e3, 450e3, 'lights'],
      ['Tail lamp (left)', 35e3, 180e3, 'lights'], ['ECU / engine computer', 120e3, 600e3, 'wiring']
    ] },
    { id: 'body', name: 'Body Parts', icon: 'car', ph: 'garage', items: [
      ['Front bumper', 60e3, 350e3, 'garage'], ['Side mirror (left)', 30e3, 180e3, 'garage'],
      ['Bonnet', 80e3, 400e3, 'garage'], ['Front door (right)', 90e3, 380e3, 'garage'], ['Front grille', 25e3, 160e3, 'lights']
    ] },
    { id: 'transmission', name: 'Gearbox & Transmission', icon: 'gear', ph: 'workshop', items: [
      ['Automatic gearbox', 450e3, 2.2e6, 'workshop'], ['CV joint / drive shaft', 35e3, 120e3, 'mechanic'], ['Clutch kit', 45e3, 150e3, 'workshop']
    ] },
    { id: 'cooling', name: 'Cooling & AC', icon: 'snow', ph: 'engineBay', items: [
      ['Radiator', 45e3, 160e3, 'engineBay'], ['AC compressor', 120e3, 450e3, 'engineBay'],
      ['Water pump', 25e3, 85e3, 'engine'], ['Radiator fan', 40e3, 150e3, 'engineBay']
    ] }
  ];

  /* Accessories. Mostly universal; tyres matched by size. */
  var ACC_CATS = [
    { id: 'tyres', name: 'Tyres & Rims', icon: 'tyre', ph: 'tyres', items: [
      ['Michelin Primacy tyres (set of 4)', 380e3, 560e3, 'tyres', 'tyre'], ['Bridgestone Dueler tyres (set of 4)', 420e3, 620e3, 'tyres', 'tyre'],
      ['Westlake tyres (set of 4)', 190e3, 290e3, 'tyres', 'tyre'], ['Dunlop Grandtrek tyres (set of 4)', 360e3, 520e3, 'tyres', 'tyre'],
      ['18" alloy rims (set of 4)', 280e3, 650e3, 'tyres'], ['20" chrome rims (set of 4)', 450e3, 900e3, 'tyres']
    ] },
    { id: 'batteries', name: 'Batteries', icon: 'battery', ph: 'wiring', items: [
      ['Lucas 75Ah car battery', 85e3, 120e3, 'wiring'], ['Varta 100Ah car battery', 130e3, 180e3, 'wiring'], ['Exide 62Ah car battery', 70e3, 95e3, 'wiring']
    ] },
    { id: 'audio', name: 'Car Audio & Screens', icon: 'music', ph: 'lights', items: [
      ['9" Android stereo (CarPlay & Android Auto)', 75e3, 180e3, 'lights'], ['Pioneer 6.5" speakers (pair)', 35e3, 70e3, 'lights'],
      ['JBL 12" subwoofer + amplifier', 120e3, 260e3, 'lights']
    ] },
    { id: 'security', name: 'Trackers & Dashcams', icon: 'shield', ph: 'wiring', items: [
      ['GPS tracker with mobile app', 35e3, 90e3, 'wiring'], ['4K dashcam (front & rear)', 55e3, 140e3, 'wiring'],
      ['Reverse camera + parking sensors', 30e3, 75e3, 'wiring'], ['Steering wheel lock', 12e3, 30e3, 'tools']
    ] },
    { id: 'interior', name: 'Interior & Seat Covers', icon: 'seat', ph: 'garage', items: [
      ['Leather seat covers (full set)', 65e3, 180e3, 'garage'], ['3D floor mats', 25e3, 60e3, 'garage'], ['Steering wheel cover', 6e3, 15e3, 'garage']
    ] },
    { id: 'care', name: 'Car Care & Tools', icon: 'spray', ph: 'tools', items: [
      ['Portable car vacuum', 18e3, 45e3, 'tools'], ['Pressure washer', 85e3, 190e3, 'tools'], ['Ceramic coating kit', 30e3, 75e3, 'tools'],
      ['Jump starter power bank', 45e3, 110e3, 'tools'], ['Tyre inflator (12V)', 20e3, 45e3, 'tools']
    ] },
    { id: 'lighting', name: 'LED & Lighting', icon: 'bulb', ph: 'lights', items: [
      ['LED headlight bulbs H11 (pair)', 18e3, 45e3, 'lights'], ['LED fog lamps (pair)', 22e3, 60e3, 'lights'], ['Ambient interior lighting kit', 15e3, 40e3, 'lights']
    ] }
  ];

  var catIndex = {};
  PART_CATS.forEach(function (c) { c.type = 'part'; catIndex[c.id] = c; });
  ACC_CATS.forEach(function (c) { c.type = 'accessory'; catIndex[c.id] = c; });

  var PART_BRANDS = ['Genuine OEM', 'Denso', 'Bosch', 'Aisin', 'KYB', 'NGK', 'TRW', 'Mobis', 'Valeo', 'Brembo', 'Akebono', 'Sankei'];
  var COLORS = ['Black', 'Silver', 'White', 'Grey', 'Blue', 'Red', 'Gold', 'Dark Green', 'Wine'];

  /* VIN decoding (demo). WMI → make; 10th char → model year. Known full VINs decode completely. */
  var WMI = {
    '4T1': 'Toyota', '4T3': 'Toyota', 'JTD': 'Toyota', 'JTE': 'Toyota', '2T1': 'Toyota', '5TD': 'Toyota', 'JTM': 'Toyota', '5TF': 'Toyota', 'MR0': 'Toyota',
    'JTH': 'Lexus', '2T2': 'Lexus', 'JTJ': 'Lexus', '58A': 'Lexus',
    '1HG': 'Honda', 'JHM': 'Honda', '2HG': 'Honda', '5FN': 'Honda', '5J6': 'Honda', '2HK': 'Honda',
    'WDD': 'Mercedes-Benz', 'WDC': 'Mercedes-Benz', '4JG': 'Mercedes-Benz', '55S': 'Mercedes-Benz',
    'WBA': 'BMW', '5UX': 'BMW', 'WBS': 'BMW',
    'KMH': 'Hyundai', '5NP': 'Hyundai', '5NM': 'Hyundai', 'KM8': 'Hyundai',
    'KNA': 'Kia', 'KND': 'Kia', '5XY': 'Kia', '5XX': 'Kia',
    '1FM': 'Ford', '1FA': 'Ford', '2FM': 'Ford',
    '1N4': 'Nissan', 'JN8': 'Nissan', '5N1': 'Nissan', '3N1': 'Nissan',
    'VF3': 'Peugeot', 'WVW': 'Volkswagen', 'WVG': 'Volkswagen', '3VW': 'Volkswagen',
    'SAL': 'Land Rover', 'WAU': 'Audi', 'WA1': 'Audi'
  };
  var YEAR_CODES = 'ABCDEFGHJKLMNPRSTVWXY123456789';
  function vinYear(c) {
    var i = YEAR_CODES.indexOf(c);
    if (i < 0) return null;
    var y = 2010 + i;             // A=2010 … Y=2030 cycle start
    if (i >= 21) y = 2001 + (i - 21); // 1..9 → 2001..2009
    if (c === 'Y') y = 2000;
    return y > 2026 ? y - 30 : y;
  }

  var KNOWN_VINS = {
    '4T1BF1FK5CU512345': { make: 'Toyota', model: 'Camry', year: 2012, engine: '2.5L 4-cyl', body: 'Sedan', transmission: 'Automatic', fuel: 'Petrol', color: 'Silver', origin: 'USA' },
    '2T2BK1BA5FC123456': { make: 'Lexus', model: 'RX 350', year: 2015, engine: '3.5L V6', body: 'SUV', transmission: 'Automatic', fuel: 'Petrol', color: 'Black', origin: 'Canada' },
    '5TDYK3DC8DS123456': { make: 'Toyota', model: 'Sienna', year: 2013, engine: '3.5L V6', body: 'Minivan', transmission: 'Automatic', fuel: 'Petrol', color: 'Grey', origin: 'USA' },
    '1HGCP2F31AA123456': { make: 'Honda', model: 'Accord', year: 2010, engine: '2.4L 4-cyl', body: 'Sedan', transmission: 'Automatic', fuel: 'Petrol', color: 'Black', origin: 'USA' },
    'WDDGF8AB3EA123456': { make: 'Mercedes-Benz', model: 'C300', year: 2014, engine: '3.0L V6', body: 'Sedan', transmission: 'Automatic', fuel: 'Petrol', color: 'White', origin: 'Germany' },
    '5NPE24AF4FH123456': { make: 'Hyundai', model: 'Sonata', year: 2015, engine: '2.4L 4-cyl', body: 'Sedan', transmission: 'Automatic', fuel: 'Petrol', color: 'Blue', origin: 'USA' }
  };

  /* Demo plate registry (sample plates only). */
  var PLATES = {
    'KJA542HL': { vin: '4T1BF1FK5CU512345', state: 'lagos', lga: 'ikeja' },
    'LSR118BC': { vin: '1HGCP2F31AA123456', state: 'lagos', lga: 'surulere' },
    'ABC777XY': { vin: '2T2BK1BA5FC123456', state: 'ogun', lga: 'abeokuta-south' },
    'IBD204KD': { vin: '5TDYK3DC8DS123456', state: 'oyo', lga: 'ibadan-north' }
  };

  function decodeVin(raw) {
    var v = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (v.length !== 17) return { ok: false, error: 'A VIN has 17 characters. You typed ' + v.length + '.' };
    if (/[IOQ]/.test(v)) return { ok: false, error: 'VINs never contain the letters I, O or Q. Check for 1 or 0.' };
    if (KNOWN_VINS[v]) return Object.assign({ ok: true, vin: v, full: true }, KNOWN_VINS[v]);
    var make = WMI[v.slice(0, 3)];
    var year = vinYear(v.charAt(9));
    if (!make) return { ok: true, vin: v, full: false, partial: true, year: year, note: 'Manufacturer code not in demo database. Fill in make and model.' };
    return { ok: true, vin: v, full: false, make: make, year: year, note: 'Make and year detected. Pick the model to finish.' };
  }

  function lookupPlate(raw) {
    var p = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    var hit = PLATES[p];
    if (!hit) return { ok: false, error: 'Plate not found in the demo registry. Try KJA-542HL, LSR-118BC, ABC-777XY or IBD-204KD.' };
    return Object.assign(decodeVin(hit.vin), { plate: p, regState: hit.state, regLga: hit.lga });
  }

  return {
    photo: photo, PH: PH, unsplash: U,
    makes: MAKES,
    model: function (make, m) { return modelIndex[make + '|' + m]; },
    carPrice: carPrice, priceGuide: priceGuide,
    allModels: function () { return Object.keys(modelIndex).map(function (k) { return modelIndex[k]; }); },
    conditions: CONDITIONS,
    partCats: PART_CATS, accCats: ACC_CATS,
    cat: function (id) { return catIndex[id]; },
    partBrands: PART_BRANDS, colors: COLORS,
    decodeVin: decodeVin, lookupPlate: lookupPlate,
    sampleVins: Object.keys(KNOWN_VINS),
    samplePlates: ['KJA-542HL', 'LSR-118BC', 'ABC-777XY', 'IBD-204KD'],
    condLabel: function (id) {
      var all = CONDITIONS.car.concat(CONDITIONS.part);
      for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i].label;
      return id;
    },
    /* Business rules */
    BOOSTS: [
      { id: 'bump', name: 'Bump Up', price: 1500, days: 1, desc: 'Move your ad back to the top of search for 24 hours.' },
      { id: 'featured', name: 'Featured', price: 5000, days: 7, desc: 'Gold "Featured" badge + homepage carousel for 7 days.' },
      { id: 'top', name: 'Top Spot in LGA', price: 12000, days: 14, desc: 'Pinned #1 in your LGA and category for 14 days.' }
    ],
    SAFEPAY_RATE: 0.025, SAFEPAY_CAP: 150000,
    INSPECTIONS: [
      { id: 'basic', name: 'Basic Inspection', price: 15000, points: 80, desc: 'Engine, gearbox, body, tyres, electricals + test drive.' },
      { id: 'pro', name: 'Comprehensive + Scan', price: 35000, points: 180, desc: 'Everything in Basic + OBD computer scan, paint thickness, flood check, photos report.' }
    ],
    VIN_REPORT_PRICE: 3500
  };
})();
