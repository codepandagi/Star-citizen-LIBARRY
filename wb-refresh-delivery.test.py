"""Isolated delivery regressions. Fixtures live only under this workspace/work."""
from contextlib import contextmanager
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
import zipfile

ROOT = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("wb_refresh_delivery", ROOT / "wb-refresh-delivery.py")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


@contextmanager
def fixture():
    with tempfile.TemporaryDirectory(prefix="wb-delivery-test-", dir=ROOT / "work") as folder:
        base = Path(folder)
        source = base / "source"
        destinations = [base / "mirror-one", base / "mirror-two"]
        for directory in [source, *destinations]:
            directory.mkdir()
        before = {
            module.FILES[0]: module.encode({"schema": 1, "offers": [{"id": "old-public-offer"}]}),
            module.FILES[1]: module.encode({"officialOffers": [], "historicalOffers": [{"id": "old-public-offer"}]}),
            module.FILES[2]: module.encode([{"date": "2026-11-04", "title": "old public update"}]),
        }
        after = {
            module.FILES[0]: module.encode({"schema": 1, "offers": [{"id": "new-public-offer", "price": 5}]}),
            module.FILES[1]: module.encode({"officialOffers": [], "historicalOffers": [{"id": "new-public-offer", "price": 5}]}),
            module.FILES[2]: module.encode([{"date": "2026-11-05", "title": "new public update"}]),
        }
        for name in module.FILES:
            for directory in destinations:
                target = directory / name
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(before[name])
            target = source / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(after[name])
        private = source / "storage/market-feedback.secret"
        private.parent.mkdir()
        private.write_text("PRIVATE-NOT-FOR-DISTRIBUTION", encoding="utf-8")
        prefix = "fixture-edition/"
        archive = base / "share.zip"
        with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_STORED) as handle:
            for name in module.FILES:
                handle.writestr(prefix + name, before[name])
            handle.writestr(prefix + "public/cargo/unchanged.txt", b"UNRELATED-PUBLIC-PAYLOAD")
        config = {
            "root": str(source),
            "destinations": [str(value) for value in destinations],
            "archive": str(archive),
            "archive_prefix": prefix,
            "backup_dir": str(base / "private-backups"),
            "expected_previous_hashes": {name: module.sha(raw) for name, raw in before.items()},
            "operator_note": "preserve trusted extra config fields",
        }
        config_path = base / "trusted.local.json"
        config_path.write_bytes(module.encode(config))
        yield {"base": base, "source": source, "destinations": destinations, "before": before,
               "after": after, "prefix": prefix, "archive": archive, "config": config,
               "config_path": config_path, "config_raw": config_path.read_bytes(),
               "archive_raw": archive.read_bytes()}


class DeliveryTests(unittest.TestCase):
    def assert_mirrors(self, f, expected):
        for destination in f["destinations"]:
            for name in module.FILES:
                self.assertEqual((destination / name).read_bytes(), expected[name])

    def test_success_zip_hashes_private_exclusion_and_next_generation(self):
        with fixture() as f:
            result = module.deliver(f["config_path"])
            self.assertEqual(result["status"], "delivered")
            self.assert_mirrors(f, f["after"])
            with zipfile.ZipFile(f["archive"]) as handle:
                names = handle.namelist()
                self.assertEqual(len(names), len(set(names)))
                self.assertIsNone(handle.testzip())
                for name in module.FILES:
                    self.assertEqual(handle.read(f["prefix"] + name), f["after"][name])
                self.assertEqual(handle.read(f["prefix"] + "public/cargo/unchanged.txt"), b"UNRELATED-PUBLIC-PAYLOAD")
                self.assertEqual(set(names), {f["prefix"] + name for name in module.FILES} | {f["prefix"] + "public/cargo/unchanged.txt"})
                self.assertFalse(any("trusted" in name or "secret" in name for name in names))
            config = json.loads(f["config_path"].read_text(encoding="utf-8"))
            self.assertEqual(config["expected_previous_hashes"], {name: module.sha(raw) for name, raw in f["after"].items()})
            self.assertEqual(config["operator_note"], f["config"]["operator_note"])
            manifest = json.loads(Path(result["manifest"]).read_text(encoding="utf-8"))
            self.assertEqual(manifest["status"], "delivered")
            self.assertEqual(manifest["archive_sha256"], module.file_hash(f["archive"]))
            self.assertEqual((Path(result["manifest"]).parent / "config.before.json").read_bytes(), f["config_raw"])
            self.assertEqual((Path(result["manifest"]).parent / "archive.before.zip").read_bytes(), f["archive_raw"])
            self.assertEqual(module.deliver(f["config_path"])["status"], "unchanged")
            self.assertEqual(len(list(Path(f["config"]["backup_dir"]).iterdir())), 1)
            # The persisted hashes authorize a later source generation, not only one run.
            newer = module.encode([{"date": "2026-11-05", "title": "second source generation"}])
            (f["source"] / module.FILES[2]).write_bytes(newer)
            self.assertEqual(module.deliver(f["config_path"])["status"], "delivered")
            self.assertEqual((f["destinations"][1] / module.FILES[2]).read_bytes(), newer)

    def test_manual_mirror_edit_conflicts_without_any_publish_or_backup(self):
        with fixture() as f:
            edited = f["destinations"][1] / module.FILES[1]
            edited.write_bytes(b'{"manual": "keep me"}')
            with self.assertRaises(module.DeliveryError) as error:
                module.deliver(f["config_path"])
            self.assertEqual(error.exception.status, "conflict")
            self.assertEqual(edited.read_bytes(), b'{"manual": "keep me"}')
            self.assertEqual((f["destinations"][0] / module.FILES[0]).read_bytes(), f["before"][module.FILES[0]])
            self.assertEqual(f["archive"].read_bytes(), f["archive_raw"])
            self.assertEqual(f["config_path"].read_bytes(), f["config_raw"])
            self.assertFalse(Path(f["config"]["backup_dir"]).exists())
            self.assertFalse(f["config_path"].with_name(f["config_path"].name + ".lock").exists())

    def test_manual_zip_entry_conflicts(self):
        with fixture() as f:
            with zipfile.ZipFile(f["archive"], "w") as handle:
                for name in module.FILES:
                    handle.writestr(f["prefix"] + name, b"manual edit" if name == module.FILES[0] else f["before"][name])
            previous_archive = f["archive"].read_bytes()
            with self.assertRaises(module.DeliveryError) as error:
                module.deliver(f["config_path"])
            self.assertEqual(error.exception.status, "conflict")
            self.assert_mirrors(f, f["before"])
            self.assertEqual(f["archive"].read_bytes(), previous_archive)
            self.assertFalse(Path(f["config"]["backup_dir"]).exists())

    def test_mid_mirror_failure_restores_everything_and_keeps_verified_backups(self):
        with fixture() as f:
            real_replace, calls = module.replace_file, 0
            def fail_second(source, destination):
                nonlocal calls
                calls += 1
                if calls == 2:
                    raise OSError("simulated second-mirror write failure")
                return real_replace(source, destination)
            with patch.object(module, "replace_file", fail_second):
                with self.assertRaises(module.DeliveryError) as error:
                    module.deliver(f["config_path"])
            self.assertEqual(error.exception.status, "failed")
            self.assert_mirrors(f, f["before"])
            self.assertEqual(f["archive"].read_bytes(), f["archive_raw"])
            self.assertEqual(f["config_path"].read_bytes(), f["config_raw"])
            manifest = json.loads(Path(error.exception.manifest).read_text(encoding="utf-8"))
            self.assertEqual(manifest["status"], "rolled_back")
            self.assertFalse(manifest["rollback_problems"])
            self.assertFalse(list(f["base"].rglob("*.tmp")))

    def test_config_commit_failure_rolls_back_already_replaced_zip_and_all_mirrors(self):
        with fixture() as f:
            real_replace, failed = module.replace_file, False
            def fail_config(source, destination):
                nonlocal failed
                if destination == f["config_path"] and not failed:
                    failed = True
                    raise PermissionError("simulated config write denial")
                return real_replace(source, destination)
            with patch.object(module, "replace_file", fail_config):
                with self.assertRaises(module.DeliveryError) as error:
                    module.deliver(f["config_path"])
            self.assertEqual(error.exception.status, "failed")
            self.assert_mirrors(f, f["before"])
            self.assertEqual(f["archive"].read_bytes(), f["archive_raw"])
            self.assertEqual(f["config_path"].read_bytes(), f["config_raw"])
            self.assertEqual(json.loads(Path(error.exception.manifest).read_text())["status"], "rolled_back")

    def test_intervening_human_edit_is_not_overwritten_during_rollback(self):
        with fixture() as f:
            real_replace, calls = module.replace_file, 0
            def fail_with_human_edit(source, destination):
                nonlocal calls
                calls += 1
                if calls == 2:
                    (f["destinations"][0] / module.FILES[0]).write_bytes(b"human edit during transaction")
                    raise OSError("simulated competing editor")
                return real_replace(source, destination)
            with patch.object(module, "replace_file", fail_with_human_edit):
                with self.assertRaises(module.DeliveryError) as error:
                    module.deliver(f["config_path"])
            self.assertEqual(error.exception.status, "rollback_failed")
            self.assertEqual((f["destinations"][0] / module.FILES[0]).read_bytes(), b"human edit during transaction")
            self.assertEqual(f["archive"].read_bytes(), f["archive_raw"])
            self.assertEqual(f["config_path"].read_bytes(), f["config_raw"])
            self.assertTrue(json.loads(Path(error.exception.manifest).read_text())["rollback_problems"])

    def test_invalid_json_constants_duplicates_and_shape_never_publish(self):
        for value in [b'{"schema":1,"offers":[],"bad":NaN}', b'{"schema":1,"offers":[],"offers":[]}', b'[]']:
            with self.subTest(value=value), fixture() as f:
                (f["source"] / module.FILES[0]).write_bytes(value)
                with self.assertRaises(module.DeliveryError) as error:
                    module.deliver(f["config_path"])
                self.assertEqual(error.exception.status, "invalid")
                self.assert_mirrors(f, f["before"])
                self.assertEqual(f["archive"].read_bytes(), f["archive_raw"])
                self.assertFalse(Path(f["config"]["backup_dir"]).exists())

    def test_corrupt_unrelated_zip_payload_is_found_before_publish(self):
        with fixture() as f:
            damaged = f["archive_raw"].replace(b"UNRELATED-PUBLIC-PAYLOAD", b"uNRELATED-PUBLIC-PAYLOAD", 1)
            f["archive"].write_bytes(damaged)
            with self.assertRaises(module.DeliveryError) as error:
                module.deliver(f["config_path"])
            self.assertEqual(error.exception.status, "invalid")
            self.assertIn("CRC", str(error.exception))
            self.assert_mirrors(f, f["before"])
            self.assertEqual(f["archive"].read_bytes(), damaged)
            self.assertFalse(Path(f["config"]["backup_dir"]).exists())

    def test_check_cli_status_and_lock_are_bounded(self):
        with fixture() as f:
            args = [sys.executable, str(ROOT / "wb-refresh-delivery.py"), "--config", str(f["config_path"]), "--check"]
            run = subprocess.run(args, capture_output=True, encoding="utf-8", timeout=30)
            self.assertEqual(run.returncode, 0, run.stderr)
            self.assertEqual(json.loads(run.stdout)["status"], "ready")
            self.assert_mirrors(f, f["before"])
            self.assertEqual(f["archive"].read_bytes(), f["archive_raw"])
            lock = f["config_path"].with_name(f["config_path"].name + ".lock")
            lock.write_text("existing unresolved transaction")
            run = subprocess.run(args, capture_output=True, encoding="utf-8", timeout=30)
            self.assertEqual(run.returncode, 4)
            self.assertEqual(json.loads(run.stdout)["status"], "busy")
            self.assertEqual(lock.read_text(), "existing unresolved transaction")

    def test_fixed_whitelist_and_missing_baselines(self):
        with fixture() as f:
            config = f["config"]
            config["expected_previous_hashes"]["storage/market-feedback.secret"] = "a" * 64
            f["config_path"].write_bytes(module.encode(config))
            with self.assertRaises(module.DeliveryError) as error:
                module.deliver(f["config_path"])
            self.assertEqual(error.exception.status, "invalid")
            self.assert_mirrors(f, f["before"])
        with fixture() as f:
            for destination in f["destinations"]:
                for name in module.FILES:
                    (destination / name).unlink()
            with zipfile.ZipFile(f["archive"], "w") as handle:
                handle.writestr(f["prefix"] + "public/cargo/unchanged.txt", b"UNRELATED-PUBLIC-PAYLOAD")
            config = f["config"]
            config["expected_previous_hashes"] = {name: None for name in module.FILES}
            f["config_path"].write_bytes(module.encode(config))
            self.assertEqual(module.deliver(f["config_path"])["status"], "delivered")
            self.assert_mirrors(f, f["after"])


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(DeliveryTests)
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    report = {"tests": result.testsRun, "passed": result.testsRun - len(result.failures) - len(result.errors), "failures": len(result.failures), "errors": len(result.errors), "fixture_scope": "workspace/work temporary directories only; no F: access or network", "successful": result.wasSuccessful()}
    (ROOT / "work/wb-refresh-delivery-tests-20261105.json").write_bytes(module.encode(report))
    print(json.dumps(report, ensure_ascii=False))
    raise SystemExit(0 if result.wasSuccessful() else 1)
