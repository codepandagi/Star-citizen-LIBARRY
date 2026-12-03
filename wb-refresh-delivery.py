#!/usr/bin/env python3
"""Deliver exactly three public WB data files to trusted local mirrors and ZIP.

No network, inventory, credentials or directory-wide copy is performed. The
configuration is private machine state, never a ZIP input. CLI emits one JSON
object; see --help and the module-level FILES constant for its narrow scope.
"""
from __future__ import annotations

import argparse
from collections import Counter
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import sys
import tempfile
import uuid
import zipfile

FILES = (
    "sources/wb-history.json",
    "sources/ccu-official-review.json",
    "public/maintenance-log.json",
)
MAX_JSON_BYTES = 32 * 1024 * 1024


class DeliveryError(Exception):
    def __init__(self, status, message, details=None, manifest=None):
        super().__init__(message)
        self.status, self.details, self.manifest = status, details, manifest


def stamp():
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def sha(data):
    return hashlib.sha256(data).hexdigest()


def file_hash(path):
    if not path.exists():
        return None
    if not path.is_file():
        raise DeliveryError("invalid", "Expected a regular file", {"path": str(path)})
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def strict_json(raw):
    def pairs(items):
        result = {}
        for key, value in items:
            if key in result:
                raise ValueError("Duplicate JSON object key: " + key)
            result[key] = value
        return result

    def constant(value):
        raise ValueError("Invalid JSON numeric constant: " + value)

    return json.loads(raw.decode("utf-8-sig"), object_pairs_hook=pairs, parse_constant=constant)


def encode(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def under(base, relative):
    lexical = base / relative
    target = lexical.resolve()
    if target != lexical or not target.is_relative_to(base) or target == base:
        raise DeliveryError("invalid", "A fixed public path escapes its configured root", {"path": str(target)})
    return target


def absolute_path(value, field):
    if not isinstance(value, str) or not value or not Path(value).is_absolute():
        raise DeliveryError("invalid", field + " must be an absolute local path")
    return Path(value).resolve()


def load_config(config_path):
    raw = config_path.read_bytes()
    if len(raw) > 1024 * 1024:
        raise DeliveryError("invalid", "Delivery config is too large")
    try:
        config = strict_json(raw)
    except (ValueError, UnicodeError) as error:
        raise DeliveryError("invalid", "Delivery config is not valid JSON: " + str(error)) from error
    if not isinstance(config, dict):
        raise DeliveryError("invalid", "Delivery config must be a JSON object")
    root = absolute_path(config.get("root"), "root")
    archive = absolute_path(config.get("archive"), "archive")
    backup = absolute_path(config.get("backup_dir"), "backup_dir")
    values = config.get("destinations")
    if not isinstance(values, list) or not 1 <= len(values) <= 8:
        raise DeliveryError("invalid", "destinations must contain 1 to 8 mirror roots")
    destinations = [absolute_path(value, "destination") for value in values]
    if not root.is_dir() or any(not value.is_dir() for value in destinations):
        raise DeliveryError("invalid", "Source and mirror roots must already exist")
    if not archive.is_file() or archive.suffix.lower() != ".zip":
        raise DeliveryError("invalid", "archive must be an existing ZIP file")
    if len(set(destinations)) != len(destinations) or root in destinations:
        raise DeliveryError("invalid", "Mirror roots must be distinct from one another and the source")
    for index, destination in enumerate(destinations):
        if any(destination.is_relative_to(other) or other.is_relative_to(destination)
               for other in destinations[index + 1:]):
            raise DeliveryError("invalid", "Mirror roots may not be nested")
        if backup == destination or backup.is_relative_to(destination):
            raise DeliveryError("invalid", "backup_dir must be outside every shared mirror")
    if backup == archive or config_path == archive:
        raise DeliveryError("invalid", "Archive, config and backup paths overlap")
    prefix = config.get("archive_prefix")
    if (not isinstance(prefix, str) or not prefix or "\\" in prefix or prefix.startswith("/")
            or any(part in ("", ".", "..") for part in prefix.rstrip("/").split("/"))):
        raise DeliveryError("invalid", "archive_prefix must be a safe nonempty ZIP directory prefix")
    prefix = str(PurePosixPath(prefix.rstrip("/"))) + "/"
    expected = config.get("expected_previous_hashes")
    if not isinstance(expected, dict) or set(expected) != set(FILES):
        raise DeliveryError("invalid", "expected_previous_hashes must contain exactly the three fixed public paths")
    if any(value is not None and (not isinstance(value, str) or not re.fullmatch(r"[a-fA-F0-9]{64}", value))
           for value in expected.values()):
        raise DeliveryError("invalid", "Expected hashes must be SHA-256 hex strings or null for an absent file")
    expected = {key: value.lower() if value else None for key, value in expected.items()}
    all_targets = [under(destination, name) for destination in destinations for name in FILES]
    if archive in all_targets or config_path in all_targets or config_path in [under(root, name) for name in FILES]:
        raise DeliveryError("invalid", "Config or archive overlaps a fixed data file")
    return config, raw, root, destinations, archive, prefix, backup, expected


def read_sources(root):
    result = {}
    for name in FILES:
        path = under(root, name)
        if not path.is_file() or path.stat().st_size > MAX_JSON_BYTES:
            raise DeliveryError("invalid", "Missing or oversized public JSON", {"path": str(path)})
        raw = path.read_bytes()
        try:
            value = strict_json(raw)
        except (ValueError, UnicodeError) as error:
            raise DeliveryError("invalid", "Public data is not valid JSON", {"path": name, "reason": str(error)}) from error
        if name == FILES[0]:
            valid = isinstance(value, dict) and value.get("schema") == 1 and isinstance(value.get("offers"), list)
        elif name == FILES[1]:
            valid = isinstance(value, dict) and isinstance(value.get("officialOffers"), list) and isinstance(value.get("historicalOffers"), list)
        else:
            valid = isinstance(value, list) and all(isinstance(row, dict) for row in value)
        if not valid:
            raise DeliveryError("invalid", "Unexpected public data shape", {"path": name})
        result[name] = raw
    return result


def inspect_previous(destinations, archive, prefix, expected):
    targets, conflicts = [], []
    for index, destination in enumerate(destinations):
        for name in FILES:
            path = under(destination, name)
            actual = file_hash(path)
            targets.append({"path": path, "relative": name, "mirror": index, "old_hash": actual})
            if actual != expected[name]:
                conflicts.append({"kind": "mirror", "path": str(path), "expected": expected[name], "actual": actual})
    with zipfile.ZipFile(archive) as handle:
        infos = handle.infolist()
        duplicates = [name for name, count in Counter(info.filename for info in infos).items() if count > 1]
        if duplicates:
            raise DeliveryError("invalid", "Archive contains ambiguous duplicate names", {"entries": duplicates})
        names = set(handle.namelist())
        for name in FILES:
            entry = prefix + name
            actual = sha(handle.read(entry)) if entry in names else None
            if actual != expected[name]:
                conflicts.append({"kind": "archive", "path": entry, "expected": expected[name], "actual": actual})
    if conflicts:
        raise DeliveryError("conflict", "A mirror or ZIP entry changed since the last approved delivery; nothing overwritten", conflicts)
    return targets


def temp_bytes(target, data):
    target.parent.mkdir(parents=True, exist_ok=True)
    fd, name = tempfile.mkstemp(prefix="." + target.name + ".wb-", suffix=".tmp", dir=target.parent)
    path = Path(name)
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write(data)
            handle.flush()
            os.fsync(handle.fileno())
    except BaseException:
        path.unlink(missing_ok=True)
        raise
    return path


def temp_copy(target, source):
    target.parent.mkdir(parents=True, exist_ok=True)
    fd, name = tempfile.mkstemp(prefix="." + target.name + ".wb-", suffix=".tmp", dir=target.parent)
    temporary = Path(name)
    try:
        with os.fdopen(fd, "wb") as output, source.open("rb") as incoming:
            shutil.copyfileobj(incoming, output, length=1024 * 1024)
            output.flush()
            os.fsync(output.fileno())
        return temporary
    except BaseException:
        temporary.unlink(missing_ok=True)
        raise


def atomic_json(target, value):
    temporary = temp_bytes(target, encode(value))
    try:
        os.replace(temporary, target)
    finally:
        temporary.unlink(missing_ok=True)


def prepare_archive(archive, prefix, sources):
    fd, name = tempfile.mkstemp(prefix="." + archive.stem + ".wb-", suffix=".zip", dir=archive.parent)
    os.close(fd)
    candidate = Path(name)
    try:
        shutil.copy2(archive, candidate)
        selected = {prefix + name for name in FILES}
        with zipfile.ZipFile(candidate, "a", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as handle:
            # Preserve every unrelated compressed payload verbatim. Drop only the
            # three old central-directory records before appending their updates.
            handle.filelist = [info for info in handle.filelist if info.filename not in selected]
            handle.NameToInfo = {info.filename: info for info in handle.filelist}
            for name in FILES:
                handle.writestr(prefix + name, sources[name])
        with zipfile.ZipFile(candidate) as handle:
            if len(handle.namelist()) != len(set(handle.namelist())):
                raise DeliveryError("invalid", "Prepared archive has duplicate names")
            invalid = handle.testzip()
            if invalid:
                raise DeliveryError("invalid", "Prepared archive failed CRC validation", {"entry": invalid})
            for name in FILES:
                if sha(handle.read(prefix + name)) != sha(sources[name]):
                    raise DeliveryError("invalid", "Prepared archive failed public-data hash validation", {"entry": name})
        return candidate, file_hash(candidate)
    except BaseException:
        candidate.unlink(missing_ok=True)
        raise


def replace_file(temporary, target):
    """Single mutation point, also injectable by regression tests."""
    os.replace(temporary, target)


def rollback(committed):
    problems = []
    for entry in reversed(committed):
        path = entry["path"]
        try:
            if file_hash(path) != entry["new_hash"]:
                raise ValueError("Changed after publication; preserving the intervening edit")
            if entry["old_hash"] is None:
                path.unlink(missing_ok=True)
            else:
                backup = entry["backup"]
                if file_hash(backup) != entry["old_hash"]:
                    raise ValueError("Backup hash mismatch")
                temporary = temp_copy(path, backup)
                try:
                    replace_file(temporary, path)
                finally:
                    temporary.unlink(missing_ok=True)
            if file_hash(path) != entry["old_hash"]:
                raise ValueError("Rollback verification failed")
        except Exception as error:
            problems.append({"path": str(path), "reason": str(error)})
    return problems


def deliver(config_path, check=False):
    config_path = Path(config_path).resolve()
    lock = config_path.with_name(config_path.name + ".lock")
    acquired = False
    temporary_files, committed = [], []
    transaction_dir, manifest = None, None
    try:
        try:
            fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        except FileExistsError as error:
            raise DeliveryError("busy", "Another delivery or an unresolved interrupted delivery holds the config lock", {"lock": str(lock)}) from error
        acquired = True
        with os.fdopen(fd, "wb") as handle:
            handle.write(encode({"pid": os.getpid(), "started_at": stamp()}))
        config, config_raw, root, destinations, archive, prefix, backup_dir, expected = load_config(config_path)
        sources = read_sources(root)
        new_hashes = {name: sha(raw) for name, raw in sources.items()}
        targets = inspect_previous(destinations, archive, prefix, expected)
        if new_hashes == expected:
            return {"status": "unchanged", "source_hashes": new_hashes}
        if check:
            return {"status": "ready", "would_update": len(targets), "source_hashes": new_hashes, "archive": str(archive)}
        archive_old_hash = file_hash(archive)
        candidate, archive_new_hash = prepare_archive(archive, prefix, sources)
        temporary_files.append(candidate)
        # Re-check both the source generation and all baselines after ZIP work.
        if {name: sha(raw) for name, raw in read_sources(root).items()} != new_hashes:
            raise DeliveryError("conflict", "Source data changed while the delivery was being prepared")
        inspect_previous(destinations, archive, prefix, expected)
        if file_hash(archive) != archive_old_hash or config_path.read_bytes() != config_raw:
            raise DeliveryError("conflict", "Archive or trusted config changed during preparation")
        transaction_dir = backup_dir / (datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ-") + uuid.uuid4().hex[:12])
        transaction_dir.mkdir(parents=True, mode=0o700, exist_ok=False)
        manifest_path = transaction_dir / "manifest.json"
        for entry in targets:
            entry["backup"] = transaction_dir / "mirrors" / str(entry["mirror"]) / entry["relative"]
            if entry["old_hash"] is not None:
                entry["backup"].parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(entry["path"], entry["backup"])
                if file_hash(entry["backup"]) != entry["old_hash"]:
                    raise DeliveryError("conflict", "Mirror changed while backing up", {"path": str(entry["path"])})
            entry["new_hash"] = new_hashes[entry["relative"]]
            entry["temporary"] = temp_bytes(entry["path"], sources[entry["relative"]])
            temporary_files.append(entry["temporary"])
        archive_backup = transaction_dir / "archive.before.zip"
        shutil.copy2(archive, archive_backup)
        if file_hash(archive_backup) != archive_old_hash:
            raise DeliveryError("conflict", "Archive changed while backing up")
        config_backup = transaction_dir / "config.before.json"
        config_backup.write_bytes(config_raw)
        updated_config = {**config, "expected_previous_hashes": new_hashes, "last_delivery": {"checked_at": stamp(), "manifest": str(manifest_path), "archive_sha256": archive_new_hash}}
        config_new = encode(updated_config)
        config_temporary = temp_bytes(config_path, config_new)
        temporary_files.append(config_temporary)
        manifest = {"schema": 1, "status": "prepared", "started_at": stamp(), "config_path": str(config_path), "archive": str(archive), "archive_previous_sha256": archive_old_hash, "archive_sha256": archive_new_hash, "source_hashes": new_hashes, "previous_hashes": expected, "files": [{"path": str(entry["path"]), "relative": entry["relative"], "backup": str(entry["backup"]), "previous_sha256": entry["old_hash"], "sha256": entry["new_hash"]} for entry in targets], "private_backup": True}
        atomic_json(manifest_path, manifest)
        inspect_previous(destinations, archive, prefix, expected)
        if file_hash(archive) != archive_old_hash or config_path.read_bytes() != config_raw or {name: sha(raw) for name, raw in read_sources(root).items()} != new_hashes:
            raise DeliveryError("conflict", "Delivery inputs changed before commit")
        manifest["status"] = "committing"
        atomic_json(manifest_path, manifest)
        for entry in targets:
            if file_hash(entry["path"]) != entry["old_hash"]:
                raise DeliveryError("conflict", "Mirror changed before commit", {"path": str(entry["path"])})
            replace_file(entry["temporary"], entry["path"])
            committed.append(entry)
        archive_entry = {"path": archive, "backup": archive_backup, "old_hash": archive_old_hash, "new_hash": archive_new_hash}
        if file_hash(archive) != archive_old_hash:
            raise DeliveryError("conflict", "Archive changed during mirror commit; preserving the intervening edit")
        replace_file(candidate, archive)
        committed.append(archive_entry)
        config_entry = {"path": config_path, "backup": config_backup, "old_hash": sha(config_raw), "new_hash": sha(config_new)}
        if config_path.read_bytes() != config_raw:
            raise DeliveryError("conflict", "Trusted config changed during commit; preserving the intervening edit")
        replace_file(config_temporary, config_path)
        committed.append(config_entry)
        for entry in committed:
            if file_hash(entry["path"]) != entry["new_hash"]:
                raise OSError("Published file hash verification failed: " + str(entry["path"]))
        manifest.update(status="delivered", completed_at=stamp())
        atomic_json(manifest_path, manifest)
        return {"status": "delivered", "manifest": str(manifest_path), "source_hashes": new_hashes, "archive_sha256": archive_new_hash, "mirrors_updated": len(destinations), "files_updated": len(targets)}
    except Exception as error:
        problems = rollback(committed) if committed else []
        status = "rollback_failed" if problems else ("failed" if committed else getattr(error, "status", "failed"))
        if transaction_dir is not None:
            if manifest is None:
                manifest = {"schema": 1, "private_backup": True, "started_at": stamp()}
            manifest.update(status="rollback_failed" if problems else "rolled_back" if committed else "aborted", failure=str(error), rollback_problems=problems, completed_at=stamp())
            try:
                atomic_json(transaction_dir / "manifest.json", manifest)
            except Exception as manifest_error:
                problems.append({"path": str(transaction_dir / "manifest.json"), "reason": str(manifest_error)})
                status = "rollback_failed" if committed else "failed"
        if isinstance(error, DeliveryError) and not committed and not problems:
            error.manifest = str(transaction_dir / "manifest.json") if transaction_dir else None
            raise
        raise DeliveryError(status, str(error), problems or getattr(error, "details", None), str(transaction_dir / "manifest.json") if transaction_dir else None) from error
    finally:
        for path in temporary_files:
            try:
                path.unlink(missing_ok=True)
            except OSError:
                pass
        if acquired:
            lock.unlink(missing_ok=True)


def main(argv=None):
    parser = argparse.ArgumentParser(description="Atomically deliver three fixed public WB JSON files; never copy arbitrary directories.")
    parser.add_argument("--config", required=True, help="Trusted private local JSON config (absolute file paths inside it)")
    parser.add_argument("--check", action="store_true", help="Validate data, hashes and archive entries without publishing or backups")
    args = parser.parse_args(argv)
    try:
        result = deliver(args.config, args.check)
        code = 0
    except DeliveryError as error:
        result = {"status": error.status, "error": str(error)}
        if error.details is not None:
            result["details"] = error.details
        if error.manifest:
            result["manifest"] = error.manifest
        code = {"invalid": 2, "conflict": 3, "busy": 4, "failed": 5, "rollback_failed": 6}.get(error.status, 5)
    except Exception as error:
        result, code = {"status": "invalid", "error": str(error)}, 2
    print(json.dumps(result, ensure_ascii=False))
    return code


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    raise SystemExit(main())
