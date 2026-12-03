import hashlib
import io
import json
import os
from pathlib import Path
import shutil
import sys
import tarfile
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
import server


def digest(value):
    return hashlib.sha256(value).hexdigest()


def write_manifest(root):
    files = sorted(p for p in root.rglob('*') if p.is_file() and p.name != 'MANIFEST.sha256')
    (root / 'MANIFEST.sha256').write_text(''.join(server.sha256(p) + '  ' + p.relative_to(root).as_posix() + '\n' for p in files), encoding='utf-8')


def entry(scope='site', path='public/app.js', data=b'new', before=None):
    return {'scope': scope, 'path': path, 'operation': 'write', 'beforeSha256': before,
            'sha256': digest(data), 'size': len(data)}


def package_manifest(entries, base=None):
    return {'schema': 1, 'repository': server.REPOSITORY, 'commit': 'a' * 40,
            'id': 'test-release', 'scope': ['site', 'ops'], 'entries': entries,
            'base': base or {'siteRoot': '/srv/dsa/releases/base', 'siteManifestSha256': 'b' * 64,
                             'opsRoot': '/opt/dsa-ops-v03', 'configSha256': 'c' * 64, 'receiptSha256': None}}


def write_tar(file, files, link=None):
    with tarfile.open(file, 'w') as archive:
        for name, value in files.items():
            info = tarfile.TarInfo(name)
            info.size = len(value)
            archive.addfile(info, io.BytesIO(value))
        if link:
            info = tarfile.TarInfo(link)
            info.type = tarfile.SYMTYPE
            info.linkname = '/etc/shadow'
            archive.addfile(info)


class SafetyTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)

    def tearDown(self):
        self.temp.cleanup()

    def test_path_escape_and_protected_state_are_rejected(self):
        for scope, path in [('site', '../server.mjs'), ('site', '/etc/passwd'), ('site', 'public/../storage/x'),
                            ('site', 'public\\x'), ('site', 'public/x\n.md'), ('site', 'storage/library.sqlite.gz'),
                            ('site', 'SITE-STATE/x.json'), ('site', 'deployment/server.py'), ('site', '.github/workflows/a.yml'),
                            ('ops', 'server.config.json'), ('ops', 'state/ops.sqlite'), ('ops', 'management-token.txt'),
                            ('ops', '.env'), ('ops', 'user.local.json')]:
            with self.subTest(scope=scope, path=path), self.assertRaises(server.DeploymentError):
                server.relative_path(scope, path)

    def test_template_configs_and_normal_source_are_allowed(self):
        for path in ['server.config.fixed-schedule.example.json', 'local-config.example.json', 'ui/app.js']:
            self.assertEqual(server.relative_path('ops', path), path)

    def test_inventory_hashes_git_blob_and_hides_unknown_receipt_fields(self):
        site, ops = self.root / 'site', self.root / 'ops'
        site.mkdir(); ops.mkdir()
        (site / 'server.mjs').write_bytes(b'hello')
        (site / 'MANIFEST.sha256').write_text('baseline', encoding='utf-8')
        config, receipt = self.root / 'config', self.root / 'receipt.json'
        config.write_text('private configuration', encoding='utf-8')
        receipt.write_text(json.dumps({'schema': 1, 'repository': server.REPOSITORY, 'gitCommit': 'a' * 40,
                                      'token': 'must not be returned', 'ops': {'gitCommit': 'b' * 40, 'secret': 'hidden'}}), encoding='utf-8')
        settings = server.Settings(site_current=site, ops_root=ops, config=config, receipt=receipt)
        result = server.inventory({'items': [{'scope': 'site', 'path': 'server.mjs'}, {'scope': 'ops', 'path': 'missing.mjs'}]}, settings)
        self.assertEqual(result['files'][0]['gitBlobSha1'], hashlib.sha1(b'blob 5\0hello').hexdigest())
        self.assertIsNone(result['files'][1]['sha256'])
        self.assertNotIn('must not be returned', json.dumps(result))
        self.assertNotIn('hidden', json.dumps(result))
        self.assertNotIn('private configuration', json.dumps(result))

    def test_symlink_components_are_rejected(self):
        (self.root / 'elsewhere').mkdir()
        try:
            (self.root / 'public').symlink_to(self.root / 'elsewhere', target_is_directory=True)
        except OSError:
            self.skipTest('Creating filesystem symlinks requires a Windows privilege')
        with self.assertRaises(server.DeploymentError):
            server.checked_file(self.root, 'site', 'public/app.js')

    def test_manifest_rejects_duplicates_oversize_and_critical_deletion(self):
        e = entry()
        for items in [[e, dict(e)], [dict(e, size=server.MAX_BYTES + 1)],
                      [dict(e, path='server.mjs', operation='delete', sha256=None, size=0)]]:
            with self.subTest(items=items), self.assertRaises(server.DeploymentError):
                server.validate_manifest(package_manifest(items))

    def test_archive_accepts_only_exact_regular_file_list(self):
        archive = self.root / 'payload.tar'
        manifest = server.validate_manifest(package_manifest([entry()]))
        write_tar(archive, {'site/public/app.js': b'new'})
        server.validate_archive(archive, manifest)
        write_tar(archive, {'site/public/app.js': b'new', 'site/public/extra.js': b'extra'})
        with self.assertRaises(server.DeploymentError):
            server.validate_archive(archive, manifest)

    def test_archive_link_and_corruption_are_rejected(self):
        archive = self.root / 'payload.tar'
        manifest = package_manifest([entry()])
        write_tar(archive, {}, link='site/public/app.js')
        with self.assertRaises(server.DeploymentError):
            server.validate_archive(archive, manifest)
        write_tar(archive, {'site/public/app.js': b'bad'})
        with self.assertRaises(server.DeploymentError):
            server.validate_archive(archive, manifest)

    def test_file_drift_is_not_overwritten(self):
        site, ops = self.root / 'site', self.root / 'ops'
        site.mkdir(); ops.mkdir()
        (site / 'server.mjs').write_bytes(b'old')
        write_manifest(site)
        config = self.root / 'config'; config.write_bytes(b'config')
        settings = server.Settings(site_current=site, ops_root=ops, config=config, receipt=self.root / 'receipt')
        observed = server.inventory({'items': []}, settings)
        base = {k: observed[k] for k in ['siteRoot', 'siteManifestSha256', 'opsRoot', 'configSha256', 'receiptSha256']}
        manifest = package_manifest([entry(path='server.mjs', before=digest(b'old'))], base)
        server.assert_baseline(manifest, settings)
        (site / 'server.mjs').write_bytes(b'manual change')
        with self.assertRaises(server.DeploymentError):
            server.assert_baseline(manifest, settings)
        self.assertEqual((site / 'server.mjs').read_bytes(), b'manual change')

    def test_atomic_replacement_preserves_hardlinked_previous_release(self):
        old, new = self.root / 'old.js', self.root / 'new.js'
        old.write_bytes(b'original')
        os.link(old, new)
        server.atomic_stream(new, io.BytesIO(b'replacement'), digest(b'replacement'), len(b'replacement'))
        self.assertEqual(old.read_bytes(), b'original')
        self.assertEqual(new.read_bytes(), b'replacement')

    def test_bad_replacement_preserves_existing_file(self):
        file = self.root / 'app.js'; file.write_bytes(b'original')
        with self.assertRaises(server.DeploymentError):
            server.atomic_stream(file, io.BytesIO(b'wrong'), digest(b'expected'), len(b'expected'))
        self.assertEqual(file.read_bytes(), b'original')
        self.assertEqual(sorted(p.name for p in self.root.iterdir()), ['app.js'])

    def test_unrelated_corruption_is_detected_during_manifest_check(self):
        old, candidate = self.root / 'old', self.root / 'candidate'
        old.mkdir(); (old / 'server.mjs').write_bytes(b'original'); write_manifest(old)
        shutil.copytree(old, candidate)
        (candidate / 'server.mjs').write_bytes(b'corrupted')
        with self.assertRaises(server.DeploymentError):
            server.build_release_manifest(old, candidate, [])

    def test_manifest_retains_bootstrap_and_tracks_new_file(self):
        old, candidate = self.root / 'old', self.root / 'candidate'
        (old / 'deploy').mkdir(parents=True)
        (old / 'deploy/dsa-launch.mjs').write_bytes(b'boot')
        write_manifest(old)
        shutil.copytree(old, candidate)
        (candidate / 'new.md').write_bytes(b'new')
        server.build_release_manifest(old, candidate, [entry(path='new.md')])
        result = server.read_file_manifest(candidate / 'MANIFEST.sha256')
        self.assertEqual(result['deploy/dsa-launch.mjs'], digest(b'boot'))
        self.assertEqual(result['new.md'], digest(b'new'))


class PauseTests(unittest.TestCase):
    def runner(self, initial, active_sequence):
        state = {'paused': initial, 'calls': [], 'statuses': iter(active_sequence)}
        def run(args, timeout):
            action = args[-1]
            state['calls'].append(action)
            if action == 'status':
                return json.dumps({'paused': state['paused'], 'active': next(state['statuses'], None)})
            if action == 'pause': state['paused'] = True
            if action == 'resume': state['paused'] = False
            return json.dumps({'paused': state['paused']})
        return state, run

    def test_waits_for_active_work_and_restores_original_unpaused_state(self):
        state, runner = self.runner(False, [None, {'id': 1}, None])
        previous = server.pause_until_idle(server.Settings(), runner, sleeper=lambda _: None)
        self.assertFalse(previous)
        self.assertTrue(state['paused'])
        server.restore_paused(server.Settings(), previous, runner)
        self.assertEqual(state['calls'], ['status', 'pause', 'status', 'status', 'resume'])

    def test_preexisting_pause_is_preserved(self):
        state, runner = self.runner(True, [None, None])
        previous = server.pause_until_idle(server.Settings(), runner)
        server.restore_paused(server.Settings(), previous, runner)
        self.assertTrue(state['paused'])
        self.assertNotIn('pause', state['calls'])
        self.assertNotIn('resume', state['calls'])

    def test_busy_timeout_restores_pause_without_stopping_service(self):
        state, runner = self.runner(False, [None, {'id': 1}])
        ticks = iter([0, 2])
        with self.assertRaises(server.DeploymentError):
            server.pause_until_idle(server.Settings(), runner, timeout=1, clock=lambda: next(ticks), sleeper=lambda _: None)
        self.assertFalse(state['paused'])
        self.assertEqual(state['calls'], ['status', 'pause', 'status', 'resume'])

    def test_incomplete_status_cannot_authorize_service_stop(self):
        for result in [{}, {'paused': False}, {'paused': False, 'active': 'unknown'}]:
            with self.subTest(result=result), self.assertRaises(server.DeploymentError):
                server.pause_until_idle(server.Settings(), lambda args, timeout: json.dumps(result))

    def test_late_manual_job_is_refused_before_stopping(self):
        with self.assertRaises(server.DeploymentError):
            server.assert_ops_idle(server.Settings(), lambda args, timeout: json.dumps({'paused': True, 'active': {'id': 9}}))


@unittest.skipUnless(sys.platform == 'linux', 'Linux apply integration uses isolated fixture directories')
class ApplyIntegrationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.releases = self.root / 'releases'; self.releases.mkdir()
        self.base = self.releases / 'base'; self.base.mkdir()
        (self.base / 'deploy').mkdir()
        (self.base / 'deploy/dsa-launch.mjs').write_bytes(b'boot')
        (self.base / 'server.mjs').write_bytes(b'site-old')
        (self.base / 'storage').mkdir()
        (self.base / 'storage/library.sqlite').write_bytes(b'catalog sentinel')
        write_manifest(self.base)
        self.current = self.root / 'current'; self.current.symlink_to(self.base)
        self.ops = self.root / 'ops'; self.ops.mkdir()
        for name in ['ops.mjs', 'store.mjs', 'scheduler.mjs']:
            (self.ops / name).write_bytes(b'ops-old')
        self.config = self.root / 'config.json'; self.config.write_bytes(b'configuration sentinel')
        self.state = self.root / 'state.sqlite'; self.state.write_bytes(b'operations state sentinel')
        self.staging = self.root / 'staging'; self.staging.mkdir()
        self.stage = self.staging / 'test-release'; self.stage.mkdir()
        self.settings = server.Settings(site_current=self.current, releases=self.releases, ops_root=self.ops,
                                        config=self.config, receipt=self.root / 'receipts/source.json',
                                        staging=self.staging, lock=self.root / 'lock/deploy.lock', group=None)
        observed = server.inventory({'items': []}, self.settings)
        base = {k: observed[k] for k in ['siteRoot', 'siteManifestSha256', 'opsRoot', 'configSha256', 'receiptSha256']}
        manifest = package_manifest([entry(path='docs/update.md'), entry('ops', 'ops.mjs', b'ops-new', digest(b'ops-old'))], base)
        (self.stage / 'manifest.json').write_text(json.dumps(manifest), encoding='utf-8')
        write_tar(self.stage / 'payload.tar', {'site/docs/update.md': b'new', 'ops/ops.mjs': b'ops-new'})
        self.paused = False
        self.actions = []
        self.fail_verify = False

    def tearDown(self):
        self.temp.cleanup()

    def runner(self, args, timeout):
        args = [str(x) for x in args]
        self.actions.append(args)
        if args[0] == 'cp':
            shutil.copytree(Path(args[-2]), Path(args[-1]), copy_function=os.link)
        elif args[-1] in {'pause', 'resume', 'status'}:
            if args[-1] == 'pause': self.paused = True
            if args[-1] == 'resume': self.paused = False
            return json.dumps({'paused': self.paused, 'active': None})
        elif args[0] == '/usr/local/bin/dsa-verify' and self.fail_verify:
            raise server.DeploymentError('fixture verification failure')
        return ''

    def test_apply_switches_source_without_overwriting_state(self):
        with patch.object(server.os, 'geteuid', return_value=0), patch.object(server, 'wait_health'):
            receipt = server.apply(self.stage, self.settings, self.runner)
        self.assertEqual(receipt['gitCommit'], 'a' * 40)
        self.assertNotEqual(self.current.resolve(), self.base)
        self.assertEqual((self.current / 'docs/update.md').read_bytes(), b'new')
        self.assertEqual((self.base / 'server.mjs').read_bytes(), b'site-old')
        self.assertFalse((self.base / 'docs/update.md').exists())
        self.assertEqual((self.ops / 'ops.mjs').read_bytes(), b'ops-new')
        self.assertEqual(self.config.read_bytes(), b'configuration sentinel')
        self.assertEqual(self.state.read_bytes(), b'operations state sentinel')
        self.assertEqual((self.current / 'storage/library.sqlite').read_bytes(), b'catalog sentinel')
        self.assertFalse(self.paused)

    def test_failed_readback_rolls_back_code_and_preserves_state(self):
        self.fail_verify = True
        with patch.object(server.os, 'geteuid', return_value=0), patch.object(server, 'wait_health'), self.assertRaises(server.DeploymentError):
            server.apply(self.stage, self.settings, self.runner)
        self.assertEqual(self.current.resolve(), self.base)
        self.assertEqual((self.ops / 'ops.mjs').read_bytes(), b'ops-old')
        self.assertEqual(self.config.read_bytes(), b'configuration sentinel')
        self.assertEqual(self.state.read_bytes(), b'operations state sentinel')
        self.assertFalse(self.paused)
        self.assertFalse(self.settings.receipt.exists())
        self.assertTrue((self.stage / 'failure.json').exists())

    def test_post_commit_ack_failure_keeps_verified_release_and_receipt_consistent(self):
        original = server.atomic_bytes
        def fail_stage_receipt(file, data, *args, **kwargs):
            if Path(file) == self.stage / 'receipt.json':
                raise OSError('fixture stage acknowledgement failure')
            return original(file, data, *args, **kwargs)
        with patch.object(server.os, 'geteuid', return_value=0), patch.object(server, 'wait_health'), \
                patch.object(server, 'atomic_bytes', side_effect=fail_stage_receipt), self.assertRaises(server.DeploymentError):
            server.apply(self.stage, self.settings, self.runner)
        self.assertNotEqual(self.current.resolve(), self.base)
        self.assertEqual((self.ops / 'ops.mjs').read_bytes(), b'ops-new')
        self.assertEqual(json.loads(self.settings.receipt.read_text())['gitCommit'], 'a' * 40)
        self.assertFalse(self.paused)
        self.assertTrue(json.loads((self.stage / 'failure.json').read_text())['deployed'])


if __name__ == '__main__':
    unittest.main()
