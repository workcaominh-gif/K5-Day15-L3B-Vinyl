# Bài học mới (tóm tắt tự động 17:00)

Thả một file `.json` cùng cấu trúc với bài hiện tại vào thư mục này, rồi deploy: lần chạy 17:00 (giờ Việt Nam)
kế tiếp sẽ gửi email bản xem trước (sơ đồ + tóm tắt) của bài đó. Mỗi bài chỉ gửi một lần (theo dấu vân tay nội dung);
sửa nội dung bài thì được tính là bài mới.

Cấu trúc tối thiểu:

```json
{ "bai": "Ngày 7 · Tên bài",
  "segments": [ { "code": "d07-open", "tieu_de": "…", "noi_dung": "…", "tu_khoa": ["…"] } ] }
```

`segments` có thể là mảng (như trên) hoặc object `{ "ma_doan": {…} }` như `data/serve/segments.json`.
Ngoài ra có thể đặt biến môi trường `LESSON_URLS` (các URL https cách nhau dấu phẩy, mỗi URL trả JSON như trên).
