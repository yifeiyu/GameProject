// ==================== LEVEL 3: CONTRACT SCAN (Illegal Terms) ====================

// Diagnostic: log on script load so we know the file is being executed
try { console.log('[L3] level3.js loaded'); } catch (e) { /* ignore */ }

function showLevel3Intro() {
    // Clean up any Level 2 UI if present
    if (typeof cleanupLevel2 === 'function') {
        cleanupLevel2();
    }
    // Stop any Level 2 BGM
    if (Audio && typeof Audio.stopBGM === 'function') Audio.stopBGM();

    $('hud-level').textContent = 'LEVEL 3';
    // Hide the room container (in case cleanup didn't)
    const rc = $('room-container'); if (rc) rc.classList.remove('active');
    $('level3-intro').classList.add('active');
}

function renderContract() {
        // Render the contract by splitting a single full HTML string into equal-height pages
        const container = $('contract-container');

        // If the page author has provided a full contract HTML string, use it.
        // The user can set window.FULL_CONTRACT_HTML to the full HTML (including illegal-term spans)
        const fullHtml = window.FULL_CONTRACT_HTML || null;

        // Fallback HTML (short sample) if user doesn't supply FULL_CONTRACT_HTML
        const fallbackHtml = `
            <div class="contract-title"><strong>Residential Tenancy Agreement — Sample</strong></div>
            <div class="contract-heading">Part A – General</div>
            <div class="contract-subsection">1. Parties</div>
            <p>Landlord: Michael Thompson<br>Tenant: __________________________</p>
            <div class="contract-subsection">2. Rental Unit</div>
            <p>123 Maple Ave, Unit 4B, Toronto, ON</p>
            <div class="contract-subsection">3. Term</div>
            <p>Start Date: __________ — Month-to-Month tenancy unless otherwise specified.</p>
            <div class="contract-subsection">4. Rent</div>
            <p>Monthly Rent: $________ due on the 1st of each month.</p>
            <div class="contract-subsection">5. Rent Payment</div>
            <p>Tenant is required to pay rent by the method specified by the Landlord.<br>
            "<span class=\"illegal-term\" data-idx=\"3\">Tenant is required to provide 12 post-dated cheques upon signing.</span>"</p>
            <div class="contract-subsection">6. Utilities</div>
            <p>Tenant is responsible for utilities except as noted.</p>
            <div class="contract-subsection">7. Security Deposit</div>
            <p>"<span class=\"illegal-term\" data-idx=\"1\">Tenant agrees to pay a security deposit equal to 3 months' rent.</span>"</p>
            <div class="contract-subsection">9. Smoking & Pets</div>
            <p>Smoking rules: __________________<br>
            "<span class=\"illegal-term\" data-idx=\"0\">No pets of any kind are allowed in the unit at any time.</span>"</p>
            <div class="contract-heading">Part B – Use, Maintenance & Entry</div>
            <div class="contract-subsection">11. Maintenance</div>
            <p>"<span class=\"illegal-term\" data-idx=\"4\">Tenant is solely responsible for maintaining the rental unit in a good state of repair and complying with health and safety standards.</span>"</p>
            <div class="contract-subsection">13. Landlord Entry</div>
            <p>"<span class=\"illegal-term\" data-idx=\"2\">Landlord reserves the right to enter for inspection at any time.</span>"</p>
            <div class="contract-subsection">14. Rent Increases</div>
            <p>"<span class=\"illegal-term\" data-idx=\"5\">The Landlord reserves the right to increase the monthly rent by 10% every six months to adjust for market inflation.</span>"</p>
            <div class="contract-subsection">15. Additional Terms</div>
            <p>15.1 Guests: "<span class=\"illegal-term\" data-idx=\"6\">No overnight guests allowed. Extra guests will cost $50/night.</span>"</p>
        `;

        const sourceHtml = fullHtml || fallbackHtml;

        function splitHtmlIntoPages(html, containerEl) {
            const pages = [];

            // Determine available height for content inside `.contract-paper` (account for padding)
            const style = getComputedStyle(containerEl);
            const containerHeight = containerEl.clientHeight || Math.floor(window.innerHeight * 0.7);
            const paddingTop = parseFloat(style.paddingTop || 0);
            const paddingBottom = parseFloat(style.paddingBottom || 0);
            const maxContentHeight = Math.max(100, Math.floor(containerHeight - paddingTop - paddingBottom));

            // Create an offscreen measuring wrapper
            const measurer = document.createElement('div');
            measurer.style.width = Math.max(300, containerEl.clientWidth) + 'px';
            measurer.style.position = 'absolute';
            measurer.style.left = '-9999px';
            measurer.style.top = '0';
            measurer.style.visibility = 'hidden';
            measurer.style.pointerEvents = 'none';
            document.body.appendChild(measurer);

            // Parse incoming HTML into nodes
            const source = document.createElement('div');
            source.innerHTML = html;
            const nodes = Array.from(source.childNodes);

            let currentPage = document.createElement('div');
            currentPage.className = 'contract-page';
            measurer.appendChild(currentPage);

            nodes.forEach((node) => {
                // clone node for measurement
                const clone = node.cloneNode(true);
                currentPage.appendChild(clone);

                // measure
                if (currentPage.scrollHeight > maxContentHeight) {
                    // remove the last node from current page
                    currentPage.removeChild(clone);
                    // push the current page HTML
                    pages.push(currentPage.innerHTML);
                    // start a new page and add the clone there
                    currentPage = document.createElement('div');
                    currentPage.className = 'contract-page';
                    measurer.appendChild(currentPage);
                    currentPage.appendChild(clone);
                }
            });

            // push last page
            pages.push(currentPage.innerHTML);

            // cleanup
            measurer.remove();
            return pages;
        }

        // Create pages by splitting the single HTML.
        // Wait until the contract container has a stable, non-trivial height before measuring.
        function waitForContainerReady(cb) {
            const MIN_H = 220; // reasonable minimal page height
            let attempts = 0;
            let done = false;

            // fallback: if layout doesn't stabilize quickly, proceed after 80ms
            const fallbackTimer = setTimeout(() => {
                if (!done) {
                    done = true;
                    console.debug('[L3] fallback timer fired — proceeding with pagination');
                    requestAnimationFrame(() => cb());
                }
            }, 80);

            function tick() {
                attempts++;
                const h = container.clientHeight;
                // If height is acceptable or we've tried many frames, proceed
                if (h >= MIN_H || attempts > 40) {
                    if (!done) {
                        done = true;
                        clearTimeout(fallbackTimer);
                        // give one microtask to ensure layout finalized
                        requestAnimationFrame(() => cb());
                    }
                } else {
                    requestAnimationFrame(tick);
                }
            }
            requestAnimationFrame(tick);
        }

        waitForContainerReady(() => {
            // Debug: log container size and timing
            console.debug('[L3] container clientHeight before split:', container.clientHeight);
            const pages = splitHtmlIntoPages(sourceHtml, container);
            container._contractPages = pages;
            container._contractPageIndex = 0;

            function renderPage(idx) {
            const pages = container._contractPages;
            container.innerHTML = pages[idx];

            // ===== CRITICAL: assign correct 0-based data-idx to every .illegal-term =====
            // contract_full.js may or may not have succeeded (IIFE scope issues with const).
            // We do the authoritative text-matching here where illegalTerms is guaranteed reachable.
            (function assignDataIdx() {
                function norm(s) { return (s||'').toLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim(); }
                const spans = container.querySelectorAll('.illegal-term');
                spans.forEach(el => {
                    // ALWAYS reassign via text matching — raw HTML may have wrong (1-based) indices
                    const text = norm(el.textContent);
                    let bestIdx = -1, bestScore = 0;
                    for (let k = 0; k < illegalTerms.length; k++) {
                        const phrase = norm(illegalTerms[k].phrase);
                        if (!phrase) continue;
                        if (text === phrase || text.indexOf(phrase) !== -1 || phrase.indexOf(text) !== -1) {
                            bestIdx = k; bestScore = 1; break;
                        }
                        const tW = new Set(text.split(' ').filter(Boolean));
                        const pW = new Set(phrase.split(' ').filter(Boolean));
                        let common = 0; tW.forEach(w => { if (pW.has(w)) common++; });
                        const union = new Set([...tW, ...pW]).size || 1;
                        const sc = common / union;
                        if (sc > bestScore) { bestScore = sc; bestIdx = k; }
                    }
                    if (bestIdx >= 0 && bestScore >= 0.35) {
                        el.setAttribute('data-idx', String(bestIdx));
                        if (window.L3_DEBUG) console.log('[L3] renderPage assigned data-idx=' + bestIdx + ' to:', el.textContent.slice(0,60));
                    } else {
                        console.warn('[L3] renderPage could not match .illegal-term:', el.textContent.slice(0,60));
                    }
                });
            })();

            // Restore "found" state for previously found clauses on this page
            if (typeof l3FoundSet !== 'undefined' && l3FoundSet.size > 0) {
                container.querySelectorAll('.illegal-term').forEach(el => {
                    const i = parseInt(el.getAttribute('data-idx'), 10);
                    if (!Number.isNaN(i) && l3FoundSet.has(i)) {
                        el.classList.add('found', 'highlighted-bg');
                    }
                });
            }

            // Remove any transient debug overlays or candidate boxes left over from previous pages
            // so the new page appears normal. These elements are appended to document.body for
            // debugging and should not persist across pagination.
            try {
                Array.from(document.querySelectorAll('.l3-debug-box, .l3-candidate-box, #l3-debug, #l3-visual-badge')).forEach(el => el.remove());
            } catch (e) { /* ignore */ }
            // pager controls
            const pager = document.createElement('div');
            pager.className = 'contract-pager';
            pager.innerHTML = `<button id="contract-prev">◀ Prev</button><span id="contract-page-indicator">${idx+1} / ${pages.length}</span><button id="contract-next">Next ▶</button>`;
            container.appendChild(pager);

            // attach handlers (use event delegation)
            const prevBtn = pager.querySelector('#contract-prev');
            const nextBtn = pager.querySelector('#contract-next');
            prevBtn.disabled = idx === 0;
            nextBtn.disabled = idx === pages.length - 1;

            prevBtn.addEventListener('click', (ev) => {
                ev.stopPropagation(); ev.preventDefault();
                container._contractPageIndex = Math.max(0, container._contractPageIndex - 1);
                renderPage(container._contractPageIndex);
                // reset highlighter visual state
                if (hlCtx) hlCtx.clearRect(0,0,hlCanvas.width, hlCanvas.height);
                strokePoints = [];
            });
            nextBtn.addEventListener('click', (ev) => {
                ev.stopPropagation(); ev.preventDefault();
                container._contractPageIndex = Math.min(pages.length - 1, container._contractPageIndex + 1);
                renderPage(container._contractPageIndex);
                if (hlCtx) hlCtx.clearRect(0,0,hlCanvas.width, hlCanvas.height);
                strokePoints = [];
            });

            // make sure overlay sizing is updated (set width/height and position)
            if (hlCanvas && hlAttachedContainer) {
                const rect = container.getBoundingClientRect();
                const cssW = Math.max(1, Math.floor(rect.width));
                const cssH = Math.max(1, Math.floor(rect.height));
                const DPR = window.devicePixelRatio || 1;
                hlCanvas.width = Math.max(1, Math.floor(cssW * DPR));
                hlCanvas.height = Math.max(1, Math.floor(cssH * DPR));
                hlCanvas.style.width = cssW + 'px';
                hlCanvas.style.height = cssH + 'px';
                hlCanvas.style.left = rect.left + 'px';
                hlCanvas.style.top = rect.top + 'px';
                // Re-apply DPR scale + stroke style (setting canvas.width resets context)
                if (hlCtx) {
                    hlCtx.setTransform(1,0,0,1,0,0);
                    hlCtx.scale(DPR, DPR);
                    hlCtx.lineWidth = L3_BRUSH * L3_VISUAL_MULT;
                    hlCtx.strokeStyle = 'rgba(255,235,59,0.24)';
                    hlCtx.lineCap = 'round';
                    hlCtx.lineJoin = 'round';
                    hlCtx.globalCompositeOperation = 'multiply';
                    hlCtx.shadowBlur = 3;
                    hlCtx.shadowColor = 'rgba(255,235,59,0.06)';
                }
            }
        }

            // render initial page
                renderPage(0);

                // If debug mode is active, draw persistent red outlines around illegal-term elements
                if (window.L3_DEBUG) {
                    try {
                        console.debug('[L3] drawing debug outlines for illegal-term elements');
                        const terms = Array.from(document.querySelectorAll('.illegal-term'));
                        terms.forEach((el) => {
                            const r = el.getBoundingClientRect();
                            const s = document.createElement('div');
                            s.className = 'l3-debug-box';
                            s.style.position = 'absolute';
                            s.style.left = (r.left) + 'px';
                            s.style.top = (r.top) + 'px';
                            s.style.width = (r.width) + 'px';
                            s.style.height = (r.height) + 'px';
                            s.style.border = '2px dashed rgba(255,0,0,0.95)';
                            s.style.zIndex = 12000;
                            s.style.pointerEvents = 'auto';
                            s.title = 'illegal-term idx=' + (el.getAttribute('data-idx') || 'n/a') + ' — click to remove';
                            s.addEventListener('click', () => s.remove());
                            document.body.appendChild(s);
                        });
                    } catch (e) { console.log('[L3] debug outlines failed', e); }
                }

                // Debug overlay: show measured sizes and pages info briefly
                try {
                    const info = document.createElement('div');
                    info.id = 'l3-debug';
                    info.style.position = 'fixed';
                    info.style.right = '12px';
                    info.style.top = '80px';
                    info.style.background = 'rgba(0,0,0,0.7)';
                    info.style.color = '#fff';
                    info.style.padding = '8px 10px';
                    info.style.fontSize = '12px';
                    info.style.zIndex = 10000;
                    info.style.borderRadius = '6px';
                    info.innerText = `[L3 DEBUG]\ncontainerH=${container.clientHeight}\npages=${pages.length}`;
                    document.body.appendChild(info);
                    setTimeout(() => { const el = document.getElementById('l3-debug'); if (el) el.remove(); }, 7000);
                    console.log('[L3] pages created:', pages.length);
                } catch (e) { console.warn('[L3] debug overlay failed', e); }

            // ensure highlighter overlay sizing is refreshed after first render
            if (hlCanvas && hlAttachedContainer) {
                const rect = container.getBoundingClientRect();
                const cssW = Math.max(1, Math.floor(rect.width));
                const cssH = Math.max(1, Math.floor(rect.height));
                const DPR = window.devicePixelRatio || 1;
                hlCanvas.width = Math.max(1, Math.floor(cssW * DPR));
                hlCanvas.height = Math.max(1, Math.floor(cssH * DPR));
                hlCanvas.style.width = cssW + 'px';
                hlCanvas.style.height = cssH + 'px';
                hlCanvas.style.left = rect.left + 'px';
                hlCanvas.style.top = rect.top + 'px';
                if (hlCtx) {
                    hlCtx.setTransform(1,0,0,1,0,0);
                    hlCtx.scale(DPR, DPR);
                    hlCtx.lineWidth = L3_BRUSH * L3_VISUAL_MULT;
                    hlCtx.strokeStyle = 'rgba(255,235,59,0.24)';
                    hlCtx.lineCap = 'round';
                    hlCtx.lineJoin = 'round';
                    hlCtx.globalCompositeOperation = 'multiply';
                    hlCtx.shadowBlur = 3;
                    hlCtx.shadowColor = 'rgba(255,235,59,0.06)';
                }
            }
        });
    }

let l3ContainerEl = null;
let l3Active = false;

function updateHUDLevel3() {
    $('hud-money').textContent = `$${G.money.toLocaleString()}`;
    $('hud-energy').textContent = G.energy;
    $('hud-score').textContent = `${G.l3Found} / ${L3_REQUIRED_FOUND}`;
    $('hud-timer').textContent = G.l3Timer;
    const pct = (G.l3Timer / G.l3MaxTime) * 100;
    $('timer-bar').style.width = pct + '%';
    $('timer-bar').classList.toggle('warning', G.l3Timer <= 10);
}

function startLevel3() {
    try { console.log('[L3] startLevel3() called'); } catch (e) {}
    // force debug on when starting Level 3 to help diagnose detection issues
    window.L3_DEBUG = true;
    try { console.log('[L3] window.L3_DEBUG set true'); } catch (e) {}
    // initialize
    clearInterval(G.interval);
    G.level = 3;
    G.l3Timer = G.l3MaxTime;
    G.l3Found = 0;
    G.l3TotalTerms = typeof L3_TOTAL_TERMS !== 'undefined' ? L3_TOTAL_TERMS : illegalTerms.length;
    G.l3Active = true;
    // Track which clause indices have been found (persists across pagination)
    if (typeof l3FoundSet === 'undefined' || !(l3FoundSet instanceof Set)) {
        window.l3FoundSet = new Set();
    } else {
        l3FoundSet.clear();
    }

    $('hud-level').textContent = 'LEVEL 3';
    document.querySelector('.hud-right .hud-item:first-child .hud-label').textContent = 'Clauses Found';
    document.querySelector('.hud-right .hud-item:first-child .hud-icon').textContent = '⚖️';

    updateHUDLevel3();

    // Show contract UI
    $('level3-intro').classList.remove('active');
    $('contract-wrapper').style.display = 'flex';

    // Start the 60-second countdown timer
    G.interval = setInterval(() => {
        if (!G.l3Active) return;
        G.l3Timer--;
        updateHUDLevel3();
        if (G.l3Timer <= 10 && G.l3Timer > 0) Audio.sfx.timerWarning();
        if (G.l3Timer <= 0) {
            // Time's up — always end and calculate penalties for missed clauses
            endLevel3(false);
        }
    }, 1000);

    // set up the highlighter and render after layout completes so measurements are correct
    // Use a double requestAnimationFrame to ensure browser finished layout & style
    l3ContainerEl = $('contract-container');
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            initHighlighter(l3ContainerEl);
            // render the contract pages (renderContract will render page 0)
            renderContract();
        });
    });
}

// Highlighter canvas and stroke state
let hlCanvas = null;
let hlCtx = null;
let drawing = false;
let strokePoints = [];
// Tunable parameters
const L3_BRUSH = 22; // brush width in CSS pixels (detection uses this)
const L3_OVERLAP = 0.55; // required fraction of clause area covered to count as found (55% - more forgiving for long clauses)
const L3_REQUIRED_FOUND = 7; // must find ALL 7 clauses to pass the level
// Classification of each illegal term consequence:
//   'money'  → missing it costs $300
//   'energy' → missing it costs 10 energy
const L3_TERM_TYPE = {
    0: 'energy',   // No pets
    1: 'money',    // 3-month security deposit
    2: 'energy',   // Entry at any time (privacy)
    3: 'money',    // 12 post-dated cheques
    4: 'energy',   // Tenant responsible for repairs
    5: 'money',    // 10% rent increase every 6 months
    6: 'money',    // No overnight guests / $50 fee
};
const L3_SPAM_MULT = 1.0; // stroke area multiplier above clause area considered spam (no more than 1x)
const L3_SPAM_MIN = 180; // minimum stroke pixel area to consider spam (avoid small clauses triggering)
// When checking for spam, allow some stroke bleed outside the clause as long as a
// sufficient fraction of the painted pixels are inside the clause. If the fraction
// inside is below this, treat as spam even if strokeTotal is large.
const L3_SPAM_INSIDE_FRACTION = 0.40; // require >=40% of stroke pixels to be inside clause to avoid spam (more permissive)
// Visual-only multiplier: makes the on-screen stroke look broader/softer than the detection mask
const L3_VISUAL_MULT = 0.9;
// Padding (in CSS pixels) to enlarge each line rectangle when sampling; helps long/wrapped
// clauses by accepting small horizontal/vertical offsets without lowering the overlap
// threshold. We expand left/right by 14px and top/bottom by 8px as a robust default.
const L3_CLAUSE_PAD_X = 14; // expand left/right by this many CSS pixels
const L3_CLAUSE_PAD_Y = 8;  // expand top/bottom by this many CSS pixels
let hlAttachedContainer = null;
let hlResizeHandler = null;
let hlScrollHandler = null;

function initHighlighter(container) {
    // remove any existing canvas first
    const existing = container.querySelector('.highlighter-canvas');
    if (existing) existing.remove();

    // create a canvas overlay positioned over the visible area of the container
    hlCanvas = document.createElement('canvas');
    hlCanvas.className = 'highlighter-canvas';
    hlCanvas.style.position = 'absolute';
    hlCanvas.style.pointerEvents = 'auto';
    hlCanvas.style.zIndex = 2000;

    // append to body so it overlays even when container scrolls internally
    document.body.appendChild(hlCanvas);
    hlAttachedContainer = container;

    function updateCanvasSizing() {
        const rect = container.getBoundingClientRect();
        const cssW = Math.max(1, Math.floor(rect.width));
        const cssH = Math.max(1, Math.floor(rect.height));
        const DPR = window.devicePixelRatio || 1;
        hlCanvas.width = Math.max(1, Math.floor(cssW * DPR));
        hlCanvas.height = Math.max(1, Math.floor(cssH * DPR));
        hlCanvas.style.width = cssW + 'px';
        hlCanvas.style.height = cssH + 'px';
        hlCanvas.style.left = rect.left + 'px';
        hlCanvas.style.top = rect.top + 'px';
        // scale context for high DPI displays so drawing coordinates are in CSS pixels
        if (hlCtx) {
            hlCtx.setTransform(1,0,0,1,0,0); // reset
            hlCtx.scale(DPR, DPR);
            hlCtx.lineWidth = L3_BRUSH * L3_VISUAL_MULT; // visual lineWidth in CSS pixels
        }
    }

    // initial sizing and listeners to keep overlay aligned
    updateCanvasSizing();
    hlResizeHandler = () => updateCanvasSizing();
    window.addEventListener('resize', hlResizeHandler);
    // when the contract container scrolls, its content moves; update overlay position too
    hlScrollHandler = () => updateCanvasSizing();
    container.addEventListener('scroll', hlScrollHandler, { passive: true });

    hlCtx = hlCanvas.getContext('2d', { willReadFrequently: true });
    // stroke styling: translucent yellow to mimic a highlighter (visual-only)
    // Use a wider, softer stroke for visuals; detection uses the raw L3_BRUSH in the offscreen canvas.
    hlCtx.lineWidth = L3_BRUSH * L3_VISUAL_MULT;
    hlCtx.strokeStyle = 'rgba(255,235,59,0.24)';
    hlCtx.lineCap = 'round';
    hlCtx.lineJoin = 'round';
    // draw visually as a multiply-layered marker so text darkens through it
    hlCtx.globalCompositeOperation = 'multiply';
    // subtle glow for softer edges like a marker
    hlCtx.shadowBlur = 3;
    hlCtx.shadowColor = 'rgba(255,235,59,0.06)';
    // Re-apply sizing/scale now that we have a context
    updateCanvasSizing();

    // Temporary visual debug badge to confirm visual settings loaded (removed after 4s)
    try {
        const badge = document.createElement('div');
        badge.id = 'l3-visual-badge';
        badge.style.position = 'fixed';
        badge.style.left = '12px';
        badge.style.bottom = '12px';
        badge.style.padding = '6px 10px';
        badge.style.background = 'rgba(0,0,0,0.6)';
        badge.style.color = '#fff';
        badge.style.fontSize = '12px';
        badge.style.zIndex = 12000;
        badge.style.borderRadius = '6px';
        badge.textContent = `HL VIS ${L3_VISUAL_MULT} ALPHA ${hlCtx && hlCtx.strokeStyle ? hlCtx.strokeStyle : ''}`;
        document.body.appendChild(badge);
        setTimeout(() => { const b = document.getElementById('l3-visual-badge'); if (b) b.remove(); }, 4000);
        // Enable debug mode automatically to capture per-stroke metrics for now
        window.L3_DEBUG = true;
    console.log('[L3] debug enabled: per-stroke diagnostics ON');
        // Draw transient outlines around every .illegal-term to verify alignment
        try {
            const terms = Array.from(document.querySelectorAll('.illegal-term'));
                terms.forEach((el, i) => {
                const r = el.getBoundingClientRect();
                const s = document.createElement('div');
                s.className = 'l3-debug-box';
                s.style.position = 'absolute';
                s.style.left = (r.left) + 'px';
                s.style.top = (r.top) + 'px';
                s.style.width = (r.width) + 'px';
                s.style.height = (r.height) + 'px';
                s.style.border = '2px dashed rgba(255,0,0,0.9)';
                s.style.zIndex = 12000;
                    s.style.pointerEvents = 'auto';
                    s.title = 'illegal-term idx=' + (el.getAttribute('data-idx') || 'n/a') + ' — click to remove';
                    s.addEventListener('click', () => s.remove());
                    document.body.appendChild(s);
            });
        } catch (e) { /* ignore */ }
    } catch (e) { /* ignore */ }

    // pointer event handlers
    hlCanvas.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        startStroke(ev);
    });
    hlCanvas.addEventListener('pointermove', (ev) => {
        if (!drawing) return;
        ev.preventDefault();
        moveStroke(ev);
    });
    window.addEventListener('pointerup', (ev) => {
        if (drawing) {
            ev.preventDefault();
            endStroke(ev);
        }
    });
}

function getCanvasPoint(e) {
    const rect = hlCanvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top, clientX: e.clientX, clientY: e.clientY };
}

function startStroke(e) {
    if (!G.l3Active || !hlCtx) return;
    drawing = true;
    strokePoints = [];
    const p = getCanvasPoint(e);
    strokePoints.push(p);
    hlCtx.beginPath();
    hlCtx.moveTo(p.x, p.y);
}

function moveStroke(e) {
    if (!drawing || !hlCtx) return;
    const p = getCanvasPoint(e);
    strokePoints.push(p);
    // draw soft marker at the point for a highlighter look
    drawMarkerPoint(hlCtx, p.x, p.y, L3_BRUSH * L3_VISUAL_MULT * 0.6);
    // also draw a connecting line to keep continuity
    hlCtx.beginPath();
    const prev = strokePoints[strokePoints.length - 2];
    if (prev) {
        hlCtx.moveTo(prev.x, prev.y);
        hlCtx.lineTo(p.x, p.y);
        hlCtx.lineWidth = L3_BRUSH * L3_VISUAL_MULT;
        hlCtx.strokeStyle = 'rgba(255,235,59,0.18)';
        hlCtx.stroke();
    }
}

// Draw a soft radial gradient circle to simulate a marker nib
function drawMarkerPoint(ctx, x, y, radius) {
    try {
        const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
        g.addColorStop(0, 'rgba(255,235,59,0.20)');
        g.addColorStop(0.5, 'rgba(255,235,59,0.12)');
        g.addColorStop(1, 'rgba(255,235,59,0.00)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    } catch (e) { /* ignore drawing errors */ }
}

function countNonTransparentPixels(imageData) {
    const data = imageData.data;
    let count = 0;
    for (let i = 3; i < data.length; i += 4) {
        if (data[i] > 10) count++; // alpha > 10 considered painted
    }
    return count;
}

function endStroke(e) {
    if (!drawing) return;
    drawing = false;

    // Draw the stroke into an offscreen canvas (same dimensions as hlCanvas)
    const DPR = window.devicePixelRatio || 1;
    if (window.L3_DEBUG) console.log('[L3] endStroke: hlCanvas size', hlCanvas.width, 'x', hlCanvas.height, 'CSS', hlCanvas.style.width, 'x', hlCanvas.style.height, 'DPR', DPR, 'points', strokePoints.length);
    const off = document.createElement('canvas');
    // offscreen canvas uses same internal pixel size as hlCanvas
    off.width = hlCanvas.width;
    off.height = hlCanvas.height;
    off.style.width = hlCanvas.style.width;
    off.style.height = hlCanvas.style.height;
    const oCtx = off.getContext('2d', { willReadFrequently: true });
    // scale the offscreen context so drawing uses CSS pixel coords
    oCtx.setTransform(1,0,0,1,0,0);
    oCtx.scale(DPR, DPR);
    oCtx.lineWidth = L3_BRUSH;
    oCtx.strokeStyle = hlCtx.strokeStyle;
    oCtx.lineCap = hlCtx.lineCap;
    oCtx.lineJoin = hlCtx.lineJoin;
    oCtx.beginPath();
    if (strokePoints.length > 0) {
        oCtx.moveTo(strokePoints[0].x, strokePoints[0].y);
        for (let i = 1; i < strokePoints.length; i++) {
            oCtx.lineTo(strokePoints[i].x, strokePoints[i].y);
        }
        oCtx.stroke();
    }

    // Count total painted pixels in the stroke mask
    let strokeTotal = 0;
    try {
        const full = oCtx.getImageData(0, 0, off.width, off.height);
        strokeTotal = countNonTransparentPixels(full);
    } catch (ex) {
        // In case readback fails, fall back to simple bounding box heuristic
        strokeTotal = 0;
    }

    const terms = Array.from(document.querySelectorAll('.illegal-term'));
    const containerRect = hlCanvas.getBoundingClientRect();
    let spamDetected = false;
    const candidates = [];
    // Track global stats across terms so we only penalize when the stroke is broadly
    // noisy (not concentrated inside any clause).
    let maxFractionInsideAcrossTerms = 0;
    let maxClauseAreaAcrossTerms = 0;

    // Collect candidates and detect spam. We'll only accept a single best match per stroke.
    terms.forEach((el) => {
        if (el.classList.contains('found')) return;
        // Handle multi-line and wrapped inline elements by checking each client rect separately.
        const clientRects = Array.from(el.getClientRects());
        if (!clientRects || clientRects.length === 0) return;

        let totalIntersection = 0;
        let totalClauseAreaDevice = 0;
        let maxLineOverlap = 0;
        let anyInside = false;

        clientRects.forEach((rLine) => {
            // apply padding so line rectangles are a bit wider/taller (helps wrapped/long clauses)
            const rxCssLine0 = Math.max(0, (rLine.left - containerRect.left));
            const ryCssLine0 = Math.max(0, (rLine.top - containerRect.top));
            const rwCssLine0 = Math.max(1, rLine.width);
            const rhCssLine0 = Math.max(1, rLine.height);
            const rxCssLine = Math.max(0, rxCssLine0 - L3_CLAUSE_PAD_X);
            const ryCssLine = Math.max(0, ryCssLine0 - L3_CLAUSE_PAD_Y);
            const rwCssLine = Math.max(1, rwCssLine0 + (L3_CLAUSE_PAD_X * 2));
            const rhCssLine = Math.max(1, rhCssLine0 + (L3_CLAUSE_PAD_Y * 2));
            const drxLine = Math.max(0, Math.floor(rxCssLine * DPR));
            const dryLine = Math.max(0, Math.floor(ryCssLine * DPR));
            const drwLine = Math.max(1, Math.floor(rwCssLine * DPR));
            const drhLine = Math.max(1, Math.floor(rhCssLine * DPR));
            // Also compute the original (unpadded) clause line size in device pixels so
            // overlap is measured against the true clause area rather than the padded sampling area.
            const drwLineNoPad = Math.max(1, Math.floor(rwCssLine0 * DPR));
            const drhLineNoPad = Math.max(1, Math.floor(rhCssLine0 * DPR));
            if (drxLine + drwLine <= 0 || dryLine + drhLine <= 0 || drxLine >= off.width || dryLine >= off.height) return;
            try {
                const w = Math.min(drwLine, off.width - drxLine);
                const h = Math.min(drhLine, off.height - dryLine);
                const img = oCtx.getImageData(drxLine, dryLine, Math.max(1, w), Math.max(1, h));
                const interLine = countNonTransparentPixels(img);
                // Use the unpadded clause area (device pixels) for overlap denominator so that
                // padding doesn't artificially inflate the clause area and reduce the overlap ratio.
                const clauseAreaLine = drwLineNoPad * drhLineNoPad;
                totalIntersection += interLine;
                totalClauseAreaDevice += clauseAreaLine;
                const overlapLine = clauseAreaLine > 0 ? (interLine / clauseAreaLine) : 0;
                if (overlapLine > maxLineOverlap) maxLineOverlap = overlapLine;
            } catch (ex) {
                // ignore this line
            }
        });

        if (totalClauseAreaDevice <= 0) return;

        const overlapRatio = totalIntersection / totalClauseAreaDevice;
        const union = Math.max(1, strokeTotal + totalClauseAreaDevice - totalIntersection);
        const iou = totalIntersection / union;

        const fractionInside = strokeTotal > 0 ? (totalIntersection / strokeTotal) : 0;

        // Detailed per-term debug output to help understand why a clause is accepted/rejected
        if (window.L3_DEBUG) {
            try {
                console.log('[L3] term check', {
                    idx: el.getAttribute('data-idx') || null,
                    lines: clientRects.length,
                    intersection: totalIntersection,
                    clauseAreaDevice: totalClauseAreaDevice,
                    overlapRatio: overlapRatio.toFixed(3),
                    maxLineOverlap: maxLineOverlap.toFixed(3),
                    iou: iou.toFixed(3),
                    fractionInside: fractionInside.toFixed(3),
                    strokeTotal: strokeTotal
                });
            } catch (e) { /* ignore logging errors */ }
        }

        // NOTE: per-term spam detection removed. It caused false positives when a
        // stroke legitimately covered one clause but also touched empty space near
        // a different clause. Global spam detection (after all terms are checked)
        // is sufficient and less error-prone.

        // Update global tracking stats for the post-loop global spam check
        if (fractionInside > maxFractionInsideAcrossTerms) maxFractionInsideAcrossTerms = fractionInside;
        if (totalClauseAreaDevice > maxClauseAreaAcrossTerms) maxClauseAreaAcrossTerms = totalClauseAreaDevice;

        // Success if either (a) aggregated overlap across lines meets threshold, OR (b) any single line has high overlap
        if ((overlapRatio >= L3_OVERLAP && iou > 0.01) || maxLineOverlap >= L3_OVERLAP) {
            let rawIdx = el.getAttribute('data-idx');
            let idx = parseInt(rawIdx, 10);
            if (Number.isNaN(idx)) idx = null;
            candidates.push({ el, idx, overlapRatio, intersection: totalIntersection, clauseAreaDevice: totalClauseAreaDevice, fractionInside, bbox: null, lines: clientRects.length, maxLineOverlap });
        }
    });

    // After checking all terms, decide if this stroke is broadly noisy/spammy.
    // Only penalize if the stroke painted area is large relative to the largest clause
    // and the fraction of pixels that fell inside any single clause is low.
    try {
        if (strokeTotal > L3_SPAM_MIN && maxClauseAreaAcrossTerms > 0 && strokeTotal > (L3_SPAM_MULT * maxClauseAreaAcrossTerms) && maxFractionInsideAcrossTerms < L3_SPAM_INSIDE_FRACTION) {
            if (window.L3_DEBUG) console.log('[L3] global spam detected', { strokeTotal, maxClauseAreaAcrossTerms, maxFractionInsideAcrossTerms });
            spamDetected = true;
        }
    } catch (e) { /* ignore */ }

    // Debug: log per-stroke metrics if enabled
    if (window.L3_DEBUG) {
    console.log('[L3] strokeTotal (px):', strokeTotal, 'DPR:', DPR);
        if (candidates.length === 0) {
            console.log('[L3] no candidates - dumping clause intersections:');
            // iterate clauses again to log intersections for debugging (non-duplicating expensive ops)
            Array.from(document.querySelectorAll('.illegal-term')).forEach((el) => {
                if (el.classList.contains('found')) return;
                const r = el.getBoundingClientRect();
                const rxCss = Math.max(0, (r.left - containerRect.left));
                const ryCss = Math.max(0, (r.top - containerRect.top));
                const drx = Math.max(0, Math.floor(rxCss * DPR));
                const dry = Math.max(0, Math.floor(ryCss * DPR));
                const drw = Math.max(1, Math.floor(Math.max(1, r.width) * DPR));
                const drh = Math.max(1, Math.floor(Math.max(1, r.height) * DPR));
                try {
                    const w = Math.min(drw, off.width - drx);
                    const h = Math.min(drh, off.height - dry);
                    const img = oCtx.getImageData(drx, dry, Math.max(1,w), Math.max(1,h));
                    const inter = countNonTransparentPixels(img);
                    const fracInside = strokeTotal > 0 ? (inter / strokeTotal) : 0;
                    console.log('[L3] clause', el.getAttribute('data-idx'), 'area(px)=', drw*drh, 'intersection=', inter, 'overlap=', (inter/(drw*drh)).toFixed(3), 'fracInside=', fracInside.toFixed(3));
                } catch (e) { console.debug('[L3] clause', el.getAttribute('data-idx'), 'readback failed'); }
            });
        } else {
            console.log('[L3] candidates:', candidates.map(c => ({ idx:c.idx, overlap:c.overlapRatio.toFixed(3), inter:c.intersection, area:c.clauseAreaDevice })));
        }
    }

    // Draw temporary debug boxes for candidates (visual overlay)
    if (window.L3_DEBUG) {
        candidates.forEach(c => {
            try {

    // Fallback: if pixel-based sampling produced no candidates, try a DOM-hit sampling
    // approach (sample stroke points and use elementFromPoint) which is more robust
    // against canvas/DPR coordinate mismatches.
    if (candidates.length === 0 && strokePoints && strokePoints.length > 0) {
        if (window.L3_DEBUG) console.log('[L3] running DOM-sampling fallback');
        try {
            const prevPointer = hlCanvas && hlCanvas.style ? hlCanvas.style.pointerEvents : 'auto';
            if (hlCanvas && hlCanvas.style) hlCanvas.style.pointerEvents = 'none';
            const hitCounts = new Map();
            let samples = 0;
            const STEP = Math.max(1, Math.floor(strokePoints.length / 40));
            for (let i = 0; i < strokePoints.length; i += STEP) {
                const p = strokePoints[i];
                if (!p || typeof p.clientX !== 'number') continue;
                samples++;
                const el = document.elementFromPoint(p.clientX, p.clientY);
                if (!el) continue;
                const term = el.closest && el.closest('.illegal-term');
                if (term) hitCounts.set(term, (hitCounts.get(term) || 0) + 1);
            }
            if (hlCanvas && hlCanvas.style) hlCanvas.style.pointerEvents = prevPointer || 'auto';

            if (samples > 0) {
                for (const [termEl, cnt] of hitCounts.entries()) {
                    const frac = cnt / samples;
                    if (window.L3_DEBUG) console.log('[L3] dom-sample hit', { termEl, cnt, samples, frac: frac.toFixed(3) });
                    // threshold: at least 50% of sampled points hit the same clause
                    if (frac >= 0.5) {
                        let rawIdx = termEl.getAttribute('data-idx');
                        let idx = parseInt(rawIdx, 10);
                        if (Number.isNaN(idx)) idx = null;
                        candidates.push({ el: termEl, idx, overlapRatio: frac, intersection: 0, clauseAreaDevice: 0, fractionInside: frac, bbox: null, lines: 1, maxLineOverlap: frac });
                        if (window.L3_DEBUG) console.log('[L3] dom-sample candidate added', { idx });
                    }
                }
            }
        } catch (e) {
            console.warn('[L3] dom-sampling fallback failed', e);
            try { if (hlCanvas && hlCanvas.style) hlCanvas.style.pointerEvents = 'auto'; } catch (e) {}
        }
    }
                const s = document.createElement('div');
                s.className = 'l3-candidate-box';
                s.style.position = 'absolute';
                s.style.left = (c.bbox.rxCss + containerRect.left) + 'px';
                s.style.top = (c.bbox.ryCss + containerRect.top) + 'px';
                s.style.width = c.bbox.rwCss + 'px';
                s.style.height = c.bbox.rhCss + 'px';
                s.style.border = '2px solid rgba(0,255,0,0.85)';
                s.style.zIndex = 12000;
                s.style.pointerEvents = 'none';
                document.body.appendChild(s);
                setTimeout(() => s.remove(), 1200);
            } catch (e) { /* ignore */ }
        });
    }

    // If the stroke was too broad relative to ANY clause, treat as spam/penalty
    if (spamDetected) {
        // penalize noisy drawing
        G.l3Timer = Math.max(0, G.l3Timer - 5);
        Audio.sfx.wrongClick();
        updateHUDLevel3();
        document.body.classList.add('shake');
        const penalty = document.createElement('div');
        penalty.className = 'penalty-text';
        penalty.textContent = '-5s';
        document.body.appendChild(penalty);
        setTimeout(() => penalty.remove(), 1000);
        setTimeout(() => document.body.classList.remove('shake'), 450);
        if (G.l3Timer <= 0) endLevel3(false);
        return;
    }

    // Only allow a single clause to be found per stroke: choose the candidate with highest overlapRatio
    if (candidates.length > 0) {
        candidates.sort((a,b) => b.overlapRatio - a.overlapRatio);
        const best = candidates[0];
        const el = best.el;
        // resolve index if missing
        let termIdx = best.idx;
        if (termIdx === null || typeof termIdx === 'undefined') {
            // try to match by phrase text
            try {
                const snippet = (el.textContent || '').trim().slice(0,200);
                for (let i = 0; i < illegalTerms.length; i++) {
                    const p = illegalTerms[i].phrase || '';
                    if (p && snippet.indexOf(p.substring(0, Math.min(60, p.length))) !== -1) {
                        termIdx = i;
                        break;
                    }
                }
            } catch (e) { termIdx = null; }
        }
        // safe-guard: if still not found, try to pick the first unmatched term index
        if (termIdx === null || typeof termIdx === 'undefined' || Number.isNaN(termIdx)) {
            for (let i = 0; i < illegalTerms.length; i++) {
                const already = document.querySelectorAll('.illegal-term.found[data-idx="' + i + '"]');
                if (!already || already.length === 0) { termIdx = i; break; }
            }
        }
        // mark found visually
        el.classList.add('found');
        el.classList.add('highlighted-bg');
        G.l3Found++;
        // Track found index for cross-page persistence
        if (typeof termIdx === 'number' && termIdx >= 0 && typeof l3FoundSet !== 'undefined') {
            l3FoundSet.add(termIdx);
        }
        updateHUDLevel3();
        Audio.sfx.clueFound();
        // show law card for this term (guard access)
        const term = (typeof termIdx === 'number' && illegalTerms[termIdx]) ? illegalTerms[termIdx] : null;
        G.l3Active = false;
        if (term) {
            $('lc-law').textContent = term.law;
            $('lc-text').textContent = term.consequence;
        } else {
            $('lc-law').textContent = 'Clause found';
            $('lc-text').textContent = 'Reference not available.';
            console.log('[L3] warning: term index unresolved for candidate', best);
        }
        // Hide or disable highlighter canvas while law card is open so clicks reach the modal
        try {
            if (hlCanvas) {
                hlCanvas.style.display = 'none';
            }
        } catch (e) { /* ignore */ }
        $('lc-backdrop').style.display = 'block';
        $('law-card').style.display = 'block';
    } else {
        // wrong stroke
        G.l3Timer = Math.max(0, G.l3Timer - 5);
        Audio.sfx.wrongClick();
        updateHUDLevel3();
        document.body.classList.add('shake');
        const penalty = document.createElement('div');
        penalty.className = 'penalty-text';
        penalty.textContent = '-5s';
        document.body.appendChild(penalty);
        setTimeout(() => penalty.remove(), 1000);
        setTimeout(() => document.body.classList.remove('shake'), 450);
        if (G.l3Timer <= 0) endLevel3(false);
    }

    // clear the ephemeral stroke after a short delay
    setTimeout(() => { if (hlCtx) { hlCtx.clearRect(0,0,hlCanvas.width, hlCanvas.height); } }, 300);
    
}

// Dismiss law card
$('lc-btn') && $('lc-btn').addEventListener('click', () => {
    $('lc-backdrop').style.display = 'none';
    $('law-card').style.display = 'none';
    // restore highlighter canvas so player can continue
    try {
        if (hlCanvas) {
            hlCanvas.style.display = 'block';
            hlCanvas.style.pointerEvents = 'auto';
        }
    } catch (e) { /* ignore */ }
    // resume
    if (G.l3Found >= L3_REQUIRED_FOUND) {
        // Found all 7 — perfect clear!
        setTimeout(() => endLevel3(true), 300);
    } else {
        G.l3Active = true;
    }
});

function endLevel3(won) {
    G.l3Active = false;
    clearInterval(G.interval);
    Audio.stopBGM();

    // cleanup highlighter canvas and listeners
    if (l3ContainerEl) {
        if (hlCanvas) {
            hlCanvas.remove();
            if (hlResizeHandler) window.removeEventListener('resize', hlResizeHandler);
            if (hlAttachedContainer && hlScrollHandler) hlAttachedContainer.removeEventListener('scroll', hlScrollHandler);
            hlResizeHandler = null;
            hlScrollHandler = null;
            hlAttachedContainer = null;
            hlCanvas = null;
            hlCtx = null;
        }
        l3ContainerEl = null;
    }

    // ── Calculate missed clauses and penalties ─────────────────────
    const foundIndices = typeof l3FoundSet !== 'undefined' ? l3FoundSet : new Set();
    const missedTerms = illegalTerms.filter((_, idx) => !foundIndices.has(idx));

    let moneyPenalty  = 0;
    let energyPenalty = 0;
    const missedMoney  = [];
    const missedEnergy = [];

    missedTerms.forEach((term, i) => {
        const globalIdx = illegalTerms.indexOf(term);
        const type = L3_TERM_TYPE[globalIdx] || 'energy';
        if (type === 'money') {
            moneyPenalty += 300;
            missedMoney.push(term);
        } else {
            energyPenalty += 10;
            missedEnergy.push(term);
        }
    });

    const perfect = won && missedTerms.length === 0;  // called with won=true only when all 7 found

    // Apply penalties
    if (!perfect) {
        G.money  = Math.max(0, G.money  - moneyPenalty);
        G.energy = Math.max(0, G.energy - energyPenalty);
    }

    // ── Build result text ──────────────────────────────────────────
    if (perfect) {
        Audio.sfx.levelWin();
        $('result-icon').textContent = '🏆';
        $('result-title').textContent = 'LEVEL 3 COMPLETE!';
        $('result-title').className = 'win';
        $('result-msg').textContent =
            'Perfect! You identified every illegal clause before signing. ' +
            'Your rights are fully protected — you\'re a contract pro! ✅';
        $('btn-retry').style.display = 'none';
        $('btn-next-level').textContent = 'NEXT LEVEL ➜';
        $('btn-next-level').style.display = 'inline-block';

    } else if (missedTerms.length > 0 && missedTerms.length < illegalTerms.length) {
        // Partial — found some, missed some → still passes (can proceed), but penalised
        Audio.sfx.levelWin();
        $('result-icon').textContent = '😰';
        $('result-title').textContent = "TIME'S UP — SIGNED WITH RISKS!";
        $('result-title').className = 'win';

        let penaltyLines = '';
        if (missedMoney.length > 0) {
            penaltyLines += `\n💸 Financial traps missed (–$${moneyPenalty}):\n` +
                missedMoney.map(t => `  • ${t.phrase.slice(0, 70)}…`).join('\n');
        }
        if (missedEnergy.length > 0) {
            penaltyLines += `\n🤒 Health/privacy risks missed (–${energyPenalty} Energy):\n` +
                missedEnergy.map(t => `  • ${t.phrase.slice(0, 70)}…`).join('\n');
        }

        $('result-msg').textContent =
            `You found ${G.l3Found} of 7 illegal clauses and signed anyway. ` +
            `The missed clauses are now hurting you:${penaltyLines}`;
        $('btn-retry').style.display = 'none';
        $('btn-next-level').textContent = 'NEXT LEVEL ➜';
        $('btn-next-level').style.display = 'inline-block';

    } else {
        // Found 0 — complete fail
        Audio.sfx.levelLose();
        $('result-icon').textContent = '⚠️';
        $('result-title').textContent = 'YOU SIGNED A TERRIBLE LEASE!';
        $('result-title').className = 'lose';
        $('result-msg').textContent =
            `You found none of the illegal clauses and signed the contract blind! ` +
            `Every trap in that lease will be used against you. Try again and read more carefully!`;
        $('btn-retry').textContent = 'TRY AGAIN';
        $('btn-retry').style.display = 'inline-block';
        $('btn-next-level').style.display = 'none';
    }

    $('result-ads-found').textContent = `${G.l3Found} / ${G.l3TotalTerms}`;
    $('result-time').textContent = `${G.l3Timer}s`;
    $('result-money').textContent = `$${G.money.toLocaleString()}`;
    $('result-energy').textContent = G.energy;

    // hide contract UI
    $('contract-wrapper').style.display = 'none';
    $('result-overlay').classList.add('active');
}

// Begin button
$('btn-begin-l3') && $('btn-begin-l3').addEventListener('click', () => {
    Audio.sfx.click();
    $('level3-intro').classList.remove('active');
    startLevel3();
});

// expose for main.js fallback
window.showLevel3Intro = showLevel3Intro;
window.startLevel3 = startLevel3;

