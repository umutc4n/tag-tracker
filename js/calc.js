// ═══════════════════════════════════════════════════════════════════════════
// TARİH & ZAMAN YARDIMCILARI
// ═══════════════════════════════════════════════════════════════════════════
function todayStr() { return new Date().toISOString().slice(0, 10); }

function nowTime() {
  return new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

function formatDateTR(str) {
  const months = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
  const days   = ['Pzr','Pzt','Sal','Çar','Per','Cum','Cmt'];
  const dt = new Date(str + 'T12:00:00');
  const [y,,d] = str.split('-');
  return `${days[dt.getDay()]}, ${d} ${months[dt.getMonth()]} ${y}`;
}

function saatToMin(s) {
  if (!s) return null;
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
}

function formatSure(dk) {
  if (!dk || dk <= 0) return '—';
  const h = Math.floor(dk / 60);
  const m = dk % 60;
  return h > 0 ? `${h}s ${String(m).padStart(2,'0')}dk` : `${m}dk`;
}

// ═══════════════════════════════════════════════════════════════════════════
// DÖNEM ARALIĞI
// ═══════════════════════════════════════════════════════════════════════════
function getWeekRange() {
  const today = new Date();
  const dow   = today.getDay();
  const diff  = dow === 0 ? 6 : dow - 1;
  const mon   = new Date(today); mon.setDate(today.getDate() - diff);
  const sun   = new Date(mon);   sun.setDate(mon.getDate() + 6);
  return { start: mon.toISOString().slice(0,10), end: sun.toISOString().slice(0,10) };
}

function getMonthRange() {
  const today = new Date();
  const y = today.getFullYear(), m = today.getMonth();
  const pad = n => String(n).padStart(2,'0');
  const lastDay = new Date(y, m + 1, 0).getDate();
  return { start: `${y}-${pad(m+1)}-01`, end: `${y}-${pad(m+1)}-${lastDay}` };
}

function periodRange(period) {
  if (period === 'day')   return { start: currentDate, end: currentDate };
  if (period === 'week')  return getWeekRange();
  if (period === 'month') return getMonthRange();
  return { start: null, end: null };
}

// ═══════════════════════════════════════════════════════════════════════════
// HESAPLAMA
// ═══════════════════════════════════════════════════════════════════════════
function calcDay(date) {
  const dayData = getDayData(date);
  const { musteriler, giderler: g } = dayData;
  const musteriKm    = musteriler.reduce((s, m) => s + m.km, 0);
  const bosKm        = dayData.bosKm || 0;
  const toplamKm     = musteriKm + bosKm;
  const toplamGelir  = musteriler.reduce((s, m) => s + m.ucret, 0);
  const yakitTuketimi = toplamKm * getBenzinKm();

  const liste        = Array.isArray(g.liste) ? g.liste : [];
  const benzinDolum  = liste.filter(i => i.kategori === 'benzindolum').reduce((s, i) => s + i.tutar, 0);
  const isGiderleri  = liste.filter(i => i.kategori !== 'benzindolum' && i.dahilKara).reduce((s, i) => s + i.tutar, 0);
  const kisiselGider = liste.filter(i => i.kategori !== 'benzindolum' && !i.dahilKara).reduce((s, i) => s + i.tutar, 0);

  const netKar = toplamGelir - yakitTuketimi - benzinDolum - isGiderleri;
  return { toplamKm, musteriKm, bosKm, toplamGelir, yakitTuketimi, benzinDolum, isGiderleri, kisiselGider, netKar, musteriler };
}

function gunCalismaSuresi(date) {
  const dayData = getDayData(date);
  const dakikalar = dayData.musteriler.map(m => saatToMin(m.saat)).filter(x => x !== null);
  if (dakikalar.length < 2) return 0;
  return Math.max(...dakikalar) - Math.min(...dakikalar);
}

function calcPeriod(start, end) {
  let tG = 0, tYakit = 0, tDolum = 0, tIs = 0, tKis = 0, tKm = 0, tM = 0, gun = 0, tSureDk = 0;
  const gunler = [];
  Object.keys(getData()).sort().forEach(date => {
    if ((!start || date >= start) && (!end || date <= end)) {
      const c = calcDay(date);
      tG      += c.toplamGelir;
      tYakit  += c.yakitTuketimi;
      tDolum  += c.benzinDolum;
      tIs     += c.isGiderleri;
      tKis    += c.kisiselGider;
      tKm     += c.toplamKm;
      tM      += c.musteriler.length;
      gun++;
      const sureDk = gunCalismaSuresi(date);
      tSureDk += sureDk;
      gunler.push({ date, c, sureDk });
    }
  });
  return { tG, tYakit, tDolum, tIs, tKis, tKm, tM, gun, tSureDk, gunler, netKar: tG - tYakit - tDolum - tIs };
}

// ═══════════════════════════════════════════════════════════════════════════
// GECE YARISI OTOMATİK GÜN DEĞİŞİMİ
// ═══════════════════════════════════════════════════════════════════════════
let _lastCheckedDate = todayStr();
setInterval(() => {
  const now = todayStr();
  if (now === _lastCheckedDate) return;
  const prev = _lastCheckedDate;
  _lastCheckedDate = now;
  if (currentDate === prev) {
    setDate(now);
    toast(`📅 Gece yarısı geçildi — ${formatDateTR(now)}'e geçildi`);
  }
}, 30000);
