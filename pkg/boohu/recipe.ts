import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'boohu',
  version: '0.13.0',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'tui',
  tags: ['game::rpg', 'interface::text-mode', 'role::program', 'implemented-in::go'],
  description:
    "Break Out Of Hareka's Underground roguelike\n Turn-based roguelike focused on short games, tactical positioning, and simple inventory.",
  license: 'ISC',
  homepage: 'https://github.com/anaseto/boohu',
  maintainer: '@SjnExe',
  build_system: 'go',
  source: 'https://github.com/anaseto/boohu.git#v{version}',
  formats: ['apt'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 1,
  },
  phases: {
    make: `NDK="\${NDK:-/opt/android-ndk}"
NDK_BIN="\${NDK}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) CLANG_PREFIX="aarch64-linux-android24"; GOARCH="arm64" ;;
  arm) CLANG_PREFIX="armv7a-linux-androideabi24"; GOARCH="arm" ;;
  x86_64) CLANG_PREFIX="x86_64-linux-android24"; GOARCH="amd64" ;;
  i686) CLANG_PREFIX="i686-linux-android24"; GOARCH="386" ;;
esac
CC="\${NDK_BIN}/\${CLANG_PREFIX}-clang"
export GOPATH="\${TMPDIR:-/tmp}/gopath"
export GOSUMDB=off
if [ ! -f go.mod ]; then
  go mod init github.com/anaseto/boohu
  go get github.com/nsf/termbox-go@v1.1.1
fi
CGO_ENABLED=1 GOOS=android GOARCH="\${GOARCH}" CC="\${CC}" go build -o boohu .
`,
    install: `set -e
install -Dm755 boohu "\${DESTDIR}\${PREFIX}/bin/boohu"
install -Dm644 boohu.6 "\${DESTDIR}\${PREFIX}/share/man/man6/boohu.6"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/boohu" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v boohu 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/boohu" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/boohu"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/boohu" ]; then
  BIN_PATH="\${PREFIX}/bin/boohu"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: boohu executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" || exit 1
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" | awk -F: '/Machine:/ {print $2}')" || exit 1
if { [ "$HOST_ARCH" = "x86_64" ] && echo "$ELF_MACHINE" | grep -qi "X86-64"; } || \\
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && echo "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  OUT="$(env -u LD_LIBRARY_PATH "$BIN_PATH" -h 2>&1 || true)"
  echo "$OUT" | grep -qi "boohu"
fi
`,
  },
});
