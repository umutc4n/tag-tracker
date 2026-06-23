# Tag — Gelir/Gider Takip Uygulaması

Martı gibi elektrikli scooter paylaşım platformlarında çalışan kuryelere yönelik günlük gelir/gider takip uygulaması.

## Özellikler

- **Müşteri takibi** — KM, ücret, alış/teslim saati kaydı
- **Gider takibi** — Benzin dolumu, market, yemek, Martı ücreti ve diğer giderler; iş/kişisel ayrımı
- **Otomatik benzin hesabı** — Toplam KM × ₺6 tüketim katsayısı
- **Boş Sefer Tracker** — GPS ile boşta geçirilen mesafeyi ölçer
- **Zaman Analizi** — Yolculuk süreleri, yolculuklar arası boşluklar, boş sefer oturumları
- **Dönem Özeti** — Haftalık / aylık / tüm zamanlar karşılaştırması
- **Kalıcı depolama** — [File System Access API](https://developer.mozilla.org/en-US/docs/Web/API/File_System_Access_API) ile JSON dosyasına yazma; localStorage yedek
- **CSV export** — Tüm veriyi Excel uyumlu CSV'ye aktar

## Kurulum

Harici bağımlılık yoktur — saf HTML/CSS/JS.

### Tek komut (macOS)

```bash
bash marti-baslat.sh
```

Script şunları yapar: 8181 portunu temizler → `python3 -m http.server` başlatır → tarayıcıyı açar.

### Manuel

```bash
cd /proje/dizini
python3 -m http.server 8181
# Tarayıcıda aç: http://localhost:8181
```

> **Not:** GPS ve File System Access API'nin çalışması için `http://localhost` gereklidir; doğrudan `file://` ile açmak bu özellikleri devre dışı bırakır.

## Tarayıcı Desteği

| Özellik | Chrome / Edge | Firefox | Safari |
|---|---|---|---|
| Tüm özellikler | ✅ | ⚠️ Kısmi | ⚠️ Kısmi |
| File System Access API | ✅ | ❌ | ❌ |
| GPS (`watchPosition`) | ✅ | ✅ | ✅ |

Chrome veya Edge kullanılması önerilir.

## Dosya Yapısı

```
├── index.html          # Uygulama giriş noktası (sadece HTML yapısı)
├── tag.css             # Tüm stiller
├── js/
│   ├── data.js         # Sabitler, localStorage, IndexedDB, File System API
│   ├── calc.js         # Tarih yardımcıları, günlük/dönem hesapları
│   ├── gps.js          # Boş Sefer GPS tracker
│   ├── ui.js           # Render fonksiyonları, CSV export
│   └── app.js          # Müşteri/gider CRUD, tarih navigasyonu, init
├── marti-baslat.sh     # macOS başlatma scripti
└── LICENSE
```

### Veri Modeli

Veriler `localStorage` anahtarı `marti-tag` altında aşağıdaki yapıda tutulur:

```json
{
  "2026-06-23": {
    "musteriler": [
      {
        "id": "abc123",
        "isim": "Ahmet",
        "km": 3.5,
        "ucret": 85,
        "saat": "14:30",
        "teslimSaat": "14:52"
      }
    ],
    "giderler": {
      "liste": [
        {
          "id": "def456",
          "kategori": "benzindolum",
          "aciklama": "Shell",
          "tutar": 500,
          "dahilKara": true,
          "saat": "09:00"
        }
      ]
    },
    "bosKm": 12.4,
    "bosSeferler": [
      { "baslangic": "10:15", "bitis": "10:52", "km": 5.2 }
    ]
  }
}
```

### Script Yükleme Sırası

JS dosyaları global kapsam paylaşır ve bu sırayla yüklenmelidir:

```
data.js → calc.js → ui.js → gps.js → app.js
```

## GPS Nasıl Çalışır?

`gps.js` içindeki boş sefer tracker:

1. `navigator.geolocation.watchPosition` ile sürekli konum dinler
2. `GPS_ACCURACY_THRESHOLD_M` (varsayılan: 200m) üzerindeki sinyalleri atar
3. İlk geçerli konumu referans noktası olarak kaydeder
4. Her yeni konumda [Haversine formülü](https://en.wikipedia.org/wiki/Haversine_formula) ile mesafe hesaplar
5. `GPS_JUMP_FILTER_KM` (300m) üzerindeki sıçramaları GPS hatası sayar ve atlar
6. `GPS_MIN_MOVE_KM` (3m) altındaki hareketi gürültü sayar
7. Sinyal kopunca `GPS_RECONNECT_DELAY_MS` (3sn) sonra yeniden bağlanır

## Lisans

MIT
