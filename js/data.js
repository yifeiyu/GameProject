// ==================== GAME STATE ====================
const G = {
    money: 3000, energy: 100,
    goodAdsFound: 0, required: 3,
    timer: 20, maxTime: 20,
    interval: null, active: false,
    level: 1,
    // Level 2
    l2Timer: 60, l2MaxTime: 60,
    l2CluesFound: 0, l2TotalClues: 4,
    l2Active: false,
    l2RoomIndex: 0,
    // Level 3 (Contract scan)
    l3Timer: 60, l3MaxTime: 60,
    l3Found: 0, l3TotalTerms: 0,
};

// ==================== ALL 20 ADS ====================
const allAds = [
    // GOOD (5)
    { type:'good', title:'Modern 1BR Condo', price:'$1,800/mo', desc:'$1,800, utilities included. Credit check & references required.', tag:'Verified Listing', tagClass:'tag-listing' },
    { type:'good', title:'Bright Basement Suite', price:'$1,500/mo', desc:'Near subway, private entrance. Standard Ontario Lease.', tag:'Verified Listing', tagClass:'tag-listing' },
    { type:'good', title:'Cozy Studio', price:'$1,600/mo', desc:'$1,600, furnished. Professional cleaning before move-in.', tag:'New Listing', tagClass:'tag-new' },
    { type:'good', title:'Shared House', price:'$900/mo', desc:'$900, students only. Quiet environment, individual locks.', tag:'Student Housing', tagClass:'tag-listing' },
    { type:'good', title:'Renovated Unit', price:'$2,100/mo', desc:'$2,100. Laundry in-suite. Employment letter needed.', tag:'Premium', tagClass:'tag-new' },

    // SCAM (5) — costs $500
    { type:'scam', title:'URGENT! Luxury Penthouse', price:'$600/mo', desc:'Landlord abroad. Wire deposit to reserve keys. No viewing needed — trust us!', tag:'🚨 URGENT', tagClass:'tag-urgent' },
    { type:'scam', title:'No Viewing Allowed', price:'???', desc:'Send $1000 via Bitcoin to get the address. First come first serve!', tag:'🔥 HOT DEAL', tagClass:'tag-hot' },
    { type:'scam', title:'Cheap 2BR — Keys by Mail', price:'$700/mo', desc:'Send your passport photo and cash to mail the keys to you. Easy process!', tag:'⚡ FAST', tagClass:'tag-deal' },
    { type:'scam', title:'Mission Trip Sale', price:'$500/mo', desc:'Landlord in Africa. Pay via Western Union for 50% discount. Limited time!', tag:'💸 50% OFF', tagClass:'tag-deal' },
    { type:'scam', title:'Facebook Special', price:'$500/mo', desc:'Cash only, no contract needed. Pay now to secure your spot! DM for details.', tag:'📱 SOCIAL', tagClass:'tag-special' },

    // BAD RULES (10) — costs energy
    { type:'bad', title:'Strict Rules Apartment', price:'$1,000/mo', desc:'NO cooking allowed. NO guests at any time. Quiet hours 6PM–10AM.', tag:'Strict Rules', tagClass:'tag-special' },
    { type:'bad', title:'Carpet Care Suite', price:'$950/mo', desc:'NO shoes inside. Must leave shoes outside on the porch — even in winter.', tag:'House Rules', tagClass:'tag-special' },
    { type:'bad', title:'Basement Room', price:'$1,100/mo', desc:'No windows. Must help landlord with yard work every weekend.', tag:'Basement', tagClass:'tag-new' },
    { type:'bad', title:'Small Room — No Pets', price:'$1,200/mo', desc:'No pets (illegal but listed). No shower after 8 PM. Strict schedule.', tag:'Compact', tagClass:'tag-listing' },
    { type:'bad', title:'Shared Room — Bunk Beds', price:'$800/mo', desc:'4 people sharing one bedroom. Bunk beds provided. "Community living."', tag:'Budget', tagClass:'tag-deal' },
    { type:'bad', title:'Den for Rent', price:'$1,000/mo', desc:'Curtain used as a door. Shared bathroom with 6 people. Cozy!', tag:'Affordable', tagClass:'tag-deal' },
    { type:'bad', title:'Living Room Space', price:'$700/mo', desc:'Partitioned by a screen. No privacy. But great natural light!', tag:'Open Concept', tagClass:'tag-new' },
    { type:'bad', title:'Winter Special', price:'$1,500/mo', desc:'Tenant responsible for fixing broken furnace. Tools not included.', tag:'Seasonal', tagClass:'tag-special' },
    { type:'bad', title:'Strict Landlord', price:'$1,100/mo', desc:'Must provide daily cleaning report of the kitchen. Inspections every Monday.', tag:'Managed', tagClass:'tag-listing' },
    { type:'bad', title:'Cozy Nook — Dining Area', price:'$900/mo', desc:'Sofa bed in the dining area. No TV allowed. Lights off by 10 PM.', tag:'Cozy', tagClass:'tag-new' },
];

// ==================== LEVEL 2 ROOM DATA ====================
// Each room has its own image and hotspot list
// Coordinates based on 1920×1080 reference resolution
const L2_ROOMS = [
    {
        id: 'livingroom',
        image: 'photo/LivingRoom.png',
        hotspots: [
            {
                id: 'window',
                x: 150, y: 120, w: 650, h: 780,
                icon: '🪟',
                title: 'WINDOW — NOISE CHECK!',
                text: 'You opened the window and instantly heard the deafening roar of a construction drill! 🔨🔨🔨',
                tip: '💡 Noise Assessment: Always open the window during a viewing to check the surrounding noise. Construction, traffic, or loud neighbours can seriously affect your quality of life!',
                sfx: 'drill'   // which sound sequence to play
            }
        ]
    },
    {
        id: 'washroom',
        image: 'photo/WashRoom.png',
        hotspots: [
            {
                id: 'faucet',
                x: 280, y: 330, w: 220, h: 220,
                icon: '🚰',
                title: 'FAUCET — WATER PRESSURE TEST!',
                text: 'You turned on the faucet but only a tiny trickle came out... drip... drip... drip... 💧',
                tip: '💡 Water Pressure Test: Always turn on the taps during a viewing. Older buildings and upper-floor units often suffer from low water pressure. Check both hot and cold water flow in the kitchen and bathroom!',
                sfx: 'faucet'  // which sound sequence to play
            }
        ]
    },
    {
        id: 'bedroom',
        image: 'photo/Bedroom.png',
        hotspots: [
            {
                id: 'wardrobe',
                x: 150, y: 150, w: 350, h: 670,
                icon: '🚪',
                title: 'WARDROBE — HIDDEN MOLD!',
                text: 'You pushed the heavy wardrobe aside and discovered the wall behind it is covered in black mold! 🤢',
                tip: '💡 Mold / Water Damage: Mold growth behind furniture is a sign of moisture leaks or poor ventilation. Prolonged exposure can cause respiratory allergies, asthma, and other health issues. Always check behind large furniture during a viewing!',
                sfx: 'furnitureMove',
                image: 'photo/moldyWall.png'
            },
            {
                id: 'carpet',
                x: 550, y: 700, w: 800, h: 280,
                icon: '🛏️',
                title: 'CARPET — BED BUGS!',
                text: 'You lifted the carpet under the bed and found tiny dark spots crawling around... BED BUGS! 🪳🪳🪳',
                tip: '💡 Hygiene Hotspot: Carpets and mattress seams are the #1 hiding spot for bed bugs. Always inspect under rugs, along bed frames, and mattress edges. Look for small dark spots or tiny bugs. If you find any — run!',
                sfx: 'girlScream',
                image: 'photo/Bugs.png'
            }
        ]
    }
];

// Flatten all hotspots for total count
const L2_TOTAL_CLUES = L2_ROOMS.reduce((sum, room) => sum + room.hotspots.length, 0);

// ==================== LEVEL 3: ILLEGAL CONTRACT TERMS ====================
// Seven problematic terms with RTA legal reference and missed-consequence
const illegalTerms = [
    {
        id: 1,
        phrase: "No pets of any kind are allowed.",
        law: "Section 14: Clauses that attempt to prohibit pets are typically unenforceable under the RTA.",
        consequence: "Neighbor complaints and the landlord demanding you remove your cat.",
    },
    {
        id: 2,
        phrase: "The tenant must pay 3 months' rent as deposit.",
        law: "Section 105: Landlords can only collect a last month's rent deposit — not an arbitrary multi-month cash deposit.",
        consequence: "Short cashflow: next month you can't afford groceries.",
    },
    {
        id: 3,
        phrase: "Landlord may enter the unit at any time for inspection.",
        law: "Sections 26/27: Landlord entry requires at least 24 hours' written notice except in emergencies.",
        consequence: "Landlord barges in while you're showering — mental health hit.",
    },
    {
        id: 4,
        phrase: "Post-dated checks are mandatory for rent payment.",
        law: "Section 108: A landlord cannot force a tenant to provide post-dated cheques.",
        consequence: "Auto-debit failure causes overdraft fees and penalties.",
    },
    {
        id: 5,
        phrase: "Tenant is responsible for all repairs including plumbing.",
        law: "Section 20: Landlords must maintain the unit in a good state of repair and fit for habitation.",
        consequence: "Pipe bursts — you pay $500 out of pocket to fix it.",
    },
    {
        id: 6,
        phrase: "Rent will increase by 10% every year automatically.",
        law: "Section 120: Any rent increase must follow the government's rent increase guideline and proper notice.",
        consequence: "Rent spikes — you need to take extra jobs to cover it.",
    },
    {
        id: 7,
        phrase: "The tenant must pay for professional carpet cleaning upon moving out.",
        law: "Section 33: Tenants are responsible for basic cleanliness, not mandatory professional cleaning fees.",
        consequence: "Landlord illegally deducts $300 from your deposit for professional cleaning.",
    }
];

// Level 3 total terms
const L3_TOTAL_TERMS = illegalTerms.length;

const REF_W = 1920;
const REF_H = 1080;
