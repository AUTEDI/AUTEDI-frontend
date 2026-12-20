import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import AppLayout from './layouts/AppLayout'
import CorrectionReviewPage from './pages/corrections/CorrectionReviewPage'
import CorrectionUploadPage from './pages/corrections/CorrectionUploadPage'
import HomePage from './pages/home/HomePage'
import CorrectionHistoryPage from './pages/history/CorrectionHistoryPage'
import LoginPage from './pages/login/LoginPage'
import QrLoginPage from './pages/qr-login/QrLoginPage'
import StudentsPage from './pages/students/StudentsPage'
import StudentDetailPage from './pages/students/detail/StudentDetailPage'
import StudentInfoPage from './pages/students/detail/StudentInfoPage'
import StudentWorksheetsPage from './pages/students/detail/StudentWorksheetsPage'
import StudentSavedWorksheetPage from './pages/students/detail/StudentSavedWorksheetPage'
import TeacherAccess from './pages/teachers/TeacherAccess'
import TeachersPage from './pages/teachers/TeachersPage'
import TeacherDetailPage from './pages/teachers/TeacherDetailPage'
import TeacherWorksheets from './pages/teachers/TeacherWorksheets'
import TeacherSavedWorksheetPage from './pages/teachers/TeacherSavedWorksheetPage'
import { useAuthStore } from './stores/useAuthStore'
import AccountSettingsPage from './pages/account/AccountSettingsPage'
import AcademySettingsPage from './pages/academy/AcademySettingsPage'
import SignupPage from './pages/signup/SignupPage'

const StudentGrowthPage = lazy(() => import('./pages/students/detail/StudentGrowthPage'))

function App() {
  const isAuthenticated = useAuthStore(state => Boolean(state.accessToken && state.user))

  return (
    <Routes>
      <Route path="/" element={isAuthenticated ? <Navigate to="/main" replace /> : <LoginPage />} />
      <Route path="login" element={<Navigate to="/" replace />} />
      <Route path="signup" element={isAuthenticated ? <Navigate to="/main" replace /> : <SignupPage />} />
      {/* 휴대폰이 QR을 찍고 들어오는 화면. 로그인 전에도 열려야 한다. */}
      <Route path="qr-login" element={<QrLoginPage />} />
      <Route element={isAuthenticated ? <AppLayout /> : <Navigate to="/" replace />}>
        <Route path="main" element={<HomePage />} />
        <Route path="account" element={<AccountSettingsPage />} />
        <Route path="academy" element={<AcademySettingsPage />} />
        <Route path="corrections/review/:worksheetId" element={<CorrectionReviewPage />} />
        <Route path="corrections/*" element={<CorrectionUploadPage />} />
        <Route path="correction-history" element={<CorrectionHistoryPage />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="students/:studentId" element={<StudentDetailPage />}>
          <Route index element={<Suspense fallback={<div role="status" className="h-[507px] rounded-ds-large border border-border-neutral-weak bg-background-neutral-weak"><span className="sr-only">성장 리포트를 불러오는 중이에요.</span></div>}><StudentGrowthPage /></Suspense>} />
          <Route path="worksheets" element={<StudentWorksheetsPage />} />
          <Route path="worksheets/:worksheetId" element={<StudentSavedWorksheetPage />} />
          <Route path="info" element={<StudentInfoPage />} />
        </Route>
        <Route path="teachers" element={<TeacherAccess />}>
          <Route index element={<TeachersPage />} />
          <Route path=":teacherId" element={<TeacherDetailPage />}>
            <Route index element={<TeacherWorksheets />} />
            <Route path="worksheets/:worksheetId" element={<TeacherSavedWorksheetPage />} />
          </Route>
        </Route>
        {/* 페이지 구현 후 null을 해당 페이지 컴포넌트로 교체합니다. */}
        <Route path="help/*" element={null} />
      </Route>
      <Route path="*" element={<Navigate to={isAuthenticated ? '/main' : '/'} replace />} />
    </Routes>
  )
}

export default App
