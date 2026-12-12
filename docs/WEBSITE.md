# Using the ZomSim website

ZomSim is the browser version of this project. The page is static: it loads the same Python game inside the browser. The minimize, restore, and close marks in the top bar are decoration. They do not control the browser window.

## Open it

From the project folder:

```
python tools/build_web.py
cd web
python -m http.server 8000
```

Open http://localhost:8000 in Chrome, Edge, or Firefox. Do not open `index.html` as a file. The page needs a normal web address so it can load the Python bundle.

The first screen says ZomSim and waits while Python starts. That can take several seconds. If it fails, use Retry. After that, refresh the page when you change HTML, CSS, or JavaScript. Run `python tools/build_web.py` again only after you change Python code.

## The menu bar

The top bar is the same on every screen:

- **Play** runs one game.
- **Compare** runs the same setup several times with different AIs.
- **Results** shows experiment tables that were exported ahead of time.
- **Rules** explains infection, healing, and wins.
- **Help** is the longer reference, with search.

## Play

The screen has three areas.

**Setup** (blue, left) is what you set before a game:

- **Map**: `small`, `medium`, or `large`.
- **Zombies**, **Humans**, **Healers**: how many of each. You need at least one zombie and at least one human or healer.
- **Rounds**: the time limit.
- **Heal cooldown**: turns the healer must wait between cures.
- **Seed**: same seed and same settings give the same game. **Random** fills in a new seed.
- **Start** begins the game with these settings.
- **Reset to defaults** puts the form back to the usual values.

**Advanced settings** is closed until you open it. Inside:

- **Vision radius**: `Off` means agents see the whole map. A number limits how far they see.
- **Hidden roles**: other agents’ roles are harder to identify.
- **Search depth**: how far minimax, alpha-beta, and expectimax look ahead. The site allows 1 to 3.
- **Zombie AI**, **Human AI**, **Healer AI**: who controls each role. Choices include manual, random, rule-based, BFS, DFS, UCS, Greedy, A*, minimax, alpha-beta, expectimax, and Q-learning.
- **Heuristic**: shown only when Greedy or A* is selected. Manhattan, Euclidean, or maze distance.

The small **i** next to a setting shows a short explanation.

Colors match the board: green is a zombie, blue is a human, white with a red cross is the healer. Numbers on the maze, such as 2 or 3, are terrain cost. A normal floor costs 1. Walls are the dark cells.

**Board** (white, center) is the maze. Under it:

- **Start / Restart** starts again with the current setup.
- **Play** runs the game automatically. It switches to **Pause**.
- **Step** plays one agent’s action.
- **Step Round** finishes the current round.
- **Speed** is how many steps per second Play uses.
- **Vision overlay** dims cells the selected agent cannot see.
- **Belief heat map** tints cells where that agent thinks an unseen enemy might be.
- **Download replay** saves the moves of the current game as JSON.

Click an agent to select them for the overlays and the status line.

If an AI is **manual**, the page waits for you on that agent’s turn. Arrow keys or WASD move. S or Space stays. A healer cures by moving toward an adjacent zombie when cooldown is ready. The hint under the board appears only on a manual turn.

When the game ends, a box on the board says who won and why. **Play again** uses the same settings. **Change settings** leaves the board so you can edit the form.

**Status** (gray, right) shows the round, counts, infections, heals, and who is about to act. **Event log** lists recent actions.

## Compare

Pick a map, which role to vary (zombies, humans, or the healer), and which AIs to include. Games must be between 10 and 30. **Run** plays that many games per AI, using the same seeds so the comparison is fair. The table and charts show win rate and average nodes expanded. This runs in the browser, so keep the game count small.

## Results

This tab does not run new games. It loads files from `web/data/results/`, including the Q-learning curve if one was exported. To refresh those files after a local experiment:

```
python -m evaluation.run_experiments --experiment healer_ablation --games 200 --seed 0
python tools/export_results.py
```

## Rules and Help

**Rules** is the short version: infection, healing, turn order, and how a game ends.

**Help** has a search box and a list of topics: how to run a game, what each setting means, controls, the AI techniques, how to read results, and a glossary. Search filters that list.

## Pieces on the board

| Mark | Meaning |
| --- | --- |
| Green circle | Zombie |
| Blue circle | Human |
| White circle with a red cross | Healer |
| Dark square | Wall |
| Number on a floor | Terrain cost for pathfinding |
