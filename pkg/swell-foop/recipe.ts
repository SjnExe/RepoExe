import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'swell-foop',
  version: '50.0',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'gui',
  section: 'games',
  priority: 'optional',
  interface: 'gui',
  tags: ['game::puzzle', 'uitoolkit::gtk', 'interface::x11', 'role::program'],
  description:
    'GNOME Swell Foop puzzle game\n Clear the screen by removing groups of colored and shaped tiles.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://wiki.gnome.org/Apps/Swell%20Foop',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://gitlab.gnome.org/GNOME/swell-foop.git#{version}',
  formats: ['apt'],
  build_deps: ['gtk4', 'libadwaita', 'librsvg', 'libgee', 'desktop-file-utils', 'shared-mime-info'],
  deps: ['gtk4', 'libadwaita', 'librsvg', 'libgee'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    configure: `export SCCACHE_DISABLE=1
mkdir -p "\${PREFIX}/bin"
mkdir -p "\${PREFIX}/host-bin"
if command -v glib-compile-resources >/dev/null 2>&1; then
  ln -sf "$(command -v glib-compile-resources)" "\${PREFIX}/host-bin/glib-compile-resources"
  ln -sf "$(command -v glib-compile-resources)" "\${PREFIX}/bin/glib-compile-resources"
fi
export PATH="\${PREFIX}/host-bin:\${PATH}"
export CFLAGS="-Wno-error \${CFLAGS:-}"
CROSS_FILE="/tmp/meson-cross.ini"
if [ -n "\${TMPDIR}" ] && [ -f "\${TMPDIR}/meson-cross.ini" ]; then
  CROSS_FILE="\${TMPDIR}/meson-cross.ini"
fi
meson setup build \\
  --cross-file "\${CROSS_FILE}" \\
  --prefix="\${PREFIX}" \\
  --libdir="\${PREFIX}/lib" \\
  -Dwarning_level=0
`,
    make: `ninja -C build -j4
`,
    install: `DESTDIR="\${DESTDIR}" ninja -C build install
rm -rf "\${PREFIX}/host-bin"
rm -f "\${PREFIX}/bin/glib-compile-resources" "\${DESTDIR}\${PREFIX}/bin/glib-compile-resources"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/swell-foop" 2>/dev/null || true
fi
`,
    test: `BIN_PATH=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/swell-foop" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/swell-foop"
elif [ -x "\${PREFIX}/bin/swell-foop" ]; then
  BIN_PATH="\${PREFIX}/bin/swell-foop"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: swell-foop executable not found" >&2
  exit 1
fi
READELF_OUT="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH")"
echo "$READELF_OUT"
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(printf '%s\\n' "$READELF_OUT" | awk -F: '/Machine:/ {gsub(/^[ \\t]+|[ \\t]+$/, "", $2); print $2}')"
if { [ "$HOST_ARCH" = "x86_64" ] && [ "$ELF_MACHINE" = "Advanced Micro Devices X86-64" ]; } || \\
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && [ "$ELF_MACHINE" = "AArch64" ] && [ -e /system/bin/linker64 ]; }; then
  if [ -n "\${DISPLAY:-}" ]; then
    env -u LD_LIBRARY_PATH "$BIN_PATH" --help >/dev/null
  fi
fi
`,
  },
});
