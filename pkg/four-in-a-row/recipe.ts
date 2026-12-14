import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'four-in-a-row',
  version: '3.38.1',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  component: 'gui',
  section: 'games',
  interface: 'gui',
  tags: ['game::board', 'uitoolkit::gtk', 'interface::x11', 'role::program'],
  description:
    'GNOME Four-in-a-Row game\n Make lines of the same color to win! A classic four-in-a-row game for GNOME.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://wiki.gnome.org/Apps/Four-in-a-row',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://gitlab.gnome.org/GNOME/four-in-a-row.git#{version}',
  build_deps: ['gtk3', 'gsound', 'librsvg', 'desktop-file-utils', 'shared-mime-info'],
  deps: ['gtk3', 'gsound', 'librsvg'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    prepare: `command -v valac >/dev/null 2>&1 || (sudo apt-get update -qq && sudo apt-get install -yq --no-install-recommends valac)
`,
    configure: `export SCCACHE_DISABLE=1
export XDG_DATA_DIRS="\${PREFIX}/share:\${XDG_DATA_DIRS:-/usr/local/share:/usr/share}"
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
    make: `export XDG_DATA_DIRS="\${PREFIX}/share:\${XDG_DATA_DIRS:-/usr/local/share:/usr/share}"
ninja -C build -j4
`,
    install: `DESTDIR="\${DESTDIR}" ninja -C build install
rm -rf "\${PREFIX}/host-bin"
rm -f "\${PREFIX}/bin/glib-compile-resources" "\${DESTDIR}\${PREFIX}/bin/glib-compile-resources"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/four-in-a-row" 2>/dev/null || true
fi
`,
    test: elfTest('four-in-a-row'),
  },
});
