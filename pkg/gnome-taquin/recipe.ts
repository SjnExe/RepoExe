import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'gnome-taquin',
  version: '3.38.1',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  component: 'gui',
  section: 'games',
  interface: 'gui',
  tags: ['game::puzzle', 'uitoolkit::gtk', 'interface::x11', 'role::program'],
  description:
    'GNOME Taquin sliding-tile puzzle game\n Slide tiles to reconstruct a picture or arrange numbers in order.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://wiki.gnome.org/Apps/Taquin',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://gitlab.gnome.org/GNOME/gnome-taquin.git#{version}',
  build_deps: ['gtk3', 'gsound', 'librsvg', 'desktop-file-utils', 'shared-mime-info'],
  deps: ['gtk3', 'gsound', 'librsvg'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    prepare: `command -v valac >/dev/null 2>&1 || (sudo apt-get update -qq && sudo apt-get install -yq --no-install-recommends valac)
for f in src/*.vala; do
  [ -f "$f" ] || continue
  perl -i -0777 -pe 's/(\\[GtkChild\\]\\s+(?:private|protected|public|internal)\\s+)(?!unowned\\b)/\\1unowned /g; s/(\\[GtkChild\\]\\s+)(?!(?:private|protected|public|internal|unowned)\\b)/\\1unowned /g' "$f"
done
if [ -f src/overlayed-list.vala ]; then
  sed -i -E 's/\\bref (Box edit_mode_box|ListBox main_list_box|edit_mode_box|main_list_box)\\b/\\1/g' src/overlayed-list.vala
fi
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
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/gnome-taquin" 2>/dev/null || true
fi
`,
    test: elfTest('gnome-taquin'),
  },
});
