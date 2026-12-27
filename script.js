/* ==========================================================================
   Neon Tic-Tac-Toe — Game Engine, Minimax AI, Sound & Particle FX
   ========================================================================== */

(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const STORAGE_MUTE_KEY = 'neon_ttt_muted';
  const AI_THINK_DELAY_MS = 380;
  const OVERLAY_WIN_DELAY_MS = 640;
  const OVERLAY_DRAW_DELAY_MS = 480;

  /** All 8 winning line combinations with human-readable descriptions. */
  const WIN_LINES = [
    { indices: [0, 1, 2], label: 'Top Row' },
    { indices: [3, 4, 5], label: 'Middle Row' },
    { indices: [6, 7, 8], label: 'Bottom Row' },
    { indices: [0, 3, 6], label: 'Left Column' },
    { indices: [1, 4, 7], label: 'Center Column' },
    { indices: [2, 5, 8], label: 'Right Column' },
    { indices: [0, 4, 8], label: 'Main Diagonal' },
    { indices: [2, 4, 6], label: 'Anti-Diagonal' }
  ];

  /* ========================================================================
     Pure Board Evaluation Helpers
     ======================================================================== */

  /**
   * Evaluates a 9-cell board state.
   * Always checks wins before draws so a winning 9th move counts as a win.
   * @param {(string|null)[]} board
   * @returns {{ status: 'win'|'draw'|'playing', winner: string|null, line: number[]|null, lineLabel: string|null }}
   */
  function evaluateBoard(board) {
    for (let i = 0; i < WIN_LINES.length; i += 1) {
      const entry = WIN_LINES[i];
      const [a, b, c] = entry.indices;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return {
          status: 'win',
          winner: board[a],
          line: entry.indices,
          lineLabel: entry.label
        };
      }
    }

    for (let i = 0; i < board.length; i += 1) {
      if (board[i] === null) {
        return { status: 'playing', winner: null, line: null, lineLabel: null };
      }
    }

    return { status: 'draw', winner: null, line: null, lineLabel: 'Draw' };
  }

  /**
   * Returns indices of all currently empty cells.
   * @param {(string|null)[]} board
   * @returns {number[]}
   */
  function getAvailableMoves(board) {
    const moves = [];
    for (let i = 0; i < board.length; i += 1) {
      if (board[i] === null) moves.push(i);
    }
    return moves;
  }

  /* ========================================================================
     Intelligent AI Opponent (Minimax + Alpha-Beta + Difficulty Tiers)
     ======================================================================== */

  const TicTacToeAI = {
    /**
     * Recursive Minimax with depth-adjusted scores and alpha-beta pruning.
     */
    minimax(board, depth, isMaximizing, aiMark, humanMark, alpha, beta) {
      const evaluation = evaluateBoard(board);
      if (evaluation.status === 'win') {
        return evaluation.winner === aiMark ? 10 - depth : depth - 10;
      }
      if (evaluation.status === 'draw') {
        return 0;
      }

      if (isMaximizing) {
        let best = -Infinity;
        for (let i = 0; i < 9; i += 1) {
          if (board[i] !== null) continue;
          board[i] = aiMark;
          const score = this.minimax(board, depth + 1, false, aiMark, humanMark, alpha, beta);
          board[i] = null;
          if (score > best) best = score;
          if (best > alpha) alpha = best;
          if (beta <= alpha) break;
        }
        return best;
      }

      let best = Infinity;
      for (let i = 0; i < 9; i += 1) {
        if (board[i] !== null) continue;
        board[i] = humanMark;
        const score = this.minimax(board, depth + 1, true, aiMark, humanMark, alpha, beta);
        board[i] = null;
        if (score < best) best = score;
        if (best < beta) beta = best;
        if (beta <= alpha) break;
      }
      return best;
    },

    /**
     * Finds the optimal move via Minimax, breaking ties randomly for variety.
     */
    getBestMinimaxMove(board, aiMark) {
      const humanMark = aiMark === 'X' ? 'O' : 'X';
      const available = getAvailableMoves(board);
      if (available.length === 0) return -1;

      const workingBoard = board.slice();
      let bestScore = -Infinity;
      let bestMoves = [];

      for (let i = 0; i < available.length; i += 1) {
        const idx = available[i];
        workingBoard[idx] = aiMark;
        const score = this.minimax(workingBoard, 0, false, aiMark, humanMark, -Infinity, Infinity);
        workingBoard[idx] = null;

        if (score > bestScore) {
          bestScore = score;
          bestMoves = [idx];
        } else if (score === bestScore) {
          bestMoves.push(idx);
        }
      }

      return bestMoves[Math.floor(Math.random() * bestMoves.length)];
    },

    /**
     * Finds an immediate 1-move victory for the given mark if one exists.
     */
    findImmediateWin(board, mark) {
      const available = getAvailableMoves(board);
      const workingBoard = board.slice();
      for (let i = 0; i < available.length; i += 1) {
        const idx = available[i];
        workingBoard[idx] = mark;
        const res = evaluateBoard(workingBoard);
        workingBoard[idx] = null;
        if (res.status === 'win' && res.winner === mark) {
          return idx;
        }
      }
      return -1;
    },

    /**
     * Selects an AI cell index according to difficulty ('easy' | 'medium' | 'hard').
     */
    chooseMove(board, difficulty, aiMark) {
      const available = getAvailableMoves(board);
      if (available.length === 0) return -1;

      if (difficulty === 'hard') {
        return this.getBestMinimaxMove(board, aiMark);
      }

      if (difficulty === 'medium') {
        // Always finish an immediate 1-move win; mix optimal Minimax & tactical slips otherwise.
        const winNow = this.findImmediateWin(board, aiMark);
        if (winNow !== -1) return winNow;

        if (Math.random() < 0.65) {
          return this.getBestMinimaxMove(board, aiMark);
        }
        return available[Math.floor(Math.random() * available.length)];
      }

      // Easy: mostly playful random moves with occasional smart play.
      if (Math.random() < 0.2) {
        return this.getBestMinimaxMove(board, aiMark);
      }
      return available[Math.floor(Math.random() * available.length)];
    }
  };

  /* ========================================================================
     Web Audio Synthesizer (Zero external assets)
     ======================================================================== */

  const SoundFX = {
    ctx: null,
    muted: false,

    loadMutePreference() {
      try {
        this.muted = window.localStorage.getItem(STORAGE_MUTE_KEY) === 'true';
      } catch (_err) {
        this.muted = false;
      }
      return this.muted;
    },

    saveMutePreference(isMuted) {
      this.muted = isMuted;
      try {
        window.localStorage.setItem(STORAGE_MUTE_KEY, String(isMuted));
      } catch (_err) {
        // Ignore storage restrictions cleanly.
      }
    },

    ensureContext() {
      if (this.muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;

      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    playTone({ freqStart, freqEnd = freqStart, duration = 0.1, type = 'sine', gain = 0.08, delay = 0 }) {
      try {
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const amp = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freqStart, now);
        if (freqEnd !== freqStart) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 20), now + duration);
        }

        amp.gain.setValueAtTime(0.0001, now);
        amp.gain.linearRampToValueAtTime(gain, now + 0.012);
        amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(amp);
        amp.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch (_err) {
        // Never let audio unavailability break gameplay.
      }
    },

    playMove(mark) {
      if (mark === 'X') {
        this.playTone({ freqStart: 520, freqEnd: 710, duration: 0.095, type: 'triangle', gain: 0.075 });
      } else {
        this.playTone({ freqStart: 390, freqEnd: 500, duration: 0.105, type: 'sine', gain: 0.085 });
      }
    },

    playWin() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        this.playTone({
          freqStart: freq,
          duration: idx === notes.length - 1 ? 0.28 : 0.15,
          type: 'triangle',
          gain: 0.075,
          delay: idx * 0.072
        });
      });
    },

    playDraw() {
      this.playTone({ freqStart: 440, duration: 0.13, type: 'sine', gain: 0.06, delay: 0 });
      this.playTone({ freqStart: 349.23, duration: 0.18, type: 'sine', gain: 0.06, delay: 0.11 });
    },

    playUiTick() {
      this.playTone({ freqStart: 680, freqEnd: 620, duration: 0.035, type: 'sine', gain: 0.035 });
    }
  };

  /* ========================================================================
     Neon Particle Celebration Canvas
     ======================================================================== */

  const ParticleFX = {
    canvas: null,
    ctx: null,
    particles: [],
    rafId: null,
    reducedMotionQuery: null,

    init(canvasEl) {
      this.canvas = canvasEl;
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext('2d');
      this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.resize();
      window.addEventListener('resize', () => this.resize());
    },

    resize() {
      if (!this.canvas || !this.ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = window.innerWidth * dpr;
      this.canvas.height = window.innerHeight * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },

    clear() {
      this.particles = [];
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.ctx) {
        this.ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    },

    burstFromElement(el, winner) {
      if (!this.ctx || !el) return;
      if (this.reducedMotionQuery && this.reducedMotionQuery.matches) return;

      const rect = el.getBoundingClientRect();
      const originX = rect.left + rect.width / 2;
      const originY = rect.top + rect.height / 2;

      const palette =
        winner === 'X'
          ? ['#ff4d94', '#ff80b5', '#fbcfe8', '#fff1f7']
          : ['#e879f9', '#d946ef', '#f5d0fe', '#fdf4ff'];

      const count = 42;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 2.6 + Math.random() * 5.2;
        this.particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          radius: 2 + Math.random() * 3,
          color: palette[i % palette.length],
          alpha: 1,
          decay: 0.015 + Math.random() * 0.012
        });
      }

      if (this.rafId === null) {
        this.animate();
      }
    },

    animate() {
      if (!this.ctx) return;
      this.ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.98;
        p.vy = p.vy * 0.98 + 0.09;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          this.particles.splice(i, 1);
          continue;
        }

        this.ctx.save();
        this.ctx.globalAlpha = p.alpha;
        this.ctx.fillStyle = p.color;
        this.ctx.shadowColor = p.color;
        this.ctx.shadowBlur = 10;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.restore();
      }

      if (this.particles.length > 0) {
        this.rafId = requestAnimationFrame(() => this.animate());
      } else {
        this.rafId = null;
      }
    }
  };

  /* ========================================================================
     SVG Mark Builders
     ======================================================================== */

  function createXMarkSvg() {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('class', 'mark-svg mark-x');
    svg.setAttribute('aria-hidden', 'true');

    const line1 = document.createElementNS(SVG_NS, 'line');
    line1.setAttribute('x1', '20');
    line1.setAttribute('y1', '20');
    line1.setAttribute('x2', '80');
    line1.setAttribute('y2', '80');
    line1.setAttribute('class', 'mark-x-line');

    const line2 = document.createElementNS(SVG_NS, 'line');
    line2.setAttribute('x1', '80');
    line2.setAttribute('y1', '20');
    line2.setAttribute('x2', '20');
    line2.setAttribute('y2', '80');
    line2.setAttribute('class', 'mark-x-line mark-x-line-2');

    svg.append(line1, line2);
    return svg;
  }

  function createOMarkSvg() {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('class', 'mark-svg mark-o');
    svg.setAttribute('aria-hidden', 'true');

    const circle = document.createElementNS(SVG_NS, 'circle');
    circle.setAttribute('cx', '50');
    circle.setAttribute('cy', '50');
    circle.setAttribute('r', '33');
    circle.setAttribute('class', 'mark-o-ring');

    svg.append(circle);
    return svg;
  }

  /* ========================================================================
     Application State & DOM Controller
     ======================================================================== */

  const state = {
    board: Array(9).fill(null),
    currentPlayer: 'X',
    mode: 'pvp', // 'pvp' | 'ai'
    difficulty: 'medium', // 'easy' | 'medium' | 'hard'
    humanSide: 'X', // 'X' | 'O'
    round: 1,
    scores: { X: 0, O: 0, draw: 0 },
    isGameOver: false,
    isAiThinking: false,
    outcome: null,
    generation: 0,
    aiTimerId: null,
    overlayTimerId: null
  };

  // Cached DOM references
  const dom = {
    roundBadge: document.getElementById('round-badge'),
    soundToggle: document.getElementById('sound-toggle'),
    soundLabel: document.getElementById('sound-label'),
    modeButtons: Array.from(document.querySelectorAll('[data-mode]')),
    aiSettings: document.getElementById('ai-settings'),
    difficultyButtons: Array.from(document.querySelectorAll('[data-difficulty]')),
    sideButtons: Array.from(document.querySelectorAll('[data-side]')),
    scoreCardX: document.getElementById('score-card-x'),
    scoreCardDraw: document.getElementById('score-card-draw'),
    scoreCardO: document.getElementById('score-card-o'),
    labelX: document.getElementById('label-x'),
    labelO: document.getElementById('label-o'),
    scoreX: document.getElementById('score-x'),
    scoreDraw: document.getElementById('score-draw'),
    scoreO: document.getElementById('score-o'),
    statusBanner: document.getElementById('status-banner'),
    statusBadge: document.getElementById('status-badge'),
    statusText: document.getElementById('status-text'),
    thinkingDots: document.getElementById('thinking-dots'),
    boardFrame: document.getElementById('board-frame'),
    boardGrid: document.getElementById('board-grid'),
    cells: Array.from(document.querySelectorAll('.cell')),
    winLineSvg: document.getElementById('win-line-svg'),
    winLine: document.getElementById('win-line'),
    gameoverOverlay: document.getElementById('gameover-overlay'),
    gameoverCard: document.getElementById('gameover-card'),
    gameoverEmblem: document.getElementById('gameover-emblem'),
    overlayTitle: document.getElementById('overlay-title'),
    overlaySubtitle: document.getElementById('overlay-subtitle'),
    overlayNewGame: document.getElementById('overlay-new-game'),
    overlayInspect: document.getElementById('overlay-inspect'),
    btnNewGame: document.getElementById('btn-new-game'),
    btnRestart: document.getElementById('btn-restart'),
    btnReset: document.getElementById('btn-reset'),
    fxCanvas: document.getElementById('fx-canvas')
  };

  function getAiMark() {
    return state.humanSide === 'X' ? 'O' : 'X';
  }

  function getPlayerDisplayName(mark) {
    if (state.mode === 'pvp') {
      return `Player ${mark}`;
    }
    return mark === state.humanSide ? `You (${mark})` : `AI (${mark})`;
  }

  function clearPendingTimers() {
    if (state.aiTimerId !== null) {
      clearTimeout(state.aiTimerId);
      state.aiTimerId = null;
    }
    if (state.overlayTimerId !== null) {
      clearTimeout(state.overlayTimerId);
      state.overlayTimerId = null;
    }
    state.isAiThinking = false;
  }

  function formatCellAriaLabel(index, mark, isWinner = false) {
    const row = Math.floor(index / 3) + 1;
    const col = (index % 3) + 1;
    const valueText = mark ? mark : 'empty';
    return isWinner
      ? `Row ${row}, Column ${col}, ${valueText}, winning cell`
      : `Row ${row}, Column ${col}, ${valueText}`;
  }

  /* ========================================================================
     UI Rendering Helpers
     ======================================================================== */

  function updateSoundUI() {
    const isOn = !SoundFX.muted;
    dom.soundToggle.setAttribute('aria-pressed', String(isOn));
    dom.soundToggle.setAttribute(
      'aria-label',
      isOn ? 'Sound effects on. Click to mute.' : 'Sound effects muted. Click to unmute.'
    );
    dom.soundLabel.textContent = isOn ? 'Sound On' : 'Muted';
  }

  function updateSettingsUI() {
    dom.modeButtons.forEach((btn) => {
      const active = btn.dataset.mode === state.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    dom.aiSettings.hidden = state.mode !== 'ai';

    dom.difficultyButtons.forEach((btn) => {
      const active = btn.dataset.difficulty === state.difficulty;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    dom.sideButtons.forEach((btn) => {
      const active = btn.dataset.side === state.humanSide;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function updateScoreboardUI(popCard = null) {
    dom.labelX.textContent = getPlayerDisplayName('X');
    dom.labelO.textContent = getPlayerDisplayName('O');

    dom.scoreX.textContent = String(state.scores.X);
    dom.scoreDraw.textContent = String(state.scores.draw);
    dom.scoreO.textContent = String(state.scores.O);
    dom.roundBadge.textContent = `Round ${state.round}`;

    dom.scoreCardX.classList.toggle('is-turn', !state.isGameOver && state.currentPlayer === 'X');
    dom.scoreCardO.classList.toggle('is-turn', !state.isGameOver && state.currentPlayer === 'O');

    [dom.scoreCardX, dom.scoreCardDraw, dom.scoreCardO].forEach((card) => {
      card.classList.remove('is-winner-card');
    });

    if (popCard) {
      // Trigger reflow so repeated pops re-run cleanly.
      void popCard.offsetWidth;
      popCard.classList.add('is-winner-card');
    }
  }

  function updateTurnUI() {
    const canHumanInteract =
      !state.isGameOver &&
      !state.isAiThinking &&
      (state.mode === 'pvp' || state.currentPlayer === state.humanSide);

    dom.boardGrid.classList.toggle('can-interact', canHumanInteract);
    dom.boardGrid.setAttribute('data-next', state.currentPlayer);

    dom.boardFrame.classList.remove('turn-x', 'turn-o', 'state-win-x', 'state-win-o', 'state-draw');
    dom.statusBanner.classList.remove('status-x', 'status-o', 'status-draw', 'status-win');

    if (state.isGameOver && state.outcome) {
      if (state.outcome.status === 'win') {
        const winner = state.outcome.winner;
        const isX = winner === 'X';
        dom.boardFrame.classList.add(isX ? 'state-win-x' : 'state-win-o');
        dom.statusBanner.classList.add(isX ? 'status-x' : 'status-o', 'status-win');
        dom.statusBadge.textContent = winner;

        let winHeadline = `Player ${winner} Wins!`;
        if (state.mode === 'ai') {
          winHeadline = winner === state.humanSide ? 'You Win!' : 'Computer Wins!';
        }
        dom.statusText.textContent = `${winHeadline} (${state.outcome.lineLabel})`;
      } else {
        dom.boardFrame.classList.add('state-draw');
        dom.statusBanner.classList.add('status-draw', 'status-win');
        dom.statusBadge.textContent = '=';
        dom.statusText.textContent = "It's a Draw! Well Played";
      }
      dom.thinkingDots.hidden = true;
      updateScoreboardUI();
      return;
    }

    const isXTurn = state.currentPlayer === 'X';
    dom.boardFrame.classList.add(isXTurn ? 'turn-x' : 'turn-o');
    dom.statusBanner.classList.add(isXTurn ? 'status-x' : 'status-o');
    dom.statusBadge.textContent = state.currentPlayer;

    if (state.mode === 'ai') {
      if (state.isAiThinking || state.currentPlayer === getAiMark()) {
        dom.statusText.textContent = 'AI is thinking';
        dom.thinkingDots.hidden = false;
      } else {
        dom.statusText.textContent = `Your Turn (${state.humanSide})`;
        dom.thinkingDots.hidden = true;
      }
    } else {
      dom.statusText.textContent = `Player ${state.currentPlayer}'s Turn`;
      dom.thinkingDots.hidden = true;
    }

    updateScoreboardUI();
  }

  /**
   * Computes exact SVG coordinates from the winning start & end cells
   * so the laser beam aligns on all screen widths and aspect ratios.
   */
  function drawWinLine(lineIndices, winner) {
    if (!lineIndices || lineIndices.length !== 3) return;

    const startCell = dom.cells[lineIndices[0]];
    const endCell = dom.cells[lineIndices[2]];
    const width = dom.boardGrid.clientWidth;
    const height = dom.boardGrid.clientHeight;
    if (!width || !height) return;

    const x1Center = startCell.offsetLeft + startCell.offsetWidth / 2;
    const y1Center = startCell.offsetTop + startCell.offsetHeight / 2;
    const x2Center = endCell.offsetLeft + endCell.offsetWidth / 2;
    const y2Center = endCell.offsetTop + endCell.offsetHeight / 2;

    const dx = x2Center - x1Center;
    const dy = y2Center - y1Center;
    const dist = Math.hypot(dx, dy) || 1;
    const extend = Math.min(startCell.offsetWidth, startCell.offsetHeight) * 0.24;
    const ux = (dx / dist) * extend;
    const uy = (dy / dist) * extend;

    const x1 = x1Center - ux;
    const y1 = y1Center - uy;
    const x2 = x2Center + ux;
    const y2 = y2Center + uy;
    const lineLength = Math.hypot(x2 - x1, y2 - y1);

    dom.winLineSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    dom.winLine.setAttribute('x1', x1.toFixed(2));
    dom.winLine.setAttribute('y1', y1.toFixed(2));
    dom.winLine.setAttribute('x2', x2.toFixed(2));
    dom.winLine.setAttribute('y2', y2.toFixed(2));

    dom.winLine.style.strokeDasharray = `${lineLength}`;
    dom.winLine.style.strokeDashoffset = `${lineLength}`;

    dom.winLineSvg.classList.remove('is-visible', 'win-x', 'win-o');
    void dom.winLine.getBoundingClientRect();

    dom.winLineSvg.classList.add('is-visible', winner === 'X' ? 'win-x' : 'win-o');
    dom.winLine.style.strokeDashoffset = '0';
  }

  function clearWinLine() {
    dom.winLineSvg.classList.remove('is-visible', 'win-x', 'win-o');
    dom.winLine.style.strokeDasharray = '';
    dom.winLine.style.strokeDashoffset = '';
  }

  function showGameOverOverlay(outcome) {
    dom.gameoverCard.classList.remove('outcome-x', 'outcome-o', 'outcome-draw');

    if (outcome.status === 'win') {
      const winner = outcome.winner;
      dom.gameoverCard.classList.add(winner === 'X' ? 'outcome-x' : 'outcome-o');
      dom.gameoverEmblem.textContent = winner;

      if (state.mode === 'ai') {
        dom.overlayTitle.textContent = winner === state.humanSide ? 'You Win!' : 'Computer Wins!';
      } else {
        dom.overlayTitle.textContent = `Player ${winner} Wins!`;
      }
      dom.overlaySubtitle.textContent = `${outcome.lineLabel} Victory`;
    } else {
      dom.gameoverCard.classList.add('outcome-draw');
      dom.gameoverEmblem.textContent = '=';
      dom.overlayTitle.textContent = "It's a Draw!";
      dom.overlaySubtitle.textContent = 'Evenly matched grid';
    }

    dom.gameoverOverlay.hidden = false;
    dom.overlayNewGame.focus({ preventScroll: true });
  }

  function hideGameOverOverlay() {
    dom.gameoverOverlay.hidden = true;
  }

  /* ========================================================================
     Core Round Lifecycle
     ======================================================================== */

  function prepareFreshBoard() {
    state.generation += 1;
    clearPendingTimers();
    ParticleFX.clear();
    hideGameOverOverlay();
    clearWinLine();

    state.board.fill(null);
    state.currentPlayer = 'X';
    state.isGameOver = false;
    state.outcome = null;

    dom.cells.forEach((cell, idx) => {
      cell.replaceChildren();
      cell.classList.remove('is-occupied', 'is-mark-x', 'is-mark-o', 'is-winner', 'is-dimmed');
      cell.style.setProperty('--cell-idx', String(idx));
      cell.setAttribute('aria-label', formatCellAriaLabel(idx, null));
      cell.disabled = false;
    });

    updateTurnUI();

    // If playing vs AI and user chose O, AI plays X and opens automatically.
    if (state.mode === 'ai' && state.currentPlayer === getAiMark()) {
      scheduleAiMove();
    }
  }

  function finishRound(outcome) {
    state.isGameOver = true;
    state.outcome = outcome;
    state.isAiThinking = false;

    const gen = state.generation;
    let popTarget = null;

    if (outcome.status === 'win') {
      const winner = outcome.winner;
      state.scores[winner] += 1;
      popTarget = winner === 'X' ? dom.scoreCardX : dom.scoreCardO;

      const winSet = new Set(outcome.line);
      dom.cells.forEach((cell, idx) => {
        if (winSet.has(idx)) {
          cell.classList.add('is-winner');
          cell.setAttribute('aria-label', formatCellAriaLabel(idx, state.board[idx], true));
        } else {
          cell.classList.add('is-dimmed');
        }
      });

      drawWinLine(outcome.line, winner);
      ParticleFX.burstFromElement(dom.boardFrame, winner);
      SoundFX.playWin();
    } else {
      state.scores.draw += 1;
      popTarget = dom.scoreCardDraw;
      SoundFX.playDraw();
    }

    updateTurnUI();
    updateScoreboardUI(popTarget);

    const delay = outcome.status === 'win' ? OVERLAY_WIN_DELAY_MS : OVERLAY_DRAW_DELAY_MS;
    state.overlayTimerId = window.setTimeout(() => {
      if (gen !== state.generation || !state.isGameOver) return;
      showGameOverOverlay(outcome);
    }, delay);
  }

  function applyMove(index) {
    if (state.isGameOver || state.board[index] !== null) return;

    const mark = state.currentPlayer;
    state.board[index] = mark;

    const cell = dom.cells[index];
    cell.classList.add('is-occupied', mark === 'X' ? 'is-mark-x' : 'is-mark-o');
    cell.setAttribute('aria-label', formatCellAriaLabel(index, mark));
    cell.appendChild(mark === 'X' ? createXMarkSvg() : createOMarkSvg());

    SoundFX.playMove(mark);

    const outcome = evaluateBoard(state.board);
    if (outcome.status === 'win' || outcome.status === 'draw') {
      finishRound(outcome);
      return;
    }

    state.currentPlayer = mark === 'X' ? 'O' : 'X';
    updateTurnUI();

    if (state.mode === 'ai' && state.currentPlayer === getAiMark()) {
      scheduleAiMove();
    }
  }

  function scheduleAiMove() {
    state.isAiThinking = true;
    updateTurnUI();

    const gen = state.generation;
    state.aiTimerId = window.setTimeout(() => {
      if (gen !== state.generation || state.isGameOver) return;
      state.aiTimerId = null;
      state.isAiThinking = false;

      const aiMove = TicTacToeAI.chooseMove(state.board, state.difficulty, getAiMark());
      if (aiMove !== -1) {
        applyMove(aiMove);
      }
    }, AI_THINK_DELAY_MS);
  }

  /* ========================================================================
     User Interaction Handlers
     ======================================================================== */

  function handleCellClick(index) {
    if (state.isGameOver || state.isAiThinking) return;
    if (state.board[index] !== null) return;
    if (state.mode === 'ai' && state.currentPlayer !== state.humanSide) return;

    applyMove(index);
  }

  function handleGridKeyDown(event) {
    const target = event.target.closest('.cell');
    if (!target) return;

    const idx = Number(target.dataset.index);
    const row = Math.floor(idx / 3);
    const col = idx % 3;
    let nextIdx = null;

    switch (event.key) {
      case 'ArrowRight':
        nextIdx = row * 3 + ((col + 1) % 3);
        break;
      case 'ArrowLeft':
        nextIdx = row * 3 + ((col + 2) % 3);
        break;
      case 'ArrowDown':
        nextIdx = ((row + 1) % 3) * 3 + col;
        break;
      case 'ArrowUp':
        nextIdx = ((row + 2) % 3) * 3 + col;
        break;
      default:
        return;
    }

    event.preventDefault();
    dom.cells[nextIdx].focus();
  }

  function startNewGame() {
    SoundFX.playUiTick();
    if (state.isGameOver || state.board.some((cell) => cell !== null)) {
      state.round += 1;
    }
    prepareFreshBoard();
  }

  function restartCurrentRound() {
    SoundFX.playUiTick();
    prepareFreshBoard();
  }

  function resetFullGame() {
    SoundFX.playUiTick();
    state.scores = { X: 0, O: 0, draw: 0 };
    state.round = 1;
    prepareFreshBoard();
  }

  function switchMode(newMode) {
    if (newMode === state.mode) return;
    SoundFX.playUiTick();
    state.mode = newMode;
    state.scores = { X: 0, O: 0, draw: 0 };
    state.round = 1;
    updateSettingsUI();
    prepareFreshBoard();
  }

  function switchDifficulty(newDifficulty) {
    if (newDifficulty === state.difficulty) return;
    SoundFX.playUiTick();
    state.difficulty = newDifficulty;
    updateSettingsUI();

    if (state.isGameOver || state.board.some((cell) => cell !== null)) {
      prepareFreshBoard();
    }
  }

  function switchHumanSide(newSide) {
    if (newSide === state.humanSide) return;
    SoundFX.playUiTick();
    state.humanSide = newSide;
    state.scores = { X: 0, O: 0, draw: 0 };
    state.round = 1;
    updateSettingsUI();
    prepareFreshBoard();
  }

  function toggleSound() {
    const nextMuted = !SoundFX.muted;
    SoundFX.saveMutePreference(nextMuted);
    updateSoundUI();
    if (!nextMuted) {
      SoundFX.playUiTick();
    }
  }

  /* ========================================================================
     Initialization & Event Wiring
     ======================================================================== */

  function bindEvents() {
    dom.cells.forEach((cell) => {
      cell.addEventListener('click', () => {
        const index = Number(cell.dataset.index);
        handleCellClick(index);
      });
    });

    dom.boardGrid.addEventListener('keydown', handleGridKeyDown);

    dom.modeButtons.forEach((btn) => {
      btn.addEventListener('click', () => switchMode(btn.dataset.mode));
    });

    dom.difficultyButtons.forEach((btn) => {
      btn.addEventListener('click', () => switchDifficulty(btn.dataset.difficulty));
    });

    dom.sideButtons.forEach((btn) => {
      btn.addEventListener('click', () => switchHumanSide(btn.dataset.side));
    });

    dom.soundToggle.addEventListener('click', toggleSound);

    dom.btnNewGame.addEventListener('click', startNewGame);
    dom.overlayNewGame.addEventListener('click', startNewGame);
    dom.btnRestart.addEventListener('click', restartCurrentRound);
    dom.btnReset.addEventListener('click', resetFullGame);

    dom.overlayInspect.addEventListener('click', () => {
      SoundFX.playUiTick();
      hideGameOverOverlay();
    });

    // Re-align winning strike line accurately if viewport is resized.
    window.addEventListener('resize', () => {
      if (state.isGameOver && state.outcome && state.outcome.status === 'win') {
        drawWinLine(state.outcome.line, state.outcome.winner);
      }
    });
  }

  function init() {
    SoundFX.loadMutePreference();
    ParticleFX.init(dom.fxCanvas);
    updateSoundUI();
    updateSettingsUI();
    bindEvents();
    prepareFreshBoard();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
