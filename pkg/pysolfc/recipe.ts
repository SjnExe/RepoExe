import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'pysolfc',
  version: '3.7.0',
  revision: 1,
  arch: 'all',
  component: 'gui',
  section: 'games',
  priority: 'optional',
  interface: 'gui',
  tags: ['game::card', 'uitoolkit::tk', 'interface::x11', 'role::program'],
  description:
    'Collection of more than 1200 solitaire card games\n PySol Fan Club Edition (PySolFC) is a feature-rich Python/Tkinter solitaire collection with multiple cardsets, backgrounds, undo, hints, and player statistics.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://pysolfc.sourceforge.io/',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/shlomif/PySolFC.git#pysolfc-{version}',
  formats: ['apt'],
  deps: ['python', 'python-tkinter', 'python-pillow'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 4,
  },
  phases: {
    configure: `python3 - << 'EOF'
with open('pysollib/settings.py', 'r', encoding='utf-8') as f:
    src = f.read()
target = "    DATA_DIRS = ["
replacement = "    DATA_DIRS = [\\n        os.environ.get('PREFIX', '/data/data/com.termux/files/usr') + '/share/PySolFC',"
if target not in src:
    raise SystemExit('Failed to locate DATA_DIRS in pysollib/settings.py')
with open('pysollib/settings.py', 'w', encoding='utf-8') as f:
    f.write(src.replace(target, replacement, 1))
EOF
`,
    build: `mkdir -p vendor
curl -fsSL "https://files.pythonhosted.org/packages/64/b4/17d4b0b2a2dc85a6df63d1157e028ed19f90d4cd97c36717afef2bc2f395/attrs-26.1.0-py3-none-any.whl" -o attrs.whl
unzip -q -o attrs.whl -d vendor
rm -f attrs.whl

curl -fsSL "https://files.pythonhosted.org/packages/a6/c4/0679472c60052c27efa612b4cd3ddd2a23e885dcdc73461781d2c802d39e/configobj-5.0.9-py2.py3-none-any.whl" -o configobj.whl
unzip -q -o configobj.whl -d vendor
rm -f configobj.whl

curl -fsSL "https://files.pythonhosted.org/packages/b8/83/b14bf5b2c8a8c6e6d793c0ebd292e8d82c20e9ee8104045087a1cabc6399/pysol_cards-0.24.0.tar.gz" | tar -xz -C vendor --strip-components=1 pysol_cards-0.24.0/pysol_cards
rm -rf vendor/*.dist-info
`,
    install: `APP_DIR="\${DESTDIR}\${PREFIX}/share/PySolFC"
mkdir -p "\${DESTDIR}\${PREFIX}/bin"
mkdir -p "\${APP_DIR}"
mkdir -p "\${DESTDIR}\${PREFIX}/share/applications"

cp pysol.py "\${APP_DIR}/"
cp -r pysollib "\${APP_DIR}/"
cp -r vendor "\${APP_DIR}/"

mkdir -p "\${APP_DIR}/data"
for d in html images sound tiles toolbar themes tcl; do
  if [ -d "data/\${d}" ]; then
    cp -r "data/\${d}" "\${APP_DIR}/data/"
  fi
done
for d in data/cardset-*; do
  if [ -d "\${d}" ]; then
    cp -r "\${d}" "\${APP_DIR}/data/"
  fi
done
if [ -f data/pysolfc.glade ]; then
  cp data/pysolfc.glade "\${APP_DIR}/data/"
fi

if [ -d locale ]; then
  mkdir -p "\${DESTDIR}\${PREFIX}/share/locale"
  cp -r locale/* "\${DESTDIR}\${PREFIX}/share/locale/"
fi

for icon_dir in data/images/icons/*; do
  if [ -d "\${icon_dir}" ] && [ -f "\${icon_dir}/pysol.png" ]; then
    size="$(basename "\${icon_dir}")"
    mkdir -p "\${DESTDIR}\${PREFIX}/share/icons/hicolor/\${size}/apps"
    cp "\${icon_dir}/pysol.png" "\${DESTDIR}\${PREFIX}/share/icons/hicolor/\${size}/apps/pysol.png"
  fi
done

cp data/pysol.desktop "\${DESTDIR}\${PREFIX}/share/applications/pysol.desktop"

cat << 'EOF' > "\${DESTDIR}\${PREFIX}/bin/pysol.py"
#!/data/data/com.termux/files/usr/bin/sh
APP_PREFIX="\${PREFIX:-/data/data/com.termux/files/usr}"
export PYTHONPATH="\${APP_PREFIX}/share/PySolFC:\${APP_PREFIX}/share/PySolFC/vendor\${PYTHONPATH:+:\${PYTHONPATH}}"
exec python3 "\${APP_PREFIX}/share/PySolFC/pysol.py" "$@"
EOF
chmod +x "\${DESTDIR}\${PREFIX}/bin/pysol.py"
ln -sf pysol.py "\${DESTDIR}\${PREFIX}/bin/pysol"
`,
    test: `PYSOL_BIN=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/pysol" ]; then
  PYSOL_BIN="\${DESTDIR}\${PREFIX}/bin/pysol"
  APP_ROOT="\${DESTDIR}\${PREFIX}/share/PySolFC"
elif [ -x "\${PREFIX}/bin/pysol" ]; then
  PYSOL_BIN="\${PREFIX}/bin/pysol"
  APP_ROOT="\${PREFIX}/share/PySolFC"
fi
if [ -z "$PYSOL_BIN" ]; then
  echo "Error: pysol executable not found" >&2
  exit 1
fi
"$PYSOL_BIN" --version
PYTHONPATH="\${APP_ROOT}:\${APP_ROOT}/vendor" python3 -c "import attr, configobj, pysol_cards, pysollib.settings"
if python3 -c "import tkinter, PIL" 2>/dev/null; then
  PYTHONPATH="\${APP_ROOT}:\${APP_ROOT}/vendor" python3 -c "import tkinter, PIL, pysollib"
fi
`,
  },
});
