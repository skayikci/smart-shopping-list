'use client';

import { ShoppingCart, Server, Database, GitBranch, Trash2, Info, Menu, History } from 'lucide-react';
import { usePWA } from '@/hooks/use-pwa';
import { useShoppingList } from '@/hooks/use-shopping-list';
import { StatusBar } from '@/components/status-bar';
import { ShoppingItemCard } from '@/components/shopping-item';
import { AddItemForm } from '@/components/add-item-form';
import { ConceptCard } from '@/components/concept-card';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetTrigger } from '@/components/ui/sheet';

export default function Home() {
  const pwa = usePWA();
  const shoppingList = useShoppingList();

  const pendingCount = shoppingList.items.filter(i => i.syncStatus === 'pending').length;
  const conflictCount = shoppingList.items.filter(i => i.syncStatus === 'conflict').length;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-50">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-primary text-primary-foreground">
                <ShoppingCart className="w-6 h-6" />
              </div>
              <div>
                <h1 className="font-bold text-lg">Smart Shopping List</h1>
                <p className="text-xs text-muted-foreground">PWA Demo</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={shoppingList.clearAll}
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="w-4 h-4 mr-1.5" />
                Temizle
              </Button>

              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Menü">
                    <Menu className="w-5 h-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[360px] sm:w-[420px]">
                  <SheetHeader>
                    <SheetTitle className="flex items-center gap-2 text-base tracking-tight">
                      <History className="w-4 h-4" />
                      Senkronizasyon Geçmişi
                    </SheetTitle>
                    <SheetDescription className="text-xs leading-relaxed">
                      Uygulama kapanıp açılsa da saklanan tüm sync eventleri.
                    </SheetDescription>
                  </SheetHeader>

                  <div className="mt-4 space-y-4">
                    <div className="rounded-lg border bg-card/80 p-3 shadow-sm">
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground uppercase tracking-wider">
                        <span>Toplam {shoppingList.syncHistory.length} Event</span>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-[11px] uppercase tracking-wide"
                          onClick={shoppingList.clearHistory}
                          disabled={shoppingList.syncHistory.length === 0}
                        >
                          Geçmişi Temizle
                        </Button>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="rounded-md bg-success/10 py-1.5 font-medium text-success">
                          {shoppingList.syncHistory.reduce((sum, e) => sum + e.synced, 0)} Sync
                        </div>
                        <div className="rounded-md bg-warning/10 py-1.5 font-medium text-warning">
                          {shoppingList.syncHistory.reduce((sum, e) => sum + e.conflicts, 0)} Conflict
                        </div>
                        <div className="rounded-md bg-destructive/10 py-1.5 font-medium text-destructive">
                          {shoppingList.syncHistory.reduce((sum, e) => sum + e.errors.length, 0)} Hata
                        </div>
                      </div>
                    </div>

                    {shoppingList.syncHistory.length === 0 ? (
                      <div className="rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">
                        Henüz senkronizasyon yapılmadı.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-1">
                        {shoppingList.syncHistory.map((event, index) => (
                          <div
                            key={event.id}
                            className={`rounded-lg border bg-card/80 p-3 text-sm shadow-sm ${index === 0 ? 'ring-1 ring-primary/30' : ''}`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-semibold tracking-tight">
                                {new Date(event.createdAt).toLocaleTimeString('tr-TR', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  second: '2-digit',
                                })}
                              </span>
                              <span className="text-[10px] rounded-full bg-muted/70 px-2 py-0.5 font-medium uppercase tracking-wide text-muted-foreground">
                                {event.trigger === 'manual' ? 'Manuel' : 'Background'}
                              </span>
                            </div>
                            <div className="mt-2 flex items-center gap-2 text-[11px] font-medium">
                              <span className="rounded-md bg-success/10 px-2 py-0.5 text-success">
                                {event.synced} Sync
                              </span>
                              <span className="rounded-md bg-warning/10 px-2 py-0.5 text-warning">
                                {event.conflicts} Conflict
                              </span>
                              <span className="rounded-md bg-destructive/10 px-2 py-0.5 text-destructive">
                                {event.errors.length} Hata
                              </span>
                            </div>
                            {event.errors.length > 0 && (
                              <div className="mt-2 text-[11px] text-destructive/90">
                                {event.errors.join(', ')}
                              </div>
                            )}
                            <div className="mt-2 text-[11px] text-muted-foreground/90 uppercase tracking-wide">
                              {event.isOnline ? 'Online' : 'Offline'} ·{' '}
                              {event.success ? 'Başarılı' : 'Başarısız'}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </header>

      {/* Status Bar */}
      <StatusBar
        isOnline={pwa.isOnline}
        swStatus={pwa.swStatus}
        isSyncing={shoppingList.isSyncing}
        pendingCount={pendingCount}
        conflictCount={conflictCount}
        isInstallable={pwa.isInstallable}
        onSync={shoppingList.syncItems}
        onInstall={pwa.installPWA}
      />

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-4 py-6">
        <div className="space-y-6">
          {/* Kavram Açıklamaları */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Info className="w-4 h-4" />
              <span>PWA Kavramları</span>
            </div>

            <ConceptCard
              title="Service Worker"
              icon={<Server className="w-5 h-5" />}
              color="green"
              defaultOpen={true}
            >
              <ul className="space-y-2 list-disc list-inside">
                <li>Tarayıcı ile network arasında bir <strong>proxy</strong> gibi çalışır</li>
                <li>Sayfayı <strong>cache</strong>'leyerek offline erişim sağlar</li>
                <li><strong>Background Sync</strong> ile çevrimdışı değişiklikleri senkronize eder</li>
                <li>Push notification desteği sunar</li>
              </ul>
              <div className="mt-3 p-2 bg-muted/50 rounded text-xs font-mono">
                <span className="text-muted-foreground">// Cache-First Stratejisi</span><br />
                {'caches.match(request) || fetch(request)'}
              </div>
            </ConceptCard>

            <ConceptCard
              title="IndexedDB"
              icon={<Database className="w-5 h-5" />}
              color="blue"
            >
              <ul className="space-y-2 list-disc list-inside">
                <li>Tarayıcıda çalışan <strong>NoSQL veritabanı</strong></li>
                <li>LocalStorage'dan çok daha fazla veri saklayabilir (GB'larca)</li>
                <li>Asenkron API ile performanslı çalışır</li>
                <li>Object Store, Index ve Transaction kavramları</li>
              </ul>
              <div className="mt-3 p-2 bg-muted/50 rounded text-xs font-mono">
                <span className="text-muted-foreground">// Veri ekleme</span><br />
                {'store.add({ id, name, syncStatus: "pending" })'}
              </div>
            </ConceptCard>

            <ConceptCard
              title="Conflict Resolution"
              icon={<GitBranch className="w-5 h-5" />}
              color="orange"
            >
              <ul className="space-y-2 list-disc list-inside">
                <li>Offline'da yapılan değişiklikler server ile <strong>çakışabilir</strong></li>
                <li><strong>Last-Write-Wins (LWW)</strong>: Son yazan kazanır</li>
                <li><strong>Version Vector</strong>: Her değişiklik versiyon numarası alır</li>
                <li><strong>Manual Resolution</strong>: Kullanıcıya seçim sunulur</li>
              </ul>
              <div className="mt-3 p-2 bg-warning/20 rounded text-xs">
                <strong>Demo:</strong> Bir öğeyi "synced" yaptıktan sonra ⚡ butonuna basarak server değişikliği simüle edin.
                Sonra tekrar senkronize ettiğinizde conflict göreceksiniz.
              </div>
            </ConceptCard>
          </section>

          {/* Add Item Form */}
          <AddItemForm onAdd={shoppingList.add} />

          {/* Shopping List */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">
                Alışveriş Listesi
                <span className="text-muted-foreground font-normal ml-2">
                  ({shoppingList.items.length} öğe)
                </span>
              </h2>
              {shoppingList.lastSync && (
                <span className="text-xs text-muted-foreground">
                  Son sync: {shoppingList.lastSync.toLocaleTimeString('tr-TR')}
                </span>
              )}
            </div>

            {shoppingList.isLoading ? (
              <div className="text-center py-12 text-muted-foreground">
                Yükleniyor...
              </div>
            ) : shoppingList.items.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground bg-card rounded-xl border">
                <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>Liste boş</p>
                <p className="text-xs mt-1">Yukarıdan ürün ekleyebilirsiniz</p>
              </div>
            ) : (
              <div className="space-y-2">
                {shoppingList.items.map((item) => (
                  <ShoppingItemCard
                    key={item.id}
                    item={item}
                    onToggle={shoppingList.toggleComplete}
                    onDelete={shoppingList.remove}
                    onSimulateConflict={shoppingList.simulateConflict}
                    onSimulateError={shoppingList.simulateError}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Sync Result */}
          {shoppingList.syncResult && (
            <div className="bg-card rounded-xl border p-4 text-sm">
              <h3 className="font-semibold mb-2">Son Senkronizasyon Sonucu</h3>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-success">{shoppingList.syncResult.synced}</div>
                  <div className="text-xs text-muted-foreground">Senkronize</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-warning">{shoppingList.syncResult.conflicts}</div>
                  <div className="text-xs text-muted-foreground">Conflict</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-destructive">{shoppingList.syncResult.errors.length}</div>
                  <div className="text-xs text-muted-foreground">Hata</div>
                </div>
              </div>
            </div>
          )}

          {/* Footer */}
          <footer className="text-center text-xs text-muted-foreground py-6 border-t border-border">
            <p>PWA Demo - Service Worker, IndexedDB & Conflict Resolution</p>
            <p className="mt-1">
              Tarayıcı DevTools {'>'} Application {'>'} Service Workers & IndexedDB
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
}
