// ═══════════════════════════════════════════════════════════════════════════
// SABİTLER & GLOBAL DURUM
// ═══════════════════════════════════════════════════════════════════════════
// Yerleşik kategoriler — key'ler veri modelinde saklandığından değiştirilmez
const VARSAYILAN_KATEGORILER = {
  benzindolum: '⛽ Benzin Dolumu',
  market:      '🛒 Market',
  yemek:       '🍔 Yemek',
  marti:       '🛵 Martı',
  diger:       '📝 Diğer',
};

// ═══════════════════════════════════════════════════════════════════════════
// AYARLAR
// ═══════════════════════════════════════════════════════════════════════════
function getSettings() {
  try { return JSON.parse(localStorage.getItem('tag-settings') || '{}'); }
  catch { return {}; }
}

function setSettings(s) {
  localStorage.setItem('tag-settings', JSON.stringify(s));
}

function getBenzinKm() {
  return parseFloat(getSettings().benzinKm) || 6;
}

function getKategoriler() {
  const custom = getSettings().ekstraKategoriler || [];
  const result = { ...VARSAYILAN_KATEGORILER };
  custom.forEach(c => { result[c.key] = c.label; });
  return result;
}

let currentDate = null;  // app.js init'te setDate ile doldurulur
let fileHandle  = null;
let idb         = null;
let saveTimer   = null;

// ═══════════════════════════════════════════════════════════════════════════
// INDEXEDDB — FileHandle'ı buraya saklarız (localStorage'da saklanamaz)
// ═══════════════════════════════════════════════════════════════════════════
function openIDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('marti-tag-db', 1);
    req.onupgradeneeded = e => e.target.result.createObjectStore('kv');
    req.onsuccess  = e => resolve(e.target.result);
    req.onerror    = () => reject(req.error);
  });
}

function idbGet(key) {
  return new Promise((resolve, reject) => {
    const tx = idb.transaction('kv', 'readonly');
    const req = tx.objectStore('kv').get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error);
  });
}

function idbSet(key, value) {
  return new Promise((resolve, reject) => {
    const tx = idb.transaction('kv', 'readwrite');
    const req = tx.objectStore('kv').put(value, key);
    req.onsuccess = () => resolve();
    req.onerror   = () => reject(req.error);
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// VERİ OKUMA / YAZMA
// ═══════════════════════════════════════════════════════════════════════════
function getData() {
  try { return JSON.parse(localStorage.getItem('marti-tag') || '{}'); }
  catch { return {}; }
}

function setData(d) {
  localStorage.setItem('marti-tag', JSON.stringify(d));
  scheduleDiskWrite();
}

function scheduleDiskWrite() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(writeToDisk, 600);
}

async function writeToDisk() {
  if (!fileHandle) return;
  try {
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(getData(), null, 2));
    await writable.close();
    setSaveIndicator('✓ Kaydedildi', '#2ecc71');
  } catch {
    setSaveIndicator('⚠ Kayıt hatası', '#e74c3c');
  }
}

async function readFromDisk() {
  if (!fileHandle) return false;
  try {
    const file = await fileHandle.getFile();
    const text = await file.text();
    const data = JSON.parse(text);
    localStorage.setItem('marti-tag', JSON.stringify(data));
    return true;
  } catch { return false; }
}

function setSaveIndicator(msg, color) {
  const el = document.getElementById('save-indicator');
  el.textContent = msg;
  el.style.color = color;
  if (color === '#2ecc71') setTimeout(() => { el.textContent = ''; }, 2500);
}

// ═══════════════════════════════════════════════════════════════════════════
// DOSYA BAĞLANTISI
// ═══════════════════════════════════════════════════════════════════════════
function updateFileBadge(state, name) {
  const badge     = document.getElementById('file-badge');
  const text      = document.getElementById('file-badge-text');
  const dot       = badge.querySelector('.dot');
  const changeBtn = document.getElementById('btn-change-file');

  badge.className = 'file-badge ' + state;
  dot.className   = 'dot ' + { connected: 'green', pending: 'yellow', disconnected: 'red' }[state];

  if (state === 'connected') {
    text.textContent    = name || 'Dosya bağlı';
    badge.style.cursor  = 'default';
    changeBtn.style.display = '';
  } else if (state === 'pending') {
    text.textContent    = `${name || 'Dosya'} — bağlanmak için tıkla`;
    badge.style.cursor  = 'pointer';
    changeBtn.style.display = 'none';
  } else {
    text.textContent    = 'Dosya bağlı değil';
    badge.style.cursor  = 'default';
    changeBtn.style.display = 'none';
  }
}

function onBadgeClick() {
  if (fileHandle) reconnectFile();
}

function showFileModal() {
  document.getElementById('file-modal').classList.remove('hidden');
}

function hideFileModal() {
  document.getElementById('file-modal').classList.add('hidden');
}

function skipFileConnect() {
  hideFileModal();
  localStorage.setItem('marti-setup-done', '1');
  updateFileBadge('disconnected');
  toast('Geçici modda devam ediliyor');
}

async function connectNewFile() {
  if (!window.showSaveFilePicker) { toast('Bu tarayıcı desteklenmiyor, Chrome/Edge kullanın'); return; }
  try {
    fileHandle = await window.showSaveFilePicker({
      suggestedName: 'marti-tag.json',
      types: [{ description: 'JSON Veri', accept: { 'application/json': ['.json'] } }]
    });
    await idbSet('fileHandle', fileHandle);
    localStorage.setItem('marti-setup-done', '1');
    hideFileModal();
    await writeToDisk();
    updateFileBadge('connected', fileHandle.name);
    document.getElementById('btn-change-file').style.display = '';
    toast('Yeni dosya oluşturuldu ✓');
  } catch (err) {
    if (err.name !== 'AbortError') toast('Dosya oluşturulamadı!');
  }
}

async function openExistingFile() {
  if (!window.showOpenFilePicker) { toast('Bu tarayıcı desteklenmiyor, Chrome/Edge kullanın'); return; }
  try {
    [fileHandle] = await window.showOpenFilePicker({
      types: [{ description: 'JSON Veri', accept: { 'application/json': ['.json'] } }]
    });
    await idbSet('fileHandle', fileHandle);
    localStorage.setItem('marti-setup-done', '1');
    const loaded = await readFromDisk();
    hideFileModal();
    updateFileBadge('connected', fileHandle.name);
    document.getElementById('btn-change-file').style.display = '';
    if (loaded) {
      setDate(currentDate);
      renderGecmis();
      updateTotals();
      toast('Dosya yüklendi ✓');
    } else {
      toast('Dosya açıldı, içerik okunamadı');
    }
  } catch (err) {
    if (err.name !== 'AbortError') toast('Dosya açılamadı!');
  }
}

async function reconnectFile() {
  if (!fileHandle) return;
  try {
    const perm = await fileHandle.requestPermission({ mode: 'readwrite' });
    if (perm === 'granted') {
      const loaded = await readFromDisk();
      updateFileBadge('connected', fileHandle.name);
      if (loaded) {
        setDate(currentDate);
        renderGecmis();
        updateTotals();
        toast('Dosya bağlandı ✓');
      }
    } else {
      updateFileBadge('disconnected');
      toast('İzin reddedildi — geçici modda devam');
    }
  } catch {
    updateFileBadge('disconnected');
    toast('Bağlantı hatası');
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// VERİ OPERASYONLARI
// ═══════════════════════════════════════════════════════════════════════════
function getDayData(date) {
  const d = getData();
  if (!d[date]) d[date] = { musteriler: [], giderler: { liste: [] }, bosKm: 0 };
  return d[date];
}

function saveDayData(date, dayData) {
  const d = getData();
  d[date] = dayData;
  setData(d);
}
