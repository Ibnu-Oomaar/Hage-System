export const selectAdminProfile = (state) => state.adminProfile.profile
export const selectAdminProfileStatus = (state) => state.adminProfile.profileStatus
export const selectAdminSession = (state) => {
  const { error, profile, profileStatus } = state.adminProfile
  if (profileStatus === 'loading') return 'checking'
  if (profileStatus === 'idle') return 'unknown'
  if (profileStatus === 'failed') {
    return error?.status === 401 || error?.status === 403 ? 'anonymous' : 'error'
  }
  return profile ? 'authenticated' : 'anonymous'
}
export const selectAdminAuthError = (state) => state.adminAuth.error
export const selectAdminAuthNotice = (state) => state.adminAuth.notice
export const selectAdminVerificationCooldownUntil = (state) => state.adminAuth.verificationCooldownUntil
export const selectAdminRequestStatus = (name) => (state) => state.adminAuth.requests[name] || 'idle'
export const selectAdminProfileError = (state) => state.adminProfile.error
export const selectAdminProfileNotice = (state) => state.adminProfile.notice
