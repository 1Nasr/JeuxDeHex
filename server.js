
const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const path = require('path');
const app = express();
const server = http.createServer(app);
const io = socketIO(server);
const PORT = 8888;
server.listen(PORT, () => {
    console.log(`Serveur ecoute sur le port :${PORT}`);
});


const clientPath = path.join(__dirname, 'client'); 
app.use(express.static(clientPath));
app.get('/', (req, res) => {
    res.sendFile(path.join(clientPath, 'client.html'));
});


class Joueur {
    constructor(pseudo,id,couleur){
        this.pseudo=pseudo;
        this.id=id;
        this.couleur=couleur;
    }
}



function enleveJoueur(socketId) {
    players=players.filter(player => player.id!==socketId);
}

function listePseudo() {
    let res=[]
    for(let player of players) {
        res.push(player.pseudo);
    }
    return "["+res.join(', ')+"]";
}

function updateListeJoueur() {
    let res=""
    for(let player of players) {
        res+="<li>"+player.pseudo+"</li>";
    }
    io.emit('updateListeJoueur',res);
}

function updateCouleurs() {
    for(let i=0;i<players.length;i++) {
        players[i].couleur=couleurs[i];
    }
}

const couleurs=['red','blue','green','yellow'];
let players=[];
let nbJoueurs=0;
const nbJoueursMax=2;
let statusJeux=0;
const nbHexagone=11;
let takenHexagone={};
let indexToPlay=0;
let historiqueCoups = [];


io.on('connection', (socket) => {
    console.log(`L'utilisateur ${socket.id} vient de se connecter`);
    socket.on('spectateurConnecte', () => {
        socket.emit('historiqueCoups', historiqueCoups);
    });
    socket.on('joueurInscrit',(data) => {
        const pseudo=data.pseudo;
        const socketId=data.socketId;
        console.log(`Le joueur ${pseudo} tente de s'inscrire`);
        if(statusJeux!==-1) {
            if(pseudo.trim()!=="" && pseudo.length>=1 && pseudo.length<=24) {
                const player=new Joueur(pseudo,socketId,couleurs[players.length]);
                if(!players.some(player => player.pseudo === pseudo)) {
                    players.push(player);
                    socket.emit('confirmationEntrer',pseudo);
                    console.log(`l'inscription de ${pseudo} est un succes`);
                    updateListeJoueur();
                    updateCouleurs();
                    nbJoueurs++;
                    if(nbJoueurs==nbJoueursMax) {
                        io.emit('debutJeu',nbHexagone);
                        statusJeux=-1;
                        socket.emit('messageServeur','La partie commence');
                        console.log(`La partie commence avec les joueurs suivant => ${listePseudo()}`);
                    }
                } else {
                    socket.emit('messageServeur','Pseudo deja pris');
                    console.log(`l'inscription de ${pseudo} a echouer => [Pseudo deja pris]`);
                }
            } else {
                socket.emit('messageServeur','Erreur dans les champs de saisie');
                console.log(`l'inscription de ${pseudo} a echouer => [Erreur dans les champs de saisie]`);
            }
        } else {
            socket.emit('messageServeur','La partie à deja commencer');
            console.log(`l'inscription de ${pseudo} a echouer => [La partie a deja commence]`);
        }
    });


    socket.on('sortiJoueur',(data) => {
        const socketId=data.socketId;
        const pseudo=data.pseudo;
        if(statusJeux!=-1) {
            enleveJoueur(socketId);
            socket.emit('confirmerSortie');
            updateCouleurs();
            updateListeJoueur();
            nbJoueurs--;
            console.log(`Désinscription de ${pseudo} confirmé`);
        } else {
            socket.emit('messageServeur','La partie a deja commence');
            console.log(`desinscription de ${pseudo} a echouer => [La partie a deja commence]`);
        }
    });


    socket.on('message',(data) => {
        const nouvMessage=data.nouvMessage;
        const pseudo=data.pseudoJoueur;
        if(nouvMessage.trim()!=="" && nouvMessage.length>=1 && nouvMessage.length<=256) {
            const message="<"+pseudo+"> - "+nouvMessage+"\n";
            io.emit('confirmMessage',message);
            console.log(`envoie du message reussie de ${pseudo} : le contenu => [${nouvMessage}]`);
        } else {
            socket.emit('messageServeur','Echec de l\'envoie de votre message');
            console.log(`l'envoie du message de ${pseudo} a echouer => [Erreur dans les champs de saisie]`);
        }
    });


    socket.on('hexagoneClicked',(data) => {
        if(statusJeux===-1) {
            const pseudo=data.pseudo;
            const socketId=data.socketId;
            const numHexagone=data.numHexagone;
            const index=players.findIndex(player => player.id===socketId);
            if(index!==-1 && index===indexToPlay) {
                if(!takenHexagone.hasOwnProperty(numHexagone)) {
                    console.log(`${pseudo} a jouer l'hexagone ${numHexagone}`);
                    takenHexagone[numHexagone]=couleurs[index];
                    io.emit('updateHexagone',{numHexagone,"couleur":couleurs[index]});
                    historiqueCoups.push({ numHexagone, couleur: couleurs[index] });
                    indexToPlay=(indexToPlay+1)%players.length;
                } else {
                    socket.emit('messageServeur','Cet hexagone a deja jouer');
                }
            } else {    
                socket.emit('messageServeur','Ce n\'est pas a votre tour de jouer');
            }
            
        } else {
            socket.emit('messageServeur','La partie est terminer');
        }
    });

    
    socket.on('disconnect',() => {
        let lengthBefore=players.length;
        enleveJoueur(socket.id);
        let lengthAfter=players.length;
        if(lengthBefore!=lengthAfter) {
            nbJoueurs--;
            updateCouleurs();
            updateListeJoueur();
        }
        if(players.length<2 && statusJeux===-1) {
            io.emit('FinJeu');
            statusJeux=0;
        }
    });
}); 


