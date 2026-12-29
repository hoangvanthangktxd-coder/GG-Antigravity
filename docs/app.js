const STORAGE_KEY = "ag_mcp_guide_progress_v1";
const THEME_KEY = "ag_mcp_guide_theme_v1";
const ENV_REPORT_KEY = "ag_mcp_guide_env_report_v1";

const STATIC_LIBRARIES = [
  { id: "fastapi", name: "FastAPI", category: "Web & API", purpose: "Chạy web hướng dẫn này ở chế độ local và tạo API kết nối phần mềm.", pip: "fastapi uvicorn[standard]" },
  { id: "fastmcp", name: "FastMCP / MCP SDK", category: "MCP Server", purpose: "Tạo MCP Server bằng Python để Google Antigravity gọi tool.", pip: "mcp fastmcp" },
  { id: "ezdxf", name: "ezdxf", category: "CAD (DXF)", purpose: "Đọc, tạo và chỉnh sửa file bản vẽ .DXF cực nhanh không cần mở AutoCAD.", pip: "ezdxf" },
  { id: "pywin32", name: "pywin32 (win32com)", category: "Windows COM / CAD / Office", purpose: "Điều khiển trực tiếp AutoCAD, ZWCAD, Excel, Word, SAP2000, ETABS qua COM API.", pip: "pywin32" },
  { id: "pyautocad", name: "pyautocad", category: "CAD (AutoCAD)", purpose: "Thư viện gọn nhẹ hỗ trợ vẽ và duyệt đối tượng trên AutoCAD đang mở.", pip: "pyautocad" },
  { id: "openpyxl", name: "openpyxl", category: "Excel", purpose: "Đọc/ghi file Excel (.xlsx), định dạng ô, công thức và biểu đồ tự động.", pip: "openpyxl" },
  { id: "xlwings", name: "xlwings", category: "Excel Live", purpose: "Tương tác trực tiếp với cửa sổ Excel đang mở theo thời gian thực.", pip: "xlwings" },
  { id: "python-docx", name: "python-docx", category: "Word", purpose: "Tự động tạo báo cáo Word (.docx), chèn bảng biểu, tiêu đề và hình ảnh.", pip: "python-docx" },
  { id: "pandas", name: "pandas", category: "Xử lý dữ liệu", purpose: "Tổng hợp bảng tính, thống kê khối lượng, lọc dữ liệu trước khi xuất CAD/Excel.", pip: "pandas" },
];

let isLocalApiAvailable = false;

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveProgress(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadSavedEnvReport() {
  try {
    const raw = localStorage.getItem(ENV_REPORT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveEnvReport(report) {
  localStorage.setItem(ENV_REPORT_KEY, JSON.stringify(report));
}

function updateProgressUI() {
  const state = loadProgress();
  const cards = document.querySelectorAll(".step-card[data-step]");
  let total = cards.length;
  let done = 0;

  const sectionTotals = {};
  const sectionDone = {};

  cards.forEach((card) => {
    const id = card.dataset.step;
    const sec = card.dataset.section;
    const checkbox = card.querySelector(".step-check");
    const isDone = Boolean(state[id]);

    sectionTotals[sec] = (sectionTotals[sec] || 0) + 1;
    if (isDone) {
      done += 1;
      sectionDone[sec] = (sectionDone[sec] || 0) + 1;
    }

    checkbox.checked = isDone;
    card.classList.toggle("done", isDone);
  });

  const pct = total ? Math.round((done / total) * 100) : 0;
  document.getElementById("progress-percent").textContent = `${pct}%`;
  document.getElementById("progress-fill").style.width = `${pct}%`;
  document.getElementById("progress-count").textContent = `${done} / ${total} bước`;

  document.querySelectorAll("[data-count-for]").forEach((badge) => {
    const sec = badge.dataset.countFor;
    badge.textContent = `${sectionDone[sec] || 0}/${sectionTotals[sec] || 0}`;
  });
}

function initTabs() {
  const navBtns = document.querySelectorAll(".nav-btn[data-tab]");
  const panels = document.querySelectorAll(".tab-panel");

  navBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      navBtns.forEach((b) => b.classList.toggle("active", b === btn));
      panels.forEach((p) => p.classList.toggle("active", p.id === `tab-${target}`));
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

function initChecklist() {
  document.querySelectorAll(".step-card[data-step]").forEach((card) => {
    const id = card.dataset.step;
    const checkbox = card.querySelector(".step-check");
    checkbox.addEventListener("change", () => {
      const state = loadProgress();
      state[id] = checkbox.checked;
      saveProgress(state);
      updateProgressUI();
    });
  });

  document.getElementById("reset-progress").addEventListener("click", () => {
    if (confirm("Đặt lại toàn bộ tiến độ checklist về 0%?")) {
      localStorage.removeItem(STORAGE_KEY);
      updateProgressUI();
    }
  });

  updateProgressUI();
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "light") document.body.classList.add("light");

  document.getElementById("theme-toggle").addEventListener("click", () => {
    const isLight = document.body.classList.toggle("light");
    localStorage.setItem(THEME_KEY, isLight ? "light" : "dark");
  });
}

function bindCopyButtons() {
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-copy]");
    if (!btn) return;
    const pre = btn.closest(".code-block")?.querySelector("pre");
    if (!pre) return;

    try {
      await navigator.clipboard.writeText(pre.textContent.trim());
      const old = btn.textContent;
      btn.textContent = "Đã copy!";
      setTimeout(() => (btn.textContent = old), 1400);
    } catch {
      alert("Không thể copy tự động, bạn hãy bôi đen và nhấn Ctrl+C.");
    }
  });
}

async function copyTextWithFeedback(btn, text) {
  try {
    await navigator.clipboard.writeText(text);
    const old = btn.textContent;
    btn.textContent = "Đã copy lệnh!";
    setTimeout(() => (btn.textContent = old), 1500);
  } catch {
    prompt("Copy lệnh sau:", text);
  }
}

function renderOnlineSyncControls(container, extraHtml = "") {
  container.style.display = "block";
  container.innerHTML = `
    ${extraHtml}
    <div style="${extraHtml ? "margin-top:12px; padding-top:12px; border-top:1px solid var(--border);" : ""}">
      <strong>Cập nhật trạng thái máy tính thật lên trang web này (2 bước):</strong><br/>
      <span style="font-size:13px; opacity:0.9;">Bước 1: Tải &amp; nhấp đúp <code>check_env.bat</code> (file tự quét và tự copy kết quả). Bước 2: Bấm nút <strong>Dán kết quả lên web</strong> hoặc chọn file <code>env_report.json</code>.</span>
      <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:10px; align-items:center;">
        <button id="btn-download-checker" class="btn btn-sm" type="button">1. Tải check_env.bat (Windows)</button>
        <button id="btn-paste-report" class="btn btn-secondary btn-sm" type="button">2. Dán kết quả lên web</button>
        <button id="btn-upload-report" class="btn btn-secondary btn-sm" type="button">Hoặc chọn file env_report.json</button>
        <input id="input-report-file" type="file" accept=".json,application/json" style="display:none;" />
      </div>
    </div>
  `;

  document.getElementById("btn-download-checker").onclick = downloadWindowsCheckerBat;
  document.getElementById("btn-paste-report").onclick = pasteEnvReportFromClipboard;
  const fileInput = document.getElementById("input-report-file");
  document.getElementById("btn-upload-report").onclick = () => fileInput.click();
  fileInput.onchange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => applyImportedReportText(String(reader.result || ""));
    reader.readAsText(file, "utf-8");
  };
}

function renderEnvironmentData(env, libs, mode) {
  const dot = document.getElementById("server-dot");
  const statusText = document.getElementById("server-status-text");
  const osSummary = document.getElementById("env-os-summary");
  const toolsGrid = document.getElementById("env-tools-grid");
  const mcpStatus = document.getElementById("mcp-config-status");
  const libSummary = document.getElementById("lib-summary");
  const libBody = document.getElementById("lib-table-body");
  const copyMissingBtn = document.getElementById("btn-copy-missing");
  const badgeEnv = document.getElementById("badge-env");

  dot.className = "dot ok";
  if (mode === "local") {
    statusText.textContent = "FastAPI Local đang chạy";
    if (badgeEnv) badgeEnv.textContent = "Live";
    osSummary.textContent = `Hệ điều hành: ${env.os} · Python đang chạy server: ${env.python_executable}`;
  } else {
    statusText.textContent = "Đã đồng bộ từ máy bạn";
    if (badgeEnv) badgeEnv.textContent = "Synced";
    const timeNote = env.scanned_at ? ` · Quét lúc: ${env.scanned_at}` : "";
    osSummary.textContent = `Kết quả từ máy của bạn (${env.os || "Windows"}) · Python: ${env.python_executable || "—"}${timeNote}`;
  }

  toolsGrid.innerHTML = (env.tools || [])
    .map(
      (t) => `
    <div class="env-item">
      <div class="env-item-top">
        <span class="env-item-name">${t.name}</span>
        <span class="tag ${t.installed ? "ok" : "warn"}">${t.installed ? "Đã cài" : "Chưa có"}</span>
      </div>
      <div class="env-item-ver">${t.version}</div>
      <div class="env-item-hint">${t.hint || ""}</div>
    </div>`
    )
    .join("");

  let mcpHtml = "";
  if (env.mcp_config_exists) {
    mcpStatus.className = "alert ok";
    const list = (env.mcp_servers_found || []).length
      ? env.mcp_servers_found.map((s) => `<code>${s}</code>`).join(", ")
      : "Chưa khai báo server nào";
    mcpHtml = `<strong>Đã tìm thấy file cấu hình Antigravity MCP:</strong> <code>${env.mcp_config_path}</code><br/>Các MCP Server đang có: ${list}`;
  } else {
    mcpStatus.className = "alert warn";
    mcpHtml = `<strong>Chưa thấy file cấu hình MCP:</strong> <code>${env.mcp_config_path}</code>. Bạn có thể sang Tab 5 để tạo nội dung file này.`;
  }

  if (mode === "local") {
    mcpStatus.style.display = "block";
    mcpStatus.innerHTML = mcpHtml;
  } else {
    renderOnlineSyncControls(mcpStatus, mcpHtml);
  }

  libSummary.textContent = `Đã cài ${libs.installed_count} / ${libs.total} thư viện đề xuất trong môi trường Python của máy bạn.`;

  if (libs.install_missing_cmd) {
    copyMissingBtn.style.display = "inline-flex";
    copyMissingBtn.textContent = "Copy lệnh cài thư viện còn thiếu";
    copyMissingBtn.onclick = () => copyTextWithFeedback(copyMissingBtn, libs.install_missing_cmd);
  } else {
    copyMissingBtn.style.display = "none";
  }

  libBody.innerHTML = (libs.libraries || [])
    .map(
      (l) => `
    <tr>
      <td><strong>${l.name}</strong></td>
      <td><span class="tag">${l.category}</span></td>
      <td><span class="tag ${l.installed ? "ok" : "warn"}">${l.installed ? `v${l.version}` : "Chưa cài"}</span></td>
      <td>${l.purpose}</td>
      <td><code>py -m pip install ${l.pip}</code></td>
    </tr>`
    )
    .join("");
}

function applyImportedReportText(rawText) {
  try {
    const cleaned = rawText.trim().replace(/^\uFEFF/, "");
    const data = JSON.parse(cleaned);
    if (!data || !data.env || !data.libs) {
      throw new Error("Invalid report schema");
    }
    saveEnvReport(data);
    renderEnvironmentData(data.env, data.libs, "synced");
    alert("Đã cập nhật trạng thái máy tính của bạn lên web thành công!");
  } catch {
    alert("Nội dung chưa đúng định dạng kết quả từ check_env.bat. Bạn hãy chạy lại check_env.bat rồi bấm Dán kết quả hoặc chọn file env_report.json nhé.");
  }
}

async function pasteEnvReportFromClipboard() {
  try {
    const text = await navigator.clipboard.readText();
    if (text && text.trim().startsWith("{")) {
      applyImportedReportText(text);
      return;
    }
  } catch {
    // Fallback to prompt if browser blocks clipboard read
  }
  const manual = prompt("Dán toàn bộ nội dung JSON từ file env_report.json vào đây:");
  if (manual) applyImportedReportText(manual);
}

async function fetchEnvironment() {
  const dot = document.getElementById("server-dot");
  const statusText = document.getElementById("server-status-text");
  const osSummary = document.getElementById("env-os-summary");
  const toolsGrid = document.getElementById("env-tools-grid");
  const mcpStatus = document.getElementById("mcp-config-status");
  const libSummary = document.getElementById("lib-summary");
  const libBody = document.getElementById("lib-table-body");
  const copyMissingBtn = document.getElementById("btn-copy-missing");
  const badgeEnv = document.getElementById("badge-env");

  try {
    const [envRes, libRes] = await Promise.all([
      fetch("/api/env-check"),
      fetch("/api/libraries"),
    ]);

    if (!envRes.ok || !libRes.ok) throw new Error("API unavailable");

    const env = await envRes.json();
    const libs = await libRes.json();
    isLocalApiAvailable = true;
    renderEnvironmentData(env, libs, "local");
    return;
  } catch {
    isLocalApiAvailable = false;
  }

  // If user previously synced a check_env.bat report in this browser, render it!
  const savedReport = loadSavedEnvReport();
  if (savedReport && savedReport.env && savedReport.libs) {
    renderEnvironmentData(savedReport.env, savedReport.libs, "synced");
    return;
  }

  dot.className = "dot ok";
  statusText.textContent = "Chế độ Web Online";
  if (badgeEnv) badgeEnv.textContent = "Online";

  osSummary.textContent = "Bạn đang xem bản Web Online (GitHub Pages). Làm theo 2 bước bên dưới để quét và hiển thị trực tiếp trạng thái máy tính của bạn ngay trên trang web này!";

  toolsGrid.innerHTML = `
    <div class="env-item">
      <div class="env-item-top"><span class="env-item-name">Python 3.10+</span><span class="tag">Khuyên dùng</span></div>
      <div class="env-item-ver">python.org/downloads</div>
      <div class="env-item-hint">Tích chọn "Add python.exe to PATH" khi cài trên Windows.</div>
    </div>
    <div class="env-item">
      <div class="env-item-top"><span class="env-item-name">uv (Astral)</span><span class="tag">Khuyên dùng</span></div>
      <div class="env-item-ver">uvx cho Excel / Word MCP</div>
      <div class="env-item-hint">Chạy nhanh các MCP Server Python mà không cần cài thủ công.</div>
    </div>
    <div class="env-item">
      <div class="env-item-top"><span class="env-item-name">Google Antigravity</span><span class="tag ok">Bắt buộc</span></div>
      <div class="env-item-ver">antigravity.google</div>
      <div class="env-item-hint">Dùng bản Antigravity App, IDE Extension hoặc CLI (agy).</div>
    </div>
  `;

  mcpStatus.className = "alert";
  renderOnlineSyncControls(mcpStatus);

  libSummary.textContent = "Danh sách các thư viện Python khuyên dùng (sau khi nạp kết quả từ check_env.bat, cột Trạng thái sẽ tự chuyển sang Đã cài / Chưa cài theo máy của bạn).";
  copyMissingBtn.style.display = "inline-flex";
  copyMissingBtn.textContent = "Copy lệnh cài bộ tăng tốc (CAD + Office)";
  copyMissingBtn.onclick = () => copyTextWithFeedback(copyMissingBtn, "py -m pip install ezdxf openpyxl python-docx pandas");

  libBody.innerHTML = STATIC_LIBRARIES.map(
    (l) => `
    <tr>
      <td><strong>${l.name}</strong></td>
      <td><span class="tag">${l.category}</span></td>
      <td><span class="tag">Chưa quét</span></td>
      <td>${l.purpose}</td>
      <td><code>py -m pip install ${l.pip}</code></td>
    </tr>`
  ).join("");
}

function buildBrowserDxf(width, height, label) {
  const cx = width / 2;
  const cy = height / 2;
  const r = Math.min(width, height) * 0.25;
  const th = Math.max(12, Math.min(width, height) * 0.06);
  const tx = width * 0.08;
  const ty = height * 0.08;

  const lines = [
    "0", "SECTION",
    "2", "ENTITIES",
    "0", "LINE", "8", "KHUNG_BAO", "62", "3", "10", "0", "20", "0", "11", String(width), "21", "0",
    "0", "LINE", "8", "KHUNG_BAO", "62", "3", "10", String(width), "20", "0", "11", String(width), "21", String(height),
    "0", "LINE", "8", "KHUNG_BAO", "62", "3", "10", String(width), "20", String(height), "11", "0", "21", String(height),
    "0", "LINE", "8", "KHUNG_BAO", "62", "3", "10", "0", "20", String(height), "11", "0", "21", "0",
    "0", "CIRCLE", "8", "KHUNG_BAO", "62", "3", "10", String(cx), "20", String(cy), "40", String(r),
    "0", "TEXT", "8", "CHU_THICH", "62", "2", "10", String(tx), "20", String(ty), "40", String(th), "1", label,
    "0", "ENDSEC",
    "0", "EOF",
  ];
  return lines.join("\r\n") + "\r\n";
}

function initDxfTest() {
  const btn = document.getElementById("btn-test-dxf");
  const resultBox = document.getElementById("dxf-result");

  btn.addEventListener("click", async () => {
    btn.disabled = true;
    btn.textContent = "Đang tạo file DXF...";
    resultBox.style.display = "none";

    const width = Number(document.getElementById("dxf-width").value) || 600;
    const height = Number(document.getElementById("dxf-height").value) || 400;
    const label = document.getElementById("dxf-label").value.trim() || "ANTIGRAVITY CAD";

    if (isLocalApiAvailable) {
      try {
        const res = await fetch("/api/test-dxf", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ width, height, label }),
        });
        const data = await res.json();

        resultBox.style.display = "block";
        if (data.ok) {
          resultBox.className = "alert ok";
          resultBox.innerHTML = `
            <strong>${data.message}</strong><br/>
            Đường dẫn file: <code>${data.file_path}</code><br/>
            Các đối tượng đã vẽ: ${data.entities.join(" · ")}
          `;
        } else {
          resultBox.className = "alert warn";
          resultBox.innerHTML = `
            <strong>${data.message}</strong><br/>
            Hãy chạy lệnh sau trong môi trường Python của server rồi thử lại: <code>${data.install_cmd}</code>
          `;
        }
        btn.disabled = false;
        btn.textContent = "Tạo file DXF mẫu ngay";
        return;
      } catch {
        // Fallback to browser DXF generator
      }
    }

    const dxfContent = buildBrowserDxf(width, height, label);
    const blob = new Blob([dxfContent], { type: "application/dxf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "demo_antigravity_cad.dxf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    resultBox.style.display = "block";
    resultBox.className = "alert ok";
    resultBox.innerHTML = `
      <strong>Đã tạo &amp; tải xuống file <code>demo_antigravity_cad.dxf</code> (${width} x ${height})!</strong><br/>
      Bạn có thể mở trực tiếp file vừa tải bằng AutoCAD, ZWCAD hoặc GstarCAD.
    `;

    btn.disabled = false;
    btn.textContent = "Tạo file DXF mẫu ngay";
  });
}

function buildMcpConfigLocally(payload) {
  const servers = {};
  const pyCmd = (payload.cad_python_path || "").trim() || "python";

  if (payload.include_cad) {
    servers["cad-mcp"] = {
      command: pyCmd,
      args: [(payload.cad_script_path || "").trim() || "C:\\mcp\\cad-mcp\\server.py"],
      env: { PYTHONIOENCODING: "utf-8" },
    };
  }
  if (payload.include_excel) {
    servers["excel"] = {
      command: "uvx",
      args: ["excel-mcp-server", "stdio"],
    };
  }
  if (payload.include_word) {
    servers["word"] = {
      command: "uvx",
      args: ["office-word-mcp-server"],
    };
  }
  if (payload.include_custom) {
    const key = (payload.custom_name || "").trim() || "my-python-tools";
    servers[key] = {
      command: pyCmd,
      args: [(payload.custom_script_path || "").trim() || "C:\\mcp\\my_tools\\server.py"],
      env: { PYTHONIOENCODING: "utf-8" },
    };
  }

  return {
    target_path: "C:\\Users\\<TenBan>\\.gemini\\antigravity\\mcp_config.json",
    json_text: JSON.stringify({ mcpServers: servers }, null, 2),
  };
}

function initMcpGenerator() {
  const btn = document.getElementById("btn-gen-mcp");
  const outWrap = document.getElementById("mcp-output-wrap");
  const outPre = document.getElementById("mcp-json-output");
  const targetPath = document.getElementById("mcp-target-path");

  async function generate() {
    const payload = {
      include_cad: document.getElementById("cfg-cad").checked,
      cad_python_path: document.getElementById("cfg-python").value,
      cad_script_path: document.getElementById("cfg-cad-script").value,
      include_excel: document.getElementById("cfg-excel").checked,
      include_word: document.getElementById("cfg-word").checked,
      include_custom: document.getElementById("cfg-custom").checked,
      custom_name: document.getElementById("cfg-custom-name").value,
      custom_script_path: document.getElementById("cfg-custom-script").value,
    };

    if (isLocalApiAvailable) {
      try {
        const res = await fetch("/api/generate-mcp-config", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = await res.json();
          targetPath.textContent = data.target_path;
          outPre.textContent = data.json_text;
          outWrap.style.display = "block";
          return;
        }
      } catch {
        // Fallback
      }
    }

    const data = buildMcpConfigLocally(payload);
    targetPath.textContent = data.target_path;
    outPre.textContent = data.json_text;
    outWrap.style.display = "block";
  }

  btn.addEventListener("click", generate);
}

function downloadWindowsCheckerBat() {
  const pyCode = [
    "import importlib.metadata, json, platform, shutil, subprocess, sys, datetime",
    "from pathlib import Path",
    "def rv(cmd):",
    "  try:",
    "    r = subprocess.run(cmd, capture_output=True, text=True, timeout=4)",
    "    if r.returncode == 0:",
    "      out = (r.stdout or r.stderr).strip().splitlines()",
    "      return out[0] if out else 'Installed'",
    "  except Exception: pass",
    "  return None",
    "home = Path.home()",
    "cfg = home / '.gemini' / 'antigravity' / 'mcp_config.json'",
    "servers = []",
    "if cfg.exists():",
    "  try:",
    "    d = json.loads(cfg.read_text(encoding='utf-8'))",
    "    if isinstance(d, dict) and isinstance(d.get('mcpServers'), dict): servers = list(d['mcpServers'].keys())",
    "  except Exception: pass",
    "uv_bin = shutil.which('uv')",
    "if not uv_bin:",
    "  for cand in [home / '.local' / 'bin' / 'uv.exe', home / '.cargo' / 'bin' / 'uv.exe']:",
    "    if cand.exists(): uv_bin = str(cand); break",
    "tools = [",
    "  {'name':'Python','installed':True,'version':platform.python_version(),'hint':'Can Python 3.10+ de chay FastAPI, FastMCP va thu vien CAD/Office.'},",
    "  {'name':'pip','installed':rv([sys.executable,'-m','pip','--version']) is not None,'version':rv([sys.executable,'-m','pip','--version']) or 'Chua tim thay','hint':'Trinh cai dat thu vien Python.'},",
    "  {'name':'uv (Astral)','installed':uv_bin is not None,'version':(rv([uv_bin,'--version']) if uv_bin else None) or 'Chua cai dat','hint':'Chay nhanh MCP Server Python (uvx).'},",
    "  {'name':'Node.js','installed':shutil.which('node') is not None,'version':rv(['node','--version']) or 'Chua cai dat','hint':'Can cho MCP Server Node/TypeScript (npx).'},",
    "  {'name':'Git','installed':shutil.which('git') is not None,'version':rv(['git','--version']) or 'Chua cai dat','hint':'Quan ly ma nguon va tai repo GitHub.'},",
    "  {'name':'Antigravity CLI (agy)','installed':shutil.which('agy') is not None,'version':rv(['agy','--version']) or 'Chua cai / khong bat buoc','hint':'Giao dien dong lenh nhe cua Google Antigravity.'}",
    "]",
    "tracked = [",
    "  ('fastapi','FastAPI','Web & API','fastapi uvicorn[standard]',['fastapi'],'Chay web huong dan o che do local va tao API ket noi phan mem.'),",
    "  ('fastmcp','FastMCP / MCP SDK','MCP Server','mcp fastmcp',['fastmcp','mcp'],'Tao MCP Server bang Python de Google Antigravity goi tool.'),",
    "  ('ezdxf','ezdxf','CAD (DXF)','ezdxf',['ezdxf'],'Doc, tao va sua file ban ve .DXF cuc nhanh khong can mo AutoCAD.'),",
    "  ('pywin32','pywin32 (win32com)','Windows COM / CAD / Office','pywin32',['pywin32'],'Dieu khien truc tiep AutoCAD, ZWCAD, Excel, Word, SAP2000, ETABS.'),",
    "  ('pyautocad','pyautocad','CAD (AutoCAD)','pyautocad',['pyautocad'],'Thu vien gon nhe ve va duyet doi tuong tren AutoCAD dang mo.'),",
    "  ('openpyxl','openpyxl','Excel','openpyxl',['openpyxl'],'Doc/ghi file Excel (.xlsx), cong thuc va bieu do tu dong.'),",
    "  ('xlwings','xlwings','Excel Live','xlwings',['xlwings'],'Tuong tac truc tiep voi cua so Excel dang mo theo thoi gian thuc.'),",
    "  ('python-docx','python-docx','Word','python-docx',['python-docx'],'Tu dong tao bao cao Word (.docx), chen bang bieu va hinh anh.'),",
    "  ('pandas','pandas','Xu ly du lieu','pandas',['pandas'],'Tong hop bang tinh, thong ke khoi luong truoc khi xuat CAD/Excel.')",
    "]",
    "libs, missing = [], []",
    "for lid, name, cat, pip_cmd, dists, purpose in tracked:",
    "  ver = None",
    "  for dn in dists:",
    "    try: ver = importlib.metadata.version(dn); break",
    "    except Exception: pass",
    "  inst = ver is not None",
    "  if not inst: missing.append(pip_cmd)",
    "  libs.append({'id':lid,'name':name,'category':cat,'purpose':purpose,'pip':pip_cmd,'installed':inst,'version':ver or 'Chua cai'})",
    "pip_prefix = 'py -m pip install ' if shutil.which('py') else f'\"{sys.executable}\" -m pip install '",
    "report = {",
    "  'env': {'os': f'{platform.system()} {platform.release()} ({platform.machine()})', 'python_executable': sys.executable, 'mcp_config_path': str(cfg), 'mcp_config_exists': cfg.exists(), 'mcp_servers_found': servers, 'tools': tools, 'scanned_at': datetime.datetime.now().strftime('%H:%M:%S %d/%m/%Y')},",
    "  'libs': {'total': len(libs), 'installed_count': sum(1 for x in libs if x['installed']), 'libraries': libs, 'install_missing_cmd': (pip_prefix + ' '.join(missing)) if missing else ''}",
    "}",
    "out_text = json.dumps(report, ensure_ascii=False, indent=2)",
    "Path('env_report.json').write_text(out_text, encoding='utf-8')",
    "print('Da tao thanh cong env_report.json!')",
  ].join("\n");

  const b64Py = btoa(unescape(encodeURIComponent(pyCode)));

  const batLines = [
    "@echo off",
    "chcp 65001 >nul",
    "cd /d \"%~dp0\"",
    "title Quet moi truong Antigravity & Python",
    "echo ============================================================",
    "echo   DANG QUET MOI TRUONG MAY TINH DE CAP NHAT LEN WEB...",
    "echo ============================================================",
    'set "PY_CMD="',
    'py -3 -c "import sys" >nul 2>&1 && set "PY_CMD=py -3"',
    'if not defined PY_CMD py -c "import sys" >nul 2>&1 && set "PY_CMD=py"',
    'if not defined PY_CMD python -c "import sys" >nul 2>&1 && set "PY_CMD=python"',
    'if not defined PY_CMD (',
    "  echo [LOI] Khong tim thay Python 3 tren may. Hay cai Python tu https://python.org",
    "  pause",
    "  exit /b 1",
    ")",
    `%PY_CMD% -c "import base64; exec(base64.b64decode('${b64Py}').decode('utf-8'))"`,
    'if exist "env_report.json" (',
    '  type "env_report.json" | clip',
    "  echo.",
    "  echo [THANH CONG] Ket qua da duoc COPY SAN vao Clipboard va luu tai env_report.json!",
    "  echo Bay gio ban quay lai trang web va bam nut [2. Dan ket qua len web] la xong.",
    ")",
    "echo.",
    "pause",
  ];

  const blob = new Blob([batLines.join("\r\n") + "\r\n"], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "check_env.bat";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

document.addEventListener("DOMContentLoaded", () => {
  initTabs();
  initChecklist();
  initTheme();
  bindCopyButtons();
  initDxfTest();
  initMcpGenerator();
  fetchEnvironment();

  document.getElementById("btn-refresh-env").addEventListener("click", async () => {
    await fetchEnvironment();
    if (!isLocalApiAvailable) {
      const box = document.getElementById("mcp-config-status");
      if (box) {
        box.scrollIntoView({ behavior: "smooth", block: "center" });
        box.style.outline = "2px solid var(--primary)";
        setTimeout(() => (box.style.outline = "none"), 1800);
      }
    }
  });
});
