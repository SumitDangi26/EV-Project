// ================================================================
// EV Charge India — App Controller
// ================================================================
(function () {
  let map, markers = {}, activeStation = null, selectedSlot = null, userLocation = null;
  const stations = EVData.getStations();

  // ---- Init Map ----
  function initMap() {
    map = L.map('map', { zoomControl: false, center: [20.5937, 78.9629], zoom: 5 });
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '©OpenStreetMap ©CartoDB', maxZoom: 19
    }).addTo(map);
    addAllMarkers();
    map.on('click', () => closePanel());
  }

  function makeIcon(status) {
    const colors = { available: '#00FF87', limited: '#FFB800', full: '#FF4757' };
    const c = colors[status] || '#00FF87';
    return L.divIcon({
      className: '',
      html: `<div style="width:34px;height:34px;border-radius:50%;background:${c};border:3px solid #050B18;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,.5),0 0 10px ${c}55;cursor:pointer;"><i class="fa-solid fa-bolt" style="color:#050B18;font-size:14px;"></i></div>`,
      iconSize: [34, 34], iconAnchor: [17, 17], popupAnchor: [0, -20]
    });
  }

  function addAllMarkers() {
    stations.forEach(st => {
      const status = EVData.getStationStatus(st);
      const avail  = EVData.getAvailableCount(st);
      const m = L.marker([st.lat, st.lng], { icon: makeIcon(status) }).addTo(map);
      m.bindPopup(`
        <div style="font-family:'Outfit',sans-serif;min-width:180px;">
          <div style="font-size:14px;font-weight:700;margin-bottom:4px;">${st.name}</div>
          <div style="font-size:12px;color:rgba(255,255,255,.5);margin-bottom:8px;">${st.city}</div>
          <div style="display:flex;align-items:center;gap:6px;font-size:12px;">
            <span style="color:${status==='full'?'#FF4757':status==='limited'?'#FFB800':'#00FF87'};font-weight:700;">${avail}/${st.slots.length}</span>
            <span style="color:rgba(255,255,255,.5);">slots available</span>
          </div>
          <button onclick="window.selectStation('${st.id}')" style="margin-top:10px;width:100%;padding:8px;background:linear-gradient(135deg,#00FF87,#60EFFF);border:none;border-radius:8px;color:#050B18;font-weight:700;font-size:13px;cursor:pointer;font-family:'Outfit',sans-serif;">View & Book</button>
        </div>`);
      m.on('click', () => selectStation(st.id));
      markers[st.id] = m;
    });
  }

  function refreshMarkers() {
    stations.forEach(st => {
      const m = markers[st.id];
      if (m) m.setIcon(makeIcon(EVData.getStationStatus(st)));
    });
  }

  // ---- Station Selection ----
  window.selectStation = function(id) {
    activeStation = EVData.getStation(id);
    if (!activeStation) return;
    document.querySelectorAll('.station-card').forEach(c => c.classList.remove('active'));
    const card = document.querySelector(`.station-card[data-id="${id}"]`);
    if (card) { card.classList.add('active'); card.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    map.setView([activeStation.lat, activeStation.lng], 14, { animate: true });
    markers[id]?.openPopup();
    renderPanel(activeStation);
    openPanel();
  };

  function renderPanel(st) {
    const avail = EVData.getAvailableCount(st);
    const status = EVData.getStationStatus(st);
    const statusColor = status === 'full' ? 'var(--red)' : status === 'limited' ? 'var(--amber)' : 'var(--green)';
    const statusLabel = status === 'full' ? 'Full' : status === 'limited' ? 'Limited' : 'Available';
    const stars = '★'.repeat(Math.round(st.rating)) + '☆'.repeat(5 - Math.round(st.rating));
    const amenityIcons = { 'WiFi':'fa-wifi','Café':'fa-mug-hot','Restroom':'fa-restroom','Security':'fa-shield-halved','Parking':'fa-square-parking','EV Service':'fa-screwdriver-wrench','Valet':'fa-car-side','Lounge':'fa-couch','Mall Access':'fa-store','Food Court':'fa-utensils' };

    document.getElementById('panel-title').textContent = st.name;
    document.getElementById('station-detail').innerHTML = `
      <div class="sd-hero">
        <i class="fa-solid fa-charging-station sd-hero-icon"></i>
        <div class="sd-hero-badge"><span class="badge" style="background:${statusColor}22;color:${statusColor};border:1px solid ${statusColor}44;font-size:11px;">⚡ ${statusLabel}</span></div>
        <div class="sd-hero-network">${st.network}</div>
      </div>
      <div>
        <div class="sd-name">${st.name}</div>
        <div class="sd-addr"><i class="fa-solid fa-location-dot" style="color:var(--green)"></i>${st.address}</div>
      </div>
      <div class="sd-rating">
        <span class="stars">${stars}</span>
        <span style="font-weight:700;">${st.rating}</span>
        <span style="color:var(--txt-secondary);font-size:13px;">(${st.reviews} reviews)</span>
      </div>
      <div class="sd-info-grid">
        <div class="sd-info-card">
          <div class="sd-info-label">Available</div>
          <div class="sd-info-value" style="color:${statusColor}">${avail}/${st.slots.length}</div>
        </div>
        <div class="sd-info-card">
          <div class="sd-info-label">Wait Time</div>
          <div class="sd-info-value">${avail > 0 ? '0 min' : Math.floor(Math.random()*20+5)+' min'}</div>
        </div>
        <div class="sd-info-card">
          <div class="sd-info-label">Hours</div>
          <div class="sd-info-value" style="font-size:13px;">${st.hours}</div>
        </div>
        <div class="sd-info-card">
          <div class="sd-info-label">Phone</div>
          <div class="sd-info-value" style="font-size:12px;">${st.phone}</div>
        </div>
      </div>
      <div class="slots-section">
        <h4><i class="fa-solid fa-plug" style="color:var(--green);margin-right:6px;"></i>Charging Slots</h4>
        <div class="slots-grid">${st.slots.map(s => `
          <div class="slot-card ${s.status}" onclick="window.slotClick('${s.id}')">
            <div class="slot-status-indicator"></div>
            <div class="slot-num">Slot #${s.number}</div>
            <div class="slot-type">${s.type}</div>
            <div class="slot-power">${s.power}</div>
            <div class="slot-price">₹${s.pricePerKwh}/kWh</div>
            ${s.minsLeft ? `<div class="slot-timer">~${s.minsLeft}m left</div>` : ''}
          </div>`).join('')}
        </div>
      </div>
      <div>
        <h4 style="font-size:13px;font-weight:600;margin-bottom:8px;"><i class="fa-solid fa-star" style="color:var(--amber);margin-right:6px;"></i>Amenities</h4>
        <div class="amenities-row">${st.amenities.map(a => `<div class="amenity-chip"><i class="fa-solid ${amenityIcons[a]||'fa-circle-check'}" style="font-size:11px;color:var(--green);"></i>${a}</div>`).join('')}</div>
      </div>`;
  }

  window.slotClick = function(slotId) {
    if (!activeStation) return;
    const slot = activeStation.slots.find(s => s.id === slotId);
    if (!slot || slot.status !== 'available') { showToast('This slot is not available', 'error'); return; }
    selectedSlot = slot;
    document.querySelectorAll('.slot-card').forEach(c => c.style.outline = 'none');
    const el = document.querySelector(`.slot-card[onclick="window.slotClick('${slotId}')"]`);
    if (el) el.style.outline = '2px solid var(--green)';
    openBookingModal();
  };

  // ---- Panel ----
  function openPanel() {
    const p = document.getElementById('panel-right');
    p.classList.remove('hidden', 'mobile-open');
    void p.offsetWidth;
    p.classList.add('mobile-open');
    p.classList.remove('hidden');
  }
  function closePanel() {
    document.getElementById('panel-right').classList.add('hidden');
    document.querySelectorAll('.station-card').forEach(c => c.classList.remove('active'));
    activeStation = null;
  }

  // ---- Sidebar rendering ----
  function renderStationList(list) {
    const container = document.getElementById('station-list');
    document.getElementById('sidebar-count').textContent = `${list.length} station${list.length !== 1 ? 's' : ''} found`;
    if (!list.length) {
      container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-plug-circle-xmark"></i><p>No stations match your filters</p></div>`;
      return;
    }
    container.innerHTML = list.map(st => {
      const avail = EVData.getAvailableCount(st);
      const status = EVData.getStationStatus(st);
      const pct = Math.round((avail / st.slots.length) * 100);
      const fillColor = status === 'full' ? 'var(--red)' : status === 'limited' ? 'var(--amber)' : 'var(--green)';
      const iconColor = status === 'full' ? 'rgba(255,71,87,0.15)' : status === 'limited' ? 'rgba(255,184,0,0.15)' : 'rgba(0,255,135,0.15)';
      const dist = userLocation ? (EVData.distanceBetween(userLocation.lat, userLocation.lng, st.lat, st.lng)).toFixed(1) + ' km' : st.city;
      return `<div class="station-card" data-id="${st.id}" onclick="selectStation('${st.id}')">
        <div class="sc-top">
          <div class="sc-icon" style="background:${iconColor}"><i class="fa-solid fa-charging-station" style="color:${fillColor};font-size:18px;"></i></div>
          <div class="sc-info">
            <div class="sc-name">${st.name}</div>
            <div class="sc-addr"><i class="fa-solid fa-location-dot" style="font-size:10px;"></i> ${st.address.split(',')[0]}, ${st.city}</div>
          </div>
        </div>
        <div class="sc-meta">
          <span class="sc-meta-item"><i class="fa-solid fa-plug"></i>${avail}/${st.slots.length} free</span>
          <span class="sc-meta-item"><i class="fa-solid fa-location-dot"></i>${dist}</span>
          <span class="sc-meta-item"><i class="fa-solid fa-star" style="color:var(--amber)"></i>${st.rating}</span>
          <div class="sc-availability">
            <div class="avail-bar"><div class="avail-fill" style="width:${pct}%;background:${fillColor};"></div></div>
          </div>
        </div>
      </div>`;
    }).join('');
  }

  function renderBookingsList() {
    const bookings = EVData.getBookings();
    const container = document.getElementById('bookings-list');
    document.getElementById('notif-count').textContent = bookings.filter(b => b.status === 'confirmed').length;
    if (!bookings.length) {
      container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-calendar-xmark"></i><p>No bookings yet.<br/>Find a station and book your first slot!</p></div>`;
      return;
    }
    container.innerHTML = bookings.map(b => {
      const st = EVData.getStation(b.stationId);
      const statusColor = b.status === 'confirmed' ? 'var(--green)' : b.status === 'cancelled' ? 'var(--red)' : 'var(--amber)';
      return `<div class="booking-item">
        <div class="bi-top">
          <div><div class="bi-id">${b.id}</div><div class="bi-name">${st ? st.name : 'Station'}</div></div>
          <span class="badge" style="background:${statusColor}22;color:${statusColor};border:1px solid ${statusColor}44;">${b.status}</span>
        </div>
        <div class="bi-details">
          <span><i class="fa-solid fa-plug" style="color:var(--green)"></i> ${b.slotType}</span>
          <span><i class="fa-solid fa-clock" style="color:var(--cyan)"></i> ${b.duration} min</span>
          <span><i class="fa-solid fa-car"></i> ${b.vehicleNumber}</span>
        </div>
        ${b.status === 'confirmed' ? `<div class="bi-actions"><button class="btn btn-danger" style="font-size:12px;padding:6px 12px;" onclick="window.cancelBooking('${b.id}')"><i class="fa-solid fa-xmark"></i> Cancel</button><button class="btn btn-outline" style="font-size:12px;padding:6px 12px;" onclick="window.navigateTo('${b.stationId}')"><i class="fa-solid fa-route"></i> Navigate</button></div>` : ''}
      </div>`;
    }).join('');
  }

  // ---- Booking Modal ----
  function openBookingModal() {
    if (!activeStation) return;
    document.getElementById('booking-step-1').style.display = 'block';
    document.getElementById('booking-step-2').style.display = 'none';
    document.getElementById('booking-station-name').textContent = activeStation.name + ' · ' + activeStation.city;
    // Slot grid
    const grid = document.getElementById('slot-select-grid');
    grid.innerHTML = activeStation.slots.map(s => `
      <div class="slot-select-card ${s.status !== 'available' ? 'disabled' : ''} ${selectedSlot && selectedSlot.id === s.id ? 'selected' : ''}"
           data-slot-id="${s.id}" onclick="window.selectBookingSlot('${s.id}')">
        <div style="font-size:10px;color:var(--txt-muted);margin-bottom:2px;">#${s.number}</div>
        <div style="font-size:12px;font-weight:700;">${s.type.replace(' Level 2','').replace(' Fast','')}</div>
        <div style="font-size:11px;color:var(--txt-secondary);">${s.power}</div>
        <div style="font-size:11px;color:var(--green);font-weight:600;">₹${s.pricePerKwh}/kWh</div>
        ${s.status !== 'available' ? `<div style="font-size:10px;color:var(--red);">${s.status}</div>` : ''}
      </div>`).join('');
    // Default datetime
    const now = new Date(); now.setMinutes(now.getMinutes() + 5);
    document.getElementById('booking-datetime').value = now.toISOString().slice(0,16);
    updateBookingSummary();
    document.getElementById('booking-modal').classList.add('open');
  }

  window.selectBookingSlot = function(slotId) {
    const slot = activeStation?.slots.find(s => s.id === slotId);
    if (!slot || slot.status !== 'available') return;
    selectedSlot = slot;
    document.querySelectorAll('.slot-select-card').forEach(c => c.classList.remove('selected'));
    document.querySelector(`.slot-select-card[data-slot-id="${slotId}"]`)?.classList.add('selected');
    updateBookingSummary();
  };

  function updateBookingSummary() {
    const summary = document.getElementById('booking-summary');
    if (!selectedSlot) { summary.style.display = 'none'; return; }
    const dur = parseInt(document.getElementById('booking-duration').value);
    const kwhEst = (selectedSlot.power.replace('kW','').trim() * (dur/60)).toFixed(1);
    const cost = (kwhEst * selectedSlot.pricePerKwh).toFixed(0);
    document.getElementById('bs-slot').textContent = `#${selectedSlot.number}`;
    document.getElementById('bs-type').textContent = selectedSlot.type;
    document.getElementById('bs-power').textContent = selectedSlot.power;
    document.getElementById('bs-duration').textContent = dur + ' min';
    document.getElementById('bs-rate').textContent = `₹${selectedSlot.pricePerKwh}/kWh`;
    document.getElementById('bs-cost').textContent = `₹${cost} (est. ${kwhEst} kWh)`;
    summary.style.display = 'block';
  }

  function closeBookingModal() {
    document.getElementById('booking-modal').classList.remove('open');
    selectedSlot = null;
  }

  function confirmBooking() {
    if (!selectedSlot) { showToast('Please select a slot first', 'error'); return; }
    const vehicle = document.getElementById('booking-vehicle').value.trim();
    const model   = document.getElementById('booking-model').value.trim();
    if (!vehicle) { showToast('Please enter your vehicle number', 'error'); return; }
    const dur = parseInt(document.getElementById('booking-duration').value);
    const booking = EVData.createBooking({
      stationId: activeStation.id,
      slotId: selectedSlot.id,
      slotType: selectedSlot.type,
      duration: dur,
      vehicleNumber: vehicle,
      vehicleModel: model || 'EV',
      pricePerKwh: selectedSlot.pricePerKwh,
    });
    // Show confirmation
    document.getElementById('booking-step-1').style.display = 'none';
    document.getElementById('booking-step-2').style.display = 'block';
    document.getElementById('confirm-booking-id').textContent = booking.id;
    drawQR(booking.qrCode);
    document.getElementById('confirm-summary').innerHTML = `
      <div class="booking-summary-row"><span>Station</span><span>${activeStation.name}</span></div>
      <div class="booking-summary-row"><span>Slot</span><span>#${selectedSlot.number} — ${selectedSlot.type}</span></div>
      <div class="booking-summary-row"><span>Vehicle</span><span>${vehicle}</span></div>
      <div class="booking-summary-row"><span>Duration</span><span>${dur} min</span></div>`;
    showToast('Booking confirmed! ' + booking.id, 'success');
    renderStationList(getFilteredStations());
    renderBookingsList();
    if (activeStation) renderPanel(activeStation);
  }

  function drawQR(code) {
    const canvas = document.getElementById('qr-canvas');
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 120, 120);
    ctx.fillStyle = '#000000';
    const seed = code.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const rand = (n) => { let x = Math.sin(seed + n) * 10000; return x - Math.floor(x); };
    for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) {
      if (rand(i * 14 + j) > 0.5) ctx.fillRect(5 + i * 8, 5 + j * 8, 7, 7);
    }
    // Corner markers
    [[5,5],[85,5],[5,85]].forEach(([x,y]) => {
      ctx.fillStyle = '#000'; ctx.fillRect(x,y,21,21);
      ctx.fillStyle = '#fff'; ctx.fillRect(x+3,y+3,15,15);
      ctx.fillStyle = '#000'; ctx.fillRect(x+6,y+6,9,9);
    });
  }

  // ---- Navigate ----
  window.navigateTo = function(stationId) {
    const st = EVData.getStation(stationId) || activeStation;
    if (!st) return;
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${st.lat},${st.lng}&travelmode=driving`, '_blank');
  };

  window.cancelBooking = function(bookingId) {
    EVData.cancelBooking(bookingId);
    renderBookingsList();
    showToast('Booking cancelled. Refund initiated.', 'info');
    if (activeStation) renderPanel(activeStation);
    renderStationList(getFilteredStations());
  };

  // ---- Filters ----
  let currentFilter = 'all', currentCharger = 'all', currentCity = 'all', searchQuery = '';

  function getFilteredStations() {
    return stations.filter(st => {
      const status = EVData.getStationStatus(st);
      const passFilter = currentFilter === 'all' || status === currentFilter;
      const passCharger = currentCharger === 'all' || st.slots.some(s => s.type === currentCharger);
      const passCity = currentCity === 'all' || st.city === currentCity;
      const passSearch = !searchQuery || st.name.toLowerCase().includes(searchQuery) || st.city.toLowerCase().includes(searchQuery) || st.network.toLowerCase().includes(searchQuery);
      return passFilter && passCharger && passCity && passSearch;
    });
  }

  function applyFilters() {
    const filtered = getFilteredStations();
    renderStationList(filtered);
    // dim non-matching markers
    stations.forEach(st => {
      const m = markers[st.id];
      if (m) m.setOpacity(filtered.includes(st) ? 1 : 0.2);
    });
  }

  // ---- Toast ----
  function showToast(msg, type = 'info') {
    const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info' };
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    t.innerHTML = `<i class="fa-solid ${icons[type]} toast-icon"></i><span class="toast-msg">${msg}</span>`;
    document.getElementById('toast-container').appendChild(t);
    setTimeout(() => t.remove(), 4000);
  }
  window.showToast = showToast;

  // ---- Location ----
  function locateUser() {
    if (!navigator.geolocation) { showToast('Geolocation not supported', 'error'); return; }
    showToast('Detecting your location…', 'info');
    navigator.geolocation.getCurrentPosition(pos => {
      userLocation = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      map.setView([userLocation.lat, userLocation.lng], 12, { animate: true });
      L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 10, fillColor: '#60EFFF', fillOpacity: 0.8, color: '#fff', weight: 2
      }).addTo(map).bindPopup('📍 You are here');
      renderStationList(getFilteredStations());
      showToast('Location found! Showing nearby stations.', 'success');
    }, () => showToast('Could not get location. Showing all stations.', 'error'));
  }

  // ---- Real-time simulation ----
  let secondsSinceUpdate = 0;
  EVData.startSimulation(() => {
    secondsSinceUpdate = 0;
    refreshMarkers();
    renderStationList(getFilteredStations());
    if (activeStation) renderPanel(activeStation);
  });
  setInterval(() => {
    secondsSinceUpdate++;
    document.getElementById('refresh-label').textContent =
      secondsSinceUpdate < 5 ? 'Live · updated just now' : `Live · ${secondsSinceUpdate}s ago`;
  }, 1000);

  // ---- Tab switching ----
  document.getElementById('sidebar-tabs').addEventListener('click', e => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    document.querySelectorAll('#sidebar-tabs .tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    document.getElementById('station-list').style.display   = tab === 'stations' ? '' : 'none';
    document.getElementById('bookings-list').style.display  = tab === 'bookings' ? '' : 'none';
    document.getElementById('filter-section').style.display = tab === 'stations' ? '' : 'none';
    document.getElementById('sidebar-count').style.display  = tab === 'stations' ? '' : 'none';
    if (tab === 'bookings') renderBookingsList();
  });

  // ---- Event Listeners ----
  document.getElementById('sidebar-toggle').addEventListener('click', () => {
    document.getElementById('sidebar-left').classList.toggle('mobile-open');
  });
  document.getElementById('locate-btn').addEventListener('click', locateUser);
  document.getElementById('panel-close').addEventListener('click', closePanel);
  document.getElementById('nav-btn').addEventListener('click', () => activeStation && navigateTo(activeStation.id));
  document.getElementById('book-btn').addEventListener('click', () => activeStation && openBookingModal());
  document.getElementById('booking-modal-close').addEventListener('click', closeBookingModal);
  document.getElementById('confirm-booking-btn').addEventListener('click', confirmBooking);
  document.getElementById('close-confirm-btn').addEventListener('click', closeBookingModal);
  document.getElementById('view-bookings-btn').addEventListener('click', () => {
    closeBookingModal();
    document.querySelector('#sidebar-tabs .tab-btn[data-tab="bookings"]').click();
  });
  document.getElementById('booking-modal').addEventListener('click', e => {
    if (e.target === document.getElementById('booking-modal')) closeBookingModal();
  });
  document.getElementById('booking-duration').addEventListener('change', updateBookingSummary);
  document.getElementById('user-btn').addEventListener('click', () => {
    document.querySelector('#sidebar-tabs .tab-btn[data-tab="bookings"]').click();
    document.getElementById('sidebar-left').classList.add('mobile-open');
  });
  document.getElementById('notif-btn').addEventListener('click', () => {
    document.querySelector('#sidebar-tabs .tab-btn[data-tab="bookings"]').click();
  });

  // Availability filters
  document.getElementById('availability-filters').addEventListener('click', e => {
    const chip = e.target.closest('.filter-chip');
    if (!chip) return;
    document.querySelectorAll('#availability-filters .filter-chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    currentFilter = chip.dataset.filter;
    applyFilters();
  });
  document.getElementById('charger-filter').addEventListener('change', e => { currentCharger = e.target.value; applyFilters(); });
  document.getElementById('city-filter').addEventListener('change', e => { currentCity = e.target.value; applyFilters(); });
  document.getElementById('search-input').addEventListener('input', e => { searchQuery = e.target.value.toLowerCase().trim(); applyFilters(); });

  // Map controls
  document.getElementById('zoom-in').addEventListener('click', () => map.zoomIn());
  document.getElementById('zoom-out').addEventListener('click', () => map.zoomOut());
  document.getElementById('fit-all').addEventListener('click', () => {
    const bounds = L.latLngBounds(stations.map(s => [s.lat, s.lng]));
    map.fitBounds(bounds, { padding: [40, 40] });
  });

  // ---- Boot ----
  initMap();
  renderStationList(stations);
  renderBookingsList();
  document.getElementById('notif-count').textContent = EVData.getBookings().filter(b=>b.status==='confirmed').length || 0;
})();
