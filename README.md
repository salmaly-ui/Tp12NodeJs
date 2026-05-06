# CHATNEXUS - Application de Chat en Temps Réel


## demo 



https://github.com/user-attachments/assets/7d7d3068-46d1-414d-9ff3-5392d165d2c8


## Description

Application de chat en temps réel développée avec Node.js, Express et Socket.IO. Permet la communication instantanée entre utilisateurs dans différents salons de discussion avec support des messages privés et persistance de l'historique.

## Fonctionnalités

- Connexion utilisateur avec pseudonyme
- Salons de discussion prédéfinis (General, Technologie, Discussion, Aide, Projets)
- Création de salons personnalisés
- Diffusion des messages dans un salon
- Messages privés (format: @utilisateur message)
- Notifications de connexion/déconnexion
- Liste des utilisateurs en ligne en temps réel
- Historique des messages (persistance dans fichier JSON)
- Anti-spam avec rate limiting
- Interface responsive
- Commandes disponibles: /help, /clear, /users

## Prérequis

- Node.js (version 14 ou supérieure)
- npm (inclus avec Node.js)

## Installation

```bash
# Cloner ou télécharger le projet
cd chatnexus

# Installer les dépendances
npm install
