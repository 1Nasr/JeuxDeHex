
const socket=io();
const messageServeur=document.getElementById("messageServeur");
const pseudo=document.getElementById("pseudo");
const messageJoueur=document.getElementById("messageJoueur");
const messagerie=document.getElementById("messagerie");
const listeJoueur=document.getElementById("listeJoueur");
const divConnection=document.getElementsByClassName("divConnection")[0];
const divDeConnection=document.getElementsByClassName("divDeConnection")[0];
const divMessagerie=document.getElementsByClassName("divMessagerie")[0];
const divListJoueur=document.getElementsByClassName("divListJoueur")[0];
const divHex=document.getElementsByClassName("divHex")[0];
let historiqueCoups = [];
let indexCoupActuel = 0; 




function join() {
    const pseudoJoueur=pseudo.value;
    socket.emit('joueurInscrit',{"pseudo":pseudoJoueur,"socketId":socket.id})
    pseudo.value="";
}

socket.on('confirmationEntrer',(data) => {
    pseudoJoueur=data;
    divConnection.style.display="none";
    divDeConnection.style.display="flex";
    divMessagerie.style.display="flex";
    divListJoueur.style.display="flex";
});


function leave() {
    const socketId=socket.id;
    socket.emit('sortiJoueur',{"pseudo":pseudoJoueur,socketId});
}

function afficherEtat(coup) {
    d3.select(`#h${coup.numHexagone}`).style('fill', coup.couleur);
}

socket.on('confirmerSortie',() => {
    pseudoJoueur="";
    divConnection.style.display="flex";
    divDeConnection.style.display="none";
    divMessagerie.style.display="none";
    divListJoueur.style.display="none";
});


socket.on('updateListeJoueur',(data) => {
    listeJoueur.innerHTML=data;
});


function message() {
    const nouvMessage=messageJoueur.value;
    socket.emit('message',{nouvMessage,pseudoJoueur});
    messageJoueur.value="";
}

socket.on('confirmMessage',(data) => {
    const updatedChat=messagerie.value+data;
    messagerie.innerHTML=updatedChat;
});


socket.on('debutJeu',(data) => {
    divConnection.style.display="none";
    divDeConnection.style.display="none";
    creerDamier(20,data,data);
});

socket.on('updateHexagone', (data) => {
    const numHexagone = data.numHexagone;
    const couleur = data.couleur;
    d3.select(`#h${numHexagone}`).style('fill', couleur);
});



socket.on('FinJeu',() => {
    divHex.style.display="none";
    messageServeur.innerHTML='La partie est terminé';
})


socket.on('messageServeur',(data) => {
    messageServeur.innerHTML=data;
    setTimeout(() => {messageServeur.innerHTML="";},5000);
});



function creerHexagone(rayon) {
    let points = new Array();
        for (let i = 0; i < 6; ++i) {
            let angle = i * Math.PI / 3;
            let x = rayon * Math.sin(angle);
            let y = rayon * -Math.cos(angle);
            points.push([Math.round(x*100)/100,Math.round(y*100)/100]);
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
                    let numHexagone = parseInt(d3.select(this).attr('id').replace('h',''));
                    socket.emit('hexagoneClicked',{"pseudo":pseudoJoueur,"socketId":socket.id,numHexagone});
                });
        }
    }
};

