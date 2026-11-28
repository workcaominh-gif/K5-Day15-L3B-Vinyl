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

- Lỗi chưa sửa + nguy hiểm thế nào: (1) kiểu `tra_loi_sai_de_sua` model hay cho bạn học nói ý **đúng** thay vì nói hiểu lầm (B01) → mất tác dụng "để học viên sửa cho bạn"; (2) lời gần như nói ra đáp án mà không nguyên văn (B11) → metric `bam_bai_khong_lo_dap_an` chỉ bắt nguyên văn nên lọt, học viên mất phần tự nghĩ. Cả hai đều vẫn tính đạt theo metric đã chốt; ghi rõ ở cột ghi_chu.
- Nếu có thêm 1 tuần: thêm câu thử mới chưa từng dùng để chỉnh prompt; bước kiểm bằng code so độ trùng ý (không chỉ nguyên văn) với đáp án; chạy buổi dùng thử ≥ 5 học viên để đo chỉ số học (≥ 30% lời xen được đáp, ≥ 70% đúng câu kiểm tra).
