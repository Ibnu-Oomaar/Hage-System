import { useSelector } from 'react-redux'
import AccountDetails from '../../components/common/AccountDetails.jsx'
import PageHeader from '../../components/common/PageHeader.jsx'
import ChangePasswordForm from '../../components/forms/ChangePasswordForm.jsx'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { clearUserProfileFeedback, userChangePassword } from '../../redux/user/userProfileSlice.js'
import { selectUserProfile } from '../../redux/user/userSelectors.js'

const list = (value) => (Array.isArray(value) ? value.join(', ') : value)

export default function ProfilePage() {
  useDocumentTitle('Profile')
  const account = useSelector(selectUserProfile)
  const preferences = account?.studentPreferences

  return (
    <>
      <PageHeader art="secure" title="Profile" description="Your account details and password." />
      <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        <AccountDetails
          account={account}
          extra={[
            ['City', account?.profile?.city],
            ['Country', account?.profile?.country],
            ['About you', account?.profile?.bio],
            ['Interests', list(preferences?.interests)],
            ['Strengths', list(preferences?.strengths)],
            ['Career goals', list(preferences?.careerGoals)],
          ]}
          note="HAGE does not let students edit these details yet. Ask a HAGE administrator if something needs correcting."
        />
        <div className="h-fit">
          <ChangePasswordForm
            slice="userProfile"
            changePassword={userChangePassword}
            clearFeedback={clearUserProfileFeedback}
            googleOnly={account?.authProvider === 'GOOGLE'}
            resetPath="/forgot-password"
          />
        </div>
      </div>
    </>
  )
}
