// Dohvat canvas elementa i 2D konteksta za crtanje
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

// Simboličke konstante za broj cigli i početnu brzinu loptice
const ROWS = 5;
const COLS = 10;
const NUM_BRICKS = ROWS * COLS;
const START_SPEED = 4.5;
const MAX_SPEED = 7.5;

// Konstante za veličinu i razmak cigli (razmak >= 30 px vodoravno, >= 15 px okomito)
const BRICK_W = 50;
const BRICK_H = 18;
const GAP_X = 32;
const GAP_Y = 18;
const OFFSET_TOP = 65;
const OFFSET_LEFT = 26;

// RGB boje cigli po redovima od vrha prema dnu
const COLORS = [
    "rgb(153, 51, 0)",
    "rgb(255, 0, 0)",
    "rgb(255, 153, 204)",
    "rgb(0, 255, 0)",
    "rgb(255, 255, 153)"
];

// Stanje igre: "start", "playing", "gameover", "win"
let state = "start";

// Trenutni bodovi i najbolji rezultat iz localStoragea
let score = 0;
let savedHigh = localStorage.getItem("breakout_highscore");
let highScore = savedHigh ? parseInt(savedHigh, 10) : 0;

// Objekt palice kojom igrač upravlja na dnu ekrana
const paddle = {
    x: (canvas.width - 110) / 2,
    y: canvas.height - 35,
    w: 110,
    h: 14,
    speed: 7
};

// Objekt loptice (mali svijetlo sivi kvadrat)
const ball = {
    x: 0,
    y: 0,
    size: 12,
    speed: START_SPEED,
    vx: 0,
    vy: 0
};

// Polje objekata cigli
let bricks = [];

// Objekt za praćenje pritisnutih tipki za pomicanje palice
const keys = {
    left: false,
    right: false
};

// Vrijeme zadnjeg framea za ujednačenu brzinu na različitim ekranima
let lastTime = 0;

// Stvara 50 cigli u 5 redaka i 10 stupaca s pripadajućim bojama
function initBricks() {
    bricks = [];
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            bricks.push({
                x: OFFSET_LEFT + c * (BRICK_W + GAP_X),
                y: OFFSET_TOP + r * (BRICK_H + GAP_Y),
                w: BRICK_W,
                h: BRICK_H,
                color: COLORS[r],
                alive: true
            });
        }
    }
}

// Postavlja palicu na sredinu dna, a lopticu na sredinu palice pod kutem od 45 stupnjeva
function resetBallAndPaddle() {
    paddle.x = (canvas.width - paddle.w) / 2;
    ball.x = paddle.x + paddle.w / 2 - ball.size / 2;
    ball.y = paddle.y - ball.size;
    ball.speed = START_SPEED;

    let dir = Math.random() < 0.5 ? -1 : 1;
    let v = START_SPEED / Math.SQRT2;
    ball.vx = dir * v;
    ball.vy = -v;
}

// Pokreće novu igru od nule
function startGame() {
    score = 0;
    // Poziv za stvaranje svih cigli
    initBricks();
    // Poziv za postavljanje palice i početnog smjera loptice
    resetBallAndPaddle();
    state = "playing";
}

// Sprema novi najbolji rezultat u localStorage ako je veći od dosadašnjeg
function saveHighScore() {
    if (score > highScore) {
        highScore = score;
        localStorage.setItem("breakout_highscore", highScore.toString());
    }
}

// Crta pravokutnik sa sjenčanjem rubova za 3D efekt
function draw3D(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);

    // Svjetliji gornji i lijevi rub
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.fillRect(x, y, w, 2);
    ctx.fillRect(x, y, 2, h);

    // Tamniji donji i desni rub
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fillRect(x, y + h - 2, w, 2);
    ctx.fillRect(x + w - 2, y, 2, h);
}

// Crta početni ekran s naslovom i uputom za početak
function drawStart() {
    ctx.fillStyle = "white";
    ctx.textAlign = "center";

    ctx.font = "bold 36px Helvetica, Verdana, sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText("BREAKOUT", canvas.width / 2, canvas.height / 2);

    ctx.font = "italic bold 18px Helvetica, Verdana, sans-serif";
    ctx.textBaseline = "top";
    ctx.fillText("Press SPACE to begin", canvas.width / 2, canvas.height / 2 + 28);
}

// Crta trenutne bodove gore lijevo i rekord gore desno
function drawScores() {
    ctx.fillStyle = "white";
    ctx.font = "bold 18px Helvetica, Verdana, sans-serif";
    ctx.textBaseline = "top";

    ctx.textAlign = "left";
    ctx.fillText("Bodovi: " + score, 20, 20);

    ctx.textAlign = "right";
    ctx.fillText("Najbolji: " + highScore, canvas.width - 100, 20);
}

// Crta žutu završnu poruku po sredini ekrana
function drawEndText(msg) {
    ctx.fillStyle = "yellow";
    ctx.font = "bold 40px Helvetica, Verdana, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(msg, canvas.width / 2, canvas.height / 2);
}

// Provjerava sudar loptice sa svim aktivnim ciglama
function checkBricks() {
    for (let i = 0; i < bricks.length; i++) {
        let b = bricks[i];
        if (!b.alive) {
            continue;
        }

        if (
            ball.x + ball.size > b.x &&
            ball.x < b.x + b.w &&
            ball.y + ball.size > b.y &&
            ball.y < b.y + b.h
        ) {
            b.alive = false;
            score++;
            // Poziv za ažuriranje rekorda ako je nadmašen
            saveHighScore();

            // Računanje preklapanja po X i Y osi radi određivanja kuta/strane udara
            let overlapX = Math.min(ball.x + ball.size - b.x, b.x + b.w - ball.x);
            let overlapY = Math.min(ball.y + ball.size - b.y, b.y + b.h - ball.y);

            if (Math.abs(overlapX - overlapY) <= 4) {
                // Udar u kut cigle mijenja brzinu loptice i oba smjera
                ball.speed = Math.min(ball.speed + 0.4, MAX_SPEED);
                let angle = Math.atan2(-ball.vy, -ball.vx);
                ball.vx = ball.speed * Math.cos(angle);
                ball.vy = ball.speed * Math.sin(angle);
            } else if (overlapX < overlapY) {
                ball.vx = -ball.vx;
            } else {
                ball.vy = -ball.vy;
            }

            if (score === NUM_BRICKS) {
                state = "win";
            }
            return;
        }
    }
}

// Ažurira položaj palice, loptice i sve kolizije u jednom koraku
function update(dt) {
    if (keys.left) {
        paddle.x -= paddle.speed * dt;
    }
    if (keys.right) {
        paddle.x += paddle.speed * dt;
    }

    if (paddle.x < 0) {
        paddle.x = 0;
    }
    if (paddle.x + paddle.w > canvas.width) {
        paddle.x = canvas.width - paddle.w;
    }

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Odbijanje od lijevog, desnog i gornjeg ruba platna
    if (ball.x <= 0) {
        ball.x = 0;
        ball.vx = Math.abs(ball.vx);
    } else if (ball.x + ball.size >= canvas.width) {
        ball.x = canvas.width - ball.size;
        ball.vx = -Math.abs(ball.vx);
    }

    if (ball.y <= 0) {
        ball.y = 0;
        ball.vy = Math.abs(ball.vy);
    }

    // Ako loptica padne ispod donjeg ruba, igra završava
    if (ball.y > canvas.height) {
        // Poziv za spremanje najboljeg rezultata na kraju igre
        saveHighScore();
        state = "gameover";
        return;
    }

    // Odbijanje loptice od palice
    if (
        ball.vy > 0 &&
        ball.x + ball.size >= paddle.x &&
        ball.x <= paddle.x + paddle.w &&
        ball.y + ball.size >= paddle.y &&
        ball.y <= paddle.y + paddle.h
    ) {
        let hit = (ball.x + ball.size / 2 - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
        let bounceAngle = hit * (Math.PI / 3.2);
        ball.vx = ball.speed * Math.sin(bounceAngle);
        ball.vy = -ball.speed * Math.cos(bounceAngle);
        ball.y = paddle.y - ball.size;
    }

    // Poziv za provjeru sudara s ciglama
    checkBricks();
}

// Iscrtava cijelu scenu na canvas ovisno o stanju igre
function draw() {
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (state === "start") {
        // Poziv za crtanje početnog ekrana
        drawStart();
        return;
    }

    // Crtanje svih živih cigli
    for (let i = 0; i < bricks.length; i++) {
        if (bricks[i].alive) {
            // Poziv funkcije za 3D crtanje cigle
            draw3D(bricks[i].x, bricks[i].y, bricks[i].w, bricks[i].h, bricks[i].color);
        }
    }

    // Poziv funkcije za 3D crtanje palice i loptice
    draw3D(paddle.x, paddle.y, paddle.w, paddle.h, "#d8d8d8");
    if (state === "playing") {
        draw3D(ball.x, ball.y, ball.size, ball.size, "#e2e2e2");
    }

    // Poziv za prikaz trenutnog i najboljeg rezultata
    drawScores();

    if (state === "gameover") {
        // Poziv za prikaz teksta kraja igre
        drawEndText("GAME OVER");
    } else if (state === "win") {
        // Poziv za prikaz teksta pobjede
        drawEndText("YOU WIN!");
    }
}

// Glavna petlja animacije
function loop(time) {
    let dt = (time - lastTime) / (1000 / 60);
    if (dt > 2) {
        dt = 1;
    }
    lastTime = time;

    if (state === "playing") {
        // Poziv za ažuriranje fizike i kolizija
        update(dt);
    }
    // Poziv za iscrtavanje trenutnog stanja
    draw();

    requestAnimationFrame(loop);
}

// Praćenje pritiska tipki na tipkovnici (strelice, A/D i razmaknica)
document.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        keys.left = true;
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        keys.right = true;
    } else if (e.code === "Space" || e.key === " ") {
        e.preventDefault();
        if (state !== "playing") {
            // Poziv za pokretanje ili ponovno pokretanje igre
            startGame();
        }
    }
});

// Praćenje otpuštanja tipki za zaustavljanje palice
document.addEventListener("keyup", function (e) {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        keys.left = false;
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        keys.right = false;
    }
});

// Pokretanje animacijske petlje odmah po učitavanju stranice
requestAnimationFrame(loop);
