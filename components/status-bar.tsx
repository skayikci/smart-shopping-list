'use client';

import { Wifi, WifiOff, RefreshCw, Download, Database, Server, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface StatusBarProps {
  isOnline: boolean;
  swStatus: 'loading' | 'registered' | 'error' | 'unsupported';
  isSyncing: boolean;
  pendingCount: number;
  conflictCount: number;
  isInstallable: boolean;
  onSync: (trigger?: 'manual' | 'background') => void;
  onInstall: () => void;
}

export function StatusBar({
  isOnline,
  swStatus,
  isSyncing,
  pendingCount,
  conflictCount,
  isInstallable,
  onSync,
  onInstall,
}: StatusBarProps) {
  return (
    <div className="bg-card border-b border-border px-4 py-3">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        {/* Sol: Durum göstergeleri */}
        <div className="flex items-center gap-4 text-sm">
          {/* Online/Offline */}
          <div
            className={cn(
              'flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium',
              isOnline 
                ? 'bg-success/10 text-success' 
                : 'bg-warning/10 text-warning'
            )}
          >
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5" />
                <span>Online</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5" />
                <span>Offline</span>
              </>
            )}
          </div>

          {/* Service Worker */}
          <div
            className={cn(
              'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs',
              swStatus === 'registered' && 'bg-muted text-muted-foreground',
              swStatus === 'loading' && 'bg-muted text-muted-foreground animate-pulse',
              swStatus === 'error' && 'bg-destructive/10 text-destructive',
              swStatus === 'unsupported' && 'bg-muted text-muted-foreground'
            )}
          >
            <Server className="w-3 h-3" />
            <span>
              {swStatus === 'registered' && 'SW Aktif'}
              {swStatus === 'loading' && 'SW Yükleniyor...'}
              {swStatus === 'error' && 'SW Hata'}
              {swStatus === 'unsupported' && 'SW Desteklenmiyor'}
            </span>
          </div>

          {/* IndexedDB göstergesi */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-muted text-muted-foreground text-xs">
            <Database className="w-3 h-3" />
            <span>IndexedDB</span>
          </div>

          {/* Pending count */}
          {pendingCount > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
              <span>{pendingCount} bekliyor</span>
            </div>
          )}

          {/* Conflict count */}
          {conflictCount > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-destructive/10 text-destructive text-xs font-medium">
              <AlertTriangle className="w-3 h-3" />
              <span>{conflictCount} conflict</span>
            </div>
          )}
        </div>

        {/* Sağ: Aksiyonlar */}
        <div className="flex items-center gap-2">
          {isInstallable && (
            <Button
              variant="outline"
              size="sm"
              onClick={onInstall}
              className="text-xs bg-transparent"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Yükle
            </Button>
          )}

          <Button
            variant="default"
            size="sm"
            onClick={() => onSync('manual')}
            disabled={isSyncing || !isOnline || (pendingCount === 0 && conflictCount === 0)}
            className="text-xs"
          >
            <RefreshCw className={cn('w-3.5 h-3.5 mr-1.5', isSyncing && 'animate-spin')} />
            {isSyncing ? 'Senkronize...' : 'Senkronize Et'}
          </Button>
        </div>
      </div>
    </div>
  );
}
