🏠 Rental Survival - Ontario Edition
Rental Survival is an interactive, educational web-based game designed to help players (especially students and newcomers in Ontario) navigate the complexities of the rental market. The game covers everything from identifying scams to understanding the Residential Tenancies Act (RTA).
________________________________________________________________________________________________________________________________________________________________________________________________________________________________________________

🎮 Game Features
Level 1: Ad Filter – Spot legitimate listings and avoid "too good to be true" scams.

Level 2: Room Inspection – Find hidden maintenance issues in potential rentals.

Level 3: Contract Scan – Identify illegal clauses in a standard Ontario lease.

Level 4: Moving Day – A Sokoban-style puzzle where you organize your new home.

Level 5: Garbage Sorting – Learn Ottawa/Ontario waste management schedules and rules.
________________________________________________________________________________________________________________________________________________________________________________________________________________________________________________

________________________________________________________________________________________________________________________________________________________________________________________________________________________________________________


🚀 How to Run
This project is built using Vanilla JavaScript, HTML5, and CSS3. It does not require any heavy frameworks or complex installations.

Method 1: Direct Open (Easiest)
https://github.com/yifeiyu/GameProject.git
Download or clone the project repository.

Locate the index.html file in the root directory.

Double-click index.html to open it in any modern web browser (Chrome, Edge, or Safari recommended).
________________________________________________________________________________________________________________________________________________________________________________________________________________________________________________
________________________________________________________________________________________________________________________________________________________________________________________________________________________________________________


Method 2: Local Server (Best for Audio)
Because the game uses the Web Audio API, some browsers may block audio if the file is opened directly from the disk. For the best experience:

If you use VS Code, install the Live Server extension.

Right-click index.html and select "Open with Live Server".

Alternatively, if you have Python installed, run python -m http.server in the project folder and visit localhost:8000.
________________________________________________________________________________________________________________________________________________________________________________________________________________________________________________
________________________________________________________________________________________________________________________________________________________________________________________________________________________________________________

🛠️ Environment & Setup
No Dependencies: You do not need to run npm install or setup a database.

Browser Requirements: A modern browser with HTML5 Canvas support (Chrome 80+, Firefox 75+, Safari 13+).

Assets: Ensure the js/, css/, and photo/ folders are kept in the same directory as index.html.
________________________________________________________________________________________________________________________________________________________________________________________________________________________________________________
________________________________________________________________________________________________________________________________________________________________________________________________________________________________________________

⚠️ Developer Notes (Testing & Debugging)
On the Start Screen, you will notice buttons labeled "L2, L3, L4, L5".

Purpose: These buttons are shortcuts added exclusively for testing and grading purposes. They allow developers or testers to jump directly to specific game mechanics without playing through the entire game.

Normal Gameplay: In a standard user experience, these jumps are not allowed. Players must progress linearly from Level 1 through Level 5, as their Money and Energy stats carry over between levels.
________________________________________________________________________________________________________________________________________________________________________________________________________________________________________________
________________________________________________________________________________________________________________________________________________________________________________________________________________________________________________

📂 Project Structure
index.html: The main entry point.

js/main.js: Core game loop and state management.

js/data.js: Game configuration, ad text, and level data.

js/level1.js to level5.js: Logic specific to each gameplay stage.

js/audio.js: Custom procedural sound engine.

js/contract_full.js: Injected HTML content for the Level 3 lease document.

⚖️ Disclaimer
This game is for educational purposes. While based on the Ontario Residential Tenancies Act, it does not constitute formal legal advice.