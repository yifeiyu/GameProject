// ==================== LEVEL 2: ROOM INSPECTION (Multi-Room) ====================

let l2CurrentRoom = null;   // reference to current L2_ROOMS[i]

function showLevel2Intro() {
    $('hud-level').textContent = 'LEVEL 2';
    $('level2-intro').classList.add('active');
}

function cleanupLevel2() {
    $('room-container').classList.remove('active');
    $('room-container').querySelectorAll('.hotspot-area, .found-marker, .wrong-marker').forEach(el => el.remove());
    $('knowledge-popup').classList.remove('active');
    $('kp-backdrop').classList.remove('active');
    $('level2-intro').classList.remove('active');
    // Reset all hotspot found states across all rooms
    L2_ROOMS.forEach(room => room.hotspots.forEach(hs => hs.found = false));
    $('room-container').removeEventListener('click', onRoomMissClick);
    l2CurrentRoom = null;
}

function startLevel2() {
    G.l2Active = true;
    G.l2Timer = G.l2MaxTime;
    G.l2CluesFound = 0;
    G.l2RoomIndex = 0;
    G.l2TotalClues = L2_TOTAL_CLUES;
    G.level = 2;

    $('hud-level').textContent = 'LEVEL 2';
    document.querySelector('.hud-right .hud-item:first-child .hud-label').textContent = 'Clues Found';
    document.querySelector('.hud-right .hud-item:first-child .hud-icon').textContent = '🔍';

    updateHUDLevel2();
    Audio.startBGM2();

    loadRoom(0);

    // Start the shared timer (runs across all rooms)
    G.interval = setInterval(() => {
        if (!G.l2Active) return;
        G.l2Timer--;
        updateHUDLevel2();
        if (G.l2Timer <= 10 && G.l2Timer > 0) Audio.sfx.timerWarning();
        if (G.l2Timer <= 0) endLevel2(false);
    }, 1000);
}

// ==================== ROOM LOADING ====================

function loadRoom(roomIndex) {
    const container = $('room-container');

    // Clear previous hotspots / markers but keep container active
    container.querySelectorAll('.hotspot-area, .found-marker, .wrong-marker').forEach(el => el.remove());
    container.removeEventListener('click', onRoomMissClick);

    const room = L2_ROOMS[roomIndex];
    l2CurrentRoom = room;
    G.l2RoomIndex = roomIndex;

    // Swap room image
    const img = $('room-bg');
    img.src = room.image;

    container.classList.add('active');

    function placeHotspots() {
        const contRect = container.getBoundingClientRect();

        const imgNatW = img.naturalWidth || REF_W;
        const imgNatH = img.naturalHeight || REF_H;
        const contW = contRect.width;
        const contH = contRect.height;

        const imgAspect = imgNatW / imgNatH;
        const contAspect = contW / contH;
        let dispW, dispH, offX, offY;

        if (contAspect > imgAspect) {
            dispH = contH;
            dispW = contH * imgAspect;
            offX = (contW - dispW) / 2;
            offY = 0;
        } else {
            dispW = contW;
            dispH = contW / imgAspect;
            offX = 0;
            offY = (contH - dispH) / 2;
        }

        const scaleX = dispW / REF_W;
        const scaleY = dispH / REF_H;

        room.hotspots.forEach(hs => {
            if (hs.found) return;

            const area = document.createElement('div');
            area.className = 'hotspot-area';
            area.dataset.hotspotId = hs.id;
            area.style.left = (offX + hs.x * scaleX) + 'px';
            area.style.top = (offY + hs.y * scaleY) + 'px';
            area.style.width = (hs.w * scaleX) + 'px';
            area.style.height = (hs.h * scaleY) + 'px';

            area.addEventListener('click', (e) => {
                e.stopPropagation();
                onHotspotClick(hs, area);
            });

            container.appendChild(area);
        });

        container.addEventListener('click', onRoomMissClick);
    }

    if (img.complete && img.src.includes(room.image)) {
        placeHotspots();
    } else {
        img.addEventListener('load', placeHotspots, { once: true });
    }
}

// ==================== HOTSPOT INTERACTION ====================

function onHotspotClick(hs, areaEl) {
    if (!G.l2Active || hs.found) return;
    hs.found = true;
    G.l2CluesFound++;
    G.l2Active = false;  // pause during knowledge popup

    // Play per-hotspot sound effects
    if (hs.sfx === 'drill') {
        Audio.sfx.windowOpen();
        setTimeout(() => Audio.sfx.drillNoise(), 400);
    } else if (hs.sfx === 'faucet') {
        Audio.sfx.faucetDrip();
    } else if (hs.sfx === 'furnitureMove') {
        Audio.sfx.furnitureMove();
    } else if (hs.sfx === 'girlScream') {
        Audio.sfx.girlScream();
    }
    Audio.sfx.clueFound();

    // Show found marker
    const container = $('room-container');
    const rect = areaEl.getBoundingClientRect();
    const contRect = container.getBoundingClientRect();
    const marker = document.createElement('div');
    marker.className = 'found-marker';
    marker.style.left = (rect.left - contRect.left + rect.width / 2) + 'px';
    marker.style.top = (rect.top - contRect.top + rect.height / 2) + 'px';
    container.appendChild(marker);

    areaEl.remove();

    updateHUDLevel2();
    showFlash('good');
    showToast('🔍 Clue found! "' + hs.title + '"', 'good');

    // Show knowledge popup after a short delay
    setTimeout(() => {
        $('kp-icon').textContent = hs.icon;
        $('kp-title').textContent = hs.title;
        // Show evidence image if hotspot has one
        const kpImg = $('kp-image');
        if (hs.image) {
            kpImg.src = hs.image;
            kpImg.style.display = 'block';
        } else {
            kpImg.style.display = 'none';
        }
        $('kp-text').textContent = hs.text;
        $('kp-tip').textContent = hs.tip;
        $('kp-backdrop').classList.add('active');
        $('knowledge-popup').classList.add('active');
    }, 800);
}

function onRoomMissClick(e) {
    if (!G.l2Active) return;
    if (e.target.closest('.hotspot-area') || e.target.closest('.found-marker')) return;

    G.l2Timer = Math.max(0, G.l2Timer - 5);
    Audio.sfx.wrongClick();
    showFlash('bad');

    const penalty = document.createElement('div');
    penalty.className = 'penalty-text';
    penalty.textContent = '-5s';
    penalty.style.left = e.clientX + 'px';
    penalty.style.top = e.clientY + 'px';
    penalty.style.transform = 'translate(-50%, -50%)';
    document.body.appendChild(penalty);
    setTimeout(() => penalty.remove(), 1000);

    const container = $('room-container');
    const contRect = container.getBoundingClientRect();
    const wrongMark = document.createElement('div');
    wrongMark.className = 'wrong-marker';
    wrongMark.textContent = '✕';
    wrongMark.style.left = (e.clientX - contRect.left) + 'px';
    wrongMark.style.top = (e.clientY - contRect.top) + 'px';
    container.appendChild(wrongMark);
    setTimeout(() => wrongMark.remove(), 800);

    updateHUDLevel2();
    showToast('❌ Nothing here! -5 seconds', 'bad');

    if (G.l2Timer <= 0) endLevel2(false);
}

// ==================== ROOM ADVANCE (called from main.js after knowledge popup dismiss) ====================

function advanceRoom() {
    // Check if all clues found across all rooms
    if (G.l2CluesFound >= G.l2TotalClues) {
        setTimeout(() => endLevel2(true), 300);
        return;
    }

    // Check if current room is done -> move to next room
    const currentRoom = L2_ROOMS[G.l2RoomIndex];
    const roomDone = currentRoom.hotspots.every(hs => hs.found);

    if (roomDone && G.l2RoomIndex < L2_ROOMS.length - 1) {
        // Transition to next room - timer carries over
        showToast('📸 Moving to the next room...', 'good');
        setTimeout(() => {
            loadRoom(G.l2RoomIndex + 1);
            G.l2Active = true;
        }, 600);
    } else {
        // More hotspots in this room, just resume
        G.l2Active = true;
    }
}

// ==================== END LEVEL 2 ====================

function endLevel2(won) {
    G.l2Active = false;
    clearInterval(G.interval);
    Audio.stopBGM();

    $('room-container').removeEventListener('click', onRoomMissClick);

    if (won) {
        Audio.sfx.levelWin();
    } else {
        Audio.sfx.levelLose();
    }

    setTimeout(() => {
        if (won) {
            $('result-icon').textContent = '🎉';
            $('result-title').textContent = 'LEVEL 2 COMPLETE!';
            $('result-title').className = 'win';
            $('result-msg').textContent = 'Great detective work! You found all the hidden problems in the apartment. You\'re becoming a rental survival expert!';
        } else {
            $('result-icon').textContent = '😵';
            $('result-title').textContent = "TIME'S UP!";
            $('result-title').className = 'lose';
            $('result-msg').textContent = 'You ran out of time! Only found ' + G.l2CluesFound + ' of ' + G.l2TotalClues + ' clues. Some apartment problems went unnoticed...';
        }
        $('btn-retry').textContent = 'PLAY AGAIN';
        $('btn-retry').style.display = 'inline-block';
        // If player won level 2, offer next level (Level 3)
        if (won) {
            $('btn-next-level').textContent = 'NEXT LEVEL ➜';
            $('btn-next-level').style.display = 'inline-block';
        } else {
            $('btn-next-level').style.display = 'none';
        }

        $('result-ads-found').textContent = G.l2CluesFound + ' / ' + G.l2TotalClues;
        $('result-time').textContent = G.l2Timer + 's';
        $('result-money').textContent = '$' + G.money.toLocaleString();
        $('result-energy').textContent = G.energy;

        document.querySelectorAll('.result-overlay .stat-box')[0].querySelector('.stat-label').textContent = 'Clues Found';

        $('result-overlay').classList.add('active');
    }, 500);
}
