#!/usr/bin/env bash
# Requires an Android SDK (set ANDROID_JAR or ANDROID_HOME) and Kotlin 2.3.20.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
jar="${ANDROID_JAR:-${ANDROID_HOME:?Set ANDROID_HOME or ANDROID_JAR}/platforms/android-36/android.jar}"
test -s "$jar"
lib="$(cd "$(dirname "$(command -v kotlinc)")/../lib" && pwd)"
test -s "$lib/compose-compiler-plugin.jar"
cp="$jar:$lib/kotlinx-coroutines-core-jvm.jar"
while read -r hash url; do
    name=${url##*/}
    file="$tmp/$name"
    if [[ -n "${LUCIDA_CACHE:-}" && -s "$LUCIDA_CACHE/$name" ]]; then
        cp "$LUCIDA_CACHE/$name" "$file"
    else
        curl --proto '=https' -fsSL --retry 3 "$url" -o "$file"
    fi
    echo "$hash  $file" | sha256sum --check --status
    if [[ "$file" == *.aar ]]; then
        unzip -p "$file" classes.jar >"$file.jar"
        file="$file.jar"
    fi
    cp="$cp:$file"
done < tests/kotlin/dependencies.txt
kotlinc assets/android/*.kt examples/android/*.kt tests/kotlin/ZoomMotionTest.kt \
    -Xplugin="$lib/compose-compiler-plugin.jar" -cp "$cp" -include-runtime -d "$tmp/all.jar"
java -cp "$tmp/all.jar:$cp" org.junit.runner.JUnitCore com.littlekenzy.lumencam.domain.ZoomMotionTest
