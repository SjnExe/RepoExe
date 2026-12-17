import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'colossal-cave-adventure',
  version: '1.22',
  revision: 0,
  auto_update: true,
  update_strategy: 'git_tag',
  section: 'games',
  interface: 'cli',
  tags: ['game::adventure', 'interface::commandline', 'role::program', 'implemented-in::c'],
  description:
    'Colossal Cave Adventure (open-adventure)\n Modernized C port of the classic Crowther and Woods text adventure game.',
  license: 'BSD-2-Clause',
  homepage: 'http://www.catb.org/~esr/open-adventure/',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://gitlab.com/esr/open-adventure.git#{version}',
  build_deps: ['libedit'],
  deps: ['libedit'],
  phases: {
    prepare: `curl -fsSL https://files.pythonhosted.org/packages/54/ed/79a089b6be93607fa5cdaedf301d7dfb23af5f25c398d5ead2525b063e17/pyyaml-6.0.2.tar.gz | tar xz --strip-components=2 -C . --wildcards '*/lib/yaml'
PYTHONPATH="$PWD" python3 ./make_dungeon.py
rm -rf yaml
`,
    make: `NDK="\${NDK:-/opt/android-ndk}"
NDK_BIN="\${NDK}/toolchains/llvm/prebuilt/linux-x86_64/bin"
ARCH_SEL="\${TARGET_ARCH:-aarch64}"
unset TARGET_ARCH
case "\${ARCH_SEL}" in
  aarch64|arm64) CLANG_PREFIX="aarch64-linux-android24" ;;
  arm) CLANG_PREFIX="armv7a-linux-androideabi24" ;;
  x86_64) CLANG_PREFIX="x86_64-linux-android24" ;;
  i686) CLANG_PREFIX="i686-linux-android24" ;;
esac
CC="\${NDK_BIN}/\${CLANG_PREFIX}-clang"
make -j4 advent \\
  CC="\${CC}" \\
  INC="-I\${PREFIX}/include" \\
  LDFLAGS="\${LDFLAGS}" \\
  LIBS="-L\${PREFIX}/lib -Wl,-rpath=\${PREFIX}/lib -ledit"
`,
    install: `install -Dm755 advent "\${DESTDIR}\${PREFIX}/bin/advent"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/advent" 2>/dev/null || true
fi
`,
    test: elfTest('advent'),
  },
});
