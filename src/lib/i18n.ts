import type {
  ApprovalStepStatus,
  LeaveType,
  RequestStatus,
} from "@prisma/client";

export type Locale = "vi" | "en";
export type ThemeMode = "light" | "dark";

export const THEME_COOKIE_NAME = "qtc_theme";
export const LANG_COOKIE_NAME = "qtc_lang";

export interface Messages {
  brandSubtitle: string;
  nav: {
    approvals: string;
    monitor: string;
    organization: string;
    workflows: string;
    adminApprovals: string;
    myAdminProposals: string;
    adminSection: string;
    myRequests: string;
    newRequest: string;
    roleLabel: string;
    signOut: string;
    signingOut: string;
  };
  workflows: {
    title: string;
    builderHeading: string;
    loadActive: string;
    workflowName: string;
    workflowDesc: string;
    stepsHeading: string;
    addStep: string;
    stepName: string;
    stepNamePlaceholder: string;
    approverRole: string;
    scope: string;
    scopeSameDept: string;
    scopeCompanyWide: string;
    noActiveUsersWarning: string;
    levelOrderWarning: string;
    versionRuleNotice: string;
    flowPreview: string;
    publishButton: string;
    proposePublishButton: string;
    publishing: string;
    historyHeading: string;
    activeBadge: string;
    inactiveBadge: string;
    requestCount: string;
    useAsDraft: string;
    activateButton: string;
    proposeActivateButton: string;
    moveUp: string;
    moveDown: string;
    removeStep: string;
    finalStepTag: string;
  };
  organization: {
    title: string;
    tabs: {
      users: string;
      departments: string;
      roles: string;
    };
    users: {
      addHeading: string;
      employeeCode: string;
      fullName: string;
      email: string;
      password: string;
      department: string;
      role: string;
      createButton: string;
      saveChanges: string;
      active: string;
      inactive: string;
      lock: string;
      unlock: string;
      selfTag: string;
      resetPassword: string;
      newPasswordPlaceholder: string;
      confirmReset: string;
      cancelReset: string;
      coreGroupHeading: string;
      regularGroupHeading: string;
      phone: string;
      gender: string;
      genderOptions: {
        MALE: string;
        FEMALE: string;
      };
      dateOfBirth: string;
      placeOfBirth: string;
      hometown: string;
      residenceAddress: string;
      personalSection: string;
      orgSection: string;
      editProfile: string;
      viewProfile: string;
      proposeChanges: string;
      proposeCreate: string;
      notProvided: string;
    };
    departments: {
      addHeading: string;
      code: string;
      name: string;
      parent: string;
      noParent: string;
      memberCount: string;
      createButton: string;
      saveButton: string;
    };
    roles: {
      addHeading: string;
      code: string;
      name: string;
      level: string;
      description: string;
      memberCount: string;
      createButton: string;
      saveButton: string;
      systemTag: string;
      lockedTag: string;
      adminOnlyTag: string;
      coreGroupHeading: string;
      regularGroupHeading: string;
    };
    saving: string;
  };
  adminApprovals: {
    adminTitle: string;
    directorTitle: string;
    proposalModeBanner: string;
    empty: string;
    notePlaceholder: string;
    rejectPlaceholder: string;
    approveButton: string;
    rejectButton: string;
    confirmReject: string;
    reviewedBy: string;
    filters: {
      ALL: string;
      PENDING: string;
      APPROVED: string;
      REJECTED: string;
    };
    statuses: {
      PENDING: string;
      APPROVED: string;
      REJECTED: string;
    };
  };
  password: {
    openButton: string;
    modalTitle: string;
    currentLabel: string;
    newLabel: string;
    confirmLabel: string;
    submitButton: string;
    closeButton: string;
    mismatchError: string;
  };
  myProfile: {
    openButton: string;
    modalTitle: string;
    addAvatar: string;
    changeAvatar: string;
    avatarPendingTag: string;
    cancelAvatar: string;
    editToggle: string;
    cancelEdit: string;
    submitProposal: string;
    saveDirect: string;
    submitAvatarOnly: string;
    approvalNotice: string;
    bodReadOnlyNotice: string;
    avatarError: string;
  };
  monitor: {
    title: string;
    allDepartments: string;
    empty: string;
    currentlyAt: string;
    recent30Days: string;
    allTime: string;
    archivedNotice: (count: number) => string;
    calendarHeading: string;
    calendarPersonalHeading: string;
    calendarEmptyMonth: string;
    leaveHistoryTab: string;
    approvedDaysThisYear: string;
    noApprovedLeaves: string;
    stats: {
      total: string;
      pending: string;
      approved: string;
      rejected: string;
    };
  };
  login: {
    title: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    submit: string;
    submitting: string;
    demoAccountsTitle: string;
  };
  requests: {
    title: string;
    newButton: string;
    emptyTitle: string;
    emptyFilter: string;
    daysUnit: string;
    filters: {
      ALL: string;
      PENDING: string;
      APPROVED: string;
      REJECTED: string;
      CANCELLED: string;
    };
  };
  newRequest: {
    title: string;
    leaveTypeHeading: string;
    dateHeading: string;
    fromDate: string;
    toDate: string;
    reasonHeading: string;
    reasonPlaceholder: string;
    templatePrefix: string;
    cancel: string;
    submit: string;
    submitting: string;
    workingDaysLabel: string;
    requesterLabel: string;
    employeeCodeLabel: string;
    departmentLabel: string;
    scheduleLabel: string;
    notSelected: string;
    flowLabel: string;
    leaveSubtitles: Record<LeaveType, string>;
    templates: string[];
  };
  detail: {
    backToRequests: string;
    backToApprovals: string;
    daysLabel: string;
    requesterLabel: string;
    submittedAtLabel: string;
    reasonLabel: string;
    decisionHeading: string;
    overrideHeading: string;
    overrideBadge: string;
    overrideSkipNotice: string;
    overrideReasonLabel: string;
    overrideReasonPlaceholder: string;
    overrideApproveButton: string;
    overrideRejectButton: string;
    timelineHeading: string;
    workflowVersionLabel: string;
    stepPrefix: string;
    assigneePrefix: string;
    cancelButton: string;
    editButton: string;
    editModalTitle: string;
    saveEditButton: string;
    resubmitButton: string;
    confirmCancelPrompt: string;
    keepButton: string;
    confirmCancelButton: string;
    notFoundTitle: string;
    notFoundBack: string;
  };
  approvals: {
    title: string;
    pendingTab: string;
    overrideTab: string;
    historyTab: string;
    emptyPending: string;
    emptyOverride: string;
    emptyHistory: string;
    detailLink: string;
    overrideActionLink: string;
    stalledAtPrefix: string;
    approvePlaceholder: string;
    approveButton: string;
    rejectButton: string;
    processing: string;
    rejectReasonLabel: string;
    rejectReasonPlaceholder: string;
    back: string;
    confirmReject: string;
    sending: string;
    youApproved: string;
    youRejected: string;
    atTime: string;
  };
  calendar: {
    weekdays: string[];
    monthLabel: (month1Based: number, year: number) => string;
    today: string;
  };
  leaveTypes: Record<LeaveType, string>;
  requestStatuses: Record<RequestStatus, string>;
  stepStatuses: Record<ApprovalStepStatus, string>;
}

const VI_MESSAGES: Messages = {
  brandSubtitle: "Cổng nội bộ",
  nav: {
    approvals: "Cần phê duyệt",
    monitor: "Giám sát công ty",
    organization: "Tổ chức & Nhân sự",
    workflows: "Quy trình duyệt",
    adminApprovals: "Duyệt thay đổi",
    myAdminProposals: "Đề xuất đã gửi",
    adminSection: "Quản trị hệ thống",
    myRequests: "Đơn của tôi",
    newRequest: "Tạo đơn mới",
    roleLabel: "Chức vụ",
    signOut: "Đăng xuất",
    signingOut: "Đang đăng xuất...",
  },
  workflows: {
    title: "Quy trình phê duyệt",
    builderHeading: "Thiết kế phiên bản mới",
    loadActive: "Nạp lại từ bản đang chạy",
    workflowName: "Tên quy trình",
    workflowDesc: "Mô tả ngắn",
    stepsHeading: "Chuỗi bước phê duyệt",
    addStep: "Thêm bước",
    stepName: "Tên bước",
    stepNamePlaceholder: "VD: Trưởng phòng phê duyệt",
    approverRole: "Chức vụ duyệt",
    scope: "Phạm vi duyệt",
    scopeSameDept: "Cùng phòng ban",
    scopeCompanyWide: "Toàn công ty",
    noActiveUsersWarning: "Chưa có nhân sự đang hoạt động ở chức vụ này",
    levelOrderWarning: "Lưu ý: Cấp bậc (Level) của các bước không tăng dần — tính năng duyệt vượt quyền có thể hoạt động khác dự kiến.",
    versionRuleNotice: "Quy tắc áp dụng: Phiên bản mới chỉ áp dụng cho các đơn nộp sau thời điểm phát hành; các đơn cũ và đang chờ duyệt vẫn giữ nguyên phiên bản tại thời điểm nộp.",
    flowPreview: "Luồng dự kiến",
    publishButton: "Phát hành phiên bản",
    proposePublishButton: "Gửi đề xuất phát hành",
    publishing: "Đang xử lý...",
    historyHeading: "Lịch sử phiên bản",
    activeBadge: "Đang kích hoạt",
    inactiveBadge: "Lưu trữ",
    requestCount: "đơn đã gắn",
    useAsDraft: "Nạp vào trình thiết kế",
    activateButton: "Kích hoạt lại",
    proposeActivateButton: "Đề xuất kích hoạt lại",
    moveUp: "Đưa lên",
    moveDown: "Đưa xuống",
    removeStep: "Xóa bước",
    finalStepTag: "Bước chốt cuối",
  },
  organization: {
    title: "Tổ chức & Nhân sự",
    tabs: {
      users: "Nhân sự",
      departments: "Phòng ban",
      roles: "Chức vụ",
    },
    users: {
      addHeading: "Thêm nhân sự mới",
      employeeCode: "Mã nhân viên",
      fullName: "Họ và tên",
      email: "Email công ty",
      password: "Mật khẩu ban đầu",
      department: "Phòng ban",
      role: "Chức vụ",
      createButton: "Tạo tài khoản",
      saveChanges: "Lưu thay đổi",
      active: "Đang hoạt động",
      inactive: "Đã khóa",
      lock: "Khóa",
      unlock: "Mở khóa",
      selfTag: "Bạn",
      resetPassword: "Đặt lại MK",
      newPasswordPlaceholder: "Nhập mật khẩu mới (tối thiểu 6 ký tự)...",
      confirmReset: "Cập nhật MK",
      cancelReset: "Hủy",
      coreGroupHeading: "Quản trị & Lãnh đạo cấp cao (Cố định vai trò)",
      regularGroupHeading: "Nhân sự & Quản lý cấp phòng ban",
      phone: "Số điện thoại",
      gender: "Giới tính",
      genderOptions: {
        MALE: "Nam",
        FEMALE: "Nữ",
      },
      dateOfBirth: "Ngày tháng năm sinh",
      placeOfBirth: "Nơi sinh",
      hometown: "Quê quán",
      residenceAddress: "Nơi cư trú",
      personalSection: "Thông tin cá nhân",
      orgSection: "Cơ cấu & Tài khoản",
      editProfile: "Hồ sơ & Sửa",
      viewProfile: "Xem hồ sơ",
      proposeChanges: "Gửi đề xuất lưu",
      proposeCreate: "Gửi đề xuất tạo",
      notProvided: "Chưa cập nhật",
    },
    departments: {
      addHeading: "Thêm phòng ban mới",
      code: "Mã phòng (VD: MKT)",
      name: "Tên phòng ban",
      parent: "Trực thuộc phòng ban",
      noParent: "Cấp cao nhất (không có phòng cha)",
      memberCount: "nhân sự",
      createButton: "Tạo phòng ban",
      saveButton: "Lưu",
    },
    roles: {
      addHeading: "Thêm chức vụ mới",
      code: "Mã chức vụ (VD: TK)",
      name: "Tên chức vụ",
      level: "Cấp bậc (1–99)",
      description: "Mô tả ngắn",
      memberCount: "nhân sự",
      createButton: "Tạo chức vụ",
      saveButton: "Lưu",
      systemTag: "Hệ thống",
      lockedTag: "Cố định",
      adminOnlyTag: "Chỉ Admin",
      coreGroupHeading: "Chức vụ trọng yếu (Khóa cố định)",
      regularGroupHeading: "Chức vụ vận hành & tùy chỉnh",
    },
    saving: "Đang lưu...",
  },
  adminApprovals: {
    adminTitle: "Duyệt đề xuất thay đổi",
    directorTitle: "Đề xuất thay đổi đã gửi",
    proposalModeBanner:
      "Chế độ đề xuất: Mọi thay đổi của bạn sẽ được gửi tới Quản trị hệ thống (ADMIN) phê duyệt trước khi áp dụng.",
    empty: "Chưa có đề xuất thay đổi nào.",
    notePlaceholder: "Ghi chú phê duyệt (không bắt buộc)...",
    rejectPlaceholder: "Nhập lý do từ chối (tối thiểu 3 ký tự)...",
    approveButton: "Phê duyệt & Áp dụng",
    rejectButton: "Từ chối",
    confirmReject: "Xác nhận từ chối",
    reviewedBy: "Xử lý bởi",
    filters: {
      ALL: "Tất cả",
      PENDING: "Chờ duyệt",
      APPROVED: "Đã áp dụng",
      REJECTED: "Từ chối",
    },
    statuses: {
      PENDING: "Chờ Admin duyệt",
      APPROVED: "Đã áp dụng",
      REJECTED: "Bị từ chối",
    },
  },
  password: {
    openButton: "Đổi mật khẩu",
    modalTitle: "Đổi mật khẩu tài khoản",
    currentLabel: "Mật khẩu hiện tại",
    newLabel: "Mật khẩu mới (tối thiểu 6 ký tự)",
    confirmLabel: "Nhập lại mật khẩu mới",
    submitButton: "Cập nhật mật khẩu",
    closeButton: "Đóng",
    mismatchError: "Mật khẩu nhập lại không khớp.",
  },
  myProfile: {
    openButton: "Thông tin cá nhân",
    modalTitle: "Hồ sơ cá nhân",
    addAvatar: "Thêm ảnh đại diện",
    changeAvatar: "Đổi ảnh đại diện",
    avatarPendingTag: "Ảnh mới · chờ duyệt",
    cancelAvatar: "Bỏ chọn ảnh",
    editToggle: "Chỉnh sửa thông tin",
    cancelEdit: "Hủy sửa",
    submitProposal: "Gửi Admin xét duyệt",
    saveDirect: "Lưu hồ sơ",
    submitAvatarOnly: "Gửi Admin duyệt ảnh đại diện",
    approvalNotice:
      "Thay đổi thông tin cá nhân và ảnh đại diện sẽ được gửi tới Quản trị hệ thống (ADMIN) xét duyệt trước khi hiển thị đồng bộ.",
    bodReadOnlyNotice:
      "Thông tin cá nhân của Ban Giám đốc do Quản trị hệ thống (ADMIN) quản lý. Bạn vẫn có thể gửi đề xuất thay đổi ảnh đại diện.",
    avatarError: "Không thể đọc tệp ảnh. Vui lòng chọn ảnh JPG, PNG hoặc WebP.",
  },
  monitor: {
    title: "Giám sát toàn công ty",
    allDepartments: "Tất cả phòng ban",
    empty: "Chưa có đơn nghỉ phép nào phù hợp bộ lọc.",
    currentlyAt: "Đang ở:",
    recent30Days: "30 ngày gần nhất",
    allTime: "Tất cả thời gian",
    archivedNotice: (count) => `${count} đơn cũ hơn 30 ngày đang lưu ở Lịch bên dưới`,
    calendarHeading: "Lịch nghỉ phép toàn công ty",
    calendarPersonalHeading: "Lịch nghỉ phép của tôi",
    calendarEmptyMonth: "Không có lịch nghỉ nào trong tháng này.",
    leaveHistoryTab: "Lịch sử nghỉ",
    approvedDaysThisYear: "Đã nghỉ năm nay",
    noApprovedLeaves: "Chưa có đợt nghỉ phép nào được phê duyệt.",
    stats: {
      total: "Tổng số đơn",
      pending: "Đang chờ duyệt",
      approved: "Đã phê duyệt",
      rejected: "Từ chối / Hủy",
    },
  },
  login: {
    title: "Đăng nhập",
    emailLabel: "Email công ty",
    emailPlaceholder: "ten.nv@congty.local",
    passwordLabel: "Mật khẩu",
    passwordPlaceholder: "Nhập mật khẩu...",
    submit: "Đăng nhập",
    submitting: "Đang xác thực...",
    demoAccountsTitle: "Tài khoản thử nghiệm",
  },
  requests: {
    title: "Đơn nghỉ phép",
    newButton: "Tạo đơn mới",
    emptyTitle: "Chưa có đơn nghỉ phép nào",
    emptyFilter: "Không có đơn nào trong mục này.",
    daysUnit: "ngày",
    filters: {
      ALL: "Tất cả",
      PENDING: "Chờ duyệt",
      APPROVED: "Đã duyệt",
      REJECTED: "Từ chối",
      CANCELLED: "Đã hủy",
    },
  },
  newRequest: {
    title: "Tạo đơn nghỉ phép",
    leaveTypeHeading: "Hình thức nghỉ phép",
    dateHeading: "Thời gian nghỉ",
    fromDate: "Từ ngày",
    toDate: "Đến hết ngày",
    reasonHeading: "Lý do & bàn giao công việc",
    reasonPlaceholder: "Nhập lý do xin nghỉ và người nhận bàn giao công việc...",
    templatePrefix: "+ Mẫu",
    cancel: "Hủy bỏ",
    submit: "Gửi đơn nghỉ phép",
    submitting: "Đang gửi đơn...",
    workingDaysLabel: "Ngày làm việc (trừ T7, CN)",
    requesterLabel: "Người nộp đơn",
    employeeCodeLabel: "Mã nhân viên",
    departmentLabel: "Phòng ban",
    scheduleLabel: "Lịch nghỉ",
    notSelected: "Chưa chọn",
    flowLabel: "Luồng nhận đơn",
    leaveSubtitles: {
      ANNUAL: "Trừ vào quỹ phép năm",
      PERSONAL: "Giải quyết việc cá nhân",
      SICK: "Khám & điều trị sức khỏe",
      UNPAID: "Tạm ngưng tính ngày công",
    },
    templates: [
      "Giải quyết công việc gia đình, đã bàn giao đầu việc cho team.",
      "Đi khám sức khỏe định kỳ, sẽ phản hồi tin nhắn gấp khi cần.",
      "Nghỉ phép cá nhân theo kế hoạch đã báo trước với nhóm.",
    ],
  },
  detail: {
    backToRequests: "Đơn nghỉ phép",
    backToApprovals: "Cần phê duyệt",
    daysLabel: "Số ngày nghỉ",
    requesterLabel: "Người nộp đơn",
    submittedAtLabel: "Thời gian gửi",
    reasonLabel: "Lý do xin nghỉ",
    decisionHeading: "Xử lý phê duyệt",
    overrideHeading: "Xử lý vượt quyền (Cấp trên)",
    overrideBadge: "Vượt quyền",
    overrideSkipNotice: "Các bước cấp dưới sẽ được đánh dấu bỏ qua (ghi nhận kiểm toán):",
    overrideReasonLabel: "Lý do vượt quyền (bắt buộc)",
    overrideReasonPlaceholder: "VD: Trưởng nhóm đang đi công tác, cần xử lý gấp...",
    overrideApproveButton: "Phê duyệt vượt quyền",
    overrideRejectButton: "Từ chối vượt quyền",
    timelineHeading: "Tiến trình phê duyệt",
    workflowVersionLabel: "Quy trình",
    stepPrefix: "Bước",
    assigneePrefix: "Phụ trách:",
    cancelButton: "Hủy đơn",
    editButton: "Chỉnh sửa đơn",
    editModalTitle: "Chỉnh sửa đơn nghỉ phép",
    saveEditButton: "Lưu thay đổi",
    resubmitButton: "Dùng mẫu này nộp lại",
    confirmCancelPrompt: "Xác nhận hủy đơn này?",
    keepButton: "Không",
    confirmCancelButton: "Đồng ý hủy",
    notFoundTitle: "Không tìm thấy đơn nghỉ phép",
    notFoundBack: "Quay lại",
  },
  approvals: {
    title: "Cần phê duyệt",
    pendingTab: "Chờ tôi duyệt",
    overrideTab: "Có thể duyệt vượt quyền",
    historyTab: "Đã xử lý",
    emptyPending: "Không có đơn nào chờ bạn duyệt",
    emptyOverride: "Không có đơn cấp dưới nào cần duyệt vượt quyền",
    emptyHistory: "Chưa có lịch sử xử lý nào",
    detailLink: "Chi tiết",
    overrideActionLink: "Mở xử lý vượt quyền",
    stalledAtPrefix: "Đang dừng ở:",
    approvePlaceholder: "Ghi chú phê duyệt (không bắt buộc)...",
    approveButton: "Phê duyệt",
    rejectButton: "Từ chối",
    processing: "Đang xử lý...",
    rejectReasonLabel: "Lý do từ chối",
    rejectReasonPlaceholder: "Nhập lý do từ chối đơn (tối thiểu 3 ký tự)...",
    back: "Quay lại",
    confirmReject: "Xác nhận từ chối",
    sending: "Đang gửi...",
    youApproved: "Bạn đã phê duyệt",
    youRejected: "Bạn đã từ chối",
    atTime: "lúc",
  },
  calendar: {
    weekdays: ["T2", "T3", "T4", "T5", "T6", "T7", "CN"],
    monthLabel: (m, y) => `Tháng ${m}, ${y}`,
    today: "Hôm nay",
  },
  leaveTypes: {
    ANNUAL: "Nghỉ phép năm",
    SICK: "Nghỉ ốm",
    PERSONAL: "Nghỉ việc riêng",
    UNPAID: "Nghỉ không lương",
  },
  requestStatuses: {
    PENDING: "Đang chờ duyệt",
    APPROVED: "Đã phê duyệt",
    REJECTED: "Từ chối",
    CANCELLED: "Đã hủy",
  },
  stepStatuses: {
    APPROVED: "Đã duyệt",
    CURRENT: "Đang chờ",
    WAITING: "Chờ lượt",
    REJECTED: "Từ chối",
    SKIPPED: "Bỏ qua",
  },
};

const EN_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const EN_MESSAGES: Messages = {
  brandSubtitle: "Internal Portal",
  nav: {
    approvals: "Approvals",
    monitor: "Company Monitor",
    organization: "Organization",
    workflows: "Workflows",
    adminApprovals: "Change Approvals",
    myAdminProposals: "My Proposals",
    adminSection: "Administration",
    myRequests: "My Requests",
    newRequest: "New Request",
    roleLabel: "Role",
    signOut: "Sign out",
    signingOut: "Signing out...",
  },
  workflows: {
    title: "Approval Workflows",
    builderHeading: "Design new version",
    loadActive: "Reset to active version",
    workflowName: "Workflow name",
    workflowDesc: "Short description",
    stepsHeading: "Approval step chain",
    addStep: "Add step",
    stepName: "Step name",
    stepNamePlaceholder: "e.g. Department Manager Review",
    approverRole: "Approver role",
    scope: "Approval scope",
    scopeSameDept: "Same department",
    scopeCompanyWide: "Company-wide",
    noActiveUsersWarning: "No active employees assigned to this role",
    levelOrderWarning: "Note: Step hierarchy levels are not strictly increasing — override approval may behave unexpectedly.",
    versionRuleNotice: "Versioning rule: Newly published versions apply only to future requests submitted after publishing; existing and pending requests remain on their original version.",
    flowPreview: "Preview flow",
    publishButton: "Publish version",
    proposePublishButton: "Propose version",
    publishing: "Processing...",
    historyHeading: "Version history",
    activeBadge: "Active",
    inactiveBadge: "Archived",
    requestCount: "linked requests",
    useAsDraft: "Load into builder",
    activateButton: "Activate",
    proposeActivateButton: "Propose activate",
    moveUp: "Move up",
    moveDown: "Move down",
    removeStep: "Remove step",
    finalStepTag: "Final step",
  },
  organization: {
    title: "Organization & People",
    tabs: {
      users: "People",
      departments: "Departments",
      roles: "Roles",
    },
    users: {
      addHeading: "Add new employee",
      employeeCode: "Employee ID",
      fullName: "Full name",
      email: "Work email",
      password: "Initial password",
      department: "Department",
      role: "Role",
      createButton: "Create account",
      saveChanges: "Save",
      active: "Active",
      inactive: "Locked",
      lock: "Lock",
      unlock: "Unlock",
      selfTag: "You",
      resetPassword: "Reset PW",
      newPasswordPlaceholder: "New password (min 6 chars)...",
      confirmReset: "Set password",
      cancelReset: "Cancel",
      coreGroupHeading: "Core Admin & Executive Accounts (Locked roles)",
      regularGroupHeading: "Department Managers & Staff",
      phone: "Phone number",
      gender: "Gender",
      genderOptions: {
        MALE: "Male",
        FEMALE: "Female",
      },
      dateOfBirth: "Date of birth",
      placeOfBirth: "Place of birth",
      hometown: "Hometown",
      residenceAddress: "Residence address",
      personalSection: "Personal information",
      orgSection: "Organization & Account",
      editProfile: "Profile & Edit",
      viewProfile: "View profile",
      proposeChanges: "Propose changes",
      proposeCreate: "Propose account",
      notProvided: "Not provided",
    },
    departments: {
      addHeading: "Add new department",
      code: "Code (e.g. MKT)",
      name: "Department name",
      parent: "Parent department",
      noParent: "Top-level (no parent)",
      memberCount: "members",
      createButton: "Create department",
      saveButton: "Save",
    },
    roles: {
      addHeading: "Add new role",
      code: "Code (e.g. TK)",
      name: "Role name",
      level: "Hierarchy level (1–99)",
      description: "Short description",
      memberCount: "members",
      createButton: "Create role",
      saveButton: "Save",
      systemTag: "System",
      lockedTag: "Locked",
      adminOnlyTag: "Admin only",
      coreGroupHeading: "Core Critical Roles (Locked)",
      regularGroupHeading: "Operational & Custom Roles",
    },
    saving: "Saving...",
  },
  adminApprovals: {
    adminTitle: "Admin Change Approvals",
    directorTitle: "Submitted Change Proposals",
    proposalModeBanner:
      "Proposal mode: Your changes will be sent to System Admin (ADMIN) for approval before taking effect.",
    empty: "No change proposals found.",
    notePlaceholder: "Approval note (optional)...",
    rejectPlaceholder: "Enter rejection reason (min 3 characters)...",
    approveButton: "Approve & Apply",
    rejectButton: "Reject",
    confirmReject: "Confirm reject",
    reviewedBy: "Reviewed by",
    filters: {
      ALL: "All",
      PENDING: "Pending",
      APPROVED: "Applied",
      REJECTED: "Rejected",
    },
    statuses: {
      PENDING: "Awaiting Admin",
      APPROVED: "Applied",
      REJECTED: "Rejected",
    },
  },
  password: {
    openButton: "Change password",
    modalTitle: "Change account password",
    currentLabel: "Current password",
    newLabel: "New password (min 6 characters)",
    confirmLabel: "Confirm new password",
    submitButton: "Update password",
    closeButton: "Close",
    mismatchError: "Passwords do not match.",
  },
  myProfile: {
    openButton: "Personal Info",
    modalTitle: "Personal Profile",
    addAvatar: "Add profile photo",
    changeAvatar: "Change photo",
    avatarPendingTag: "New photo · pending",
    cancelAvatar: "Discard photo",
    editToggle: "Edit personal info",
    cancelEdit: "Cancel edit",
    submitProposal: "Submit for Admin approval",
    saveDirect: "Save profile",
    submitAvatarOnly: "Submit photo for Admin approval",
    approvalNotice:
      "Personal info and profile photo changes require System Admin (ADMIN) approval before syncing across the portal.",
    bodReadOnlyNotice:
      "Board of Directors personal details are managed by System Admin (ADMIN). You can still submit a profile photo update.",
    avatarError: "Could not read image file. Please select JPG, PNG, or WebP.",
  },
  monitor: {
    title: "Company Monitor",
    allDepartments: "All departments",
    empty: "No leave requests match your filters.",
    currentlyAt: "Currently at:",
    recent30Days: "Last 30 days",
    allTime: "All time",
    archivedNotice: (count) => `${count} older request(s) archived in the Calendar below`,
    calendarHeading: "Company Leave Calendar",
    calendarPersonalHeading: "My Leave Calendar",
    calendarEmptyMonth: "No leave scheduled in this month.",
    leaveHistoryTab: "Leave History",
    approvedDaysThisYear: "Approved days this year",
    noApprovedLeaves: "No approved leave requests yet.",
    stats: {
      total: "Total requests",
      pending: "In progress",
      approved: "Approved",
      rejected: "Rejected / Cancelled",
    },
  },
  login: {
    title: "Sign in",
    emailLabel: "Work Email",
    emailPlaceholder: "name@company.local",
    passwordLabel: "Password",
    passwordPlaceholder: "Enter your password...",
    submit: "Sign in",
    submitting: "Authenticating...",
    demoAccountsTitle: "Demo Accounts",
  },
  requests: {
    title: "Leave Requests",
    newButton: "New Request",
    emptyTitle: "No leave requests yet",
    emptyFilter: "No requests match this filter.",
    daysUnit: "days",
    filters: {
      ALL: "All",
      PENDING: "Pending",
      APPROVED: "Approved",
      REJECTED: "Rejected",
      CANCELLED: "Cancelled",
    },
  },
  newRequest: {
    title: "New Leave Request",
    leaveTypeHeading: "Leave Type",
    dateHeading: "Leave Duration",
    fromDate: "From date",
    toDate: "To date",
    reasonHeading: "Reason & Handover",
    reasonPlaceholder: "Enter your reason and handover details...",
    templatePrefix: "+ Preset",
    cancel: "Cancel",
    submit: "Submit Request",
    submitting: "Submitting...",
    workingDaysLabel: "Working days (excl. Sat, Sun)",
    requesterLabel: "Requester",
    employeeCodeLabel: "Employee ID",
    departmentLabel: "Department",
    scheduleLabel: "Schedule",
    notSelected: "Not selected",
    flowLabel: "Approval Chain",
    leaveSubtitles: {
      ANNUAL: "Deducted from annual quota",
      PERSONAL: "Personal matters",
      SICK: "Medical recovery",
      UNPAID: "Unpaid time off",
    },
    templates: [
      "Family matter, current tasks have been handed over to the team.",
      "Scheduled medical checkup, reachable for urgent messages.",
      "Planned personal leave aligned with team schedule.",
    ],
  },
  detail: {
    backToRequests: "Leave Requests",
    backToApprovals: "Approvals",
    daysLabel: "Working days",
    requesterLabel: "Requester",
    submittedAtLabel: "Submitted at",
    reasonLabel: "Reason",
    decisionHeading: "Approval Decision",
    overrideHeading: "Override Decision (Higher Authority)",
    overrideBadge: "Override",
    overrideSkipNotice: "Lower steps below will be marked skipped with audit trail:",
    overrideReasonLabel: "Override reason (required)",
    overrideReasonPlaceholder: "e.g. Direct manager is away on business, urgent approval needed...",
    overrideApproveButton: "Override Approve",
    overrideRejectButton: "Override Reject",
    timelineHeading: "Approval Timeline",
    workflowVersionLabel: "Workflow",
    stepPrefix: "Step",
    assigneePrefix: "Assigned to:",
    cancelButton: "Cancel request",
    editButton: "Edit request",
    editModalTitle: "Edit leave request",
    saveEditButton: "Save changes",
    resubmitButton: "Reuse & resubmit",
    confirmCancelPrompt: "Confirm cancelling this request?",
    keepButton: "Keep",
    confirmCancelButton: "Confirm cancel",
    notFoundTitle: "Leave request not found",
    notFoundBack: "Go back",
  },
  approvals: {
    title: "Approvals",
    pendingTab: "Pending my review",
    overrideTab: "Override queue",
    historyTab: "Processed",
    emptyPending: "No requests waiting for your approval",
    emptyOverride: "No lower-level requests available to override",
    emptyHistory: "No approval history yet",
    detailLink: "Details",
    overrideActionLink: "Open override",
    stalledAtPrefix: "Currently at:",
    approvePlaceholder: "Approval note (optional)...",
    approveButton: "Approve",
    rejectButton: "Reject",
    processing: "Processing...",
    rejectReasonLabel: "Rejection reason",
    rejectReasonPlaceholder: "Enter rejection reason (min 3 characters)...",
    back: "Back",
    confirmReject: "Confirm reject",
    sending: "Sending...",
    youApproved: "You approved",
    youRejected: "You rejected",
    atTime: "at",
  },
  calendar: {
    weekdays: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    monthLabel: (m, y) => `${EN_MONTHS[m - 1] ?? ""} ${y}`,
    today: "Today",
  },
  leaveTypes: {
    ANNUAL: "Annual Leave",
    SICK: "Sick Leave",
    PERSONAL: "Personal Leave",
    UNPAID: "Unpaid Leave",
  },
  requestStatuses: {
    PENDING: "Pending",
    APPROVED: "Approved",
    REJECTED: "Rejected",
    CANCELLED: "Cancelled",
  },
  stepStatuses: {
    APPROVED: "Approved",
    CURRENT: "Pending",
    WAITING: "Waiting",
    REJECTED: "Rejected",
    SKIPPED: "Skipped",
  },
};

export function getMessages(locale: Locale): Messages {
  return locale === "en" ? EN_MESSAGES : VI_MESSAGES;
}

const EN_ROLE_NAMES: Record<string, string> = {
  ADMIN: "System Admin",
  NV: "Employee",
  TN: "Team Lead",
  TP: "Department Head",
  PGD: "Vice Director",
  GD: "Director",
};

const EN_DEPARTMENT_NAMES: Record<string, string> = {
  BOD: "Board of Directors",
  TECH: "Engineering",
  HR: "HR & Admin",
};

export function translateRoleName(
  roleCode: string,
  fallbackName: string,
  locale: Locale
): string {
  if (locale === "en") {
    return EN_ROLE_NAMES[roleCode] ?? fallbackName;
  }
  return fallbackName;
}

export function translateDepartmentName(
  deptCode: string,
  fallbackName: string,
  locale: Locale
): string {
  if (locale === "en") {
    return EN_DEPARTMENT_NAMES[deptCode] ?? fallbackName;
  }
  return fallbackName;
}
