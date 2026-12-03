import { execFile, spawn } from 'node:child_process';
import { closeSync, mkdirSync, openSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { loadLocalConfig, localDashboardProduct } from './local.mjs';

const runFile = promisify(execFile);
const serverScript = fileURLToPath(new URL('./local.mjs', import.meta.url));

async function inspect(url) {
  try {
    const response = await fetch(new URL('/api/local-config', url), {
      redirect: 'manual', signal: AbortSignal.timeout(1000)
    });
    if (!response.ok) return 'occupied';
    const value = await response.json();
    return value?.product === localDashboardProduct ? 'ready' : 'occupied';
  } catch (error) {
    return error.cause?.code === 'ECONNREFUSED' ? 'stopped' : 'occupied';
  }
}

function startService(stateDir) {
  mkdirSync(stateDir, { recursive: true });
  const log = path.join(stateDir, 'launcher.log');
  const fd = openSync(log, 'a', 0o600);
  let child;
  try {
    writeFileSync(fd, '\n启动于 ' + new Date().toISOString() + '\n');
    child = spawn(process.execPath, [realpathSync(serverScript)], {
      cwd: path.dirname(serverScript), windowsHide: true, detached: true,
      stdio: ['ignore', fd, fd]
    });
  } finally {
    closeSync(fd);
  }
  const started = new Promise((resolve, reject) => {
    child.once('spawn', resolve);
    child.once('error', reject);
  });
  return { child, started, log };
}

async function ensureDashboard(config, url) {
  const current = await inspect(url);
  if (current === 'ready') return;
  if (current === 'occupied') {
    throw new Error(`端口 ${config.port} 已被其他程序或旧版后台使用。请关闭原程序后重试。`);
  }
  const { child, started, log } = startService(config.stateDir);
  try {
    await started;
    for (let checks = 0; checks < 30; checks++) {
      const state = await inspect(url);
      if (state === 'ready') {
        child.unref();
        return;
      }
      if (state === 'occupied' || child.exitCode !== null || child.signalCode !== null) break;
      await sleep(200);
    }
  } catch (error) {
    throw new Error(`Windows 无法启动后台进程（${error.code ?? '启动错误'}）。日志 ${log}`);
  }
  if (child.exitCode === null && child.signalCode === null) child.kill();
  throw new Error(`后台未在 ${url} 就绪。请检查端口和启动日志 ${log}`);
}

async function openBrowser(url) {
  const windows = process.env.SystemRoot || 'C:\\Windows';
  const powershell = path.join(windows, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  // The URL is generated solely from the validated numeric loopback port.
  await runFile(powershell, [
    '-NoLogo', '-NoProfile', '-NonInteractive', '-Command',
    `Start-Process -FilePath '${url}' -ErrorAction Stop`
  ], { windowsHide: true, timeout: 7000 });
}

async function main() {
  const config = loadLocalConfig();
  const url = `http://127.0.0.1:${config.port}/`;
  console.log('正在启动 DSA 运维后台…');
  await ensureDashboard(config, url);
  console.log('后台已就绪 ' + url);
  try {
    await openBrowser(url);
    console.log('若浏览器未自动打开，请复制上面的地址。');
  } catch {
    console.log('Windows 未能打开默认浏览器。请在浏览器粘贴上面的地址。');
  }
  console.log('按任意键关闭此窗口，后台会继续运行。');
}

main().catch(error => {
  console.error(error.message ?? '启动失败。');
  process.exitCode = 1;
});
