export const masterNavigation = [
  {
    title: "Dashboard",
    icon: "ph:chart-pie-slice-fill",
    link: "dashboard",
    id: 1.1,
  },
  {
    isHeadr: true,
    title: "Management",
    id: 2,
  },
  {
    title: "Academics",
    icon: "ph:books-fill",
    link: "#",
    id: 2.1,
    child: [
      {
        childtitle: "Academic Years",
        childlink: "academic/years",
        childicon: "ph:calendar-dots",
        id: "2.1.1",
      },
      {
        childtitle: "Classes & Sections",
        childlink: "academic/classes",
        childicon: "ph:chalkboard",
        id: "2.1.2",
      },
      {
        childtitle: "Subjects",
        childlink: "academic/subjects",
        childicon: "ph:book-open-text",
        id: "2.1.3",
      },
      {
        childtitle: "Timetable & Periods",
        childlink: "academic/timetable",
        childicon: "ph:clock-countdown",
        id: "2.1.6",
      },
      {
        childtitle: "Marksheets & Exams",
        childlink: "academic/marksheets",
        childicon: "ph:exam",
        id: "2.1.7",
      },
    ],
  },
  {
    title: "Training & Courses",
    icon: "ph:certificate-fill",
    link: "#",
    id: 2.5,
    child: [
      {
        childtitle: "Courses & Batches",
        childlink: "courses/manage",
        childicon: "ph:stack",
        id: "2.5.1",
      },
      {
        childtitle: "Course Datesheet",
        childlink: "courses/timetable",
        childicon: "ph:calendar-check",
        id: "2.5.2",
      },
      {
        childtitle: "Certificates",
        childlink: "courses/certificates",
        childicon: "ph:seal-check",
        id: "2.5.3",
      },
    ],
  },
  {
    title: "Users",
    icon: "ph:users-fill",
    link: "#",
    id: 2.2,
    child: [
      {
        childtitle: "Staff",
        childlink: "users/staff",
        childicon: "ph:identification-card",
        id: "2.2.1",
      },
      {
        childtitle: "Students",
        childlink: "users/students",
        childicon: "ph:student",
        id: "2.2.2",
      },
      {
        childtitle: "Promotions",
        childlink: "users/promotions",
        childicon: "ph:arrow-circle-up-right",
        id: "2.2.3",
      },
      {
        childtitle: "ID Cards",
        childlink: "users/id-cards",
        childicon: "ph:identification-badge",
        id: "2.2.4",
      },
    ],
  },
  {
    title: "Attendance",
    icon: "ph:calendar-check-fill",
    link: "#",
    id: 2.3,
    child: [
      {
        childtitle: "Student Attendance",
        childlink: "attendance/student",
        childicon: "ph:user-check",
        id: "2.3.1",
      },
      {
        childtitle: "Staff Attendance",
        childlink: "attendance/staff",
        childicon: "ph:identification-badge",
        id: "2.3.2",
      },
    ],
  },
  {
    title: "Fee Setup",
    icon: "ph:coins-fill",
    link: "#",
    id: 2.7,
    child: [
      {
        childtitle: "Fee Structures",
        childlink: "finance/fees",
        childicon: "ph:sliders-horizontal",
        id: "2.4.1",
      },
      {
        childtitle: "Course Fees",
        childlink: "finance/course-fees",
        childicon: "ph:tag",
        id: "2.4.7",
      },
    ],
  },
  {
    title: "Accounts",
    icon: "ph:wallet-fill",
    link: "#",
    id: 2.4,
    child: [
      {
        childtitle: "Invoices",
        childlink: "finance/invoices",
        childicon: "ph:receipt",
        id: "2.4.2",
      },
      {
        childtitle: "Fee Dues & Reminders",
        childlink: "finance/dues",
        childicon: "ph:bell-ringing",
        id: "2.4.8",
      },
      {
        childtitle: "Collections",
        childlink: "finance/collections",
        childicon: "ph:hand-coins",
        id: "2.4.3",
      },
      {
        childtitle: "Expenses",
        childlink: "finance/payments",
        childicon: "ph:trend-down",
        id: "2.4.4",
      },
      {
        childtitle: "General Ledger",
        childlink: "finance/general-ledger",
        childicon: "ph:book-bookmark",
        id: "2.4.5",
      },
      {
        childtitle: "Salary Management",
        childlink: "finance/salaries",
        childicon: "ph:money",
        id: "2.4.9",
      },
      {
        childtitle: "Payroll Management",
        childlink: "finance/payroll",
        childicon: "ph:credit-card",
        id: "2.4.6",
      },
    ],
  },
  {
    title: "Notifications",
    icon: "ph:bell-ringing-fill",
    link: "#",
    id: 2.6,
    child: [
      {
        childtitle: "Announcements",
        childlink: "notifications/announcements",
        childicon: "ph:megaphone",
        id: "2.6.1",
      },
      {
        childtitle: "Notification Logs",
        childlink: "notifications/logs",
        childicon: "ph:list-magnifying-glass",
        id: "2.6.2",
      },
    ],
  },
  {
    title: "Design Studio",
    icon: "ph:paint-brush-broad-fill",
    link: "#",
    id: 2.8,
    child: [
      {
        childtitle: "Certificate Designer",
        childlink: "design/certificates",
        childicon: "ph:certificate",
        id: "2.8.1",
      },
      {
        childtitle: "ID Card Designer",
        childlink: "design/id-cards",
        childicon: "ph:identification-badge",
        id: "2.8.2",
      },
    ],
  },
  {
    isHeadr: true,
    title: "LMS",
    id: 3,
  },
  {
    title: "Classroom & Diary",
    icon: "ph:chalkboard-teacher-fill",
    link: "#",
    id: 3.1,
    child: [
      {
        childtitle: "My Classes",
        childlink: "teacher/classes",
        childicon: "ph:chalkboard-simple",
        id: "3.1.1",
      },
      {
        childtitle: "Daily Diary",
        childlink: "teacher/diary",
        childicon: "ph:notebook",
        id: "3.1.5",
      },
    ],
  },
  {
    title: "Coursework & Tasks",
    icon: "ph:clipboard-text-fill",
    link: "#",
    id: 3.4,
    child: [
      {
        childtitle: "Assignments",
        childlink: "teacher/assignments",
        childicon: "ph:clipboard-text",
        id: "3.1.2",
      },
      {
        childtitle: "Assessments & Quizzes",
        childlink: "teacher/assessments",
        childicon: "ph:note-pencil",
        id: "3.1.3",
      },
    ],
  },
  {
    title: "Exams & Grading",
    icon: "ph:exam-fill",
    link: "#",
    id: 3.5,
    child: [
      {
        childtitle: "Exam Marks & Date Sheet",
        childlink: "teacher/exam-marks",
        childicon: "ph:exam",
        id: "3.1.6",
      },
      {
        childtitle: "Gradebook",
        childlink: "teacher/gradebook",
        childicon: "ph:chart-bar",
        id: "3.1.4",
      },
    ],
  },
  {
    title: "Student Portal",
    icon: "ph:student-fill",
    link: "#",
    id: 3.2,
    studentOnly: true,
    child: [
      {
        childtitle: "My Subjects",
        childlink: "student/subjects",
        childicon: "ph:book-open",
        id: "3.2.1",
      },
      {
        childtitle: "Assignment Hub",
        childlink: "student/assignments",
        childicon: "ph:clipboard-text",
        id: "3.2.2",
      },
      {
        childtitle: "Assessment Center",
        childlink: "student/assessments",
        childicon: "ph:exam",
        id: "3.2.3",
      },
      {
        childtitle: "My Attendance",
        childlink: "student/attendance",
        childicon: "ph:calendar-check",
        id: "3.2.4",
      },
      {
        childtitle: "Performance View",
        childlink: "student/results",
        childicon: "ph:chart-line-up",
        id: "3.2.5",
      },
      {
        childtitle: "Daily Diary",
        childlink: "student/diary",
        childicon: "ph:notebook",
        id: "3.2.6",
      },
      {
        childtitle: "My Timetable",
        childlink: "student/timetable",
        childicon: "ph:clock",
        id: "3.2.7",
      },
      {
        childtitle: "My Certificates",
        childlink: "student/certificates",
        childicon: "ph:seal-check",
        id: "3.2.8",
      },
      {
        childtitle: "Exam Date Sheet",
        childlink: "student/datesheet",
        childicon: "ph:calendar-dots",
        id: "3.2.9",
      },
    ],
  },
  {
    title: "Parent Portal",
    icon: "ph:users-three-fill",
    link: "#",
    id: 3.3,
    parentOnly: true,
    child: [
      {
        childtitle: "Child Attendance",
        childlink: "parent/attendance",
        childicon: "ph:calendar-check",
        id: "3.3.1",
      },
      {
        childtitle: "Daily Diary",
        childlink: "parent/diary",
        childicon: "ph:notebook",
        id: "3.3.2",
      },
      {
        childtitle: "Academic Progress",
        childlink: "parent/results",
        childicon: "ph:chart-line-up",
        id: "3.3.3",
      },
      {
        childtitle: "Fee Vouchers & Dues",
        childlink: "parent/fees",
        childicon: "ph:receipt",
        id: "3.3.4",
      },
      {
        childtitle: "Class & Course Schedule",
        childlink: "parent/schedule",
        childicon: "ph:clock",
        id: "3.3.5",
      },
      {
        childtitle: "Child Certificates",
        childlink: "parent/certificates",
        childicon: "ph:seal-check",
        id: "3.3.6",
      },
    ],
  },
  {
    isHeadr: true,
    title: "Settings",
    id: 4,
  },
  {
    title: "Institute Settings",
    icon: "ph:gear-fill",
    link: "#",
    id: 4.1,
    child: [
      {
        childtitle: "Institute Profile",
        childlink: "settings/profile",
        childicon: "ph:buildings",
        id: "4.1.1",
      },
      {
        childtitle: "Roles & Access",
        childlink: "settings/roles",
        childicon: "ph:shield-check",
        id: "4.1.2",
      },
    ],
  },
];

export const isSuperAdminUser = (user) =>
  Boolean(user && (user.RoleName === "SuperAdmin" || Number(user.RoleID) === 1));

export const isSchoolAdminUser = (user) =>
  Boolean(
    user &&
      String(user.RoleName || "").trim().toLowerCase().replace(/\s+/g, "") === "schooladmin"
  );

export const isStudentUser = (user) =>
  Boolean(
    user &&
      String(user.RoleName || "").trim().toLowerCase().replace(/\s+/g, "") === "student"
  );

export const isParentUser = (user) =>
  Boolean(
    user &&
      String(user.RoleName || "").trim().toLowerCase().replace(/\s+/g, "") === "parent"
  );

export const getNavigationByAccess = (access, user = null) => {
  const isSuper = isSuperAdminUser(user);
  const isSchoolAdmin = isSchoolAdminUser(user);
  const isStudent = isStudentUser(user);
  const isParent = isParentUser(user);
  const accessList = Array.isArray(access) ? access.map(String) : [];
  if (!isSuper && !isSchoolAdmin && !isStudent && !isParent && accessList.length === 0) return [];

  const filterMenu = (menu) => {
    return menu.reduce((acc, item) => {
      if (item.superAdminOnly) {
        if (isSuper) {
          acc.push({ ...item });
        }
        return acc;
      }

      if (item.studentOnly) {
        if (isStudent) {
          acc.push({ ...item });
        }
        return acc;
      }

      if (item.parentOnly) {
        if (isParent) {
          acc.push({ ...item });
        }
        return acc;
      }

      if (isSchoolAdmin) {
        acc.push(item.child ? { ...item, child: filterMenu(item.child) } : { ...item });
        return acc;
      }

      if (item.child) {
        const filteredChildren = filterMenu(item.child);
        if (filteredChildren.length > 0) {
          acc.push({ ...item, child: filteredChildren });
        }
        return acc;
      }

      if (item.id && accessList.includes(String(item.id))) {
        acc.push({ ...item });
      }
      return acc;
    }, []);
  };

  return filterMenu(masterNavigation);
};

/**
 * Helper to check if a specific moduleId is present in the user's access list.
 */
export const checkAccess = (moduleId, accessList, user = null) => {
  const idStr = String(moduleId);
  const findItemWithParent = (menu, parent = null) => {
    for (const item of menu) {
      if (String(item.id) === idStr) return { item, parent };
      if (item.child) {
        const found = findItemWithParent(item.child, item);
        if (found) return found;
      }
    }
    return null;
  };
  const found = findItemWithParent(masterNavigation);
  if (found?.item?.superAdminOnly || found?.parent?.superAdminOnly) {
    return isSuperAdminUser(user);
  }
  if (found?.item?.studentOnly || found?.parent?.studentOnly) {
    return isStudentUser(user);
  }
  if (found?.item?.parentOnly || found?.parent?.parentOnly) {
    return isParentUser(user);
  }
  if (isSchoolAdminUser(user)) {
    return true;
  }
  if (!accessList || !Array.isArray(accessList)) return false;
  return accessList.map(String).includes(idStr);
};

/**
 * Helper to find the module ID associated with a given URL path.
 */
export const getModuleIdByPath = (path) => {
  if (!path || path === "/" || path === "dashboard") return "1.1";

  const normPath = path.startsWith("/") ? path.slice(1) : path;

  const findId = (menu) => {
    for (const item of menu) {
      if (item.link === normPath || item.childlink === normPath) {
        return item.id;
      }
      if (item.child) {
        const foundId = findId(item.child);
        if (foundId) return foundId;
      }
    }
    return null;
  };

  return findId(masterNavigation);
};
