'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  type ShoppingItem,
  type SyncEvent,
  initDB,
  getAllItems,
  addItem,
  updateItem,
  deleteItem,
  clearAllData,
  addSyncEvent,
  getSyncEvents,
  clearSyncEvents,
} from '@/lib/indexed-db';
import {
  syncPendingItems,
  simulateServerChange,
  simulateServerError,
  clearServerData,
  type SyncResult,
} from '@/lib/sync-service';

export interface ShoppingListState {
  items: ShoppingItem[];
  syncHistory: SyncEvent[];
  isLoading: boolean;
  error: string | null;
  lastSync: Date | null;
  syncResult: SyncResult | null;
  isSyncing: boolean;
}

type SyncTrigger = 'manual' | 'background';

export function useShoppingList() {
  const [state, setState] = useState<ShoppingListState>({
    items: [],
    syncHistory: [],
    isLoading: true,
    error: null,
    lastSync: null,
    syncResult: null,
    isSyncing: false,
  });

  // IndexedDB'den verileri yükle
  const loadItems = useCallback(async () => {
    try {
      await initDB();
      const items = await getAllItems();
      setState(prev => ({ ...prev, items, isLoading: false, error: null }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: 'Veriler yüklenemedi',
      }));
    }
  }, []);

  const loadSyncHistory = useCallback(async () => {
    try {
      const events = await getSyncEvents();
      setState(prev => ({ ...prev, syncHistory: events }));
    } catch {
      setState(prev => ({ ...prev, error: 'Sync geçmişi okunamadı' }));
    }
  }, []);

  // İlk yükleme
  useEffect(() => {
    loadItems();
    loadSyncHistory();

    // Sync gerektiğinde dinle
    const handleSyncRequired = () => {
      syncItems('background');
    };

    window.addEventListener('pwa-sync-required', handleSyncRequired);
    return () => {
      window.removeEventListener('pwa-sync-required', handleSyncRequired);
    };
  }, [loadItems, loadSyncHistory]);

  // Yeni ürün ekle
  const add = useCallback(async (name: string, quantity: number = 1) => {
    try {
      const newItem = await addItem({ name, quantity, completed: false });
      setState(prev => ({
        ...prev,
        items: [newItem, ...prev.items],
      }));
      return newItem;
    } catch (error) {
      setState(prev => ({ ...prev, error: 'Ürün eklenemedi' }));
      return null;
    }
  }, []);

  // Ürünü güncelle
  const update = useCallback(async (item: ShoppingItem) => {
    try {
      const updatedItem = await updateItem(item);
      setState(prev => ({
        ...prev,
        items: prev.items.map(i => i.id === item.id ? updatedItem : i),
      }));
      return updatedItem;
    } catch (error) {
      setState(prev => ({ ...prev, error: 'Ürün güncellenemedi' }));
      return null;
    }
  }, []);

  // Ürünü tamamla/tamamlama
  const toggleComplete = useCallback(async (item: ShoppingItem) => {
    return update({ ...item, completed: !item.completed });
  }, [update]);

  // Ürünü sil
  const remove = useCallback(async (id: string) => {
    try {
      await deleteItem(id);
      setState(prev => ({
        ...prev,
        items: prev.items.filter(i => i.id !== id),
      }));
      return true;
    } catch (error) {
      setState(prev => ({ ...prev, error: 'Ürün silinemedi' }));
      return false;
    }
  }, []);

  // Senkronizasyon
  const syncItems = useCallback(async (trigger: SyncTrigger | Event = 'manual') => {
    const effectiveTrigger: SyncTrigger =
      trigger === 'background' || trigger === 'manual' ? trigger : 'manual';
    setState(prev => ({ ...prev, isSyncing: true }));
    
    try {
      const result = await syncPendingItems();
      try {
        await addSyncEvent({
          success: result.success,
          synced: result.synced,
          conflicts: result.conflicts,
          errors: result.errors,
          isOnline: navigator.onLine,
          trigger: effectiveTrigger,
        });
      } catch (historyError) {
        console.warn('[PWA] Sync history not saved:', historyError);
      }
      await loadItems(); // Güncel listeyi yükle
      try {
        await loadSyncHistory();
      } catch (historyError) {
        console.warn('[PWA] Sync history not loaded:', historyError);
      }
      
      setState(prev => ({
        ...prev,
        isSyncing: false,
        lastSync: new Date(),
        syncResult: result,
      }));
      
      return result;
    } catch (error) {
      setState(prev => ({
        ...prev,
        isSyncing: false,
        error: 'Senkronizasyon başarısız',
      }));
      return null;
    }
  }, [loadItems, loadSyncHistory]);

  // Conflict simülasyonu (demo için)
  const simulateConflict = useCallback((itemId: string) => {
    const item = state.items.find(i => i.id === itemId);
    if (item) {
      // Server'da veriyi değiştir
      simulateServerChange(itemId, `${item.name} (SERVER DEĞİŞTİRDİ)`);
    }
  }, [state.items]);

  // Hata simülasyonu (demo için)
  const simulateError = useCallback(async (itemId: string) => {
    const item = state.items.find(i => i.id === itemId);
    if (item) {
      simulateServerError(itemId);
      await update(item);
    }
  }, [state.items, update]);

  // Tüm verileri temizle
  const clearAll = useCallback(async () => {
    try {
      await clearAllData();
      clearServerData();
      setState(prev => ({
        ...prev,
        items: [],
        lastSync: null,
        syncResult: null,
      }));
    } catch (error) {
      setState(prev => ({ ...prev, error: 'Veriler silinemedi' }));
    }
  }, []);

  const clearHistory = useCallback(async () => {
    try {
      await clearSyncEvents();
      setState(prev => ({ ...prev, syncHistory: [] }));
    } catch {
      setState(prev => ({ ...prev, error: 'Sync geçmişi temizlenemedi' }));
    }
  }, []);

  // Hata temizle
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  return {
    ...state,
    add,
    update,
    toggleComplete,
    remove,
    syncItems,
    simulateError,
    clearHistory,
    simulateConflict,
    clearAll,
    clearError,
    reload: loadItems,
  };
}
