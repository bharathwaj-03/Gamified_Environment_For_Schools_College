'use client';

import * as Phaser from "phaser";
import { LeaderboardService } from '@/services/LeaderboardService';

type MCQ = {
  question: string;
  choices: string[];
  correctAnswer: string;
};

type EnemyLabel = {
  enemy: Phaser.GameObjects.GameObject;
  label: HTMLDivElement;
};

declare module 'phaser' {
  interface Scene {
    enemyLabels: EnemyLabel[];
    gameScale: number;
    isMobile: boolean;
  }
}

export const createGameScene = (mcqs: MCQ[], gameScale: number, isMobile: boolean, gameType: string = 'space-shooter-quiz') => {
  let enemy: Phaser.Physics.Arcade.Group | null = null;
  let downArrowGroup: Phaser.Physics.Arcade.Group | null = null;
  let upBulletGroup: Phaser.Physics.Arcade.Group | null = null;
  let player: Phaser.Physics.Arcade.Sprite | null = null;
  let cursors: Phaser.Types.Input.Keyboard.CursorKeys | undefined;
  let score = 0;
  let scoreText: Phaser.GameObjects.Text | null = null;
  let lives = 5;
  let hearts: Phaser.GameObjects.Image[] = [];
  let gameOverModal: Phaser.GameObjects.GameObject[] = [];
  let isGameOver = false;
  let currentWave = 1;
  let arrowSpeed = 200 * gameScale;
  let enemySpeed = 100 * gameScale;
  let playerSpeed = 300 * gameScale;
  let upBulletSpeed = 400 * gameScale;
  let enemyShootTimer: Phaser.Time.TimerEvent | null = null;
  let music: Phaser.Sound.BaseSound | undefined;
  let currentQuestionIndex = 0;
  let isFirstGame = true;
  let isAdvancingQuestion = false;
  let isMovingLeft = false;
  let isMovingRight = false;

  function preload(this: Phaser.Scene) {
    this.load.image('background', '/assets/space-bg.jpg');
    this.load.image('incorrect', '/assets/character-o.png');
    this.load.image('correct', '/assets/character-g.png');
    this.load.image('heart', '/assets/heart.png');
    this.load.image('upBullet', '/assets/bullet-foam-tip.png');
    this.load.image('downArrow', '/assets/arrow_down.png');
    this.load.image('life_lost', '/assets/life_lost.png');
    this.load.image('fifty', '/assets/fifty.png');
    this.load.audio('background_music', '/assets/demon_slayer.mp3');
  }

  async function showGameEndModal(scene: Phaser.Scene) {
    const labelsContainer = document.getElementById('labels-container');
    if (labelsContainer) labelsContainer.style.display = 'none';
    const width = scene.sys.game.config.width as number;
    const height = scene.sys.game.config.height as number;
    const modalWidth = Math.min(450 * gameScale, width * 0.9);
    const modalHeight = Math.min(400 * gameScale, height * 0.8);
    const fontSize = Math.max(16, 32 * gameScale);
    const buttonFontSize = Math.max(14, 24 * gameScale);
    const overlay = scene.add.graphics().fillStyle(0x000000, 0.85).fillRect(0, 0, width, height).setDepth(2000);
    const modalBg = scene.add.graphics().fillStyle(0x1a1a1a, 1).lineStyle(3, 0x00ff00, 1).fillRoundedRect(width / 2 - modalWidth / 2, height / 2 - modalHeight / 2, modalWidth, modalHeight, 15).strokeRoundedRect(width / 2 - modalWidth / 2, height / 2 - modalHeight / 2, modalWidth, modalHeight, 15).setDepth(2001);
    const titleText = scene.add.text(width / 2, height / 2 - modalHeight * 0.35, '🎉 QUIZ COMPLETE!', { fontSize: `${fontSize}px`, color: '#00ff00', fontStyle: 'bold', fontFamily: 'Arial' }).setOrigin(0.5).setDepth(2002);
    const scoreDisplay = scene.add.text(width / 2, height / 2 - modalHeight * 0.15, `Final Score: ${score}`, { fontSize: `${fontSize * 0.9}px`, color: '#ffffff', fontFamily: 'Arial' }).setOrigin(0.5).setDepth(2002);
    const questionsText = scene.add.text(width / 2, height / 2 - modalHeight * 0.05, `Questions: ${mcqs.length}/${mcqs.length}`, { fontSize: `${fontSize * 0.7}px`, color: '#cccccc', fontFamily: 'Arial' }).setOrigin(0.5).setDepth(2002);
    const loadingText = scene.add.text(width / 2, height / 2 + modalHeight * 0.05, 'Submitting to leaderboard...', { fontSize: `${fontSize * 0.6}px`, color: '#ffaa00', fontFamily: 'Arial' }).setOrigin(0.5).setDepth(2002);
    const buttonY = height / 2 + modalHeight * 0.3;
    const buttonSpacing = 200 * gameScale;
    const playAgainBtn = scene.add.text(width / 2 - buttonSpacing / 2, buttonY, '🔁 Play Again', { fontSize: `${buttonFontSize}px`, color: '#00ff00', backgroundColor: '#2a2a2a', padding: { x: 20 * gameScale, y: 12 * gameScale }, fontFamily: 'Arial' }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(2002);
    const exitBtn = scene.add.text(width / 2 + buttonSpacing / 2, buttonY, '🚪 Exit Game', { fontSize: `${buttonFontSize}px`, color: '#ff6666', backgroundColor: '#2a2a2a', padding: { x: 20 * gameScale, y: 12 * gameScale }, fontFamily: 'Arial' }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(2002);
    playAgainBtn.on('pointerover', () => playAgainBtn.setBackgroundColor('#00ff00').setColor('#000000'));
    playAgainBtn.on('pointerout', () => playAgainBtn.setBackgroundColor('#2a2a2a').setColor('#00ff00'));
    playAgainBtn.on('pointerdown', () => resetGame(scene));
    exitBtn.on('pointerover', () => exitBtn.setBackgroundColor('#ff6666').setColor('#000000'));
    exitBtn.on('pointerout', () => exitBtn.setBackgroundColor('#2a2a2a').setColor('#ff6666'));
    exitBtn.on('pointerdown', () => { window.location.href = '/student/arcade'; });
    gameOverModal = [overlay, modalBg, titleText, scoreDisplay, questionsText, loadingText, playAgainBtn, exitBtn];
    try {
      const user = localStorage.getItem('user');
      if (!user) { loadingText.setText('⚠️ Not logged in - Score not saved'); loadingText.setColor('#ff6666'); return; }
      const response = await LeaderboardService.submitScore({ score: score, gameType: gameType, gameAttempts: mcqs.length, totalScore: score, date: new Date() });
      if (response.success && response.data) {
        loadingText.destroy();
        const infoContainer = scene.add.graphics().fillStyle(0x00ff00, 0.1).lineStyle(2, 0x00ff00, 0.5).fillRoundedRect(width / 2 - modalWidth * 0.4, height / 2 + modalHeight * 0.05, modalWidth * 0.8, modalHeight * 0.15, 10).strokeRoundedRect(width / 2 - modalWidth * 0.4, height / 2 + modalHeight * 0.05, modalWidth * 0.8, modalHeight * 0.15, 10).setDepth(2002);
        const positionText = scene.add.text(width / 2 - modalWidth * 0.25, height / 2 + modalHeight * 0.09, `Rank: #${response.data.position}`, { fontSize: `${fontSize * 0.65}px`, color: '#00ff00', fontStyle: 'bold', fontFamily: 'Arial' }).setOrigin(0, 0.5).setDepth(2003);
        const ecoPointsText = scene.add.text(width / 2 + modalWidth * 0.05, height / 2 + modalHeight * 0.09, `🌱 ${response.data.totalScore} Total Points`, { fontSize: `${fontSize * 0.65}px`, color: '#00ff00', fontFamily: 'Arial' }).setOrigin(0, 0.5).setDepth(2003);
        if (response.data.topThree) {
          const badgeText = scene.add.text(width / 2, height / 2 + modalHeight * 0.17, '🏆 TOP 3 PLAYER!', { fontSize: `${fontSize * 0.6}px`, color: '#ffd700', fontStyle: 'bold', backgroundColor: '#3a2a00', padding: { x: 15 * gameScale, y: 8 * gameScale }, fontFamily: 'Arial' }).setOrigin(0.5).setDepth(2003);
          gameOverModal.push(badgeText);
        }
        gameOverModal.push(infoContainer, positionText, ecoPointsText);
      } else { loadingText.setText('⚠️ Failed to submit score'); loadingText.setColor('#ff6666'); }
    } catch (error) { console.error('Error submitting score:', error); loadingText.setText('⚠️ Error submitting score'); loadingText.setColor('#ff6666'); }
  }

  async function showGameOverModal(scene: Phaser.Scene) {
    const labelsContainer = document.getElementById('labels-container');
    if (labelsContainer) labelsContainer.style.display = 'none';
    const width = scene.sys.game.config.width as number;
    const height = scene.sys.game.config.height as number;
    const modalWidth = Math.min(450 * gameScale, width * 0.9);
    const modalHeight = Math.min(450 * gameScale, height * 0.85);
    const fontSize = Math.max(18, 36 * gameScale);
    const buttonFontSize = Math.max(14, 24 * gameScale);
    const overlay = scene.add.graphics().fillStyle(0x000000, 0.85).fillRect(0, 0, width, height).setDepth(2000);
    const modalBg = scene.add.graphics().fillStyle(0x1a1a1a, 1).lineStyle(3, 0xff0000, 1).fillRoundedRect(width / 2 - modalWidth / 2, height / 2 - modalHeight / 2, modalWidth, modalHeight, 15).strokeRoundedRect(width / 2 - modalWidth / 2, height / 2 - modalHeight / 2, modalWidth, modalHeight, 15).setDepth(2001);
    const gameOverText = scene.add.text(width / 2, height / 2 - modalHeight * 0.35, '💀 GAME OVER', { fontSize: `${fontSize}px`, color: '#ff0000', fontFamily: 'Arial', fontStyle: 'bold' }).setOrigin(0.5).setDepth(2002);
    const scoreDisplay = scene.add.text(width / 2, height / 2 - modalHeight * 0.2, `Score: ${score}`, { fontSize: `${fontSize * 0.8}px`, color: '#fff', fontFamily: 'Arial' }).setOrigin(0.5).setDepth(2002);
    const questionsProgress = scene.add.text(width / 2, height / 2 - modalHeight * 0.1, `Questions: ${currentQuestionIndex}/${mcqs.length}`, { fontSize: `${fontSize * 0.6}px`, color: '#ccc', fontFamily: 'Arial' }).setOrigin(0.5).setDepth(2002);
    const loadingText = scene.add.text(width / 2, height / 2 - modalHeight * 0.0, 'Submitting to leaderboard...', { fontSize: `${fontSize * 0.5}px`, color: '#ffaa00', fontFamily: 'Arial' }).setOrigin(0.5).setDepth(2002);
    const buttonY = height / 2 + modalHeight * 0.32;
    const buttonSpacing = 200 * gameScale;
    const retryBtn = scene.add.text(width / 2 - buttonSpacing / 2, buttonY, '🔁 Play Again', { fontSize: `${buttonFontSize}px`, color: '#00ff00', backgroundColor: '#2a2a2a', padding: { x: 20 * gameScale, y: 12 * gameScale }, fontFamily: 'Arial' }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(2002);
    const exitBtn = scene.add.text(width / 2 + buttonSpacing / 2, buttonY, '🚪 Exit Game', { fontSize: `${buttonFontSize}px`, color: '#ff6666', backgroundColor: '#2a2a2a', padding: { x: 20 * gameScale, y: 12 * gameScale }, fontFamily: 'Arial' }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(2002);
    retryBtn.on('pointerover', () => retryBtn.setBackgroundColor('#00ff00').setColor('#000000'));
    retryBtn.on('pointerout', () => retryBtn.setBackgroundColor('#2a2a2a').setColor('#00ff00'));
    retryBtn.on('pointerdown', () => resetGame(scene));
    exitBtn.on('pointerover', () => exitBtn.setBackgroundColor('#ff6666').setColor('#000000'));
    exitBtn.on('pointerout', () => exitBtn.setBackgroundColor('#2a2a2a').setColor('#ff6666'));
    exitBtn.on('pointerdown', () => { window.location.href = '/student/arcade'; });
    gameOverModal = [overlay, modalBg, gameOverText, scoreDisplay, questionsProgress, loadingText, retryBtn, exitBtn];
    try {
      const user = localStorage.getItem('user');
      if (!user) { loadingText.setText('⚠️ Not logged in - Score not saved'); loadingText.setColor('#ff6666'); return; }
      console.log('Submitting GAME OVER score to leaderboard:', { score, gameType });
      const response = await LeaderboardService.submitScore({ score: score, gameType: gameType, gameAttempts: 1, totalScore: score,  date: new Date() });
      console.log('Leaderboard response:', response);
      if (response.success && response.data) {
        loadingText.destroy();
        const infoContainer = scene.add.graphics().fillStyle(0xff6666, 0.1).lineStyle(2, 0xff6666, 0.5).fillRoundedRect(width / 2 - modalWidth * 0.4, height / 2 + modalHeight * 0.05, modalWidth * 0.8, modalHeight * 0.15, 10).strokeRoundedRect(width / 2 - modalWidth * 0.4, height / 2 + modalHeight * 0.05, modalWidth * 0.8, modalHeight * 0.15, 10).setDepth(2002);
        const positionText = scene.add.text(width / 2 - modalWidth * 0.25, height / 2 + modalHeight * 0.09, `Rank: #${response.data.position}`, { fontSize: `${fontSize * 0.55}px`, color: '#ff9999', fontStyle: 'bold', fontFamily: 'Arial' }).setOrigin(0, 0.5).setDepth(2003);
        const ecoPointsText = scene.add.text(width / 2 + modalWidth * 0.05, height / 2 + modalHeight * 0.09, `🌱 ${response.data.totalScore} Total Points`, { fontSize: `${fontSize * 0.55}px`, color: '#ff9999', fontFamily: 'Arial' }).setOrigin(0, 0.5).setDepth(2003);
        gameOverModal.push(infoContainer, positionText, ecoPointsText);
      } else { loadingText.setText('⚠️ Failed to submit score'); loadingText.setColor('#ff6666'); }
    } catch (error) { console.error('Error submitting score:', error); loadingText.setText('⚠️ Error submitting score'); loadingText.setColor('#ff6666'); }
  }

  function resetGame(scene: Phaser.Scene) {
    const container = document.getElementById('labels-container');
    if (container) { container.style.display = 'block'; container.innerHTML = ''; }
    if (enemyShootTimer) enemyShootTimer.destroy();
    gameOverModal.forEach(element => element.destroy());
    score = 0; lives = 5; isGameOver = false; gameOverModal = []; hearts = []; currentWave = 1;
    arrowSpeed = 200 * gameScale; enemySpeed = 100 * gameScale; playerSpeed = 300 * gameScale; upBulletSpeed = 400 * gameScale;
    isAdvancingQuestion = false; isMovingLeft = false; isMovingRight = false;
    enemy = null; downArrowGroup = null; upBulletGroup = null; player = null; currentQuestionIndex = 0;
    updateQuestionCard(); scene.scene.restart();
  }

  function createEnemies(scene: Phaser.Scene) {
    if (currentQuestionIndex >= mcqs.length) { isGameOver = true; scene.physics.pause(); showGameEndModal(scene); return; }
    enemy = enemy ?? scene.physics.add.group();
    enemy.clear(true, true);
    const gameWidth = scene.sys.game.config.width as number;
    const spacing = gameWidth / 5;
    const startX = spacing / 2;
    for (let i = 0; i < 4; i++) {
      const enemySprite = enemy.create((startX+50) + i * spacing, 165 * gameScale, 'incorrect') as Phaser.Physics.Arcade.Sprite;
      enemySprite.setScale(gameScale*1.5);
      if (enemySprite.body) {
        (enemySprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
        const direction = i % 2 === 0 ? enemySpeed : -enemySpeed;
        enemySprite.setVelocity(direction, 80 * gameScale);
        enemySprite.setBounce(1); enemySprite.setCollideWorldBounds(false); enemySprite.clearTint();
      }
    }
    scene.enemyLabels = [];
    const container = document.getElementById('labels-container');
    if (container) container.innerHTML = '';
    const questionData = mcqs[currentQuestionIndex];
    const shuffledAnswers = Phaser.Utils.Array.Shuffle([...questionData.choices]);
    enemy.getChildren().forEach((enemySprite, index) => {
      const labelText = shuffledAnswers[index] || 'No Answer';
      const isCorrect = labelText === questionData.correctAnswer;
      enemySprite.setData('isCorrect', isCorrect);
      if (container) {
        const label = document.createElement('div');
        label.className = 'answer-label';
        label.textContent = labelText;
        container.appendChild(label);
        scene.enemyLabels.push({ enemy: enemySprite, label });
      }
    });
    updateQuestionCard();
  }

  function updateQuestionCard() {
    if (currentQuestionIndex >= mcqs.length) return;
    const questionData = mcqs[currentQuestionIndex];
    const card = document.getElementById('question-card');
    if (card) card.innerHTML = `<strong>Q${currentQuestionIndex + 1} of ${mcqs.length}:</strong> ${questionData.question}`;
  }

  function shoot() {
    if (isGameOver || !player || !upBulletGroup) return;
    const bullet = upBulletGroup.create(player.x, player.y - 20 * gameScale, 'upBullet') as Phaser.Physics.Arcade.Sprite;
    bullet.setScale(1.25 * gameScale);
    if(bullet.body) { (bullet.body as Phaser.Physics.Arcade.Body).setAllowGravity(false); bullet.setVelocityY(-upBulletSpeed); }
  }

  const touchControls = {
    moveLeft: () => { isMovingLeft = true; isMovingRight = false; },
    moveRight: () => { isMovingRight = true; isMovingLeft = false; },
    stopMoving: () => { isMovingLeft = false; isMovingRight = false; },
    shoot: shoot,
    startGame: (scene: Phaser.Scene) => {
      if (isFirstGame) { scene.physics.resume(); if (music) music.play(); if (enemyShootTimer) enemyShootTimer.paused = false; isFirstGame = false; }
    }
  };

  function create(this: Phaser.Scene) {
    this.gameScale = gameScale; this.isMobile = isMobile;
    const bg = this.add.image(0, 0, 'background').setOrigin(0, 0);
    bg.displayWidth = this.sys.game.config.width as number;
    bg.displayHeight = this.sys.game.config.height as number;
    createEnemies(this);
    downArrowGroup = this.physics.add.group();
    upBulletGroup = this.physics.add.group();
    const shootDelay = isMobile ? 4000 : 3500;
    enemyShootTimer = this.time.addEvent({
      delay: shootDelay, loop: true,
      callback: () => {
        if (isGameOver || !enemy || !downArrowGroup) return;
        const allEnemies = enemy.getChildren().filter(e => e.active);
        const shooterCount = isMobile ? 1 : 2;
        const shooters = Phaser.Utils.Array.Shuffle(allEnemies).slice(0, shooterCount);
        shooters.forEach(enemySpriteGO => {
          const sprite = enemySpriteGO as Phaser.Physics.Arcade.Sprite;
          const bullet = downArrowGroup!.create(sprite.x, sprite.y + 20 * gameScale, 'downArrow') as Phaser.Physics.Arcade.Sprite;
          bullet.setScale(1.25 * gameScale);
          if(bullet.body) { (bullet.body as Phaser.Physics.Arcade.Body).setAllowGravity(false); bullet.setVelocityY(arrowSpeed); }
        });
      },
    });
    const gameWidth = this.sys.game.config.width as number;
    const gameHeight = this.sys.game.config.height as number;
    player = this.physics.add.sprite(gameWidth / 2, gameHeight - 50 * gameScale, 'correct');
    player.setScale(gameScale*1.5);
    player.setCollideWorldBounds(true);
    if (player.body) (player.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    player.clearTint();
    cursors = this.input.keyboard?.createCursorKeys();
    this.input.keyboard?.on('keydown-SPACE', shoot);
    const loseLife = () => { if (lives > 0) { lives--; hearts[lives].setVisible(false); } };
    const checkGameOver = () => { if (lives <= 0 && !isGameOver) { isGameOver = true; this.physics.pause(); if (player) player.setTint(0xff0000); showGameOverModal(this); } };
    const showLifeLostIcon = (x: number, y: number) => { const icon = this.add.image(x, y, 'life_lost').setScale(0.2 * gameScale).setDepth(300); this.time.delayedCall(300, () => icon.destroy()); };
    const checkEnemyRespawn = () => {
      if (isGameOver || isAdvancingQuestion || !enemy) return;
      const incorrectEnemiesRemaining = enemy.getChildren().filter(e => e.getData('isCorrect') === false).length;
      if (incorrectEnemiesRemaining === 0 && lives > 0) {
        isAdvancingQuestion = true; currentWave++; currentQuestionIndex++;
        if (currentQuestionIndex >= mcqs.length) { isGameOver = true; this.physics.pause(); showGameEndModal(this); return; }
        arrowSpeed += 20 * gameScale; enemySpeed += 10 * gameScale; playerSpeed += 5 * gameScale; upBulletSpeed += 10 * gameScale;
        this.time.delayedCall(1250, () => { createEnemies(this); isAdvancingQuestion = false; });
      }
    };
    if (upBulletGroup && enemy) {
      this.physics.add.overlap(upBulletGroup, enemy, (bulletGO, enemyGO) => {
        const bullet = bulletGO as Phaser.Physics.Arcade.Sprite;
        const enemySprite = enemyGO as Phaser.Physics.Arcade.Sprite;
        if (!bullet.active || !enemySprite.active || !bullet.body || !enemySprite.body) return;
        bullet.body.enable = false; enemySprite.body.enable = false;
        const isCorrect = enemySprite.getData('isCorrect') as boolean;
        let fiftyIcon: Phaser.GameObjects.Image | null = null;
        if (!isCorrect) fiftyIcon = this.add.image(enemySprite.x, enemySprite.y, 'fifty').setScale(0.125 * gameScale);
        this.time.delayedCall(250, () => {
          if (fiftyIcon) fiftyIcon.destroy();
          bullet.destroy();
          const labelInfo = this.enemyLabels.find(item => item.enemy === enemySprite);
          if (labelInfo) { labelInfo.label.remove(); this.enemyLabels = this.enemyLabels.filter(item => item.enemy !== enemySprite); }
          enemySprite.destroy();
          if (isCorrect) { loseLife(); showLifeLostIcon(enemySprite.x, enemySprite.y); checkGameOver(); }
          else { score += 50; if (scoreText) scoreText.setText('Score: ' + score); checkEnemyRespawn(); }
        });
      }, undefined, this);
    }
    if (player && downArrowGroup) {
      this.physics.add.overlap(player, downArrowGroup, (playerGO, arrowGO) => {
        const playerSprite = playerGO as Phaser.Physics.Arcade.Sprite;
        arrowGO.destroy(); showLifeLostIcon(playerSprite.x, playerSprite.y); loseLife(); checkGameOver();
      });
    }
    const fontSize = Math.max(14, 28 * gameScale);
    scoreText = this.add.text(20 * gameScale, 40 * gameScale, 'Score: 0', { fontSize: `${fontSize}px`, color: '#fff' });
    const heartScale = Math.max(0.03, 0.05 * gameScale);
    const heartSpacing = Math.max(25, 40 * gameScale);
    for (let i = 0; i < 5; i++) hearts.push(this.add.image(30 * gameScale + i * heartSpacing, 90 * gameScale, 'heart').setScale(heartScale));
    if (isFirstGame) { this.physics.pause(); if (enemyShootTimer) enemyShootTimer.paused = true; }
  }

  function update(this: Phaser.Scene) {
    if (!player || !cursors || isGameOver) { if(player) player.setVelocityX(0); return; }
    player.setVelocityX(0);
    if (isMovingLeft || cursors.left.isDown) player.setVelocityX(-playerSpeed);
    else if (isMovingRight || cursors.right.isDown) player.setVelocityX(playerSpeed);
    if (this.enemyLabels) {
      this.enemyLabels.forEach(({ enemy, label }) => {
        const sprite = enemy as Phaser.Physics.Arcade.Sprite;
        if (sprite.active) { label.style.left = `${sprite.x}px`; label.style.top = `${sprite.y + 35 * gameScale}px`; label.style.transform = 'translateX(-50%)'; }
      });
    }
    const padding = 130 * gameScale;
    if (enemy) {
      enemy.children.iterate(child => {
        const enemySprite = child as Phaser.Physics.Arcade.Sprite;
        if (!enemySprite.body) return true;
        const { x, y } = enemySprite;
        const { x: vx, y: vy } = enemySprite.body.velocity;
        const width = this.sys.game.config.width as number;
        const height = this.sys.game.config.height as number;
        if (x <= padding && vx < 0) enemySprite.setVelocityX(enemySpeed);
        if (x >= width - padding && vx > 0) enemySprite.setVelocityX(-enemySpeed);
        if (y <= padding && vy < 0) enemySprite.setVelocityY(100 * gameScale);
        if (y >= height - padding && vy > 0) enemySprite.setVelocityY(-100 * gameScale);
        return true;
      });
    }
    upBulletGroup?.children.iterate(child => { const bullet = child as Phaser.Physics.Arcade.Sprite; if (bullet && bullet.y < -20) bullet.destroy(); return true; });
    downArrowGroup?.children.iterate(child => { const bullet = child as Phaser.Physics.Arcade.Sprite; if (bullet && bullet.y > (this.sys.game.config.height as number)) bullet.destroy(); return true; });
  }

  return { preload, create, update, touchControls };
};