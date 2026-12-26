import { useSelector } from 'react-redux'
import AccountDetails from '../../components/common/AccountDetails.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import ChangePasswordForm from '../../components/forms/ChangePasswordForm.jsx'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { adminChangePassword, clearAdminProfileFeedback } from '../../redux/admin/adminProfileSlice.js'
import { selectAdminProfile } from '../../redux/admin/adminSelectors.js'

export default function AccountPage() {
  useDocumentTitle('My account')
  const account = useSelector(selectAdminProfile)

  return (
    <>
      <PageHeader art="secure" title="My account" description="Your administrator details and password." />
      <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        <AccountDetails account={account} />
        <div className="h-fit">
          <ChangePasswordForm
            slice="adminProfile"
            changePassword={adminChangePassword}
            clearFeedback={clearAdminProfileFeedback}
            googleOnly={account?.authProvider === 'GOOGLE'}
            resetPath="/admin/forgot-password"
          />
        </div>
      </div>
    </>
  )
}
