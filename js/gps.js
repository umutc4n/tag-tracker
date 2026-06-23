// ═══════════════════════════════════════════════════════════════════════════
// BOŞ SEFER GPS TRACKER
// ═══════════════════════════════════════════════════════════════════════════
const GPS_ACCURACY_THRESHOLD_M = 200;  // Bu doğruluktan kötü sinyali kabul etme
const GPS_JUMP_FILTER_KM       = 0.3;  // Bu mesafenin üstü GPS sıçraması sayılır
const GPS_MIN_MOVE_KM          = 0.003; // 3m altı hareketi gürültü say, sayma
const GPS_RECONNECT_DELAY_MS   = 3000; // Sinyal kopunca yeniden bağlanmadan önce bekle

let gpsWatchId      = null;
let lastGpsPos      = null;
let bosKmSession    = 0;
let bosBaslangic    = null;
let sureTimer       = null;
let gpsAktif        = false;
let gpsReconnectTmr = null;

function haversine(lat1, lon1, lat2, lon2) {
  const R    = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a    = Math.sin(dLat/2)**2
    + Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) * Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function elapsed() {
  if (!bosBaslangic) return '';
  const sn = Math.floor((Date.now() - bosBaslangic) / 1000);
  return `${String(Math.floor(sn/60)).padStart(2,'0')}:${String(sn%60).padStart(2,'0')}`;
}

function toggleBosSefer() {
  if (gpsAktif || bosBaslangic !== null) stopBosSefer(); else startBosSefer();
}

function startGpsWatch() {
  gpsAktif = true;
  gpsWatchId = navigator.geolocation.watchPosition(
    pos => {
      if (!gpsAktif) return;
      const { latitude: lat, longitude: lon, accuracy } = pos.coords;
      const sureEl = document.getElementById('bos-sure');
      sureEl.dataset.acc = Math.round(accuracy);

      if (accuracy > GPS_ACCURACY_THRESHOLD_M) {
        sureEl.textContent = `Sinyal bekleniyor ±${Math.round(accuracy)}m · ${elapsed()}`;
        return;
      }

      if (!lastGpsPos) {
        // İlk geçerli konum — referans noktası
        lastGpsPos = { lat, lon };
        document.getElementById('bos-hiz').textContent = 'GPS kilitlendi ✓';
        sureEl.textContent = `±${Math.round(accuracy)}m · ${elapsed()}`;
        updateBosTrackerUI();
        return;
      }

      const mesafe = haversine(lastGpsPos.lat, lastGpsPos.lon, lat, lon);

      if (mesafe > GPS_JUMP_FILTER_KM) {
        // GPS sıçraması — yeni konumu referans al, km ekleme
        lastGpsPos = { lat, lon };
        sureEl.textContent = `GPS sıçraması · ${elapsed()}`;
        return;
      }

      if (mesafe > GPS_MIN_MOVE_KM) {
        bosKmSession += mesafe;
      }

      lastGpsPos = { lat, lon };
      sureEl.textContent = `±${Math.round(accuracy)}m · ${elapsed()}`;
      updateBosTrackerUI();
    },
    err => {
      if (err.code === 1) { toast('GPS: Konum izni reddedildi'); stopBosSefer(); return; }
      // Geçici sinyal kaybı — 3sn sonra yeniden dene
      gpsAktif = false;
      navigator.geolocation.clearWatch(gpsWatchId);
      gpsWatchId = null;
      document.getElementById('bos-sure').textContent = 'Sinyal kesildi, yeniden bağlanıyor…';
      gpsReconnectTmr = setTimeout(() => { if (bosBaslangic !== null) startGpsWatch(); }, GPS_RECONNECT_DELAY_MS);
    },
    { enableHighAccuracy: true, timeout: Infinity, maximumAge: 0 }
  );
}

function startBosSefer() {
  if (!navigator.geolocation) { toast('Bu cihazda GPS yok'); return; }
  bosKmSession = 0; lastGpsPos = null; bosBaslangic = Date.now(); gpsAktif = false;
  startGpsWatch();

  sureTimer = setInterval(updateBosTrackerUI, 1000);
  updateBosTrackerUI();
  document.getElementById('bos-tracker').classList.add('aktif');
  document.getElementById('bos-dot').classList.add('aktif');
  document.getElementById('bos-btn').className = 'bos-btn stop';
  document.getElementById('bos-btn').textContent = '⏹ Bitir';
}

function stopBosSefer() {
  if (gpsReconnectTmr !== null) { clearTimeout(gpsReconnectTmr); gpsReconnectTmr = null; }
  if (gpsWatchId !== null) { navigator.geolocation.clearWatch(gpsWatchId); gpsWatchId = null; }
  gpsAktif = false;
  clearInterval(sureTimer); sureTimer = null;

  if (bosKmSession > 0.01) {
    const dayData = getDayData(currentDate);
    dayData.bosKm = (dayData.bosKm || 0) + bosKmSession;
    if (!Array.isArray(dayData.bosSeferler)) dayData.bosSeferler = [];
    dayData.bosSeferler.push({
      baslangic: new Date(bosBaslangic).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
      bitis:     nowTime(),
      km:        parseFloat(bosKmSession.toFixed(2))
    });
    saveDayData(currentDate, dayData);
    updateSummary(); renderGecmis();
    toast(`${bosKmSession.toFixed(1)} km boş sefer eklendi`);
  }

  bosKmSession = 0; lastGpsPos = null; bosBaslangic = null;
  document.getElementById('bos-tracker').classList.remove('aktif');
  document.getElementById('bos-dot').classList.remove('aktif');
  document.getElementById('bos-btn').className = 'bos-btn start';
  document.getElementById('bos-btn').textContent = '▶ Başlat';
  updateBosTrackerUI();
}

function updateBosTrackerUI() {
  document.getElementById('bos-km-display').textContent = `${bosKmSession.toFixed(2)} km`;
  document.getElementById('bos-km-display').className   = 'bos-km-display' + (gpsAktif ? ' aktif' : '');

  if (!gpsAktif) {
    if (!bosBaslangic) {
      document.getElementById('bos-sure').textContent = 'GPS hazır';
      document.getElementById('bos-hiz').textContent  = '— km/h';
    }
  }

  const gunBosKm = (getDayData(currentDate).bosKm || 0);
  document.getElementById('bos-gun-km').textContent = `${(gunBosKm + bosKmSession).toFixed(1)} km`;
}

// Süre sayacı her saniye günceller (watchPosition araları olabiliyor)
setInterval(() => {
  if (!gpsAktif || !bosBaslangic) return;
  const el  = document.getElementById('bos-sure');
  const acc = el.dataset.acc ? `±${el.dataset.acc}m · ` : 'Konum bekleniyor · ';
  el.textContent = acc + elapsed();
}, 1000);
