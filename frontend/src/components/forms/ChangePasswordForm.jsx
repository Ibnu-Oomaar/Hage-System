import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import Button from '../common/Button.jsx'
import Card, { CardTitle } from '../common/Card.jsx'
import { Alert } from '../feedback/States.jsx'
import { TextField } from './Fields.jsx'

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' }

/** `slice` is the profile slice key; `changePassword` and `clearFeedback` come from it. */
export default function ChangePasswordForm({ slice, changePassword, clearFeedback, googleOnly, resetPath }) {
  const dispatch = useDispatch()
  const { changePasswordStatus, notice, error } = useSelector((state) => state[slice])
  const [values, setValues] = useState(EMPTY)
  const [visible, setVisible] = useState(false)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    dispatch(clearFeedback())
  }, [clearFeedback, dispatch])

  const field = (name, label, autoComplete) => (
    <TextField
      label={label}
      type={visible ? 'text' : 'password'}
      autoComplete={autoComplete}
      required
      value={values[name]}
      onChange={(event) => setValues({ ...values, [name]: event.target.value })}
    />
  )

  async function submit(event) {
    event.preventDefault()
    setProblem('')
    if (values.newPassword.length < 8) return setProblem('Your new password needs at least 8 characters.')
    if (values.newPassword !== values.confirmPassword) return setProblem('The new password and confirmation do not match.')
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
        <CardTitle>Password</CardTitle>
        <p className="text-sm leading-6 text-muted">
          You sign in with Google, so this account has no HAGE password. To add one, use{' '}
          <Link to={resetPath} className="text-primary underline">password reset</Link>.
        </p>
      </Card>
    )
  }

  return (
    <Card>
      <CardTitle>Change password</CardTitle>
      <form className="space-y-3" onSubmit={submit} noValidate>
        {field('currentPassword', 'Current password', 'current-password')}
        {field('newPassword', 'New password', 'new-password')}
        {field('confirmPassword', 'Confirm new password', 'new-password')}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-[var(--brand-purple)]" checked={visible} onChange={() => setVisible(!visible)} />
          Show passwords
        </label>
        <Alert tone="error">{problem || (changePasswordStatus === 'failed' ? error?.message : '')}</Alert>
        <Alert tone="success">{changePasswordStatus === 'succeeded' ? notice : ''}</Alert>
        <Button type="submit" loading={changePasswordStatus === 'loading'}>Change password</Button>
      </form>
    </Card>
  )
}
