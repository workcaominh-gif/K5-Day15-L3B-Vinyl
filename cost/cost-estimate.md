# Chi phí khi dùng thật

> Số **không điền tay**: `cost/personas.yaml` → `python run.py simulate --rate-from eval/run-2.csv` → chép bảng trong `cost/simulate-2-summary.md`.
> Lúc build dùng tài khoản trả phí của nhóm; tính theo **giá API chuẩn** (không batch, không cache).

## 1. Đầu vào

- **Persona** (`cost/personas.yaml`): 3 kiểu theo đường rơi số học viên mở bài trong log pre-class (Ngày 1: 415 → Ngày 6: 102 → Ngày 12: 25, trên 436 học viên hoạt động): `bo_som` 76% (3 bài / tháng, 6 lượt / phiên) · `hoc_giua_chung` 18% (8 bài, 29 lượt) · `hoc_het` 6% (13 bài, 58 lượt = 761 đoạn / 13 bài). 1 lượt = bộ điều phối quyết định ở 1 đoạn bài; lượt bị chặn bằng code không gọi model. Nguồn: `evidence/data-mining.md`; số bài / số lượt của 2 nhóm đầu là *(tự ước tính)*, ghi rõ trong yaml.
- **Số người dùng thật** 3 kịch bản: thấp **102** (học viên mở bài Ngày 6) · cơ sở **436** (học viên có hoạt động) · cao **721** (tài khoản trên trang). Nguồn: log pre-class 05–25/11.
- **Giá** 2 mức model (USD / 1 triệu token): claude-haiku-5-5 vào 0,10 · ra 0,50 · claude-sonnet-5-5 vào 2,00 · ra 10,00 — platform.claude.com/docs/en/about-claude/pricing, xem 28/11/2026.
- **Tỉ lệ đạt** dùng để tính: 24/24 (100%) — lượt run-2@20261128-092746. Lượt 2 sửa prompt sau khi nhìn lỗi trên chính bộ câu thử nên 100% là lạc quan; tính theo lượt 1 (20/24 = 83%) thì chi phí / task thành công cao hơn khoảng 1,2 lần.
- Đo token trên model **claude-haiku-5-5**, tính giá **claude-haiku-5-5** và **claude-sonnet-5-5** (cùng hãng, cùng bộ tách token).

## 2. Kết quả mô phỏng

Lượt mô phỏng: `cost/simulate-2.csv` · run ID `simulate-2@20261128-103459` · 100 phiên · seed 42 · 0 phiên lỗi
*(`simulate-1`, 50 phiên, không có phiên `hoc_het` nào nên chi phí tháng của nhóm này bị tính 0 — tính thiếu; vì vậy chạy `simulate-2` với 100 phiên. Không sửa tay kết quả lượt nào.)*

| Persona | Số phiên mô phỏng | Lượt hỏi / phiên | Token vào / phiên | Token ra / phiên | Gọi model / phiên | Gọi công cụ / phiên |
|---|---:|---:|---:|---:|---:|---:|
| bo_som | 77 | 6 | 5362 | 2479 | 3.9 | 15.5 |
| hoc_giua_chung | 17 | 29 | 25715 | 11531 | 18.5 | 75.4 |
| hoc_het | 6 | 58 | 51582 | 23136 | 37.2 | 150.0 |

| Model (giá) | Chi phí / phiên | Chi phí / task thành công | Chi phí / câu hỏi đạt | Chi phí / tháng — thấp (102 người) | Chi phí / tháng — cơ sở (436 người) | Chi phí / tháng — cao (721 người) | Chi phí / người / tháng (cơ sở) |
|---|---:|---:|---:|---:|---:|---:|---:|
| claude-haiku-5-5 (vào 0.1 · ra 0.5 $/1M) | $0.0038 | $0.0038 | $0.00029 | $2.97 | $12.69 | $20.98 | $0.0291 |
| claude-sonnet-5-5 (vào 2.0 · ra 10.0 $/1M) | $0.0758 | $0.0758 | $0.0058 | $59.36 | $253.75 | $419.62 | $0.5820 |

Chi phí / task thành công = chi phí trung bình mỗi phiên ÷ tỉ lệ đạt — **không coi như đạt 100%** (ở đây tỉ lệ đạt lượt 2 đúng là 100%, xem cảnh báo mục 1).

## 3. So với impact

- Impact / người / tháng (`spec.md` §2): khoảng **41 lượt bạn học AI xen mà không được đáp** / học viên thấy lời xen / tháng (ngoại suy từ 7.911 lượt trong 21 ngày). Chưa đo được mỗi lượt đáng bao nhiêu tiền / phút.
- Chi phí / người / tháng (cơ sở, model claude-haiku-5-5): **$0.0291** · nếu dùng claude-sonnet-5-5: **$0.5820**.
- **Kết luận một dòng — đáng làm không:** chi phí model gần như không đáng kể ($12.69 / tháng cho 436 học viên với Haiku), nên câu hỏi quyết định không phải tiền mà là **học viên có đáp nhiều hơn và hiểu bài hơn không** — phải đo ở buổi dùng thử trước khi mở rộng.

## 4. *(Muốn sâu hơn, không bắt buộc)*

- Model: Sonnet đắt hơn Haiku khoảng 20 lần mỗi phiên ($0.0758 so với $0.0038); lượt 1–2 đã đạt với Haiku nên không cần model đắt hơn cho quyết định này.
- Cắt gọi model: các lượt bị chặn bằng code (rời tab, đang gõ, vừa xen < 60 s, tấn công) không tốn token — trong mô phỏng chỉ khoảng 2/3 lượt có gọi model.
- Chi phí ngoài model: hosting Vercel (gói miễn phí đủ cho buổi thử) · Vercel Blob lưu log · chưa tính giờ công người viết đoạn bài.

### Bảng độ nhạy *(ước lượng: nhân tuyến tính từ `simulate-2`, không chạy lại model)*

Mốc: Haiku, cơ sở 436 học viên, **$12.69 / tháng**, $0.0038 / task thành công. Trong mô phỏng, model được gọi ở khoảng **64%** số lượt (3.9 / 6 · 18.5 / 29 · 37.2 / 58 theo persona); phần còn lại bị chặn bằng code nên 0 token.

| Cần gạt | Đổi thế nào | Chi phí / tháng (cơ sở) | Chi phí / task thành công |
|---|---|---:|---:|
| Mốc | — | $12.69 | $0.0038 |
| Bỏ chặn bằng code, lượt nào cũng gọi model | 64% → 100% lượt (×1,56) | ~$19.8 | ~$0.0059 |
| Học viên học nhiều hơn | số lượt / phiên ×2 | ~$25.4 | ~$0.0076 |
| Giá token tăng | ×2 | ~$25.4 | ~$0.0076 |
| Tỉ lệ đạt thấp hơn | 100% (lượt 2) → 83% (lượt 1) | $12.69 | ~$0.0046 |
| Đổi model | Haiku → Sonnet 5.5 | $253.75 | $0.0758 |
| Quy mô | 436 → 721 học viên (kịch bản cao) | $20.98 | $0.0038 |

Đọc: cần gạt lớn nhất là **chọn model** (×20); các cần gạt khác chỉ đổi chi phí tối đa ×2. Prompt hiện ~1.000 token / lượt nên chưa đủ dài để prompt caching giảm đáng kể.
