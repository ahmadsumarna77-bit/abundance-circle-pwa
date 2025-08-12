import OfflineStorage, { SYNC_STATUS } from './offlineStorage';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export class SyncService {
  static syncInProgress = false;
  static syncListeners = [];

  static addSyncListener(callback) {
    this.syncListeners.push(callback);
  }

  static removeSyncListener(callback) {
    this.syncListeners = this.syncListeners.filter(cb => cb !== callback);
  }

  static notifyListeners(status) {
    this.syncListeners.forEach(callback => callback(status));
  }

  static async makeRequest(endpoint, options = {}) {
    try {
      const response = await fetch(`${BACKEND_URL}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Sync request failed:', error);
      throw error;
    }
  }

  static async syncToServer() {
    if (!navigator.onLine || this.syncInProgress) {
      return false;
    }

    this.syncInProgress = true;
    this.notifyListeners({ status: 'syncing', progress: 0 });

    try {
      const syncQueue = await OfflineStorage.getSyncQueue();
      const totalItems = syncQueue.length;
      let completedItems = 0;

      console.log(`Starting sync: ${totalItems} items to sync`);

      for (const queueItem of syncQueue) {
        try {
          await this.syncQueueItem(queueItem);
          await OfflineStorage.removeSyncQueueItem(queueItem.id);
          completedItems++;
          
          this.notifyListeners({ 
            status: 'syncing', 
            progress: Math.round((completedItems / totalItems) * 100) 
          });
        } catch (error) {
          console.error('Failed to sync item:', queueItem, error);
          
          // Update attempts and retry later if not too many attempts
          queueItem.attempts = (queueItem.attempts || 0) + 1;
          if (queueItem.attempts < 3) {
            await OfflineStorage.addToSyncQueue(queueItem.type, queueItem.action, queueItem.data);
          }
          
          // Mark as failed in local storage
          await OfflineStorage.updateSyncStatus(queueItem.type, queueItem.data.id, SYNC_STATUS.FAILED);
        }
      }

      this.notifyListeners({ status: 'completed', synced: completedItems, failed: totalItems - completedItems });
      console.log(`Sync completed: ${completedItems}/${totalItems} items synced`);
      
      return true;
    } catch (error) {
      console.error('Sync process failed:', error);
      this.notifyListeners({ status: 'error', error: error.message });
      return false;
    } finally {
      this.syncInProgress = false;
    }
  }

  static async syncQueueItem(queueItem) {
    const { type, action, data } = queueItem;

    switch (type) {
      case 'affirmation':
        await this.syncAffirmation(action, data);
        break;
      case 'journal':
        await this.syncJournalEntry(action, data);
        break;
      case 'breathSession':
        await this.syncBreathSession(action, data);
        break;
      case 'challengeParticipation':
        await this.syncChallengeParticipation(action, data);
        break;
      default:
        throw new Error(`Unknown sync type: ${type}`);
    }

    // Update sync status to synced
    await OfflineStorage.updateSyncStatus(type, data.id, SYNC_STATUS.SYNCED);
  }

  static async syncAffirmation(action, data) {
    if (action === 'create') {
      const serverData = {
        text: data.text,
        category: data.category,
        language: data.language,
        voice_blob_url: data.voiceBlobUrl || null,
        background_music: data.backgroundMusic || null
      };

      const result = await this.makeRequest('/api/affirmations', {
        method: 'POST',
        body: JSON.stringify(serverData)
      });

      console.log('Affirmation synced to server:', result);
    }
  }

  static async syncJournalEntry(action, data) {
    if (action === 'create') {
      const serverData = {
        text: data.text,
        mood: data.mood,
        photo_url: data.photoUrl || null,
        language: data.language
      };

      const result = await this.makeRequest('/api/journal', {
        method: 'POST', 
        body: JSON.stringify(serverData)
      });

      console.log('Journal entry synced to server:', result);
    }
  }

  static async syncBreathSession(action, data) {
    if (action === 'create') {
      const serverData = {
        type: data.type,
        minutes: data.minutes
      };

      const result = await this.makeRequest('/api/breath-sessions', {
        method: 'POST',
        body: JSON.stringify(serverData)
      });

      console.log('Breath session synced to server:', result);
    }
  }

  static async syncChallengeParticipation(action, data) {
    if (action === 'create') {
      const result = await this.makeRequest(`/api/challenges/${data.challengeId}/join`, {
        method: 'POST'
      });
      console.log('Challenge participation synced to server:', result);
    } else if (action === 'update') {
      // Sync each completed day
      for (const day of data.dayIndex) {
        const result = await this.makeRequest(`/api/challenges/${data.challengeId}/complete-day`, {
          method: 'POST',
          body: JSON.stringify({ day })
        });
        console.log(`Challenge day ${day} synced to server:`, result);
      }
    }
  }

  static async fetchFromServer() {
    if (!navigator.onLine) {
      return false;
    }

    try {
      // This could be enhanced to fetch user's data from server
      // and merge with local data, handling conflicts appropriately
      console.log('Fetching data from server...');
      
      // For now, we'll just ensure server has seed data
      await this.makeRequest('/api/seed-data', { method: 'POST' });
      
      return true;
    } catch (error) {
      console.error('Failed to fetch from server:', error);
      return false;
    }
  }

  static async performFullSync() {
    this.notifyListeners({ status: 'starting' });
    
    // First, fetch any updates from server
    await this.fetchFromServer();
    
    // Then, push local changes to server
    await this.syncToServer();
  }

  // Auto-sync when connection is restored
  static setupAutoSync() {
    window.addEventListener('online', () => {
      console.log('Connection restored, starting auto-sync...');
      setTimeout(() => this.performFullSync(), 1000); // Small delay to ensure connection is stable
    });

    window.addEventListener('offline', () => {
      console.log('Connection lost, switching to offline mode...');
      this.notifyListeners({ status: 'offline' });
    });

    // Initial sync if online
    if (navigator.onLine) {
      setTimeout(() => this.performFullSync(), 2000);
    } else {
      this.notifyListeners({ status: 'offline' });
    }
  }

  // Manual sync trigger
  static async triggerManualSync() {
    if (!navigator.onLine) {
      throw new Error('Cannot sync while offline');
    }

    return await this.performFullSync();
  }

  static getSyncStatus() {
    return {
      isOnline: navigator.onLine,
      isSyncing: this.syncInProgress,
      hasInternetConnection: navigator.onLine
    };
  }
}

export default SyncService;