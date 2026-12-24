export const selectUserProfile = (state) => state.userProfile.profile
export const selectUserProfileStatus = (state) => state.userProfile.profileStatus
export const selectUserSession = (state) => {
  const { error, profile, profileStatus } = state.userProfile
  if (profileStatus === 'loading') return 'checking'
  if (profileStatus === 'idle') return 'unknown'
  if (profileStatus === 'failed') {
    return error?.status === 401 || error?.status === 403 ? 'anonymous' : 'error'
  }
  return profile ? 'authenticated' : 'anonymous'
}
export const selectUserAuthError = (state) => state.userAuth.error
export const selectUserAuthNotice = (state) => state.userAuth.notice
export const selectUserResetToken = (state) => state.userAuth.resetToken
export const selectUserVerificationCooldownUntil = (state) => state.userAuth.verificationCooldownUntil
export const selectUserRequestStatus = (name) => (state) => state.userAuth.requests[name] || 'idle'
export const selectUserProfileError = (state) => state.userProfile.error
export const selectUserProfileNotice = (state) => state.userProfile.notice
