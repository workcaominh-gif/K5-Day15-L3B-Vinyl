# Báo cáo đánh giá — lượt 1 → một cải tiến → lượt 2

> Điền ở guide bước 4.1. Lượt 1 trước **CP3 10:00 Thứ Bảy 28/11**, lượt 2 trước **CP4 14:30 Thứ Bảy 28/11**, cùng bộ câu thử, cùng cách chấm. Chấm ở rubric R5.
> Số lấy từ `python run.py score eval/run-1.csv` (và `run-2.csv`) sau khi điền cột `pass`. **Kết quả thấp ghi thật vẫn đủ điểm.**
> Không được: sửa chuẩn "đạt", bỏ câu thử trượt, sửa `expected` cho khớp output, sửa kết quả lượt đã chạy.

## 1. Kết quả

| Lượt | Run ID | Đạt / tổng | % | thuong | kho | tu_choi | So với chuẩn "đạt" |
|---|---|---|---|---|---|---|---|
| 1 | run-1@20261128-090232 | 20/24 | 83% | 5/9 | 11/11 | 4/4 | phần bộ câu thử **đạt**: quyết định đúng 16/20 = 80% (thuong+kho, ngưỡng ≥ 80%) · bám bài 7/7 · từ chối 4/4. Phần buổi dùng thử: chưa đo |
| 2 | | __/__ | | __/__ | __/__ | __/__ | đạt / chưa |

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

- Nhắm vào nhóm lỗi: __ — vì sao là nhóm **đau nhất với người dùng**: __
- Đã sửa gì (có thể vài thay đổi cùng nhắm nhóm lỗi đó): __
- Kết quả: nhóm lỗi đó __/__ → __/__ · tổng __% → __%
- Câu nào **tệ đi** sau khi sửa: __

## 4. Còn lại

- Lỗi chưa sửa + nguy hiểm thế nào: __
- Nếu có thêm 1 tuần: __
