const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");

const menuScreen = document.querySelector("#menuScreen");
const countdownScreen = document.querySelector("#countdownScreen");
const countdownText = document.querySelector("#countdownText");
const gameOverScreen = document.querySelector("#gameOverScreen");
const scoreEl = document.querySelector("#score");
const bestScoreEl = document.querySelector("#bestScore");
const finalScoreEl = document.querySelector("#finalScore");
const startButton = document.querySelector("#startButton");
const retryButton = document.querySelector("#retryButton");
const backToMenuButton = document.querySelector("#backToMenuButton");
const difficultyButtons = [...document.querySelectorAll(".difficulty-card")];
const controlButtons = [...document.querySelectorAll(".control-button")];

const gridSize = 24;
const tileCount = canvas.width / gridSize;
const center = Math.floor(tileCount / 2);
const countdownSteps = ["Ready", "Steady", "Go!"];

const difficulties = {
  easy: {
    label: "Простой",
    speed: 145,
    wrap: true,
    obstacleCount: 0,
  },
  normal: {
    label: "Средний",
    speed: 105,
    wrap: false,
    obstacleCount: 0,
  },
  hard: {
    label: "Сложный",
    speed: 76,
    wrap: false,
    obstacleCount: 12,
  },
};

let selectedDifficulty = "easy";
let snake;
let food;
let obstacles;
let direction;
let nextDirection;
let score;
let gameState = "menu";
let gameTimer = null;

function setupGame() {
  snake = [
    { x: center, y: center },
    { x: center - 1, y: center },
    { x: center - 2, y: center },
  ];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  obstacles = createObstacles(difficulties[selectedDifficulty].obstacleCount);
  food = placeFood();
  updateScore();
  draw();
}

function createObstacles(count) {
  const blocked = new Set(snake.map(toKey));
  const result = [];

  while (result.length < count) {
    const tile = randomTile();
    const nearStart = Math.abs(tile.x - center) <= 3 && Math.abs(tile.y - center) <= 3;

    if (nearStart || blocked.has(toKey(tile))) {
      continue;
    }

    blocked.add(toKey(tile));
    result.push(tile);
  }

  return result;
}

function placeFood() {
  const blocked = new Set([...snake.map(toKey), ...obstacles.map(toKey)]);
  let tile = randomTile();

  while (blocked.has(toKey(tile))) {
    tile = randomTile();
  }

  return tile;
}

function randomTile() {
  return {
    x: Math.floor(Math.random() * tileCount),
    y: Math.floor(Math.random() * tileCount),
  };
}

function toKey(tile) {
  return `${tile.x},${tile.y}`;
}

function showOnly(screen) {
  [menuScreen, countdownScreen, gameOverScreen].forEach((overlay) => {
    overlay.classList.toggle("is-visible", overlay === screen);
  });
}

function updateScore() {
  const best = getBestScore();
  scoreEl.textContent = score;
  bestScoreEl.textContent = Math.max(best, score);
}

function getBestScore() {
  try {
    return Number(localStorage.getItem(`snake-best-${selectedDifficulty}`)) || 0;
  } catch {
    return 0;
  }
}

function setBestScore(value) {
  try {
    localStorage.setItem(`snake-best-${selectedDifficulty}`, String(value));
  } catch {
    // Some in-app/mobile browsers can block storage; the game should still run.
  }
}

function startCountdown() {
  clearInterval(gameTimer);
  setupGame();
  gameState = "countdown";
  showOnly(countdownScreen);

  let index = 0;
  countdownText.textContent = countdownSteps[index];
  restartCountdownAnimation();

  const countdownTimer = setInterval(() => {
    index += 1;

    if (index >= countdownSteps.length) {
      clearInterval(countdownTimer);
      startPlaying();
      return;
    }

    countdownText.textContent = countdownSteps[index];
    restartCountdownAnimation();
  }, 760);
}

function restartCountdownAnimation() {
  countdownText.style.animation = "none";
  countdownText.offsetHeight;
  countdownText.style.animation = "";
}

function startPlaying() {
  gameState = "playing";
  showOnly(null);
  gameTimer = setInterval(tick, difficulties[selectedDifficulty].speed);
}

function tick() {
  direction = nextDirection;

  const head = { ...snake[0] };
  head.x += direction.x;
  head.y += direction.y;

  if (difficulties[selectedDifficulty].wrap) {
    head.x = (head.x + tileCount) % tileCount;
    head.y = (head.y + tileCount) % tileCount;
  }

  const willEat = head.x === food.x && head.y === food.y;

  if (isOutOfBounds(head) || hitsSelf(head, willEat) || hitsObstacle(head)) {
    finishGame();
    return;
  }

  snake.unshift(head);

  if (willEat) {
    score += selectedDifficulty === "hard" ? 15 : selectedDifficulty === "normal" ? 12 : 10;
    food = placeFood();
    updateScore();
  } else {
    snake.pop();
  }

  draw();
}

function isOutOfBounds(tile) {
  return tile.x < 0 || tile.x >= tileCount || tile.y < 0 || tile.y >= tileCount;
}

function hitsSelf(head, willEat) {
  const body = willEat ? snake : snake.slice(0, -1);
  return body.some((part) => part.x === head.x && part.y === head.y);
}

function hitsObstacle(head) {
  return obstacles.some((tile) => tile.x === head.x && tile.y === head.y);
}

function finishGame() {
  clearInterval(gameTimer);
  gameState = "gameover";

  const best = getBestScore();
  if (score > best) {
    setBestScore(score);
  }

  finalScoreEl.textContent = score;
  updateScore();
  showOnly(gameOverScreen);
}

function draw() {
  drawBoard();
  drawObstacles();
  drawFood();
  drawSnake();
}

function drawBoard() {
  ctx.fillStyle = "#11131e";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i <= tileCount; i += 1) {
    const line = i * gridSize;
    ctx.strokeStyle = i % 5 === 0 ? "rgba(82, 215, 255, 0.14)" : "rgba(255, 255, 255, 0.035)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(line, 0);
    ctx.lineTo(line, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, line);
    ctx.lineTo(canvas.width, line);
    ctx.stroke();
  }
}

function drawSnake() {
  snake.forEach((part, index) => {
    const inset = index === 0 ? 2 : 4;
    const x = part.x * gridSize + inset;
    const y = part.y * gridSize + inset;
    const size = gridSize - inset * 2;

    ctx.fillStyle = index === 0 ? "#72f28b" : index % 2 === 0 ? "#2ddf78" : "#19b966";
    ctx.fillRect(x, y, size, size);

    if (index === 0) {
      drawSnakeEyes(part);
    }
  });
}

function drawSnakeEyes(head) {
  const baseX = head.x * gridSize;
  const baseY = head.y * gridSize;
  const eyeSize = 4;
  const forwardX = direction.x * 3;
  const forwardY = direction.y * 3;

  const eyePositions = direction.x !== 0
    ? [
        { x: baseX + 10 + forwardX, y: baseY + 7 },
        { x: baseX + 10 + forwardX, y: baseY + 15 },
      ]
    : [
        { x: baseX + 7, y: baseY + 10 + forwardY },
        { x: baseX + 15, y: baseY + 10 + forwardY },
      ];

  ctx.fillStyle = "#101119";
  eyePositions.forEach((eye) => ctx.fillRect(eye.x, eye.y, eyeSize, eyeSize));
}

function drawFood() {
  const x = food.x * gridSize;
  const y = food.y * gridSize;

  ctx.fillStyle = "#ffd45e";
  ctx.fillRect(x + 5, y + 5, gridSize - 10, gridSize - 10);
  ctx.fillStyle = "#ff5d9e";
  ctx.fillRect(x + 9, y + 2, 6, 6);
}

function drawObstacles() {
  obstacles.forEach((tile) => {
    const x = tile.x * gridSize;
    const y = tile.y * gridSize;

    ctx.fillStyle = "#ff5866";
    ctx.fillRect(x + 3, y + 3, gridSize - 6, gridSize - 6);
    ctx.fillStyle = "rgba(16, 17, 25, 0.45)";
    ctx.fillRect(x + 7, y + 7, gridSize - 14, gridSize - 14);
  });
}

function setDirection(newDirection) {
  if (gameState !== "playing" && gameState !== "countdown") {
    return;
  }

  const vectors = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };

  const candidate = vectors[newDirection];
  const reversing = candidate.x + direction.x === 0 && candidate.y + direction.y === 0;

  if (!reversing) {
    nextDirection = candidate;
  }
}

function selectDifficulty(value) {
  selectedDifficulty = value;
  difficultyButtons.forEach((button) => {
    const isSelected = button.dataset.difficulty === value;
    button.classList.toggle("is-selected", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });
  updateScore();
}

difficultyButtons.forEach((button) => {
  button.addEventListener("click", () => selectDifficulty(button.dataset.difficulty));
});

startButton.addEventListener("click", startCountdown);
retryButton.addEventListener("click", startCountdown);
backToMenuButton.addEventListener("click", () => {
  clearInterval(gameTimer);
  gameState = "menu";
  showOnly(menuScreen);
  setupGame();
});

controlButtons.forEach((button) => {
  button.addEventListener("click", () => setDirection(button.dataset.direction));
});

document.addEventListener("keydown", (event) => {
  const keyMap = {
    ArrowUp: "up",
    KeyW: "up",
    ArrowDown: "down",
    KeyS: "down",
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
  };

  if (keyMap[event.code]) {
    event.preventDefault();
    setDirection(keyMap[event.code]);
  }

  if (event.code === "Space") {
    event.preventDefault();
    if (gameState === "menu" || gameState === "gameover") {
      startCountdown();
    }
  }
});

setupGame();
