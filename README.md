# Hướng dẫn Trực quan: Google Antigravity, MCP CAD & Python Automation

Ứng dụng web chạy local bằng **FastAPI (Python)** giúp bạn học, cài đặt và kiểm tra trực tiếp môi trường chạy **Google Antigravity**, **MCP CAD** (AutoCAD / ZWCAD / GstarCAD) và tự động hóa phần mềm qua các thư viện Python (`ezdxf`, `pywin32`, `openpyxl`, `python-docx`, `fastmcp`...).

## Cách chạy nhanh trên Windows

1. Nhấp đúp vào file `run.bat` (hoặc chạy lệnh bên dưới trong PowerShell):
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   python -m uvicorn app:app --host 127.0.0.1 --port 8000 --reload
   ```
2. Mở trình duyệt tại: **http://127.0.0.1:8000**

## Tính năng chính

- **Kiểm tra môi trường local trực tiếp (`/api/env-check`, `/api/libraries`):** Kiểm tra Python, `pip`, `uv`, Node.js, Git, file `mcp_config.json` và trạng thái cài đặt các thư viện Python.
- **Hướng dẫn từng bước + Checklist tiến độ:** Đánh dấu từng bước đã hoàn thành (tự lưu trên trình duyệt).
- **Chạy thử tạo bản vẽ DXF (`/api/test-dxf`):** Kiểm tra thực tế thư viện `ezdxf` ngay trên giao diện web.
- **Trình tạo cấu hình `mcp_config.json` (`/api/generate-mcp-config`):** Chọn server và copy cấu hình chuẩn cho Antigravity.
