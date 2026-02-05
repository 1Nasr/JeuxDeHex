# Projet Jeu de Hex

Projet fait en commun par : **Marc Nasr** et **Laith Rahil**

## Introduction

Ce projet de jeu de Hex implémente les fonctionnalités appris en cours et en TP pour créer ce projet. Il comprend des fonctionnalités de base comme la messagerie entre joueurs, la gestion des connexions, l’affichage d’un plateau dynamique, un mode spectateur. Pour le bonus, nous avons introduit le mode sombre (dark mode). Pourquoi ? Pour économiser un peu de batterie tout en jouant au Hex :)

---

## Fonctionnalités et code

### 1) Messagerie : gestion des messages entre joueurs

**Description :** Les joueurs peuvent échanger des messages en temps réel pendant la partie. Chaque message est transmis via un socket et affiché à tous les participants.

**Code associé :**

- **Client (`client.js`) :**
```js
function message() {
  const nouvMessage = messageJoueur.value;
  socket.emit('message', { nouvMessage, pseudoJoueur });
  messageJoueur.value = "";
}
```

- **Serveur (`server.js`) :**
```js
socket.on('message', (data) => {
  const nouvMessage = data.nouvMessage;
  const pseudo = data.pseudoJoueur;

  if (nouvMessage.trim() !== "" && nouvMessage.length >= 1 && nouvMessage.length <= 256) {
    const message = "<" + pseudo + "> - " + nouvMessage + "\n";
    io.emit('confirmMessage', message);
  } else {
    socket.emit('messageServeur', "Echec de l\'envoie de votre message");
  }
});
```

**Technique utilisée :** Socket.io permet une communication bidirectionnelle en temps réele entre les deux joueurs.

---

### 2) Gestion des connexions : entrées et sorties des joueurs

**Description :** Le système gère l'inscription des joueurs (en entrant un pseudo) et notifie tous les participants lorsqu’un joueur rejoint ou quitte la partie.

**Code associé :**

- **Serveur (`server.js`) :**
```js
io.on('connection', (socket) => {
  console.log(`L'utilisateur ${socket.id} vient de se connecter`);

  socket.on('spectateurConnecte', () => {
    socket.emit('historiqueCoups', historiqueCoups);
  });

  // Inscription
  socket.on('joueurInscrit', (data) => {
    const pseudo = data.pseudo;
    const socketId = data.socketId;

    console.log(`Le joueur ${pseudo} tente de s'inscrire`);

    if (statusJeux !== -1) {
      if (pseudo.trim() !== "" && pseudo.length >= 1 && pseudo.length <= 24) {
        const player = new Joueur(pseudo, socketId, couleurs[players.length]);

        if (!players.some(player => player.pseudo === pseudo)) {
          players.push(player);
          socket.emit('confirmJoin', pseudo);

          console.log(`l'inscription de ${pseudo} est un succes`);

          updateListeJoueur();
          updateCouleurs();
          nbJoueurs++;

          if (nbJoueurs == nbJoueursMax) {
            io.emit('gameStarted', nbHexagone);
            statusJeux = -1;
            socket.emit('messageServeur', 'La partie commence');
            console.log(`La partie commence avec les joueurs suivant => ${listePseudo()}`);
          }
        } else {
          socket.emit('messageServeur', 'Pseudo deja pris');
          console.log(`l'inscription de ${pseudo} a echouer => [Pseudo deja pris]`);
        }
      } else {
        socket.emit('messageServeur', 'Erreur dans les champs de saisie');
        console.log(`l'inscription de ${pseudo} a echouer => [Erreur dans les champs de saisie]`);
      }
    } else {
      socket.emit('messageServeur', 'La partie à deja commencer');
      console.log(`l'inscription de ${pseudo} a echouer => [La partie a deja commence]`);
    }
  });

  // Désinscription
  socket.on('sortiJoueur', (data) => {
    const socketId = data.socketId;
    const pseudo = data.pseudo;

    if (statusJeux != -1) {
      enleveJoueur(socketId);
      socket.emit('confirmerSortie');
      updateCouleurs();
      updateListeJoueur();
      nbJoueurs--;
      console.log(`Désinscription de ${pseudo} confirmé`);
    } else {
      socket.emit('messageServeur', 'La partie a deja commence');
      console.log(`desinscription de ${pseudo} a echouer => [La partie a deja commence]`);
    }
  });
});
```

- **Client (`client.js`) :**
```js
// Inscription
function rejoindre() {
  const pseudoJoueur = pseudo.value;
  socket.emit('joueurInscrit', { "pseudo": pseudoJoueur, "socketId": socket.id });
  pseudo.value = "";
}

socket.on('confirmationEntrer', (data) => {
  pseudoJoueur = data;
  divConnection.style.display = "none";
  divDeConnection.style.display = "flex";
  divMessagri.style.display = "flex";
  divListJoueur.style.display = "flex";
});

// Désinscription
function quitter() {
  const socketId = socket.id;
  socket.emit('sortiJoueur', { "pseudo": pseudoJoueur, socketId });
}
```

**Technique utilisée :** Les connexions et déconnexions sont suivies grâce aux événements de Socket.io.

---

### 3) Affichage du plateau : visualisation interactive du tablier de Hex avec D3.js

**Description :** Le plateau est généré dynamiquement sous forme d’une grille hexagonale.

**Code associé :**

- **Client (`client.js`) :**
```js
function creerHexagone(rayon) {
  let points = new Array();
  for (let i = 0; i < 6; ++i) {
    let angle = i * Math.PI / 3;
    let x = rayon * Math.sin(angle);
    let y = rayon * -Math.cos(angle);
    points.push([Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
  }
  return points;
};

function creerDamier(rayon, nbLigne, nbColonne) {
  let hexa = creerHexagone(rayon);
  let espaceX = Math.sin(Math.PI / 3) * rayon;
  let espaceY = 3 / 4 * rayon;

  for (let c = 0; c < nbColonne; c++) {
    for (let l = 0; l < nbLigne; l++) {
      let d = "";
      let x, y;

      for (let point of hexa) {
        x = espaceX + point[0] + (c * espaceX * 2) + (l * espaceX);
        y = rayon + point[1] + (l * espaceY * 2);

        if (point == hexa[0]) {
          d += "M" + x + "," + y + " L";
        } else {
          d += x + "," + y + " ";
        }
      }

      d += "Z";

      d3.select("#hexagone")
        .append("path")
        .attr("d", d)
        .attr("stroke", "black")
        .attr("id", "h" + (l * nbColonne + c))
        .attr("class", "hexagone")
        .on("click", function () {
          let numHexagone = parseInt(d3.select(this).attr('id').replace('h', ''));
          socket.emit('hexagoneClicked', { "pseudo": pseudoJoueur, "socketId": socket.id, numHexagone });
        });
    }
  }
};
```

---

### 4) Parties multijoueurs : deux joueurs connectés peuvent jouer

**Description :** Chaque joueur effectue un coup à tour de rôle. Les mouvements sont synchronisés pour tous les participants.

**Code associé :**

- **Serveur (`server.js`) :**
```js
socket.on('hexagoneClicked', (data) => {
  if (statusJeux === -1) {
    const pseudo = data.pseudo;
    const socketId = data.socketId;
    const numHexagone = data.numHexagone;

    const index = players.findIndex(player => player.id === socketId);

    if (index !== -1 && index === indexToPlay) {
      if (!takenHexagone.hasOwnProperty(numHexagone)) {
        console.log(`${pseudo} a jouer l'hexagone ${numHexagone}`);

        takenHexagone[numHexagone] = couleurs[index];
        io.emit('updateHexagone', { numHexagone, "couleur": couleurs[index] });
        historiqueCoups.push({ numHexagone, couleur: couleurs[index] });

        indexToPlay = (indexToPlay + 1) % players.length;
      } else {
        socket.emit('messageServeur', 'Cet hexagone a deja jouer');
      }
    } else {
      socket.emit('messageServeur', "Ce n\'est pas a votre tour de jouer");
    }
  } else {
    socket.emit('messageServeur', 'La partie est terminer');
  }
});
```

- **Client (`client.js`) :**
```js
.on("click", function () {
  let numHexagone = parseInt(d3.select(this).attr('id').replace('h', ''));
  socket.emit('hexagoneClicked', { "pseudo": pseudoJoueur, "socketId": socket.id, numHexagone });
});
```

**Technique utilisée :** Les actions des joueurs sont envoyées au serveur via Socket.io, qui gère l’état du jeu et envoie les mises à jour à tous les clients.

---

### 5) Mode spectateur

**Description :** Les spectateurs peuvent regarder une partie en cours.

**Instructions :**  
Toutes les personnes se connectent à la page du jeu. Les deux premiers à entrer leur pseudo jouent en tant que joueurs, et tous les autres deviennent spectateurs.

Les spectateurs ne sont pas gérés, mais tout utilisateur connecté sans être ajouté à la liste des joueurs agit comme spectateur. Ces utilisateurs peuvent :
1. Recevoir des événements par un `io.emit` comme les mises à jour de l'état du jeu.
2. Observer le déroulement de la partie à travers les mises à jour des hexagones (`updateHexagone`).

**Code associé :**

- **Serveur (`server.js`) :**
```js
io.emit('updateHexagone', { numHexagone, "couleur": couleurs[index] });
```

---

### 6) Mode sombre (Dark Mode)

**Description :** On a décidé d’ajouter un mode sombre pour une meilleure expérience de jeu.

**Code associé :**

- **CSS (`client.css`) :**
```css
.dark-mode {
  background-color: #2e2e2e;
  color: #d3d3d3;
}
```

- **Client (`client.html`) :**
```html
<button onclick="document.body.classList.toggle('dark-mode')">Dark Mode</button>
```

**Technique utilisée :** Un bouton permet de basculer une classe CSS qui modifie le style global.

---

## Note

Nous avons essayé d’ajouter la navigation dans l’historique des coups mais cela n’a pas fonctionner. Quelques fragments de code peuvent encore être présents mais n’impact pas les autres fonctionnalités.

---

## Instructions pour l’utilisation

1. **Lancer le serveur**  
   Démarrez le serveur avec la commande suivante :
```bash
node server.js
```

2. **Connexion des joueurs et spectateurs**  
   Ouvrez le fichier `client.html` dans un navigateur et rejoignez la partie.

---

## Structure du projet

- `server.js` : Gère la logique du jeu, les connexions, et les synchronisations.
- `client.html` : Interface utilisateur principale.
- `client.css` : Feuille de style.
- `client.js` : Logique client pour les interactions en temps réel.
