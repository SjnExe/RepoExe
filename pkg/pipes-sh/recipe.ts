import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'pipes-sh',
  version: '1.3.0',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: 'all',
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'tui',
  tags: ['game::toys', 'interface::text-mode', 'implemented-in::sh', 'role::program'],
  description:
    'Animated pipes terminal screensaver\n Draws randomized animated pipes across the terminal in Bash.',
  license: 'MIT',
  homepage: 'https://github.com/pipeseroni/pipes.sh',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://github.com/pipeseroni/pipes.sh.git#v{version}',
  formats: ['apt'],
  deps: ['bash'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 1,
  },
  phases: {
    install: `make install PREFIX="\${PREFIX}" DESTDIR="\${DESTDIR}"
`,
    test: `BIN_PATH=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/pipes.sh" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/pipes.sh"
elif [ -x "\${PREFIX}/bin/pipes.sh" ]; then
  BIN_PATH="\${PREFIX}/bin/pipes.sh"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: pipes.sh executable not found" >&2
  exit 1
fi
"$BIN_PATH" -v >/dev/null
`,
  },
});
