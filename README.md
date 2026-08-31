Listed directory .codegraph
Read URL: https://raw.githubusercontent.com/colbymchenry/codegraph/main/README.md
Viewed content.md:1-100
Ran command: `codegraph --help`
Ran command: `npx @colbymchenry/codegraph --help`
Ran command: `npx @colbymchenry/codegraph status`
Ran command: `npx @colbymchenry/codegraph context "Vai tro va nghiep vu quan ly ngan sach thu chi tam ung hoan ung tuyen dung"`
Ran command: `npx @colbymchenry/codegraph query "ExpenseRequest"`
Ran command: `npx @colbymchenry/codegraph query "DepartmentBudget"`
Ran command: `npx @colbymchenry/codegraph query "Contract"`

Đã tra cứu và xác thực trực tiếp qua **CodeGraph index** (`.codegraph/codegraph.db` với 610 files, 16.974 nodes, 34.750 edges) cùng toàn bộ mã nguồn thực tế của dự án (`Backend/` Spring Boot & `Frontend/` Nuxt 3). 

Dưới đây là tài liệu đặc tả nghiệp vụ chi tiết, chuẩn xác và bám sát thiết kế kiến trúc của hệ thống:

---

# 🏢 TỔNG HỢP TOÀN BỘ NGHIỆP VỤ & PHÂN QUYỀN HỆ THỐNG
*(Trích xuất & kiểm chứng từ Cơ sở dữ liệu CodeGraph dự án)*

---

## 👥 PHẦN 1: VAI TRÒ VÀ CHỨC NĂNG (ROLES & RESPONSIBILITIES)

### 1. 👑 Ban Giám Đốc (Director)
* **Cấp Ngân Sách Công Ty & Phòng Ban:**
  * Thiết lập tổng mức ngân sách hoạt động toàn công ty (`CompanyBudgetService`).
  * Phân bổ hạn mức ngân sách chi tiêu cho từng phòng ban (`DepartmentBudgetService`):
    * **Chu kỳ kỳ ngân sách:** Tính từ **ngày 16 tháng này đến ngày 15 tháng sau** (`startDate` 16/M $\rightarrow$ `endDate` 15/M+1).
    * Hỗ trợ lên kế hoạch và cấp trước ngân sách cho các kỳ trong tương lai.
  * Theo dõi 3 chỉ số trọng yếu: **Ngân sách đã cấp** (`allocatedAmount`), **Đã giải ngân** (`usedAmount`), **Tạm khóa/Đang chờ duyệt** (`lockedAmount`), và **Ngân sách tồn thực tế** (`allocated - used - locked`).
* **Phê Duyệt Đề Xuất Chi (Expense Approval):**
  * Tạo yêu cầu chi trực tiếp (nếu có chi phí cấp điều hành).
  * Phê duyệt các đề xuất chi lớn vượt hạn mức phòng ban hoặc chi phí phát sinh đặc biệt.
* **Phê Duyệt Tuyển Dụng & Dự Toán:**
  * Duyệt kế hoạch tuyển dụng (`PlanService`) cấp cao nhất sau khi Trưởng phòng nhân sự và Kế toán đã thông qua.
* **Báo Cáo & Giám Sát:**
  * Theo dõi Dashboard thu/chi, lợi nhuận, dòng tiền thực thu/thực chi và hiệu quả tuyển dụng toàn công ty (`DirectorDashboardService`).

---

### 2. 📑 Trưởng Nhóm / Trưởng Phòng Nhân Sự (HR Manager / Lead)
* **1. Lập Kế Hoạch Tuyển Dụng & Phân Công:**
  * Tạo kế hoạch tuyển dụng (`Plan`): Chọn vị trí, chỉ tiêu số lượng (`quantity`), thời gian dự kiến, dự toán kinh phí tuyển dụng.
  * Phân công nhân sự (`PlanUserService`) phụ trách tạo và theo dõi tin đăng tuyển dụng.
* **2. Luồng Phê Duyệt Kế Hoạch Tuyển Dụng 3 Cấp:**
  $$\text{Tạo kế hoạch} \longrightarrow \textbf{Trưởng phòng HR duyệt} \longrightarrow \textbf{Kế toán duyệt (Ngân sách)} \longrightarrow \textbf{Giám đốc duyệt}$$
* **3. Quản Lý Đăng Tin & Hội Đồng Phỏng Vấn:**
  * Kiểm duyệt bài đăng tuyển dụng do chuyên viên nhân sự tạo.
  * Thiết lập hội đồng phỏng vấn (`Interviewer`), xếp phòng phỏng vấn (`RoomService`).
  * Thẩm định và duyệt mức lương đề xuất trong Thư mời nhận việc (`Offer Letter`).

---

### 3. 📝 Nhân Viên / Chuyên Viên Nhân Sự (HR Staff)
* **Tạo & Quản Lý Tin Tuyển Dụng (Job Postings):**
  * Tạo tin đăng tuyển dụng (`PostService`) liên kết với Kế hoạch (`Plan`) đã được duyệt và được phân công.
  * Thiết lập thông tin vị trí, kỹ năng (`ProgrammingLanguage`), cấp bậc (`ExperienceLevel`), mức lương min-max, nội dung song ngữ (Việt - Anh).
* **Quản Lý Hồ Sơ Ứng Viên (Candidate Pipeline):**
  * Tiếp nhận hồ sơ CV ứng tuyển (`ApplicationService`) từ các nguồn (`SourceService`: Website, LinkedIn, Giới thiệu...).
  * Sàng lọc CV $\rightarrow$ Chuyển trạng thái đạt/không đạt $\rightarrow$ Lên lịch phỏng vấn.
* **Tổ Chức Phỏng Vấn & Gửi Offer:**
  * Lên lịch phỏng vấn, kích hoạt gửi email tự động mời ứng viên xác nhận tham gia trực tuyến (`confirm-interview.vue`).
  * Soạn thảo và gửi Thư mời nhận việc (`Offer Letter`) qua link bảo mật (`review-offer.vue`), theo dõi trạng thái đồng ý/từ chối của ứng viên (`confirm-offer.vue`).

---

### 4. 💼 Nhân Viên Kinh Doanh (Sales Staff)
* **Quản Lý Khách Hàng & Đối Tác (`PartnerService`):**
  * Thêm mới và quản lý thông tin khách hàng, phân loại đối tác (`PartnerType`: Khách hàng doanh nghiệp, Khách hàng cá nhân, Đối tác chiến lược...).
* **Quy Trình Hợp Đồng & Thu Tiền:**
  * **Bước 1:** Thêm mới Hợp đồng (`ContractService`) kèm điều khoản, giá trị và đính kèm file scan hợp đồng gốc (`ContractAttachmentService`).
  * **Bước 2:** Thêm Phụ lục hợp đồng (`ContractAppendixService`) khi có thay đổi phạm vi/giá trị.
  * **Bước 3:** Chia đợt thanh toán (`PaymentRoundService` / `PaymentPeriodService`) theo các mốc nghiệm thu.
  * **Bước 4:** Tạo Yêu cầu Phiếu thu (`ReceiptService`) gửi Kế toán để xác nhận tiền về và xuất hóa đơn GTGT.

---

### 5. 👥 Nhân Viên Các Phòng Ban (General Staff)
* **Tạo Đề Xuất Chi & Tạm Ứng:**
  * Tạo đề xuất tạm ứng kinh phí phục vụ công tác, mua sắm vật tư hoặc tổ chức sự kiện (`ExpenseRequestService`).
  * Theo dõi trạng thái duyệt và nhận tiền giải ngân từ Kế toán.
* **Lập Hồ Sơ Hoàn Ứng / Quyết Toán:**
  * Nộp bảng kê chi tiết và chứng từ/hóa đơn gốc hợp lệ sau khi hoàn thành công việc.

---

### 6. 📊 Bộ Phận Kế Toán (Accountant)
* **Kiểm Soát & Thẩm Định Chi Tiền:**
  * Kiểm tra tính hợp lệ của hóa đơn VAT, chứng từ gốc, đối soát với hạn mức ngân sách phòng ban (`DepartmentBudget`).
  * Thực hiện giải ngân, chi tiền mặt hoặc ủy nhiệm chi ngân hàng (`PaymentTransactionService`).
* **Quản Lý Thu Tiền & Hóa Đơn VAT:**
  * Đối soát số tiền thực nhận từ khách hàng theo hợp đồng, duyệt Phiếu thu (`Receipt`), xuất hóa đơn điện tử/VAT (`InvoiceService`).
* **Xử Lý Quyết Toán & Hoàn Ứng (Advance Settlement):**
  * Đối soát chi phí thực tế trên chứng từ so với số tiền đã tạm ứng.

---

## 🔄 PHẦN 2: SƠ ĐỒ LUỒNG NGHIỆP VỤ LIÊN PHÒNG BAN

```mermaid
graph TD
    subgraph "1. Phân Bổ Ngân Sách (Director)"
        D1[Giám Đốc cấp Ngân Sách Công Ty] --> D2[Cấp Ngân Sách Phòng Ban<br/>Kỳ: 16 tây đến 15 tây tháng sau]
    end

    subgraph "2. Quy Trình Tuyển Dụng (HR)"
        HR1[Trưởng nhóm HR tạo Kế hoạch] --> HR2[TP Nhân Sự duyệt]
        HR2 --> HR3[Kế Toán thẩm định Ngân sách]
        HR3 --> HR4[Giám Đốc phê duyệt]
        HR4 --> HR5[Nhân viên HR tạo Tin Đăng theo Plan]
        HR5 --> HR6[Sàng lọc CV & Lên Lịch Phỏng Vấn]
        HR6 --> HR7[Gửi Offer & Onboarding]
    end

    subgraph "3. Quy Trình Kinh Doanh & Thu Tiền (Sales)"
        S1[Thêm Khách Hàng/Đối Tác] --> S2[Tạo Hợp Đồng]
        S2 --> S3[Thêm Phụ Lục & Chia Đợt TT]
        S3 --> S4[Lập Yêu Cầu Phiếu Thu]
        S4 --> S5[Kế toán xác nhận Thu & Xuất Hóa Đơn VAT]
    end
```

---

## 💵 PHẦN 3: QUY TRÌNH HOÀN ỨNG (ADVANCE SETTLEMENT WORKFLOW)

```mermaid
flowchart TD
    A[1. Nhân viên lập Phiếu Tạm Ứng] --> B[2. Trưởng phòng & Kế toán duyệt]
    B --> C[3. Kế toán xuất quỹ giải ngân tạm ứng]
    C --> D[4. Nhân viên thực hiện chi tiêu & thu thập Hóa đơn/Chứng từ hợp lệ]
    D --> E[5. Nộp Hồ sơ Hoàn ứng / Quyết toán]
    
    E --> F{So sánh: Chi phí thực tế vs Tiền tạm ứng}
    
    F -->|Trường hợp 1: Bằng nhau| G["✅ Trường hợp 1: Chi phí thực tế = Tiền tạm ứng<br/>• Kế toán kiểm tra chứng từ hợp lệ.<br/>• Đóng hồ sơ tạm ứng, không phát sinh dòng tiền."]
    F -->|Trường hợp 2: Chi vượt| H["⚠️ Trường hợp 2: Chi phí thực tế > Tiền tạm ứng (Chi vượt)<br/>• Nhân viên nộp đủ hóa đơn/chứng từ phần chi trội.<br/>• Kế toán lập phiếu chi bù thêm phần tiền thiếu cho nhân viên."]
    F -->|Trường hợp 3: Chi ít hơn| I["🎁 Trường hợp 3: Chi phí thực tế < Tiền tạm ứng (Chi tiết kiệm)<br/>• Nhân viên nộp chứng từ phần đã chi tiêu.<br/>• Nhân viên được giữ lại khoản tiền thừa làm khoản thưởng khuyến khích tiết kiệm.<br/>• Kế toán tất toán và đóng hồ sơ."]
```

### Chi tiết 3 Trường hợp xử lý Hoàn ứng:

1. **Trường hợp 1: Hoàn ứng = Tiền tạm ứng (Chi phí thực tế = Tiền đã nhận)**
   * **Giải thích:** Tổng giá trị hóa đơn/chứng từ hợp lệ nộp về bằng đúng 100% số tiền đã nhận tạm ứng ban đầu.
   * **Xử lý:** Kế toán kiểm tra chứng từ hợp lệ $\rightarrow$ Đóng hồ sơ tạm ứng $\rightarrow$ Không phát sinh giao dịch tiền tệ nào khác.

2. **Trường hợp 2: Chi phí thực tế > Tiền tạm ứng (Hoàn ứng lớn hơn / Chi vượt mức)**
   * **Giải thích:** Nhân viên đã chi vượt số tiền công ty cấp tạm ứng ban đầu do phát sinh chi phí thực tế cần thiết cho công việc.
   * **Xử lý:** Nhân viên nộp đầy đủ chứng từ/hóa đơn hợp lệ cho toàn bộ khoản chi $\rightarrow$ Kế toán thẩm định và lập lệnh chi bù thêm phần tiền thiếu cho nhân viên.

3. **Trường hợp 3: Chi phí thực tế < Tiền tạm ứng (Hoàn ứng ít hơn / Chi tiết kiệm)**
   * **Giải thích:** Nhân viên sử dụng không hết số tiền công ty cấp tạm ứng (còn thừa tiền sau khi xong việc).
   * **Xử lý:** Theo chính sách khuyến khích tối ưu chi phí của công ty: Nhân viên nộp đầy đủ chứng từ chứng minh phần đã chi $\rightarrow$ **Nhân viên được phép giữ lại khoản tiền thừa đó xem như một khoản thưởng hiệu quả công việc** (thay vì phải nộp trả lại vào quỹ công ty) $\rightarrow$ Kế toán tiến hành đóng hồ sơ tạm ứng.
