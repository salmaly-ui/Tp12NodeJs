class NexusClient {
  constructor() {
    this.socket = null;
    this.currentUser = null;
    this.currentRoom = null;
    this.messageHistory = [];
    this.typingTimeout = null;
    this.isConnected = false;
    
    this.domElements = {
      connectionScreen: null,
      chatScreen: null,
      connectionForm: null,
      messageForm: null,
      messagesList: null,
      usersListContainer: null,
      currentUserDisplay: null,
      currentRoomDisplay: null,
      chatRoomTitle: null,
      messageInput: null,
      disconnectButton: null,
      roomSelect: null,
      customRoomField: null,
      customRoomInput: null,
      typingNotification: null,
      messageCountDisplay: null,
      notificationContainer: null
    };
    
    this.init();
  }

  init() {
    this.cacheDomElements();
    this.attachEventListeners();
    this.initializeSocket();
    this.loadThemePreference();
  }

  cacheDomElements() {
    this.domElements.connectionScreen = document.getElementById('connectionScreen');
    this.domElements.chatScreen = document.getElementById('chatScreen');
    this.domElements.connectionForm = document.getElementById('connectionForm');
    this.domElements.messageForm = document.getElementById('messageForm');
    this.domElements.messagesList = document.getElementById('messagesList');
    this.domElements.usersListContainer = document.getElementById('usersListContainer');
    this.domElements.currentUserDisplay = document.getElementById('currentUserDisplay');
    this.domElements.currentRoomDisplay = document.getElementById('currentRoomDisplay');
    this.domElements.chatRoomTitle = document.getElementById('chatRoomTitle');
    this.domElements.messageInput = document.getElementById('messageInput');
    this.domElements.disconnectButton = document.getElementById('disconnectButton');
    this.domElements.roomSelect = document.getElementById('roomSelect');
    this.domElements.customRoomField = document.getElementById('customRoomField');
    this.domElements.customRoomInput = document.getElementById('customRoomInput');
    this.domElements.typingNotification = document.getElementById('typingNotification');
    this.domElements.messageCountDisplay = document.getElementById('messageCountDisplay');
    this.domElements.notificationContainer = document.getElementById('notificationContainer');
  }

  attachEventListeners() {
    if (this.domElements.connectionForm) {
      this.domElements.connectionForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleConnection();
      });
    }
    
    if (this.domElements.messageForm) {
      this.domElements.messageForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleSendMessage();
      });
    }
    
    if (this.domElements.disconnectButton) {
      this.domElements.disconnectButton.addEventListener('click', () => {
        this.handleDisconnect();
      });
    }
    
    if (this.domElements.roomSelect) {
      this.domElements.roomSelect.addEventListener('change', () => {
        this.toggleCustomRoomField();
      });
    }
    
    if (this.domElements.messageInput) {
      this.domElements.messageInput.addEventListener('input', () => {
        this.handleTyping();
      });
    }
  }

  initializeSocket() {
    this.socket = io();
    
    this.socket.on('connect', () => {
      console.log('Socket connecte');
      this.showNotification('Connexion etablie', 'success');
    });
    
    this.socket.on('disconnect', () => {
      console.log('Socket deconnecte');
      this.isConnected = false;
      this.showNotification('Connexion perdue', 'error');
    });
    
    this.socket.on('new_message', (message) => {
      this.displayMessage(message);
      this.updateMessageCount();
    });
    
    this.socket.on('history_messages', (messages) => {
      this.displayHistory(messages);
    });
    
    this.socket.on('user_list_update', (users) => {
      this.updateUserList(users);
    });
    
    this.socket.on('private_message_received', (message) => {
      this.displayPrivateMessage(message);
      this.showNotification(`Message prive de ${message.from}`, 'info');
    });
    
    this.socket.on('private_message_sent', (message) => {
      this.displayPrivateConfirmation(message);
    });
    
    this.socket.on('error', (errorMessage) => {
      this.showNotification(errorMessage, 'error');
    });
  }

  handleConnection() {
    const usernameField = document.getElementById('usernameField');
    const username = usernameField ? usernameField.value.trim() : '';
    
    let room = this.domElements.roomSelect.value;
    
    if (room === 'custom') {
      const customRoom = this.domElements.customRoomInput.value.trim();
      if (customRoom) {
        room = customRoom;
      } else {
        this.showNotification('Veuillez entrer un nom de salon', 'error');
        return;
      }
    }
    
    if (!username || username.length < 2) {
      this.showNotification('Nom d\'utilisateur invalide (minimum 2 caracteres)', 'error');
      return;
    }
    
    this.currentUser = username;
    this.currentRoom = room;
    
    this.socket.emit('join_conversation', { username, room });
    
    this.domElements.connectionScreen.classList.add('hidden');
    this.domElements.chatScreen.classList.remove('hidden');
    
    this.domElements.currentUserDisplay.textContent = username;
    this.domElements.currentRoomDisplay.textContent = room;
    this.domElements.chatRoomTitle.textContent = `Salon: ${room}`;
    
    const avatarPlaceholder = document.querySelector('.avatar-placeholder');
    if (avatarPlaceholder) {
      avatarPlaceholder.textContent = username.charAt(0).toUpperCase();
    }
    
    this.isConnected = true;
  }

  handleSendMessage() {
    const messageText = this.domElements.messageInput.value.trim();
    
    if (!messageText) return;
    
    if (messageText.startsWith('@')) {
      const parts = messageText.substring(1).split(' ');
      const targetUsername = parts[0];
      const content = parts.slice(1).join(' ');
      
      if (targetUsername && content) {
        this.socket.emit('private_message', {
          targetUsername: targetUsername,
          content: content
        });
        this.domElements.messageInput.value = '';
      } else {
        this.showNotification('Format: @utilisateur votre message', 'error');
      }
    } else {
      this.socket.emit('send_message', { message: messageText });
      this.domElements.messageInput.value = '';
    }
    
    this.domElements.messageInput.focus();
  }

  handleTyping() {
    if (this.typingTimeout) {
      clearTimeout(this.typingTimeout);
    }
    
 
    
    this.typingTimeout = setTimeout(() => {
     }, 1000);
  }

  handleDisconnect() {
    this.socket.emit('leave_conversation');
    this.resetInterface();
  }

  resetInterface() {
    this.currentUser = null;
    this.currentRoom = null;
    this.messageHistory = [];
    this.isConnected = false;
    
    if (this.domElements.messagesList) {
      this.domElements.messagesList.innerHTML = '<div class="welcome-message">Bienvenue sur ChatNexus</div>';
    }
    
    this.domElements.connectionScreen.classList.remove('hidden');
    this.domElements.chatScreen.classList.add('hidden');
    
    const usernameField = document.getElementById('usernameField');
    if (usernameField) usernameField.value = '';
  }

  displayMessage(message) {
    const messageElement = this.createMessageElement(message);
    this.domElements.messagesList.appendChild(messageElement);
    this.scrollToBottom();
    this.messageHistory.push(message);
  }

  displayHistory(messages) {
    this.domElements.messagesList.innerHTML = '';
    messages.forEach(message => {
      const messageElement = this.createMessageElement(message);
      this.domElements.messagesList.appendChild(messageElement);
    });
    this.scrollToBottom();
  }

  displayPrivateMessage(message) {
    const privateElement = document.createElement('div');
    privateElement.className = 'message-item message-other';
    privateElement.innerHTML = `
      <div class="message-bubble message-private">
        <div class="message-header">
          <span class="message-username">[PRIVE] ${message.from}</span>
          <span class="message-time">${message.formattedTime}</span>
        </div>
        <div class="message-content">${this.escapeHtml(message.content)}</div>
      </div>
    `;
    this.domElements.messagesList.appendChild(privateElement);
    this.scrollToBottom();
  }

  displayPrivateConfirmation(message) {
    const confirmElement = document.createElement('div');
    confirmElement.className = 'message-item message-own';
    confirmElement.innerHTML = `
      <div class="message-bubble message-private">
        <div class="message-header">
          <span class="message-username">Vers ${message.to}</span>
          <span class="message-time">${message.formattedTime}</span>
        </div>
        <div class="message-content">${this.escapeHtml(message.content)}</div>
        <div class="message-footer" style="font-size:0.65rem;color:var(--color-gray);margin-top:0.25rem;">Message prive</div>
      </div>
    `;
    this.domElements.messagesList.appendChild(confirmElement);
    this.scrollToBottom();
  }

  createMessageElement(message) {
    const div = document.createElement('div');
    
    if (message.type === 'system') {
      div.className = 'message-system';
      div.textContent = message.content;
      return div;
    }
    
    const isOwn = message.username === this.currentUser;
    div.className = `message-item ${isOwn ? 'message-own' : 'message-other'}`;
    
    div.innerHTML = `
      <div class="message-bubble">
        <div class="message-header">
          <span class="message-username">${this.escapeHtml(message.username)}</span>
          <span class="message-time">${message.formattedTime || message.time || ''}</span>
        </div>
        <div class="message-content">${this.escapeHtml(message.content)}</div>
      </div>
    `;
    
    return div;
  }

  updateUserList(users) {
    if (!this.domElements.usersListContainer) return;
    
    if (users.length === 0) {
      this.domElements.usersListContainer.innerHTML = '<div class="loading-placeholder">Aucun utilisateur</div>';
      return;
    }
    
    const usersHtml = users.map(user => `
      <div class="user-item">
        <span class="user-indicator"></span>
        <span>${this.escapeHtml(user.username)}</span>
      </div>
    `).join('');
    
    this.domElements.usersListContainer.innerHTML = usersHtml;
  }

  updateMessageCount() {
    const messageCount = this.domElements.messagesList.querySelectorAll('.message-item').length;
    if (this.domElements.messageCountDisplay) {
      this.domElements.messageCountDisplay.textContent = messageCount;
    }
  }

  toggleCustomRoomField() {
    if (this.domElements.roomSelect.value === 'custom') {
      this.domElements.customRoomField.classList.remove('hidden');
    } else {
      this.domElements.customRoomField.classList.add('hidden');
    }
  }

  scrollToBottom() {
    const container = document.getElementById('messagesContainer');
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }

  showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
      <div class="notification-content">
        <span>${this.escapeHtml(message)}</span>
      </div>
    `;
    
    this.domElements.notificationContainer.appendChild(notification);
    
    setTimeout(() => {
      notification.remove();
    }, 4000);
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  loadThemePreference() {
     const savedTheme = localStorage.getItem('chatnexus_theme');
    if (savedTheme) {
      document.body.setAttribute('data-theme', savedTheme);
    }
  }
}

// Demarrage de l'application
document.addEventListener('DOMContentLoaded', () => {
  window.nexusClient = new NexusClient();
});