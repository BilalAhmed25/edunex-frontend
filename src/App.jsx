import React, { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

// ── Auth Pages ─────────────────────────────────────────────────────────────
const Login = lazy(() => import("./pages/auth/login2"));
const PortalLogin = lazy(() => import("./pages/auth/PortalLogin"));
const ForgotPass = lazy(() => import("./pages/auth/forgot-password2"));
const TermsPage = lazy(() => import("./pages/auth/Terms"));
const PrivacyPage = lazy(() => import("./pages/auth/Privacy"));
const Error404 = lazy(() => import("./pages/404"));

// ── Dashboard ──────────────────────────────────────────────────────────────
const Dashboard = lazy(() => import("./pages/dashboard"));

// ── Academic ───────────────────────────────────────────────────────────────
const AcademicYears = lazy(() => import("./pages/saas/academic/AcademicYears"));
const ClassesSections = lazy(() => import("./pages/saas/academic/ClassesSections"));
const Subjects = lazy(() => import("./pages/saas/academic/Subjects"));
const TimetableManager = lazy(() => import("./pages/saas/academic/TimetableManager"));
const Marksheets = lazy(() => import("./pages/saas/academic/Marksheets"));

// ── Extra Courses ──────────────────────────────────────────────────────────
const ExtraCourses = lazy(() => import("./pages/saas/academic/ExtraCourses"));
const CourseTimetable = lazy(() => import("./pages/saas/courses/CourseTimetable"));
const CourseFees = lazy(() => import("./pages/saas/courses/CourseFees"));
const CourseCertificates = lazy(() => import("./pages/saas/courses/CourseCertificates"));

// ── Users ──────────────────────────────────────────────────────────────────
const Staff = lazy(() => import("./pages/saas/users/Staff"));
const Students = lazy(() => import("./pages/saas/users/Students"));
const Promotions = lazy(() => import("./pages/saas/users/Promotions"));
const IdCards = lazy(() => import("./pages/saas/users/IdCards"));

// ── Attendance ─────────────────────────────────────────────────────────────
const StudentAttendance = lazy(() => import("./pages/saas/attendance/StudentAttendance"));
const StaffAttendance = lazy(() => import("./pages/saas/attendance/StaffAttendance"));

// ── Finance ────────────────────────────────────────────────────────────────
const FeeStructures = lazy(() => import("./pages/saas/finance/FeeStructures"));
const Invoices = lazy(() => import("./pages/saas/finance/Invoices"));
const FeeDues = lazy(() => import("./pages/saas/finance/FeeDues"));
const Collections = lazy(() => import("./pages/saas/finance/Collections"));
const Payments = lazy(() => import("./pages/saas/finance/Payments"));
const GeneralLedger = lazy(() => import("./pages/saas/finance/GeneralLedger"));
const Payroll = lazy(() => import("./pages/saas/finance/Payroll"));
const SalaryManagement = lazy(() => import("./pages/saas/finance/SalaryManagement"));

// ── Design Studio ──────────────────────────────────────────────────────────
const CertificateDesigner = lazy(() => import("./pages/saas/design/CertificateDesigner"));
const IdCardDesigner = lazy(() => import("./pages/saas/design/IdCardDesigner"));

// ── Settings ───────────────────────────────────────────────────────────────
const SchoolProfile = lazy(() => import("./pages/saas/settings/SchoolProfile"));
const UserProfile = lazy(() => import("./pages/saas/settings/UserProfile"));
const Roles = lazy(() => import("./pages/saas/settings/Roles"));
const DashboardSettings = lazy(() => import("./pages/saas/settings/DashboardSettings"));
const NotificationLogs = lazy(() => import("./pages/saas/settings/NotificationLogs"));
const Announcements = lazy(() => import("./pages/saas/settings/Announcements"));

// ── Teacher ────────────────────────────────────────────────────────────────
const TeacherClasses = lazy(() => import("./pages/saas/teacher/TeacherClasses"));
const TeacherAttendance = lazy(() => import("./pages/saas/teacher/TeacherAttendance"));
const TeacherAssignments = lazy(() => import("./pages/saas/teacher/TeacherAssignments"));
const TeacherAssessments = lazy(() => import("./pages/saas/teacher/TeacherAssessments"));
const TeacherGradebook = lazy(() => import("./pages/saas/teacher/TeacherGradebook"));
const DailyDiary = lazy(() => import("./pages/saas/teacher/DailyDiary"));
const TeacherExamMarks = lazy(() => import("./pages/saas/teacher/TeacherExamMarks"));

// ── Student ────────────────────────────────────────────────────────────────
const StudentSubjects = lazy(() => import("./pages/saas/student/StudentSubjects"));
const StudentAssignments = lazy(() => import("./pages/saas/student/StudentAssignments"));
const StudentAssessments = lazy(() => import("./pages/saas/student/StudentAssessments"));
const StudentAttend = lazy(() => import("./pages/saas/student/StudentAttendance"));
const StudentResults = lazy(() => import("./pages/saas/student/StudentResults"));
const StudentTimetable = lazy(() => import("./pages/saas/student/StudentTimetable"));
const StudentDiary = lazy(() => import("./pages/saas/student/StudentDiary"));
const StudentCertificates = lazy(() => import("./pages/saas/student/StudentCertificates"));
const StudentDateSheet = lazy(() => import("./pages/saas/student/StudentDateSheet"));

// ── Parent ─────────────────────────────────────────────────────────────────
const ParentAttendance = lazy(() => import("./pages/saas/parent/ParentAttendance"));
const ParentDiary = lazy(() => import("./pages/saas/parent/ParentDiary"));
const ParentAcademics = lazy(() => import("./pages/saas/parent/ParentAcademics"));
const ParentFees = lazy(() => import("./pages/saas/parent/ParentFees"));
const ParentSchedule = lazy(() => import("./pages/saas/parent/ParentSchedule"));
const ParentCertificates = lazy(() => import("./pages/saas/parent/ParentCertificates"));

// ── Master Admin (Standalone — No Sidebar) ─────────────────────────────────
const SuperAdminLogin = lazy(() => import("./pages/saas/superadmin/SuperAdminLogin"));
const InstitutesManagement = lazy(() => import("./pages/saas/superadmin/InstitutesManagement"));

// ── Layouts ────────────────────────────────────────────────────────────────
import Layout from "./layout/Layout";
import Loading from "@/components/Loading";
import AuthLayout from "./layout/AuthLayout";
import NotificationCenter from "@/components/ui/NotificationCenter";
import { ParentPortalProvider } from "@/context/ParentPortalContext";

function App() {
  return (
    <ParentPortalProvider>
    <main className="App relative">
      <NotificationCenter />
      <Routes>

        {/* ── Auth (redirect away if already logged in) ── */}
        <Route path="/" element={<AuthLayout />}>
          <Route index element={<Login />} />
          <Route path="portal/login" element={<PortalLogin />} />
          <Route path="forgot-password" element={<ForgotPass />} />
          <Route path="terms" element={<TermsPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
        </Route>

        {/* ── Standalone Master Admin Portal (Separate Login & No Sidebar) ── */}
        <Route
          path="/superadmin/login"
          element={
            <Suspense fallback={<Loading />}>
              <SuperAdminLogin />
            </Suspense>
          }
        />
        <Route
          path="/superadmin"
          element={<Navigate to="/superadmin/institutes" replace />}
        />
        <Route
          path="/superadmin/institutes"
          element={
            <Suspense fallback={<Loading />}>
              <InstitutesManagement />
            </Suspense>
          }
        />

        {/* ── Protected App Shell ── */}
        <Route path="/*" element={<Layout />}>

          {/* Default redirect */}
          <Route index element={<Navigate to="/dashboard" replace />} />

          <Route path="dashboard" element={<Dashboard />} />

          {/* Academic */}
          <Route path="academic/years" element={<AcademicYears />} />
          <Route path="academic/classes" element={<ClassesSections />} />
          <Route path="academic/subjects" element={<Subjects />} />
          <Route path="academic/timeslots" element={<Navigate to="/academic/timetable" replace />} />
          <Route path="academic/assignments" element={<Navigate to="/academic/timetable" replace />} />
          <Route path="academic/timetable" element={<TimetableManager />} />
          <Route path="academic/marksheets" element={<Marksheets />} />
          <Route path="academic/courses" element={<Navigate to="/courses/manage" replace />} />

          {/* Extra Courses */}
          <Route path="courses/manage" element={<ExtraCourses />} />
          <Route path="courses/timetable" element={<CourseTimetable />} />
          <Route path="courses/certificates" element={<CourseCertificates />} />
          <Route path="courses/fees" element={<Navigate to="/finance/course-fees" replace />} />

          {/* Users */}
          <Route path="users/staff" element={<Staff />} />
          <Route path="users/students" element={<Students />} />
          <Route path="users/promotions" element={<Promotions />} />
          <Route path="users/id-cards" element={<IdCards />} />

          {/* Attendance */}
          <Route path="attendance/student" element={<StudentAttendance />} />
          <Route path="attendance/staff" element={<StaffAttendance />} />

          {/* Finance */}
          <Route path="finance/fees" element={<FeeStructures />} />
          <Route path="finance/course-fees" element={<CourseFees />} />
          <Route path="finance/invoices" element={<Invoices />} />
          <Route path="finance/dues" element={<FeeDues />} />
          <Route path="finance/collections" element={<Collections />} />
          <Route path="finance/payments" element={<Payments />} />
          <Route path="finance/general-ledger" element={<GeneralLedger />} />
          <Route path="finance/salaries" element={<SalaryManagement />} />
          <Route path="finance/payroll" element={<Payroll />} />

          {/* Settings */}
          <Route path="settings/profile" element={<SchoolProfile />} />
          <Route path="user-profile" element={<UserProfile />} />
          <Route path="settings/roles" element={<Roles />} />
          <Route path="settings/dashboard" element={<DashboardSettings />} />
          <Route path="settings/notifications" element={<Navigate to="/notifications/logs" replace />} />

          {/* Notifications */}
          <Route path="notifications/announcements" element={<Announcements />} />
          <Route path="notifications/logs" element={<NotificationLogs />} />

          {/* Design Studio */}
          <Route path="design/certificates" element={<CertificateDesigner />} />
          <Route path="design/id-cards" element={<IdCardDesigner />} />

          {/* Teacher */}
          <Route path="teacher/classes" element={<TeacherClasses />} />
          <Route path="teacher/attendance" element={<TeacherAttendance />} />
          <Route path="teacher/assignments" element={<TeacherAssignments />} />
          <Route path="teacher/assessments" element={<TeacherAssessments />} />
          <Route path="teacher/gradebook" element={<TeacherGradebook />} />
          <Route path="teacher/diary" element={<DailyDiary />} />
          <Route path="teacher/exam-marks" element={<TeacherExamMarks />} />

          {/* Student */}
          <Route path="student/subjects" element={<StudentSubjects />} />
          <Route path="student/assignments" element={<StudentAssignments />} />
          <Route path="student/assessments" element={<StudentAssessments />} />
          <Route path="student/attendance" element={<StudentAttend />} />
          <Route path="student/results" element={<StudentResults />} />
          <Route path="student/timetable" element={<StudentTimetable />} />
          <Route path="student/diary" element={<StudentDiary />} />
          <Route path="student/certificates" element={<StudentCertificates />} />
          <Route path="student/datesheet" element={<StudentDateSheet />} />

          {/* Parent */}
          <Route path="parent/attendance" element={<ParentAttendance />} />
          <Route path="parent/diary" element={<ParentDiary />} />
          <Route path="parent/results" element={<ParentAcademics />} />
          <Route path="parent/fees" element={<ParentFees />} />
          <Route path="parent/schedule" element={<ParentSchedule />} />
          <Route path="parent/certificates" element={<ParentCertificates />} />

          {/* Catch-all → 404 */}
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Route>

        {/* 404 */}
        <Route
          path="/404"
          element={
            <Suspense fallback={<Loading />}>
              <Error404 />
            </Suspense>
          }
        />

      </Routes>
    </main>
    </ParentPortalProvider>
  );
}

export default App;
