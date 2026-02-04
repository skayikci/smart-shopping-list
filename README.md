# Smart Shopping List PWA

PWA (Progressive Web App) kavramlarını öğretmek için tasarlanmış minimal bir demo uygulaması.

## Amaç

Bu uygulama sunum ve eğitim amaçlıdır. Aşağıdaki PWA konseptlerini interaktif olarak gösterir:

- **Service Worker** - Offline çalışma ve cache stratejileri
- **IndexedDB** - Tarayıcı tarafında NoSQL veritabanı
- **Conflict Resolution** - Offline/online veri çakışma çözümü

## Özellikler

### Alışveriş Listesi
- Ürün ekleme, silme, satın alındı olarak işaretleme
- Her öğede senkronizasyon durumu göstergesi
- Tamamen offline çalışabilme

### PWA Durumu
- Online/Offline durum göstergesi
- Service Worker kayıt durumu
- Bekleyen senkronizasyon sayısı
- Manuel senkronizasyon butonu

### Conflict Simülasyonu
- Senkronize öğelerde ⚡ butonu ile server değişikliği simüle edilebilir
- Version tracking ile çakışma tespiti
- Görsel conflict durumu gösterimi

## Teknik Detaylar

### Veri Modeli

```typescript
interface ShoppingItem {
  id: string
  name: string
  quantity: number
  purchased: boolean
  syncStatus: 'synced' | 'pending' | 'conflict'
  version: number
  localVersion: number
  serverVersion: number
  createdAt: Date
  updatedAt: Date
}
```

### Dosya Yapısı

```
├── app/
│   ├── page.tsx              # Ana sayfa
│   ├── layout.tsx            # Root layout + metadata
│   └── api/sw/route.ts       # Service Worker endpoint
├── components/
│   ├── status-bar.tsx        # PWA durum göstergesi
│   ├── shopping-item.tsx     # Liste öğesi komponenti
│   ├── add-item-form.tsx     # Ürün ekleme formu
│   └── concept-card.tsx      # Eğitim kartları
├── hooks/
│   ├── use-pwa.ts            # PWA durumu ve SW yönetimi
│   └── use-shopping-list.ts  # Liste CRUD + IndexedDB
├── lib/
│   ├── indexed-db.ts         # IndexedDB wrapper
│   └── sync-service.ts       # Senkronizasyon servisi
└── public/
    ├── manifest.json         # PWA manifest
    ├── icon-192.png          # PWA ikonu
    └── icon-512.png          # PWA ikonu
```

### Kullanılan Teknolojiler

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS v4
- shadcn/ui
- IndexedDB (native API)

## Demo Senaryosu

1. **IndexedDB Demo**
   - Ürün ekleyin, DevTools > Application > IndexedDB'den veriyi görün
   - Sayfa yenilendiğinde verinin korunduğunu gösterin

2. **Offline Demo**
   - DevTools > Network > Offline moduna alın
   - Ürün eklemeye devam edin (pending badge görünür)
   - Online'a dönünce senkronize edin

3. **Conflict Demo**
   - Synced bir öğede ⚡ butonuna tıklayın
   - "Senkronize Et" butonuna tıklayın
   - Conflict badge'ini ve çözüm seçeneklerini gösterin

## Kurulum

```bash
# Bağımlılıkları yükle
npm install

# Geliştirme sunucusunu başlat
npm run dev
```

## Lisans

MIT

## Notlar (Sonradan Eklenenler)

- `metadata.viewport` kaldırılıp `export const viewport` kullanıldı.
- `public/sw.js` eklendi (Service Worker dosyası).
- `public/icon-light-32x32.png`, `public/icon-dark-32x32.png` ve `public/icon.svg` eklendi.
- Senkronize edilecek veri yoksa "Senkronize Et" butonu disabled.
- Sync sırasında pending öğelerde server değişikliği varsa conflict’e düşecek şekilde güncellendi.
