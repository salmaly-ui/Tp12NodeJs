const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const fs = require('fs').promises;

const SocketEventRouter = require('./SocketEventRouter');
const IdentityManager = require('../managers/IdentityManager');
const ConversationManager = require('../managers/ConversationManager');
const RateLimitManager = require('../managers/RateLimitManager');

class ServerBootstrap {
  constructor() {
    this.app = express();
    this.server = null;
    this.io = null;
    this.identityManager = null;
    this.conversationManager = null;
    this.rateLimitManager = null;
    this.eventRouter = null;
    this.port = process.env.PORT || 3500;
  }

  async initialize() {
    console.log('[BOOTSTRAP] Initialisation des composants...');
    
    try {

        this.identityManager = new IdentityManager();
      this.conversationManager = new ConversationManager();
      this.rateLimitManager = new RateLimitManager();
      

      await this.conversationManager.loadHistory();
      

      this.server = http.createServer(this.app);
      

      this.io = new Server(this.server, {
        cors: {
          origin: 'http://localhost:3500',
          methods: ['GET', 'POST']
        },
        pingTimeout: 60000,
        pingInterval: 25000
      });
      

      this.eventRouter = new SocketEventRouter(
        this.io,
        this.identityManager,
        this.conversationManager,
        this.rateLimitManager
      );
      

      const webappPath = path.join(__dirname, '../webapp');
      this.app.use(express.static(webappPath));
      

      this.setupApiRoutes();
      
      console.log('[BOOTSTRAP] Composants initialises avec succes');
    } catch (error) {
      console.error('[BOOTSTRAP] Erreur initialisation:', error.message);
      throw error;
    }
  }

  setupApiRoutes() {

    this.app.get('/api/status', (req, res) => {
      try {
        res.json({
          status: 'online',
          timestamp: new Date().toISOString(),
          activeUsers: this.identityManager.getTotalUserCount(),
          activeRooms: this.conversationManager.getRoomCount()
        });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });
    
    this.app.get('/api/rooms', (req, res) => {
      try {
        const rooms = this.conversationManager.getAvailableRooms();
        res.json(rooms);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });
    
    this.app.get('/api/history/:roomName', async (req, res) => {
      try {
        const history = await this.conversationManager.getRoomHistory(
          req.params.roomName,
          100
        );
        res.json(history);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });
    
    this.app.get('*', (req, res) => {
      const indexPath = path.join(__dirname, '../webapp/entry.html');
      res.sendFile(indexPath);
    });
  }

  setupSocketEvents() {
    this.io.on('connection', (socket) => {
      console.log(`[SOCKET] Nouvelle connexion etablie: ${socket.id}`);
      
      socket.use((packet, next) => {
        const [eventName] = packet;
        const isAllowed = this.rateLimitManager.checkRateLimit(socket.id, eventName);
        
        if (!isAllowed) {
          socket.emit('error', 'Trop de requetes. Veuillez patienter.');
          return;
        }
        next();
      });
      
       this.eventRouter.registerConnection(socket);
      
      socket.on('disconnect', (reason) => {
        console.log(`[SOCKET] Deconnexion: ${socket.id}, raison: ${reason}`);
        this.eventRouter.handleDisconnect(socket);
      });
    });
  }

  async start() {
    try {
      await this.initialize();
      this.setupSocketEvents();
      
      this.server.listen(this.port, () => {
        console.log(`
================================================
  SERVEUR CHATNEXUS ACTIF
================================================
  Port: ${this.port}
  URL: http://localhost:${this.port}
  Date: ${new Date().toLocaleString()}
================================================
        `);
      });
    } catch (error) {
      console.error('[BOOTSTRAP] Erreur demarrage:', error.message);
      process.exit(1);
    }
  }

  async shutdown() {
    console.log('[BOOTSTRAP] Arret gracieux du serveur...');
    try {
      await this.conversationManager.saveHistory();
    } catch (error) {
      console.error('[BOOTSTRAP] Erreur sauvegarde:', error.message);
    }
    
    this.server.close(() => {
      console.log('[BOOTSTRAP] Serveur arrete');
      process.exit(0);
    });
  }
}

// Demarrage de l'application
const bootstrap = new ServerBootstrap();
bootstrap.start();

// Gestion de l'arret
process.on('SIGINT', () => {
  console.log('\n[SIGNAL] SIGINT recu');
  bootstrap.shutdown();
});
process.on('SIGTERM', () => {
  console.log('\n[SIGNAL] SIGTERM recu');
  bootstrap.shutdown();
});

module.exports = ServerBootstrap;