#!/usr/bin/env python3
"""Open School canonical reconciliation. Python >=3.10, standard library.
Default: read-only audit; output only to explicitly selected external SQLite.
Never delete, merge, force-push, publish private data or install dependencies.
Public project context (not personal memory):
- Campus main: 428 materials at 2026-12-22, 454 search entries.
- Atlas: 1238 multilingual records, not unique courses; 1267 original files.
- Instituto: historical web-first interface; simulated tutor, no live model.
- Historical WSGI source: cb348398eb3d74ac6aee787eb718adda0d67fb1e.
- Atlas source: 626d04626beb7828079480b12cadc64fccce0df7.
- Recovery: b133e0a0949592807f4cae1634015815a24e06cb.
- Earlier validated publication: 7990ec950edc2491eebcc962c95ed86491557d40.
- Latest observed pre-recovery main: 8ad32f3fe3b46809d87cb08b32c1d4b1ab150c28.
- Main is canonical; preserve identity, source licenses, local progress.
- Pages is static; restored WSGI is optional local code, not a deployed API.
- No claims of complete Drive/PC reconciliation without inspecting bytes.
Sources: https://git-scm.com/docs/git-restore
https://docs.python.org/3/library/wsgiref.html
https://docs.python.org/3/library/zipfile.html
https://docs.python.org/3/library/sqlite3.html
https://playwright.dev/python/docs/browsers
https://developers.openai.com/blog/skills-agents-sdk
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import runpy
import sqlite3
import stat
import subprocess
import sys
import tempfile
import threading
import zipfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath
from urllib.error import HTTPError
from urllib.request import urlopen
from wsgiref.simple_server import make_server
from wsgiref.validate import validator

ROOT = Path(__file__).resolve().parents[1]
BACKEND_REF = "cb348398eb3d74ac6aee787eb718adda0d67fb1e"
ATLAS_REF = "626d04626beb7828079480b12cadc64fccce0df7"
RECOVERY_REF = "b133e0a0949592807f4cae1634015815a24e06cb"
MAX_MEMBER = 128 * 1024**2
MAX_ARCHIVE = 2 * 1024**3
SKIP = {".git", "node_modules", ".venv", "__pycache__", ".next", "dist", "_site"}
PRIVATE = re.compile(r"(^|/)(?:\.env(?:\.[^/]*)?|\.npmrc|\.netrc|id_rsa|id_ed25519|credentials[^/]*|secrets?[^/]*)(?:/|$)|\.(?:pem|p12|pfx|key)$", re.I)


def git(*args: str, root: Path = ROOT) -> bytes:
    return subprocess.check_output(["git", "-C", str(root), *args], timeout=120)


def require(ok: bool, message: str) -> None:
    if not ok:
        raise RuntimeError(message)


def tree(ref: str, root: Path = ROOT) -> dict[str, str]:
    result = {}
    for entry in git("ls-tree", "-r", "-z", ref, root=root).split(b"\0"):
        if not entry:
            continue
        meta, name = entry.split(b"\t", 1)
        mode, kind, oid = meta.decode().split()
        if kind == "blob" and mode != "120000":
            result[os.fsdecode(name)] = oid
    return result


def compare(main: dict[str, str], other: dict[str, str]) -> dict:
    by_hash = set(main.values())
    counts = Counter()
    for path, oid in other.items():
        if main.get(path) == oid:
            counts["same_path"] += 1
        elif oid in by_hash:
            counts["same_bytes_elsewhere"] += 1
        elif path in main:
            counts["different_version"] += 1
        else:
            counts["unmatched_path"] += 1
    return {"total": len(other), **dict(counts)}


def digest(stream, limit: int | None = None) -> tuple[str, int]:
    sha = hashlib.sha256()
    size = 0
    while block := stream.read(1024 * 1024):
        size += len(block)
        require(limit is None or size <= limit, "Stream exceeds safety budget")
        sha.update(block)
    return sha.hexdigest(), size


def safe_member(name: str) -> bool:
    p = PurePosixPath(name.replace("\\", "/"))
    return (not p.is_absolute() and ".." not in p.parts and ":" not in name
            and not PRIVATE.search(str(p)) and not any(part in SKIP for part in p.parts))


def archive_rows(path: Path):
    with zipfile.ZipFile(path) as archive:
        members = archive.infolist()
        require(len(members) <= 100000, "ZIP member count exceeds budget")
        require(sum(x.file_size for x in members) <= MAX_ARCHIVE, "ZIP exceeds budget")
        for item in members:
            if item.is_dir() or not safe_member(item.filename):
                continue
            if stat.S_ISLNK(item.external_attr >> 16):
                continue
            require(item.file_size <= MAX_MEMBER, "ZIP member exceeds budget")
            require(item.file_size <= 1000 * max(1, item.compress_size),
                    "ZIP ratio exceeds budget")
            with archive.open(item) as stream:
                sha, size = digest(stream, MAX_MEMBER)
            yield (str(path), item.filename, sha, size)


def file_rows(root: Path):
    for directory, dirs, names in os.walk(root, followlinks=False):
        dirs[:] = sorted(d for d in dirs if d not in SKIP and not
                         (Path(directory) / d).is_symlink())
        for name in sorted(names):
            p = Path(directory) / name
            rel = p.relative_to(root).as_posix()
            if p.is_symlink() or not p.is_file() or not safe_member(rel):
                continue
            if p.suffix.lower() == ".zip":
                yield from archive_rows(p)
            else:
                with p.open("rb") as stream:
                    sha, size = digest(stream)
                yield (str(root), rel, sha, size)


def backend_check(root: Path = ROOT) -> dict:
    backend = root / "backend"
    require((backend / "app/main.py").is_file(), "Recovered backend missing")
    sys.path.insert(0, str(backend))
    try:
        # Preserve and execute all historical pytest-style contract functions
        # without requiring pytest in the static deployment's environment.
        suite = runpy.run_path(str(backend / "tests/test_wsgi.py"))
        tests = sorted(k for k in suite if k.startswith("test_") and callable(suite[k]))
        require(len(tests) >= 4, "Missing historical backend contracts")
        for name in tests:
            suite[name]()
        from app.main import app
        with make_server("127.0.0.1", 0, validator(app)) as server:
            worker = threading.Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                base = f"http://127.0.0.1:{server.server_port}"
                checks = []
                for path, code in (("/health", 200), ("/api/v1/catalog", 200),
                                   ("/does-not-exist", 404)):
                    try:
                        response = urlopen(base + path, timeout=5)
                    except HTTPError as exc:
                        response = exc
                    with response:
                        require(response.status == code, f"Unexpected HTTP status: {path}")
                        value = json.loads(response.read())
                        require(isinstance(value, dict), "Invalid JSON contract")
                        if path == "/health":
                            require(value == {"status": "ok"}, "Health contract drift")
                        if path == "/api/v1/catalog":
                            require(value == {"items": []}, "Empty prototype contract drift")
                        checks.append({"path": path, "status": code})
            finally:
                server.shutdown()
                worker.join(timeout=5)
        return {"historical_contracts": len(tests), "http": checks,
                "deployment": "local WSGI only"}
    finally:
        sys.path.remove(str(backend))


def self_test() -> dict:
    require(compare({"a": "x", "b": "y"}, {"a": "x", "c": "y", "d": "z"})
            == {"total": 3, "same_path": 1, "same_bytes_elsewhere": 1,
                "unmatched_path": 1}, "Tree classification regression")
    require(not safe_member("../bad") and not safe_member("C:/bad")
            and not safe_member("nested/.env") and safe_member("a/b.html"),
            "Archive path filter regression")
    with tempfile.TemporaryDirectory() as temp:
        p = Path(temp) / "sample.zip"
        with zipfile.ZipFile(p, "w") as archive:
            archive.writestr("safe.txt", "hello")
            archive.writestr("../unsafe.txt", "ignored")
        rows = list(archive_rows(p))
        require(len(rows) == 1 and rows[0][2] == hashlib.sha256(b"hello").hexdigest(),
                "Archive hash regression")
    return {"self_test": "pass"}


def audit(args) -> dict:
    main = tree("HEAD", args.root)
    refs = git("for-each-ref", "--format=%(refname)",
               "refs/heads", "refs/remotes", "refs/tags", root=args.root).decode().splitlines()
    report = {"utc": datetime.now(timezone.utc).isoformat(),
              "head": git("rev-parse", "HEAD", root=args.root).decode().strip(),
              "head_blobs": len(main), "refs": {}, "historical_sources": {},
              "limitations": ["Git refs available locally only", "No automatic deletion",
                              "No remote/browser/GPU certification from local checks"]}
    for ref in refs:
        report["refs"][ref] = compare(main, tree(ref, args.root))
    for label, ref, prefix in (("atlas", ATLAS_REF, "atlas/"),
                               ("backend", BACKEND_REF, "backend/"),
                               ("recovery", RECOVERY_REF, "")):
        try:
            historical = {p: v for p, v in tree(ref, args.root).items() if p.startswith(prefix)}
            report["historical_sources"][label] = compare(main, historical)
        except subprocess.CalledProcessError:
            report["historical_sources"][label] = {"status": "missing local object"}
    if args.bank:
        bank = args.bank.resolve()
        require(not bank.is_relative_to(args.root.resolve()), "Evidence bank must be outside repository")
        bank.parent.mkdir(parents=True, exist_ok=True)
        with sqlite3.connect(bank) as db:
            db.execute("CREATE TABLE IF NOT EXISTS open_school_runs (utc TEXT, head TEXT, report TEXT)")
            db.execute("""CREATE TABLE IF NOT EXISTS open_school_files
                (source TEXT, path TEXT, sha256 TEXT, bytes INTEGER, scanned_utc TEXT,
                 PRIMARY KEY(source,path))""")
            scanned = 0
            for source in args.source:
                require(source.exists(), "Source path missing")
                require(not bank.is_relative_to(source.resolve()), "Bank inside scanned source")
                rows = archive_rows(source) if source.is_file() else file_rows(source)
                for record in rows:
                    db.execute("INSERT OR REPLACE INTO open_school_files VALUES (?,?,?,?,?)",
                               (*record, report["utc"]))
                    scanned += 1
            report["local_source_records_scanned"] = scanned
            report["local_duplicate_hash_groups"] = db.execute(
                "SELECT COUNT(*) FROM (SELECT sha256 FROM open_school_files GROUP BY sha256 HAVING COUNT(*)>1)"
            ).fetchone()[0]
            db.execute("INSERT INTO open_school_runs VALUES (?,?,?)",
                       (report["utc"], report["head"], json.dumps(report, ensure_ascii=False)))
    elif args.source:
        raise RuntimeError("--source requires external --bank")
    return report


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--root", type=Path, default=ROOT)
    p.add_argument("--bank", type=Path, help="Existing external canonical SQLite bank")
    p.add_argument("--source", type=Path, action="append", default=[],
                   help="Authorized local Drive mirror folder or ZIP; repeatable")
    p.add_argument("--backend-check", action="store_true", help="Run local WSGI contracts")
    p.add_argument("--self-test", action="store_true")
    args = p.parse_args()
    try:
        result = self_test() if args.self_test else {}
        if args.backend_check:
            result["backend"] = backend_check(args.root)
        if not args.self_test and not args.backend_check:
            result.update(audit(args))
        print(json.dumps(result, indent=2, ensure_ascii=False))
        return 0
    except Exception as exc:
        print(f"CANONICAL FAIL: {type(exc).__name__}: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
