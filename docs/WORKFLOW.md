# How the program fits together

The site and the command line run the same game. Python decides what is legal and who wins. The webpage only draws that result and sends the player’s choices back.

```
webpage (HTML, CSS, JavaScript)
        |
        | JSON messages
        v
Web Worker  ->  Pyodide  ->  web_api.py
                                  |
                                  v
                         agents  ->  search / adversarial / rl
                                  |
                                  v
                                game  +  config.py
```

`game/` does not import `agents/`. The engine asks each controller for an action. That keeps the rules separate from the AIs.

## One game, from start to finish

1. Something builds a `GameConfig` in `config.py`: the map text, counts, seed, vision, AI names, search depth, and the reward numbers used later by Q-learning.
2. `game/engine.py` reads the map with `game/grid.py`, places agents with the seed, and stores a `GameState`.
3. On each turn the engine builds an `Observation` in `game/visibility.py` (what that agent can see) and calls `get_action`.
4. `game/rules.py` checks the action, moves or heals, then spreads infection. It also decides if the game is over.
5. The engine records an `ActionEvent` and, at the end, a `GameResult`.

The command line does this in `main.py`. The website does it through `web/py_bridge/web_api.py`, which holds one `Engine` and returns JSON.

## Command line

`main.py` parses arguments, loads a map file, builds `GameConfig`, and either:

- runs one game and prints the winner, or
- with `--compare`, calls `evaluation/compare_mode.py` and prints a table.

`python -m evaluation.run_experiments` runs a named batch (healer ablation, search comparison, and so on) and writes CSV files under `results/`. `python -m evaluation.plots` draws figures from those files when matplotlib is installed. `python -m rl.train` plays many short games to fill a Q-table and saves it under `rl/models/`.

## Website

`web/index.html` is the page. `web/css/style.css` is the layout. `web/js/app.js` is the switchboard.

On load, `app.js` starts `web/js/worker.js`. The worker downloads Pyodide, unpacks `web/py_bundle.zip`, imports `web_api`, then loads `web/data/maps.json` and any Q-tables listed in `web/data/models/index.json`. After that the loading screen goes away.

`app.js` talks to the worker with `{ id, fn, args }`. The worker runs `web_api.call(fn, args)` and posts the JSON result back. The functions are:

| Call | What it does |
| --- | --- |
| `list_options` | Map names, AI names, heuristics for the menus |
| `new_game` | Builds a config, creates agents, resets the engine |
| `step` | One action |
| `play_round` | The rest of the current round |
| `submit_manual_action` | The key you pressed, if it is a manual turn |
| `get_observation` | Cells that agent can see |
| `get_belief_map` | Where a search agent thinks unseen enemies are |
| `run_compare` | The Compare tab batch |
| `load_maps_json` / `load_models_json` | Data the worker fetched |

`web/js/menu.js` builds the setup form and the Compare form, and checks that the numbers are allowed. Vision radius, hidden roles, search depth, the three AI menus, and the heuristic live under **Advanced settings**. `web/js/controls.js` is the bar under the maze: start, play, step, step round, speed, overlays, and download replay. It also reads the keyboard on a manual turn.

`web/js/renderer.js` paints the maze on the canvas. Cells stay square. Green circles are zombies, blue circles are humans, and a white circle with a red cross is the healer. Numbers on floors are terrain costs. `web/js/charts.js` draws the Compare and Results bar charts. `web/js/help.js` fills the Rules and Help tabs from `web/data/help.json`.

The Results tab does not call Python. `app.js` fetches `web/data/results/index.json` and the JSON files it lists. Those files are produced on your machine by `tools/export_results.py` and copied into the site. Q-tables are copied by `tools/export_models.py`. `tools/build_web.py` zips the Python packages into `web/py_bundle.zip` and writes `web/data/maps.json` from `maps/*.txt`. The zip is not stored in git. Rebuild it before you serve the site.

`.github/workflows/deploy.yml` runs that build on GitHub and publishes the `web/` folder to GitHub Pages.

## What each part of the code does

### Root

- `config.py` — `GameConfig` and the allowed AI names, heuristics, and limits. Every other package may import this. Invalid settings raise `ValueError` here.
- `main.py` — the command-line game and `--compare`.

### `game/`

- `entities.py` — roles (zombie, human, healer) and actions (up, down, left, right, stay).
- `grid.py` — turns a text map into walls, floor costs, and neighbors. Rejects a broken or disconnected map.
- `state.py` — the board at one moment: who is where, whose turn it is, infection and heal counts.
- `rules.py` — legal actions, applying one action, infection waves, healing, and win checks. This function does not use the clock or a random generator, so the same state and action always give the same next state.
- `visibility.py` — line of sight and the observation an agent is allowed to see. Hidden roles are applied here.
- `engine.py` — spawn, step, play a round, run to the end, and the event history.
- `serialization.py` — config, state, events, and results as plain dictionaries for JSON.

### `agents/`

- `base_agent.py` — `get_action`, `reset`, and the stats recorded for each move.
- `random_agent.py`, `rule_based_agent.py`, `manual_agent.py` — the simple controllers. Manual waits until the page supplies an action.
- `search_agent.py` — chase, flee, or heal using a pathfinding algorithm. Uses the belief tracker when the target is not visible.
- `belief_tracker.py` — probabilities for agents the current player cannot see.
- `adversarial_agent.py` — minimax, alpha-beta, or expectimax from the current observation.
- `rl_agent.py` — greedy action from a saved Q-table. If that state was never trained, it uses the rule-based agent.
- `factory.py` — `make_agent(name, id, role, config, rng)`.

### `search/`

- `problem.py` — a pathfinding problem on the grid and the result object (path, cost, nodes expanded).
- `uninformed.py` — BFS, DFS, UCS.
- `informed.py` — Greedy and A*.
- `heuristics.py` — Manhattan, Euclidean, and maze distance.

### `adversarial/`

- `evaluation.py` — the score used by the lookahead search, and its weights.
- `minimax.py`, `alphabeta.py`, `expectimax.py` — the three lookahead algorithms.
- `_common.py` — shared pieces (time limit, node budget, agents forced to stay when they are far away).

### `rl/`

- `environment.py` — one learning agent, everyone else on a fixed policy. Turns an observation into a small state key and computes the reward from `GameConfig`.
- `q_learning.py` — the table, epsilon decay, one training update, and JSON save/load.
- `train.py` — the training command. It writes the Q-table, a `.meta.json` summary, and a learning-curve CSV under `results/`. The shipped table is `rl/models/human_small.json`.

### `evaluation/`

- `metrics.py` — one row per game, win rate with a Wilson interval, mean and standard deviation, CSV read and write.
- `experiments.py` — the seven named experiment grids and their settings.
- `run_experiments.py` — runs one experiment.
- `compare_mode.py` — several AIs, paired seeds. Both `main.py --compare` and the website’s Compare tab use this.
- `plots.py` — optional matplotlib figures.

### `maps/`, `results/`, `tests/`, `tools/`

- `maps/small.txt`, `medium.txt`, `large.txt` — the mazes. `#` is a wall, `.` is a floor, digits are terrain cost.
- `results/` — CSVs and summaries from experiments. Most of this is local output.
- `tests/` — `unittest` modules. They import the packages above and do not start the website.
- `tools/build_web.py` — bundle and `maps.json`.
- `tools/export_results.py` — experiment summaries into `web/data/results/`. If `results/human_small_curve.csv` is present, it also writes the Q-learning curve JSON used by the Results tab.
- `tools/export_models.py` — Q-tables into `web/data/models/`.

### `web/`

- `index.html` — the shell: loading screen, menu bar, Play, Compare, Results, Rules, Help.
- `css/style.css` — colors and layout. Setup is blue, the board is white, the log is gray.
- `js/app.js` — tabs, worker messages, starting and stepping a game, Compare, Results.
- `js/worker.js` — Pyodide and the zip.
- `js/menu.js` — setup and Compare forms.
- `js/controls.js` — playback bar and keyboard.
- `js/renderer.js` — the canvas.
- `js/charts.js` — Chart.js bars.
- `js/help.js` — Rules and Help rendering.
- `py_bridge/web_api.py` — the Python functions the worker calls. In the zip this file is imported as `web_api`.
- `data/help.json` — Help text.
- `data/maps.json` — maps for the browser, generated.
- `data/models/` — Q-tables the worker registers by role.
- `data/results/` — precomputed tables for the Results tab.
- `py_bundle.zip` — generated. Not edited by hand.

## What does not cross the boundary

The canvas never applies a move by itself. It draws the state `web_api` returned. A button click in `app.js` becomes a worker message, then a Python call, then a new state, then another draw. Experiment CSVs and Q-tables are files. The page only reads the copies under `web/data/`.
