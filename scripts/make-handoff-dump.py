#!/usr/bin/env python3
"""Writes CODEBASE_MAIN.txt and CODEBASE_WEB.txt (plus copies of the docs) for handing the project to a new chat.
Run from anywhere inside the repo:  python3 scripts/make-handoff-dump.py [output_dir]
Default output: ~/Desktop/bulwark-handoff/
Includes: git-tracked files, new files not yet ignored, the gitignored internal/ folder and CLAUDE.local.md.
Omits: lockfiles, build output, binaries, .env files, files over 400 KB.
Refuses to write anything if it finds a Stellar secret key, a private-key block or a token."""
import os, re, subprocess, sys, shutil, datetime, pathlib

OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "~/Desktop/bulwark-handoff").expanduser()
ROOT = pathlib.Path(subprocess.check_output(["git", "rev-parse", "--show-toplevel"], text=True).strip())
os.chdir(ROOT)

SKIP_NAMES = {"package-lock.json", "Cargo.lock", "yarn.lock", "pnpm-lock.yaml"}
SKIP_DIRS = ("target/", "node_modules/", "dist/", "build/", ".git/", "coverage/")
MAX_BYTES = 400_000
SECRETS = [
    (re.compile(r"\bS[A-D][A-Z2-7]{54}\b"), "Stellar secret key"),
    (re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"), "private key block"),
    (re.compile(r"\bgh[pousr]_[A-Za-z0-9]{36,}\b"), "GitHub token"),
    (re.compile(r"\bgithub_pat_[A-Za-z0-9_]{50,}\b"), "GitHub fine-grained token"),
]

def listed():
    tracked = subprocess.check_output(["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"], text=True).split("\0")
    extra = []
    for base in ("internal",):
        for dp, _, fs in os.walk(base):
            for f in fs: extra.append(os.path.join(dp, f))
    if os.path.exists("CLAUDE.local.md"): extra.append("CLAUDE.local.md")
    seen, out = set(), []
    for p in tracked + extra:
        if p and p not in seen and os.path.isfile(p): seen.add(p); out.append(p)
    return sorted(out)

def wanted(p):
    name = os.path.basename(p)
    if name in SKIP_NAMES or name.startswith(".env") or name.endswith((".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".wasm", ".zip", ".pdf", ".woff", ".woff2")): return False
    if any(p.startswith(d) or ("/" + d) in ("/" + p) for d in SKIP_DIRS): return False
    return True

def read(p):
    b = open(p, "rb").read()
    if len(b) > MAX_BYTES or b"\0" in b[:8192]: return None
    return b.decode("utf-8", "replace")

files, skipped, hits = [], [], []
for p in listed():
    if not wanted(p): skipped.append((p, "excluded type/dir")); continue
    t = read(p)
    if t is None: skipped.append((p, "binary or too large")); continue
    for rx, label in SECRETS:
        if rx.search(t): hits.append((p, label))
    files.append((p, t))

if hits:
    print("REFUSING TO WRITE: possible secrets found:")
    for p, l in hits: print(f"  {p}: {l}")
    sys.exit(2)

head = subprocess.check_output(["git", "rev-parse", "--short", "HEAD"], text=True).strip()
dirty = subprocess.check_output(["git", "status", "--short"], text=True).strip()
stamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")

def dump(sel, title):
    lines = [f"# {title}", f"# generated {stamp}, git HEAD {head}, {len(sel)} files", f"# uncommitted changes at dump time: {'YES' if dirty else 'no'}", "# files:"]
    lines += [f"#   {p}" for p, _ in sel] + [""]
    for p, t in sel:
        lines += [f"===== FILE: {p} =====", t.rstrip("\n"), "===== END =====", ""]
    return "\n".join(lines)

web = [(p, t) for p, t in files if p.startswith("apps/web/")]
main = [(p, t) for p, t in files if not p.startswith("apps/web/")]
OUT.mkdir(parents=True, exist_ok=True)
(OUT / "CODEBASE_MAIN.txt").write_text(dump(main, "Bulwark codebase (everything except apps/web)"))
(OUT / "CODEBASE_WEB.txt").write_text(dump(web, "Bulwark codebase (apps/web)"))
for d in ("docs", "internal"):
    if os.path.isdir(d):
        for f in sorted(os.listdir(d)):
            if f.endswith(".md"): shutil.copy(os.path.join(d, f), OUT / f)
print(f"wrote {OUT}  (main {len(main)} files, web {len(web)} files, skipped {len(skipped)}), HEAD {head}, uncommitted: {'YES' if dirty else 'no'}")
for p, why in skipped[:15]: print(f"  skipped {p}: {why}")
