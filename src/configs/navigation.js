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
        id: "2.1.1",
      },
      {
        childtitle: "Classes & Sections",
        childlink: "academic/classes",
        id: "2.1.2",
      },
      {
        childtitle: "Subjects",
        childlink: "academic/subjects",
        id: "2.1.3",
      },
      {
        childtitle: "Timetable & Periods",
        childlink: "academic/timetable",
        id: "2.1.6",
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
        id: "2.5.1",
      },
      {
        childtitle: "Course Datesheet",
        childlink: "courses/timetable",
        id: "2.5.2",
      },
      {
        childtitle: "Certificates",
        childlink: "courses/certificates",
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
        id: "2.2.1",
      },
      {
        childtitle: "Students",
        childlink: "users/students",
        id: "2.2.2",
      },
      {
        childtitle: "Promotions",
        childlink: "users/promotions",
        id: "2.2.3",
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
        id: "2.3.1",
      },
      {
        childtitle: "Staff Attendance",
        childlink: "attendance/staff",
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
        id: "2.4.1",
      },
      {
        childtitle: "Course Fees",
        childlink: "finance/course-fees",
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
        id: "2.4.2",
      },
      {
        childtitle: "Fee Dues & Reminders",
        childlink: "finance/dues",
        id: "2.4.8",
      },
      {
        childtitle: "Collections",
        childlink: "finance/collections",
        id: "2.4.3",
      },
      {
        childtitle: "Expenses",
        childlink: "finance/payments",
        id: "2.4.4",
      },
      {
        childtitle: "General Ledger",
        childlink: "finance/general-ledger",
        id: "2.4.5",
      },
      {
        childtitle: "Salary Management",
        childlink: "finance/salaries",
        id: "2.4.9",
      },
      {
        childtitle: "Payroll Management",
        childlink: "finance/payroll",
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
        id: "2.6.1",
      },
      {
        childtitle: "Notification Logs",
        childlink: "notifications/logs",
        id: "2.6.2",
      },
    ],
  },
  {
    isHeadr: true,
    title: "LMS",
    id: 3,
  },
  {
    title: "Teacher Portal",
    icon: "ph:chalkboard-teacher-fill",
    link: "#",
    id: 3.1,
    child: [
      {
        childtitle: "My Classes",
        childlink: "teacher/classes",
        id: "3.1.1",
      },
      {
        childtitle: "Assignment Manager",
        childlink: "teacher/assignments",
        id: "3.1.2",
      },
      {
        childtitle: "Assessment Creator",
        childlink: "teacher/assessments",
        id: "3.1.3",
      },
      {
        childtitle: "Gradebook",
        childlink: "teacher/gradebook",
        id: "3.1.4",
      },
      {
        childtitle: "Daily Diary",
        childlink: "teacher/diary",
        id: "3.1.5",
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
        id: "3.2.1",
      },
      {
        childtitle: "Assignment Hub",
        childlink: "student/assignments",
        id: "3.2.2",
      },
      {
        childtitle: "Assessment Center",
        childlink: "student/assessments",
        id: "3.2.3",
      },
      {
        childtitle: "My Attendance",
        childlink: "student/attendance",
        id: "3.2.4",
      },
      {
        childtitle: "Performance View",
        childlink: "student/results",
        id: "3.2.5",
      },
      {
        childtitle: "Daily Diary",
        childlink: "student/diary",
        id: "3.2.6",
      },
      {
        childtitle: "My Timetable",
        childlink: "student/timetable",
        id: "3.2.7",
      },
      {
        childtitle: "My Certificates",
        childlink: "student/certificates",
        id: "3.2.8",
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
        id: "3.3.1",
      },
      {
        childtitle: "Daily Diary",
        childlink: "parent/diary",
        id: "3.3.2",
      },
      {
        childtitle: "Academic Progress",
        childlink: "parent/results",
        id: "3.3.3",
      },
      {
        childtitle: "Fee Vouchers & Dues",
        childlink: "parent/fees",
        id: "3.3.4",
      },
      {
        childtitle: "Class & Course Schedule",
        childlink: "parent/schedule",
        id: "3.3.5",
      },
      {
        childtitle: "Child Certificates",
        childlink: "parent/certificates",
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
    title: "School Settings",
    icon: "ph:gear-fill",
    link: "#",
    id: 4.1,
    child: [
      {
        childtitle: "School Profile",
        childlink: "settings/profile",
        id: "4.1.1",
      },
      {
        childtitle: "Roles & Access",
        childlink: "settings/roles",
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
