import importlib.metadata
import json
import platform
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
DOCS_DIR = BASE_DIR / "docs"
OUTPUT_DIR = BASE_DIR / "output"
OUTPUT_DIR.mkdir(exist_ok=True)

app = FastAPI(
    title="Antigravity & MCP Python Guide",
    description="Web hướng dẫn trực quan Google Antigravity, MCP CAD và tự động hóa phần mềm qua Python.",
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _run_version(cmd: list[str]) -> str | None:
    try:
        res = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=4,
            shell=False,
        )
        if res.returncode == 0:
            out = (res.stdout or res.stderr).strip().splitlines()
            return out[0] if out else "Installed"
    except Exception:
        return None
    return None


def _get_pkg_version(dist_names: list[str]) -> str | None:
    for name in dist_names:
        try:
            return importlib.metadata.version(name)
        except importlib.metadata.PackageNotFoundError:
            continue
    return None


TRACKED_LIBRARIES = [
    {
        "id": "fastapi",
        "name": "FastAPI",
        "pip": "fastapi uvicorn[standard]",
        "dists": ["fastapi"],
        "category": "Web & API",
        "purpose": "Chạy web hướng dẫn này ở chế độ local và tạo API kết nối phần mềm.",
    },
    {
        "id": "fastmcp",
        "name": "FastMCP / MCP SDK",
        "pip": "mcp fastmcp",
        "dists": ["fastmcp", "mcp"],
        "category": "MCP Server",
        "purpose": "Tạo MCP Server bằng Python để Google Antigravity gọi tool.",
    },
    {
        "id": "ezdxf",
        "name": "ezdxf",
        "pip": "ezdxf",
        "dists": ["ezdxf"],
        "category": "CAD (DXF)",
        "purpose": "Đọc, tạo và chỉnh sửa file bản vẽ .DXF cực nhanh không cần mở AutoCAD.",
    },
    {
        "id": "pywin32",
        "name": "pywin32 (win32com)",
        "pip": "pywin32",
        "dists": ["pywin32"],
        "category": "Windows COM / CAD / Office",
        "purpose": "Điều khiển trực tiếp AutoCAD, ZWCAD, Excel, Word, SAP2000, ETABS qua COM API.",
    },
    {
        "id": "pyautocad",
        "name": "pyautocad",
        "pip": "pyautocad",
        "dists": ["pyautocad"],
        "category": "CAD (AutoCAD)",
        "purpose": "Thư viện gọn nhẹ hỗ trợ vẽ và duyệt đối tượng trên AutoCAD đang mở.",
    },
    {
        "id": "openpyxl",
        "name": "openpyxl",
        "pip": "openpyxl",
        "dists": ["openpyxl"],
        "category": "Excel",
        "purpose": "Đọc/ghi file Excel (.xlsx), định dạng ô, công thức và biểu đồ tự động.",
    },
    {
        "id": "xlwings",
        "name": "xlwings",
        "pip": "xlwings",
        "dists": ["xlwings"],
        "category": "Excel Live",
        "purpose": "Tương tác trực tiếp với cửa sổ Excel đang mở theo thời gian thực.",
    },
    {
        "id": "python-docx",
        "name": "python-docx",
        "pip": "python-docx",
        "dists": ["python-docx"],
        "category": "Word",
        "purpose": "Tự động tạo báo cáo Word (.docx), chèn bảng biểu, tiêu đề và hình ảnh.",
    },
    {
        "id": "pandas",
        "name": "pandas",
        "pip": "pandas",
        "dists": ["pandas"],
        "category": "Xử lý dữ liệu",
        "purpose": "Tổng hợp bảng tính, thống kê khối lượng, lọc dữ liệu trước khi xuất CAD/Excel.",
    },
]


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "app": "antigravity-mcp-guide"}


@app.get("/api/env-check")
def check_environment() -> dict[str, Any]:
    home = Path.home()
    mcp_config_path = home / ".gemini" / "antigravity" / "mcp_config.json"
    mcp_servers_found: list[str] = []
    if mcp_config_path.exists():
        try:
            data = json.loads(mcp_config_path.read_text(encoding="utf-8"))
            if isinstance(data, dict) and isinstance(data.get("mcpServers"), dict):
                mcp_servers_found = list(data["mcpServers"].keys())
        except Exception:
            pass

    uv_bin = shutil.which("uv")
    if not uv_bin:
        for cand in (home / ".local" / "bin" / "uv.exe", home / ".cargo" / "bin" / "uv.exe"):
            if cand.exists():
                uv_bin = str(cand)
                break

    tools = [
        {
            "name": "Python",
            "installed": True,
            "version": platform.python_version(),
            "path": sys.executable,
            "hint": "Cần Python 3.10+ để chạy FastAPI, FastMCP và các thư viện CAD/Office.",
        },
        {
            "name": "pip",
            "installed": shutil.which("pip") is not None or _run_version([sys.executable, "-m", "pip", "--version"]) is not None,
            "version": _run_version([sys.executable, "-m", "pip", "--version"]) or "Chưa tìm thấy",
            "path": shutil.which("pip") or f"{sys.executable} -m pip",
            "hint": "Trình cài đặt thư viện Python.",
        },
        {
            "name": "uv (Astral)",
            "installed": uv_bin is not None,
            "version": (_run_version([uv_bin, "--version"]) if uv_bin else None) or "Chưa cài đặt",
            "path": uv_bin or "—",
            "hint": "Khuyên dùng để chạy nhanh các MCP Server Python (uvx).",
        },
        {
            "name": "Node.js",
            "installed": shutil.which("node") is not None,
            "version": _run_version(["node", "--version"]) or "Chưa cài đặt",
            "path": shutil.which("node") or "—",
            "hint": "Cần thiết nếu dùng các MCP Server viết bằng TypeScript/Node (npx).",
        },
        {
            "name": "Git",
            "installed": shutil.which("git") is not None,
            "version": _run_version(["git", "--version"]) or "Chưa cài đặt",
            "path": shutil.which("git") or "—",
            "hint": "Quản lý mã nguồn và tải các repo MCP Server từ GitHub.",
        },
        {
            "name": "Antigravity CLI (agy)",
            "installed": shutil.which("agy") is not None,
            "version": _run_version(["agy", "--version"]) or "Chưa cài / chưa có trong PATH",
            "path": shutil.which("agy") or "—",
            "hint": "Giao diện dòng lệnh nhẹ của Google Antigravity (tùy chọn nếu bạn dùng App/IDE).",
        },
    ]

    return {
        "os": f"{platform.system()} {platform.release()} ({platform.machine()})",
        "python_executable": sys.executable,
        "mcp_config_path": str(mcp_config_path),
        "mcp_config_exists": mcp_config_path.exists(),
        "mcp_servers_found": mcp_servers_found,
        "tools": tools,
    }


@app.get("/api/libraries")
def check_libraries() -> dict[str, Any]:
    results = []
    missing_pips: list[str] = []

    for lib in TRACKED_LIBRARIES:
        ver = _get_pkg_version(lib["dists"])
        installed = ver is not None
        if not installed:
            missing_pips.append(lib["pip"])
        results.append(
            {
                "id": lib["id"],
                "name": lib["name"],
                "category": lib["category"],
                "purpose": lib["purpose"],
                "pip": lib["pip"],
                "installed": installed,
                "version": ver or "Chưa cài",
            }
        )

    installed_count = sum(1 for item in results if item["installed"])
    install_all_missing = (
        f"pip install {' '.join(missing_pips)}" if missing_pips else ""
    )

    return {
        "total": len(results),
        "installed_count": installed_count,
        "libraries": results,
        "install_missing_cmd": install_all_missing,
    }


class McpConfigRequest(BaseModel):
    include_cad: bool = True
    cad_python_path: str = Field(default="python")
    cad_script_path: str = Field(default=r"C:\mcp\cad-mcp\server.py")
    include_excel: bool = True
    include_word: bool = True
    include_custom: bool = False
    custom_name: str = "my-python-tools"
    custom_script_path: str = Field(default=r"C:\mcp\my_tools\server.py")


@app.post("/api/generate-mcp-config")
def generate_mcp_config(req: McpConfigRequest) -> dict[str, Any]:
    servers: dict[str, Any] = {}

    if req.include_cad:
        servers["cad-mcp"] = {
            "command": req.cad_python_path.strip() or "python",
            "args": [req.cad_script_path.strip() or r"C:\mcp\cad-mcp\server.py"],
            "env": {"PYTHONIOENCODING": "utf-8"},
        }

    if req.include_excel:
        servers["excel"] = {
            "command": "uvx",
            "args": ["excel-mcp-server", "stdio"],
        }

    if req.include_word:
        servers["word"] = {
            "command": "uvx",
            "args": ["office-word-mcp-server"],
        }

    if req.include_custom:
        key = req.custom_name.strip() or "my-python-tools"
        servers[key] = {
            "command": req.cad_python_path.strip() or "python",
            "args": [req.custom_script_path.strip() or r"C:\mcp\my_tools\server.py"],
            "env": {"PYTHONIOENCODING": "utf-8"},
        }

    config_obj = {"mcpServers": servers}
    return {
        "target_path": str(Path.home() / ".gemini" / "antigravity" / "mcp_config.json"),
        "json_text": json.dumps(config_obj, indent=2, ensure_ascii=False),
        "server_count": len(servers),
    }


class DxfDemoRequest(BaseModel):
    width: float = Field(default=600.0, gt=0, le=100000)
    height: float = Field(default=400.0, gt=0, le=100000)
    label: str = Field(default="ANTIGRAVITY + PYTHON CAD", max_length=80)


@app.post("/api/test-dxf")
def create_sample_dxf(req: DxfDemoRequest) -> dict[str, Any]:
    try:
        import ezdxf  # type: ignore
    except ImportError:
        return {
            "ok": False,
            "message": "Chưa cài thư viện ezdxf trong môi trường Python đang chạy server.",
            "install_cmd": "pip install ezdxf",
        }

    doc = ezdxf.new("R2010")
    msp = doc.modelspace()

    doc.layers.add("KHUNG_BAO", color=3)
    doc.layers.add("CHU_THICH", color=2)

    w, h = req.width, req.height
    points = [(0, 0), (w, 0), (w, h), (0, h), (0, 0)]
    msp.add_lwpolyline(points, dxfattribs={"layer": "KHUNG_BAO"})
    msp.add_circle((w / 2, h / 2), radius=min(w, h) * 0.25, dxfattribs={"layer": "KHUNG_BAO"})
    msp.add_text(
        req.label,
        dxfattribs={"height": max(12.0, min(w, h) * 0.06), "layer": "CHU_THICH"},
    ).set_placement((w * 0.08, h * 0.08))

    out_path = OUTPUT_DIR / "demo_antigravity_cad.dxf"
    doc.saveas(out_path)

    return {
        "ok": True,
        "message": f"Đã tạo thành công file DXF ({w:g} x {h:g})!",
        "file_path": str(out_path),
        "entities": ["LWPOLYLINE (Khung chữ nhật)", "CIRCLE (Đường tròn tâm)", f"TEXT ({req.label})"],
    }


# Serve the unified GitHub Pages / Local frontend from docs/
app.mount("/", StaticFiles(directory=str(DOCS_DIR), html=True), name="frontend")
