const MessageBuilder = require('../formatters/MessageBuilder');

class SocketEventRouter {
  constructor(io, identityManager, conversationManager, rateLimitManager) {
    this.io = io;
    this.identityManager = identityManager;
    this.conversationManager = conversationManager;
    this.rateLimitManager = rateLimitManager;
    this.botIdentifier = 'SYSTEME';
  }

  registerConnection(socket) {
     socket.on('join_conversation', async (data) => {
      await this.handleJoinConversation(socket, data);
    });
    
     socket.on('send_message', async (data) => {
      await this.handleSendMessage(socket, data);
    });
    
     socket.on('leave_conversation', () => {
      this.handleLeaveConversation(socket);
    });
    
    // Evenement: message prive
    socket.on('private_message', async (data) => {
      await this.handlePrivateMessage(socket, data);
    });
    
    // Evenement: demande de liste utilisateurs
    socket.on('request_user_list', () => {
      this.handleUserListRequest(socket);
    });
  }

  async handleJoinConversation(socket, data) {
    const { username, room } = data;
    
    // Validation des donnees
    if (!username || username.trim().length === 0) {
      socket.emit('error', 'Nom d\'utilisateur invalide');
      return;
    }
    
    if (!room || room.trim().length === 0) {
      socket.emit('error', 'Nom de salon invalide');
      return;
    }
    
    const cleanUsername = this.sanitizeUsername(username);
    const cleanRoom = this.sanitizeRoomName(room);
    
    // Verification des doublons dans le salon
    const existingUser = this.identityManager.findUserInRoom(cleanUsername, cleanRoom);
    if (existingUser) {
      socket.emit('error', 'Ce nom d\'utilisateur est deja pris dans ce salon');
      return;
    }
    
    // Enregistrement de l'utilisateur
    const user = this.identityManager.registerUser(socket.id, cleanUsername, cleanRoom);
    
    // Ajout du socket au salon
    socket.join(cleanRoom);
    
    // Message de bienvenue (uniquement pour le nouvel utilisateur)
    const welcomeMessage = MessageBuilder.buildSystemMessage(
      `Bienvenue dans le salon "${cleanRoom}", ${cleanUsername}!`
    );
    socket.emit('new_message', welcomeMessage);
    
    // Notification aux autres utilisateurs
    const joinNotification = MessageBuilder.buildSystemMessage(
      `${cleanUsername} a rejoint la conversation`
    );
    socket.broadcast.to(cleanRoom).emit('new_message', joinNotification);
    
    // Envoi de l'historique recent
    const recentHistory = await this.conversationManager.getRoomHistory(cleanRoom, 20);
    if (recentHistory.length > 0) {
      socket.emit('history_messages', recentHistory);
    }
    
    // Mise a jour de la liste des utilisateurs pour tout le salon
    this.broadcastUserList(cleanRoom);
    
    console.log(`[EVENT] ${cleanUsername} a rejoint ${cleanRoom}`);
  }

  async handleSendMessage(socket, data) {
    const user = this.identityManager.getUser(socket.id);
    
    if (!user) {
      socket.emit('error', 'Utilisateur non reconnu');
      return;
    }
    
    const messageText = data.message ? data.message.trim() : '';
    
    if (messageText.length === 0) {
      socket.emit('error', 'Message vide');
      return;
    }
    
    if (messageText.length > 500) {
      socket.emit('error', 'Message trop long (maximum 500 caracteres)');
      return;
    }
    
    // Verification anti-spam
    if (this.rateLimitManager.isSpamming(socket.id)) {
      socket.emit('error', 'Vous envoyez trop de messages. Veuillez patienter.');
      return;
    }
    
    // Construction du message
    const message = MessageBuilder.buildChatMessage(
      user.username,
      messageText,
      user.room
    );
    
    // Stockage dans l'historique
    await this.conversationManager.storeMessage(message);
    
    // Diffusion a tous les membres du salon
    this.io.to(user.room).emit('new_message', message);
    
    this.rateLimitManager.recordMessage(socket.id);
    this.identityManager.incrementMessageCount(socket.id);
  }

  async handlePrivateMessage(socket, data) {
    const sender = this.identityManager.getUser(socket.id);
    
    if (!sender) {
      socket.emit('error', 'Utilisateur non reconnu');
      return;
    }
    
    const { targetUsername, content } = data;
    
    if (!targetUsername || !content) {
      socket.emit('error', 'Format invalide pour message prive');
      return;
    }
    
    const recipient = this.identityManager.findUserInRoom(targetUsername, sender.room);
    
    if (!recipient) {
      socket.emit('error', `Utilisateur "${targetUsername}" non trouve dans ce salon`);
      return;
    }
    
    // Construction du message prive
    const privateMessage = MessageBuilder.buildPrivateMessage(
      sender.username,
      targetUsername,
      content
    );
    
    // Envoi au destinataire
    this.io.to(recipient.id).emit('private_message_received', privateMessage);
    
    // Confirmation a l'expediteur
    const confirmationMessage = MessageBuilder.buildPrivateConfirmation(
      sender.username,
      targetUsername,
      content
    );
    socket.emit('private_message_sent', confirmationMessage);
    
    console.log(`[PRIVATE] ${sender.username} -> ${targetUsername}: ${content.substring(0, 50)}`);
  }

  handleLeaveConversation(socket) {
    const user = this.identityManager.unregisterUser(socket.id);
    
    if (user) {
      const leaveNotification = MessageBuilder.buildSystemMessage(
        `${user.username} a quitte le salon`
      );
      this.io.to(user.room).emit('new_message', leaveNotification);
      
      socket.leave(user.room);
      this.broadcastUserList(user.room);
      
      console.log(`[EVENT] ${user.username} a quitte ${user.room}`);
    }
  }

  handleDisconnect(socket) {
    const user = this.identityManager.unregisterUser(socket.id);
    
    if (user) {
      const disconnectNotification = MessageBuilder.buildSystemMessage(
        `${user.username} s'est deconnecte`
      );
      this.io.to(user.room).emit('new_message', disconnectNotification);
      this.broadcastUserList(user.room);
      
      console.log(`[DISCONNECT] ${user.username} deconnecte de ${user.room}`);
    }
  }

  handleUserListRequest(socket) {
    const user = this.identityManager.getUser(socket.id);
    if (user) {
      const users = this.identityManager.getUsersInRoom(user.room);
      socket.emit('user_list_update', users);
    }
  }

  broadcastUserList(room) {
    const users = this.identityManager.getUsersInRoom(room);
    this.io.to(room).emit('user_list_update', users);
  }

  sanitizeUsername(username) {
    let cleaned = username.trim().substring(0, 25);
    cleaned = cleaned.replace(/[<>\/\\{}[\]]/g, '');
    if (cleaned.length === 0) {
      cleaned = `Visiteur_${Math.floor(Math.random() * 1000)}`;
    }
    return cleaned;
  }

  sanitizeRoomName(room) {
    let cleaned = room.trim().substring(0, 30);
    cleaned = cleaned.replace(/[<>\/\\{}[\]]/g, '');
    if (cleaned.length === 0) {
      cleaned = 'General';
    }
    return cleaned;
  }
}

module.exports = SocketEventRouter;