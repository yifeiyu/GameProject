// ==================== LEVEL 4: SOKOBAN ====================
// Ontario rental-themed Sokoban — push furniture onto target spots!

try { console.log('[L4] level4.js loaded'); } catch (e) { /* ignore */ }

/* ── Tile codes ──────────────────────────────────────
   0 = floor   1 = wall   2 = target   3 = box
   4 = box-on-target   5 = player   6 = player-on-target
   ──────────────────────────────────────────────────── */
const TILE = { FLOOR:0, WALL:1, TARGET:2, BOX:3, BOX_ON_TARGET:4, PLAYER:5, PLAYER_ON_TARGET:6 };

// ── Sokoban puzzle maps ────────────────────────────────────────────────
// Each map has a theme with unique colors, emoji, and furniture items.
// boxLabels[i] = emoji for the i-th box found (top-left to bottom-right).
const SOKOBAN_MAPS = [
    {
        name: '🛏️ Bedroom',
        hint: 'Push the bed to the wall first, then place the desk!',
        rows: 8, cols: 8,
        grid: [
            1,1,1,1,1,1,1,1,
            1,0,0,0,1,0,0,1,
            1,0,3,0,1,0,2,1,
            1,0,0,0,0,0,0,1,
            1,1,0,1,1,3,0,1,
            1,0,0,0,0,0,0,1,
            1,0,5,0,0,2,0,1,
            1,1,1,1,1,1,1,1,
        ],
        boxLabels: ['🛏️', '🪑'],
        targetLabel: '🔲',
        theme: {
            wallColor1: '#5a4a6a',   wallColor2: '#3d2f50',  wallStroke: '#2a1e3a',
            floorColor: '#2a2535',   floorAccent: 'rgba(180,160,220,0.04)',
            targetFill: 'rgba(180,130,255,0.30)', targetStroke: '#b080ff',
            boxColor1: '#8b6cc1',    boxColor2: '#6b4ca0',
            boxDoneColor1: '#50b070', boxDoneColor2: '#358855',
            bgGradient: 'linear-gradient(135deg, #1a1028 0%, #2a2040 50%, #1e1535 100%)',
            canvasGlow: 'rgba(140,100,220,0.15)',
        }
    },
    {
        name: '🍳 Kitchen',
        hint: 'Don\'t push the pan into a corner! Start with the fridge.',
        rows: 8, cols: 10,
        grid: [
            1,1,1,1,1,1,1,1,1,1,
            1,0,0,0,1,0,0,0,0,1,
            1,0,3,0,1,0,0,2,0,1,
            1,0,0,0,0,0,0,0,0,1,
            1,0,0,1,1,1,0,3,0,1,
            1,0,3,0,0,0,0,0,0,1,
            1,5,0,2,0,0,2,0,0,1,
            1,1,1,1,1,1,1,1,1,1,
        ],
        boxLabels: ['🍳', '🥘', '🧊'],
        targetLabel: '🔲',
        theme: {
            wallColor1: '#6a5040',   wallColor2: '#4a3525',  wallStroke: '#3a2518',
            floorColor: '#2c2620',   floorAccent: 'rgba(220,180,130,0.05)',
            targetFill: 'rgba(255,180,80,0.30)', targetStroke: '#ffaa44',
            boxColor1: '#d4943c',    boxColor2: '#b07828',
            boxDoneColor1: '#50b070', boxDoneColor2: '#358855',
            bgGradient: 'linear-gradient(135deg, #1f1510 0%, #2e2018 50%, #1a1008 100%)',
            canvasGlow: 'rgba(220,160,80,0.15)',
        }
    },
    {
        name: '🛋️ Living Room',
        hint: 'Go around from below — don\'t block the middle passage!',
        rows: 9, cols: 9,
        grid: [
            1,1,1,1,1,1,1,1,1,
            1,0,0,0,1,0,0,0,1,
            1,0,3,0,0,0,3,0,1,
            1,0,0,0,1,0,0,0,1,
            1,1,0,1,1,1,0,1,1,
            1,0,0,0,1,0,0,0,1,
            1,0,2,0,0,0,2,0,1,
            1,0,0,5,0,0,0,0,1,
            1,1,1,1,1,1,1,1,1,
        ],
        boxLabels: ['🛋️', '📺'],
        targetLabel: '🔲',
        theme: {
            wallColor1: '#4a5a5a',   wallColor2: '#334040',  wallStroke: '#222e2e',
            floorColor: '#242c2c',   floorAccent: 'rgba(130,200,200,0.04)',
            targetFill: 'rgba(80,220,200,0.28)', targetStroke: '#40ccbb',
            boxColor1: '#3a9a8a',    boxColor2: '#287a6a',
            boxDoneColor1: '#50b070', boxDoneColor2: '#358855',
            bgGradient: 'linear-gradient(135deg, #0e1a1a 0%, #182828 50%, #0e2020 100%)',
            canvasGlow: 'rgba(80,200,190,0.15)',
        }
    },
    {
        name: '🚿 Bathroom',
        hint: 'The washer is heaviest — plan your route before pushing!',
        rows: 10, cols: 10,
        grid: [
            1,1,1,1,1,1,1,1,1,1,
            1,0,0,0,0,1,0,0,0,1,
            1,0,3,0,0,1,0,2,0,1,
            1,0,0,0,0,0,0,0,0,1,
            1,0,0,1,1,0,1,0,0,1,
            1,0,0,1,2,0,1,0,0,1,
            1,0,3,0,0,0,0,3,0,1,
            1,0,0,0,0,1,0,0,0,1,
            1,5,0,0,2,1,0,0,0,1,
            1,1,1,1,1,1,1,1,1,1,
        ],
        boxLabels: ['🧴', '🧺', '🪣'],
        targetLabel: '🔲',
        theme: {
            wallColor1: '#4a5a70',   wallColor2: '#354560',  wallStroke: '#253050',
            floorColor: '#222a35',   floorAccent: 'rgba(130,180,255,0.04)',
            targetFill: 'rgba(100,160,255,0.30)', targetStroke: '#6699ff',
            boxColor1: '#4a80c0',    boxColor2: '#3560a0',
            boxDoneColor1: '#50b070', boxDoneColor2: '#358855',
            bgGradient: 'linear-gradient(135deg, #0e1525 0%, #152035 50%, #0e1828 100%)',
            canvasGlow: 'rgba(80,140,240,0.15)',
        }
    },
    {
        name: '📦 Storage Room',
        hint: 'Final stage! Lots of boxes, tight space — plan every step.',
        rows: 10, cols: 12,
        grid: [
            1,1,1,1,1,1,1,1,1,1,1,1,
            1,0,0,0,1,0,0,0,1,0,0,1,
            1,0,3,0,0,0,0,0,1,0,2,1,
            1,0,0,0,1,3,0,0,0,0,0,1,
            1,0,0,1,1,0,1,1,0,0,0,1,
            1,0,0,0,0,0,0,1,0,3,0,1,
            1,0,2,0,1,0,0,0,0,0,0,1,
            1,0,0,0,1,0,3,0,1,0,0,1,
            1,5,0,2,0,0,0,0,1,0,2,1,
            1,1,1,1,1,1,1,1,1,1,1,1,
        ],
        boxLabels: ['🎸', '📚', '🧳', '🎿'],
        targetLabel: '🔲',
        theme: {
            wallColor1: '#6a4a3a',   wallColor2: '#4a3020',  wallStroke: '#3a2015',
            floorColor: '#2a2420',   floorAccent: 'rgba(220,160,120,0.04)',
            targetFill: 'rgba(255,120,80,0.30)', targetStroke: '#ff7744',
            boxColor1: '#c06030',    boxColor2: '#a04820',
            boxDoneColor1: '#50b070', boxDoneColor2: '#358855',
            bgGradient: 'linear-gradient(135deg, #1a1008 0%, #2a1810 50%, #1e1008 100%)',
            canvasGlow: 'rgba(220,120,60,0.15)',
        }
    }
];

// ── Emoji / visual for each tile (now theme-driven) ──────────────────
// Static fallback only — the actual rendering uses currentTheme()
const TILE_EMOJI = {
    [TILE.FLOOR]:          '',
    [TILE.WALL]:           '🧱',
    [TILE.TARGET]:         '�',
    [TILE.BOX]:            '📦',
    [TILE.BOX_ON_TARGET]:  '✅',
    [TILE.PLAYER]:         '🧑',
    [TILE.PLAYER_ON_TARGET]:'🧑',
};

// Get active theme from current map
function currentTheme() {
    return SOKOBAN_MAPS[L4.mapIndex].theme;
}
function currentMap() {
    return SOKOBAN_MAPS[L4.mapIndex];
}

// Build an ordered list of box emoji for this map.
// Scans grid top-left → bottom-right for BOX/BOX_ON_TARGET tiles and
// assigns boxLabels[0], [1], … in that order.
// Returns a Map<boxId, {emoji, gi}> and a reverse Map<gi, boxId>.
function buildBoxTracking() {
    const map = currentMap();
    const labels = map.boxLabels || ['📦'];
    const byId = new Map();   // boxId → { emoji }
    const byPos = new Map();  // gridIndex → boxId
    let idx = 0;
    for (let i = 0; i < L4.grid.length; i++) {
        if (L4.grid[i] === TILE.BOX || L4.grid[i] === TILE.BOX_ON_TARGET) {
            const id = idx;
            byId.set(id, { emoji: labels[idx % labels.length] });
            byPos.set(i, id);
            idx++;
        }
    }
    return { byId, byPos };
}

// We cache box tracking; rebuild when map loads or resets.
let boxById = new Map();   // boxId → { emoji }
let boxByPos = new Map();  // gridIndex → boxId

function getBoxEmoji(gi) {
    const id = boxByPos.get(gi);
    if (id === undefined) return '📦';
    const info = boxById.get(id);
    return info ? info.emoji : '📦';
}

// ── State ────────────────────────────────────────────────────────────
let L4 = {
    mapIndex: 0,
    grid: [],
    rows: 0,
    cols: 0,
    playerR: 0,
    playerC: 0,
    moves: 0,
    pushes: 0,
    stamina: 200,        // stamina — costs 1 per step, not restored on undo (set from G.energy*4 on start)
    maxStamina: 200,
    history: [],      // for undo — each entry is { grid, playerR, playerC, moves, pushes }
    timer: 0,
    maxTime: 150,        // 150 seconds shared across all rooms
    interval: null,
    active: false,
    won: false,
    // ── Roommate NPC (rooms 3+) ─────────────────────────────────────
    roommate: {
        active: false,  // enabled from mapIndex >= 2
        r: -1,
        c: -1,
        moveEvery: 2,   // NPC moves every N player actions
        actionCount: 0, // increments each player move/push
    },
};

// ── Canvas refs ──────────────────────────────────────────────────────
let l4Canvas, l4Ctx;

// ══════════════════════════════════════════════════════════════════════
//  PUBLIC API (called by main.js)
// ══════════════════════════════════════════════════════════════════════

function showLevel4Intro() {
    // Clean up any previous level state
    if (typeof cleanupLevel4 === 'function') cleanupLevel4();
    if (Audio && typeof Audio.stopBGM === 'function') Audio.stopBGM();

    G.level = 4;
    $('hud-level').textContent = 'LEVEL 4';

    // Update HUD labels for Sokoban
    const rightFirst = document.querySelector('.hud-right .hud-item:first-child');
    if (rightFirst) {
        rightFirst.querySelector('.hud-label').textContent = 'Moves';
        rightFirst.querySelector('.hud-icon').textContent = '👣';
    }
    // Repurpose Energy slot for Stamina
    const energyItem = document.querySelector('.hud-left .hud-item:nth-child(3)');
    if (energyItem) {
        energyItem.querySelector('.hud-label').textContent = 'Stamina';
        energyItem.querySelector('.hud-icon').textContent = '💪';
    }
    // Repurpose Money slot for Room info
    const moneyItem = document.querySelector('.hud-left .hud-item:nth-child(2)');
    if (moneyItem) {
        moneyItem.querySelector('.hud-label').textContent = 'Room';
        moneyItem.querySelector('.hud-icon').textContent = '🏠';
    }

    // Hide other level UIs
    ['room-container', 'contract-wrapper', 'desktop-bg', 'l5-wrapper'].forEach(id => {
        const el = $(id);
        if (el) { el.classList.remove('active'); el.style.display = 'none'; }
    });

    $('level4-intro').classList.add('active');
}

function startLevel4(keepGlobals) {
    L4.active = true;
    L4.won = false;
    L4.moves = 0;
    L4.pushes = 0;
    L4.history = [];

    // Timer & stamina are shared across ALL rooms in Level 4.
    // Only reset them when starting fresh (not advancing to next room).
    if (!keepGlobals) {
        L4.maxStamina = G.energy * 4;
        L4.stamina = L4.maxStamina;   // G.energy * 4
        L4.timer = L4.maxTime;         // 150
    }

    loadMap(L4.mapIndex);
    updateHUDLevel4();

    // Show canvas wrapper
    const wrapper = $('l4-wrapper');
    wrapper.style.display = 'flex';

    l4Canvas = $('l4-canvas');
    l4Ctx = l4Canvas.getContext('2d');

    // Apply theme glow to canvas
    const t = currentTheme();
    l4Canvas.style.boxShadow = `0 0 30px ${t.canvasGlow}, 0 0 60px ${t.canvasGlow.replace('0.15','0.05')}`;

    resizeCanvas();
    drawGrid();

    // Timer
    clearInterval(L4.interval);
    L4.interval = setInterval(() => {
        if (!L4.active) return;
        L4.timer--;
        updateHUDLevel4();
        if (L4.timer <= 15 && L4.timer > 0) {
            try { Audio.sfx.timerWarning(); } catch(e) {}
        }
        if (L4.timer <= 0) {
            endLevel4(false, 'time');
        }
    }, 1000);

    // Input listeners
    window.addEventListener('keydown', handleL4Key);
    window.addEventListener('resize', onL4Resize);

    // Touch / swipe support for mobile
    l4Canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    l4Canvas.addEventListener('touchend', handleTouchEnd, { passive: false });

    try { Audio.startBGM(); } catch(e) {}
}

function cleanupLevel4() {
    L4.active = false;
    clearInterval(L4.interval);
    hideRoommateQuip();
    window.removeEventListener('keydown', handleL4Key);
    window.removeEventListener('resize', onL4Resize);
    if (l4Canvas) {
        l4Canvas.removeEventListener('touchstart', handleTouchStart);
        l4Canvas.removeEventListener('touchend', handleTouchEnd);
    }
    const wrapper = $('l4-wrapper');
    if (wrapper) wrapper.style.display = 'none';
}

// ══════════════════════════════════════════════════════════════════════
//  MAP LOADING
// ══════════════════════════════════════════════════════════════════════

function loadMap(idx) {
    const map = SOKOBAN_MAPS[idx];
    L4.rows = map.rows;
    L4.cols = map.cols;
    L4.grid = [...map.grid];  // shallow copy

    // Build per-box emoji tracking from the initial grid
    const tracking = buildBoxTracking();
    boxById = tracking.byId;
    boxByPos = tracking.byPos;

    // Apply theme background to wrapper
    const wrapper = $('l4-wrapper');
    if (wrapper) {
        wrapper.style.background = map.theme.bgGradient;
    }

    // Find player position
    for (let i = 0; i < L4.grid.length; i++) {
        if (L4.grid[i] === TILE.PLAYER || L4.grid[i] === TILE.PLAYER_ON_TARGET) {
            L4.playerR = Math.floor(i / L4.cols);
            L4.playerC = i % L4.cols;
            break;
        }
    }

    // Spawn roommate NPC from room 3 onwards (mapIndex >= 2)
    if (idx >= 2) {
        L4.roommate.active = true;
        L4.roommate.actionCount = 0;
        spawnRoommate();
    } else {
        L4.roommate.active = false;
        L4.roommate.r = -1;
        L4.roommate.c = -1;
    }
}

function gridIdx(r, c) {
    return r * L4.cols + c;
}

function tileAt(r, c) {
    if (r < 0 || r >= L4.rows || c < 0 || c >= L4.cols) return TILE.WALL;
    return L4.grid[gridIdx(r, c)];
}

// ══════════════════════════════════════════════════════════════════════
//  ROOMMATE NPC
// ══════════════════════════════════════════════════════════════════════

// Find a random passable floor cell far from player to spawn NPC
function spawnRoommate() {
    const candidates = [];
    for (let r = 0; r < L4.rows; r++) {
        for (let c = 0; c < L4.cols; c++) {
            const tile = L4.grid[gridIdx(r, c)];
            if (tile !== TILE.FLOOR && tile !== TILE.TARGET) continue;
            const dist = Math.abs(r - L4.playerR) + Math.abs(c - L4.playerC);
            if (dist < 3) continue; // don't spawn right next to player
            candidates.push({ r, c });
        }
    }
    if (candidates.length === 0) {
        // Fallback: any floor tile
        for (let r = 0; r < L4.rows; r++) {
            for (let c = 0; c < L4.cols; c++) {
                const tile = L4.grid[gridIdx(r, c)];
                if (tile === TILE.FLOOR || tile === TILE.TARGET) {
                    candidates.push({ r, c });
                    break;
                }
            }
            if (candidates.length) break;
        }
    }
    if (candidates.length === 0) {
        L4.roommate.active = false;
        return;
    }
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    L4.roommate.r = pick.r;
    L4.roommate.c = pick.c;
}

// Check whether a cell is blocked for the roommate
function roommateCanEnter(r, c) {
    if (r < 0 || r >= L4.rows || c < 0 || c >= L4.cols) return false;
    const tile = L4.grid[gridIdx(r, c)];
    if (tile === TILE.WALL || tile === TILE.BOX || tile === TILE.BOX_ON_TARGET) return false;
    // Can't walk onto player cell
    if (r === L4.playerR && c === L4.playerC) return false;
    return true;
}

// Move the roommate one step in a random direction
function moveRoommate() {
    if (!L4.roommate.active) return;
    const rm = L4.roommate;

    rm.actionCount++;
    if (rm.actionCount % rm.moveEvery !== 0) return; // only move every N player actions

    const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
    // Shuffle for randomness
    for (let i = dirs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
    }
    for (const [dr, dc] of dirs) {
        const nr = rm.r + dr;
        const nc = rm.c + dc;
        if (roommateCanEnter(nr, nc)) {
            rm.r = nr;
            rm.c = nc;
            return;
        }
    }
    // No valid move — roommate stays put
}

// Shove roommate to an adjacent open cell (called when box hits them)
function shoveRoommate() {
    const rm = L4.roommate;
    const dirs = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
    for (let i = dirs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
    }
    for (const [dr, dc] of dirs) {
        const nr = rm.r + dr;
        const nc = rm.c + dc;
        if (roommateCanEnter(nr, nc)) {
            rm.r = nr;
            rm.c = nc;
            return;
        }
    }
}

// Draw roommate on top of grid
// ── Roommate speech bubble state ─────────────────────────────────────
let roommateQuip = null;      // text currently being shown
let roommateQuipTimer = null; // auto-hide timeout

const ROOMMATE_OUCH_LINES = [
    'You bumped into me! Ouch, watch out!',
    'Ouch! Can not you watch where you are going?!',
    'Help! What is this operation?!',
    'I amm just standing here!',
    'If you bump into me again, I will complain!',
];

function showRoommateQuip(text) {
    roommateQuip = text;
    clearTimeout(roommateQuipTimer);
    roommateQuipTimer = setTimeout(() => {
        roommateQuip = null;
    }, 2800);
}

function hideRoommateQuip() {
    roommateQuip = null;
    clearTimeout(roommateQuipTimer);
}

function drawRoommate(ctx) {
    if (!L4.roommate.active || L4.roommate.r < 0) return;
    const cs = cellSize;
    const rm = L4.roommate;
    const x = rm.c * cs;
    const y = rm.r * cs;
    const cx = x + cs / 2;
    const cy = y + cs / 2;
    const r = cs * 0.32;

    // Glow ring
    ctx.save();
    ctx.shadowColor = 'rgba(255, 160, 0, 0.7)';
    ctx.shadowBlur = 12;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + r * 0.3 + 2, r * 0.7, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body (orange-ish shirt for roommate)
    ctx.fillStyle = '#e07030';
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.15, r * 0.6, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = '#ffcc88';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.45, r * 0.42, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(cx - r * 0.15, cy - r * 0.5, r * 0.07, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.15, cy - r * 0.5, r * 0.07, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#5a3a10';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.55, r * 0.38, Math.PI, 0, false);
    ctx.fill();

    // Label emoji
    ctx.font = `bold ${Math.floor(cs * 0.16)}px 'Roboto', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.shadowBlur = 0;
    ctx.fillText('🏠', cx, y + cs * 0.92);

    // ── Speech bubble ──────────────────────────────────────────────
    if (roommateQuip) {
        ctx.shadowBlur = 0;
        const text = roommateQuip;
        const fontSize = Math.max(11, Math.floor(cs * 0.18));
        ctx.font = `bold ${fontSize}px 'Roboto', 'PingFang SC', sans-serif`;

        // Measure text and wrap if needed
        const maxBubbleW = Math.min(cs * 5, l4Canvas.width - 16);
        const words = text.split('');  // split by char for CJK
        const lines = [];
        let line = '';
        for (const ch of words) {
            const testLine = line + ch;
            if (ctx.measureText(testLine).width > maxBubbleW - 20) {
                if (line) lines.push(line);
                line = ch;
            } else {
                line = testLine;
            }
        }
        if (line) lines.push(line);

        const lineH = fontSize * 1.4;
        const bubbleW = Math.min(maxBubbleW, Math.max(...lines.map(l => ctx.measureText(l).width)) + 20);
        const bubbleH = lines.length * lineH + 14;
        const tailH = 8;

        // Position: above the NPC, horizontally centred but clamped to canvas
        let bx = cx - bubbleW / 2;
        bx = Math.max(4, Math.min(bx, l4Canvas.width - bubbleW - 4));
        let by = y - bubbleH - tailH - r * 0.5;
        if (by < 4) by = y + cs + 4; // flip below if not enough space above

        // Bubble background
        ctx.fillStyle = 'rgba(255, 250, 220, 0.96)';
        ctx.strokeStyle = '#e07030';
        ctx.lineWidth = 2;
        const br2 = 8;
        roundRect(ctx, bx, by, bubbleW, bubbleH, br2);
        ctx.fill();
        ctx.stroke();

        // Tail (triangle pointing down toward NPC)
        const tailX = Math.max(bx + 16, Math.min(cx, bx + bubbleW - 16));
        const tailDir = (by < y) ? 1 : -1; // 1 = tail at bottom, -1 = tail at top
        const tailBaseY = (tailDir === 1) ? by + bubbleH : by;
        ctx.fillStyle = 'rgba(255, 250, 220, 0.96)';
        ctx.strokeStyle = '#e07030';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tailX - 6, tailBaseY);
        ctx.lineTo(tailX + 6, tailBaseY);
        ctx.lineTo(tailX, tailBaseY + tailDir * tailH);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Text
        ctx.fillStyle = '#7a3010';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        lines.forEach((ln, i) => {
            ctx.fillText(ln, bx + 10, by + 7 + i * lineH);
        });
    }

    ctx.restore();
}

let cellSize = 64;

function resizeCanvas() {
    const wrapper = $('l4-wrapper');
    if (!wrapper || !l4Canvas) return;
    const wW = wrapper.clientWidth;
    const wH = wrapper.clientHeight;

    // Calculate cell size to fit the grid inside wrapper with some padding
    const pad = 20;
    const maxCellW = Math.floor((wW - pad * 2) / L4.cols);
    const maxCellH = Math.floor((wH - pad * 2) / L4.rows);
    cellSize = Math.min(maxCellW, maxCellH, 80);
    cellSize = Math.max(cellSize, 28); // minimum

    l4Canvas.width = L4.cols * cellSize;
    l4Canvas.height = L4.rows * cellSize;

    // Center the canvas within the wrapper via CSS
    l4Canvas.style.width = l4Canvas.width + 'px';
    l4Canvas.style.height = l4Canvas.height + 'px';
}

function onL4Resize() {
    resizeCanvas();
    drawGrid();
}

function drawGrid() {
    if (!l4Ctx) return;
    const ctx = l4Ctx;
    const cs = cellSize;
    const t = currentTheme();

    ctx.clearRect(0, 0, l4Canvas.width, l4Canvas.height);

    for (let r = 0; r < L4.rows; r++) {
        for (let c = 0; c < L4.cols; c++) {
            const tile = L4.grid[gridIdx(r, c)];
            const x = c * cs;
            const y = r * cs;
            const gi = gridIdx(r, c);

            // Background per tile type
            switch (tile) {
                case TILE.WALL:
                    // drawn by drawWall
                    break;
                case TILE.TARGET:
                case TILE.PLAYER_ON_TARGET:
                    ctx.fillStyle = t.floorColor;
                    ctx.fillRect(x, y, cs, cs);
                    break;
                case TILE.BOX:
                    ctx.fillStyle = t.floorColor;
                    ctx.fillRect(x, y, cs, cs);
                    break;
                case TILE.BOX_ON_TARGET:
                    ctx.fillStyle = t.floorColor;
                    ctx.fillRect(x, y, cs, cs);
                    break;
                case TILE.PLAYER:
                    ctx.fillStyle = t.floorColor;
                    ctx.fillRect(x, y, cs, cs);
                    break;
                default:
                    ctx.fillStyle = t.floorColor;
                    ctx.fillRect(x, y, cs, cs);
                    break;
            }

            // Wall texture
            if (tile === TILE.WALL) {
                drawWall(ctx, x, y, cs, t);
            }

            // Floor accent
            if (tile === TILE.FLOOR) {
                ctx.fillStyle = t.floorAccent;
                ctx.fillRect(x + 2, y + 2, cs - 4, cs - 4);
            }

            // Grid lines (subtle)
            ctx.strokeStyle = 'rgba(255,255,255,0.06)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, cs, cs);

            // Draw tile content
            drawTileContent(ctx, tile, x, y, cs, gi, t);
        }
    }

    // Draw room name banner at top
    drawRoomBanner(ctx);

    // Draw roommate NPC on top of everything
    drawRoommate(ctx);
}

function drawWall(ctx, x, y, cs, t) {
    // Brick-like pattern with theme colors
    ctx.fillStyle = t.wallColor1;
    ctx.fillRect(x, y, cs, cs);
    ctx.strokeStyle = t.wallStroke;
    ctx.lineWidth = 1;
    const brickH = cs / 3;
    for (let row = 0; row < 3; row++) {
        const by = y + row * brickH;
        const offset = (row % 2 === 0) ? 0 : cs / 2;
        for (let bx = x - cs + offset; bx < x + cs; bx += cs / 2) {
            ctx.strokeRect(
                Math.max(bx, x), by,
                Math.min(bx + cs / 2, x + cs) - Math.max(bx, x), brickH
            );
        }
    }
}

function drawTileContent(ctx, tile, x, y, cs, gi, t) {
    const fontSize = Math.floor(cs * 0.6);
    ctx.font = `${fontSize}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const cx = x + cs / 2;
    const cy = y + cs / 2;

    // Determine box emoji for this grid index
    const boxEmoji = getBoxEmoji(gi);

    switch (tile) {
        case TILE.TARGET:
            // Diamond marker with theme color
            ctx.fillStyle = t.targetFill;
            ctx.beginPath();
            ctx.moveTo(cx, y + cs * 0.15);
            ctx.lineTo(x + cs * 0.85, cy);
            ctx.lineTo(cx, y + cs * 0.85);
            ctx.lineTo(x + cs * 0.15, cy);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = t.targetStroke;
            ctx.font = `${Math.floor(cs * 0.35)}px sans-serif`;
            ctx.fillText('✦', cx, cy);
            break;

        case TILE.BOX:
            // Themed box with furniture emoji
            drawBox(ctx, x, y, cs, t.boxColor1, t.boxColor2);
            ctx.fillStyle = '#fff';
            ctx.font = `${Math.floor(cs * 0.50)}px serif`;
            ctx.fillText(boxEmoji, cx, cy + 2);
            break;

        case TILE.BOX_ON_TARGET:
            // Green glow + themed done — show original furniture emoji with checkmark
            ctx.fillStyle = 'rgba(40, 200, 80, 0.20)';
            ctx.fillRect(x + 2, y + 2, cs - 4, cs - 4);
            drawBox(ctx, x, y, cs, t.boxDoneColor1, t.boxDoneColor2);
            ctx.fillStyle = '#fff';
            ctx.font = `${Math.floor(cs * 0.50)}px serif`;
            ctx.fillText(boxEmoji, cx, cy + 2);
            // Small checkmark in corner
            ctx.font = `${Math.floor(cs * 0.22)}px serif`;
            ctx.fillText('✅', x + cs * 0.80, y + cs * 0.20);
            break;

        case TILE.PLAYER:
        case TILE.PLAYER_ON_TARGET:
            if (tile === TILE.PLAYER_ON_TARGET) {
                ctx.fillStyle = t.targetFill;
                ctx.beginPath();
                ctx.arc(cx, cy, cs * 0.35, 0, Math.PI * 2);
                ctx.fill();
            }
            drawPlayer(ctx, cx, cy, cs);
            break;

        case TILE.FLOOR:
            break;
    }
}

function drawBox(ctx, x, y, cs, color1, color2) {
    const pad = cs * 0.12;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(ctx, x + pad + 3, y + pad + 3, cs - pad * 2, cs - pad * 2, 4);
    ctx.fill();
    // Body
    ctx.fillStyle = color1;
    roundRect(ctx, x + pad, y + pad, cs - pad * 2, cs - pad * 2, 4);
    ctx.fill();
    // Top highlight
    ctx.fillStyle = color2;
    roundRect(ctx, x + pad, y + pad, cs - pad * 2, (cs - pad * 2) * 0.3, 4);
    ctx.fill();
}

function drawPlayer(ctx, cx, cy, cs) {
    const r = cs * 0.32;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + r * 0.3 + 2, r * 0.7, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body
    ctx.fillStyle = '#4a90d9';
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.15, r * 0.6, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.fillStyle = '#ffcc88';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.45, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(cx - r * 0.15, cy - r * 0.5, r * 0.07, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.15, cy - r * 0.5, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
    // Smile
    ctx.strokeStyle = '#a06040';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.32, r * 0.15, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

// ── Room name banner (top of canvas) ─────────────────────────────────
function drawRoomBanner(ctx) {
    const map = currentMap();
    const t = map.theme;
    const cw = l4Canvas.width;

    // Semi-transparent bar at the top
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    const barH = Math.max(24, cellSize * 0.5);
    ctx.fillRect(0, 0, cw, barH);

    // Room name text
    const fs = Math.floor(barH * 0.55);
    ctx.font = `bold ${fs}px 'Roboto', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = t.targetStroke;
    ctx.fillText(map.name, cw / 2, barH / 2);

    // Hint text (smaller, below room name — only if there's space)
    if (barH < cellSize * 0.8) return;
    const hintFs = Math.floor(fs * 0.55);
    ctx.font = `${hintFs}px 'Roboto', sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillText(map.hint, cw / 2, barH - hintFs * 0.5);
}

// ── Item legend (show which emoji = which furniture) ────────────────
function drawItemLegend(ctx) {
    const map = currentMap();
    const labels = map.boxLabels || ['📦'];
    const cw = l4Canvas.width;
    const ch = l4Canvas.height;

    const legendH = Math.max(20, cellSize * 0.38);
    const y0 = ch - legendH;

    ctx.fillStyle = 'rgba(0,0,0,0.40)';
    ctx.fillRect(0, y0, cw, legendH);

    const fs = Math.floor(legendH * 0.6);
    ctx.font = `${fs}px 'Roboto', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';

    const text = labels.join('  ');
    ctx.fillText(text, cw / 2, y0 + legendH / 2);
}

// ══════════════════════════════════════════════════════════════════════
//  MOVEMENT LOGIC
// ══════════════════════════════════════════════════════════════════════

function tryMove(dr, dc) {
    if (!L4.active || L4.won) return;

    const pr = L4.playerR;
    const pc = L4.playerC;
    const nr = pr + dr;
    const nc = pc + dc;
    const nextTile = tileAt(nr, nc);

    // Can't walk into wall
    if (nextTile === TILE.WALL) {
        try { Audio.sfx.click(); } catch(e) {}
        return;
    }

    // Can't walk into roommate
    const rm = L4.roommate;
    if (rm.active && nr === rm.r && nc === rm.c) {
        showToast('🚶 Roommate is in the way!', 'bad');
        try { Audio.sfx.click(); } catch(e) {}
        return;
    }

    // Save state for undo BEFORE the move
    saveUndo();

    // Walking onto floor or target
    if (nextTile === TILE.FLOOR || nextTile === TILE.TARGET) {
        movePlayer(pr, pc, nr, nc);
        L4.moves++;
        L4.stamina--;
        updateHUDLevel4();
        moveRoommate();
        drawGrid();
        try { playStepSound(); } catch(e) {}
        // Check stamina
        if (L4.stamina <= 0) {
            endLevel4(false, 'stamina');
        }
        return;
    }

    // Pushing a box
    if (nextTile === TILE.BOX || nextTile === TILE.BOX_ON_TARGET) {
        const br = nr + dr;
        const bc = nc + dc;
        const behindBox = tileAt(br, bc);

        // Can only push into floor or target (or roommate — with penalty)
        const hitsRoommate = rm.active && br === rm.r && bc === rm.c;
        const behindPassable = behindBox === TILE.FLOOR || behindBox === TILE.TARGET;

        if (behindPassable || hitsRoommate) {
            if (hitsRoommate) {
                // Penalty: stamina -3, timer -2; shove roommate away
                L4.stamina = Math.max(0, L4.stamina - 3);
                L4.timer = Math.max(0, L4.timer - 2);
                shoveRoommate();
                // Play ouch sound and show roommate speech bubble
                try { Audio.sfx.roommateOuch(); } catch(e) {}
                const ouchLine = ROOMMATE_OUCH_LINES[Math.floor(Math.random() * ROOMMATE_OUCH_LINES.length)];
                showRoommateQuip(ouchLine);
                showToast('💥 Stamina -3, Time -2', 'bad');
                // Box lands on former roommate cell regardless of tile type
                // (roommate has been shoved away, treat cell as floor/target)
                const behindTile = tileAt(br, bc);
                // Update box position tracking
                const oldBoxGi = gridIdx(nr, nc);
                const newBoxGi = gridIdx(br, bc);
                const boxId = boxByPos.get(oldBoxGi);
                boxByPos.delete(oldBoxGi);
                if (boxId !== undefined) boxByPos.set(newBoxGi, boxId);

                L4.grid[gridIdx(br, bc)] = (behindTile === TILE.TARGET) ? TILE.BOX_ON_TARGET : TILE.BOX;
                const boxWasOnTarget = (nextTile === TILE.BOX_ON_TARGET);
                L4.grid[gridIdx(nr, nc)] = boxWasOnTarget ? TILE.TARGET : TILE.FLOOR;
                movePlayer(pr, pc, nr, nc);

                L4.moves++;
                L4.pushes++;
                L4.stamina--;
                updateHUDLevel4();
                moveRoommate();
                drawGrid();
                try { playPushSound(); } catch(e) {}

                if (checkWin()) { L4.won = true; setTimeout(() => endLevel4(true), 600); return; }
                if (L4.stamina <= 0) { endLevel4(false, 'stamina'); return; }
                if (L4.timer <= 0) { endLevel4(false, 'time'); return; }
                return;
            }

            // Normal push (no roommate collision)
            // Update box position tracking
            const oldBoxGi = gridIdx(nr, nc);
            const newBoxGi = gridIdx(br, bc);
            const boxId = boxByPos.get(oldBoxGi);
            boxByPos.delete(oldBoxGi);
            if (boxId !== undefined) boxByPos.set(newBoxGi, boxId);

            // Move box
            L4.grid[gridIdx(br, bc)] = (behindBox === TILE.TARGET) ? TILE.BOX_ON_TARGET : TILE.BOX;
            // Where box was — was it on a target?
            const boxWasOnTarget = (nextTile === TILE.BOX_ON_TARGET);
            L4.grid[gridIdx(nr, nc)] = boxWasOnTarget ? TILE.TARGET : TILE.FLOOR;

            // Move player onto where box was
            movePlayer(pr, pc, nr, nc);

            L4.moves++;
            L4.pushes++;
            L4.stamina--;
            updateHUDLevel4();
            moveRoommate();
            drawGrid();

            try { playPushSound(); } catch(e) {}

            // Check win first, then stamina
            if (checkWin()) {
                L4.won = true;
                setTimeout(() => endLevel4(true), 600);
                return;
            }
            if (L4.stamina <= 0) {
                endLevel4(false, 'stamina');
            }
            return;
        } else {
            // Can't push — blocked
            L4.history.pop(); // undo the save since move didn't happen
            try { Audio.sfx.click(); } catch(e) {}
            showToast('🚫 Can\'t push! Blocked.', 'bad');
            return;
        }
    }

    // Fallback — undo save if no move happened
    L4.history.pop();
}

function movePlayer(fromR, fromC, toR, toC) {
    // Remove player from old cell
    const oldTile = L4.grid[gridIdx(fromR, fromC)];
    L4.grid[gridIdx(fromR, fromC)] = (oldTile === TILE.PLAYER_ON_TARGET) ? TILE.TARGET : TILE.FLOOR;

    // Place player on new cell
    const newTile = L4.grid[gridIdx(toR, toC)];
    L4.grid[gridIdx(toR, toC)] = (newTile === TILE.TARGET) ? TILE.PLAYER_ON_TARGET : TILE.PLAYER;

    L4.playerR = toR;
    L4.playerC = toC;
}

// ── Undo ─────────────────────────────────────────────────────────────

function saveUndo() {
    L4.history.push({
        grid: [...L4.grid],
        playerR: L4.playerR,
        playerC: L4.playerC,
        moves: L4.moves,
        pushes: L4.pushes,
        boxByPos: new Map(boxByPos),  // snapshot box positions
        roommateR: L4.roommate.r,     // snapshot roommate position
        roommateC: L4.roommate.c,
    });
    // Limit history to prevent memory bloat
    if (L4.history.length > 500) L4.history.shift();
}

function undoMove() {
    if (L4.history.length === 0) {
        showToast('No moves to undo', 'bad');
        return;
    }
    const snap = L4.history.pop();
    L4.grid = snap.grid;
    L4.playerR = snap.playerR;
    L4.playerC = snap.playerC;
    L4.moves = snap.moves;
    L4.pushes = snap.pushes;
    boxByPos = snap.boxByPos;  // restore box positions
    // Restore roommate position
    if (L4.roommate.active && snap.roommateR !== undefined) {
        L4.roommate.r = snap.roommateR;
        L4.roommate.c = snap.roommateC;
    }
    // Stamina is NOT restored — moving costs energy no matter what
    L4.stamina--;
    updateHUDLevel4();
    drawGrid();
    try { Audio.sfx.click(); } catch(e) {}
    if (L4.stamina <= 0) {
        endLevel4(false, 'stamina');
    }
}

function resetCurrentMap() {
    L4.history = [];
    L4.moves = 0;
    L4.pushes = 0;
    // Resetting the room costs 10 stamina as a penalty
    L4.stamina = Math.max(0, L4.stamina - 10);
    loadMap(L4.mapIndex);  // also rebuilds boxEmojiMap
    updateHUDLevel4();
    drawGrid();
    showToast('🔄 Room reset (stamina -10)', 'info');
    try { Audio.sfx.click(); } catch(e) {}
    if (L4.stamina <= 0) {
        endLevel4(false, 'stamina');
    }
}

// ── Win check ────────────────────────────────────────────────────────

function checkWin() {
    // Win when no TILE.TARGET or TILE.PLAYER_ON_TARGET remains that doesn't have a box
    // i.e. all targets are covered by boxes (BOX_ON_TARGET)
    for (let i = 0; i < L4.grid.length; i++) {
        if (L4.grid[i] === TILE.TARGET || L4.grid[i] === TILE.PLAYER_ON_TARGET) {
            return false;
        }
    }
    return true;
}

// ══════════════════════════════════════════════════════════════════════
//  INPUT HANDLING
// ══════════════════════════════════════════════════════════════════════

function handleL4Key(e) {
    if (!L4.active) return;

    switch (e.key) {
        case 'ArrowUp':    case 'w': case 'W': e.preventDefault(); tryMove(-1,  0); break;
        case 'ArrowDown':  case 's': case 'S': e.preventDefault(); tryMove( 1,  0); break;
        case 'ArrowLeft':  case 'a': case 'A': e.preventDefault(); tryMove( 0, -1); break;
        case 'ArrowRight': case 'd': case 'D': e.preventDefault(); tryMove( 0,  1); break;
        case 'z': case 'Z':
            if (e.ctrlKey || e.metaKey) { e.preventDefault(); undoMove(); }
            else { undoMove(); }
            break;
        case 'r': case 'R':
            if (!e.ctrlKey && !e.metaKey) { e.preventDefault(); resetCurrentMap(); }
            break;
    }
}

// Touch / swipe support
let touchStartX = 0, touchStartY = 0;

function handleTouchStart(e) {
    e.preventDefault();
    const t = e.touches[0];
    touchStartX = t.clientX;
    touchStartY = t.clientY;
}

function handleTouchEnd(e) {
    e.preventDefault();
    if (!e.changedTouches.length) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    if (Math.max(absDx, absDy) < 20) return; // too small — ignore

    if (absDx > absDy) {
        tryMove(0, dx > 0 ? 1 : -1);
    } else {
        tryMove(dy > 0 ? 1 : -1, 0);
    }
}

// ══════════════════════════════════════════════════════════════════════
//  HUD UPDATE
// ══════════════════════════════════════════════════════════════════════

function updateHUDLevel4() {
    $('hud-score').textContent = `${L4.moves}`;
    $('hud-timer').textContent = L4.timer;
    const pct = (L4.timer / L4.maxTime) * 100;
    $('timer-bar').style.width = pct + '%';
    $('timer-bar').classList.toggle('warning', L4.timer <= 30);

    // Money slot → room name, Energy slot → stamina
    const map = currentMap();
    $('hud-money').textContent = `${L4.mapIndex + 1}/${SOKOBAN_MAPS.length}`;
    $('hud-energy').textContent = `${L4.stamina}`;
}

// ══════════════════════════════════════════════════════════════════════
//  LEVEL END
// ══════════════════════════════════════════════════════════════════════

function endLevel4(won, reason) {
    L4.active = false;
    clearInterval(L4.interval);
    try { Audio.stopBGM(); } catch(e) {}

    if (won) {
        try { Audio.sfx.levelWin(); } catch(e) {}
    } else {
        try { Audio.sfx.levelLose(); } catch(e) {}
    }

    setTimeout(() => {
        const mapName = currentMap().name;
        if (won) {
            const isLastMap = (L4.mapIndex >= SOKOBAN_MAPS.length - 1);
            $('result-icon').textContent = '🎉';
            $('result-title').textContent = isLastMap ? '🏆 ALL ROOMS COMPLETE!' : `✅ ${mapName} DONE!`;
            $('result-title').className = 'win';
            $('result-msg').textContent = isLastMap
                ? `Amazing! All rooms furnished. Your Ontario rental is move-in ready!`
                : `All furniture in ${mapName} is in place — ready for the next room?`;

            $('result-ads-found').textContent = `${L4.moves} moves`;
            $('result-time').textContent = `${L4.timer}s`;
            $('result-money').textContent = `💪 ${L4.stamina}`;
            $('result-energy').textContent = `${L4.pushes} pushes`;

            if (isLastMap) {
                $('btn-retry').textContent = '🔄 PLAY AGAIN';
                $('btn-retry').style.display = 'inline-block';
                $('btn-next-level').textContent = 'NEXT LEVEL ➜';
                $('btn-next-level').style.display = 'inline-block';
            } else {
                $('btn-retry').textContent = '🔄 RETRY';
                $('btn-retry').style.display = 'inline-block';
                $('btn-next-level').textContent = 'NEXT ROOM ➜';
                $('btn-next-level').style.display = 'inline-block';
            }
        } else {
            // ── Lose condition ──
            if (reason === 'stamina') {
                $('result-icon').textContent = '😩';
                $('result-title').textContent = 'EXHAUSTED!';
                $('result-title').className = 'lose';
                $('result-msg').textContent = `Moving is hard work… You're completely exhausted!`;
            } else {
                // reason === 'time' or default
                $('result-icon').textContent = '🌙';
                $('result-title').textContent = 'IT\'S DARK!';
                $('result-title').className = 'lose';
                $('result-msg').textContent = `It's dark and the neighbours are complaining about the noise! Try again tomorrow…`;
            }

            $('result-ads-found').textContent = `${L4.moves} moves`;
            $('result-time').textContent = reason === 'stamina' ? `${L4.timer}s` : `0s`;
            $('result-money').textContent = `💪 ${L4.stamina}`;
            $('result-energy').textContent = `${L4.pushes} pushes`;

            $('btn-retry').textContent = '🔄 TRY AGAIN';
            $('btn-retry').style.display = 'inline-block';
            $('btn-next-level').style.display = 'none';
        }

        // Update stat labels
        const statLabels = document.querySelectorAll('#result-overlay .stat-label');
        if (statLabels.length >= 4) {
            statLabels[0].textContent = 'Moves';
            statLabels[1].textContent = 'Time';
            statLabels[2].textContent = 'Stamina';
            statLabels[3].textContent = 'Pushes';
        }

        $('result-overlay').classList.add('active');
    }, 500);
}

// ══════════════════════════════════════════════════════════════════════
//  AUDIO HELPERS
// ══════════════════════════════════════════════════════════════════════

function playStepSound() {
    if (typeof Audio === 'undefined' || !Audio.sfx) return;
    try { Audio.sfx.click(); } catch(e) {}
}

function playPushSound() {
    // A heavier sound for pushing
    if (typeof Audio === 'undefined') return;
    try {
        // Reuse existing SFX or just click
        if (Audio.sfx && Audio.sfx.furnitureMove) {
            Audio.sfx.furnitureMove();
        } else if (Audio.sfx && Audio.sfx.click) {
            Audio.sfx.click();
        }
    } catch(e) {}
}

// ══════════════════════════════════════════════════════════════════════
//  MAIN.JS HOOKS — handle "next level" inside Level 4 sub-levels
// ══════════════════════════════════════════════════════════════════════

// Override btn-next-level behaviour when inside Level 4 Sokoban
// This is handled via main.js checking G.level === 4, so we add
// a helper that main.js can call.
function advanceLevel4Map() {
    L4.mapIndex++;
    if (L4.mapIndex >= SOKOBAN_MAPS.length) {
        // All Sokoban rooms done — advance to Level 5!
        L4.mapIndex = 0;
        cleanupLevel4();
        if (typeof showLevel5Intro === 'function') {
            G.level = 5;
            showLevel5Intro();
        } else {
            showLevel4Intro();  // fallback
        }
        return;
    }
    // Next sub-level — keep timer & stamina
    $('result-overlay').classList.remove('active');
    startLevel4(true);
}

// ══════════════════════════════════════════════════════════════════════
//  INTRO BUTTON BINDING
// ══════════════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
    const btnBeginL4 = $('btn-begin-l4');
    if (btnBeginL4) {
        btnBeginL4.addEventListener('click', () => {
            try { Audio.sfx.click(); } catch(e) {}
            $('level4-intro').classList.remove('active');
            startLevel4();
        });
    }
});
