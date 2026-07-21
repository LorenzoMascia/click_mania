const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const MODES = {
  classic: { label: 'Classic', time: 60, endless: false },
  sprint: { label: 'Sprint', time: 30, endless: false },
  marathon: { label: 'Marathon', time: 120, endless: false },
  endless: { label: 'Endless', time: 60, endless: true }
};

const DIFFICULTY = {
  easy: { shrink: .025, powerup: .2 },
  normal: { shrink: .045, powerup: .15 },
  hard: { shrink: .065, powerup: .1 },
  extreme: { shrink: .085, powerup: .07 }
};

class Settings {
  constructor() {
    this.sound = localStorage.getItem('soundEnabled') !== 'false';
    this.vibration = localStorage.getItem('vibrationEnabled') !== 'false';
    this.difficulty = localStorage.getItem('difficulty') || 'normal';
    this.mode = localStorage.getItem('gameMode') || 'classic';
    this.playerName = localStorage.getItem('clickManiaPlayerName') || 'Player';
  }

  set(key, value) {
    this[key] = value;
    const storageKey = {
      sound: 'soundEnabled',
      vibration: 'vibrationEnabled',
      mode: 'gameMode',
      playerName: 'clickManiaPlayerName'
    }[key] || key;
    localStorage.setItem(storageKey, value);
    this.sync();
  }

  sync() {
    const sound = $('#soundToggle');
    const vibration = $('#vibrationToggle');
    if (sound) {
      sound.textContent = this.sound ? 'ON' : 'OFF';
      sound.classList.toggle('off', !this.sound);
      sound.setAttribute('aria-checked', String(this.sound));
    }
    if (vibration) {
      vibration.textContent = this.vibration ? 'ON' : 'OFF';
      vibration.classList.toggle('off', !this.vibration);
      vibration.setAttribute('aria-checked', String(this.vibration));
    }
    if ($('#difficultySelect')) $('#difficultySelect').value = this.difficulty;
    if ($('#gameModeSelect')) $('#gameModeSelect').value = this.mode;
    if ($('#playerNameInput')) $('#playerNameInput').value = this.playerName;
  }
}

class SoundEngine {
  constructor(settings) {
    this.settings = settings;
    this.context = null;
  }

  tone(frequency = 700, duration = .08, endFrequency = 260) {
    if (!this.settings.sound) return;
    try {
      if (!this.context) {
        this.context = new (window.AudioContext || window.webkitAudioContext)();
      }
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.connect(gain);
      gain.connect(this.context.destination);
      oscillator.frequency.setValueAtTime(frequency, this.context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, this.context.currentTime + duration);
      gain.gain.setValueAtTime(.16, this.context.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, this.context.currentTime + duration);
      oscillator.start();
      oscillator.stop(this.context.currentTime + duration);
    } catch {}
  }
}

class ClickManiaGame {
  constructor(manager) {
    this.manager = manager;
    this.settings = manager.settings;
    this.mode = MODES[this.settings.mode];
    this.score = 0;
    this.level = 1;
    this.combo = 0;
    this.bestCombo = 0;
    this.hits = 0;
    this.misses = 0;
    this.hitsInLevel = 0;
    this.targetScale = 1;
    this.timeLeft = this.mode.time;
    this.active = true;
    this.paused = false;
    this.timer = null;
    this.target = $('#targetButton');
    this.onTarget = event => {
      event.stopPropagation();
      if (this.active && !this.paused) this.hit(event);
    };
    this.onArena = event => {
      if (this.active && !this.paused && event.target === $('#gameScreen')) this.miss();
    };
    this.onPowerup = event => {
      const powerup = event.target.closest('.powerup');
      if (powerup && this.active && !this.paused) {
        event.stopPropagation();
        this.collectPowerup(powerup);
      }
    };
    this.start();
  }

  start() {
    $('#hudMode').textContent = `${this.mode.label.toUpperCase()} RUN`;
    $('#timerSuffix').textContent = this.mode.endless ? '' : 's';
    this.target.hidden = false;
    this.target.addEventListener('pointerdown', this.onTarget);
    $('#gameScreen').addEventListener('pointerdown', this.onArena);
    document.addEventListener('pointerdown', this.onPowerup);
    this.moveTarget();
    this.render();
    this.timer = window.setInterval(() => this.tick(), 1000);
  }

  hit(event) {
    this.hits += 1;
    this.hitsInLevel += 1;
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.score += this.multiplier;

    const rect = this.target.getBoundingClientRect();
    this.effects(rect.left + rect.width / 2, rect.top + rect.height / 2);
    this.manager.sound.tone(760 + Math.min(this.combo, 10) * 24);
    this.vibrate(35);

    if (this.combo % 5 === 0) {
      this.showMessage(`x${this.multiplier} COMBO`);
      this.manager.sound.tone(1100, .12, 500);
    }
    if (this.hitsInLevel >= 10) this.levelUp();
    if (Math.random() < DIFFICULTY[this.settings.difficulty].powerup) this.spawnPowerup();

    this.moveTarget();
    this.render();
  }

  get multiplier() {
    return Math.min(10, 1 + Math.floor(this.combo / 5));
  }

  miss() {
    this.misses += 1;
    this.combo = 0;
    this.render();
  }

  levelUp() {
    this.level += 1;
    this.hitsInLevel = 0;
    this.targetScale = Math.max(.48, this.targetScale - DIFFICULTY[this.settings.difficulty].shrink);
    if (!this.mode.endless) this.timeLeft += Math.max(2, 7 - this.level);
    this.showMessage(`LEVEL ${this.level}`);
    this.manager.sound.tone(1250, .18, 620);
    this.vibrate([50, 45, 80]);
  }

  tick() {
    if (!this.active || this.paused || this.mode.endless) return;
    this.timeLeft -= 1;
    this.render();
    if (this.timeLeft <= 0) this.finish();
  }

  render() {
    $('#score').textContent = String(this.score);
    $('#level').textContent = String(this.level);
    $('#timer').textContent = this.mode.endless ? '∞' : String(Math.max(0, this.timeLeft));
    const step = this.combo % 5;
    $('#comboLabel').textContent = `COMBO ${step}/5`;
    $('#comboProgress').style.width = `${step * 20}%`;
    $('#multiplierValue').textContent = String(this.multiplier);
    $('#multiplier').classList.toggle('active', this.multiplier > 1);
    $('.timer-display').classList.toggle('danger', !this.mode.endless && this.timeLeft <= 10);
  }

  moveTarget() {
    const size = 112 * this.targetScale;
    const margin = 14;
    const hudHeight = window.innerWidth < 600 ? 105 : 125;
    const footerSpace = 78;
    const maxX = Math.max(margin, window.innerWidth - size - margin);
    const maxY = Math.max(hudHeight, window.innerHeight - size - footerSpace);
    this.target.style.width = `${size}px`;
    this.target.style.height = `${size}px`;
    this.target.style.left = `${margin + Math.random() * (maxX - margin)}px`;
    this.target.style.top = `${hudHeight + Math.random() * (maxY - hudHeight)}px`;
  }

  effects(x, y) {
    const ring = document.createElement('i');
    ring.className = 'explosion';
    ring.style.left = `${x - 60}px`;
    ring.style.top = `${y - 60}px`;
    document.body.append(ring);
    setTimeout(() => ring.remove(), 520);

    for (let index = 0; index < 10; index += 1) {
      const particle = document.createElement('i');
      const angle = Math.PI * 2 * index / 10;
      const distance = 55 + Math.random() * 55;
      particle.className = 'particle';
      particle.style.left = `${x}px`;
      particle.style.top = `${y}px`;
      particle.style.background = index % 2 ? '#c8ff3d' : '#66e7ff';
      particle.style.setProperty('--x', `${Math.cos(angle) * distance}px`);
      particle.style.setProperty('--y', `${Math.sin(angle) * distance}px`);
      document.body.append(particle);
      setTimeout(() => particle.remove(), 700);
    }
  }

  showMessage(text) {
    const message = document.createElement('div');
    message.className = 'combo-pop';
    message.textContent = text;
    document.body.append(message);
    setTimeout(() => message.remove(), 850);
  }

  spawnPowerup() {
    if ($$('.powerup').length >= 2) return;
    const types = [
      { icon: '⚡', label: 'Extra time', effect: 'time' },
      { icon: '◆', label: '50 points', effect: 'score' },
      { icon: '✦', label: 'Combo boost', effect: 'combo' }
    ];
    const type = types[Math.floor(Math.random() * types.length)];
    const powerup = document.createElement('button');
    powerup.type = 'button';
    powerup.className = `powerup powerup-${type.effect}`;
    powerup.textContent = '';
    powerup.dataset.effect = type.effect;
    powerup.setAttribute('aria-label', type.label);
    powerup.style.left = `${20 + Math.random() * Math.max(20, window.innerWidth - 94)}px`;
    powerup.style.top = `${130 + Math.random() * Math.max(20, window.innerHeight - 250)}px`;
    document.body.append(powerup);
    setTimeout(() => powerup.remove(), 4500);
  }

  collectPowerup(powerup) {
    if (powerup.dataset.effect === 'time') this.timeLeft += 10;
    if (powerup.dataset.effect === 'score') this.score += 50;
    if (powerup.dataset.effect === 'combo') this.combo += 5;
    const rect = powerup.getBoundingClientRect();
    this.effects(rect.left + rect.width / 2, rect.top + rect.height / 2);
    powerup.remove();
    this.manager.sound.tone(1450, .15, 700);
    this.render();
  }

  pause() {
    if (!this.active) return;
    this.paused = true;
    $('#pauseMenu').classList.remove('hidden');
  }

  resume() {
    this.paused = false;
    $('#pauseMenu').classList.add('hidden');
  }

  finish() {
    if (!this.active) return;
    this.active = false;
    clearInterval(this.timer);
    this.target.hidden = true;
    const attempts = this.hits + this.misses;
    this.manager.gameOver({
      score: this.score,
      level: this.level,
      accuracy: attempts ? Math.round(this.hits / attempts * 100) : 0,
      bestCombo: this.bestCombo
    });
  }

  vibrate(pattern) {
    if (this.settings.vibration && navigator.vibrate) navigator.vibrate(pattern);
  }

  cleanup() {
    this.active = false;
    clearInterval(this.timer);
    this.target.removeEventListener('pointerdown', this.onTarget);
    $('#gameScreen').removeEventListener('pointerdown', this.onArena);
    document.removeEventListener('pointerdown', this.onPowerup);
    $$('.powerup, .particle, .explosion, .combo-pop').forEach(element => element.remove());
    this.target.hidden = true;
  }
}

class GameManager {
  constructor() {
    this.settings = new Settings();
    this.sound = new SoundEngine(this.settings);
    this.game = null;
    this.duel = null;
    this.pendingScore = null;
    this.rank = Number(localStorage.getItem('clickManiaPlayerPoints')) || 1000;
  }

  init() {
    ['menuStars', 'settingsStars', 'leaderboardStars', 'instructionsStars', 'gameStars', 'multiplayerStars'].forEach(id => this.createStars(id));
    this.bind();
    this.settings.sync();
    this.updateHome();
    this.updateLeaderboard();
    $('#targetButton').hidden = true;
  }

  bind() {
    $('#startGameBtn').addEventListener('click', () => this.startGame());
    $('#instructionsPlayBtn').addEventListener('click', () => this.startGame());
    $('#multiPlayerBtn').addEventListener('click', () => this.startDuel());
    $('#settingsBtn').addEventListener('click', () => this.show('settingsMenu'));
    $('#instructionsBtn').addEventListener('click', () => this.show('instructions'));
    $('#localLeaderboardBtn').addEventListener('click', () => this.show('globalLeaderboardScreen'));
    $$('.back-btn').forEach(button => button.addEventListener('click', () => this.showMenu()));
    $('#clearScoresBtn').addEventListener('click', () => this.clearScores());

    $('#soundToggle').addEventListener('click', () => this.settings.set('sound', !this.settings.sound));
    $('#vibrationToggle').addEventListener('click', () => this.settings.set('vibration', !this.settings.vibration));
    $('#difficultySelect').addEventListener('change', event => this.settings.set('difficulty', event.target.value));
    $('#gameModeSelect').addEventListener('change', event => {
      this.settings.set('mode', event.target.value);
      this.updateHome();
    });
    $('#saveNameBtn').addEventListener('click', () => this.saveProfile());
    $('#playerNameInput').addEventListener('keydown', event => {
      if (event.key === 'Enter') this.saveProfile();
    });

    $('.pause-btn').addEventListener('click', () => this.game?.pause());
    $('.resume-btn').addEventListener('click', () => this.game?.resume());
    $('.restart-btn').addEventListener('click', () => this.startGame());
    $('.play-again-btn').addEventListener('click', () => this.startGame());
    $('#saveScoreBtn').addEventListener('click', () => this.saveScore());
    $('#playerName').addEventListener('keydown', event => {
      if (event.key === 'Enter') this.saveScore();
    });

    $('#cancelMatchmakingBtn').addEventListener('click', () => this.showMenu());
    $('#backToMenuBtn').addEventListener('click', () => this.showMenu());
    $('#playAgainBtn').addEventListener('click', () => this.startDuel());
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && this.game?.active) {
        this.game.paused ? this.game.resume() : this.game.pause();
      }
    });
    window.addEventListener('resize', () => {
      if (this.game?.active && !this.game.paused) this.game.moveTarget();
      if (this.duel?.active) this.duel.positionTargets();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.game?.active && !this.game.paused) this.game.pause();
    });
  }

  createStars(id) {
    const container = document.getElementById(id);
    if (!container) return;
    const amount = window.innerWidth < 600 ? 35 : 65;
    const fragment = document.createDocumentFragment();
    for (let index = 0; index < amount; index += 1) {
      const star = document.createElement('i');
      star.className = 'star';
      star.style.left = `${Math.random() * 100}%`;
      star.style.top = `${Math.random() * 100}%`;
      star.style.opacity = String(.18 + Math.random() * .65);
      star.style.animationDelay = `${Math.random() * 3}s`;
      fragment.append(star);
    }
    container.replaceChildren(fragment);
  }

  show(id) {
    $$('.screen').forEach(screen => screen.classList.add('hidden'));
    document.getElementById(id).classList.remove('hidden');
  }

  showMenu() {
    this.game?.cleanup();
    this.game = null;
    this.duel?.cleanup();
    this.duel = null;
    $$('.overlay-menu').forEach(overlay => overlay.classList.add('hidden'));
    this.updateHome();
    this.show('mainMenu');
  }

  startGame() {
    this.game?.cleanup();
    this.duel?.cleanup();
    $$('.overlay-menu').forEach(overlay => overlay.classList.add('hidden'));
    this.show('gameScreen');
    this.game = new ClickManiaGame(this);
  }

  gameOver(stats) {
    this.pendingScore = stats;
    const labels = [
      ['SCORE', stats.score],
      ['LEVEL', stats.level],
      ['ACCURACY', `${stats.accuracy}%`],
      ['BEST COMBO', stats.bestCombo]
    ];
    const container = $('#finalStats');
    container.replaceChildren(...labels.map(([label, value]) => {
      const item = document.createElement('div');
      item.className = 'stat-item';
      const name = document.createElement('span');
      const result = document.createElement('span');
      result.className = 'stat-value';
      name.textContent = label;
      result.textContent = String(value);
      item.append(name, result);
      return item;
    }));
    $('#playerName').value = this.settings.playerName;
    $('#nameInput').classList.remove('hidden-score');
    $('#gameOverScreen').classList.remove('hidden');
    setTimeout(() => $('#playerName').focus(), 80);
  }

  saveProfile() {
    const name = $('#playerNameInput').value.trim().slice(0, 12) || 'Player';
    this.settings.set('playerName', name);
    const toast = $('#settingsToast');
    toast.textContent = 'Profile saved';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 1800);
  }

  scores() {
    try {
      const scores = JSON.parse(localStorage.getItem('clickManiaScores') || '[]');
      return Array.isArray(scores) ? scores : [];
    } catch {
      return [];
    }
  }

  saveScore() {
    if (!this.pendingScore) return;
    const name = $('#playerName').value.trim().slice(0, 12) || this.settings.playerName;
    this.settings.set('playerName', name);
    const score = { ...this.pendingScore, name, date: new Date().toISOString() };
    const scores = [...this.scores(), score].sort((a, b) => b.score - a.score).slice(0, 10);
    localStorage.setItem('clickManiaScores', JSON.stringify(scores));
    this.pendingScore = null;
    $('#nameInput').classList.add('hidden-score');
    this.updateLeaderboard();
    this.updateHome();
  }

  updateLeaderboard() {
    const container = $('#globalLeaderboardList');
    const scores = this.scores();
    if (!scores.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      const title = document.createElement('strong');
      title.textContent = 'No records. Yet.';
      empty.append(title, document.createTextNode('Complete a run to enter the Hall of Fame.'));
      container.replaceChildren(empty);
      return;
    }
    container.replaceChildren(...scores.map((score, index) => {
      const row = document.createElement('div');
      row.className = 'leaderboard-entry';
      const values = [`#${index + 1}`, score.name || 'Player', score.score, score.level];
      const classes = ['leaderboard-rank', 'leaderboard-name', 'leaderboard-score', 'leaderboard-level'];
      values.forEach((value, valueIndex) => {
        const cell = document.createElement('div');
        cell.className = classes[valueIndex];
        cell.textContent = valueIndex === 3 ? `L${value}` : String(value);
        row.append(cell);
      });
      return row;
    }));
  }

  clearScores() {
    if (!this.scores().length) return;
    if (window.confirm('Are you sure you want to clear the local Hall of Fame?')) {
      localStorage.removeItem('clickManiaScores');
      this.updateLeaderboard();
      this.updateHome();
    }
  }

  updateHome() {
    const scores = this.scores();
    $('#homeBestScore').textContent = String(scores[0]?.score || 0);
    $('#homeRank').textContent = String(this.rank);
    $('#homeMode').textContent = MODES[this.settings.mode].label.toUpperCase();
  }

  updateRank(change) {
    this.rank = Math.max(0, this.rank + change);
    localStorage.setItem('clickManiaPlayerPoints', String(this.rank));
    this.updateHome();
  }

  startDuel() {
    this.game?.cleanup();
    this.duel?.cleanup();
    $$('.overlay-menu').forEach(overlay => overlay.classList.add('hidden'));
    this.show('multiplayerScreen');
    this.duel = new DuelGame(this);
    this.duel.matchmake();
  }
}

class DuelGame {
  constructor(manager) {
    this.manager = manager;
    this.active = false;
    this.cancelled = false;
    this.playerScore = 0;
    this.botScore = 0;
    this.time = 30;
    this.timers = new Set();
    this.botTimer = null;
    this.gameTimer = null;
    this.playerTarget = $('#player1Target');
    this.botTarget = $('#player2Target');
    this.onHit = event => {
      event.stopPropagation();
      if (this.active) this.playerHit();
    };
    this.playerTarget.addEventListener('pointerdown', this.onHit);
  }

  later(callback, delay) {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      if (!this.cancelled) callback();
    }, delay);
    this.timers.add(timer);
    return timer;
  }

  matchmake() {
    this.cancelled = false;
    $('#matchmakingScreen').classList.remove('hidden');
    $('#multiplayerGameScreen').classList.add('hidden');
    $('#matchResultScreen').classList.add('hidden');
    $('#player2Name').textContent = 'SCANNING…';
    $('#player2Loading').textContent = 'CONNECTING';
    $('#playerDisplayName').textContent = this.manager.settings.playerName.toUpperCase();
    $('#playerPoints').textContent = String(this.manager.rank);
    this.later(() => {
      const names = ['NOVA', 'VIPER', 'GLITCH', 'PULSE', 'ZERO', 'KRAKEN', 'PIXEL', 'BLITZ'];
      this.botName = `${names[Math.floor(Math.random() * names.length)]}-${Math.floor(10 + Math.random() * 89)}`;
      $('#player2Name').textContent = this.botName;
      $('#player2NameDisplay').textContent = this.botName;
      $('#player2Loading').textContent = 'OPPONENT FOUND';
      this.later(() => this.countdown(), 700);
    }, 1200 + Math.random() * 900);
  }

  countdown() {
    $('#matchmakingScreen').classList.add('hidden');
    const overlay = $('#countdownScreen');
    const number = $('#countdownNumber');
    overlay.classList.remove('hidden');
    let count = 3;
    const step = () => {
      number.textContent = count > 0 ? String(count) : 'GO';
      number.style.animation = 'none';
      void number.offsetWidth;
      number.style.animation = '';
      this.manager.sound.tone(count > 0 ? 480 + count * 80 : 950, .1, 320);
      if (count === 0) {
        this.later(() => {
          overlay.classList.add('hidden');
          this.start();
        }, 650);
        return;
      }
      count -= 1;
      this.later(step, 720);
    };
    step();
  }

  start() {
    this.active = true;
    this.playerScore = 0;
    this.botScore = 0;
    this.time = 30;
    $('#multiplayerGameScreen').classList.remove('hidden');
    $('#player1Waiting').classList.add('hidden');
    this.playerTarget.classList.remove('hidden');
    this.botTarget.classList.remove('hidden');
    this.render();
    this.positionTargets();

    const botDelay = Math.max(420, 740 - Math.floor(Math.random() * 150));
    this.botTimer = setInterval(() => this.botHit(), botDelay);
    this.gameTimer = setInterval(() => {
      this.time -= 1;
      this.render();
      if (this.time <= 0) this.finish();
    }, 1000);
  }

  render() {
    $('#player1ScoreValue').textContent = String(this.playerScore);
    $('#player2ScoreValue').textContent = String(this.botScore);
    $('#multiplayerTimer').textContent = String(Math.max(0, this.time));
  }

  playerHit() {
    this.playerScore += 1;
    const rect = this.playerTarget.getBoundingClientRect();
    this.spark(rect.left + rect.width / 2, rect.top + rect.height / 2);
    this.manager.sound.tone(780, .07, 360);
    this.position(this.playerTarget, $('#player1GameArea'));
    this.render();
  }

  botHit() {
    if (!this.active) return;
    this.botScore += 1;
    this.position(this.botTarget, $('#player2GameArea'));
    this.render();
  }

  positionTargets() {
    this.position(this.playerTarget, $('#player1GameArea'));
    this.position(this.botTarget, $('#player2GameArea'));
  }

  position(target, area) {
    const rect = area.getBoundingClientRect();
    const size = target.offsetWidth || 88;
    const padding = 14;
    const topSpace = 65;
    const maxX = Math.max(padding, rect.width - size - padding);
    const maxY = Math.max(topSpace, rect.height - size - padding);
    target.style.left = `${padding + Math.random() * (maxX - padding)}px`;
    target.style.top = `${topSpace + Math.random() * (maxY - topSpace)}px`;
  }

  spark(x, y) {
    const ring = document.createElement('i');
    ring.className = 'explosion';
    ring.style.left = `${x - 60}px`;
    ring.style.top = `${y - 60}px`;
    document.body.append(ring);
    setTimeout(() => ring.remove(), 520);
  }

  finish() {
    if (!this.active) return;
    this.active = false;
    clearInterval(this.botTimer);
    clearInterval(this.gameTimer);
    this.playerTarget.classList.add('hidden');
    this.botTarget.classList.add('hidden');

    let change = 0;
    let title = 'Draw';
    let resultClass = 'draw';
    if (this.playerScore > this.botScore) {
      change = 25;
      title = 'Victory';
      resultClass = 'win';
    } else if (this.playerScore < this.botScore) {
      change = -15;
      title = 'Defeat';
      resultClass = 'lose';
    }
    this.manager.updateRank(change);
    const resultTitle = $('#resultTitle');
    resultTitle.textContent = title;
    resultTitle.className = `result-title ${resultClass}`;
    const points = $('#pointsChange');
    points.textContent = `${change > 0 ? '+' : ''}${change} rank`;
    points.className = `points-change ${change > 0 ? 'positive' : change < 0 ? 'negative' : ''}`;

    const results = $('#resultStats');
    results.replaceChildren(
      this.resultRow('YOU', this.playerScore),
      this.resultRow(this.botName || 'BOT', this.botScore)
    );
    $('#matchResultScreen').classList.remove('hidden');
    this.manager.sound.tone(change > 0 ? 1200 : 280, .25, change > 0 ? 600 : 120);
  }

  resultRow(name, score) {
    const row = document.createElement('div');
    row.className = 'stat-item';
    const label = document.createElement('span');
    const value = document.createElement('span');
    value.className = 'stat-value';
    label.textContent = name;
    value.textContent = String(score);
    row.append(label, value);
    return row;
  }

  cleanup() {
    this.cancelled = true;
    this.active = false;
    this.timers.forEach(timer => clearTimeout(timer));
    this.timers.clear();
    clearInterval(this.botTimer);
    clearInterval(this.gameTimer);
    this.playerTarget.removeEventListener('pointerdown', this.onHit);
    this.playerTarget.classList.add('hidden');
    this.botTarget.classList.add('hidden');
    $$('.particle, .explosion').forEach(element => element.remove());
  }
}

const manager = new GameManager();
window.addEventListener('DOMContentLoaded', () => manager.init());
