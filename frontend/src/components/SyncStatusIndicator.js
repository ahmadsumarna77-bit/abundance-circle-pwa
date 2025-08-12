import React, { useState, useEffect } from 'react';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Progress } from './ui/progress';
import { toast } from 'sonner';
import { 
  Wifi, 
  WifiOff, 
  RefreshCw, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  Database
} from 'lucide-react';
import SyncService from '../services/syncService';
import OfflineStorage from '../services/offlineStorage';

const SyncStatusIndicator = ({ language = 'id' }) => {
  const [syncStatus, setSyncStatus] = useState({
    isOnline: navigator.onLine,
    isSyncing: false,
    lastSync: null,
    pendingItems: 0,
    error: null
  });
  const [syncProgress, setSyncProgress] = useState(0);
  const [storageStats, setStorageStats] = useState({});

  const texts = {
    id: {
      online: 'Online',
      offline: 'Offline',
      synced: 'Tersinkronisasi',
      syncing: 'Menyinkronkan...',
      failed: 'Gagal Sinkronisasi',
      localOnly: 'Tersimpan Lokal',
      pending: 'Menunggu Sinkronisasi',
      manualSync: 'Sinkronkan Manual',
      lastSync: 'Sinkronisasi terakhir',
      pendingItems: 'item menunggu',
      syncSuccess: 'Sinkronisasi berhasil!',
      syncError: 'Sinkronisasi gagal',
      offlineMode: 'Mode Offline - Data tersimpan lokal',
      storageStats: 'Statistik Penyimpanan'
    },
    en: {
      online: 'Online',
      offline: 'Offline', 
      synced: 'Synchronized',
      syncing: 'Syncing...',
      failed: 'Sync Failed',
      localOnly: 'Saved Locally',
      pending: 'Pending Sync',
      manualSync: 'Manual Sync',
      lastSync: 'Last synced',
      pendingItems: 'items pending',
      syncSuccess: 'Sync successful!',
      syncError: 'Sync failed',
      offlineMode: 'Offline Mode - Data saved locally',
      storageStats: 'Storage Statistics'
    }
  };

  const t = texts[language];

  useEffect(() => {
    const updateStatus = () => {
      setSyncStatus(prev => ({
        ...prev,
        isOnline: navigator.onLine
      }));
    };

    const syncListener = (status) => {
      console.log('Sync status update:', status);
      
      if (status.status === 'syncing') {
        setSyncStatus(prev => ({ ...prev, isSyncing: true, error: null }));
        setSyncProgress(status.progress || 0);
      } else if (status.status === 'completed') {
        setSyncStatus(prev => ({ 
          ...prev, 
          isSyncing: false, 
          lastSync: new Date(),
          error: null
        }));
        setSyncProgress(100);
        toast.success(t.syncSuccess);
        loadStorageStats();
      } else if (status.status === 'error') {
        setSyncStatus(prev => ({ 
          ...prev, 
          isSyncing: false,
          error: status.error
        }));
        setSyncProgress(0);
        toast.error(`${t.syncError}: ${status.error}`);
      } else if (status.status === 'offline') {
        setSyncStatus(prev => ({ ...prev, isOnline: false, isSyncing: false }));
        toast.info(t.offlineMode);
      }
    };

    const loadStorageStats = async () => {
      const stats = await OfflineStorage.getStorageStats();
      setStorageStats(stats);
      setSyncStatus(prev => ({ ...prev, pendingItems: stats.pendingSync }));
    };

    // Set up event listeners
    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);
    SyncService.addSyncListener(syncListener);

    // Load initial data
    loadStorageStats();
    updateStatus();

    return () => {
      window.removeEventListener('online', updateStatus);
      window.removeEventListener('offline', updateStatus);
      SyncService.removeSyncListener(syncListener);
    };
  }, [t]);

  const handleManualSync = async () => {
    if (!navigator.onLine) {
      toast.error('Tidak dapat sinkronisasi saat offline');
      return;
    }

    try {
      await SyncService.triggerManualSync();
    } catch (error) {
      console.error('Manual sync failed:', error);
      toast.error(`${t.syncError}: ${error.message}`);
    }
  };

  const getStatusIcon = () => {
    if (syncStatus.isSyncing) {
      return <RefreshCw className="w-4 h-4 animate-spin" />;
    }
    
    if (!syncStatus.isOnline) {
      return <WifiOff className="w-4 h-4" />;
    }
    
    if (syncStatus.error) {
      return <AlertCircle className="w-4 h-4" />;
    }
    
    if (syncStatus.pendingItems > 0) {
      return <Clock className="w-4 h-4" />;
    }
    
    return <CheckCircle className="w-4 h-4" />;
  };

  const getStatusText = () => {
    if (syncStatus.isSyncing) {
      return t.syncing;
    }
    
    if (!syncStatus.isOnline) {
      return t.offline;
    }
    
    if (syncStatus.error) {
      return t.failed;
    }
    
    if (syncStatus.pendingItems > 0) {
      return `${syncStatus.pendingItems} ${t.pendingItems}`;
    }
    
    return t.synced;
  };

  const getStatusColor = () => {
    if (syncStatus.isSyncing) {
      return 'bg-blue-500';
    }
    
    if (!syncStatus.isOnline) {
      return 'bg-orange-500';
    }
    
    if (syncStatus.error) {
      return 'bg-red-500';
    }
    
    if (syncStatus.pendingItems > 0) {
      return 'bg-yellow-500';
    }
    
    return 'bg-green-500';
  };

  return (
    <div className="space-y-3">
      {/* Main Status Badge */}
      <div className="flex items-center justify-between">
        <Badge className={`${getStatusColor()} text-white flex items-center gap-2`}>
          {getStatusIcon()}
          {getStatusText()}
        </Badge>
        
        {syncStatus.isOnline && !syncStatus.isSyncing && (
          <Button 
            variant="outline" 
            size="sm"
            onClick={handleManualSync}
            className="h-7 px-2 text-xs"
          >
            <RefreshCw className="w-3 h-3 mr-1" />
            {t.manualSync}
          </Button>
        )}
      </div>

      {/* Sync Progress */}
      {syncStatus.isSyncing && (
        <div className="space-y-1">
          <Progress value={syncProgress} className="h-2" />
          <div className="text-xs text-slate-600 text-center">
            {syncProgress}% - {t.syncing}
          </div>
        </div>
      )}

      {/* Last Sync Info */}
      {syncStatus.lastSync && (
        <div className="text-xs text-slate-600 flex items-center gap-1">
          <CheckCircle className="w-3 h-3" />
          {t.lastSync}: {syncStatus.lastSync.toLocaleTimeString()}
        </div>
      )}

      {/* Storage Statistics (Compact) */}
      {Object.keys(storageStats).length > 0 && (
        <Card className="p-3">
          <div className="flex items-center gap-2 mb-2">
            <Database className="w-4 h-4 text-slate-600" />
            <span className="text-sm font-medium">{t.storageStats}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex justify-between">
              <span>Afirmasi:</span>
              <span className="font-medium">{storageStats.affirmations || 0}</span>
            </div>
            <div className="flex justify-between">
              <span>Jurnal:</span>
              <span className="font-medium">{storageStats.journalEntries || 0}</span>
            </div>
            <div className="flex justify-between">
              <span>Napas:</span>
              <span className="font-medium">{storageStats.breathSessions || 0}</span>
            </div>
            <div className="flex justify-between">
              <span>Sync:</span>
              <span className={`font-medium ${storageStats.pendingSync > 0 ? 'text-yellow-600' : 'text-green-600'}`}>
                {storageStats.pendingSync || 0}
              </span>
            </div>
          </div>
        </Card>
      )}

      {/* Connection Status */}
      <div className="flex items-center gap-2 text-xs text-slate-600">
        {syncStatus.isOnline ? (
          <><Wifi className="w-3 h-3 text-green-500" /> {t.online}</>
        ) : (
          <><WifiOff className="w-3 h-3 text-orange-500" /> {t.offline}</>
        )}
      </div>
    </div>
  );
};

export default SyncStatusIndicator;