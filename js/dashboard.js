// ================================================================
// EV Charge India — Admin Dashboard Controller
// ================================================================
(function () {
  const stations = EVData.getStations();
  const CHART_DEFAULTS = {
    color: 'rgba(255,255,255,0.6)',
    grid: 'rgba(255,255,255,0.06)',
    font: "'Outfit', sans-serif",
  };

  // ---- Chart.js Global Defaults ----
  Chart.defaults.color = CHART_DEFAULTS.color;
  Chart.defaults.font.family = CHART_DEFAULTS.font;
  Chart.defaults.borderColor = CHART_DEFAULTS.grid;

  // ---- Navigation ----
  const pages = ['overview', 'stations', 'bookings', 'analytics', 'revenue'];
  document.querySelectorAll('.dash-nav-item[data-page]').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      switchPage(item.dataset.page);
    });
  });

  function switchPage(pageId) {
    pages.forEach(p => {
      const el = document.getElementById('page-' + p);
      if (el) el.style.display = p === pageId ? '' : 'none';
    });
    document.querySelectorAll('.dash-nav-item').forEach(i => i.classList.remove('active'));
    document.querySelector(`.dash-nav-item[data-page="${pageId}"]`)?.classList.add('active');
    const titles = { overview: 'Dashboard Overview', stations: 'Station Management', bookings: 'Booking Management', analytics: 'Analytics & Insights', revenue: 'Revenue & Financials' };
    document.getElementById('page-title').textContent = titles[pageId] || pageId;
    if (pageId === 'bookings')  renderBookingsTable();
    if (pageId === 'stations')  renderStationsTable();
    if (pageId === 'analytics') renderAnalyticsCharts();
    if (pageId === 'revenue')   renderRevenueCharts();
  }

  // ---- KPI Helpers ----
  function getTotals() {
    const totalSlots = stations.reduce((s, st) => s + st.slots.length, 0);
    const occupied   = stations.reduce((s, st) => s + st.slots.filter(sl => sl.status !== 'available').length, 0);
    const available  = totalSlots - occupied;
    const bookings   = EVData.getBookings();
    const confirmed  = bookings.filter(b => b.status === 'confirmed').length;
    const revenue    = bookings.reduce((s, b) => {
      if (b.status !== 'confirmed') return s;
      const kWh = (b.duration / 60) * 50; // estimate
      return s + kWh * (b.pricePerKwh || 12);
    }, 0);
    return { totalSlots, occupied, available, confirmed, revenue, utilization: Math.round((occupied / totalSlots) * 100) };
  }

  function renderKPIs() {
    const t = getTotals();
    const cards = [
      { icon: 'fa-charging-station', iconBg: 'rgba(0,255,135,0.12)', iconColor: 'var(--green)',  label: 'Total Stations',   value: stations.length,          change: '+2', up: true },
      { icon: 'fa-plug-circle-bolt', iconBg: 'rgba(96,239,255,0.12)', iconColor: 'var(--cyan)',  label: 'Available Slots',  value: t.available,              change: 'Live', up: true },
      { icon: 'fa-calendar-check',   iconBg: 'rgba(124,58,237,0.12)', iconColor: '#A78BFA',      label: 'Active Bookings',  value: t.confirmed,              change: '+5', up: true },
      { icon: 'fa-gauge-high',       iconBg: 'rgba(255,184,0,0.12)',  iconColor: 'var(--amber)', label: 'Utilization',      value: t.utilization + '%',      change: t.utilization > 60 ? '▲' : '▼', up: t.utilization > 60 },
    ];
    document.getElementById('kpi-grid').innerHTML = cards.map(c => `
      <div class="kpi-card">
        <div class="kpi-top">
          <div class="kpi-icon" style="background:${c.iconBg}"><i class="fa-solid ${c.icon}" style="color:${c.iconColor}"></i></div>
          <div class="kpi-change ${c.up ? 'up' : 'down'}"><i class="fa-solid fa-arrow-${c.up?'up':'down'}"></i>${c.change}</div>
        </div>
        <div class="kpi-value">${c.value}</div>
        <div class="kpi-label">${c.label}</div>
      </div>`).join('');
  }

  function renderRevenueKPIs() {
    const bookings = EVData.getBookings().filter(b => b.status === 'confirmed');
    const est = bookings.reduce((s, b) => s + (b.duration/60)*50*(b.pricePerKwh||12), 0);
    const cards = [
      { icon:'fa-indian-rupee-sign', iconBg:'rgba(0,255,135,0.12)', iconColor:'var(--green)', label:'Est. Revenue', value:'₹'+est.toFixed(0), change:'+12%', up:true },
      { icon:'fa-receipt',           iconBg:'rgba(96,239,255,0.12)', iconColor:'var(--cyan)',  label:'Transactions', value: bookings.length, change:'+8', up:true },
      { icon:'fa-bolt',              iconBg:'rgba(255,184,0,0.12)',  iconColor:'var(--amber)', label:'Energy Sold (kWh)', value:(bookings.reduce((s,b)=>s+(b.duration/60)*50,0)).toFixed(0), change:'+15%', up:true },
      { icon:'fa-star',              iconBg:'rgba(124,58,237,0.12)', iconColor:'#A78BFA',      label:'Avg Rating',   value:'4.6 ★', change:'+0.2', up:true },
    ];
    document.getElementById('revenue-kpi').innerHTML = cards.map(c => `
      <div class="kpi-card">
        <div class="kpi-top">
          <div class="kpi-icon" style="background:${c.iconBg}"><i class="fa-solid ${c.icon}" style="color:${c.iconColor}"></i></div>
          <div class="kpi-change up"><i class="fa-solid fa-arrow-up"></i>${c.change}</div>
        </div>
        <div class="kpi-value" style="font-size:26px;">${c.value}</div>
        <div class="kpi-label">${c.label}</div>
      </div>`).join('');
  }

  // ---- Utilization Chart ----
  let chartUtil, chartPie, chartTrend, chartPeak, chartCity, chartForecast, chartRevenue, chartTxn;

  function renderUtilizationChart() {
    const labels = stations.map(s => s.name.split('—')[1]?.trim() || s.city);
    const avail  = stations.map(s => EVData.getAvailableCount(s));
    const occup  = stations.map(s => s.slots.filter(sl => sl.status !== 'available').length);
    const ctx = document.getElementById('utilization-chart').getContext('2d');
    if (chartUtil) chartUtil.destroy();
    chartUtil = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Available', data: avail, backgroundColor: 'rgba(0,255,135,0.7)', borderRadius: 6, borderSkipped: false },
          { label: 'Occupied',  data: occup, backgroundColor: 'rgba(255,71,87,0.6)',  borderRadius: 6, borderSkipped: false },
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'top', labels: { boxWidth: 12, padding: 16 } }, tooltip: { mode: 'index' } },
        scales: {
          x: { stacked: true, grid: { display: false }, ticks: { maxRotation: 45, font: { size: 10 } } },
          y: { stacked: true, grid: { color: CHART_DEFAULTS.grid }, ticks: { stepSize: 2 } }
        }
      }
    });
  }

  function renderPieChart() {
    const types = { 'DC Fast': 0, 'AC Level 2': 0, 'CCS2': 0 };
    stations.forEach(st => st.slots.forEach(s => { if (types[s.type] !== undefined) types[s.type]++; }));
    const ctx = document.getElementById('charger-pie').getContext('2d');
    const colors = ['rgba(0,255,135,0.8)', 'rgba(96,239,255,0.8)', 'rgba(124,58,237,0.8)'];
    if (chartPie) chartPie.destroy();
    chartPie = new Chart(ctx, {
      type: 'doughnut',
      data: { labels: Object.keys(types), datasets: [{ data: Object.values(types), backgroundColor: colors, borderWidth: 0, hoverOffset: 6 }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: '65%', plugins: { legend: { display: false } } }
    });
    const total = Object.values(types).reduce((a, b) => a + b, 0);
    document.getElementById('pie-legend').innerHTML = Object.entries(types).map(([k, v], i) =>
      `<div class="pie-legend-item"><div style="display:flex;align-items:center;"><div class="pie-legend-dot" style="background:${colors[i]}"></div>${k}</div><strong>${Math.round(v/total*100)}%</strong></div>`).join('');
  }

  function renderBookingTrendChart() {
    const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const data = [12, 19, 15, 25, 30, 42, 38];
    const ctx = document.getElementById('bookings-trend').getContext('2d');
    if (chartTrend) chartTrend.destroy();
    const gradient = ctx.createLinearGradient(0, 0, 0, 200);
    gradient.addColorStop(0, 'rgba(0,255,135,0.3)');
    gradient.addColorStop(1, 'rgba(0,255,135,0)');
    chartTrend = new Chart(ctx, {
      type: 'line',
      data: {
        labels: days,
        datasets: [{ label: 'Bookings', data, borderColor: '#00FF87', backgroundColor: gradient, borderWidth: 2.5, fill: true, tension: 0.4, pointBackgroundColor: '#00FF87', pointRadius: 4 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: { grid: { display: false } }, y: { grid: { color: CHART_DEFAULTS.grid }, min: 0 } }
      }
    });
  }

  // ---- Status Table ----
  function renderStatusTable() {
    const tbody = stations.map(st => {
      const avail = EVData.getAvailableCount(st);
      const pct = Math.round((avail / st.slots.length) * 100);
      const status = EVData.getStationStatus(st);
      const color = status === 'full' ? 'var(--red)' : status === 'limited' ? 'var(--amber)' : 'var(--green)';
      const badge = status === 'full' ? 'badge-red' : status === 'limited' ? 'badge-amber' : 'badge-green';
      return `<tr>
        <td><strong>${st.name}</strong></td>
        <td style="color:var(--txt-secondary)">${st.city}</td>
        <td><span class="badge ${badge}">${status}</span></td>
        <td><strong style="color:${color}">${avail}/${st.slots.length}</strong></td>
        <td>
          <div style="display:flex;align-items:center;gap:8px;">
            <div class="mini-progress"><div class="mini-fill" style="width:${pct}%;background:${color};"></div></div>
            <span style="font-size:11px;color:var(--txt-secondary);">${pct}%</span>
          </div>
        </td>
        <td style="color:var(--txt-secondary)">${st.network}</td>
        <td style="color:var(--txt-secondary)">${st.hours}</td>
      </tr>`;
    }).join('');
    document.getElementById('status-table').innerHTML = `
      <thead><tr><th>Station</th><th>City</th><th>Status</th><th>Slots</th><th>Utilization</th><th>Network</th><th>Hours</th></tr></thead>
      <tbody>${tbody}</tbody>`;
  }

  // ---- Stations Full Table ----
  function renderStationsTable() {
    const tbody = stations.map(st => {
      const avail = EVData.getAvailableCount(st);
      const types = [...new Set(st.slots.map(s => s.type))].join(', ');
      return `<tr>
        <td><div style="font-weight:700;">${st.name}</div><div style="font-size:11px;color:var(--txt-muted)">${st.address}</div></td>
        <td>${st.city}</td>
        <td>${avail}/${st.slots.length}</td>
        <td style="font-size:12px;color:var(--txt-secondary)">${types}</td>
        <td><div style="display:flex;align-items:center;gap:4px;"><span style="color:var(--amber)">★</span>${st.rating} <span style="color:var(--txt-muted)">(${st.reviews})</span></div></td>
        <td style="color:var(--txt-secondary)">${st.hours}</td>
        <td><button class="btn btn-outline" style="font-size:11px;padding:5px 10px;" onclick="window.open('app.html','_blank')"><i class="fa-solid fa-eye"></i> View</button></td>
      </tr>`;
    }).join('');
    document.getElementById('stations-table').innerHTML = `
      <thead><tr><th>Station</th><th>City</th><th>Availability</th><th>Charger Types</th><th>Rating</th><th>Hours</th><th>Actions</th></tr></thead>
      <tbody>${tbody}</tbody>`;
  }

  // ---- Bookings Table ----
  function renderBookingsTable(filterStatus = 'all', search = '') {
    let bookings = EVData.getBookings();
    if (filterStatus !== 'all') bookings = bookings.filter(b => b.status === filterStatus);
    if (search) bookings = bookings.filter(b => b.id.toLowerCase().includes(search) || b.vehicleNumber?.toLowerCase().includes(search));
    const table = document.getElementById('bookings-table');
    const noEl  = document.getElementById('no-bookings');
    if (!bookings.length) { table.innerHTML = ''; noEl.style.display = 'block'; return; }
    noEl.style.display = 'none';
    const tbody = bookings.map(b => {
      const st = EVData.getStation(b.stationId);
      const color = b.status === 'confirmed' ? 'var(--green)' : 'var(--red)';
      const badge = b.status === 'confirmed' ? 'badge-green' : 'badge-red';
      const dt = new Date(b.bookedAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' });
      const kWh = ((b.duration/60)*50).toFixed(1);
      const cost = (kWh * (b.pricePerKwh||12)).toFixed(0);
      return `<tr>
        <td style="font-family:'Space Grotesk',sans-serif;font-weight:700;color:var(--green)">${b.id}</td>
        <td>${st ? st.name : '—'}</td>
        <td>${b.vehicleNumber || '—'}</td>
        <td>${b.slotType}</td>
        <td>${b.duration} min</td>
        <td>₹${cost}</td>
        <td style="color:var(--txt-secondary);font-size:12px;">${dt}</td>
        <td><span class="badge ${badge}">${b.status}</span></td>
        ${b.status === 'confirmed' ? `<td><button class="btn btn-danger" style="font-size:11px;padding:5px 10px;" onclick="cancelFromDash('${b.id}')"><i class="fa-solid fa-xmark"></i> Cancel</button></td>` : '<td></td>'}
      </tr>`;
    }).join('');
    table.innerHTML = `
      <thead><tr><th>Booking ID</th><th>Station</th><th>Vehicle</th><th>Type</th><th>Duration</th><th>Cost</th><th>Booked At</th><th>Status</th><th></th></tr></thead>
      <tbody>${tbody}</tbody>`;
  }

  window.cancelFromDash = function(id) {
    EVData.cancelBooking(id);
    renderBookingsTable(document.getElementById('booking-status-filter').value, document.getElementById('booking-search').value.toLowerCase());
    renderKPIs(); renderStatusTable();
    showToast('Booking cancelled', 'info');
  };

  // ---- Analytics Charts ----
  function renderAnalyticsCharts() {
    // Peak hours
    const hours = Array.from({length:24}, (_,i) => (i<10?'0':'')+i+':00');
    const peak  = [2,1,1,1,2,5,12,22,30,28,20,15,18,22,25,30,35,32,28,20,14,10,6,3];
    const ctx1  = document.getElementById('peak-hours-chart').getContext('2d');
    if (chartPeak) chartPeak.destroy();
    const g1 = ctx1.createLinearGradient(0,0,0,250);
    g1.addColorStop(0,'rgba(96,239,255,0.4)'); g1.addColorStop(1,'rgba(96,239,255,0)');
    chartPeak = new Chart(ctx1, {
      type:'line',
      data:{ labels:hours, datasets:[{label:'Demand',data:peak,borderColor:'#60EFFF',backgroundColor:g1,borderWidth:2,fill:true,tension:0.4,pointRadius:0}] },
      options:{ responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},ticks:{maxTicksLimit:8}},y:{grid:{color:CHART_DEFAULTS.grid},min:0}} }
    });
    // City utilization
    const cities = ['Mumbai','Delhi','Bengaluru','Pune','Hyderabad','Chennai','Gurugram','Others'];
    const cityData = [78,65,82,71,68,74,88,55];
    const ctx2 = document.getElementById('city-chart').getContext('2d');
    if (chartCity) chartCity.destroy();
    chartCity = new Chart(ctx2, {
      type:'bar',
      data:{ labels:cities, datasets:[{label:'Utilization %',data:cityData,backgroundColor:cities.map((_,i)=>`hsl(${150+i*20},80%,55%)`),borderRadius:6}] },
      options:{ responsive:true,maintainAspectRatio:false,indexAxis:'y',plugins:{legend:{display:false}},scales:{x:{grid:{color:CHART_DEFAULTS.grid},max:100},y:{grid:{display:false}}} }
    });
    // Forecast
    const days30 = Array.from({length:30},(_,i)=>`D${i+1}`);
    const demand  = days30.map((_,i)=>20+Math.round(Math.sin(i/3)*8+Math.random()*5));
    const revF    = demand.map(d=>d*180+Math.random()*500);
    const ctx3 = document.getElementById('forecast-chart').getContext('2d');
    if (chartForecast) chartForecast.destroy();
    chartForecast = new Chart(ctx3, {
      type:'line',
      data:{ labels:days30, datasets:[
        {label:'Demand (bookings)',data:demand,borderColor:'#00FF87',backgroundColor:'rgba(0,255,135,0.08)',borderWidth:2,fill:true,tension:0.4,pointRadius:0,yAxisID:'y'},
        {label:'Revenue (₹)',data:revF,borderColor:'#FFB800',borderWidth:2,fill:false,tension:0.4,pointRadius:0,yAxisID:'y1',borderDash:[5,4]}
      ] },
      options:{ responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'top',labels:{boxWidth:12}}},
        scales:{ x:{grid:{display:false},ticks:{maxTicksLimit:10}},
          y:{grid:{color:CHART_DEFAULTS.grid},title:{display:true,text:'Bookings'}},
          y1:{position:'right',grid:{display:false},title:{display:true,text:'Revenue (₹)'}} } }
    });
  }

  function renderRevenueCharts() {
    renderRevenueKPIs();
    const months = ['Jan','Feb','Mar','Apr','May','Jun'];
    const dc  = [42000,55000,48000,62000,70000,65000];
    const ac  = [28000,32000,30000,38000,42000,40000];
    const ccs = [15000,18000,16000,21000,25000,22000];
    const ctx1 = document.getElementById('revenue-chart').getContext('2d');
    if (chartRevenue) chartRevenue.destroy();
    chartRevenue = new Chart(ctx1, {
      type:'bar',
      data:{ labels:months, datasets:[
        {label:'DC Fast',data:dc,backgroundColor:'rgba(0,255,135,0.7)',borderRadius:6},
        {label:'AC Level 2',data:ac,backgroundColor:'rgba(96,239,255,0.7)',borderRadius:6},
        {label:'CCS2',data:ccs,backgroundColor:'rgba(124,58,237,0.7)',borderRadius:6}
      ] },
      options:{ responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'top',labels:{boxWidth:12}}},
        scales:{x:{grid:{display:false},stacked:true},y:{grid:{color:CHART_DEFAULTS.grid},stacked:true,ticks:{callback:v=>'₹'+v/1000+'k'}}} }
    });
    const txnData = Array.from({length:30},(_,i)=>10+Math.round(Math.sin(i/4)*5+Math.random()*8));
    const ctx2 = document.getElementById('txn-chart').getContext('2d');
    if (chartTxn) chartTxn.destroy();
    const g2 = ctx2.createLinearGradient(0,0,0,200);
    g2.addColorStop(0,'rgba(124,58,237,0.3)'); g2.addColorStop(1,'rgba(124,58,237,0)');
    chartTxn = new Chart(ctx2, {
      type:'line',
      data:{ labels:Array.from({length:30},(_,i)=>`${i+1}`), datasets:[{label:'Transactions',data:txnData,borderColor:'#A78BFA',backgroundColor:g2,borderWidth:2,fill:true,tension:0.4,pointRadius:0}] },
      options:{ responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},ticks:{maxTicksLimit:10}},y:{grid:{color:CHART_DEFAULTS.grid},min:0}} }
    });
  }

  // ---- Toast ----
  function showToast(msg, type='info') {
    const icons = { success:'fa-circle-check', error:'fa-circle-xmark', info:'fa-circle-info' };
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    t.innerHTML = `<i class="fa-solid ${icons[type]||icons.info} toast-icon"></i><span class="toast-msg">${msg}</span>`;
    document.getElementById('toast-container').appendChild(t);
    setTimeout(()=>t.remove(), 4000);
  }
  window.showToast = showToast;

  // ---- Booking filters ----
  document.getElementById('booking-status-filter')?.addEventListener('change', e => renderBookingsTable(e.target.value, document.getElementById('booking-search').value.toLowerCase()));
  document.getElementById('booking-search')?.addEventListener('input', e => renderBookingsTable(document.getElementById('booking-status-filter').value, e.target.value.toLowerCase()));

  // ---- Live update timer ----
  let secs = 0;
  EVData.startSimulation(() => {
    secs = 0;
    renderKPIs(); renderStatusTable(); renderUtilizationChart();
  });
  setInterval(() => {
    secs++;
    document.getElementById('last-update').textContent = secs < 5 ? 'just now' : `${secs}s ago`;
  }, 1000);

  // ---- Boot ----
  renderKPIs();
  renderUtilizationChart();
  renderPieChart();
  renderBookingTrendChart();
  renderStatusTable();
})();
