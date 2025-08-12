import localForage from 'localforage';

// Configure localForage instances for different data types
const affirmationsStore = localForage.createInstance({
  name: 'AbundanceCircle',
  storeName: 'affirmations',
  description: 'User affirmations storage'
});

const journalStore = localForage.createInstance({
  name: 'AbundanceCircle', 
  storeName: 'journal',
  description: 'Gratitude journal entries'
});

const challengesStore = localForage.createInstance({
  name: 'AbundanceCircle',
  storeName: 'challenges',
  description: 'Challenge progress and data'
});

const breathStore = localForage.createInstance({
  name: 'AbundanceCircle',
  storeName: 'breathSessions', 
  description: 'Breathing session records'
});

const syncQueue = localForage.createInstance({
  name: 'AbundanceCircle',
  storeName: 'syncQueue',
  description: 'Pending sync operations'
});

// Generate unique IDs for offline data
const generateOfflineId = () => `offline_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// Sync status types
export const SYNC_STATUS = {
  LOCAL: 'local',
  SYNCED: 'synced', 
  SYNCING: 'syncing',
  FAILED: 'failed'
};

// Offline Storage Manager
export class OfflineStorage {
  static async initializePreloadedData() {
    // Check if preloaded data already exists
    const hasPreloadedChallenges = await challengesStore.getItem('preloaded_challenges');
    if (!hasPreloadedChallenges) {
      // Preload default challenges for offline use
      const defaultChallenges = [
        {
          id: 'challenge_grateful_breath_7',
          code: 'grateful-breath-7',
          title_id: 'Sadar Napas Syukur 7 Hari',
          title_en: 'Grateful Breathing 7 Days',
          days: 7,
          description_id: 'Latihan kesadaran napas dengan rasa syukur selama 7 hari berturut-turut. Setiap hari, luangkan 5 menit untuk bernapas sadar sambil merasakan syukur.',
          description_en: 'Practice mindful breathing with gratitude for 7 consecutive days. Each day, spend 5 minutes breathing mindfully while feeling grateful.',
          category: 'breath',
          isPreloaded: true,
          dailyTasks: [
            { day: 1, task_id: 'Bernapas sadar 5 menit pagi hari', task_en: '5 minutes mindful breathing in the morning' },
            { day: 2, task_id: 'Bernapas sambil syukur atas kesehatan', task_en: 'Breathing while grateful for health' },
            { day: 3, task_id: 'Napas sadar saat makan', task_en: 'Mindful breathing while eating' },
            { day: 4, task_id: 'Bernapas dengan rasa syukur di tengah hari', task_en: 'Grateful breathing at midday' },
            { day: 5, task_id: 'Napas malam sambil syukur keluarga', task_en: 'Evening breathing grateful for family' },
            { day: 6, task_id: 'Bernapas syukur atas rezeki hari ini', task_en: 'Breathing grateful for today\'s blessings' },
            { day: 7, task_id: 'Refleksi 7 hari perjalanan napas syukur', task_en: 'Reflect on 7 days of grateful breathing journey' }
          ]
        },
        {
          id: 'challenge_vibration_circle_21',
          code: 'vibration-circle-21', 
          title_id: 'Circle Vibrasi 21 Hari',
          title_en: 'Vibration Circle 21 Days',
          days: 21,
          description_id: 'Berlatih afirmasi dan vibrasi positif dalam lingkaran selama 21 hari. Setiap hari, baca dan rasakan afirmasi dengan penuh keyakinan.',
          description_en: 'Practice affirmations and positive vibrations in circle for 21 days. Each day, read and feel affirmations with full conviction.',
          category: 'affirmation',
          isPreloaded: true,
          dailyTasks: Array.from({length: 21}, (_, i) => ({
            day: i + 1,
            task_id: `Afirmasi harian ke-${i + 1}: Rasakan vibrasi positif`,
            task_en: `Daily affirmation ${i + 1}: Feel positive vibrations`
          }))
        }
      ];

      await challengesStore.setItem('preloaded_challenges', defaultChallenges);
      console.log('Preloaded challenges initialized for offline use');
    }

    // Preload default affirmations
    const hasPreloadedAffirmations = await affirmationsStore.getItem('preloaded_affirmations');
    if (!hasPreloadedAffirmations) {
      const defaultAffirmations = [
        {
          id: 'preload_affirmation_1',
          text: 'Saya menjadi saluran rezeki yang jujur, sehat, dan bermanfaat.',
          category: 'Finance',
          language: 'id',
          isPreloaded: true,
          syncStatus: SYNC_STATUS.LOCAL
        },
        {
          id: 'preload_affirmation_2', 
          text: 'Saya bertumbuh lewat syukur, cinta, dan pasrah yang terarah.',
          category: 'Peace',
          language: 'id',
          isPreloaded: true,
          syncStatus: SYNC_STATUS.LOCAL
        },
        {
          id: 'preload_affirmation_3',
          text: 'I am a channel of honest, healthy, and helpful prosperity.',
          category: 'Finance', 
          language: 'en',
          isPreloaded: true,
          syncStatus: SYNC_STATUS.LOCAL
        }
      ];

      for (const affirmation of defaultAffirmations) {
        await affirmationsStore.setItem(affirmation.id, affirmation);
      }
      await affirmationsStore.setItem('preloaded_affirmations', true);
      console.log('Preloaded affirmations initialized');
    }
  }

  // Affirmations Management
  static async saveAffirmation(affirmation) {
    const id = affirmation.id || generateOfflineId();
    const affirmationData = {
      ...affirmation,
      id,
      createdAt: new Date().toISOString(),
      syncStatus: navigator.onLine ? SYNC_STATUS.SYNCING : SYNC_STATUS.LOCAL
    };

    await affirmationsStore.setItem(id, affirmationData);

    // Add to sync queue if offline or if this is a new item
    if (!navigator.onLine || !affirmation.id) {
      await this.addToSyncQueue('affirmation', 'create', affirmationData);
    }

    return affirmationData;
  }

  static async getAffirmations(language = 'id') {
    const keys = await affirmationsStore.keys();
    const affirmations = [];
    
    for (const key of keys) {
      if (key !== 'preloaded_affirmations') {
        const affirmation = await affirmationsStore.getItem(key);
        if (affirmation && affirmation.language === language) {
          affirmations.push(affirmation);
        }
      }
    }
    
    return affirmations.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  // Journal Management
  static async saveJournalEntry(entry) {
    const id = entry.id || generateOfflineId();
    const entryData = {
      ...entry,
      id,
      date: new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      syncStatus: navigator.onLine ? SYNC_STATUS.SYNCING : SYNC_STATUS.LOCAL
    };

    await journalStore.setItem(id, entryData);

    // Add to sync queue
    if (!navigator.onLine || !entry.id) {
      await this.addToSyncQueue('journal', 'create', entryData);
    }

    return entryData;
  }

  static async getJournalEntries() {
    const keys = await journalStore.keys();
    const entries = [];
    
    for (const key of keys) {
      const entry = await journalStore.getItem(key);
      if (entry) {
        entries.push(entry);
      }
    }
    
    return entries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  // Breath Sessions Management
  static async saveBreathSession(session) {
    const id = generateOfflineId();
    const sessionData = {
      ...session,
      id,
      completedAt: new Date().toISOString(),
      syncStatus: navigator.onLine ? SYNC_STATUS.SYNCING : SYNC_STATUS.LOCAL
    };

    await breathStore.setItem(id, sessionData);

    // Add to sync queue
    await this.addToSyncQueue('breathSession', 'create', sessionData);

    return sessionData;
  }

  static async getBreathSessions() {
    const keys = await breathStore.keys();
    const sessions = [];
    
    for (const key of keys) {
      const session = await breathStore.getItem(key);
      if (session) {
        sessions.push(session);
      }
    }
    
    return sessions.sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
  }

  // Challenges Management
  static async getChallenges() {
    const preloadedChallenges = await challengesStore.getItem('preloaded_challenges') || [];
    return preloadedChallenges;
  }

  static async joinChallenge(challengeId, userId = null) {
    const participationId = generateOfflineId();
    const participation = {
      id: participationId,
      userId,
      challengeId,
      dayIndex: [],
      startedAt: new Date().toISOString(),
      syncStatus: SYNC_STATUS.LOCAL
    };

    await challengesStore.setItem(`participation_${participationId}`, participation);
    await this.addToSyncQueue('challengeParticipation', 'create', participation);

    return participation;
  }

  static async completeChallengeDay(challengeId, day, userId = null) {
    // Find existing participation
    const keys = await challengesStore.keys();
    let participation = null;
    
    for (const key of keys) {
      if (key.startsWith('participation_')) {
        const p = await challengesStore.getItem(key);
        if (p && p.challengeId === challengeId && p.userId === userId && !p.completedAt) {
          participation = p;
          break;
        }
      }
    }

    if (!participation) {
      // Auto-join if not already participating
      participation = await this.joinChallenge(challengeId, userId);
    }

    // Add day to completed days if not already completed
    if (!participation.dayIndex.includes(day)) {
      participation.dayIndex.push(day);
      participation.syncStatus = SYNC_STATUS.LOCAL;
      
      // Check if challenge is complete
      const challenges = await this.getChallenges();
      const challenge = challenges.find(c => c.id === challengeId);
      if (challenge && participation.dayIndex.length >= challenge.days) {
        participation.completedAt = new Date().toISOString();
      }
      
      await challengesStore.setItem(`participation_${participation.id}`, participation);
      await this.addToSyncQueue('challengeParticipation', 'update', participation);
    }

    return participation;
  }

  static async getChallengeParticipations(userId = null) {
    const keys = await challengesStore.keys();
    const participations = [];
    
    for (const key of keys) {
      if (key.startsWith('participation_')) {
        const participation = await challengesStore.getItem(key);
        if (participation && participation.userId === userId) {
          participations.push(participation);
        }
      }
    }
    
    return participations;
  }

  // Sync Queue Management
  static async addToSyncQueue(type, action, data) {
    const queueId = generateOfflineId();
    const queueItem = {
      id: queueId,
      type,
      action,
      data,
      timestamp: new Date().toISOString(),
      attempts: 0
    };

    await syncQueue.setItem(queueId, queueItem);
    return queueItem;
  }

  static async getSyncQueue() {
    const keys = await syncQueue.keys();
    const queue = [];
    
    for (const key of keys) {
      const item = await syncQueue.getItem(key);
      if (item) {
        queue.push(item);
      }
    }
    
    return queue.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }

  static async removeSyncQueueItem(queueId) {
    await syncQueue.removeItem(queueId);
  }

  static async updateSyncStatus(type, itemId, status) {
    let store;
    switch (type) {
      case 'affirmation':
        store = affirmationsStore;
        break;
      case 'journal':
        store = journalStore;
        break;
      case 'breathSession':
        store = breathStore;
        break;
      case 'challengeParticipation':
        store = challengesStore;
        itemId = `participation_${itemId}`;
        break;
      default:
        return;
    }

    const item = await store.getItem(itemId);
    if (item) {
      item.syncStatus = status;
      await store.setItem(itemId, item);
    }
  }

  // Clear all data (for testing/reset)
  static async clearAllData() {
    await affirmationsStore.clear();
    await journalStore.clear();
    await challengesStore.clear();
    await breathStore.clear();
    await syncQueue.clear();
  }

  // Get storage statistics
  static async getStorageStats() {
    const affirmationKeys = await affirmationsStore.keys();
    const journalKeys = await journalStore.keys();
    const challengeKeys = await challengesStore.keys();
    const breathKeys = await breathStore.keys();
    const queueKeys = await syncQueue.keys();

    return {
      affirmations: affirmationKeys.length,
      journalEntries: journalKeys.length,
      challenges: challengeKeys.length,
      breathSessions: breathKeys.length,
      pendingSync: queueKeys.length
    };
  }
}

export default OfflineStorage;