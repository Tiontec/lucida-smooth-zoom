#!/usr/bin/env bash
# Apple SDK compile-time integration check. Does not require a signing certificate.
set -euo pipefail
cd "$(dirname "$0")/.."
xcrun --sdk iphonesimulator swiftc -typecheck -parse-as-library -swift-version 5 \
    -target arm64-apple-ios15.0-simulator -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" \
    assets/ios/*.swift examples/ios/*.swift
