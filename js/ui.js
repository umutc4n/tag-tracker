// ═══════════════════════════════════════════════════════════════════════════
// TOAST
// ═══════════════════════════════════════════════════════════════════════════
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2200);
}

// ═══════════════════════════════════════════════════════════════════════════
// MÜŞTERİ LİSTESİ
// ═══════════════════════════════════════════════════════════════════════════
function renderMusteriler() {
  const dayData = getDayData(currentDate);
  const list    = document.getElementById('musteri-list');
  if (!dayData.musteriler.length) {
    list.innerHTML = '<div class="empty"><div class="empty-icon">🛵</div>Henüz müşteri eklenmedi</div>'; return;
  }
  list.innerHTML = dayData.musteriler.map((m, i) => `
    <div class="musteri-item" style="${m.id === editingMusteriId ? 'border-color:var(--blue)' : ''}">
      <div class="musteri-left">
        <div class="musteri-name"><span class="musteri-no">#${i+1}</span>${m.isim}</div>
        <div class="musteri-detail">
          ${m.saat ? `<span style="color:var(--muted);font-size:11px;margin-right:8px">🕐 ${m.saat}${m.teslimSaat ? ` → ${m.teslimSaat}` : ''}</span>` : ''}
          ${!m.teslimSaat ? `<button class="btn-teslim" onclick="teslimEt('${m.id}')">Teslim Ettim</button>` : ''}
          <span class="musteri-km">⛽ ${m.km.toFixed(1)} km</span>
          <span style="margin-left:8px;color:var(--muted)">benzin: ₺${(m.km * getBenzinKm()).toFixed(0)}</span>
        </div>
      </div>
      <div class="musteri-right">
        <div>
          <div class="musteri-ucret">₺${m.ucret.toLocaleString('tr-TR')}</div>
          <div style="font-size:11px;color:var(--green);text-align:right">net: ₺${(m.ucret - m.km * getBenzinKm()).toFixed(0)}</div>
        </div>
        <button class="btn-sm edit" onclick="editMusteri('${m.id}')">✏</button>
        <button class="btn-sm" onclick="deleteMusteri('${m.id}')">✕</button>
      </div>
    </div>
  `).join('');
}

// ═══════════════════════════════════════════════════════════════════════════
// GİDER LİSTESİ
// ═══════════════════════════════════════════════════════════════════════════
function renderGiderler() {
  const dayData   = getDayData(currentDate);
  const liste     = Array.isArray(dayData.giderler.liste) ? dayData.giderler.liste : [];
  const el        = document.getElementById('gider-list');
  const toplamBar = document.getElementById('gider-toplam-bar');

  if (!liste.length) {
    el.innerHTML = '<div class="empty" style="padding:16px"><div class="empty-icon" style="font-size:22px">📦</div>Henüz gider eklenmedi</div>';
    toplamBar.style.display = 'none';
    return;
  }

  const toplam = liste.reduce((s, g) => s + g.tutar, 0);
  el.innerHTML  = liste.map(g => `
    <div class="musteri-item" style="${g.id === editingGiderId ? 'border-color:var(--blue)' : ''}">
      <div class="musteri-left">
        <div class="musteri-name">${getKategoriler()[g.kategori] || g.kategori}</div>
        <div class="musteri-detail">
          ${g.saat ? `<span style="color:var(--muted);font-size:11px">🕐 ${g.saat}</span>` : ''}
          ${g.aciklama ? `<span style="margin-left:${g.saat?'6px':'0'}">${g.aciklama}</span>` : ''}
        </div>
      </div>
      <div class="musteri-right" style="gap:6px">
        <button class="dahil-toggle ${g.dahilKara ? 'is' : 'kis'}" onclick="toggleGiderDahil('${g.id}')" title="${g.dahilKara ? 'Net kara dahil — tıkla kişisel yap' : 'Kişisel gider — tıkla net kara ekle'}">
          ${g.dahilKara ? '💼 İş' : '👤 Kişisel'}
        </button>
        <span style="color:${g.dahilKara ? 'var(--red)' : 'var(--muted)'};font-weight:700;font-size:15px">₺${g.tutar.toLocaleString('tr-TR')}</span>
        <button class="btn-sm edit" onclick="editGider('${g.id}')">✏</button>
        <button class="btn-sm" onclick="deleteGider('${g.id}')">✕</button>
      </div>
    </div>
  `).join('');

  toplamBar.style.display = 'flex';
  document.getElementById('gider-toplam').textContent = `₺${toplam.toLocaleString('tr-TR')}`;
}

// ═══════════════════════════════════════════════════════════════════════════
// ÖZET KARTLAR
// ═══════════════════════════════════════════════════════════════════════════
function updateSummary() {
  const c = calcDay(currentDate);
  document.getElementById('s-gelir').textContent         = `₺${c.toplamGelir.toLocaleString('tr-TR')}`;
  document.getElementById('s-musteri-count').textContent = `${c.musteriler.length} müşteri`;
  document.getElementById('s-benzin').textContent        = `₺${c.yakitTuketimi.toFixed(0)}`;
  document.getElementById('s-km-total').textContent      = `${c.musteriKm.toFixed(1)} müş + ${c.bosKm.toFixed(1)} boş = ${c.toplamKm.toFixed(1)} km`;
  document.getElementById('s-benzin-dolum').textContent  = `₺${c.benzinDolum.toLocaleString('tr-TR')}`;
  document.getElementById('s-diger').textContent         = `₺${c.isGiderleri.toLocaleString('tr-TR')}`;
  document.getElementById('s-kisisel').textContent       = `₺${c.kisiselGider.toLocaleString('tr-TR')}`;
  document.getElementById('s-kar').textContent           = `₺${c.netKar.toLocaleString('tr-TR')}`;
  document.getElementById('s-kar-sub').textContent       = c.netKar >= 0 ? '📈 kârlı gün' : '📉 zararlı gün';
  document.getElementById('benzin-display').textContent  = `₺${c.yakitTuketimi.toFixed(0)}`;
  document.querySelector('.summary-card.kar .summary-value').style.color = c.netKar >= 0 ? 'var(--orange)' : 'var(--red)';
  updateTotals();
  renderSaatAnalizi();
}

// ═══════════════════════════════════════════════════════════════════════════
// DÖNEM ÖZETİ
// ═══════════════════════════════════════════════════════════════════════════
let activePeriod = 'week';

function switchPeriod(period, el) {
  activePeriod = period;
  document.querySelectorAll('.period-tab').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  updateTotals();
}

function updateTotals() {
  let range = null, label = '';

  if (activePeriod === 'week') {
    range = getWeekRange();
    label = `${formatDateTR(range.start)} — ${formatDateTR(range.end)}`;
  } else if (activePeriod === 'month') {
    range = getMonthRange();
    const months = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
    const today  = new Date();
    label = `${months[today.getMonth()]} ${today.getFullYear()}`;
  } else {
    label = 'Kayıtların tamamı';
  }

  const r = calcPeriod(range?.start, range?.end);

  document.getElementById('period-range-label').textContent = label;
  document.getElementById('t-gelir').textContent   = `₺${r.tG.toLocaleString('tr-TR')}`;
  document.getElementById('t-benzin').textContent  = `₺${r.tYakit.toFixed(0)}`;
  document.getElementById('t-dolum').textContent   = `₺${r.tDolum.toLocaleString('tr-TR')}`;
  document.getElementById('t-diger').textContent   = `₺${r.tIs.toLocaleString('tr-TR')}`;

  const karEl       = document.getElementById('t-kar');
  karEl.textContent = `₺${r.netKar.toLocaleString('tr-TR')}`;
  karEl.style.color = r.netKar >= 0 ? 'var(--orange)' : 'var(--red)';

  document.getElementById('t-km').textContent      = `${r.tKm.toFixed(1)} km`;
  document.getElementById('t-musteri').textContent = `${r.gun} gün / ${r.tM} müşteri`;
  document.getElementById('t-avg').textContent     = r.gun > 0
    ? `₺${Math.round(r.netKar / r.gun).toLocaleString('tr-TR')} / gün`
    : '₺0 / gün';
  document.getElementById('t-sure').textContent    = r.tSureDk > 0
    ? `${formatSure(r.tSureDk)} (ort. ${formatSure(Math.round(r.tSureDk / r.gun))} / gün)`
    : '—';

  const bugun = todayStr();
  const listEl = document.getElementById('gunluk-liste');
  if (!r.gunler.length) { listEl.innerHTML = ''; return; }
  const satirlar = [...r.gunler].reverse().map(({ date, c, sureDk }) => {
    const kar     = c.netKar;
    const karStr  = `₺${kar.toLocaleString('tr-TR')}`;
    const karColor = kar >= 0 ? 'var(--orange)' : 'var(--red)';
    const isBugun  = date === bugun;
    const tarih    = formatDateTR(date);
    const sureTxt  = sureDk > 0 ? `⏱ ${formatSure(sureDk)}` : '';
    return `
      <div class="gunluk-satir">
        <span class="gunluk-tarih ${isBugun ? 'bugun' : ''}">${tarih}</span>
        <span class="gunluk-badge">${c.musteriler.length} müş</span>
        <span class="gunluk-badge">${c.toplamKm.toFixed(0)} km</span>
        ${sureTxt ? `<span class="gunluk-badge">${sureTxt}</span>` : ''}
        <span class="gunluk-kar" style="color:${karColor}">${karStr}</span>
      </div>`;
  }).join('');
  listEl.innerHTML = `<div class="gunluk-baslik">Günlük Döküm</div>${satirlar}`;
}

// ═══════════════════════════════════════════════════════════════════════════
// GEÇMİŞ GÜNLER
// ═══════════════════════════════════════════════════════════════════════════
function renderGecmis() {
  const dates = Object.keys(getData()).sort((a, b) => b.localeCompare(a));
  const el    = document.getElementById('gecmis-list');
  if (!dates.length) {
    el.innerHTML = '<div class="empty"><div class="empty-icon">📅</div>Henüz kayıt yok</div>'; return;
  }
  el.innerHTML = dates.map(date => {
    const c = calcDay(date);
    return `
      <div class="gecmis-item ${date === currentDate ? 'active' : ''}" onclick="setDate('${date}')">
        <div>
          <div class="gecmis-date">${formatDateTR(date)}</div>
          <div class="gecmis-meta">${c.musteriler.length} müşteri • ${c.toplamKm.toFixed(1)} km • gelir: ₺${c.toplamGelir.toLocaleString('tr-TR')}</div>
        </div>
        <div class="gecmis-kar ${c.netKar >= 0 ? 'pozitif' : 'negatif'}">
          ${c.netKar >= 0 ? '+' : ''}₺${c.netKar.toLocaleString('tr-TR')}
        </div>
      </div>`;
  }).join('');
}

// ═══════════════════════════════════════════════════════════════════════════
// SAAT ANALİZİ (Zaman Analizi)
// ═══════════════════════════════════════════════════════════════════════════
let saatPeriod = 'all';

function switchSaatPeriod(period, el) {
  saatPeriod = period;
  document.querySelectorAll('.saat-period-tab').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  renderSaatAnalizi();
}

function renderSaatAnalizi() {
  const data        = getData();
  const { start, end } = periodRange(saatPeriod);

  const saatSayac = Array.from({ length: 24 }, () => ({ musteri: 0, gelir: 0 }));
  let toplamMusteri = 0;
  const oturumlar  = [];

  Object.keys(data).sort().reverse().forEach(date => {
    if (start && date < start) return;
    if (end   && date > end)   return;
    const dayData = getDayData(date);

    dayData.musteriler.forEach(m => {
      if (!m.saat) return;
      const h = parseInt(m.saat.split(':')[0]);
      if (h >= 0 && h < 24) { saatSayac[h].musteri++; saatSayac[h].gelir += m.ucret; toplamMusteri++; }
    });

    (dayData.bosSeferler || []).forEach(s => { oturumlar.push({ date, ...s }); });
  });

  // Özet istatistikler
  const toplamBosDk = oturumlar.reduce((acc, s) => {
    if (!s.baslangic || !s.bitis) return acc;
    const [bh, bm] = s.baslangic.split(':').map(Number);
    const [eh, em] = s.bitis.split(':').map(Number);
    const fark = (eh * 60 + em) - (bh * 60 + bm);
    return acc + (fark > 0 ? fark : 0);
  }, 0);

  const toplamBosKm = oturumlar.reduce((acc, s) => acc + (s.km || 0), 0);

  let toplamYolDk = 0, toplamBoslukDk = 0;
  Object.keys(data).sort().forEach(date => {
    if (start && date < start) return;
    if (end   && date > end)   return;
    const sirali = getDayData(date).musteriler
      .filter(m => m.saat)
      .sort((a, b) => a.saat.localeCompare(b.saat));
    sirali.forEach((m, i) => {
      if (m.saat && m.teslimSaat) {
        const [ah, am] = m.saat.split(':').map(Number);
        const [th, tm] = m.teslimSaat.split(':').map(Number);
        const dk = (th * 60 + tm) - (ah * 60 + am);
        if (dk > 0) toplamYolDk += dk;
      }
      if (i > 0 && sirali[i-1].teslimSaat && m.saat) {
        const [ph, pm] = sirali[i-1].teslimSaat.split(':').map(Number);
        const [ch, cm] = m.saat.split(':').map(Number);
        const dk = (ch * 60 + cm) - (ph * 60 + pm);
        if (dk > 0) toplamBoslukDk += dk;
      }
    });
  });

  document.getElementById('zaman-stats').innerHTML = `
    <div class="zaman-stat-chip">
      <strong style="color:var(--orange)">${toplamMusteri}</strong>toplam müşteri
    </div>
    <div class="zaman-stat-chip">
      <strong style="color:var(--orange)">${formatSure(toplamYolDk)}</strong>yolda geçen süre
    </div>
    <div class="zaman-stat-chip">
      <strong style="color:#5dade2">${formatSure(toplamBoslukDk)}</strong>yolculuklar arası boşluk
    </div>
    <div class="zaman-stat-chip">
      <strong style="color:#5dade2">${formatSure(toplamBosDk)}</strong>boş sefer süresi
    </div>
  `;

  // Yolculuk zaman çizelgesi
  const tumYolculuklar = [];
  Object.keys(data).sort().reverse().forEach(date => {
    if (start && date < start) return;
    if (end   && date > end)   return;
    getDayData(date).musteriler
      .filter(m => m.saat)
      .sort((a, b) => a.saat.localeCompare(b.saat))
      .forEach((m, i, arr) => {
        const bosluk = (i > 0 && arr[i-1].teslimSaat && m.saat)
          ? (() => {
              const [ph, pm] = arr[i-1].teslimSaat.split(':').map(Number);
              const [ch, cm] = m.saat.split(':').map(Number);
              const dk = (ch * 60 + cm) - (ph * 60 + pm);
              return dk > 0 ? dk : null;
            })()
          : null;
        tumYolculuklar.push({ date, m, boslukOnce: bosluk });
      });
  });

  const maxYolDk = tumYolculuklar.reduce((max, { m }) => {
    if (!m.saat || !m.teslimSaat) return max;
    const [ah, am] = m.saat.split(':').map(Number);
    const [th, tm] = m.teslimSaat.split(':').map(Number);
    return Math.max(max, (th * 60 + tm) - (ah * 60 + am));
  }, 1);

  document.getElementById('yogun-liste').innerHTML = tumYolculuklar.length
    ? tumYolculuklar.slice(0, 12).map(({ date, m, boslukOnce }) => {
        const hasSure = m.saat && m.teslimSaat;
        const [ah, am] = m.saat.split(':').map(Number);
        const [th, tm] = hasSure ? m.teslimSaat.split(':').map(Number) : [0, 0];
        const sureDk   = hasSure ? Math.max((th * 60 + tm) - (ah * 60 + am), 0) : 0;
        const barW     = hasSure ? Math.round(sureDk / maxYolDk * 100) : 0;
        const boslukHtml = boslukOnce
          ? `<div class="analiz-satir" style="opacity:0.45;padding:2px 0;border:none">
               <span style="font-size:10px;color:#5dade2;min-width:52px">⏳ boşluk</span>
               <div class="analiz-bar-bg"><div class="analiz-bar-fill bos" style="width:${Math.round(boslukOnce/maxYolDk*100)}%"></div></div>
               <span class="analiz-sayi" style="font-size:11px;color:#5dade2">${formatSure(boslukOnce)}</span>
             </div>`
          : '';
        return `${boslukHtml}
          <div class="analiz-satir">
            <span class="analiz-saat" style="font-size:12px">${m.saat}${m.teslimSaat ? `→${m.teslimSaat}` : ''}</span>
            <div class="analiz-bar-bg"><div class="analiz-bar-fill" style="width:${barW}%"></div></div>
            <span class="analiz-sayi">${hasSure ? formatSure(sureDk)+' · ' : ''}₺${m.ucret.toLocaleString('tr-TR')}</span>
          </div>`;
      }).join('')
    : '<div style="color:var(--muted);font-size:13px;padding:12px 0">Saat bilgili kayıt yok</div>';

  // Boş sefer oturumları
  const maxBosDk = oturumlar.reduce((max, s) => {
    if (!s.baslangic || !s.bitis) return max;
    const [bh, bm] = s.baslangic.split(':').map(Number);
    const [eh, em] = s.bitis.split(':').map(Number);
    return Math.max(max, (eh * 60 + em) - (bh * 60 + bm));
  }, 1);

  const eskiKmGunler = [];
  Object.keys(data).sort().reverse().forEach(date => {
    if (start && date < start) return;
    if (end   && date > end)   return;
    const dayData = getDayData(date);
    const eskiKm = (dayData.bosKm || 0) - (dayData.bosSeferler || []).reduce((a, s) => a + (s.km || 0), 0);
    if (eskiKm > 0.01) eskiKmGunler.push({ date, km: eskiKm });
  });

  const oturumHtml = oturumlar.slice(0, 10).map(s => {
    const [bh, bm] = (s.baslangic || '00:00').split(':').map(Number);
    const [eh, em] = (s.bitis     || '00:00').split(':').map(Number);
    const dk   = Math.max((eh * 60 + em) - (bh * 60 + bm), 0);
    const barW = Math.round(dk / maxBosDk * 100);
    return `
      <div class="analiz-satir" style="flex-wrap:wrap;gap:4px">
        <span class="analiz-saat" style="color:#5dade2">${s.baslangic}→${s.bitis}</span>
        <div class="analiz-bar-bg" style="min-width:40px"><div class="analiz-bar-fill bos" style="width:${barW}%"></div></div>
        <span class="analiz-sayi">${formatSure(dk)} · ${(s.km||0).toFixed(1)} km</span>
        <span style="font-size:10px;color:var(--muted)">${formatDateTR(s.date)}</span>
      </div>`;
  }).join('');

  const eskiHtml = eskiKmGunler.slice(0, 5).map(g => `
    <div class="analiz-satir" style="opacity:0.6">
      <span class="analiz-saat" style="color:var(--muted);font-size:11px">${formatDateTR(g.date)}</span>
      <span style="font-size:12px;color:var(--muted);flex:1">saat kaydı yok</span>
      <span class="analiz-sayi">${g.km.toFixed(1)} km</span>
    </div>`).join('');

  document.getElementById('bos-oturum-liste').innerHTML =
    (oturumlar.length || eskiKmGunler.length)
      ? oturumHtml + (eskiHtml ? `<div style="margin-top:8px;font-size:10px;color:var(--muted);padding:4px 0">Eski kayıtlar (saat bilgisi yok):</div>${eskiHtml}` : '')
      : '<div style="color:var(--muted);font-size:13px;padding:12px 0">Henüz boş sefer kaydı yok</div>';
}

// ═══════════════════════════════════════════════════════════════════════════
// CSV EXPORT
// ═══════════════════════════════════════════════════════════════════════════
function exportCSV() {
  const data  = getData();
  const dates = Object.keys(data).sort();
  if (!dates.length) { toast('Henüz veri yok!'); return; }

  const header = 'Tarih,Müşteri No,Müşteri Adı,KM,Ücret (₺),Alış Saati,Teslim Saati,Benzin Tük. (₺),Benzin Dolum (₺),İş Giderleri (₺),Net Kar (₺)';
  const rows   = [header];

  dates.forEach(date => {
    const dayData = getDayData(date);
    const c       = calcDay(date);

    if (!dayData.musteriler.length) {
      rows.push([date, '-', '-', 0, 0, '', '', c.yakitTuketimi.toFixed(0), c.benzinDolum.toFixed(0), c.isGiderleri.toFixed(0), c.netKar.toFixed(0)].join(','));
      return;
    }

    dayData.musteriler.forEach((m, i) => {
      const isFirst = i === 0;
      rows.push([
        date,
        i + 1,
        `"${m.isim}"`,
        m.km.toFixed(1),
        m.ucret,
        m.saat       || '',
        m.teslimSaat || '',
        isFirst ? c.yakitTuketimi.toFixed(0) : '',
        isFirst ? c.benzinDolum.toFixed(0)   : '',
        isFirst ? c.isGiderleri.toFixed(0)   : '',
        isFirst ? c.netKar.toFixed(0)         : '',
      ].join(','));
    });
  });

  const blob = new Blob(['﻿' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a    = document.createElement('a');
  a.href     = URL.createObjectURL(blob);
  a.download = `tag-${todayStr()}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('CSV indirildi ✓');
}
