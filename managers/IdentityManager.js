class IdentityManager {
  constructor() {
    this.activeUsers = new Map();     // socketId -> UserObject
    this.usernameIndex = new Map();   // room|username -> socketId
    this.roomMembers = new Map();     // room -> Set of socketIds
  }

  registerUser(socketId, username, room) {
    const user = {
      id: socketId,
      username: username,
      room: room,
      joinTime: Date.now(),
      messageCount: 0,
      lastActivity: Date.now()
    };
    
    this.activeUsers.set(socketId, user);
    
    const indexKey = `${room}|${username}`;
    this.usernameIndex.set(indexKey, socketId);
    
    if (!this.roomMembers.has(room)) {
      this.roomMembers.set(room, new Set());
    }
    this.roomMembers.get(room).add(socketId);
    
    return user;
  }

  getUser(socketId) {
    return this.activeUsers.get(socketId);
  }

  findUserInRoom(username, room) {
    const indexKey = `${room}|${username}`;
    const socketId = this.usernameIndex.get(indexKey);
    
    if (socketId && this.activeUsers.has(socketId)) {
      return this.activeUsers.get(socketId);
    }
    return null;
  }

  unregisterUser(socketId) {
    const user = this.activeUsers.get(socketId);
    
    if (user) {
      const indexKey = `${user.room}|${user.username}`;
      this.usernameIndex.delete(indexKey);
      this.activeUsers.delete(socketId);
      
      const roomSet = this.roomMembers.get(user.room);
      if (roomSet) {
        roomSet.delete(socketId);
        if (roomSet.size === 0) {
          this.roomMembers.delete(user.room);
        }
      }
    }
    
    return user;
  }

  getUsersInRoom(room) {
    const roomSet = this.roomMembers.get(room);
    if (!roomSet) return [];
    
    const users = [];
    for (const socketId of roomSet) {
      const user = this.activeUsers.get(socketId);
      if (user) {
        users.push({
          username: user.username,
          isActive: true,
          joinTime: user.joinTime
        });
      }
    }
    
    // Tri alphabetique
    return users.sort((a, b) => a.username.localeCompare(b.username));
  }

  getTotalUserCount() {
    return this.activeUsers.size;
  }

  incrementMessageCount(socketId) {
    const user = this.activeUsers.get(socketId);
    if (user) {
      user.messageCount++;
      user.lastActivity = Date.now();
    }
  }

  updateActivity(socketId) {
    const user = this.activeUsers.get(socketId);
    if (user) {
      user.lastActivity = Date.now();
    }
  }
}

module.exports = IdentityManager;