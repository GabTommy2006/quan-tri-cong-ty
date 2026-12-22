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
    flowPreview: string;
    publishButton: string;
    publishing: string;
    historyHeading: string;
    activeBadge: string;
    inactiveBadge: string;
    requestCount: string;
    useAsDraft: string;
    activateButton: string;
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
    };
    saving: string;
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
  monitor: {
    title: string;
    allDepartments: string;
    empty: string;
    currentlyAt: string;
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
    stepPrefix: string;
    assigneePrefix: string;
    cancelButton: string;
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
    flowPreview: "Luồng dự kiến",
    publishButton: "Phát hành phiên bản",
    publishing: "Đang phát hành...",
    historyHeading: "Lịch sử phiên bản",
    activeBadge: "Đang kích hoạt",
    inactiveBadge: "Lưu trữ",
    requestCount: "đơn đã gắn",
    useAsDraft: "Nạp vào trình thiết kế",
    activateButton: "Kích hoạt lại",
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
    },
    saving: "Đang lưu...",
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
  monitor: {
    title: "Giám sát toàn công ty",
    allDepartments: "Tất cả phòng ban",
    empty: "Chưa có đơn nghỉ phép nào phù hợp bộ lọc.",
    currentlyAt: "Đang ở:",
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
    stepPrefix: "Bước",
    assigneePrefix: "Phụ trách:",
    cancelButton: "Hủy đơn",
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
    flowPreview: "Preview flow",
    publishButton: "Publish version",
    publishing: "Publishing...",
    historyHeading: "Version history",
    activeBadge: "Active",
    inactiveBadge: "Archived",
    requestCount: "linked requests",
    useAsDraft: "Load into builder",
    activateButton: "Activate",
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
    },
    saving: "Saving...",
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
  monitor: {
    title: "Company Monitor",
    allDepartments: "All departments",
    empty: "No leave requests match your filters.",
    currentlyAt: "Currently at:",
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
    stepPrefix: "Step",
    assigneePrefix: "Assigned to:",
    cancelButton: "Cancel request",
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
