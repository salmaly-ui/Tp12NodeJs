class RateLimitManager {
  constructor() {
    this.messageRecords = new Map();     // socketId -> timestamps[]
    this.eventRecords = new Map();       // socketId|event -> timestamps[]
    this.maxMessagesPerMinute = 20;
    this.maxEventsPerSecond = 5;
  }

  checkRateLimit(socketId, eventName) {
    const eventKey = `${socketId}|${eventName}`;
    const now = Date.now();
    const oneSecondAgo = now - 1000;
    
    if (!this.eventRecords.has(eventKey)) {
      this.eventRecords.set(eventKey, []);
    }
    
    const eventTimestamps = this.eventRecords.get(eventKey);
    const recentEvents = eventTimestamps.filter(t => t > oneSecondAgo);
    
    if (recentEvents.length >= this.maxEventsPerSecond) {
      return false;
    }
    
    recentEvents.push(now);
    this.eventRecords.set(eventKey, recentEvents);
    
    // Nettoyage periodique
    setTimeout(() => this.cleanup(eventKey), 2000);
    
    return true;
  }

  isSpamming(socketId) {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    
    if (!this.messageRecords.has(socketId)) {
      this.messageRecords.set(socketId, []);
    }
    
    const timestamps = this.messageRecords.get(socketId);
    const recentMessages = timestamps.filter(t => t > oneMinuteAgo);
    
    return recentMessages.length >= this.maxMessagesPerMinute;
  }

  recordMessage(socketId) {
    const now = Date.now();
    
    if (!this.messageRecords.has(socketId)) {
      this.messageRecords.set(socketId, []);
    }
    
    const timestamps = this.messageRecords.get(socketId);
    timestamps.push(now);
    
    // Ne garder que les 60 dernieres secondes
    const oneMinuteAgo = now - 60000;
    const filtered = timestamps.filter(t => t > oneMinuteAgo);
    this.messageRecords.set(socketId, filtered);
  }

  cleanup(key) {
    if (this.eventRecords.has(key)) {
      const now = Date.now();
      const oneSecondAgo = now - 1000;
      const timestamps = this.eventRecords.get(key);
      const filtered = timestamps.filter(t => t > oneSecondAgo);
      
      if (filtered.length === 0) {
        this.eventRecords.delete(key);
      } else {
        this.eventRecords.set(key, filtered);
      }
    }
  }

  getUserMessageCount(socketId) {
    const timestamps = this.messageRecords.get(socketId) || [];
    const oneMinuteAgo = Date.now() - 60000;
    return timestamps.filter(t => t > oneMinuteAgo).length;
  }
}

module.exports = RateLimitManager;