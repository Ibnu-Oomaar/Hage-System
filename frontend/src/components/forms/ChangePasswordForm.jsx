import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { PasswordChecks } from '../auth/FormFields.jsx'
import Button from '../common/Button.jsx'
import Card from '../common/Card.jsx'
import Icon from '../common/Icon.jsx'
import { Alert } from '../feedback/States.jsx'
import { PasswordInput } from './Fields.jsx'

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' }

function Heading({ title, text }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <span className="chip flex size-10 shrink-0 items-center justify-center rounded-xl">
        <Icon name="lock" size={18} />
      </span>
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm leading-6 text-muted">{text}</p>
      </div>
    </div>
  )
}

/** The same rules the backend applies, one message per field. */
function check({ currentPassword, newPassword, confirmPassword }) {
  const errors = {}
  if (!currentPassword) errors.currentPassword = 'Enter your current password.'
  if (newPassword.length < 8) errors.newPassword = 'Your new password needs at least 8 characters.'
  else if (newPassword === currentPassword) errors.newPassword = 'Choose a password different from your current one.'
  if (newPassword !== confirmPassword) errors.confirmPassword = 'The new password and confirmation do not match.'
  return errors
}

/** `slice` is the profile slice key; `changePassword` and `clearFeedback` come from it. */
export default function ChangePasswordForm({ slice, changePassword, clearFeedback, googleOnly, resetPath }) {
  const dispatch = useDispatch()
  const { changePasswordStatus, notice, error } = useSelector((state) => state[slice])
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    dispatch(clearFeedback())
  }, [clearFeedback, dispatch])

  const field = (name, label, autoComplete) => (
    <PasswordInput
      label={label}
      autoComplete={autoComplete}
      required
      error={errors[name]}
      value={values[name]}
      onChange={(event) => {
        setValues({ ...values, [name]: event.target.value })
        setErrors({ ...errors, [name]: '' })
      }}
    />
  )

  async function submit(event) {
    event.preventDefault()
    const found = check(values)
    setErrors(found)
    if (Object.keys(found).length) return
    try {
      await dispatch(changePassword(values)).unwrap()
      setValues(EMPTY)
    } catch {
      // Shown from the profile slice.
    }
  }

  if (googleOnly) {
    return (
      <Card>
        <Heading title="Password" text="You sign in with Google." />
        <p className="text-sm leading-6 text-muted">
          This account has no HAGE password. To add one, use{' '}
          <Link to={resetPath} className="text-primary underline">password reset</Link>.
        </p>
      </Card>
    )
  }

  return (
    <Card>
      <Heading title="Change password" text="You will use the new password the next time you sign in." />
      <form className="space-y-4" onSubmit={submit} noValidate>
        {field('currentPassword', 'Current password', 'current-password')}
        {field('newPassword', 'New password', 'new-password')}
        {field('confirmPassword', 'Confirm new password', 'new-password')}
        <PasswordChecks password={values.newPassword} confirm={values.confirmPassword} current={values.currentPassword} />
        <Alert tone="error">{changePasswordStatus === 'failed' ? error?.message : ''}</Alert>
        <Alert tone="success">{changePasswordStatus === 'succeeded' ? notice : ''}</Alert>
        <Button type="submit" icon="check" loading={changePasswordStatus === 'loading'}>Change password</Button>
      </form>
    </Card>
  )
}
