const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

score = 0;

restartButton = {
    w: 210,
    h: 45,
    x: (canvas.width - 210) / 2,
    y: canvas.height * 0.75
};

let newRecordTimer = 0;
const newRecordDuration = 3;
const rotationSpeed = Math.PI * 2 * 2;

function restartGame() {
    score = 0;

    pipes.length = 0;

    pipeTimer = 0;
    nextPipeTime = 1 + Math.random();

    bird.pos.y = canvas.height / 2;

    gameState = "ready";

    lastTimestamp = 0;
}
function drawRestartButton() {
    ctx.save();

    

    ctx.fillStyle = "#fff";
    ctx.fillRect(
        restartButton.x,
        restartButton.y,
        restartButton.w,
        restartButton.h
    );

    ctx.strokeStyle = "#000";
    ctx.lineWidth = 3;
    ctx.strokeRect(
        restartButton.x,
        restartButton.y,
        restartButton.w,
        restartButton.h
    );

    ctx.fillStyle = "#FCA246";
    ctx.font = "bold 24px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText(
        "Zagraj ponownie",
        canvas.width / 2,
        restartButton.y + restartButton.h / 2
    );

    ctx.restore();
}

function getScores() {
    lastScore =  Number(localStorage.getItem("LastScore") || 0);
    highScores = JSON.parse(localStorage.getItem("HighScores") || "[]");
    if (highScores.length == 0) {  
        highScores = [0, 0, 0, 0, 0];
    }
    return { lastScore, highScores };
}

function saveScore(score) {
    const { lastScore, highScores } = getScores();
    highScores.push(score);
    highScores.sort((a, b) => b - a);

    const bestScores = highScores.slice(0, 5);

    localStorage.setItem(
        "HighScores",
        JSON.stringify(bestScores)
    );
    localStorage.setItem("LastScore", score);

    return { lastScore, highScores: bestScores };
}

let highScores = [];
let lastScore = 0;

function die() {
    if (gameState !== "playing") {
        return;
    }
    dieSound.currentTime = 0;
    dieSound.play();

    previousBestScore = getScores().highScores[0] || 0;
    if (score > previousBestScore) {
        gameState = "newRecord";
    } else{
        gameState = "dying";
    }

    bird.vel.y = 0;

    ({lastScore, highScores} = saveScore(score));
}

function drawNumber(number, x, y, digitWidth = 30, digitHeight = 45) {
    const spacing = 4;
    const digits = number.toString().split("").map(Number);

    const totalWidth =
        digits.length * digitWidth +
        (digits.length - 1) * spacing;

    x = x - totalWidth/2;

    for (const digit of digits) {
        ctx.drawImage(
            numberImages[digit],
            x,
            y,
            digitWidth,
            digitHeight
        );

        x += digitWidth + spacing;
    }
}
function drawScore() {
    drawNumber(score, canvas.width/2, 20);
}

function drawCongratulations() {
    ctx.save();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 28px Arial";

    ctx.strokeStyle = "#000";
    ctx.lineWidth = 5;
    ctx.fillStyle = "#FFD700";

    ctx.strokeText(
        "Nowy High Score!",
        canvas.width / 2,
        canvas.height / 2 - 40
    );

    ctx.fillText(
        "Nowy High Score!",
        canvas.width / 2,
        canvas.height / 2 - 40
    );

    ctx.strokeText(
        "Gratuluję",
        canvas.width / 2,
        canvas.height / 2
    );

    ctx.fillText(
        "Gratuluję",
        canvas.width / 2,
        canvas.height / 2
    );

    drawRestartButton()

    ctx.restore();
}
function drawGameOver() {
    const w = gameOverImage.width;
    const h = gameOverImage.height;

    ctx.drawImage(
        gameOverImage,
        (canvas.width - w) / 2,
        canvas.height * 0.2
    );

    drawNumber(highScores[0], canvas.width / 4, canvas.height * 0.2 + h + 60);
    drawNumber(lastScore, canvas.width * 3 / 4, canvas.height * 0.2 + h + 60);

    ctx.save();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 24px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.strokeStyle = "#000";
    ctx.lineWidth = 6;
    ctx.lineJoin = "round";

    ctx.strokeText(
        "Best",
        canvas.width / 4,
        canvas.height * 0.2 + h + 30
    );

    ctx.strokeText(
        "Last",
        canvas.width * 3 / 4,
        canvas.height * 0.2 + h + 30
    );

    ctx.fillText(
        "Best",
        canvas.width / 4,
        canvas.height * 0.2 + h + 30
    );

    ctx.fillText(
        "Last",
        canvas.width * 3 / 4,
        canvas.height * 0.2 + h + 30
    );
    ctx.restore();

    drawRestartButton();
}

function drawMessage() {
    const w = messageImage.width;
    const h = messageImage.height;
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = "black";
    ctx.drawImage(
        messageImage,
        (canvas.width - w) / 2,
        (canvas.height - h) / 2
    );
    ctx.restore(); 
}

class Bird {
    pos = { x: 0, y: 0 };
    vel = { x: 0, y: 0 };

    gravity = 800;
    jumpStrength = 400;
    
    minY = -50;
    maxY;
    
    rotation = 0;
    maxRotation = 90 * Math.PI/180;
    minRotation = -70 * Math.PI/180;
    rotationStrength = 0.002;

    assets = [];
    currentFrame = 0;
    animationTimer = 0;
    animationSpeed = 0.1;

    asset;
    ctx;
    size = { w: undefined, h: undefined };

    constructor(ctx) {
        this.ctx = ctx;

        this.assets = [
            new Image(),
            new Image(),
            new Image()
        ];

        this.assets[0].src = "assets/Flappy Bird/yellowbird-upflap.png";
        this.assets[1].src = "assets/Flappy Bird/yellowbird-midflap.png";
        this.assets[2].src = "assets/Flappy Bird/yellowbird-downflap.png";
    }

    async preload() {
        await Promise.all(this.assets.map(asset => asset.decode()));

        this.size.w = this.assets[0].width;
        this.size.h = this.assets[0].height;

        this.pos.x = canvas.width / 6;
        this.pos.y = canvas.height / 2;
    }

    draw() {
        const w = this.size.w;
        const h = this.size.h;

        this.ctx.save();
        this.ctx.translate(this.pos.x, this.pos.y);

        this.ctx.rotate(this.rotation);

        this.ctx.drawImage(
            this.assets[this.currentFrame],
            -w / 2,
            -h / 2,
            w,
            h
        );
        this.ctx.restore();
    }

    update(dt) {
        this.vel.y += this.gravity * dt;
        this.pos.y += this.vel.y * dt;

        if(this.pos.y < this.minY) {
            this.pos.y = this.minY;
        }

        if(this.pos.y > this.maxY) {
            this.pos.y = this.maxY;
        }

        this.rotation = Math.max(this.minRotation, Math.min(this.maxRotation, this.vel.y * this.rotationStrength));

        this.animationTimer += dt;

        if (this.animationTimer >= this.animationSpeed) {
            this.animationTimer = 0;
            this.currentFrame = (this.currentFrame + 1) % this.assets.length;
        }
    }

    jump() {
        this.vel.y = -this.jumpStrength;
        wingSound.currentTime = 0;
        wingSound.play();
    }
}

class Background {
    asset;
    baseAsset;
    ctx;
    x = 0;
    baseX = 0;
    speed = 80;
    baseSpeed = 120;
    width;
    height;
    baseAssetOffset = 80;

    constructor(url, baseUrl, ctx, canvas) {
        this.asset = new Image();
        this.asset.src = url;
        this.baseAsset = new Image();
        this.baseAsset.src = baseUrl;
        this.ctx = ctx;
        this.height = canvas.height;
    }

    async preload() {
        await this.asset.decode();
        await this.baseAsset.decode();

        this.width = this.asset.width * (this.height / this.asset.height);
    }

    update(dt) {
        this.x -= this.speed * dt;
        this.baseX -= this.baseSpeed * dt;

        if (this.x <= -this.width) {
            this.x += this.width;
        }
        if (this.baseX <= -this.width) {
            this.baseX += this.width;
        }
    }

    draw() {
        const x = Math.floor(this.x);
        const w = Math.ceil(this.width);
        const baseX = Math.ceil(this.baseX);
        this.ctx.drawImage(this.asset, x, 0, w, this.height);
        this.ctx.drawImage(this.asset, x + w, 0, w, this.height);
        this.ctx.drawImage(this.baseAsset, baseX, this.height - this.baseAsset.height + this.baseAssetOffset);
        this.ctx.drawImage(this.baseAsset, baseX + w, this.height - this.baseAsset.height + this.baseAssetOffset);
    }
}

class Pipe {
    x;
    gapY;
    width;
    gapSize = 140;
    speed = 160;
    passed = false;

    constructor(ctx, image, canvas) {
        this.ctx = ctx;
        this.image = image;
        this.canvas = canvas;

        this.x = canvas.width;
        this.width = image.width;
        const margin = 50;
        const minY = margin + this.gapSize / 2;
        const maxY = canvas.height - margin - this.gapSize / 2;

        this.gapY = minY + Math.random() * (maxY - minY);
    }

    update(dt) {
        this.x -= this.speed * dt;
    }

    draw() {
        const gapTop = this.gapY - this.gapSize / 2;
        const gapBottom = this.gapY + this.gapSize / 2;

        const h = this.image.height;

        this.ctx.drawImage(
            this.image,
            this.x,
            gapBottom
        );

        this.ctx.save();
        this.ctx.translate(this.x, gapTop);
        this.ctx.scale(1, -1);

        this.ctx.drawImage(
            this.image,
            0,
            0
        );

        this.ctx.restore();
    }
    collidesWith(bird) {
        const gapTop = this.gapY - this.gapSize / 2;
        const gapBottom = this.gapY + this.gapSize / 2;

        const birdLeft = bird.pos.x - bird.size.w / 2;
        const birdRight = bird.pos.x + bird.size.w / 2;
        const birdTop = bird.pos.y - bird.size.h / 2;
        const birdBottom = bird.pos.y + bird.size.h / 2;

        const pipeLeft = this.x;
        const pipeRight = this.x + this.width;

        if (birdRight < pipeLeft || birdLeft > pipeRight) {
            return false;
        }

        return birdTop < gapTop || birdBottom > gapBottom;
    }
}


const background = new Background(
    "assets/Flappy Bird/background-day.png",
    "assets/Flappy Bird/base.png",
    ctx,
    canvas
);
const bird = new Bird(ctx);
const pipeImage = new Image();
pipeImage.src = "assets/Flappy Bird/pipe-green.png";

const numberImages = Array.from({ length: 10 }, (_, i) => {
    const image = new Image();
    image.src = `assets/UI/Numbers/${i}.png`;
    return image;
});

const messageImage = new Image();
messageImage.src = "assets/UI/message.png";

const gameOverImage = new Image();
gameOverImage.src = "assets/UI/gameover.png";

const wingSound = new Audio("assets/Sound Efects/wing.wav");
const pointSound = new Audio("assets/Sound Efects/point.wav");
const hitSound = new Audio("assets/Sound Efects/hit.wav");
const dieSound = new Audio("assets/Sound Efects/die.wav");
const swooshSound = new Audio("assets/Sound Efects/swoosh.wav");
wingSound.preload = "auto";
pointSound.preload = "auto";
hitSound.preload = "auto";
dieSound.preload = "auto";
swooshSound.preload = "auto";

const pipes = [];

let pipeTimer = 0;
let nextPipeTime = 1 + Math.random();

Promise.all([
    bird.preload(),
    background.preload(),
    pipeImage.decode(),
    messageImage.decode(),
    gameOverImage.decode(),
    ...numberImages.map(image => image.decode()),
    wingSound.playbackRate ? wingSound.load() : Promise.resolve(),
    pointSound.playbackRate ? pointSound.load() : Promise.resolve(),
    hitSound.playbackRate ? hitSound.load() : Promise.resolve(),
    dieSound.playbackRate ? dieSound.load() : Promise.resolve(),
    swooshSound.playbackRate ? swooshSound.load() : Promise.resolve()
]).then(() => {
    bird.maxY = canvas.height - background.baseAsset.height + background.baseAssetOffset - bird.size.h / 2;

    requestAnimationFrame(update);
});

document.addEventListener("keydown", (event) => {
    if (event.code === "Space") {
        event.preventDefault();

        if (gameState === "ready") {
            gameState = "playing";
            bird.jump();
        }
        else if (gameState === "playing") {
            bird.jump();
        }
    }
});

canvas.addEventListener("click", (event) => {
    if (gameState !== "gameOver" && gameState !== "congratulations") return;

    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const mouseX = (event.clientX - rect.left) * scaleX;
    const mouseY = (event.clientY - rect.top) * scaleY;

    if (
        mouseX >= restartButton.x &&
        mouseX <= restartButton.x + restartButton.w &&
        mouseY >= restartButton.y &&
        mouseY <= restartButton.y + restartButton.h
    ) {
        restartGame();
    }
});

let lastTimestamp = 0;
let gameState = "ready";
function update(timestamp) {
    const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
    lastTimestamp = timestamp;

    if (gameState === "ready" || gameState === "playing") {
        background.update(dt);
    }

    if (gameState === "playing") {
        bird.update(dt);

        pipeTimer += dt;

        if (pipeTimer >= nextPipeTime) {
            pipes.push(new Pipe(ctx, pipeImage, canvas));

            pipeTimer = 0;
            nextPipeTime = 1 + Math.random();
        }

        for (const pipe of pipes) {
            pipe.update(dt);

            if (!pipe.passed && pipe.x + pipe.width < bird.pos.x) {
                pipe.passed = true;
                score++;
                pointSound.currentTime = 0;
                pointSound.play();
            }
        }

        while (pipes.length > 0 && pipes[0].x + pipes[0].width < 0) {
            pipes.shift();
        }

        for (const pipe of pipes) {
            if (pipe.collidesWith(bird)) {
                hitSound.currentTime = 0;
                hitSound.play();
                die();
                break;
            }
        }

        if (bird.pos.y >= bird.maxY) {
            hitSound.currentTime = 0;
            hitSound.play();
            die();
        }
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    background.draw();

    for (const pipe of pipes) {
        pipe.draw();
    }

    if (gameState === "ready") {
        drawMessage(dt);
    }

    if (gameState === "newRecord") {
        newRecordTimer += dt;

        bird.rotation = rotationSpeed * newRecordTimer;

        if (newRecordTimer >= newRecordDuration) {
            gameState = "congratulations";
        }
    }

    if (gameState === "dying") {
        bird.update(dt);
        if(bird.pos.y >= bird.maxY) {
            gameState = "gameOver";
        }
    }

    if (gameState === "gameOver") {
        drawGameOver();
    }

    if (gameState === "congratulations") {
        drawCongratulations();
    }

    bird.draw();

    drawScore();

    requestAnimationFrame(update);
}