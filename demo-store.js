/* RideRight demo store: browser-only "database" (localStorage). No server, no real messages are ever sent. */
(function () {
  'use strict';
  var KEY = 'rideright_store_v1';
  var DRIVER_STATUSES = ['Available', 'Unavailable', 'On a Ride', 'Under Maintenance'];
  var BOOKING_STATUSES = ['Pending', 'Confirmed', 'In progress', 'Completed', 'Cancelled'];
  var VEHICLE_TYPES = ['Saloon', 'SUV', 'Limousine'];
  var VEHICLE_STATUSES = ['Available', 'Unavailable', 'Under Maintenance'];
  var LOCATIONS = ['GRA', 'Ugbowo', 'Ikpoba Hill', 'Uselu', 'Airport Road', 'Sapele Road', 'Ring Road', 'Oka', 'Aduwawa', 'Ekosodin'];

  var listeners = [];
  var mem = null;
  var state = null;

  function defaultVehicles() {
    function v(id, name, type, seats, a, b) { return { id: id, name: name, type: type, seats: seats, priceMin: a, priceMax: b, status: 'Available', demo: false }; }
    return [
      v('VEH-1', 'Toyota Camry', 'Saloon', '5', 100000, 120000),
      v('VEH-2', 'Toyota Corolla', 'Saloon', '5', 100000, 120000),
      v('VEH-3', 'Honda Accord', 'Saloon', '5', 100000, 120000),
      v('VEH-4', 'Toyota Highlander', 'SUV', 'up to 7', 110000, 160000),
      v('VEH-5', 'Toyota Prado', 'SUV', 'up to 7', 165000, 350000),
      v('VEH-6', 'Lexus RX', 'SUV', '5', 165000, 350000),
      v('VEH-7', 'Stretch Limousine', 'Limousine', 'varies', 250000, 550000)
    ];
  }
  function blank() {
    return {
      v: 1, demoMode: true, drivers: [], customers: [], bookings: [], requests: [], vehicles: defaultVehicles(), activity: [],
      settings: { company: 'RideRight Car Hire', owner: 'Mr Efe Okoro', address: 'Airport Road, Benin City', phone: '0805 205 2880', whatsapp: '2348052052880', email: '', hours: 'Mon to Sun, 7am to 9pm' },
      seq: { bkr: 0, req: 0, veh: 100, drv: 100 }
    };
  }
  function load() {
    var raw = null;
    try { raw = window.localStorage.getItem(KEY); } catch (e) { raw = mem; }
    if (raw) { try { var s = JSON.parse(raw); if (s && s.v === 1) { var b = blank(); for (var k in b) if (!(k in s)) s[k] = b[k]; return s; } } catch (e) {} }
    return blank();
  }
  function save() {
    var raw = JSON.stringify(state);
    mem = raw;
    try { window.localStorage.setItem(KEY, raw); } catch (e) {}
    emit();
  }
  function emit() { listeners.slice().forEach(function (f) { try { f(); } catch (e) {} }); }
  function log(msg) { state.activity.unshift({ t: Date.now(), msg: msg }); if (state.activity.length > 40) state.activity.length = 40; }
  function vis(a) { return state.demoMode ? a.slice() : a.filter(function (x) { return !x.demo; }); }
  function isoDay(offset) { var d = new Date(); d.setDate(d.getDate() + offset); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function find(arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; }
  function roundTo(n, step) { return Math.round(n / step) * step; }

  /* ---------- fictional seed data ---------- */
  var D_NAMES = [
    ['Chukwuemeka Obi', 'Toyota Camry', 'Saloon', 'GRA', 'Available'],
    ['Osaretin Igbinedion', 'Toyota Highlander', 'SUV', 'Ugbowo', 'On a Ride'],
    ['Aisha Bello', 'Honda Accord', 'Saloon', 'Ikpoba Hill', 'Available'],
    ['Tunde Adebayo', 'Toyota Prado', 'SUV', 'Airport Road', 'On a Ride'],
    ['Ifeanyi Nwosu', 'Toyota Corolla', 'Saloon', 'Sapele Road', 'Unavailable'],
    ['Efosa Aigbe', 'Lexus RX 350', 'SUV', 'Uselu', 'Available'],
    ['Blessing Eweka', 'Stretch Limousine', 'Limousine', 'Ring Road', 'Available'],
    ['Kelvin Omoregie', 'Toyota Camry', 'Saloon', 'Oka', 'Unavailable'],
    ['Moses Ogbeide', 'Toyota Highlander', 'SUV', 'Aduwawa', 'Under Maintenance'],
    ['Peter Ekhator', 'Honda Accord', 'Saloon', 'Ekosodin', 'On a Ride']
  ];
  var RATINGS = [4.8, 4.6, 4.9, 4.7, 4.5, 4.8, 4.9, 4.6, 4.4, 4.7];
  var C_NAMES = ['Grace Idemudia', 'Daniel Okafor', 'Ngozi Eze', 'Ibrahim Musa', 'Folake Adeyemi', 'Osagie Uwaifo', 'Chiamaka Obiora', 'Emmanuel Edo', 'Hauwa Garba', 'Segun Balogun', 'Amaka Nwankwo', 'Itohan Oviawe', 'Victor Aghedo', 'Zainab Lawal', 'Jude Erhabor', 'Precious Osagiede', 'Tosin Fashola', 'Kingsley Ugiagbe', 'Rita Okoro-Demo', 'Henry Asemota'];
  var B_ROWS = [
    [0, 0, 'Airport pickup', 'Benin Airport', 'GRA', -21, '09:30', 85000, 'Completed'],
    [1, 5, 'Daily hire', 'Uselu', 'Ring Road', -18, '10:00', 180000, 'Completed'],
    [2, 6, 'Wedding hire', 'Ikpoba Hill', 'Oka', -16, '11:00', 400000, 'Completed'],
    [3, 2, 'Airport pickup', 'Benin Airport', 'Ugbowo', -14, '14:15', 70000, 'Completed'],
    [4, 3, 'Daily hire', 'Sapele Road', 'Airport Road', -12, '08:00', 250000, 'Completed'],
    [5, 1, 'Daily hire', 'Ugbowo', 'Aduwawa', -9, '09:00', 130000, 'Completed'],
    [6, 7, 'Airport pickup', 'Benin Airport', 'Ekosodin', -7, '18:40', 90000, 'Cancelled'],
    [7, 4, 'Daily hire', 'Ring Road', 'Uselu', -5, '12:00', 110000, 'Completed'],
    [8, 8, 'Daily hire', 'Aduwawa', 'GRA', -3, '10:30', 140000, 'Completed'],
    [9, 1, 'Daily hire', 'Ugbowo', 'Sapele Road', 0, '08:30', 150000, 'In progress'],
    [10, 3, 'Daily hire', 'Ikpoba Hill', 'Airport Road', 0, '09:15', 280000, 'In progress'],
    [11, 9, 'Daily hire', 'Ekosodin', 'GRA', 0, '10:00', 105000, 'In progress'],
    [12, 0, 'Daily hire', 'GRA', 'Uselu', 2, '09:00', 100000, 'Confirmed'],
    [13, 5, 'Wedding hire', 'Sapele Road', 'Oka', 4, '10:00', 220000, 'Confirmed'],
    [14, null, 'Airport pickup', 'Benin Airport', 'Ring Road', 6, '16:30', 95000, 'Pending']
  ];
  var R_ROWS = [
    ['Osas Ehigie', 'Airport pickup', 'Saloon', 'Benin Airport', 'Uselu', 4],
    ['Nneka Anyanwu', 'Daily hire', 'SUV', 'GRA', 'Airport Road', 9],
    ['Yusuf Danjuma', 'Wedding hire', 'Limousine', 'Ugbowo', 'Oka', 17],
    ['Bisi Olawale', 'Daily hire', 'Saloon', 'Ring Road', 'Aduwawa', 26]
  ];

  function stripDemo() {
    ['drivers', 'customers', 'bookings', 'requests', 'vehicles'].forEach(function (k) { state[k] = state[k].filter(function (x) { return !x.demo; }); });
  }
  function pad(n, w) { return String(n).padStart(w, '0'); }

  var api = {
    DRIVER_STATUSES: DRIVER_STATUSES, BOOKING_STATUSES: BOOKING_STATUSES, VEHICLE_TYPES: VEHICLE_TYPES, VEHICLE_STATUSES: VEHICLE_STATUSES, LOCATIONS: LOCATIONS,

    subscribe: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; },
    demoMode: function () { return !!state.demoMode; },
    setDemoMode: function (on) { state.demoMode = !!on; log('Demo mode turned ' + (on ? 'ON' : 'OFF')); save(); },
    /* first visit to the staff pages: load the demo data once so the dashboard is never empty. Reset still empties it. */
    autoSeed: function () {
      if (state.autoSeeded) return;
      state.autoSeeded = true;
      if (!api.hasDemo()) api.generateDemo(); else save();
    },
    hasDemo: function () { return state.drivers.some(function (d) { return d.demo; }); },

    /* Step 1: generate / reset */
    generateDemo: function () {
      stripDemo();
      var now = Date.now();
      D_NAMES.forEach(function (r, i) {
        state.drivers.push({ id: 'DRV-' + pad(i + 1, 3), name: r[0], vehicle: r[1], vehicleType: r[2], location: r[3], status: r[4], rating: RATINGS[i], plate: 'DEMO ' + (101 + i), phone: 'DEMO-' + pad(i + 1, 3), demo: true, updated: now });
      });
      C_NAMES.forEach(function (n, i) {
        state.customers.push({ id: 'CUS-' + pad(i + 1, 3), name: n, phone: '0800 000 ' + pad(i + 1, 4), area: LOCATIONS[i % LOCATIONS.length], demo: true });
      });
      B_ROWS.forEach(function (r, i) {
        state.bookings.push({ id: 'BK-' + (1001 + i), customerId: 'CUS-' + pad(r[0] + 1, 3), driverId: r[1] === null ? null : 'DRV-' + pad(r[1] + 1, 3), service: r[2], pickup: r[3], destination: r[4], date: isoDay(r[5]), time: r[6], price: r[7], status: r[8], demo: true });
      });
      R_ROWS.forEach(function (r, i) {
        state.requests.push({ id: 'REQ-D' + (i + 1), name: r[0], phone: '0800 000 ' + pad(900 + i, 4), service: r[1], vehicleType: r[2], pickup: r[3], destination: r[4], date: isoDay(0), time: '', note: '', status: 'Requesting', createdAt: now - r[5] * 60000, demo: true });
      });
      state.activity = [];
      log('DEMO data generated: 10 drivers, 20 customers, 15 bookings, 4 requests');
      save();
    },
    resetDemo: function () {
      stripDemo();
      state.activity = [];
      log('DEMO data reset (all fictional records removed)');
      save();
    },

    /* getters (hide demo records when demo mode is off) */
    drivers: function () { return vis(state.drivers); },
    customers: function () { return vis(state.customers); },
    bookings: function () { return vis(state.bookings); },
    requests: function () { return vis(state.requests).filter(function (r) { return r.status === 'Requesting'; }); },
    vehicles: function () { return vis(state.vehicles); },
    activity: function () { return state.activity.slice(); },
    settings: function () { return JSON.parse(JSON.stringify(state.settings)); },
    driver: function (id) { return find(state.drivers, id); },
    customer: function (id) { return find(state.customers, id); },
    booking: function (id) { return find(state.bookings, id); },

    stats: function () {
      var b = api.bookings(), d = api.drivers();
      var by = {}; BOOKING_STATUSES.forEach(function (s) { by[s] = 0; });
      var rev = 0, byType = {};
      b.forEach(function (x) {
        by[x.status] = (by[x.status] || 0) + 1;
        if (x.status === 'Completed') { rev += x.price; byType[x.service] = (byType[x.service] || 0) + x.price; }
      });
      var ds = {}; DRIVER_STATUSES.forEach(function (s) { ds[s] = 0; });
      d.forEach(function (x) { ds[x.status]++; });
      return { totalBookings: b.length, availableDrivers: ds['Available'], activeRides: by['In progress'], completedRides: by['Completed'], revenue: rev, bookingsByStatus: by, revenueByType: byType, driversByStatus: ds, openRequests: api.requests().length, totalDrivers: d.length, totalCustomers: api.customers().length };
    },
    /* Step 3: driver availability. Saves instantly; other open tabs update via the storage event. No messages are ever sent. */
    setDriverStatus: function (id, status, by) {
      var d = find(state.drivers, id);
      if (!d || DRIVER_STATUSES.indexOf(status) < 0) return false;
      if (d.status === status) return true;
      var old = d.status;
      d.status = status; d.updated = Date.now();
      var live = state.bookings.filter(function (b) { return b.driverId === id && b.status === 'In progress'; })[0];
      log(d.name + ': ' + old + ' → ' + status + ' (' + (by || 'admin') + ')' + (live && status !== 'On a Ride' ? ' · ' + live.id + ' is still marked In progress' : ''));
      save(); return true;
    },

    /* Step 2 actions */
    addRequest: function (r) {
      state.seq.req++;
      var req = { id: 'REQ-' + state.seq.req, name: r.name || '', phone: r.phone || '', service: r.service || '', vehicleType: r.vehicleType || '', vehicleName: r.vehicleName || '', pickup: r.pickup || '', destination: r.destination || '', date: r.date || '', time: r.time || '', note: r.note || '', source: r.source || 'website', status: 'Requesting', createdAt: Date.now(), demo: false };
      state.requests.unshift(req); log('New website request from ' + req.name); save(); return req;
    },
    dismissRequest: function (id) {
      var r = find(state.requests, id); if (!r) return false;
      r.status = 'Dismissed'; log('Request ' + id + ' dismissed'); save(); return true;
    },
    assignRequest: function (reqId, driverId) {
      var r = find(state.requests, reqId), d = find(state.drivers, driverId);
      if (!r || !d) return { ok: false, msg: 'Request or driver not found' };
      if (d.status !== 'Available') return { ok: false, msg: d.name + ' is not Available' };
      var c = null;
      state.customers.forEach(function (x) { if (!c && x.phone && x.phone === r.phone && !!x.demo === !!r.demo) c = x; });
      if (!c) {
        var n = state.customers.length + 1;
        c = { id: 'CUS-' + (r.demo ? 'D' : 'R') + pad(n, 3), name: r.name, phone: r.phone, area: r.pickup, demo: !!r.demo };
        state.customers.push(c);
      }
      var mids = state.vehicles.filter(function (v) { return v.type === (r.vehicleType || d.vehicleType); }).map(function (v) { return (v.priceMin + v.priceMax) / 2; });
      var price = mids.length ? roundTo(mids.reduce(function (a, b) { return a + b; }, 0) / mids.length, 5000) : 100000;
      var id;
      if (r.demo) { var mx = 1000; state.bookings.forEach(function (b) { if (/^BK-\d+$/.test(b.id)) mx = Math.max(mx, +b.id.slice(3)); }); id = 'BK-' + (mx + 1); }
      else { state.seq.bkr++; id = 'BKR-' + pad(state.seq.bkr, 3); }
      var b = { id: id, customerId: c.id, driverId: d.id, service: r.service || 'Daily hire', pickup: r.pickup, destination: r.destination || '-', date: r.date || isoDay(0), time: r.time || '', price: price, status: 'Confirmed', demo: !!r.demo };
      state.bookings.push(b); r.status = 'Assigned'; log(id + ' created for ' + c.name + ' with ' + d.name); save();
      return { ok: true, booking: b };
    },
    setBookingStatus: function (id, status) {
      var b = find(state.bookings, id); if (!b || BOOKING_STATUSES.indexOf(status) < 0) return false;
      b.status = status;
      var d = b.driverId ? find(state.drivers, b.driverId) : null;
      if (d) {
        if (status === 'In progress') { d.status = 'On a Ride'; d.updated = Date.now(); }
        else if ((status === 'Completed' || status === 'Cancelled') && d.status === 'On a Ride') { d.status = 'Available'; d.updated = Date.now(); }
      }
      log(id + ' marked ' + status); save(); return true;
    },
    addVehicle: function (v) {
      state.seq.veh++;
      var x = { id: 'VEH-' + state.seq.veh, name: v.name, type: v.type, seats: v.seats || '5', priceMin: +v.priceMin || 0, priceMax: +v.priceMax || 0, status: 'Available', demo: false };
      state.vehicles.push(x); log('Vehicle added: ' + x.name); save(); return x;
    },
    updateVehicle: function (id, patch) {
      var v = find(state.vehicles, id); if (!v) return false;
      ['name', 'type', 'seats', 'priceMin', 'priceMax', 'status'].forEach(function (k) { if (k in patch) v[k] = (k === 'priceMin' || k === 'priceMax') ? (+patch[k] || 0) : patch[k]; });
      log('Vehicle updated: ' + v.name); save(); return true;
    },
    removeVehicle: function (id) {
      var v = find(state.vehicles, id); if (!v) return false;
      state.vehicles = state.vehicles.filter(function (x) { return x.id !== id; }); log('Vehicle removed: ' + v.name); save(); return true;
    },
    saveSettings: function (s) {
      ['company', 'owner', 'address', 'phone', 'whatsapp', 'email', 'hours'].forEach(function (k) { if (k in s) state.settings[k] = String(s[k]).slice(0, 120); });
      log('Company details saved'); save();
    },
    fmt: function (n) { return '₦' + Number(n || 0).toLocaleString('en-NG'); }
  };

  state = load();
  window.addEventListener('storage', function (e) { if (e.key === KEY) { state = load(); emit(); } });
  window.RRStore = api;
  window.RRStore._internal = { get state() { return state; }, save: save, log: log, find: find, roundTo: roundTo, isoDay: isoDay, vis: vis, pad: pad };
})();
