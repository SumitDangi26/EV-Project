// ================================================================
// EV CHARGE INDIA - Core Data Layer
// ================================================================

const EVData = (() => {
  // ---- Slot Generator ----
  function generateSlots(stationId, dcCount, acCount, ccsCount) {
    const slots = [];
    let idx = 1;
    const types = [
      ...Array(dcCount).fill({ type: 'DC Fast', power: '150 kW', price: 18 }),
      ...Array(acCount).fill({ type: 'AC Level 2', power: '22 kW', price: 10 }),
      ...Array(ccsCount).fill({ type: 'CCS2', power: '50 kW', price: 14 }),
    ];
    types.forEach(t => {
      const r = Math.random();
      const status = r > 0.55 ? 'available' : r > 0.3 ? 'occupied' : 'reserved';
      const minsLeft = status !== 'available' ? Math.floor(Math.random() * 50) + 5 : null;
      slots.push({
        id: `${stationId}-S${String(idx).padStart(2, '0')}`,
        number: idx++,
        type: t.type,
        power: t.power,
        pricePerKwh: t.price,
        status,
        minsLeft,
        currentVehicle: status !== 'available' ? randomPlate() : null,
      });
    });
    return slots;
  }

  function randomPlate() {
    const states = ['MH', 'DL', 'KA', 'TN', 'GJ'];
    const s = states[Math.floor(Math.random() * states.length)];
    const n = Math.floor(Math.random() * 99) + 1;
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const l = letters[Math.floor(Math.random() * letters.length)] + letters[Math.floor(Math.random() * letters.length)];
    const num = String(Math.floor(Math.random() * 9000) + 1000);
    return `${s} ${String(n).padStart(2,'0')} ${l} ${num}`;
  }

  // ---- Station Database ----
  const stations = [
    {
      id: 'STA001', name: 'PowerGrid Hub — BKC',
      address: 'G Block, Bandra Kurla Complex, Mumbai, MH 400051',
      lat: 19.0596, lng: 72.8656, city: 'Mumbai',
      network: 'PowerGrid EV', rating: 4.8, reviews: 342,
      hours: '24/7', phone: '+91 98765 43210',
      amenities: ['WiFi', 'Café', 'Restroom', 'Security', 'EV Service'],
      slots: generateSlots('STA001', 4, 4, 2),
    },
    {
      id: 'STA002', name: 'Tata Power — Andheri',
      address: 'Andheri East, Mumbai, MH 400069',
      lat: 19.1136, lng: 72.8697, city: 'Mumbai',
      network: 'Tata Power EZ Charge', rating: 4.5, reviews: 218,
      hours: '06:00–23:00', phone: '+91 98765 43211',
      amenities: ['WiFi', 'Restroom', 'Parking'],
      slots: generateSlots('STA002', 2, 6, 2),
    },
    {
      id: 'STA003', name: 'ChargeZone — Powai',
      address: 'Hiranandani Gardens, Powai, Mumbai, MH 400076',
      lat: 19.1197, lng: 72.9050, city: 'Mumbai',
      network: 'ChargeZone', rating: 4.6, reviews: 185,
      hours: '24/7', phone: '+91 98765 43212',
      amenities: ['WiFi', 'Mall Access', 'Restroom', 'Security'],
      slots: generateSlots('STA003', 3, 5, 2),
    },
    {
      id: 'STA004', name: 'EESL Station — Connaught Place',
      address: 'Block F, Connaught Place, New Delhi 110001',
      lat: 28.6315, lng: 77.2167, city: 'Delhi',
      network: 'EESL EV', rating: 4.3, reviews: 412,
      hours: '24/7', phone: '+91 11 2341 5678',
      amenities: ['WiFi', 'Café', 'Restroom', 'Security'],
      slots: generateSlots('STA004', 4, 6, 2),
    },
    {
      id: 'STA005', name: 'Delta Power — Cyber City',
      address: 'DLF Cyber City Phase II, Gurugram, HR 122002',
      lat: 28.4963, lng: 77.0878, city: 'Gurugram',
      network: 'Delta Charge', rating: 4.7, reviews: 267,
      hours: '06:00–22:00', phone: '+91 98765 43214',
      amenities: ['WiFi', 'Café', 'Valet', 'Security'],
      slots: generateSlots('STA005', 5, 5, 2),
    },
    {
      id: 'STA006', name: 'BESCOM EV Hub — MG Road',
      address: 'MG Road, Bengaluru, KA 560001',
      lat: 12.9755, lng: 77.6065, city: 'Bengaluru',
      network: 'BESCOM EV', rating: 4.6, reviews: 378,
      hours: '24/7', phone: '+91 80 2356 7890',
      amenities: ['WiFi', 'Café', 'Restroom', 'Security'],
      slots: generateSlots('STA006', 4, 6, 2),
    },
    {
      id: 'STA007', name: 'Kazam EV — Whitefield',
      address: 'ITPL Road, Whitefield, Bengaluru, KA 560066',
      lat: 12.9716, lng: 77.7499, city: 'Bengaluru',
      network: 'Kazam EV', rating: 4.4, reviews: 156,
      hours: '07:00–23:00', phone: '+91 98765 43216',
      amenities: ['WiFi', 'Restroom', 'Food Court'],
      slots: generateSlots('STA007', 2, 6, 2),
    },
    {
      id: 'STA008', name: 'Zeon Charge — Anna Nagar',
      address: 'Anna Nagar 2nd Avenue, Chennai, TN 600040',
      lat: 13.0850, lng: 80.2101, city: 'Chennai',
      network: 'Zeon Charge', rating: 4.5, reviews: 203,
      hours: '24/7', phone: '+91 44 2345 6789',
      amenities: ['WiFi', 'Café', 'Restroom'],
      slots: generateSlots('STA008', 3, 5, 2),
    },
    {
      id: 'STA009', name: 'ADOR Welding — Hadapsar',
      address: 'Magarpatta City, Hadapsar, Pune, MH 411028',
      lat: 18.5089, lng: 73.9259, city: 'Pune',
      network: 'ChargeZone', rating: 4.7, reviews: 290,
      hours: '24/7', phone: '+91 20 2345 6789',
      amenities: ['WiFi', 'Café', 'Security', 'EV Service'],
      slots: generateSlots('STA009', 4, 4, 4),
    },
    {
      id: 'STA010', name: 'Fortum Charge — HITEC City',
      address: 'HITEC City, Hyderabad, TS 500081',
      lat: 17.4449, lng: 78.3823, city: 'Hyderabad',
      network: 'Fortum Charge & Drive', rating: 4.6, reviews: 321,
      hours: '24/7', phone: '+91 40 2345 6789',
      amenities: ['WiFi', 'Café', 'Restroom', 'Security'],
      slots: generateSlots('STA010', 4, 4, 2),
    },
    {
      id: 'STA011', name: 'Sun Mobility — CG Road',
      address: 'CG Road, Ahmedabad, GJ 380006',
      lat: 23.0225, lng: 72.5714, city: 'Ahmedabad',
      network: 'Sun Mobility', rating: 4.3, reviews: 178,
      hours: '08:00–22:00', phone: '+91 79 2345 6789',
      amenities: ['WiFi', 'Restroom'],
      slots: generateSlots('STA011', 2, 4, 2),
    },
    {
      id: 'STA012', name: 'EV Motors — Sector 18',
      address: 'Sector 18, Noida, UP 201301',
      lat: 28.5706, lng: 77.3219, city: 'Noida',
      network: 'PowerGrid EV', rating: 4.5, reviews: 241,
      hours: '24/7', phone: '+91 120 234 5678',
      amenities: ['WiFi', 'Mall Access', 'Restroom', 'Security'],
      slots: generateSlots('STA012', 3, 5, 2),
    },
    {
      id: 'STA013', name: 'EVZI Station — Baner',
      address: 'Baner Road, Pune, MH 411045',
      lat: 18.5590, lng: 73.7868, city: 'Pune',
      network: 'EVZI', rating: 4.4, reviews: 132,
      hours: '07:00–22:00', phone: '+91 20 3456 7890',
      amenities: ['WiFi', 'Café'],
      slots: generateSlots('STA013', 2, 4, 2),
    },
    {
      id: 'STA014', name: 'Reliance BP Pulse — Salt Lake',
      address: 'Salt Lake Sector V, Kolkata, WB 700091',
      lat: 22.5726, lng: 88.4324, city: 'Kolkata',
      network: 'BP Pulse', rating: 4.6, reviews: 197,
      hours: '24/7', phone: '+91 33 2345 6789',
      amenities: ['WiFi', 'Café', 'Restroom', 'Security'],
      slots: generateSlots('STA014', 3, 5, 2),
    },
    {
      id: 'STA015', name: 'Volvo EV Hub — Lavelle Road',
      address: 'Lavelle Road, Bengaluru, KA 560001',
      lat: 12.9669, lng: 77.5980, city: 'Bengaluru',
      network: 'Volvo Cars EV', rating: 4.9, reviews: 88,
      hours: '09:00–21:00', phone: '+91 80 3456 7890',
      amenities: ['WiFi', 'Lounge', 'Café', 'Valet', 'Security'],
      slots: generateSlots('STA015', 4, 2, 2),
    },
  ];

  // ---- Booking Store (in-memory + localStorage) ----
  let bookings = JSON.parse(localStorage.getItem('ev_bookings') || '[]');

  function saveBookings() {
    localStorage.setItem('ev_bookings', JSON.stringify(bookings));
  }

  function getStations() { return stations; }

  function getStation(id) { return stations.find(s => s.id === id); }

  function getAvailableCount(station) {
    return station.slots.filter(s => s.status === 'available').length;
  }

  function getStationStatus(station) {
    const avail = getAvailableCount(station);
    if (avail === 0) return 'full';
    if (avail <= 2) return 'limited';
    return 'available';
  }

  function distanceBetween(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  }

  function createBooking(data) {
    const booking = {
      id: 'BK' + Date.now(),
      ...data,
      status: 'confirmed',
      bookedAt: new Date().toISOString(),
      qrCode: Math.random().toString(36).substr(2, 10).toUpperCase(),
    };
    // Mark slot as reserved
    const station = getStation(data.stationId);
    if (station) {
      const slot = station.slots.find(s => s.id === data.slotId);
      if (slot) { slot.status = 'reserved'; slot.currentVehicle = data.vehicleNumber; }
    }
    bookings.unshift(booking);
    saveBookings();
    return booking;
  }

  function cancelBooking(bookingId) {
    const b = bookings.find(x => x.id === bookingId);
    if (b) {
      b.status = 'cancelled';
      const station = getStation(b.stationId);
      if (station) {
        const slot = station.slots.find(s => s.id === b.slotId);
        if (slot) { slot.status = 'available'; slot.currentVehicle = null; }
      }
      saveBookings();
    }
    return b;
  }

  function getBookings() { return bookings; }

  // ---- Real-time simulation ----
  function startSimulation(onUpdate) {
    setInterval(() => {
      stations.forEach(station => {
        station.slots.forEach(slot => {
          if (slot.status === 'occupied' && slot.minsLeft !== null) {
            slot.minsLeft = Math.max(0, slot.minsLeft - 1);
            if (slot.minsLeft === 0) {
              slot.status = 'available';
              slot.minsLeft = null;
              slot.currentVehicle = null;
            }
          }
          // Random availability changes (small chance each tick)
          if (Math.random() < 0.03) {
            if (slot.status === 'available') {
              slot.status = 'occupied';
              slot.minsLeft = Math.floor(Math.random() * 45) + 10;
              slot.currentVehicle = randomPlate();
            }
          }
        });
      });
      if (onUpdate) onUpdate(stations);
    }, 8000); // update every 8s
  }

  // ---- Analytics helpers ----
  function getAnalytics() {
    const totalSlots = stations.reduce((s, st) => s + st.slots.length, 0);
    const occupied = stations.reduce((s, st) => s + st.slots.filter(sl => sl.status !== 'available').length, 0);
    const totalBookings = bookings.length;
    const confirmed = bookings.filter(b => b.status === 'confirmed').length;
    return { totalSlots, occupied, totalBookings, confirmed, utilization: Math.round((occupied/totalSlots)*100) };
  }

  return { getStations, getStation, getAvailableCount, getStationStatus, distanceBetween, createBooking, cancelBooking, getBookings, startSimulation, getAnalytics };
})();
