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

  /* Makes & models popular in Lagos/Ogun/Oyo. ref = typical price (₦) for a 2015 foreign-used unit.
   * tyre = common OEM tyre size (used by My Garage to match tyres). */
  var MAKES = [
    { make: 'Toyota', models: [
      { m: 'Corolla', body: 'Sedan', ref: 13.5e6, y: [2005, 2022], eng: ['1.8L 4-cyl'], tyre: '205/55 R16', ph: 'toyotaSedan' },
      { m: 'Camry', body: 'Sedan', ref: 17e6, y: [2007, 2023], eng: ['2.5L 4-cyl', '3.5L V6'], tyre: '215/55 R17', ph: 'toyotaSedan' },
      { m: 'Avalon', body: 'Sedan', ref: 21e6, y: [2008, 2021], eng: ['3.5L V6'], tyre: '215/55 R17', ph: 'toyotaSedan' },
      { m: 'Venza', body: 'Crossover', ref: 18e6, y: [2009, 2016], eng: ['2.7L 4-cyl', '3.5L V6'], tyre: '245/50 R20', ph: 'toyotaSuv' },
      { m: 'RAV4', body: 'SUV', ref: 20e6, y: [2008, 2023], eng: ['2.5L 4-cyl'], tyre: '225/65 R17', ph: 'toyotaSuv' },
      { m: 'Highlander', body: 'SUV', ref: 28e6, y: [2008, 2022], eng: ['3.5L V6'], tyre: '245/60 R18', ph: 'toyotaSuv' },
      { m: 'Sienna', body: 'Minivan', ref: 19e6, y: [2006, 2021], eng: ['3.5L V6'], tyre: '235/60 R17', ph: 'toyotaSuv' },
      { m: 'Hilux', body: 'Pickup', ref: 32e6, y: [2010, 2024], eng: ['2.7L 4-cyl', '2.8L Diesel'], tyre: '265/65 R17', ph: 'toyotaSuv' },
      { m: 'Land Cruiser Prado', body: 'SUV', ref: 55e6, y: [2010, 2023], eng: ['4.0L V6'], tyre: '265/60 R18', ph: 'toyotaSuv' },
      { m: '4Runner', body: 'SUV', ref: 33e6, y: [2010, 2023], eng: ['4.0L V6'], tyre: '265/70 R17', ph: 'toyotaSuv' }
    ] },
    { make: 'Lexus', models: [
      { m: 'RX 350', body: 'SUV', ref: 33e6, y: [2007, 2022], eng: ['3.5L V6'], tyre: '235/55 R20', ph: 'toyotaSuv' },
      { m: 'ES 350', body: 'Sedan', ref: 25e6, y: [2007, 2022], eng: ['3.5L V6'], tyre: '215/55 R17', ph: 'sedanDark' },
      { m: 'GX 460', body: 'SUV', ref: 48e6, y: [2010, 2022], eng: ['4.6L V8'], tyre: '265/60 R18', ph: 'toyotaSuv' },
      { m: 'LX 570', body: 'SUV', ref: 95e6, y: [2008, 2021], eng: ['5.7L V8'], tyre: '285/50 R20', ph: 'rangeRover' },
      { m: 'IS 250', body: 'Sedan', ref: 16e6, y: [2006, 2015], eng: ['2.5L V6'], tyre: '225/45 R17', ph: 'sedanDark' }
    ] },
    { make: 'Honda', models: [
      { m: 'Accord', body: 'Sedan', ref: 15e6, y: [2003, 2022], eng: ['2.4L 4-cyl', '3.5L V6'], tyre: '225/50 R17', ph: 'sedanDark' },
      { m: 'Civic', body: 'Sedan', ref: 12e6, y: [2006, 2022], eng: ['1.8L 4-cyl', '2.0L 4-cyl'], tyre: '215/55 R16', ph: 'sedanDark' },
      { m: 'CR-V', body: 'SUV', ref: 18e6, y: [2007, 2022], eng: ['2.4L 4-cyl'], tyre: '225/65 R17', ph: 'toyotaSuv' },
      { m: 'Pilot', body: 'SUV', ref: 22e6, y: [2009, 2022], eng: ['3.5L V6'], tyre: '245/60 R18', ph: 'fordSuv' },
      { m: 'Odyssey', body: 'Minivan', ref: 17e6, y: [2008, 2020], eng: ['3.5L V6'], tyre: '235/65 R17', ph: 'fordSuv' }
    ] },
    { make: 'Mercedes-Benz', models: [
      { m: 'C300', body: 'Sedan', ref: 24e6, y: [2008, 2022], eng: ['2.0L Turbo', '3.0L V6'], tyre: '225/45 R18', ph: 'mercSedan' },
      { m: 'E350', body: 'Sedan', ref: 30e6, y: [2010, 2020], eng: ['3.5L V6'], tyre: '245/45 R18', ph: 'mercSedan' },
      { m: 'GLK 350', body: 'SUV', ref: 20e6, y: [2010, 2015], eng: ['3.5L V6'], tyre: '235/50 R19', ph: 'mercSuv' },
      { m: 'GLE 350', body: 'SUV', ref: 45e6, y: [2016, 2023], eng: ['3.5L V6', '2.0L Turbo'], tyre: '255/50 R19', ph: 'mercSuv' },
      { m: 'ML 350', body: 'SUV', ref: 26e6, y: [2006, 2015], eng: ['3.5L V6'], tyre: '255/55 R18', ph: 'mercSuv' }
    ] },
    { make: 'Hyundai', models: [
      { m: 'Elantra', body: 'Sedan', ref: 11e6, y: [2008, 2023], eng: ['1.8L 4-cyl', '2.0L 4-cyl'], tyre: '205/55 R16', ph: 'sedanDark' },
      { m: 'Sonata', body: 'Sedan', ref: 13e6, y: [2008, 2022], eng: ['2.4L 4-cyl'], tyre: '215/55 R17', ph: 'sedanDark' },
      { m: 'Santa Fe', body: 'SUV', ref: 18e6, y: [2008, 2022], eng: ['2.4L 4-cyl', '3.3L V6'], tyre: '235/60 R18', ph: 'fordSuv' },
      { m: 'Tucson', body: 'SUV', ref: 15e6, y: [2008, 2023], eng: ['2.0L 4-cyl'], tyre: '225/60 R17', ph: 'nissanSuv' }
    ] },
    { make: 'Kia', models: [
      { m: 'Rio', body: 'Hatchback', ref: 8e6, y: [2010, 2022], eng: ['1.6L 4-cyl'], tyre: '185/65 R15', ph: 'vw' },
      { m: 'Optima', body: 'Sedan', ref: 12e6, y: [2011, 2020], eng: ['2.4L 4-cyl'], tyre: '215/55 R17', ph: 'sedanDark' },
      { m: 'Sorento', body: 'SUV', ref: 17e6, y: [2010, 2022], eng: ['2.4L 4-cyl', '3.3L V6'], tyre: '235/60 R18', ph: 'fordSuv' },
      { m: 'Sportage', body: 'SUV', ref: 14e6, y: [2011, 2023], eng: ['2.4L 4-cyl'], tyre: '225/60 R17', ph: 'nissanSuv' }
    ] },
    { make: 'Ford', models: [
      { m: 'Explorer', body: 'SUV', ref: 24e6, y: [2011, 2022], eng: ['3.5L V6', '2.3L EcoBoost'], tyre: '245/60 R18', ph: 'fordSuv' },
      { m: 'Edge', body: 'SUV', ref: 17e6, y: [2010, 2021], eng: ['3.5L V6'], tyre: '245/60 R18', ph: 'fordSuv' },
      { m: 'Escape', body: 'SUV', ref: 12e6, y: [2010, 2021], eng: ['2.5L 4-cyl', '1.6L EcoBoost'], tyre: '235/55 R17', ph: 'fordSuv' },
      { m: 'Mustang', body: 'Coupe', ref: 30e6, y: [2010, 2022], eng: ['5.0L V8', '2.3L EcoBoost'], tyre: '255/40 R19', ph: 'muscle' }
    ] },
    { make: 'Nissan', models: [
      { m: 'Altima', body: 'Sedan', ref: 11e6, y: [2008, 2021], eng: ['2.5L 4-cyl'], tyre: '215/55 R17', ph: 'sedanDark' },
      { m: 'Pathfinder', body: 'SUV', ref: 19e6, y: [2008, 2021], eng: ['3.5L V6'], tyre: '235/65 R18', ph: 'nissanSuv' },
      { m: 'Rogue', body: 'SUV', ref: 14e6, y: [2010, 2022], eng: ['2.5L 4-cyl'], tyre: '225/65 R17', ph: 'nissanSuv' },
      { m: 'Juke', body: 'Crossover', ref: 10e6, y: [2011, 2019], eng: ['1.6L Turbo'], tyre: '215/55 R17', ph: 'nissanSuv' }
    ] },
    { make: 'BMW', models: [
      { m: '3 Series', body: 'Sedan', ref: 22e6, y: [2008, 2022], eng: ['2.0L Turbo'], tyre: '225/45 R18', ph: 'bmw' },
      { m: '5 Series', body: 'Sedan', ref: 28e6, y: [2010, 2022], eng: ['2.0L Turbo', '3.0L 6-cyl'], tyre: '245/45 R18', ph: 'bmw' },
      { m: 'X5', body: 'SUV', ref: 38e6, y: [2008, 2022], eng: ['3.0L 6-cyl'], tyre: '255/50 R19', ph: 'bmw' }
    ] },
    { make: 'Land Rover', models: [
      { m: 'Range Rover Sport', body: 'SUV', ref: 70e6, y: [2010, 2022], eng: ['3.0L V6 S/C', '5.0L V8'], tyre: '275/45 R21', ph: 'rangeRover' },
      { m: 'Range Rover Evoque', body: 'SUV', ref: 35e6, y: [2012, 2022], eng: ['2.0L Turbo'], tyre: '235/55 R19', ph: 'rangeRover' }
    ] },
    { make: 'Audi', models: [
      { m: 'A4', body: 'Sedan', ref: 17e6, y: [2008, 2021], eng: ['2.0L TFSI'], tyre: '225/50 R17', ph: 'audi' },
      { m: 'Q5', body: 'SUV', ref: 24e6, y: [2010, 2022], eng: ['2.0L TFSI'], tyre: '235/60 R18', ph: 'audi' },
      { m: 'Q7', body: 'SUV', ref: 33e6, y: [2009, 2022], eng: ['3.0L TFSI'], tyre: '255/55 R19', ph: 'audi' }
    ] },
    { make: 'Volkswagen', models: [
      { m: 'Golf', body: 'Hatchback', ref: 10e6, y: [2006, 2021], eng: ['1.4L TSI', '2.0L'], tyre: '205/55 R16', ph: 'vw' },
      { m: 'Passat', body: 'Sedan', ref: 11e6, y: [2008, 2021], eng: ['1.8L TSI', '2.5L'], tyre: '215/55 R17', ph: 'vw' },
      { m: 'Touareg', body: 'SUV', ref: 25e6, y: [2008, 2020], eng: ['3.6L V6'], tyre: '255/55 R18', ph: 'audi' }
    ] },
    { make: 'Peugeot', models: [
      { m: '406', body: 'Sedan', ref: 4.5e6, y: [2000, 2004], eng: ['2.0L 4-cyl'], tyre: '195/65 R15', ph: 'sedanDark' },
      { m: '508', body: 'Sedan', ref: 14e6, y: [2012, 2022], eng: ['1.6L Turbo'], tyre: '215/55 R17', ph: 'sedanDark' },
      { m: '3008', body: 'SUV', ref: 17e6, y: [2012, 2023], eng: ['1.6L Turbo'], tyre: '225/55 R18', ph: 'nissanSuv' }
    ] },
    { make: 'Innoson', models: [
      { m: 'IVM G5', body: 'SUV', ref: 18e6, y: [2017, 2025], eng: ['1.5L Turbo'], tyre: '225/60 R17', ph: 'nissanSuv' },
      { m: 'IVM Ikenga', body: 'SUV', ref: 22e6, y: [2019, 2025], eng: ['2.0L 4-cyl'], tyre: '235/60 R17', ph: 'fordSuv' }
    ] }
  ];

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
