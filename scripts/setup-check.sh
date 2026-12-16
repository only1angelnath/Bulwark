#!/usr/bin/env bash
# Prints toolchain versions. Targets: Stellar CLI 30.x, Node >= 22.12, Rust + wasm32v1-none.
echo "== git ==";     git --version
echo "== node ==";    node --version 2>&1   # need >= v22.12
echo "== npm ==";     npm --version 2>&1
echo "== rustc ==";   rustc --version 2>&1
echo "== cargo ==";   cargo --version 2>&1
echo "== targets =="; rustup target list --installed 2>&1   # need wasm32v1-none
echo "== stellar =="; stellar --version 2>&1               # need 30.x
