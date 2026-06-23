// ═══════════════════════════════════════════════════════════════════════════
// ONAY DİYALOĞU
// ═══════════════════════════════════════════════════════════════════════════
let _confirmCallback = null;

function showConfirm(mesaj, onaylandi) {
  _confirmCallback = onaylandi;
  document.getElementById('confirm-msg').textContent = mesaj;
  document.getElementById('confirm-modal').classList.remove('hidden');
}

function hideConfirm() {
  _confirmCallback = null;
  document.getElementById('confirm-modal').classList.add('hidden');
}

function onConfirmYes() {
  if (_confirmCallback) _confirmCallback();
  hideConfirm();
}

// ═══════════════════════════════════════════════════════════════════════════
// MÜŞTERİ CRUD
// ═══════════════════════════════════════════════════════════════════════════
let editingMusteriId = null;
let editingGiderId   = null;

function addMusteri() {
  const isim  = document.getElementById('f-isim').value.trim();
  const km    = parseFloat(document.getElementById('f-km').value)    || 0;
  const ucret = parseFloat(document.getElementById('f-ucret').value) || 0;
  const saat  = document.getElementById('f-saat').value || nowTime();
  if (km <= 0 && ucret <= 0) { toast('Km veya ücret giriniz!'); return; }

  const dayData = getDayData(currentDate);

  if (editingMusteriId) {
    const teslimSaat = document.getElementById('f-teslim').value || '';
    const idx = dayData.musteriler.findIndex(m => m.id === editingMusteriId);
    if (idx !== -1) {
      dayData.musteriler[idx] = { id: editingMusteriId, isim: isim || '—', km, ucret, saat, teslimSaat };
    }
    cancelEditMusteri();
    toast('Müşteri güncellendi ✓');
  } else {
    dayData.musteriler.push({ id: Date.now().toString(36), isim: isim || '—', km, ucret, saat, teslimSaat: '' });
    document.getElementById('f-isim').value  = '';
    document.getElementById('f-km').value    = '';
    document.getElementById('f-ucret').value = '';
    document.getElementById('f-saat').value  = '';
    document.getElementById('f-isim').focus();
    toast('Müşteri eklendi ✓');
  }

  saveDayData(currentDate, dayData);
  renderMusteriler(); updateSummary(); renderGecmis();
}

function editMusteri(id) {
  const dayData = getDayData(currentDate);
  const m = dayData.musteriler.find(m => m.id === id);
  if (!m) return;
  editingMusteriId = id;
  document.getElementById('f-isim').value           = m.isim === '—' ? '' : m.isim;
  document.getElementById('f-km').value             = m.km;
  document.getElementById('f-ucret').value          = m.ucret;
  document.getElementById('f-saat').value           = m.saat       || nowTime();
  document.getElementById('f-teslim').value         = m.teslimSaat || '';
  document.getElementById('f-teslim-row').style.display         = 'flex';
  document.getElementById('musteri-edit-banner').style.display  = 'flex';
  document.getElementById('musteri-form-title').textContent     = 'Müşteri Düzenle';
  document.getElementById('musteri-submit-btn').textContent     = '✓ Güncelle';
  document.getElementById('f-isim').focus();
  document.getElementById('musteri-list').scrollTop = 0;
}

function cancelEditMusteri() {
  editingMusteriId = null;
  document.getElementById('f-isim').value           = '';
  document.getElementById('f-km').value             = '';
  document.getElementById('f-ucret').value          = '';
  document.getElementById('f-saat').value           = '';
  document.getElementById('f-teslim').value         = '';
  document.getElementById('f-teslim-row').style.display        = 'none';
  document.getElementById('musteri-edit-banner').style.display = 'none';
  document.getElementById('musteri-form-title').textContent    = 'Müşteri Ekle';
  document.getElementById('musteri-submit-btn').textContent    = '+ Ekle';
}

function teslimEt(id) {
  const dayData = getDayData(currentDate);
  const m = dayData.musteriler.find(m => m.id === id);
  if (!m) return;
  m.teslimSaat = nowTime();
  saveDayData(currentDate, dayData);
  renderMusteriler(); updateSummary(); renderGecmis();
  toast(`Teslim kaydedildi — ${m.teslimSaat} ✓`);
}

function deleteMusteri(id) {
  const dayData = getDayData(currentDate);
  const m = dayData.musteriler.find(m => m.id === id);
  const isim = m ? m.isim : 'müşteri';
  showConfirm(`"${isim}" silinecek. Emin misiniz?`, () => {
    if (editingMusteriId === id) cancelEditMusteri();
    const d = getDayData(currentDate);
    d.musteriler = d.musteriler.filter(m => m.id !== id);
    saveDayData(currentDate, d);
    renderMusteriler(); updateSummary(); renderGecmis();
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// GİDER CRUD
// ═══════════════════════════════════════════════════════════════════════════
function addGider() {
  const kategori = document.getElementById('g-kategori').value;
  const aciklama = document.getElementById('g-aciklama').value.trim();
  const tutar    = parseFloat(document.getElementById('g-tutar').value) || 0;
  const saat     = document.getElementById('g-saat').value || nowTime();
  if (tutar <= 0) { toast('Tutar giriniz!'); return; }

  const dayData = getDayData(currentDate);
  if (!Array.isArray(dayData.giderler.liste)) dayData.giderler.liste = [];

  const defaultDahil = ['benzindolum', 'marti'].includes(kategori);

  if (editingGiderId) {
    const idx = dayData.giderler.liste.findIndex(g => g.id === editingGiderId);
    const mevcutDahil = idx !== -1 ? dayData.giderler.liste[idx].dahilKara : defaultDahil;
    if (idx !== -1) {
      dayData.giderler.liste[idx] = { id: editingGiderId, kategori, aciklama, tutar, dahilKara: mevcutDahil, saat };
    }
    cancelEditGider();
    toast('Gider güncellendi ✓');
  } else {
    dayData.giderler.liste.push({ id: Date.now().toString(36), kategori, aciklama, tutar, dahilKara: defaultDahil, saat });
    document.getElementById('g-aciklama').value = '';
    document.getElementById('g-tutar').value    = '';
    document.getElementById('g-saat').value     = '';
    document.getElementById('g-tutar').focus();
    toast('Gider eklendi ✓');
  }

  saveDayData(currentDate, dayData);
  renderGiderler(); updateSummary(); renderGecmis();
}

function editGider(id) {
  const dayData = getDayData(currentDate);
  const g = (dayData.giderler.liste || []).find(g => g.id === id);
  if (!g) return;
  editingGiderId = id;
  document.getElementById('g-kategori').value = g.kategori;
  document.getElementById('g-aciklama').value = g.aciklama;
  document.getElementById('g-tutar').value    = g.tutar;
  document.getElementById('g-saat').value     = g.saat || nowTime();
  document.getElementById('gider-edit-banner').style.display = 'flex';
  document.getElementById('gider-form-title').textContent    = 'Gider Düzenle';
  document.getElementById('gider-submit-btn').textContent    = '✓ Güncelle';
  document.getElementById('g-tutar').focus();
}

function cancelEditGider() {
  editingGiderId = null;
  document.getElementById('g-aciklama').value = '';
  document.getElementById('g-tutar').value    = '';
  document.getElementById('g-saat').value     = '';
  document.getElementById('gider-edit-banner').style.display = 'none';
  document.getElementById('gider-form-title').textContent    = 'Gider Ekle';
  document.getElementById('gider-submit-btn').textContent    = '+ Ekle';
}

function deleteGider(id) {
  const dayData = getDayData(currentDate);
  const g = (dayData.giderler.liste || []).find(g => g.id === id);
  const label = g ? (getKategoriler()[g.kategori] || g.kategori) : 'gider';
  showConfirm(`"${label}" silinecek. Emin misiniz?`, () => {
    if (editingGiderId === id) cancelEditGider();
    const d = getDayData(currentDate);
    if (!Array.isArray(d.giderler.liste)) return;
    d.giderler.liste = d.giderler.liste.filter(g => g.id !== id);
    saveDayData(currentDate, d);
    renderGiderler(); updateSummary(); renderGecmis();
  });
}

function toggleGiderDahil(id) {
  const dayData = getDayData(currentDate);
  const item = (dayData.giderler.liste || []).find(g => g.id === id);
  if (!item) return;
  item.dahilKara = !item.dahilKara;
  saveDayData(currentDate, dayData);
  renderGiderler(); updateSummary(); renderGecmis();
}

// ═══════════════════════════════════════════════════════════════════════════
// TARİH NAVİGASYONU
// ═══════════════════════════════════════════════════════════════════════════
function setDate(dateStr) {
  currentDate = dateStr;
  cancelEditMusteri();
  cancelEditGider();
  document.getElementById('dateInput').value       = dateStr;
  document.getElementById('dateDisplay').textContent = formatDateTR(dateStr);
  renderMusteriler(); renderGiderler(); updateSummary(); renderGecmis(); updateBosTrackerUI();
}

function shiftDay(delta) {
  const d = new Date(currentDate + 'T12:00:00');
  d.setDate(d.getDate() + delta);
  setDate(d.toISOString().slice(0, 10));
}

// ═══════════════════════════════════════════════════════════════════════════
// AYARLAR MODAL
// ═══════════════════════════════════════════════════════════════════════════
function showSettingsModal() {
  document.getElementById('ayar-benzin-km').value = getBenzinKm();
  renderAyarKategoriListe();
  document.getElementById('settings-modal').classList.remove('hidden');
}

function hideSettingsModal() {
  document.getElementById('settings-modal').classList.add('hidden');
  document.getElementById('ayar-yeni-kategori').value = '';
}

function renderAyarKategoriListe() {
  const custom = getSettings().ekstraKategoriler || [];

  const builtinHtml = Object.entries(VARSAYILAN_KATEGORILER).map(([, label]) => `
    <div class="ayar-kategori-satir">
      <span>${label}</span>
      <span class="ayar-kategori-badge">yerleşik</span>
    </div>`).join('');

  const customHtml = custom.map(c => `
    <div class="ayar-kategori-satir">
      <span>${c.label}</span>
      <button class="btn-sm" onclick="ayarKategoriSil('${c.key}')">✕ Sil</button>
    </div>`).join('');

  document.getElementById('ayar-kategori-liste').innerHTML = builtinHtml + customHtml;
}

function ayarKategoriEkle() {
  const input = document.getElementById('ayar-yeni-kategori');
  const label = input.value.trim();
  if (!label) { toast('Kategori adı giriniz'); return; }

  const s = getSettings();
  if (!Array.isArray(s.ekstraKategoriler)) s.ekstraKategoriler = [];

  // Aynı isim zaten varsa ekleme
  if (s.ekstraKategoriler.some(c => c.label === label)) {
    toast('Bu kategori zaten mevcut'); return;
  }

  s.ekstraKategoriler.push({ key: 'ozel_' + Date.now().toString(36), label });
  setSettings(s);
  input.value = '';
  renderAyarKategoriListe();
  renderGiderKategoriSelect();
}

function ayarKategoriSil(key) {
  const s = getSettings();
  const kat = (s.ekstraKategoriler || []).find(c => c.key === key);
  const label = kat ? kat.label : 'kategori';
  showConfirm(`"${label}" silinecek. Emin misiniz?`, () => {
    const s2 = getSettings();
    s2.ekstraKategoriler = (s2.ekstraKategoriler || []).filter(c => c.key !== key);
    setSettings(s2);
    renderAyarKategoriListe();
    renderGiderKategoriSelect();
  });
}

function ayarlariKaydet() {
  const benzinKm = parseFloat(document.getElementById('ayar-benzin-km').value);
  if (!benzinKm || benzinKm <= 0) { toast('Geçerli bir değer giriniz'); return; }

  const s = getSettings();
  s.benzinKm = benzinKm;
  setSettings(s);

  renderMusteriler();
  updateSummary();
  hideSettingsModal();
  toast(`Ayarlar kaydedildi — benzin: ₺${benzinKm}/km`);
}

function renderGiderKategoriSelect() {
  const select    = document.getElementById('g-kategori');
  const current   = select.value;
  const kategoriler = getKategoriler();
  select.innerHTML = Object.entries(kategoriler)
    .map(([key, label]) => `<option value="${key}"${key === current ? ' selected' : ''}>${label}</option>`)
    .join('');
}

// ═══════════════════════════════════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════════════════════════════════
async function init() {
  idb = await openIDB();

  const saved = await idbGet('fileHandle');
  if (saved) {
    fileHandle = saved;
    const perm = await fileHandle.queryPermission({ mode: 'readwrite' });
    if (perm === 'granted') {
      const loaded = await readFromDisk();
      updateFileBadge('connected', fileHandle.name);
      if (loaded) { setDate(todayStr()); renderGecmis(); updateTotals(); }
    } else {
      updateFileBadge('pending', fileHandle.name);
    }
  } else if (!localStorage.getItem('marti-setup-done')) {
    showFileModal();
  } else {
    updateFileBadge('disconnected');
  }

  renderGiderKategoriSelect();
  setDate(todayStr());
  document.getElementById('f-saat').value   = '';
  document.getElementById('f-teslim').value = '';
  document.getElementById('g-saat').value   = '';
}

init();
