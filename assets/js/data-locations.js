/* MotoMart — Location data for the demo states.
 * Lagos (20 LGAs), Ogun (20 LGAs), Oyo (33 LGAs) = 73 LGAs.
 * Coordinates are approximate LGA headquarters, used for "near me" and delivery estimates.
 * `hubs` are well-known auto spots / markets where they are known; verify before going live.
 */
window.MM = window.MM || {};

MM.LOC = (function () {
  function L(name, hq, lat, lng, areas, hubs) {
    return {
      id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      name: name, hq: hq, lat: lat, lng: lng, areas: areas, hubs: hubs || []
    };
  }

  var states = [
    {
      id: 'lagos', name: 'Lagos', capital: 'Ikeja', lgas: [
        L('Agege', 'Agege', 6.615, 3.325, ['Agege', 'Orile Agege', 'Dopemu', 'Oko-Oba', 'Pen Cinema']),
        L('Ajeromi-Ifelodun', 'Ajegunle', 6.455, 3.334, ['Ajegunle', 'Boundary', 'Layeni', 'Tolu']),
        L('Alimosho', 'Igando', 6.580, 3.260, ['Ikotun', 'Egbeda', 'Idimu', 'Igando', 'Ipaja', 'Ayobo', 'Akowonjo', 'Iyana Ipaja']),
        L('Amuwo-Odofin', 'Festac', 6.468, 3.284, ['Festac Town', 'Mile 2', 'Satellite Town', 'Amuwo', 'Trade Fair'], ['ASPAMDA Auto Parts (Trade Fair)']),
        L('Apapa', 'Apapa', 6.449, 3.359, ['Apapa GRA', 'Kirikiri', 'Tin Can', 'Liverpool']),
        L('Badagry', 'Badagry', 6.416, 2.882, ['Badagry', 'Agbara', 'Ajara', 'Seme', 'Ibereko']),
        L('Epe', 'Epe', 6.584, 3.983, ['Epe', 'Ejirin', 'Itoikin', 'Noforija']),
        L('Eti-Osa', 'Ikoyi', 6.440, 3.470, ['Lekki Phase 1', 'Ikoyi', 'Victoria Island', 'Ajah', 'Ikota', 'Sangotedo', 'Chevron']),
        L('Ibeju-Lekki', 'Akodo', 6.470, 3.750, ['Akodo', 'Awoyaya', 'Abijo', 'Lakowe', 'Eleko']),
        L('Ifako-Ijaiye', 'Ifako', 6.640, 3.310, ['Ifako', 'Ojokoro', 'Abule Egba', 'Agbado', 'Iju']),
        L('Ikeja', 'Ikeja', 6.600, 3.350, ['Ikeja GRA', 'Allen Avenue', 'Alausa', 'Oregun', 'Opebi', 'Ojodu Berger'], ['Berger Auto Market']),
        L('Ikorodu', 'Ikorodu', 6.620, 3.510, ['Ikorodu Garage', 'Ebute', 'Igbogbo', 'Ijede', 'Imota', 'Odogunyan']),
        L('Kosofe', 'Ogudu', 6.590, 3.390, ['Ojota', 'Ketu', 'Mile 12', 'Ogudu', 'Magodo', 'Owode Onirin'], ['Owode Onirin Spare Parts Market']),
        L('Lagos Island', 'Lagos Island', 6.455, 3.394, ['Idumota', 'Marina', 'Obalende', 'Isale Eko', 'Lafiaji']),
        L('Lagos Mainland', 'Yaba', 6.490, 3.380, ['Yaba', 'Ebute Metta', 'Oyingbo', 'Otto', 'Iddo']),
        L('Mushin', 'Mushin', 6.530, 3.350, ['Mushin', 'Ladipo', 'Idi-Araba', 'Papa Ajao', 'Odi-Olowo'], ['Ladipo Auto Spare Parts Market']),
        L('Ojo', 'Ojo', 6.460, 3.180, ['Ojo', 'Alaba International', 'Okokomaiko', 'Iba', 'Ijanikin'], ['Alaba International (car audio & electronics)']),
        L('Oshodi-Isolo', 'Oshodi', 6.530, 3.320, ['Oshodi', 'Isolo', 'Ejigbo', 'Okota', 'Ajao Estate', 'Mafoluku']),
        L('Shomolu', 'Shomolu', 6.540, 3.380, ['Shomolu', 'Bariga', 'Gbagada', 'Palmgrove', 'Onipanu']),
        L('Surulere', 'Surulere', 6.500, 3.355, ['Surulere', 'Ojuelegba', 'Aguda', 'Itire', 'Lawanson', 'Adeniran Ogunsanya'])
      ]
    },
    {
      id: 'ogun', name: 'Ogun', capital: 'Abeokuta', lgas: [
        L('Abeokuta North', 'Akomoje', 7.170, 3.300, ['Akomoje', 'Iberekodo', 'Lafenwa', 'Totoro', 'Imala']),
        L('Abeokuta South', 'Ake', 7.150, 3.350, ['Ake', 'Ibara', 'Oke-Ilewo', 'Panseke', 'Kuto', 'Sapon'], ['Kuto auto spot']),
        L('Ado-Odo/Ota', 'Ota', 6.690, 3.230, ['Ota', 'Sango', 'Agbara', 'Ijoko', 'Igbesa', 'Ado-Odo'], ['Sango-Ota auto spot']),
        L('Egbado North (Yewa North)', 'Ayetoro', 7.230, 3.050, ['Ayetoro', 'Imasayi', 'Joga', 'Igbogila']),
        L('Egbado South (Yewa South)', 'Ilaro', 6.930, 3.020, ['Ilaro', 'Owode', 'Idogo', 'Oke-Odan']),
        L('Ewekoro', 'Itori', 6.930, 3.220, ['Itori', 'Wasimi', 'Papalanto', 'Abule Oke']),
        L('Ifo', 'Ifo', 6.810, 3.190, ['Ifo', 'Akute', 'Ajuwon', 'Ibogun', 'Agbado']),
        L('Ijebu East', 'Ogbere', 6.780, 4.300, ['Ogbere', 'Ijebu-Mushin', 'Itele']),
        L('Ijebu North', 'Ijebu-Igbo', 6.970, 3.990, ['Ijebu-Igbo', 'Ago-Iwoye', 'Oru', 'Awa']),
        L('Ijebu North East', 'Atan', 6.850, 3.970, ['Atan', 'Ilese']),
        L('Ijebu Ode', 'Ijebu-Ode', 6.820, 3.920, ['Ijebu-Ode', 'Ita-Osu', 'Molipa', 'Ibadan Garage']),
        L('Ikenne', 'Ikenne', 6.870, 3.710, ['Ikenne', 'Ilishan', 'Iperu', 'Ogere']),
        L('Imeko Afon', 'Imeko', 7.450, 2.850, ['Imeko', 'Afon', 'Iwoye-Ketu']),
        L('Ipokia', 'Ipokia', 6.570, 2.850, ['Ipokia', 'Idiroko', 'Ihunbo', 'Tube']),
        L('Obafemi Owode', 'Owode Egba', 6.950, 3.500, ['Owode Egba', 'Mowe', 'Ofada', 'Ibafo', 'Arepo', 'Magboro']),
        L('Odeda', 'Odeda', 7.220, 3.530, ['Odeda', 'Osiele', 'Obantoko', 'Alabata']),
        L('Odogbolu', 'Odogbolu', 6.830, 3.770, ['Odogbolu', 'Ososa', 'Aiyepe', 'Ilado']),
        L('Ogun Waterside', 'Abigi', 6.580, 4.360, ['Abigi', 'Iwopin', 'Ode-Omi']),
        L('Remo North', 'Isara', 6.990, 3.690, ['Isara', 'Ode-Remo', 'Ilara']),
        L('Sagamu', 'Sagamu', 6.840, 3.650, ['Sagamu', 'Makun', 'Isote', 'Ogijo', 'Sabo'], ['Sagamu Interchange auto spot'])
      ]
    },
    {
      id: 'oyo', name: 'Oyo', capital: 'Ibadan', lgas: [
        L('Afijio', 'Jobele', 7.730, 3.930, ['Jobele', 'Fiditi', 'Ilora', 'Awe']),
        L('Akinyele', 'Moniya', 7.530, 3.920, ['Moniya', 'Ojoo', 'Iroko', 'Ijaiye']),
        L('Atiba', 'Offa Meta', 7.850, 3.940, ['Offa Meta', 'Agunpopo', 'Ashipa']),
        L('Atisbo', 'Tede', 8.550, 3.440, ['Tede', 'Ago-Are', 'Irawo']),
        L('Egbeda', 'Egbeda', 7.380, 3.970, ['Egbeda', 'Olodo', 'Erunmu', 'Iyana Church']),
        L('Ibadan North', 'Agodi Gate', 7.410, 3.900, ['Bodija', 'Agodi', 'Sango', 'Mokola', 'Secretariat', 'UI']),
        L('Ibadan North-East', 'Iwo Road', 7.400, 3.930, ['Iwo Road', 'Gate', 'Agugu', 'Oje'], ['Iwo Road auto spot']),
        L('Ibadan North-West', 'Dugbe', 7.390, 3.880, ['Dugbe', 'Eleyele', 'Onireke', 'Adeoyo', 'Idikan']),
        L('Ibadan South-East', 'Mapo', 7.360, 3.900, ['Mapo', 'Felele', 'Elekuro', 'Oranyan']),
        L('Ibadan South-West', 'Oke-Ado', 7.360, 3.860, ['Ring Road', 'Oke-Ado', 'Challenge', 'Oke-Bola', 'Molete', 'New Garage'], ['Ring Road / New Garage auto spot']),
        L('Ibarapa Central', 'Igbo-Ora', 7.380, 3.280, ['Igbo-Ora', 'Idere']),
        L('Ibarapa East', 'Eruwa', 7.550, 3.420, ['Eruwa', 'Lanlate']),
        L('Ibarapa North', 'Ayete', 7.700, 3.230, ['Ayete', 'Tapa', 'Igangan']),
        L('Ido', 'Ido', 7.510, 3.720, ['Ido', 'Apete', 'Omi Adio', 'Akufo', 'Ologuneru']),
        L('Irepo', 'Kishi', 9.070, 3.850, ['Kishi']),
        L('Iseyin', 'Iseyin', 7.970, 3.600, ['Iseyin', 'Ekunle', 'Ado-Awaye']),
        L('Itesiwaju', 'Otu', 8.130, 3.530, ['Otu', 'Komu', 'Ipapo']),
        L('Iwajowa', 'Iwere-Ile', 8.100, 3.180, ['Iwere-Ile', 'Iganna']),
        L('Kajola', 'Okeho', 8.050, 3.330, ['Okeho', 'Ilero', 'Isemi-Ile']),
        L('Lagelu', 'Iyana Offa', 7.450, 4.000, ['Iyana Offa', 'Lalupon', 'Ejioku']),
        L('Ogbomosho North', 'Kinnira', 8.140, 4.250, ['Kinnira', 'Takie', 'Oja Igbo']),
        L('Ogbomosho South', 'Arowomole', 8.120, 4.240, ['Arowomole', 'Isale Afon', 'Ijeru']),
        L('Ogo Oluwa', 'Ajaawa', 7.990, 4.150, ['Ajaawa', 'Idewure']),
        L('Olorunsogo', 'Igbeti', 8.800, 4.070, ['Igbeti']),
        L('Oluyole', 'Idi Ayunre', 7.250, 3.850, ['Idi Ayunre', 'Olomi', 'Odo-Ona Elewe', 'Ayegun']),
        L('Ona Ara', 'Akanran', 7.330, 3.980, ['Akanran', 'Amuloko', 'Gbada Efon']),
        L('Orelope', 'Igboho', 8.830, 3.750, ['Igboho']),
        L('Ori Ire', 'Ikoyi-Ile', 8.300, 4.300, ['Ikoyi-Ile', 'Tewure']),
        L('Oyo East', 'Kosobo', 7.850, 3.950, ['Kosobo', 'Owode', 'Apaara']),
        L('Oyo West', 'Ojongbodu', 7.840, 3.920, ['Ojongbodu', 'Isokun', 'Fasola']),
        L('Saki East', 'Ago-Amodu', 8.550, 3.600, ['Ago-Amodu', 'Sepeteri']),
        L('Saki West', 'Saki', 8.670, 3.390, ['Saki', 'Okere']),
        L('Surulere (Oyo)', 'Iresa-Adu', 8.070, 4.380, ['Iresa-Adu', 'Iresa-Apa'])
      ]
    }
  ];

  var byState = {}, byLga = {};
  states.forEach(function (s) {
    byState[s.id] = s;
    s.lgas.forEach(function (l) { l.state = s.id; byLga[s.id + '/' + l.id] = l; });
  });

  function km(a, b) {
    var R = 6371, toR = Math.PI / 180;
    var dLat = (b.lat - a.lat) * toR, dLng = (b.lng - a.lng) * toR;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(x));
  }

  return {
    states: states,
    state: function (id) { return byState[id]; },
    lga: function (stateId, lgaId) { return byLga[stateId + '/' + lgaId]; },
    allLgas: function () { var a = []; states.forEach(function (s) { a = a.concat(s.lgas); }); return a; },
    count: function () { return Object.keys(byLga).length; },
    distanceKm: km,
    nearest: function (lat, lng) {
      var best = null, bd = Infinity;
      Object.keys(byLga).forEach(function (k) {
        var d = km({ lat: lat, lng: lng }, byLga[k]);
        if (d < bd) { bd = d; best = byLga[k]; }
      });
      return { lga: best, km: bd };
    },
    label: function (stateId, lgaId, area) {
      var s = byState[stateId], l = byLga[stateId + '/' + lgaId];
      return [area && l && area === l.name ? '' : area, l && l.name, s && s.name].filter(Boolean).join(', ');
    }
  };
})();
