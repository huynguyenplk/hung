# Doanh số TDV Sanofrance

Website theo dõi doanh số trình dược viên đội Tây Nguyên: doanh số theo ngày, tuần, tháng; biểu đồ tuần; tỉ lệ hoàn thành theo địa bàn; so sánh tháng; nhập doanh số theo huyện; đăng nhập phân quyền TDV / quản trị; dữ liệu online, tự đồng bộ giữa các máy.

- `index.html`, `config.js`: giao diện.
- `api/rpc.js`, `lib/seed.js`: máy chủ dữ liệu (Vercel Function + PostgreSQL qua `DATABASE_URL`).
- `HUONG_DAN_CAI_DAT.md`: hướng dẫn đưa lên Vercel, tạo cơ sở dữ liệu, gắn tên miền.
- `tests/`: kiểm thử tự động (chạy thử: `DATABASE_URL=postgres://... node tests/dev-server.js`).
