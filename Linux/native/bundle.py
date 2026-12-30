#!/usr/bin/env python3
"""Collect the native library closure from Debian multiarch directories."""
import re
import shutil
import subprocess
import sys
from pathlib import Path

stage, root = map(Path, sys.argv[1:])
host = re.compile(r'lib(c|m|resolv|pthread|dl|rt|gcc_s|GL\w*|EGL\w*|OpenGL|drm\w*|gbm|X11|Xext|glib-2.0|gobject-2.0|gio-2.0|gmodule-2.0)\.so\.')
directories = [root, root/'pulseaudio', root/'libproxy', root/'libproxy/0.5.9']
packages = {}
for path in Path('/var/lib/dpkg/info').glob('*.list'):
    for name in path.read_text(errors='replace').splitlines():
        if '.so' in name:
            packages[name] = path.stem.split(':')[0]

todo = [stage/'bin/choghok', *(stage/'plugins').rglob('*.so')]
seen = set()
while todo:
    origin = todo.pop()
    info = subprocess.check_output(['readelf','-d',str(origin)],text=True)
    for name in re.findall(r'\(NEEDED\).*?\[(.*?)\]', info):
        if name in seen or host.match(name): continue
        seen.add(name)
        lib = next((p/name for p in directories if (p/name).is_file()),None)
        if not lib:
            lib = next(root.rglob(name),None)
        if not lib: raise SystemExit('Missing dependency '+name)
        shutil.copy(lib,stage/'lib'/name)
        todo.append(lib)
        pkg = packages.get(str(lib.resolve())) or packages.get(str(lib))
        if pkg:
            notice = Path('/usr/share/doc')/pkg/'copyright'
            if notice.is_file():shutil.copy(notice,stage/'licenses'/(pkg+'.txt'))
        else:
            print('Check license for',lib)
