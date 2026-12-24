// github edit  : https://github.com/stopsopa/xx/edit/main/templates/xx.ts

// in order to run any xx command with custom export env var:
// (shopt -s expand_aliases; export ENVFILE=.env.ci; xx "docker up")

// 🚀 -
// ✅ -
// ⚙️  -
// 🗑️  -
// 🛑 -
// to call other xx commands from inside any xx command use:
//    shopt -s expand_aliases && source ~/.bashrc
// after that just do:
//   xx <command_name>
const S = "\\";
const GRAY = "\x1b[38;5;244m",
  BLACK = "\x1b[30m",
  RED = "\x1b[31m",
  GREEN = "\x1b[32m",
  YELLOW = "\x1b[33m",
  BLUE = "\x1b[34m",
  MAGENTA = "\x1b[35m",
  CYAN = "\x1b[36m",
  WHITE = "\x1b[37m",
  BOLD = "\x1b[1m",
  REVERSE = "\x1b[7m",
  RESET = "\x1b[0m";

const enter = `printf '\n${GREEN}Press Enter to continue (any other key exits)...${RESET}\n';old=$(stty -g);stty -icanon -echo
IFS= read -r -n1 k 2>/dev/null||IFS= read -r k;stty "$old"
[ -n "$k" ]&&exit 0;`;

const esc = `printf '\n${GREEN}Press any key to continue (Esc to exit)...${RESET}\n';old=$(stty -g);stty -icanon -echo
IFS= read -r -n1 k 2>/dev/null||IFS= read -r k;stty "$old"
[ "$k" = "$(printf '\\033')" ]&&exit 0;`;

type Command = {
  // required. Shell script, written to xx_generated.sh and executed with /bin/bash
  command: string;
  // default: name of the command. Shown under the menu for the selected row
  description?: string;
  // default: false = run straight away
  // true = ask "Run command?" first (XX_CONFIRM=false skips the question)
  confirm?: boolean;
  // default: false = executed with /bin/bash as a separate process
  // true = sourced in the current shell (cd, export, source venv/bin/activate stay after it ends)
  source?: boolean;
  // default: 0. Lower goes first: negative = top, positive = bottom
  // commands with the same order stay in the order of this file
  order?: number;
};

type Commands = Record<string, Command>;

type Ctx = {
  // arguments given after the name of the command: xx <name> [args]
  args: string[];
  // directory xx was called in. The script of the command is executed there,
  // also when this file lives somewhere else (xx --config <path>, XX_CONFIG)
  cwd: string;
  // absolute path of this file
  configPath: string;
  // absolute path of the directory of this file, to reach files living next to it:
  //   command: `/bin/bash "${ctx.configDir}/xx/tool.sh" "\${@}"`
  configDir: string;
};

export default (setup: Commands, ctx: Ctx): Commands => {
  return {
    help: {
      command: `
set -e
export NODE_OPTIONS=""

cat <<EEE

  🐙 GitHub: $(git ls-remote --get-url origin | awk '{\$1=\$1};1' | tr -d '\\n' | sed -E 's/git@github\\.com:([^/]+)\\/(.+)\\.git/https:\\/\\/github.com\\/\\1\\/\\2/g')

  game (after: xx dev):
    http://localhost:\${PORT:-4286}/game/

  docs:
    PLAN.md            - goal, decompile options, architecture, roadmap
    decompiled/MAP.md  - what is where in the decompiled swf

  commands:
    xx dev       - static server from the root of the project + tsc in watch mode
    xx build     - every game/**/*.ts to *.js right next to it (esm)
    xx type      - typecheck (tests included)
    xx "type watch" - typecheck in watch mode
    xx test      - unit tests + simulations (node:test)
    xx coverage  - tests with code coverage
    xx atlas     - rebuild game/assets from decompiled/

EEE
`,
      description: "what is this project: links, local urls, commands",
    },
    [`dev`]: {
      command: `
set -e
export NODE_OPTIONS=""
PORT="\${PORT:-4287}"

./node_modules/.bin/tsc -p tsconfig.build.json --watch --preserveWatchOutput &
TSC_PID="\${!}"
function cleanup {
  kill "\${TSC_PID}" 2> /dev/null || true
}
trap cleanup EXIT

cat <<EEE

    http://localhost:\${PORT}/game/

EEE

# detect python version and run one or another version
if python3 -c "import http.server" > /dev/null 2>&1; then
    echo -e "\\nrunning: python3 -m http.server \${PORT}\\n"
    python3 -m http.server \${PORT}
elif python -c "import http.server" > /dev/null 2>&1; then
    echo -e "\\nrunning: python -m http.server \${PORT}\\n"
    python -m http.server \${PORT}
elif python -c "import SimpleHTTPServer" > /dev/null 2>&1; then
    echo -e "\\nrunning: python -m SimpleHTTPServer \${PORT}\\n"
    python -m SimpleHTTPServer \${PORT}
else
    echo -e "\\nPython http server module not found\\n"
    exit 1
fi
`,
      description: `server of all files from the root of the project + tsc --watch, PORT=4286 by default`,
    },
    [`build`]: {
      command: `
set -e
export NODE_OPTIONS=""
./node_modules/.bin/tsc -p tsconfig.build.json
echo "build done: game/**/*.js"
`,
      description: `transpile every game/**/*.ts to *.js next to it (esm, tests excluded)`,
    },
    [`type`]: {
      command: `
set -e
export NODE_OPTIONS=""
./node_modules/.bin/tsc -p tsconfig.json --noEmit

cat <<EEE

  ${GREEN}🎉 All valid!${RESET}

EEE
`,
      description: `typecheck of game/**/*.ts including tests`,
    },
    [`type watch`]: {
      command: `
set -e
export NODE_OPTIONS=""
./node_modules/.bin/tsc -p tsconfig.json --noEmit --watch
`,
      description: `typecheck in watch mode, nothing is emitted`,
    },
    [`test`]: {
      command: `
set -e
export NODE_OPTIONS=""
node --test "\${@:-game/**/*.test.ts}"
`,
      description: `unit tests and simulations (node:test), optionally: xx test <file>`,
    },
    [`coverage`]: {
      command: `
set -e
export NODE_OPTIONS=""
node --test --experimental-test-coverage --test-coverage-include="game/**/*.ts" --test-coverage-exclude="game/**/*.test.ts" "game/**/*.test.ts"
`,
      description: `tests with code coverage of game/**/*.ts`,
    },
    [`atlas`]: {
      command: `
set -e
export NODE_OPTIONS=""
node scripts/atlas.ts
`,
      description: `rebuild game/assets and game/content/atlas.ts from decompiled/  [scripts/atlas.ts]`,
    },
    ...setup,
  };
};
