const STORAGE_KEY = "ag_mcp_guide_progress_v1";
const THEME_KEY = "ag_mcp_guide_theme_v1";

const STATIC_LIBRARIES = [
  { name: "FastAPI", category: "Web & API", purpose: "Chạy web hướng dẫn này ở chế độ local và tạo API kết nối phần mềm.", pip: "fastapi uvicorn[standard]" },
  { name: "FastMCP / MCP SDK", category: "MCP Server", purpose: "Tạo MCP Server bằng Python để Google Antigravity gọi tool.", pip: "mcp fastmcp" },
  { name: "ezdxf", category: "CAD (DXF)", purpose: "Đọc, tạo và chỉnh sửa file bản vẽ .DXF cực nhanh không cần mở AutoCAD.", pip: "ezdxf" },
  { name: "pywin32 (win32com)", category: "Windows COM / CAD / Office", purpose: "Điều khiển trực tiếp AutoCAD, ZWCAD, Excel, Word, SAP2000, ETABS qua COM API.", pip: "pywin32" },
  { name: "pyautocad", category: "CAD (AutoCAD)", purpose: "Thư viện gọn nhẹ hỗ trợ vẽ và duyệt đối tượng trên AutoCAD đang mở.", pip: "pyautocad" },
  { name: "openpyxl", category: "Excel", purpose: "Đọc/ghi file Excel (.xlsx), định dạng ô, công thức và biểu đồ tự động.", pip: "openpyxl" },
  { name: "xlwings", category: "Excel Live", purpose: "Tương tác trực tiếp với cửa sổ Excel đang mở theo thời gian thực.", pip: "xlwings" },
  { name: "python-docx", category: "Word", purpose: "Tự động tạo báo cáo Word (.docx), chèn bảng biểu, tiêu đề và hình ảnh.", pip: "python-docx" },
  { name: "pandas", category: "Xử lý dữ liệu", purpose: "Tổng hợp bảng tính, thống kê khối lượng, lọc dữ liệu trước khi xuất CAD/Excel.", pip: "pandas" },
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

    dot.className = "dot ok";
    statusText.textContent = "FastAPI Local đang chạy";
    if (badgeEnv) badgeEnv.textContent = "Live";

    osSummary.textContent = `Hệ điều hành: ${env.os} · Python đang chạy server: ${env.python_executable}`;

    toolsGrid.innerHTML = env.tools
      .map(
        (t) => `
      <div class="env-item">
        <div class="env-item-top">
          <span class="env-item-name">${t.name}</span>
          <span class="tag ${t.installed ? "ok" : "warn"}">${t.installed ? "Đã cài" : "Chưa có"}</span>
        </div>
        <div class="env-item-ver">${t.version}</div>
        <div class="env-item-hint">${t.hint}</div>
      </div>`
      )
      .join("");

    mcpStatus.style.display = "block";
    if (env.mcp_config_exists) {
      mcpStatus.className = "alert ok";
      const list = env.mcp_servers_found.length
        ? env.mcp_servers_found.map((s) => `<code>${s}</code>`).join(", ")
        : "Chưa khai báo server nào";
      mcpStatus.innerHTML = `<strong>Đã tìm thấy file cấu hình Antigravity MCP:</strong> <code>${env.mcp_config_path}</code><br/>Các MCP Server đang có: ${list}`;
    } else {
      mcpStatus.className = "alert warn";
      mcpStatus.innerHTML = `<strong>Chưa thấy file cấu hình MCP:</strong> <code>${env.mcp_config_path}</code>. Bạn có thể sang Tab 5 để tạo nội dung file này.`;
    }

    libSummary.textContent = `Đã cài ${libs.installed_count} / ${libs.total} thư viện đề xuất trong môi trường Python hiện tại.`;

    if (libs.install_missing_cmd) {
      copyMissingBtn.style.display = "inline-flex";
      copyMissingBtn.textContent = "Copy lệnh cài thư viện còn thiếu";
      copyMissingBtn.onclick = () => copyTextWithFeedback(copyMissingBtn, libs.install_missing_cmd);
    } else {
      copyMissingBtn.style.display = "none";
    }

    libBody.innerHTML = libs.libraries
      .map(
        (l) => `
      <tr>
        <td><strong>${l.name}</strong></td>
        <td><span class="tag">${l.category}</span></td>
        <td><span class="tag ${l.installed ? "ok" : "warn"}">${l.installed ? `v${l.version}` : "Chưa cài"}</span></td>
        <td>${l.purpose}</td>
        <td><code>pip install ${l.pip}</code></td>
      </tr>`
      )
      .join("");
  } catch {
    isLocalApiAvailable = false;
    dot.className = "dot ok";
    statusText.textContent = "Chế độ Web Online";
    if (badgeEnv) badgeEnv.textContent = "Online";

    osSummary.textContent = "Bạn đang xem bản Web Online (GitHub Pages). Trình duyệt không tự quét máy cá nhân vì lý do bảo mật; mọi hướng dẫn, checklist, trình tạo MCP JSON và tải file DXF mẫu đều hoạt động đầy đủ!";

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

    mcpStatus.style.display = "block";
    mcpStatus.className = "alert";
    mcpStatus.innerHTML = `
      <strong>Cách kiểm tra trực tiếp máy tính của bạn (chỉ mất 5 giây):</strong><br/>
      Vì trình duyệt chặn trang web online tự quét máy tính để bảo mật, bạn chọn 1 trong 2 cách bên dưới để kiểm tra Python, <code>uv</code>, <code>mcp_config.json</code> và toàn bộ thư viện CAD/Office trên máy mình:
      <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:10px;">
        <button id="btn-download-checker" class="btn btn-sm" type="button">Tải file check_env.bat (Windows)</button>
        <button id="btn-copy-ps-checker" class="btn btn-secondary btn-sm" type="button">Copy lệnh quét nhanh (PowerShell)</button>
      </div>
    `;

    const dlBtn = document.getElementById("btn-download-checker");
    if (dlBtn) {
      dlBtn.onclick = downloadWindowsCheckerBat;
    }
    const psBtn = document.getElementById("btn-copy-ps-checker");
    if (psBtn) {
      psBtn.onclick = () => copyTextWithFeedback(psBtn, buildPowerShellCheckerCmd());
    }

    libSummary.textContent = "Danh sách các thư viện Python khuyên dùng cho CAD, Excel, Word và MCP (bấm nút bên phải để copy lệnh cài bộ tăng tốc).";
    copyMissingBtn.style.display = "inline-flex";
    copyMissingBtn.textContent = "Copy lệnh cài bộ tăng tốc (CAD + Office)";
    copyMissingBtn.onclick = () => copyTextWithFeedback(copyMissingBtn, "pip install ezdxf openpyxl python-docx pandas");

    libBody.innerHTML = STATIC_LIBRARIES.map(
      (l) => `
      <tr>
        <td><strong>${l.name}</strong></td>
        <td><span class="tag">${l.category}</span></td>
        <td><span class="tag">Tham khảo</span></td>
        <td>${l.purpose}</td>
        <td><code>pip install ${l.pip}</code></td>
      </tr>`
    ).join("");
  }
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
    // 4 edges of rectangle
    "0", "LINE", "8", "KHUNG_BAO", "62", "3", "10", "0", "20", "0", "11", String(width), "21", "0",
    "0", "LINE", "8", "KHUNG_BAO", "62", "3", "10", String(width), "20", "0", "11", String(width), "21", String(height),
    "0", "LINE", "8", "KHUNG_BAO", "62", "3", "10", String(width), "20", String(height), "11", "0", "21", String(height),
    "0", "LINE", "8", "KHUNG_BAO", "62", "3", "10", "0", "20", String(height), "11", "0", "21", "0",
    // Center circle
    "0", "CIRCLE", "8", "KHUNG_BAO", "62", "3", "10", String(cx), "20", String(cy), "40", String(r),
    // Label text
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

    // Browser-side DXF download (works on GitHub Pages with zero backend!)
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
        // Fallback to client-side generator
      }
    }

    const data = buildMcpConfigLocally(payload);
    targetPath.textContent = data.target_path;
    outPre.textContent = data.json_text;
    outWrap.style.display = "block";
  }

  btn.addEventListener("click", generate);
}

function buildPowerShellCheckerCmd() {
  return [
    "$py = if (Get-Command py -ErrorAction SilentlyContinue) { 'py -3' } elseif (Get-Command python -ErrorAction SilentlyContinue) { 'python' } else { $null };",
    "Write-Host '=== KIEM TRA MOI TRUONG ANTIGRAVITY & PYTHON ===' -ForegroundColor Cyan;",
    "foreach ($t in @('py','python','uv','node','git','agy')) { $c = Get-Command $t -ErrorAction SilentlyContinue; Write-Host ('- ' + $t.PadRight(8) + ': ' + $(if($c){'OK ('+$c.Source+')'}else{'Chua co'})) };",
    "$cfg = Join-Path $env:USERPROFILE '.gemini\\antigravity\\mcp_config.json'; Write-Host ('- MCP cfg : ' + $(if(Test-Path $cfg){'DA CO ('+$cfg+')'}else{'Chua tao'}));",
    "if ($py) { Write-Host '--- Thu vien Python ---' -ForegroundColor Yellow; Invoke-Expression ($py + ' -c \"import importlib.metadata as m; libs=[''fastapi'',''mcp'',''fastmcp'',''ezdxf'',''pywin32'',''pyautocad'',''openpyxl'',''xlwings'',''python-docx'',''pandas'']; [print(f''- {x:12}: '' + (m.version(x) if x in [d.metadata[''Name''].lower() for d in m.distributions() if d.metadata[''Name'']] else ''Chua cai'')) for x in libs]\"') } else { Write-Host 'Chua cai Python 3!' -ForegroundColor Red }",
  ].join(" ");
}

function downloadWindowsCheckerBat() {
  const batLines = [
    "@echo off",
    "chcp 65001 >nul",
    "title Kiem tra moi truong Antigravity & Python MCP",
    "echo ============================================================",
    "echo   KIEM TRA MOI TRUONG GOOGLE ANTIGRAVITY ^& PYTHON MCP",
    "echo ============================================================",
    "echo.",
    'set "PY_CMD="',
    'py -3 --version >nul 2>&1 && set "PY_CMD=py -3"',
    'if not defined PY_CMD python --version >nul 2>&1 && set "PY_CMD=python"',
    "echo [1] Cong cu he thong:",
    'if defined PY_CMD (echo   - Python : DA CAI ^(%PY_CMD%^)) else (echo   - Python : CHUA CAI - Tai tai https://python.org)',
    'where uv >nul 2>&1 && (echo   - uv     : DA CAI) || (echo   - uv     : Chua cai)',
    'where node >nul 2>&1 && (echo   - NodeJS : DA CAI) || (echo   - NodeJS : Chua cai)',
    'where git >nul 2>&1 && (echo   - Git    : DA CAI) || (echo   - Git    : Chua cai)',
    'where agy >nul 2>&1 && (echo   - agy CLI: DA CAI) || (echo   - agy CLI: Chua cai / khong bat buoc)',
    "echo.",
    "echo [2] File cau hinh Antigravity MCP:",
    'set "MCP_CFG=%USERPROFILE%\\.gemini\\antigravity\\mcp_config.json"',
    'if exist "%MCP_CFG%" (echo   - DA CO: %MCP_CFG%) else (echo   - CHUA CO: %MCP_CFG%)',
    "echo.",
    "echo [3] Thu vien Python (CAD / Office / MCP):",
    'if defined PY_CMD (%PY_CMD% -c "import importlib.metadata as m; installed={d.metadata[\'Name\'].lower(): d.version for d in m.distributions() if d.metadata[\'Name\']}; libs=[\'fastapi\',\'mcp\',\'fastmcp\',\'ezdxf\',\'pywin32\',\'pyautocad\',\'openpyxl\',\'xlwings\',\'python-docx\',\'pandas\']; [print(f\'  - {x:12}: \' + (f\'v{installed[x]}\' if x in installed else \'Chua cai\')) for x in libs]") else (echo   Khong the kiem tra vi chua co Python.)',
    "echo.",
    "echo ============================================================",
    "echo Goi y cai nhanh bo tang toc CAD + Office:",
    "echo   pip install ezdxf openpyxl python-docx pandas",
    "echo ============================================================",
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
