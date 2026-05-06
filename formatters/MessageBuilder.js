class MessageBuilder {
  static buildChatMessage(username, content, room) {
    const now = new Date();
    
    return {
      id: this.generateMessageId(),
      type: 'chat',
      username: username,
      content: this.escapeHtml(content),
      room: room,
      timestamp: now.toISOString(),
      formattedTime: now.toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      }),
      formattedDate: now.toLocaleDateString('fr-FR')
    };
  }

  static buildSystemMessage(content) {
    const now = new Date();
    
    return {
      id: this.generateMessageId(),
      type: 'system',
      username: 'Systeme',
      content: content,
      room: null,
      timestamp: now.toISOString(),
      formattedTime: now.toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      }),
      isSystem: true
    };
  }

  static buildPrivateMessage(senderUsername, recipientUsername, content) {
    const now = new Date();
    
    return {
      id: this.generateMessageId(),
      type: 'private',
      from: senderUsername,
      to: recipientUsername,
      content: this.escapeHtml(content),
      timestamp: now.toISOString(),
      formattedTime: now.toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      }),
      isPrivate: true
    };
  }

  static buildPrivateConfirmation(senderUsername, recipientUsername, content) {
    const now = new Date();
    
    return {
      id: this.generateMessageId(),
      type: 'private_confirmation',
      from: senderUsername,
      to: recipientUsername,
      content: content,
      timestamp: now.toISOString(),
      formattedTime: now.toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      }),
      isConfirmation: true
    };
  }

  static buildJoinMessage(username, room) {
    return this.buildSystemMessage(`${username} a rejoint le salon "${room}"`);
  }

  static buildLeaveMessage(username, room) {
    return this.buildSystemMessage(`${username} a quitte le salon "${room}"`);
  }

  static generateMessageId() {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  }

  static escapeHtml(text) {
    const div = { textContent: '' };
    if (typeof window !== 'undefined' && window.document) {
      const element = document.createElement('div');
      element.textContent = text;
      return element.innerHTML;
    }
    // Version serveur
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  static validateMessageContent(content) {
    if (!content) return false;
    if (typeof content !== 'string') return false;
    if (content.trim().length === 0) return false;
    if (content.length > 1000) return false;
    return true;
  }
}

module.exports = MessageBuilder;