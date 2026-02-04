'use client';

import { useState } from 'react';
import { Check, Trash2, AlertTriangle, Cloud, CloudOff, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ShoppingItem as ShoppingItemType } from '@/lib/indexed-db';

interface ShoppingItemProps {
  item: ShoppingItemType;
  onToggle: (item: ShoppingItemType) => void;
  onDelete: (id: string) => void;
  onSimulateConflict: (id: string) => void;
  onSimulateError: (id: string) => void;
}

export function ShoppingItemCard({
  item,
  onToggle,
  onDelete,
  onSimulateConflict,
  onSimulateError,
}: ShoppingItemProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    await onDelete(item.id);
  };

  const getSyncIcon = () => {
    switch (item.syncStatus) {
      case 'synced':
        return <Cloud className="w-3.5 h-3.5 text-success" />;
      case 'pending':
        return <CloudOff className="w-3.5 h-3.5 text-warning" />;
      case 'conflict':
        return <AlertTriangle className="w-3.5 h-3.5 text-destructive" />;
    }
  };

  const getSyncLabel = () => {
    switch (item.syncStatus) {
      case 'synced':
        return 'Senkronize';
      case 'pending':
        return 'Bekliyor';
      case 'conflict':
        return 'Conflict!';
    }
  };

  return (
    <div
      className={cn(
        'group relative bg-card rounded-xl border transition-all duration-200',
        item.completed && 'opacity-60',
        item.syncStatus === 'conflict' && 'border-destructive/50 bg-destructive/5',
        isDeleting && 'scale-95 opacity-50'
      )}
    >
      <div className="flex items-center gap-3 p-4">
        {/* Checkbox */}
        <button
          onClick={() => onToggle(item)}
          className={cn(
            'flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all',
            item.completed
              ? 'bg-success border-success text-success-foreground'
              : 'border-muted-foreground/30 hover:border-success'
          )}
          aria-label={item.completed ? 'Tamamlanmadı olarak işaretle' : 'Tamamlandı olarak işaretle'}
        >
          {item.completed && <Check className="w-3.5 h-3.5" />}
        </button>

        {/* İçerik */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'font-medium truncate',
                item.completed && 'line-through text-muted-foreground'
              )}
            >
              {item.name}
            </span>
            {item.quantity > 1 && (
              <span className="text-xs bg-muted px-1.5 py-0.5 rounded text-muted-foreground">
                x{item.quantity}
              </span>
            )}
          </div>

          {/* Meta bilgiler */}
          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
            {/* Sync durumu */}
            <div className="flex items-center gap-1">
              {getSyncIcon()}
              <span>{getSyncLabel()}</span>
            </div>

            {/* Versiyon */}
            <span className="opacity-60">v{item.version}</span>

            {/* Güncelleme zamanı */}
            <span className="opacity-60">
              {new Date(item.updatedAt).toLocaleTimeString('tr-TR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
        </div>

        {/* Aksiyonlar */}
        <div className="flex items-center gap-1">
          {/* Conflict simülasyonu butonu (demo için) - her zaman görünür */}
          {item.syncStatus === 'synced' && (
            <>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 border-warning/50 text-warning hover:text-warning hover:bg-warning/10 bg-transparent"
                onClick={() => onSimulateConflict(item.id)}
                title="Server'da değişiklik simüle et (Conflict oluştur)"
              >
                <Zap className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 border-destructive/40 text-destructive hover:text-destructive hover:bg-destructive/10 bg-transparent"
                onClick={() => onSimulateError(item.id)}
                title="Server hatası simüle et"
              >
                <AlertTriangle className="w-4 h-4" />
              </Button>
            </>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Conflict banner */}
      {item.syncStatus === 'conflict' && (
        <div className="px-4 pb-3">
          <div className="bg-destructive/10 rounded-lg p-3 text-sm">
            <p className="text-destructive font-medium mb-1">
              Conflict Tespit Edildi!
            </p>
            <p className="text-muted-foreground text-xs">
              Bu öğe server'da değiştirilmiş. Senkronize ederek çözebilirsiniz.
              Gerçek uygulamada "Local'i koru" veya "Server'ı al" seçenekleri sunulur.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
