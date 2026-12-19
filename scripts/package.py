#!/usr/bin/env python3
"""Create a reproducible, self-contained AI skill and offline browser demo."""
from pathlib import Path
from hashlib import sha256
import re
import zipfile

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
NAME = "lucida-smooth-zoom"
# The allowlist is independent of git. An extracted skill can rebuild itself.
FILES = {
    "": "SKILL.md README.md PROMPT.md LICENSE",
    "assets/ios": "ZoomMotion.swift DualZoomControl.swift CaptureZoom.swift",
    "assets/android": "ZoomMotion.kt ZoomAnimator.kt ZoomWheel.kt",
    "assets/web": "index.html zoom.js demo.js",
    "examples/ios": "ZoomBinding.swift",
    "examples/android": "CameraZoom.kt",
    "references": "design.md integration.md testing.md measurement.pdf preview.png",
    "references/upstream": "DualZoomControl.swift.txt ZoomAnimator.kt.txt ZoomWheel.kt.txt ZoomTicksBar.kt.txt LICENSE-Android.txt",
    "scripts": "verify.py package.py check-ios.sh check-android.sh",
    "tests/fixtures": "ios-6.6.0.txt android-4.0.7.txt",
    "tests/kotlin": "AnimatorTests.kt Clock.kt Compare.kt ZoomMotionTest.kt dependencies.txt",
    "tests/swift": "ZoomMotionTests.swift main.swift",
    "tests": "web-replay.cjs",
}

def read_sources():
    output = {}
    for directory, names in FILES.items():
        for name in names.split():
            path = ROOT / directory / name
            if path.resolve() != path or not path.is_file():
                raise ValueError(f"Missing file or symlink: {path}")
            output[path.relative_to(ROOT).as_posix()] = path.read_bytes()
    return output

def offline(files):
    html = files["assets/web/index.html"].decode()
    for file in ("zoom.js", "demo.js"):
        src = f'<script src="{file}"></script>'
        script = files["assets/web/" + file].decode()
        if html.count(src) != 1 or "</script" in script.lower():
            raise ValueError(f"Check script tag for {file}")
        html = html.replace(src, "<script>\n" + script + "\n</script>")
    if re.search(r'<script\b[^>]*\bsrc=', html, re.I):
        raise ValueError("Unexpected external script")
    return html.encode()

def validate(files):
    skill = files["SKILL.md"].decode()
    if not skill.startswith("---\nname: " + NAME + "\ndescription:") or "\n---\n" not in skill:
        raise ValueError("Missing skill metadata")
    for name, data in files.items():
        if not name.endswith(".md"):
            continue
        for ref in re.findall(r"\]\(([^)]+)\)", data.decode()):
            if ref.startswith(("https://", "#")):
                continue
            p = (ROOT / name).parent / ref.split("#")[0]
            if p.resolve().relative_to(ROOT).as_posix() not in files:
                raise ValueError(f"{name} references a missing file: {ref}")
    for path in ("examples/ios/ZoomBinding.swift", "examples/android/CameraZoom.kt"):
        if files[path] not in files["references/integration.md"]:
            raise ValueError(f"Example and guide differ: {path}")

def build():
    files = read_sources()
    files["demo.html"] = offline(files)
    validate(files)
    DIST.mkdir(exist_ok=True)
    if DIST.resolve() != DIST:
        raise ValueError("Output directory must not be a symlink")
    deliverables = {
        NAME + "-demo.html": files["demo.html"],
        "lucida-zoom-measurements.pdf": files["references/measurement.pdf"],
    }
    archive = DIST / (NAME + ".zip")
    for path in [archive, DIST/"SHA256SUMS.txt", *(DIST/k for k in deliverables)]:
        if path.is_symlink():
            raise ValueError(f"Refusing to overwrite symlink: {path}")
    with zipfile.ZipFile(archive, "w") as z:
        for key, data in sorted(files.items()):
            # Store without compression so separate zlib versions produce the same ZIP.
            info = zipfile.ZipInfo(NAME + "/" + key, (2026, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (0o100755 if key.startswith("scripts/") else 0o100644) << 16
            z.writestr(info, data)
    with zipfile.ZipFile(archive) as z:
        if z.testzip() or len(z.namelist()) != len(files):
            raise ValueError("Broken archive")
        for key, data in files.items():
            if z.read(NAME + "/" + key) != data:
                raise ValueError(f"Content changed: {key}")
    for key, data in deliverables.items():
        (DIST / key).write_bytes(data)
    names = sorted([archive.name, *deliverables])
    sums = "".join(f"{sha256((DIST/k).read_bytes()).hexdigest()}  {k}\n" for k in names)
    (DIST / "SHA256SUMS.txt").write_bytes(sums.encode())
    print(f"Verified {len(files)} entries in {archive.name}")
    print(sums, end="")

if __name__ == "__main__":
    build()
