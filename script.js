// Settings Manager
class Settings {
    constructor() {
        this.soundEnabled = localStorage.getItem('soundEnabled') !== 'false';
        this.vibrationEnabled = localStorage.getItem('vibrationEnabled') !== 'false';
        this.difficulty = localStorage.getItem('difficulty') || 'normal';
        this.gameMode = localStorage.getItem('gameMode') || 'classic';
    }

    toggleSound() {
        this.soundEnabled = !this.soundEnabled;
        localStorage.setItem('soundEnabled', this.soundEnabled);
        this.updateUI();
    }

    toggleVibration() {
        this.vibrationEnabled = !this.vibrationEnabled;
        localStorage.setItem('vibrationEnabled', this.vibrationEnabled);
        this.updateUI();
    }

    changeDifficulty(difficulty) {
        this.difficulty = difficulty;
        localStorage.setItem('difficulty', difficulty);
    }

    changeGameMode(gameMode) {
        this.gameMode = gameMode;
        localStorage.setItem('gameMode', gameMode);
    }

    updateUI() {
        const soundToggle = document.getElementById('soundToggle');
        const vibrationToggle = document.getElementById('vibrationToggle');
        const difficultySelect = document.getElementById('difficultySelect');
        const gameModeSelect = document.getElementById('gameModeSelect');

        if (soundToggle) {
            soundToggle.textContent = this.soundEnabled ? 'ON' : 'OFF';
            soundToggle.className = this.soundEnabled ? 'toggle-btn' : 'toggle-btn off';
        }

        if (vibrationToggle) {
            vibrationToggle.textContent = this.vibrationEnabled ? 'ON' : 'OFF';
            vibrationToggle.className = this.vibrationEnabled ? 'toggle-btn' : 'toggle-btn off';
        }

        if (difficultySelect) difficultySelect.value = this.difficulty;
        if (gameModeSelect) gameModeSelect.value = this.gameMode;
    }

    getDifficultyModifier() {
        const modifiers = {
            easy: { sizeReduction: 0.02, timeBonus: 1.5, spawnRate: 0.2 },
            normal: { sizeReduction: 0.05, timeBonus: 1, spawnRate: 0.15 },
            hard: { sizeReduction: 0.08, timeBonus: 0.8, spawnRate: 0.1 },
            extreme: { sizeReduction: 0.12, timeBonus: 0.6, spawnRate: 0.05 }
        };
        return modifiers[this.difficulty];
    }

    getGameModeSettings() {
        const modes = {
            classic: { initialTime: 60, endless: false },
            sprint: { initialTime: 30, endless: false },
            marathon: { initialTime: 120, endless: false },
            endless: { initialTime: 60, endless: true }
        };
        return modes[this.gameMode];
    }
}

// Game Class
class ClickManiaGame {
    constructor() {
        this.score = 0;
        this.level = 1;
        this.gameActive = true;
        this.paused = false;
        this.combo = 0;
        this.bestCombo = 0;
        this.multiplier = 1;
        this.clicksInLevel = 0;
        this.targetSize = 1;
        this.totalClicks = 0;
        this.missedClicks = 0;
        this.settings = GameManager.settings;
        const modeSettings = this.settings.getGameModeSettings();
        this.timeLeft = modeSettings.initialTime;
        this.endlessMode = modeSettings.endless;

        this.elements = {
            score: document.getElementById('score'),
            level: document.getElementById('level'),
            timer: document.getElementById('timer'),
            targetButton: document.getElementById('targetButton'),
            multiplier: document.getElementById('multiplier'),
            multiplierValue: document.getElementById('multiplierValue')
        };

        this.init();
    }

    init() {
        this.elements.targetButton.style.display = 'block';
        this.positionTarget();
        this.startTimer();
        this.bindEvents();
        this.updateDisplay();
    }

    bindEvents() {
        this.targetClickHandler = (e) => {
            if (this.gameActive && !this.paused) this.handleClick(e);
        };
        this.targetTouchHandler = (e) => {
            e.preventDefault();
            if (this.gameActive && !this.paused) this.handleClick(e);
        };
        this.elements.targetButton.addEventListener('click', this.targetClickHandler);
        this.elements.targetButton.addEventListener('touchstart', this.targetTouchHandler);

        this.missClickHandler = (e) => {
            if (this.gameActive && !this.paused && !e.target.closest('.target-button, .powerup, .pause-btn, .game-ui')) {
                this.handleMiss();
            }
        };
        document.addEventListener('click', this.missClickHandler);

        this.powerupClickHandler = (e) => {
            if (e.target.classList.contains('powerup')) this.collectPowerup(e.target);
        };
        this.powerupTouchHandler = (e) => {
            if (e.target.classList.contains('powerup')) {
                e.preventDefault();
                this.collectPowerup(e.target);
            }
        };
        document.addEventListener('click', this.powerupClickHandler);
        document.addEventListener('touchstart', this.powerupTouchHandler);
    }

    handleClick(e) {
        this.totalClicks++;
        this.score += this.multiplier;
        this.combo++;
        this.clicksInLevel++;

        if (this.combo > this.bestCombo) this.bestCombo = this.combo;

        let x, y;
        if (e.type === 'touchstart') {
            const touch = e.touches[0] || e.changedTouches[0];
            x = touch.clientX;
            y = touch.clientY;
        } else {
            const rect = e.target.getBoundingClientRect();
            x = rect.left + rect.width / 2;
            y = rect.top + rect.height / 2;
        }

        this.createExplosion(x, y);
        this.createParticles(x, y);

        if (this.combo >= 5) {
            this.showCombo();
            this.multiplier = Math.min(this.multiplier + 1, 10);
            this.updateMultiplierDisplay();
        }

        if (this.clicksInLevel >= 10) this.levelUp();

        const difficultyMod = this.settings.getDifficultyModifier();
        if (Math.random() < difficultyMod.spawnRate) this.spawnPowerup();

        this.positionTarget();
        this.updateDisplay();
        this.playClickSound();
        this.vibrate(50);
    }

    handleMiss() {
        this.missedClicks++;
        this.combo = 0;
        this.multiplier = Math.max(1, this.multiplier - 1);
        this.updateMultiplierDisplay();
    }

    createExplosion(x, y) {
        const explosion = document.createElement('div');
        explosion.className = 'explosion';
        explosion.style.left = (x - 100) + 'px';
        explosion.style.top = (y - 100) + 'px';
        document.body.appendChild(explosion);
        setTimeout(() => explosion.remove(), 800);
    }

    createParticles(x, y) {
        for (let i = 0; i < 15; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.position = 'absolute';
            particle.style.left = x + 'px';
            particle.style.top = y + 'px';
            particle.style.width = '6px';
            particle.style.height = '6px';
            particle.style.background = ['#ff6b6b', '#ffd700', '#00ffff', '#ff8e53'][Math.floor(Math.random() * 4)];
            particle.style.borderRadius = '50%';
            particle.style.zIndex = '999';

            const angle = (Math.PI * 2 * i) / 15;
            const velocity = 100 + Math.random() * 100;
            const vx = Math.cos(angle) * velocity;
            const vy = Math.sin(angle) * velocity;

            particle.style.animation = `particleMove 1s ease-out forwards`;
            particle.style.setProperty('--vx', vx + 'px');
            particle.style.setProperty('--vy', vy + 'px');

            document.body.appendChild(particle);
            setTimeout(() => particle.remove(), 1000);
        }

        if (!document.getElementById('particleStyle')) {
            const style = document.createElement('style');
            style.id = 'particleStyle';
            style.textContent = `
                @keyframes particleMove {
                    0% { transform: translate(0, 0) scale(1); opacity: 1; }
                    100% { transform: translate(var(--vx), var(--vy)) scale(0); opacity: 0; }
                }
            `;
            document.head.appendChild(style);
        }
    }

    showCombo() {
        const comboEl = document.createElement('div');
        comboEl.className = 'combo-display';
        comboEl.textContent = `${this.combo}x COMBO!`;
        document.body.appendChild(comboEl);
        setTimeout(() => comboEl.remove(), 1000);
    }

    levelUp() {
        this.level++;
        this.clicksInLevel = 0;
        const difficultyMod = this.settings.getDifficultyModifier();
        this.targetSize = Math.max(0.3, this.targetSize - difficultyMod.sizeReduction);

        if (!this.endlessMode) this.timeLeft += Math.floor(10 * difficultyMod.timeBonus);

        const levelUpEl = document.createElement('div');
        levelUpEl.className = 'combo-display';
        levelUpEl.textContent = `🎉 LEVEL ${this.level}! 🎉`;
        levelUpEl.style.color = '#00ffff';
        levelUpEl.style.textShadow = '0 0 30px #00ffff';
        document.body.appendChild(levelUpEl);
        setTimeout(() => levelUpEl.remove(), 1500);
        this.vibrate(200);
    }

    spawnPowerup() {
        const powerup = document.createElement('div');
        powerup.className = 'powerup';
        powerup.textContent = ['⚡', '🔥', '💎', '⭐'][Math.floor(Math.random() * 4)];
        powerup.style.left = Math.random() * (window.innerWidth - 60) + 'px';
        powerup.style.top = Math.random() * (window.innerHeight - 200) + 100 + 'px';
        document.body.appendChild(powerup);
        setTimeout(() => {
            if (powerup.parentNode) powerup.remove();
        }, 5000);
    }

    collectPowerup(powerup) {
        const effect = powerup.textContent;
        switch(effect) {
            case '⚡': this.timeLeft += 15; break;
            case '🔥': this.multiplier += 2; break;
            case '💎': this.score += 50; break;
            case '⭐': this.combo += 5; break;
        }
        this.createExplosion(powerup.offsetLeft + 30, powerup.offsetTop + 30);
        powerup.remove();
        this.updateMultiplierDisplay();
        this.updateDisplay();
        this.vibrate(100);
    }

    updateMultiplierDisplay() {
        if (this.multiplier > 1) {
            this.elements.multiplier.style.display = 'block';
            this.elements.multiplierValue.textContent = this.multiplier;
        } else {
            this.elements.multiplier.style.display = 'none';
        }
    }

    positionTarget() {
        const maxX = window.innerWidth - 200;
        const maxY = window.innerHeight - 200;
        const minY = 150;
        this.elements.targetButton.style.left = Math.random() * maxX + 'px';
        this.elements.targetButton.style.top = (Math.random() * (maxY - minY) + minY) + 'px';
        this.elements.targetButton.style.transform = `scale(${this.targetSize})`;
    }

    updateDisplay() {
        this.elements.score.textContent = this.score;
        this.elements.level.textContent = this.level;
        this.elements.timer.textContent = this.endlessMode ? '∞' : this.timeLeft;
    }

    startTimer() {
        this.timer = setInterval(() => {
            if (this.paused) return;
            if (!this.endlessMode) {
                this.timeLeft--;
                this.updateDisplay();
                if (this.timeLeft <= 10) {
                    this.elements.timer.style.color = '#ff0000';
                    this.elements.timer.style.animation = 'pulse 0.5s ease-in-out infinite';
                }
                if (this.timeLeft <= 0) {
                    this.gameOver();
                    return;
                }
            }

            if (!this.endlessMode && this.timeLeft % 5 === 0 && this.multiplier > 1) {
                this.multiplier = Math.max(1, this.multiplier - 1);
                this.combo = 0;
                this.updateMultiplierDisplay();
            }
        }, 1000);
    }

    pause() {
        this.paused = true;
    }

    resume() {
        this.paused = false;
    }

    gameOver() {
        this.gameActive = false;
        if (this.timer) clearInterval(this.timer);
        this.elements.targetButton.style.display = 'none';

        const accuracy = this.totalClicks > 0 ? Math.round((this.totalClicks / (this.totalClicks + this.missedClicks)) * 100) : 0;
        const finalStats = {
            score: this.score,
            level: this.level,
            totalClicks: this.totalClicks,
            accuracy: accuracy,
            bestCombo: this.bestCombo
        };

        GameManager.gameOver(finalStats);
    }

    playClickSound() {
        if (!this.settings.soundEnabled) return;
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(200, audioContext.currentTime + 0.1);
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.1);
        } catch (e) {}
    }

    vibrate(duration) {
        if (this.settings.vibrationEnabled && 'vibrate' in navigator) {
            navigator.vibrate(duration);
        }
    }

    cleanup() {
        if (this.timer) clearInterval(this.timer);
        if (this.targetClickHandler) {
            this.elements.targetButton.removeEventListener('click', this.targetClickHandler);
        }
        if (this.targetTouchHandler) {
            this.elements.targetButton.removeEventListener('touchstart', this.targetTouchHandler);
        }
        if (this.missClickHandler) {
            document.removeEventListener('click', this.missClickHandler);
        }
        if (this.powerupClickHandler) {
            document.removeEventListener('click', this.powerupClickHandler);
        }
        if (this.powerupTouchHandler) {
            document.removeEventListener('touchstart', this.powerupTouchHandler);
        }
        document.querySelectorAll('.powerup, .particle, .explosion, .combo-display').forEach(el => el.remove());
    }
}

// Initialize the game when page loads
window.addEventListener('load', () => {
    GameManager.init();
});

// GameManager - Handles screen transitions and overall game state
class GameManager {
    static currentScreen = 'mainMenu';
    static game = null;
    static settings = new Settings();

    static init() {
        this.createStarsForScreen('menuStars');
        this.createStarsForScreen('settingsStars');
        this.createStarsForScreen('leaderboardStars');
        this.createStarsForScreen('instructionsStars');
        this.createStarsForScreen('gameStars');
        this.updateLeaderboard();
        this.addEventListeners();
    }

    static createStarsForScreen(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;
        for (let i = 0; i < 100; i++) {
            const star = document.createElement('div');
            star.className = 'star';
            star.style.left = Math.random() * 100 + '%';
            star.style.top = Math.random() * 100 + '%';
            star.style.width = Math.random() * 3 + 2 + 'px';
            star.style.height = star.style.width;
            star.style.animationDelay = Math.random() * 2 + 's';
            container.appendChild(star);
        }
    }

    static showScreen(screenId) {
        document.querySelectorAll('.menu-screen, #gameScreen').forEach(screen => {
            screen.classList.add('hidden');
        });
        document.getElementById(screenId).classList.remove('hidden');
        this.currentScreen = screenId;
    }

    static showMainMenu() {
        this.showScreen('mainMenu');
        if (this.game) {
            this.game.cleanup();
            this.game = null;
        }
    }

    static showSettings() {
        this.showScreen('settingsMenu');
        this.settings.updateUI();
    }

    static showLeaderboard() {
        this.showScreen('leaderboard');
        this.updateLeaderboard();
    }

    static showInstructions() {
        this.showScreen('instructions');
    }

    static startGame() {
        this.showScreen('gameScreen');
        this.game = new ClickManiaGame();
    }

    static pauseGame() {
        if (this.game && this.game.gameActive) {
            this.game.pause();
            document.getElementById('pauseMenu').classList.remove('hidden');
        }
    }

    static resumeGame() {
        document.getElementById('pauseMenu').classList.add('hidden');
        if (this.game) {
            this.game.resume();
        }
    }

    static restartGame() {
        document.getElementById('pauseMenu').classList.add('hidden');
        document.getElementById('gameOverScreen').classList.add('hidden');
        if (this.game) {
            this.game.cleanup();
        }
        this.startGame();
    }

    static exitToMenu() {
        document.getElementById('pauseMenu').classList.add('hidden');
        this.showMainMenu();
    }

    static gameOver(finalStats) {
        const gameOverScreen = document.getElementById('gameOverScreen');
        const finalStatsEl = document.getElementById('finalStats');
        const nameInput = document.getElementById('nameInput');

        finalStatsEl.innerHTML = `
            <div class="stat-item">
                <span>Final Score:</span>
                <span class="stat-value">${finalStats.score}</span>
            </div>
            <div class="stat-item">
                <span>Level Reached:</span>
                <span class="stat-value">${finalStats.level}</span>
            </div>
            <div class="stat-item">
                <span>Total Clicks:</span>
                <span class="stat-value">${finalStats.totalClicks}</span>
            </div>
            <div class="stat-item">
                <span>Accuracy:</span>
                <span class="stat-value">${finalStats.accuracy}%</span>
            </div>
            <div class="stat-item">
                <span>Best Combo:</span>
                <span class="stat-value">${finalStats.bestCombo}x</span>
            </div>
        `;

        // Check if score qualifies for leaderboard
        if (this.isHighScore(finalStats.score)) {
            nameInput.style.display = 'block';
            document.getElementById('playerName').focus();
        }

        gameOverScreen.classList.remove('hidden');
    }

    static isHighScore(score) {
        const scores = JSON.parse(localStorage.getItem('clickManiaScores') || '[]');
        return scores.length < 10 || score > scores[scores.length - 1].score;
    }

    static saveScore() {
        const name = document.getElementById('playerName').value.trim() || 'Anonymous';
        const score = this.game.score;
        const level = this.game.level;
        let scores = JSON.parse(localStorage.getItem('clickManiaScores') || '[]');
        scores.push({ name, score, level, date: new Date().toLocaleDateString() });
        scores.sort((a, b) => b.score - a.score);
        scores = scores.slice(0, 10); // Keep top 10
        localStorage.setItem('clickManiaScores', JSON.stringify(scores));
        document.getElementById('nameInput').style.display = 'none';
        this.updateLeaderboard();
    }

    static updateLeaderboard() {
        const leaderboardList = document.getElementById('globalLeaderboardList');
        const scores = JSON.parse(localStorage.getItem('clickManiaScores') || '[]');
        if (scores.length === 0) {
            leaderboardList.innerHTML = '<div style="text-align:center;color:#666;padding:40px;">No scores yet!<br>Play a game to set a record!</div>';
            return;
        }
        leaderboardList.innerHTML = scores.map((score, index) => `
            <div class="leaderboard-entry">
                <div class="leaderboard-rank">#${index + 1}</div>
                <div class="leaderboard-name">${score.name}</div>
                <div class="leaderboard-score">${score.score}</div>
            </div>
        `).join('');
    }

    static clearLeaderboard() {
        if (confirm('Are you sure you want to clear all scores?')) {
            localStorage.removeItem('clickManiaScores');
            this.updateLeaderboard();
        }
    }

    static addEventListeners() {
        // Main menu buttons
        const mainMenuButtons = document.querySelectorAll('#mainMenu .menu-btn');
        mainMenuButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                const text = e.target.textContent;
                if (text.includes('START')) {
                    this.startGame();
                } else if (text.includes('SETTINGS')) {
                    this.showSettings();
                } else if (text.includes('LEADERBOARD')) {
                    this.showLeaderboard();
                } else if (text.includes('HOW')) {
                    this.showInstructions();
                }
            });
        });

        // Settings menu
        const settingsBackBtn = document.querySelector('#settingsMenu .menu-btn');
        if (settingsBackBtn) {
            settingsBackBtn.addEventListener('click', () => this.showMainMenu());
        }

        // Settings controls
        const soundToggle = document.getElementById('soundToggle');
        if (soundToggle) {
            soundToggle.addEventListener('click', () => this.settings.toggleSound());
        }

        const vibrationToggle = document.getElementById('vibrationToggle');
        if (vibrationToggle) {
            vibrationToggle.addEventListener('click', () => this.settings.toggleVibration());
        }

        const difficultySelect = document.getElementById('difficultySelect');
        if (difficultySelect) {
            difficultySelect.addEventListener('change', (e) => this.settings.changeDifficulty(e.target.value));
        }

        const gameModeSelect = document.getElementById('gameModeSelect');
        if (gameModeSelect) {
            gameModeSelect.addEventListener('change', (e) => this.settings.changeGameMode(e.target.value));
        }

        // Leaderboard buttons
        const leaderboardClearBtn = document.querySelector('#leaderboard .secondary');
        if (leaderboardClearBtn) {
            leaderboardClearBtn.addEventListener('click', () => this.clearLeaderboard());
        }

        const leaderboardBackBtn = document.querySelector('#leaderboard .menu-btn:not(.secondary)');
        if (leaderboardBackBtn) {
            leaderboardBackBtn.addEventListener('click', () => this.showMainMenu());
        }

        // Instructions back button
        const instructionsBackBtn = document.querySelector('#instructions .menu-btn');
        if (instructionsBackBtn) {
            instructionsBackBtn.addEventListener('click', () => this.showMainMenu());
        }

        // Game controls
        const pauseBtn = document.querySelector('.pause-btn');
        if (pauseBtn) {
            pauseBtn.addEventListener('click', () => this.pauseGame());
        }

        // Pause menu buttons
        const pauseMenuButtons = document.querySelectorAll('#pauseMenu .menu-btn');
        pauseMenuButtons.forEach((button, index) => {
            button.addEventListener('click', () => {
                if (index === 0) { // Resume
                    this.resumeGame();
                } else if (index === 1) { // Restart
                    this.restartGame();
                } else if (index === 2) { // Main Menu
                    this.exitToMenu();
                }
            });
        });

        // Game over buttons
        const gameOverButtons = document.querySelectorAll('#gameOverScreen .menu-btn');
        gameOverButtons.forEach((button, index) => {
            button.addEventListener('click', () => {
                if (index === 0) { // Play Again
                    this.restartGame();
                } else if (index === 1) { // Main Menu
                    this.showMainMenu();
                }
            });
        });

        // Save score button
        const saveScoreBtn = document.querySelector('#nameInput button');
        if (saveScoreBtn) {
            saveScoreBtn.addEventListener('click', () => this.saveScore());
        }

        // Handle Enter key in name input
        const playerNameInput = document.getElementById('playerName');
        if (playerNameInput) {
            playerNameInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.saveScore();
                }
            });
        }
    }
}



// Prevent zooming on mobile devices
document.addEventListener('touchmove', function(e) {
    if (e.scale !== 1) e.preventDefault();
}, { passive: false });

// Handle visibility change (pause when tab is not active)
document.addEventListener('visibilitychange', function() {
    if (GameManager.game && GameManager.game.gameActive && document.hidden) {
        GameManager.pauseGame();
    }
});

// Game state management
        class GameState {
            constructor() {
                this.playerName = localStorage.getItem('clickManiaPlayerName') || 'Player';
                this.playerPoints = parseInt(localStorage.getItem('clickManiaPlayerPoints')) || 1000;
                this.isMultiplayer = false;
                this.currentScreen = 'mainMenu';
                this.multiplayerGame = null;
            }

            savePlayerData() {
                localStorage.setItem('clickManiaPlayerName', this.playerName);
                localStorage.setItem('clickManiaPlayerPoints', this.playerPoints.toString());
            }

            updatePoints(change) {
                this.playerPoints = Math.max(0, this.playerPoints + change);
                this.savePlayerData();
            }
        }

        // Multiplayer game simulation
        class MultiplayerGame {
            constructor(gameState) {
                this.gameState = gameState;
                this.player1Score = 0;
                this.player2Score = 0;
                this.gameTime = 30;
                this.gameActive = false;
                this.gameTimer = null;
                this.player2Bot = new OpponentBot();
                
                this.elements = {
                    player1Target: document.getElementById('player1Target'),
                    player1ScoreValue: document.getElementById('player1ScoreValue'),
                    player2ScoreValue: document.getElementById('player2ScoreValue'),
                    gameTimer: document.getElementById('gameTimer')
                };

                this.bindEvents();
            }

            bindEvents() {
                this.elements.player1Target.addEventListener('click', () => {
                    if (this.gameActive) {
                        this.handlePlayer1Click();
                    }
                });
            }

            async startMatchmaking() {
                // Simulate finding opponent
                await this.simulateMatchmaking();
                this.startCountdown();
            }

            async simulateMatchmaking() {
                return new Promise((resolve) => {
                    // Simulate different connection times
                    const connectionTime = 2000 + Math.random() * 3000;
                    
                    setTimeout(() => {
                        // Hide loading, show opponent found
                        document.getElementById('player2Loading').classList.add('hidden');
                        document.getElementById('player2Name').textContent = this.generateOpponentName();
                        resolve();
                    }, connectionTime);
                });
            }

            generateOpponentName() {
                const names = ['ProClicker', 'SpeedDemon', 'ClickMaster', 'Lightning', 'Tornado', 'Blaze', 'Storm', 'Viper', 'Phoenix', 'Cyber'];
                const numbers = Math.floor(Math.random() * 9999);
                return names[Math.floor(Math.random() * names.length)] + numbers;
            }

            startCountdown() {
                const countdownScreen = document.getElementById('countdownScreen');
                const countdownNumber = document.getElementById('countdownNumber');
                
                countdownScreen.classList.remove('hidden');
                
                let count = 3;
                const countdownInterval = setInterval(() => {
                    if (count > 0) {
                        countdownNumber.textContent = count;
                        countdownNumber.className = 'countdown-number';
                        this.playCountdownSound(count);
                        count--;
                    } else {
                        countdownNumber.textContent = 'GO!';
                        countdownNumber.className = 'countdown-number go';
                        this.playCountdownSound(0);
                        
                        setTimeout(() => {
                            countdownScreen.classList.add('hidden');
                            this.startGame();
                        }, 1000);
                        
                        clearInterval(countdownInterval);
                    }
                }, 1000);
            }

            startGame() {
                this.gameActive = true;
                
                // Show game UI
                document.getElementById('player1UI').classList.remove('hidden');
                document.getElementById('player2UI').classList.remove('hidden');
                document.getElementById('player1Waiting').classList.add('hidden');
                
                // Show targets
                this.elements.player1Target.classList.remove('hidden');
                document.getElementById('player2Target').classList.remove('hidden');
                
                // Position targets
                this.positionPlayer1Target();
                this.positionPlayer2Target();
                
                // Start opponent bot
                this.player2Bot.start(this);
                
                // Start game timer
                this.startGameTimer();
            }

            startGameTimer() {
                this.gameTimer = setInterval(() => {
                    this.gameTime--;
                    this.elements.gameTimer.textContent = this.gameTime;
                    
                    if (this.gameTime <= 0) {
                        this.endGame();
                    }
                }, 1000);
            }

            handlePlayer1Click() {
                this.player1Score++;
                this.elements.player1ScoreValue.textContent = this.player1Score;
                this.positionPlayer1Target();
                this.createClickEffect(this.elements.player1Target);
                this.playClickSound();
            }

            positionPlayer1Target() {
                const gameArea = document.getElementById('player1GameArea');
                const rect = gameArea.getBoundingClientRect();
                const maxX = rect.width - 150;
                const maxY = rect.height - 150;
                const minY = 80;
                
                this.elements.player1Target.style.left = Math.random() * maxX + 'px';
                this.elements.player1Target.style.top = (Math.random() * (maxY - minY) + minY) + 'px';
            }

            positionPlayer2Target() {
                const gameArea = document.getElementById('player2GameArea');
                const rect = gameArea.getBoundingClientRect();
                const maxX = rect.width - 150;
                const maxY = rect.height - 150;
                const minY = 80;
                
                const target = document.getElementById('player2Target');
                target.style.left = Math.random() * maxX + 'px';
                target.style.top = (Math.random() * (maxY - minY) + minY) + 'px';
            }

            updatePlayer2Score(score) {
                this.player2Score = score;
                this.elements.player2ScoreValue.textContent = score;
            }

            createClickEffect(target) {
                const rect = target.getBoundingClientRect();
                const x = rect.left + rect.width / 2;
                const y = rect.top + rect.height / 2;
                
                // Create explosion effect
                const explosion = document.createElement('div');
                explosion.style.position = 'fixed';
                explosion.style.left = (x - 50) + 'px';
                explosion.style.top = (y - 50) + 'px';
                explosion.style.width = '100px';
                explosion.style.height = '100px';
                explosion.style.borderRadius = '50%';
                explosion.style.background = 'radial-gradient(circle, rgba(255,107,107,0.8) 0%, rgba(255,142,83,0.6) 30%, transparent 70%)';
                explosion.style.animation = 'explode 0.6s ease-out forwards';
                explosion.style.pointerEvents = 'none';
                explosion.style.zIndex = '999';
                
                document.body.appendChild(explosion);
                setTimeout(() => explosion.remove(), 600);
            }

            endGame() {
                this.gameActive = false;
                if (this.gameTimer) {
                    clearInterval(this.gameTimer);
                }
                
                this.player2Bot.stop();
                
                // Hide game elements
                this.elements.player1Target.classList.add('hidden');
                document.getElementById('player2Target').classList.add('hidden');
                
                // Determine winner and show results
                this.showResults();
            }

            showResults() {
                const resultScreen = document.getElementById('matchResultScreen');
                const resultTitle = document.getElementById('resultTitle');
                const resultStats = document.getElementById('resultStats');
                const pointsChangeEl = document.getElementById('pointsChange');

                let outcome = '';
                let pointsChange = 0;

                if (this.player1Score > this.player2Score) {
                    outcome = 'win';
                    pointsChange = +25;
                    resultTitle.textContent = '🏆 VICTORY! 🏆';
                    resultTitle.className = 'result-title win';
                    pointsChangeEl.className = 'points-change positive';
                    pointsChangeEl.textContent = `+${pointsChange} Points!`;
                } else if (this.player1Score < this.player2Score) {
                    outcome = 'lose';
                    pointsChange = -15;
                    resultTitle.textContent = '💥 DEFEAT 💥';
                    resultTitle.className = 'result-title lose';
                    pointsChangeEl.className = 'points-change negative';
                    pointsChangeEl.textContent = `${pointsChange} Points`;
                } else {
                    outcome = 'draw';
                    pointsChange = 0;
                    resultTitle.textContent = '🤝 DRAW 🤝';
                    resultTitle.className = 'result-title draw';
                    pointsChangeEl.className = 'points-change';
                    pointsChangeEl.textContent = `0 Points`;
                }

                resultStats.innerHTML = `
                    <div class="stat-item">
                        <span>You:</span>
                        <span class="stat-value">${this.player1Score}</span>
                    </div>
                    <div class="stat-item">
                        <span>Opponent:</span>
                        <span class="stat-value">${this.player2Score}</span>
                    </div>
                `;

                this.gameState.updatePoints(pointsChange);
                resultScreen.classList.remove('hidden');
            }

            playClickSound() {
                try {
                    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                    const oscillator = audioContext.createOscillator();
                    const gainNode = audioContext.createGain();
                    oscillator.connect(gainNode);
                    gainNode.connect(audioContext.destination);
                    oscillator.frequency.setValueAtTime(600, audioContext.currentTime);
                    oscillator.frequency.exponentialRampToValueAtTime(300, audioContext.currentTime + 0.1);
                    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
                    oscillator.start(audioContext.currentTime);
                    oscillator.stop(audioContext.currentTime + 0.1);
                } catch (e) {}
            }

            playCountdownSound(step) {
                // You can link real sound files or use oscillator tones here
                this.playClickSound();
            }
        }

        class OpponentBot {
            constructor() {
                this.interval = null;
                this.score = 0;
            }

            start(game) {
                this.interval = setInterval(() => {
                    if (!game.gameActive) return;
                    this.score++;
                    game.updatePlayer2Score(this.score);
                    game.positionPlayer2Target();
                }, 500 + Math.random() * 300); // simulate realistic clicking
            }

            stop() {
                if (this.interval) clearInterval(this.interval);
            }
        }

        const gameState = new GameState();

        // Event listeners
        document.getElementById('multiPlayerBtn').addEventListener('click', () => {
            gameState.isMultiplayer = true;
            document.getElementById('mainMenu').classList.add('hidden');
            document.getElementById('multiplayerScreen').classList.remove('hidden');
            gameState.multiplayerGame = new MultiplayerGame(gameState);
            gameState.multiplayerGame.startMatchmaking();
        });

        document.getElementById('backToMenuBtn').addEventListener('click', () => {
            document.getElementById('matchResultScreen').classList.add('hidden');
            document.getElementById('multiplayerScreen').classList.add('hidden');
            document.getElementById('mainMenu').classList.remove('hidden');
        });

        document.getElementById('playAgainBtn').addEventListener('click', () => {
            document.getElementById('matchResultScreen').classList.add('hidden');
            gameState.multiplayerGame = new MultiplayerGame(gameState);
            gameState.multiplayerGame.startMatchmaking();
        });

        document.getElementById('saveNameBtn').addEventListener('click', () => {
            const input = document.getElementById('playerNameInput');
            gameState.playerName = input.value.trim() || 'Player';
            gameState.savePlayerData();
            alert('Name saved!');
        });

        document.getElementById('globalLeaderboardBtn').addEventListener('click', () => {
            document.getElementById('mainMenu').classList.add('hidden');
            document.getElementById('globalLeaderboardScreen').classList.remove('hidden');
            // You can populate globalLeaderboardList here via Firebase or dummy data
        });

        document.getElementById('backFromLeaderboardBtn').addEventListener('click', () => {
            document.getElementById('globalLeaderboardScreen').classList.add('hidden');
            document.getElementById('mainMenu').classList.remove('hidden');
        });

        document.getElementById('instructionsBtn').addEventListener('click', () => {
            GameManager.showInstructions();
        });

        document.getElementById("backFromInstructionsBtn").addEventListener("click", () => {
            document.getElementById("instructions").classList.add("hidden");
            document.getElementById("mainMenu").classList.remove("hidden");
        });