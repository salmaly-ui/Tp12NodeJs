const fs = require('fs').promises;
const path = require('path');

class ConversationManager {
  constructor() {
    this.rooms = new Map();

    this.storageDir = path.join(__dirname, '../storage');
    this.historyFile = path.join(this.storageDir, 'conversation_history.json');
    this.messageHistory = new Map();
    this.maxHistoryPerRoom = 200;
  }

  async ensureStorageDirectory() {
    try {
      await fs.access(this.storageDir);
    } catch (error) {
      console.log('[STORAGE] Creation du dossier storage...');
      await fs.mkdir(this.storageDir, { recursive: true });
    }
  }

  getAvailableRooms() {
    const defaultRooms = ['General', 'Technologie', 'Discussion', 'Aide', 'Projets'];
    const activeRooms = Array.from(this.rooms.keys());
    const allRooms = [...new Set([...defaultRooms, ...activeRooms])];
    return allRooms.sort();
  }

  async loadHistory() {
    try {
      await this.ensureStorageDirectory();
      
      let data = '{}';
      try {
        data = await fs.readFile(this.historyFile, 'utf8');
      } catch (readError) {
        if (readError.code === 'ENOENT') {
          console.log('[STORAGE] Fichier historique inexistant, creation');
          await fs.writeFile(this.historyFile, '{}', 'utf8');
          data = '{}';
        } else {
          throw readError;
        }
      }
      
      const parsed = JSON.parse(data);
      
      for (const [room, messages] of Object.entries(parsed)) {
        if (Array.isArray(messages)) {
          this.messageHistory.set(room, messages.slice(-this.maxHistoryPerRoom));
        }
      }
      console.log(`[STORAGE] Historique charge pour ${this.messageHistory.size} salons`);
    } catch (error) {
      console.error('[STORAGE] Erreur chargement historique:', error.message);
      this.messageHistory.clear();
    }
  }

  async saveHistory() {
    try {
      await this.ensureStorageDirectory();
      
      const exportData = {};
      for (const [room, messages] of this.messageHistory.entries()) {
        exportData[room] = messages.slice(-100);
      }
      
      await fs.writeFile(this.historyFile, JSON.stringify(exportData, null, 2), 'utf8');
      console.log('[STORAGE] Historique sauvegarde');
    } catch (error) {
      console.error('[STORAGE] Erreur sauvegarde historique:', error.message);
    }
  }

  async storeMessage(message) {
    const room = message.room;
    
    if (!room) return;
    
    if (!this.messageHistory.has(room)) {
      this.messageHistory.set(room, []);
    }
    
    const history = this.messageHistory.get(room);
    history.push(message);
    
    // Limitation de la taille
    while (history.length > this.maxHistoryPerRoom) {
      history.shift();
    }
    
     if (history.length % 10 === 0) {
      await this.saveHistory();
    }
  }

  async getRoomHistory(room, limit = 50) {
    const history = this.messageHistory.get(room) || [];
    return history.slice(-limit);
  }

  getRoomCount() {
    return this.messageHistory.size;
  }

  createRoom(roomName, creatorUsername) {
    if (!this.rooms.has(roomName)) {
      this.rooms.set(roomName, {
        name: roomName,
        createdBy: creatorUsername,
        createdAt: Date.now(),
        isActive: true
      });
      return true;
    }
    return false;
  }
}

module.exports = ConversationManager;