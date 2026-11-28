# pipeline/ — raw → clean → serve (Day 6 data ingestion)

Chạy: `python pipeline/build.py --raw <thư-mục data/preclass của BTC>` (hoặc đặt `PRECLASS_DIR`). Chỉ dùng thư viện chuẩn.

| Lớp | Là gì | Nằm ở đâu |
|---|---|---|
| raw | CSV của BTC, chỉ đọc, không sửa, không commit | ngoài repo |
| clean | lọc `lan_thu`=1 và `was_correct` True/False; lấy ngày từ `lesson_id` (`program-dayNN`) hoặc `transcript` (`DayNN/…`); gom theo KC và theo học viên | trong bộ nhớ khi chạy |
| serve | JSON cho agent đọc | `data/serve/` (commit, chỉ số tổng hợp) · `data/private/` (không commit) |

Đầu ra:
- `data/serve/kc_stats.json`: theo KC `n_hv`, `n_lan_dau`, `dung_lan_dau`, `ti_le_dung_lan_dau`, `do_kho`; theo ngày: số đoạn điều phối quyết định và phân bố `expected_icap`.
- `data/serve/segments.json`: `data/day06_segments.json` giữ nguyên + `id`, `phien_ban`, `nguon_noi_dung` (sha256 12 ký tự), `hieu_luc_tu`, độ khó thật từ data; `_meta.verify` là kết quả kiểm; `_meta.kc_khong_tim_thay_trong_answers` liệt kê KC không có trong data.
- `data/private/learner_profiles.json`: hồ sơ theo mã giả danh L####. **Không commit** (đã vào `.gitignore`, `.vercelignore`).

Lineage: mỗi file đầu ra có `_meta.raw_files` (sha256 + số dòng của từng CSV nguồn) và `built_at`. Chạy lại cùng raw ra cùng số liệu; lỗi thì sửa `build.py` rồi chạy lại từ raw, không sửa tay serve.

Kiểm: `do_kho` dùng ngưỡng n<10 → `chua_du_data`, rate<0.5 → `kho`, <0.75 → `vua`, còn lại `de`. Đếm lượt xen: cùng logic `evidence/scripts/count_director.py` (cặp học viên × `intervention_id` hiện ra, có đáp khi có dòng `chat.csv` hoặc `answers.csv` cùng `intervention_id`).

Luật BTC: không đoán danh tính, không xếp hạng học viên, không commit CSV gốc. Không có lời giảng và không có chữ học viên viết trong data.
