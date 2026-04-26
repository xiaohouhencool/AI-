import http from 'node:http';

const BASE_PORT = Number(process.env.PORT || 8787);

const HTML = String.raw`<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Codex 可用性检测</title>
  <style>
    :root {
      --bg: #f7f4ee;
      --panel: #fffdf8;
      --ink: #201c17;
      --muted: #6d6357;
      --border: rgba(32, 28, 23, 0.12);
      --accent: #155e75;
      --good: #166534;
      --bad: #b91c1c;
      --warn: #b45309;
      font-family: "IBM Plex Sans", "Noto Sans SC", sans-serif;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      color: var(--ink);
      background:
        radial-gradient(circle at top left, rgba(21, 94, 117, 0.1), transparent 26%),
        radial-gradient(circle at top right, rgba(180, 83, 9, 0.08), transparent 28%),
        linear-gradient(180deg, #f7f4ee 0%, #efe8dc 100%);
    }
    .shell {
      max-width: 980px;
      margin: 0 auto;
      padding: 28px 16px 40px;
    }
    .card {
      background: rgba(255, 253, 248, 0.92);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 20px;
      box-shadow: 0 16px 40px rgba(64, 47, 20, 0.08);
    }
    h1 {
      margin: 0 0 10px;
      font-size: clamp(28px, 5vw, 46px);
      line-height: 1.02;
      letter-spacing: -0.03em;
    }
    h2 {
      margin: 0 0 12px;
      font-size: 20px;
    }
    p, .muted {
      color: var(--muted);
      line-height: 1.7;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-top: 16px;
    }
    .field {
      display: grid;
      gap: 8px;
      margin-bottom: 12px;
    }
    label {
      font-size: 13px;
      color: var(--muted);
    }
    input, button, textarea {
      font: inherit;
    }
    input, textarea {
      width: 100%;
      padding: 12px 14px;
      border-radius: 14px;
      border: 1px solid var(--border);
      background: rgba(255,255,255,0.92);
      color: var(--ink);
    }
    textarea {
      min-height: 120px;
      resize: vertical;
      font-family: "IBM Plex Mono", "SFMono-Regular", monospace;
      font-size: 12px;
      line-height: 1.6;
    }
    .actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin-top: 10px;
    }
    button {
      border: 0;
      border-radius: 999px;
      padding: 11px 16px;
      background: var(--accent);
      color: #f8fafc;
      font-weight: 700;
      cursor: pointer;
    }
    button.secondary {
      background: rgba(32, 28, 23, 0.08);
      color: var(--ink);
    }
    button:disabled {
      opacity: 0.6;
      cursor: wait;
    }
    .status {
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      padding: 6px 10px;
      font-size: 12px;
      font-weight: 700;
    }
    .ok { background: rgba(22, 101, 52, 0.12); color: var(--good); }
    .fail { background: rgba(185, 28, 28, 0.12); color: var(--bad); }
    .warn { background: rgba(180, 83, 9, 0.12); color: var(--warn); }
    .summary {
      margin-top: 16px;
      padding: 16px;
      border-radius: 16px;
      background: rgba(255,255,255,0.62);
      border: 1px solid var(--border);
    }
    .big {
      font-size: 28px;
      line-height: 1.05;
      letter-spacing: -0.03em;
      margin: 8px 0;
    }
    .models {
      margin-top: 12px;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .chip {
      display: inline-flex;
      align-items: center;
      padding: 8px 10px;
      border-radius: 999px;
      background: rgba(255,255,255,0.85);
      border: 1px solid var(--border);
      font-size: 12px;
    }
    .result-list {
      display: grid;
      gap: 12px;
      margin-top: 16px;
    }
    .result {
      padding: 14px;
      border-radius: 16px;
      background: rgba(255,255,255,0.62);
      border: 1px solid var(--border);
    }
    .row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 8px;
    }
    pre {
      margin: 0;
      white-space: pre-wrap;
      word-break: break-word;
      font: 12px/1.6 "IBM Plex Mono", "SFMono-Regular", monospace;
      color: #2d261d;
    }
    @media (max-width: 860px) {
      .grid {
        grid-template-columns: 1fr;
      }
    }
  </style>
</head>
<body>
  <div class="shell">
    <div class="card">
      <h1>Codex 可用性检测</h1>
      <p>输入 URL 和 SK 后，系统只做三件事：检查地址是否能通、拉模型列表、逐个验证模型是否真能生成。最后只给你“能用/不能用”和可用模型。</p>
    </div>

    <div class="grid">
      <div class="card">
        <h2>输入</h2>
        <div class="field">
          <label for="baseUrl">Base URL</label>
          <input id="baseUrl" placeholder="https://api.openai.com 或代理地址" />
        </div>
        <div class="field">
          <label for="apiKey">API Key</label>
          <input id="apiKey" type="password" placeholder="sk-..." />
        </div>
        <div class="actions">
          <button id="runBtn">开始检测</button>
          <button id="clearBtn" class="secondary">清空</button>
          <button id="copyBtn" class="secondary">复制结果 JSON</button>
        </div>
        <p class="muted">检测顺序：1. 地址连通 2. 拉取模型 3. 逐个验证模型。只保存 Base URL，不持久化 API Key。</p>
      </div>

      <div class="card">
        <h2>最终结论</h2>
        <span id="finalBadge" class="status warn">等待检测</span>
        <div id="finalTitle" class="big">未开始</div>
        <div id="finalText" class="muted">填写 URL 和 SK 后点击开始检测。</div>
        <div id="modelWrap" hidden>
          <div style="margin-top:12px;font-weight:700;">可用模型</div>
          <div id="models" class="models"></div>
        </div>
      </div>
    </div>

    <div class="card" style="margin-top:16px;">
      <h2>阶段结果</h2>
      <div id="results" class="result-list"></div>
    </div>

    <div class="card" style="margin-top:16px;">
      <h2>原始结果</h2>
      <textarea id="rawBox" readonly placeholder="检测完成后会显示 JSON 结果"></textarea>
    </div>
  </div>

  <script>
    const $ = (id) => document.getElementById(id);
    const storageKey = 'codex-checker:settings';
    const legacyStorageKey = 'compat-checker:simple';
    let lastResult = null;
    let busy = false;

    function loadSaved() {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
        $('baseUrl').value = saved.baseUrl || '';
      } catch {}
      localStorage.removeItem(legacyStorageKey);
    }

    function persist() {
      localStorage.setItem(storageKey, JSON.stringify({
        baseUrl: $('baseUrl').value.trim(),
      }));
    }

    function setBusy(disabled) {
      busy = disabled;
      ['runBtn', 'clearBtn', 'copyBtn'].forEach((id) => { $(id).disabled = disabled; });
    }

    function statusClass(level) {
      return level === 'ok' ? 'ok' : level === 'fail' ? 'fail' : 'warn';
    }

    function renderFinal(meta) {
      $('finalBadge').className = 'status ' + statusClass(meta.level);
      $('finalBadge').textContent = meta.label;
      $('finalTitle').textContent = meta.title;
      $('finalText').textContent = meta.text;

      const models = Array.isArray(meta.usableModels) ? meta.usableModels : [];
      $('modelWrap').hidden = models.length === 0;
      $('models').innerHTML = '';
      models.forEach((model) => {
        const chip = document.createElement('span');
        chip.className = 'chip';
        chip.textContent = model;
        $('models').appendChild(chip);
      });
    }

    function renderResults(items) {
      const root = $('results');
      root.innerHTML = '';
      (items || []).forEach((item) => {
        const el = document.createElement('div');
        el.className = 'result';

        const row = document.createElement('div');
        row.className = 'row';

        const title = document.createElement('strong');
        title.textContent = item.name;

        const badge = document.createElement('span');
        badge.className = 'status ' + statusClass(item.ok ? 'ok' : (item.warning ? 'warn' : 'fail'));
        badge.textContent = item.ok ? '通过' : item.warning ? '部分' : '失败';

        const endpoint = document.createElement('div');
        endpoint.className = 'muted';
        endpoint.textContent = 'Endpoint: ' + (item.endpoint || '-');

        const detail = document.createElement('pre');
        detail.textContent = item.detail || '';

        row.appendChild(title);
        row.appendChild(badge);
        el.appendChild(row);
        el.appendChild(endpoint);
        el.appendChild(detail);
        root.appendChild(el);
      });
    }

    async function run() {
      if (busy) return;
      const body = {
        baseUrl: $('baseUrl').value.trim(),
        apiKey: $('apiKey').value.trim(),
      };
      if (!body.baseUrl || !body.apiKey) {
        renderFinal({
          level: 'fail',
          label: '缺少输入',
          title: '不能检测',
          text: 'baseUrl 和 apiKey 都必填。',
          usableModels: [],
        });
        renderResults([]);
        $('rawBox').value = '';
        return;
      }

      persist();
      setBusy(true);
      renderFinal({
        level: 'warn',
        label: '检测中',
        title: '正在检测',
        text: '正在检查地址、模型列表和逐个模型可用性。',
        usableModels: [],
      });
      renderResults([]);
      $('rawBox').value = '';

      try {
        const res = await fetch('/api/test/simple', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
        lastResult = data;
        renderFinal(data.final);
        renderResults(data.checks);
        $('rawBox').value = JSON.stringify(data, null, 2);
      } catch (error) {
        lastResult = null;
        renderFinal({
          level: 'fail',
          label: '失败',
          title: '不能用',
          text: error.message || String(error),
          usableModels: [],
        });
        renderResults([{
          name: '检测失败',
          ok: false,
          endpoint: '/api/test/simple',
          detail: error.message || String(error),
        }]);
        $('rawBox').value = '';
      } finally {
        setBusy(false);
      }
    }

    $('runBtn').addEventListener('click', run);
    $('clearBtn').addEventListener('click', () => {
      $('baseUrl').value = '';
      $('apiKey').value = '';
      localStorage.removeItem(storageKey);
      localStorage.removeItem(legacyStorageKey);
      lastResult = null;
      renderFinal({
        level: 'warn',
        label: '等待检测',
        title: '未开始',
        text: '填写 URL 和 SK 后点击开始检测。',
        usableModels: [],
      });
      renderResults([]);
      $('rawBox').value = '';
    });
    $('copyBtn').addEventListener('click', async () => {
      if (!lastResult) return;
      await navigator.clipboard.writeText(JSON.stringify(lastResult, null, 2));
      $('finalText').textContent = '结果 JSON 已复制到剪贴板。';
    });
    $('baseUrl').addEventListener('input', persist);

    loadSaved();
    renderFinal({
      level: 'warn',
      label: '等待检测',
      title: '未开始',
      text: '填写 URL 和 SK 后点击开始检测。',
      usableModels: [],
    });
  </script>
</body>
</html>`;

function normalizeBaseUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const url = new URL(withScheme);
  url.hash = '';
  return url.toString().replace(/\/$/, '');
}

function joinApiUrl(baseUrl, endpoint) {
  const base = new URL(normalizeBaseUrl(baseUrl));
  const endpointPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const basePath = base.pathname === '/' ? '' : base.pathname.replace(/\/$/, '');
  const finalPath = basePath.endsWith('/v1') && endpointPath.startsWith('/v1/')
    ? `${basePath}${endpointPath.slice(3)}`
    : `${basePath}${endpointPath}`;
  base.pathname = finalPath || '/';
  return base.toString();
}

function json(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(body, null, 2));
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString('utf8');
  if (!text) return {};
  return JSON.parse(text);
}

async function fetchJson(url, init, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('timeout')), timeoutMs);
  const started = Date.now();
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const text = await response.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    return {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      ms: Date.now() - started,
      body,
      headers: Object.fromEntries(response.headers.entries()),
      url,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      statusText: error?.name === 'AbortError' ? 'timeout' : (error?.message || 'fetch failed'),
      ms: Date.now() - started,
      body: { error: error?.message || String(error) },
      headers: {},
      url,
    };
  } finally {
    clearTimeout(timer);
  }
}

function stringifyBody(body) {
  if (typeof body === 'string') return body;
  if (body == null) return '';
  try {
    return JSON.stringify(body, null, 2);
  } catch {
    return String(body);
  }
}

function extractModelIds(body) {
  const candidates = [];
  if (Array.isArray(body?.data)) candidates.push(...body.data);
  if (Array.isArray(body?.models)) candidates.push(...body.models);
  if (Array.isArray(body)) candidates.push(...body);
  return candidates.map((item) => {
    if (typeof item === 'string') return item.trim();
    if (item && typeof item === 'object') return String(item.id || item.model || item.name || '').trim();
    return '';
  }).filter(Boolean);
}

function buildHeaders(apiKey) {
  return {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };
}

function toCheck(name, response, okDetail) {
  return {
    name,
    ok: response.ok,
    warning: false,
    endpoint: response.url,
    ms: response.ms,
    detail: response.ok ? okDetail : `HTTP ${response.status} ${response.statusText}\n${stringifyBody(response.body)}`,
  };
}

async function checkConnectivity(baseUrl) {
  const rootUrl = normalizeBaseUrl(baseUrl);
  const response = await fetchJson(rootUrl, { method: 'GET', headers: { Accept: '*/*' } }, 10000);
  return {
    ok: response.status > 0,
    endpoint: rootUrl,
    ms: response.ms,
    detail: `HTTP ${response.status} ${response.statusText || ''}`.trim(),
  };
}

async function listModels(baseUrl, apiKey) {
  const url = joinApiUrl(baseUrl, '/v1/models');
  const response = await fetchJson(url, {
    method: 'GET',
    headers: buildHeaders(apiKey),
  });
  return {
    response,
    modelIds: extractModelIds(response.body),
  };
}

async function verifyModel(baseUrl, apiKey, model) {
  const url = joinApiUrl(baseUrl, '/v1/chat/completions');
  const response = await fetchJson(url, {
    method: 'POST',
    headers: buildHeaders(apiKey),
    body: JSON.stringify({
      model,
      messages: [
        {
          role: 'user',
          content: 'Write a tiny Python factorial function.',
        },
      ],
      max_tokens: 80,
      temperature: 0,
    }),
  }, 45000);

  const content = typeof response.body?.choices?.[0]?.message?.content === 'string'
    ? response.body.choices[0].message.content
    : '';
  const hasCode = /def\s+\w+\(|function\s+\w+\(|```|return\s+/i.test(content);

  return {
    ok: response.ok && hasCode,
    endpoint: url,
    ms: response.ms,
    model,
    detail: response.ok
      ? hasCode
        ? `模型 ${model} 可用，返回了代码内容。`
        : `模型 ${model} 返回成功，但内容不像代码：\n${content || stringifyBody(response.body)}`
      : `HTTP ${response.status} ${response.statusText}\n${stringifyBody(response.body)}`,
  };
}

async function runSimpleCheck({ baseUrl, apiKey }) {
  const checks = [];

  const connectivity = await checkConnectivity(baseUrl);
  checks.push({
    name: '阶段一：地址连通性',
    ok: connectivity.ok,
    warning: false,
    endpoint: connectivity.endpoint,
    ms: connectivity.ms,
    detail: connectivity.detail,
  });

  if (!connectivity.ok) {
    return {
      checks,
      final: {
        level: 'fail',
        label: '不能用',
        title: '不能用',
        text: '地址无法访问。',
        usableModels: [],
      },
    };
  }

  const listed = await listModels(baseUrl, apiKey);
  checks.push(toCheck(
    '阶段二：模型列表',
    listed.response,
    `成功获取模型列表，共 ${listed.modelIds.length} 个模型。`
  ));

  if (!listed.response.ok || listed.modelIds.length === 0) {
    return {
      checks,
      final: {
        level: 'fail',
        label: '不能用',
        title: '不能用',
        text: '拿不到模型列表，或模型列表为空。',
        usableModels: [],
      },
    };
  }

  const usableModels = [];
  const testedModels = await Promise.allSettled(
    listed.modelIds.map((model) => verifyModel(baseUrl, apiKey, model))
  );

  for (let i = 0; i < listed.modelIds.length; i += 1) {
    const model = listed.modelIds[i];
    const settled = testedModels[i];
    const tested = settled.status === 'fulfilled'
      ? settled.value
      : {
          ok: false,
          endpoint: joinApiUrl(baseUrl, '/v1/chat/completions'),
          ms: null,
          model,
          detail: settled.reason?.message || String(settled.reason),
        };

    checks.push({
      name: `阶段三：模型验证 - ${model}`,
      ok: tested.ok,
      warning: !tested.ok && /timeout/i.test(String(tested.detail || '')),
      endpoint: tested.endpoint,
      ms: tested.ms,
      detail: tested.detail,
    });
    if (tested.ok) usableModels.push(model);
  }

  if (usableModels.length > 0) {
    return {
      checks,
      final: {
        level: 'ok',
        label: '能用',
        title: '能用',
        text: `可直接使用，当前检测到 ${usableModels.length} 个可用模型。`,
        usableModels,
      },
    };
  }

  return {
    checks,
    final: {
      level: 'fail',
      label: '不能用',
      title: '不能用',
      text: '地址和模型列表都正常，但逐个验证后没有可用模型。',
      usableModels: [],
    },
  };
}

async function handler(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(HTML);
    return;
  }

  if (req.method === 'GET' && url.pathname === '/health') {
    json(res, 200, { ok: true });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/test/simple') {
    try {
      const body = await readJson(req);
      const baseUrl = normalizeBaseUrl(body.baseUrl);
      const apiKey = String(body.apiKey || '').trim();
      if (!baseUrl || !apiKey) {
        json(res, 400, { error: 'baseUrl 和 apiKey 都是必填项' });
        return;
      }
      const result = await runSimpleCheck({ baseUrl, apiKey });
      json(res, 200, result);
    } catch (error) {
      json(res, 500, { error: error.message || 'unknown error' });
    }
    return;
  }

  json(res, 404, { error: 'not found' });
}

const server = http.createServer((req, res) => {
  handler(req, res).catch((error) => {
    json(res, 500, { error: error.message || 'unknown error' });
  });
});

function listen(port) {
  server.once('error', (error) => {
    if (error?.code === 'EADDRINUSE' && port < BASE_PORT + 20) {
      listen(port + 1);
      return;
    }
    throw error;
  });

  server.listen(port, '127.0.0.1', () => {
    console.log(`compat-checker running at http://127.0.0.1:${port}`);
  });
}

listen(BASE_PORT);
