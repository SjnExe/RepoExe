import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'libgnome-games-support',
  version: '1.8.2',
  revision: 1,
  auto_update: false,
  component: 'gui',
  section: 'libs',
  interface: 'gui',
  tags: ['role::shared-lib', 'uitoolkit::gtk'],
  description:
    'Code shared between GNOME games\n libgnome-games-support is a small library intended for internal use by GNOME Games, providing score tracking and common widgets for GTK3.',
  license: 'LGPL-3.0-or-later',
  homepage: 'https://gitlab.gnome.org/GNOME/libgnome-games-support',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://gitlab.gnome.org/GNOME/libgnome-games-support.git#{version}',
  build_deps: ['gtk3', 'libgee'],
  deps: ['gtk3', 'libgee'],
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
  for f in "\${DESTDIR}\${PREFIX}/lib/libgnome-games-support"*.so*; do
    [ -f "$f" ] && termux-elf-cleaner "$f" 2>/dev/null || true
  done
fi
`,
    test: `LIB_PATH=""
for f in "\${DESTDIR}\${PREFIX}/lib/libgnome-games-support"*.so "\${PREFIX}/lib/libgnome-games-support"*.so; do
  if [ -e "$f" ]; then
    LIB_PATH="$f"
    break
  fi
done
if [ -z "$LIB_PATH" ]; then
  echo "Error: libgnome-games-support shared library not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$LIB_PATH"
`,
  },
});
