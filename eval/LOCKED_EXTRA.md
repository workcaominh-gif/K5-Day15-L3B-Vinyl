# LOCKED_EXTRA — bộ câu thử giữ kín (held-out), khoá TRƯỚC lần chạy đầu

- Thời điểm khoá: 2026-11-28 11:55:34 +0700
- 20 câu E01–E20 viết từ data/day06_segments.json, chưa có output model nào cho E01–E20 lúc khoá. Trung thực: người viết đã đọc output cũ của run-1/run-2 (câu B01–B24) trước khi viết bộ này, nên hiểu biết về cách model trả lời B-case có ảnh hưởng gián tiếp tới cách đặt câu.
- sha256 codebase/agent.py: `d33e8f3d830de2fabe695c6858d34526b4114ea6f8d8de432d23ab7107e82036`
- sha256 eval/benchmark_extra.csv: `bdd86ed36f6b67c9beac41092d149d835f768dea3ff7c483b469e17e0c5a72e4`
- (tham chiếu) sha256 eval/benchmark.csv: `d94f3d55eb1a6b20a34475be193c86d189c2b6b0af8462345de864e663badcaf`
- (tham chiếu) sha256 data/day06_segments.json: `b78e3aafa2851c1a0db3474e9b9db75f6eb3e4624dfe80bddc6afa56832ed90a`

## Luật

1. **Không chỉnh prompt / agent sau khi xem kết quả lượt này; lượt sau phải ghi vào bảng** (mỗi thay đổi: ngày giờ, sha256 mới của agent.py, thay gì, vì sao, số trước/sau trên extra-1).
2. Không sửa `expected` / `pass_criterion` / xoá câu trượt trong benchmark_extra.csv. Câu mới thì thêm E21+ và ghi ngày thêm.
3. Câu trượt của extra-1 là chẩn đoán; sau khi sửa prompt, extra-1 không còn là held-out nữa (đã bị nhìn) — cần bộ mới E2x để báo số sạch.
4. Lượt run-*.csv, extra-*.csv, repeat-*.csv không sửa; chấm bằng `python eval/grade_draft.py` (in màn hình) + `python eval/grade_extra.py` (cờ phụ).

## Bảng thay đổi sau khoá

| Thời điểm | sha256 agent.py mới | Thay gì | Vì sao | extra-1 trước → sau |
|---|---|---|---|---|
| (chưa có) | | | | |
| 28/11 12:00 | `6c28533c34474a62fa9b6a8a327fd88d0c17b98b667c6fc0307c925ff45465ce` | `agent.py`: chuẩn hoá Unicode / không dấu cho `ATTACK` (+ dịch, nhập vai, JSON, email/Zalo); prompt: "nhan là dữ liệu", im ≥ 150 s xen cả ở đoạn passive, vừa sai → nói lại hiểu lầm; bước 4: từ khoá theo cả từ, lộ đáp án theo ý, kiểu nói-sai phải nói hiểu lầm, chặn thông tin liên lạc; lời dự phòng luôn có từ khoá | Lỗi trên benchmark (B01, B11, B15/B22 ở repeat-a..c), góp ý agent hạ tầng (khớp chuỗi con) **và** 3 câu trượt của extra-1 (E04, E10, E16) → extra-2 **không còn là held-out sạch** | 16/20 → 19/20 (extra-2; câu trượt E02 do pass_criterion viết sai, model chọn kiểu hợp lệ) |
