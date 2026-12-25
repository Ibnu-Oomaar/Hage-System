export const selectUserProfile = (state) => state.userProfile.profile
export const selectUserProfileStatus = (state) => state.userProfile.profileStatus
export const selectUserSession = (state) => state.userProfile.sessionStatus
export const selectUserSessionNotice = (state) => state.userProfile.sessionNotice
export const selectUserAuthError = (state) => state.userAuth.error
export const selectUserAuthNotice = (state) => state.userAuth.notice
export const selectUserResetToken = (state) => state.userAuth.resetToken
export const selectUserVerificationCooldownUntil = (state) => state.userAuth.verificationCooldownUntil
export const selectUserRequestStatus = (name) => (state) => state.userAuth.requests[name] || 'idle'
export const selectUserProfileError = (state) => state.userProfile.error
export const selectUserProfileNotice = (state) => state.userProfile.notice
