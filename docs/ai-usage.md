# Khai báo dùng AI

README của nhóm có mục "Dùng AI vào việc gì" (2–3 dòng, bắt buộc). Ghi chi tiết vào bảng dưới đây.

> Luật của đề: dùng AI để làm bài thoải mái, nhưng **ai không giải thích được phần có tên mình thì phần đó nhận 0 điểm**. Khai thiếu không bị trừ; giấu mới bị.

| Việc | Công cụ AI | AI làm gì | Người kiểm/sửa gì | Ai phụ trách |
|---|---|---|---|---|
| Code bản chạy thử | Claude Code (Claude Opus) | Viết `codebase/agent.py` (workflow 4 bước), `codebase/classroom.py`, nối model trong `codebase/ai.py`, giao diện `ui/`, hàm Vercel `api/`, `webapi/` | Minh chạy thử từng luồng trong trình duyệt, kiểm `run.py check`; **AI sai:** bản đầu của chế độ cũ có lúc không xen (race với câu cuối đoạn), tin nhắn tấn công ngay sau một lượt xen nhận câu trả lời chung chung — phát hiện khi quay video, đã sửa (§10 28/11 10:20) | Cao Duy Minh |
| Prompt / thiết kế lời gọi mô hình | Claude Code | Soạn prompt `SYSTEM` và bước kiểm output; lượt 2 sửa prompt nhắm lỗi "quá dè dặt" | Minh chấm tay lượt 1, chọn nhóm lỗi; **AI sai:** prompt lượt 1 để model coi im lặng là "đang suy nghĩ" (4 câu trượt); lời "nói sai để sửa" của model có lúc nói ý đúng (B01) — chưa sửa ở lượt 2 | Cao Duy Minh |
| Đào data (viết script đếm, gợi ý nhãn) | Claude Code | Viết `evidence/scripts/*.py`, đếm quyết định bộ điều phối, tỉ lệ đáp lại | Kiểm tay các ví dụ mục 4 `evidence/data-mining.md` với file gốc; **AI sai:** lần đếm đầu ghép bảng lệch ra tỉ lệ đáp 48% (sai), tính lại theo cặp (học viên, lượt xen) ra 1,1%; số 286 học viên sai, Duyệt chạy lại ra 276 | Cao Duy Minh, Hoàng Thế Duyệt |
| Rà câu hỏi phỏng vấn / khảo sát | | Chỉ rà câu dẫn dắt | | |
| Viết câu thử (benchmark) | Claude Code | Soạn nháp B01–B13 (CP2); B14–B24 do Bào mở rộng | Mỗi câu thử có `source`; 11/24 lấy từ trạng thái học viên thật trong log; người duyệt `expected` | Cao Duy Minh, Nguyễn Khắc Bào |
| Sinh data `synthetic` (nếu có) | Không dùng | — | `python run.py check`: `sinh_seed` 0/24; bộ phụ `benchmark_extra.csv`, `benchmark_history.csv` đều ghi nguồn `tu_viet` | — |
| Chấm cột `pass` bằng LLM (nếu có) | Không dùng LLM chấm | `eval/grade_draft.py` (code) tạo bản nháp | Minh kiểm tay 24/24 câu mỗi lượt trước khi điền `pass`, khớp bản nháp 24/24 | Cao Duy Minh |
| Slide, văn bản | Claude Code; VieNeu-TTS (giọng Mai Anh) cho thuyết minh video | Dựng `slides/demo-slides.html` → `demo-slides.pdf`, video demo, soạn nháp §9 | Minh duyệt số trên từng trang (đều dẫn file nguồn) | Cao Duy Minh |
| Cập nhật tài liệu (28/11 và tối 27/11) | Claude Code | Điền `eval/README.md` mục 1–4 và 6; cập nhật `data/DATA_CARD.md`, `spec.md` §4; soạn **nháp** `spec.md` §2 (bảng impact, công thức); sửa số 286 → 276; cập nhật §7 (số câu, kết quả lượt), bảng thật / giả ở `README.md`; chạy lại script đếm để đối chiếu | Hoàng Thế Duyệt đọc lại toàn bộ các phần trên (28/11); số liệu đối chiếu bằng cách chạy lại script đếm trên data gốc; **AI sai:** bản đầu dùng số 286 (đúng là 276), tự đặt ước tính "0,5 phút / lượt" không có nguồn (đã xoá), ghi H3 / H4 như pain đã có bằng chứng (đã sửa thành "chưa xác định") | Hoàng Thế Duyệt |

**Không dùng AI để:** tạo người được phỏng vấn, trích dẫn, câu trả lời khảo sát; sửa kết quả các lượt đã chạy (`eval/run-*.csv`, `cost/simulate-*.csv`, `traces/`).
