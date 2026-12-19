# Phát hành Bếp Mơ

[Chơi game](https://bep-mo-quan-nho.kh-ng-gian-l-1925.chatgpt.site) · [GitHub Actions](https://github.com/giahang980708/FunnyRestaurant/actions/workflows/deploy.yml) · [Commit đang chạy](https://bep-mo-quan-nho.kh-ng-gian-l-1925.chatgpt.site/__version)

Mỗi lần đẩy lên `main`, GitHub Actions kiểm tra `dist/`, mở game bằng Chrome và kiểm tra bảng nhân viên. Khi bước này thành công, job deploy dùng GitHub OIDC để gửi tệp đến dịch vụ phát hành của Bếp Mơ trên Sites. Không cần lưu khóa ở GitHub. Khi nhiều lần đẩy diễn ra liên tiếp, Actions có thể gộp hàng chờ và ưu tiên bản mới nhất.

## Cách cập nhật

1. Chỉnh game trong `dist/`. Chạy `node scripts/release.mjs` với Node.js 22 trở lên để kiểm tra gói. Giới hạn hiện tại là 100 tệp và dưới 24 MB sau khi đóng gói JSON.
2. Đẩy thay đổi lên `main` hoặc gộp pull request. Theo dõi hai job check và deploy.
3. So sánh mã tại `/__version` với commit trên GitHub. Workflow kiểm tra cả nội dung HTML gốc và mã phiên bản trong phản hồi. Hạ tầng có thể nối dữ liệu sau phần HTML.

Nếu kiểm tra hoặc tải lên thất bại trước khi chuyển phiên bản, bản cũ vẫn chạy. Nếu bước xác minh cuối báo lỗi, kiểm tra `/__version` vì bản mới có thể đã được kích hoạt. Có thể chạy lại bằng Run workflow trên main. Để khôi phục game, tạo commit mới khôi phục thư mục dist từ bản tốt rồi đẩy lên main.

## Vận hành

Dịch vụ nhận bản phát hành chạy trên Sites Worker, dùng R2 và chỉ kích hoạt gói sau khi ghi đủ tệp. Mã dịch vụ nằm trong kho Sites riêng. Giữ nguyên tên repo, nhánh và đường dẫn workflow vì chúng được dùng để kiểm tra danh tính. Đừng triển khai lại cấu hình tĩnh cũ của Sites lên cùng địa chỉ vì thao tác đó sẽ thay thế dịch vụ nhận bản phát hành. Chỉ cấp quyền ghi main cho người được tin tưởng. Các bản đã tải lên được giữ trong R2 cho đến khi dọn dẹp.

## Tài khoản và bạn bè từ v0.14

Đăng nhập bằng ChatGPT trên trang game rồi đặt tên quán. Chọn dùng quán trên máy hoặc tạo mới. Bản chơi khách được giữ riêng. Khi đang chơi, game tự đồng bộ thay đổi mỗi 15 giây. Bấm **Bạn bè → Lưu ngay** trước khi đổi máy. Nếu có xung đột, tải lại để dùng bản trên máy chủ.

Chia sẻ mã trong **Bạn bè**. Người kia nhập mã và gửi lời mời. Bấm **Làm mới → Đồng ý** để cả hai có thể ghé xem bản lưu gần nhất. Khách không thể sửa quán hoặc xem số xu.

GitHub Actions kiểm tra bằng `node tests/social.mjs` và chỉ phát hành nội dung `dist/`. Phần API trong `server/social.mjs` phản ánh logic của Worker trên Sites. Khi thay đổi API, cần cập nhật và triển khai Worker riêng, giữ nguyên xử lý OIDC, kho BUCKET và định tuyến tệp. Chỉ dùng thông tin xác thực do cổng Sites cung cấp. Khi mở file HTML cục bộ chỉ có chế độ chơi khách.

## Bếp Mơ 0.15

- Chạy `node tests/social.mjs` để kiểm tra cả mô phỏng game, lưu ca, xung đột và quyền xem quán. Chạy riêng phần game bằng `node tests/gameplay.mjs`.
- Workflow chỉ phát hành `dist/`. Chủ dịch vụ cần đồng bộ bộ lọc trong `server/social.mjs` sang Worker đang phục vụ API để giữ `shift` và `autoFeed` khi đổi thiết bị. Nên cập nhật Worker trước giao diện. Không cần chuyển đổi hàng loạt dữ liệu cũ.
- Với Worker cũ, trình duyệt lưu bản dự phòng theo tài khoản và phiên bản bản lưu. Xóa dữ liệu trình duyệt hoặc đổi thiết bị có thể mất trạng thái ca và lựa chọn tự cho ăn. Bản lưu 0.14 không có ca sẽ khởi tạo khách như trước. Chỉ bố cục mặc định cũ được dời một chậu cây để mở lối.
- Kiểm tra sau khi cập nhật Worker trên môi trường thử nghiệm bằng cách lưu lúc nhân viên đang bê món, mở lại từ trình duyệt khác và kiểm tra hàng chờ cùng tùy chọn tự cho ăn. Khi có xung đột từ hai tab, tải lại tab bị cảnh báo trước khi tiếp tục.
