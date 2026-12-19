#!/usr/bin/env python3
"""Replay the two shipping engines and browser port against the original frame records."""
import argparse
import math
import os
import sys
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent.parent
START = Path.cwd()
os.chdir(ROOT)
FIX = ROOT / "tests/fixtures"
RATES = (24,30,60,90,120)
TOLERANCE = 1e-9

def parse(data):
    lines = [list(map(float, s.split())) for s in data.splitlines()]
    if len(lines) != 6884:
        raise ValueError(f"Expected 6884 frames, got {len(lines)}")
    i = 0
    for hz in RATES:
        for n in range(16*hz+340):
            row = lines[i]
            size = 5 if 16*hz <= n < 16*hz+240 else 3
            if len(row)!=size or not all(map(math.isfinite,row)):
                raise ValueError(f"Invalid frame {i+1}")
            if not all(.5-1e-9 <= x <= 100+1e-9 for x in row[:3]):
                raise ValueError(f"Out of bounds on frame {i+1}")
            i+=1
    return lines

def compare(name, raw):
    other = parse(raw)
    err = 0
    for i,(a,b) in enumerate(zip(ref,other),1):
        delta = max(abs(x-y) for x,y in zip(a,b))
        if delta > TOLERANCE:
            raise ValueError(f"{name}: frame {i}, expected {a}, actual {b}, max error {delta}")
        err=max(err,delta)
    print(f"PASS {name}: 6884 samples, max absolute error {err:.6g}", flush=True)

def run(*args):
    subprocess.run(args, check=True)

def replay(name, *args):
    compare(name, subprocess.check_output(args,text=True))

def test_swift(tmp):
    swift = "assets/ios/ZoomMotion.swift"
    run("swiftc","-frontend","-parse",*sorted(Path("assets/ios").glob("*.swift")))
    run("swiftc",swift,"tests/swift/ZoomMotionTests.swift","-o",tmp/"tests")
    run(tmp/"tests")
    run("swiftc",swift,"tests/swift/main.swift","-o",tmp/"replay")
    replay("Swift",tmp/"replay")

def test_kotlin(tmp):
    jar = tmp/"test.jar"
    run("kotlinc","assets/android/ZoomMotion.kt","assets/android/ZoomAnimator.kt",
        "tests/kotlin/Compare.kt","tests/kotlin/Clock.kt","tests/kotlin/AnimatorTests.kt",
        "-include-runtime","-d",jar)
    replay("Kotlin","java","-cp",jar,"CompareKt")
    run("java","-cp",jar,"com.littlekenzy.lumencam.ui.camera.AnimatorTestsKt")

if __name__=="__main__":
    ap=argparse.ArgumentParser()
    ap.add_argument("--engines",nargs="+",choices=["swift","kotlin","web","fixtures"],
                    help="Explicit engines are required to be installed. Default runs available tools.")
    ap.add_argument("--check",type=Path,help="Check the text output of an additional port")
    args=ap.parse_args()
    ref=parse((FIX/"ios-6.6.0.txt").read_text())
    compare("original Android vs iOS",(FIX/"android-4.0.7.txt").read_text())
    if args.check: compare(str(args.check),(START / args.check).read_text())
    with tempfile.TemporaryDirectory(prefix="lucida-zoom-") as folder:
        for key,cmd in (("web","node"),("swift","swiftc"),("kotlin","kotlinc")):
            if args.engines and key not in args.engines: continue
            if not shutil.which(cmd):
                if args.engines: raise SystemExit(f"Missing {cmd}")
                print("SKIP missing",cmd)
                continue
            if key=="web": replay("JavaScript","node","tests/web-replay.cjs")
            if key=="swift": test_swift(Path(folder))
            if key=="kotlin": test_kotlin(Path(folder))
