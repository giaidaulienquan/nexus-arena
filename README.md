# Nexus Arena

[Website](https://giaidaulienquan.github.io/nexus-arena/) · [Quản trị](https://giaidaulienquan.github.io/nexus-arena/#/admin) · [Lịch thi đấu](https://giaidaulienquan.github.io/nexus-arena/#/lich-thi-dau)

Giải Liên Quân Mobile cộng đồng. React, TypeScript, Vite, CSS, Supabase và GitHub Pages. Không cần máy tính chạy liên tục. Website xuất bản khi chưa cấu hình Supabase sẽ hiển thị mùa khởi tạo trống và đóng đăng ký.

## Kết nối một lần

1. Mở [Supabase Dashboard](https://supabase.com/dashboard), dùng tổ chức Free và tạo dự án mới dành riêng cho giải. Nếu đã hết hạn mức miễn phí, dừng ở đó. Chọn khu vực gần người chơi, lưu mật khẩu cơ sở dữ liệu vào trình quản lý mật khẩu của bạn.
2. Mở Authentication → Users → Add user → Create new user. Dùng email của bạn và mật khẩu riêng, bật Auto Confirm nếu có. Sao chép User UID. Tắt cho phép tự tạo tài khoản mới trong Authentication → Sign In / Providers. Website không cần người chơi có tài khoản.
3. Mở SQL Editor → New query, dán toàn bộ [supabase.sql](./supabase.sql). Thay THAY_UUID_ADMIN ở cuối bằng User UID, giữ cặp dấu nháy. Run. Chỉ UID này được duyệt đơn, đọc danh sách liên hệ và lưu kết quả. Không đưa bản SQL đã thay UID lên kho công khai.
4. Trong Connect hoặc Settings → API Keys lấy Project URL và **publishable key**. Mở [biến của kho](https://github.com/giaidaulienquan/nexus-arena/settings/variables/actions) → New repository variable. Tạo `VITE_SUPABASE_URL` chứa URL dạng https://xxxxx.supabase.co và `VITE_SUPABASE_KEY` chứa khóa publishable dạng sb_publishable_… Hai giá trị này sẽ có trong trình duyệt. Tuyệt đối không dùng secret, service_role, token GitHub hay mật khẩu. Xem [tài liệu khóa Supabase](https://supabase.com/docs/guides/api/api-keys).
5. Trong [Actions](https://github.com/giaidaulienquan/nexus-arena/actions/workflows/pages.yml) chọn Run workflow trên main. Kiểm tra cả build và deploy thành công. Pages phải dùng nguồn GitHub Actions. Cách cấu hình theo [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
6. Mở [Quản trị](https://giaidaulienquan.github.io/nexus-arena/#/admin), đăng nhập bằng tài khoản tạo ở bước 2. Chọn Mùa giải, đặt giờ khai mạc và lưu lần đầu. Thử tải lại ở cửa sổ riêng tư trước khi công bố. Dùng nút Đăng xuất khi xong việc.

## Tổ chức giải

- Dùng luôn Mùa 01 hoặc tạo mùa mới. Chọn mùa ở thanh trên. Mùa mới có thể sao chép cấu hình và điều lệ, luôn bắt đầu với danh sách trống và đóng đăng ký. Chọn Đặt làm mùa mặc định để khách mới xem mùa đó.
- Chọn số đội, thể thức, BO từng giai đoạn, thời gian và khoảng cách giữa trận. Múi giờ Việt Nam. Số đội mỗi bảng bằng tổng số đội chia số bảng. Phải đủ đội mới bốc thăm. Ví dụ 8 đội, 2 bảng, 2 đi tiếp, BO3/5/7 sẽ có 12 trận bảng, 2 bán kết, 1 chung kết.
- Đọc và chỉnh lại điều lệ mẫu, cơ cấu thưởng, quy tắc cấm chọn và thông tin công khai. Trong Thương hiệu chọn logo, favicon, ảnh bìa ngang, nền, màu, khẩu hiệu và kênh liên hệ. Đề xuất ảnh bìa 2,4:1, nhân vật bên phải. Dùng PNG, JPG hoặc WebP dưới 8 MB. Có thể ẩn từng khu vực. Mục Thông báo cập nhật nội dung trang chủ.
- Trong Tổng quan mở đăng ký. Gửi đường dẫn [đăng ký](https://giaidaulienquan.github.io/nexus-arena/#/dang-ky) cho đội trưởng. 5 người chính thức, tối đa 2 dự bị. UID từ 4 đến 24 chữ số. Mỗi tên đội và UID chỉ được có một đơn đang chờ hoặc đã duyệt trong cùng mùa. Mã đơn chỉ xuất hiện sau khi lưu thành công. Số suất dựa trên số đội đã duyệt.
- Đơn đăng ký → Làm mới → kiểm tra đội hình và liên hệ → Duyệt đội hoặc Từ chối. Có thể rút đội đã duyệt trước khi công bố lịch. Đủ đội sẽ tự đóng. Có thể đóng sớm ở Tổng quan.
- Bốc thăm → Ngẫu nhiên hoặc Chia thủ công → chọn tên để đổi vị trí. Dùng Toàn màn hình để ghi hình. Xác nhận sẽ tạo lịch và khóa thể thức. Chỉ xác nhận sau khi kiểm tra đủ đội. Bảng đấu, lịch, thứ hạng và nhánh đấu sẽ hiển thị công khai.
- Lịch thi đấu → chọn trận, đổi giờ, đặt đang đấu hoặc tạm hoãn. Nhập kết quả → chọn trận, nhập số ván, chọn Đã kết thúc, xác nhận. BO3 thắng 2, BO5 thắng 3, BO7 thắng 4. Có thể cập nhật tỷ số đang đấu, MVP và ảnh công khai. Tránh đưa thông tin cá nhân vào ảnh.
- Vòng bảng tính điểm theo cấu hình. Khi bằng điểm sẽ so tiêu chí ưu tiên, tiêu chí còn lại, số ván thắng rồi thứ tự bốc thăm. Khi tất cả bảng kết thúc, ghép chéo các bảng theo cặp. Loại trực tiếp tự đưa đội thắng đi tiếp. Muốn sửa kết quả làm đổi cặp đã đấu, trước tiên đặt lại trận liên quan từ cuối nhánh, chọn Sắp diễn ra và xóa lịch sử cấm chọn trận đó.
- Cấm chọn → chọn trận và ván, nhập tướng ngăn cách bằng dấu phẩy. Lưu trước khi chuyển trận. Cảnh báo chỉ để hỗ trợ, lịch sử riêng theo trận. Tên tướng so theo chính tả, bỏ qua hoa thường và khoảng trắng thừa.
- Vinh danh tự cập nhật khi có nhà vô địch. Bổ sung MVP giải hoặc hạng ba nếu có. Thành tích các mùa được nối bằng tên đội, nên giữ tên nhất quán. Tạo ảnh PNG → chọn mẫu, tỷ lệ, trận hoặc ngày → Xem trước → Tải PNG. Danh sách dài chia nhiều ảnh.
- Sao lưu → Tải bản sao JSON trước và sau mỗi mùa. Tệp chứa cả liên hệ riêng, không chia sẻ công khai. Chưa có nút phục hồi tự động.

## Vận hành và giới hạn

Khách xem cập nhật khi chuyển trang, tải lại hoặc sau khoảng 25 giây khi mở trang. Admin dùng Làm mới để nhận đơn. Hạn chế mở nhiều tab chỉnh sửa. Nếu phiên bản xung đột hãy tải lại trước khi lưu. Dữ liệu đăng ký lưu riêng trong schema riêng, RLS và quyền hàm giới hạn truy cập. Có giới hạn tần suất theo thông tin mạng và tổng đơn chờ. Đây là chống spam cơ bản, không có CAPTCHA. [Tài liệu RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).

Dữ liệu công khai và ảnh đã nén dùng chung một tài liệu JSON cho giải cộng đồng nhỏ. Nhiều ảnh và mùa sẽ tăng dung lượng truyền. Ưu tiên logo gọn và hạn chế ảnh kết quả. Theo dõi Usage trên Supabase, không nâng gói. Dịch vụ miễn phí có hạn mức và khả năng tạm ngừng. Không có tự động mua thêm tài nguyên.

## Chạy trên máy

Dùng Node.js 24, chạy `npm ci`, `npm run dev -- --port 5178`, mở http://localhost:5178/. Nếu thiếu cấu hình, **chỉ chế độ phát triển** dùng IndexedDB trên trình duyệt và mở quản trị cục bộ để thử với thông tin thử nghiệm. Không đưa máy chủ dev ra mạng. Bản build không dùng quản trị cục bộ. Muốn chạy với Supabase đặt hai biến trên vào .env.local rồi khởi động lại.

- `npm test` kiểm tra thể thức và nghiệp vụ.
- `node tests/sql.mjs` kiểm tra SQL bằng PGlite với vai trò và auth.uid() mô phỏng.
- `node tests/browser.cjs` dùng Chrome trên máy, yêu cầu máy chủ dev không kết nối Supabase ở cổng 5178. Chỉ chạy trong môi trường thử.
- `npm run build` xuất dist. Đẩy main để chạy triển khai.
