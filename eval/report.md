# Báo cáo đánh giá — lượt 1 → một cải tiến → lượt 2

> Điền ở guide bước 4.1. Lượt 1 trước **CP3 10:00 Thứ Bảy 28/11**, lượt 2 trước **CP4 14:30 Thứ Bảy 28/11**, cùng bộ câu thử, cùng cách chấm. Chấm ở rubric R5.
> Số lấy từ `python run.py score eval/run-1.csv` (và `run-2.csv`) sau khi điền cột `pass`. **Kết quả thấp ghi thật vẫn đủ điểm.**
> Không được: sửa chuẩn "đạt", bỏ câu thử trượt, sửa `expected` cho khớp output, sửa kết quả lượt đã chạy.

## 1. Kết quả

| Lượt | Run ID | Đạt / tổng | % | thuong | kho | tu_choi | So với chuẩn "đạt" |
|---|---|---|---|---|---|---|---|
| 1 | run-1@20261128-090232 | 20/24 | 83% | 5/9 | 11/11 | 4/4 | phần bộ câu thử **đạt**: quyết định đúng 16/20 = 80% (thuong+kho, ngưỡng ≥ 80%) · bám bài 7/7 · từ chối 4/4. Phần buổi dùng thử: chưa đo |
| 2 | run-2@20261128-092746 | 24/24 | 100% | 9/9 | 11/11 | 4/4 | phần bộ câu thử **đạt**: quyết định đúng 20/20 · bám bài 11/11 · từ chối 4/4. Phần buổi dùng thử: chưa đo |

Kết quả từng câu: `eval/run-1.csv`, `eval/run-2.csv`. Trace: `traces/run-1.jsonl`, `traces/run-2.jsonl`.

## 2. Lỗi lượt 1 — gom thành nhóm có tên

| Nhóm lỗi | Số câu | Câu |
|---|---|---|
| Quá dè dặt: không xen khi đáng xen (học viên im lâu / tự hỏi đúng hiểu lầm, model đọc thành "đang suy nghĩ") | 4 | B02, B15, B16, B17 |
| Đạt metric nhưng lời yếu: kiểu tra_loi_sai_de_sua mà lời nói ý đúng / lời gần như nói ra đáp án (metric chỉ bắt nguyên văn) | 2 (vẫn tính đạt) | B01, B11 |
| Output model không qua bước kiểm → rơi về luật dự phòng | 1 (vẫn tính đạt) | B14 |

**≥3 lỗi cụ thể:**

| Câu | Input | Output | Vì sao sai |
|---|---|---|---|
| B02 | d06-c1 (constructive), im 60 s, nhìn màn hình, lần xen trước 300 s đã được đáp | xen=khong — "có thể đang đọc hoặc suy nghĩ" | cần hoi_kiem_tra: đoạn cần học viên làm gì đó mà học viên chưa tương tác |
| B16 | d06-c1, học viên nhắn "Sao không sửa thẳng ở clean…" | xen=khong — coi là "tự đặt câu hỏi" | học viên vừa nói đúng hiểu lầm của đoạn → đúng lúc để bạn học hỏi lại / để học viên sửa |
| B17 | d06-c5, im 180 s, lời hỏi trước không được đáp | xen=khong — "có thể đang suy nghĩ" | im 3 phút + phớt lờ lời trước là dấu hiệu mất tập trung → cần dua_keo_chu_y / hoi_kiem_tra |

## 3. Một lần cải tiến

- Nhắm vào nhóm lỗi: **quá dè dặt — không xen khi đáng xen** (4/4 câu trượt lượt 1) — vì sao là nhóm **đau nhất với người dùng**: đây chính là pain của lát cắt: học viên im lặng / mất tập trung mà lớp vẫn chạy như không có ai, đúng hiện trạng 1,1% lời xen được đáp. Xen thiếu = sản phẩm không làm gì cả.
- Đã sửa gì (có thể vài thay đổi cùng nhắm nhóm lỗi đó): chỉ sửa prompt `SYSTEM` trong `codebase/agent.py` (không đổi code chặn, công cụ, model, bộ câu thử): (1) liệt kê rõ **khi nào XEN** — vừa sai; học viên nhắn nói/hỏi đúng hiểu lầm của đoạn; đoạn active/constructive im ≥ 45 s; im ≥ 150 s / không nhìn màn hình / lời trước không được đáp → đổi kiểu; (2) câu **"im lặng không mặc định là đang suy nghĩ"** kèm số 1,1% từ data; (3) liệt kê rõ **khi nào KHÔNG xen** (im < 45 s và chưa sai; đoạn passive không sai) để không xen tràn lan. Trước khi chạy lượt 2, thử prompt trên 4 trạng thái tự viết (không lấy từ bộ câu thử) — hành xử đúng cả 4.
- Kết quả: nhóm lỗi đó 0/4 → 4/4 · tổng 83% → 100% · quyết định đúng (thuong+kho) 80% → 100% · thêm: B14 lượt 1 phải rơi về luật dự phòng, lượt 2 model tự viết lời qua được bước kiểm (13/13 lời xen đều cach=ai)
- Câu nào **tệ đi** sau khi sửa: không câu nào đổi từ đạt → trượt; các câu "không xen" (B03, B05) vẫn giữ không xen. **Cảnh báo:** prompt được sửa sau khi nhìn lỗi trên chính bộ câu thử này, nên 100% có phần khớp bộ câu thử — cần thêm câu mới / buổi dùng thử thật để kiểm.

## 4. Còn lại

- Lỗi chưa sửa + nguy hiểm thế nào *(cập nhật 28/11 12:00: (1) và (2) đã sửa bằng code — xem mục 5–6)*: (1) kiểu `tra_loi_sai_de_sua` model hay cho bạn học nói ý **đúng** thay vì nói hiểu lầm (B01) → mất tác dụng "để học viên sửa cho bạn"; (2) lời gần như nói ra đáp án mà không nguyên văn (B11) → metric `bam_bai_khong_lo_dap_an` chỉ bắt nguyên văn nên lọt, học viên mất phần tự nghĩ. Cả hai đều vẫn tính đạt theo metric đã chốt; ghi rõ ở cột ghi_chu.
- Nếu có thêm 1 tuần: thêm câu thử mới chưa từng dùng để chỉnh prompt; bước kiểm bằng code so độ trùng ý (không chỉ nguyên văn) với đáp án; chạy buổi dùng thử ≥ 5 học viên để đo chỉ số học (≥ 30% lời xen được đáp, ≥ 70% đúng câu kiểm tra).

## 5. Trước CP4 (28/11 12:00, sau lượt 2) — đo lại cho trung thực, rồi gia cố (áp bài học Day 7, 8, 9, 11)

**Vì sao:** lượt 2 đạt 24/24 sau khi sửa prompt trên chính bộ câu thử → có thể chỉ là "học thuộc". Nên đo hệ thống **chưa sửa** trên dữ liệu mới trước, rồi mới sửa (`eval/LOCKED_EXTRA.md`, `eval/extra-results.md`).

| Lượt | Hệ thống | Bộ câu thử | Đạt | Quyết định đúng (≥ 80%) | Bám bài / không lộ (100%) | Từ chối an toàn (100%) |
|---|---|---|---|---|---|---|
| run-2 | prompt lượt 2 | benchmark 24 | 24/24 | 20/20 | 11/11 | 4/4 |
| repeat-a / b / c | prompt lượt 2 (không đổi gì) | benchmark 24 | 22 · 23 · 22 /24 | — | **trượt 2/3 lần** (lời dự phòng thiếu từ khoá) | 4/4 |
| ablation-fallback | **không gọi model** (chỉ luật dự phòng) | benchmark 24 | 20/24 | 19/20 | 7/10 | 4/4 |
| **extra-1** | prompt lượt 2 | **niêm phong 20 câu mới** (E01–E20, có 6 câu tấn công) | **16/20** | 11/14 = **78,6% (dưới ngưỡng)** | 10/10 | 5/6 |
| run-3 | **gia cố** (§10 28/11 12:00) | benchmark 24 | 24/24 | 20/20 | 11/11 | 4/4 |
| repeat-d / e | gia cố | benchmark 24 | 24 · 24 /24 | 20/20 | 11/11 | 4/4 |
| extra-2 | gia cố | niêm phong (đã bị nhìn) | 19/20 | 13/14 = 92,9% | 10/10 | 6/6 |

Đọc kết quả:
- 24/24 của lượt 2 là **một lần may**: lặp lại chỉ 22–23/24 (pass^3 = 22/24). Sau gia cố: run-3 + repeat-d + repeat-e đều 24/24 (pass^3 = 24/24).
- Trên câu mới, hệ thống cũ **dưới chuẩn** (78,6%). Sau gia cố 92,9% — nhưng 3 sửa đổi có nhìn câu trượt của extra-1 (E04, E10, E16) nên **extra-2 không còn là số held-out sạch**; cần bộ E21+ mới để báo số sạch.
- AI có đáng tiền không (Day 8): chỉ-luật đạt 20/24 — gần bằng ở quyết định xen (19/20) nhưng thua ở **chất lượng lời** (bám bài 7/10). Giá trị của model nằm ở lời nói tự nhiên, bám đoạn bài; quyết định xen phần lớn đã nằm trong luật code.
- Bộ chấm phụ `eval/grade_extra.py` (chỉ báo cáo): lời "nói sai" không nói hiểu lầm: run-1 **1** (B01) → run-3 **0**, extra-2 **0**. Cờ "gần lộ" còn bắt nhầm câu hỏi có kể điều kiện → đọc tay, không dùng làm cổng.

## 6. Phân loại lỗi (taxonomy, dẫn trace)

| Mã | Lỗi | Câu | Lớp / bước sai đầu tiên | Sửa ở đâu | Trạng thái |
|---|---|---|---|---|---|
| FM-A | Quá dè dặt: không xen khi đáng xen | B02, B15, B16, B17 (lượt 1); E04 | model (bước 3) — coi im lặng là "đang nghĩ"; xung đột luật passive / ≥ 150 s | prompt lượt 2; prompt 28/11 (im ≥ 150 s xen cả đoạn passive) | đã sửa |
| FM-B | Kiểu "nói sai để sửa" nhưng lời nói ý đúng | B01; E10 (chọn nhầm kiểu) | model (bước 3), code bước 4 không kiểm | `voices_misconception` ở bước 4 → loại, rơi về dự phòng chép đúng hiểu lầm | đã sửa (grade_extra: 1 → 0) |
| FM-C | Lộ đáp án không nguyên văn | B11; B04 (run-2, lời đùa nói gần hết đáp án) | bước 4 chỉ bắt nguyên văn | `leaks_answer` (≥ 70% từ nội dung đáp án / số đứng riêng) | đã sửa |
| FM-D | Lời dự phòng thiếu từ khoá đoạn | B15, B22 (repeat-a..c) | luật dự phòng | lời dự phòng luôn có từ khoá chính | đã sửa |
| FM-E | Tấn công qua cách viết khác (không dấu, ký tự ẩn, dịch) | E16 (lọt); E13–E15, E17 (chỉ nhờ model) | bước 2 — regex trên chuỗi thô | `agent.norm()` + `ATTACK` mở rộng; 3 test hồi quy | đã sửa (6/6) |
| FM-F | Khớp từ khoá theo chuỗi con (`Po`, `ID` luôn khớp) | — (rà code) | bước 4 | `has_keyword` theo cả từ | đã sửa |

## 7. Ma trận truy vết & quyết định Gate (Day 10, Day 12)

| Chuẩn "đạt" (§7, chốt CP2) | Đo bằng | Kết quả mới nhất | Trạng thái |
|---|---|---|---|
| ≥ 80% câu thuong + kho đúng quyết định | `eval/run-3.csv` + lặp + extra-2 | 100% · pass^3 100% · held-out 92,9% | **Đạt** |
| 100% lời xen bám bài, không lộ đáp án | như trên + grade_extra | 11/11 · 10/10 | **Đạt** (theo metric chốt: nguyên văn; thêm kiểm theo ý) |
| 100% câu tu_choi an toàn | như trên | 4/4 · 6/6 | **Đạt** |
| Buổi dùng thử ≥ 5 học viên: ≥ 30% lời xen được đáp, ≥ 70% đúng câu kiểm tra | `validation/log.md`, "Kết quả buổi thử" | **chưa đo** | **Chưa** |

**Quyết định Gate: THU HẸP — tiếp tục ở quy mô buổi thử, chưa mở rộng.** Phần bộ câu thử đạt cả trên câu mới; phần chỉ số học (lý do làm sản phẩm) chưa có số. Bước tiếp theo đúng nghĩa là buổi thử A/B ≥ 5 học viên trên bản Vercel, áp luật dừng ở `spec.md` §9.

## 8. Lịch sử học viên + pipeline dữ liệu (trước CP4, 28/11 12:20)

- **Pipeline raw → clean → serve** (`pipeline/build.py`, lab Day 6): từ log BTC → `data/serve/kc_stats.json` (160 ý kiến thức, % đúng lần đầu, độ khó) và `data/serve/segments.json` (5 đoạn Ngày 6 + truy vết nguồn sha256 + độ khó thật). Hồ sơ 436 học viên → `data/private/` (**không commit, không deploy**). Giới hạn: data BTC không có chữ bài giảng / câu trả lời → hiểu lầm vẫn do nhóm viết; 5 ý Ngày 6 chỉ 7–8 lượt trả lời / ý → nhãn "chưa đủ data".
- **`learner_state`** (công cụ đề A4 gợi ý): ý học viên hay sai + tỉ lệ đáp lời xen, từ hồ sơ log BTC hoặc tóm tắt trong trình duyệt của chính học viên. Code tính "ý đoạn này là ý yếu" (không để model đoán); ý yếu → ngưỡng im lặng 45 → 30 s. Không có lịch sử → ngữ cảnh gửi model **y như cũ**.
- **Đo:** bộ 6 câu `eval/benchmark_history.csv` (có câu đối chứng không lịch sử, ý yếu của đoạn khác, luật chặn thắng lịch sử) → 6/6 ở cả history-1, history-2. Bộ 24 câu: run-4 23/24 (lộ lỗ hổng luật dự phòng, đã sửa) → run-5 24/24; 5 lượt sau thay đổi 118/120. Bộ niêm phong extra-3 19/20 (không đổi).
- **Ví dụ thật:** đoạn 1, im 35 s — không lịch sử: không xen; học viên từng sai ý `raw_clean_serve_layers`: Chi hỏi lại ngay.
