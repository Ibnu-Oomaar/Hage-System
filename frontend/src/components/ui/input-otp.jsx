import { OTPInput, REGEXP_ONLY_DIGITS } from 'input-otp'

export function InputOTPGroup({ children }) {
  return <div className="shadcn-otp-group" role="group" aria-label="One-time password">{children}</div>
}

export function InputOTPSlot({ slot, index }) {
  return (
    <span
      className={`shadcn-otp-slot${slot.isActive ? ' otp-slot-active' : ''}`}
      aria-label={`Digit ${index + 1}${slot.char ? `: ${slot.char}` : ''}`}
    >
      <span>{slot.char || ''}</span>
      {slot.hasFakeCaret && <span className="otp-fake-caret" aria-hidden="true" />}
    </span>
  )
}

export function InputOTP({
  value,
  onChange,
  maxLength = 6,
  disabled = false,
  onComplete,
}) {
  return (
    <OTPInput
      value={value}
      onChange={onChange}
      maxLength={maxLength}
      pattern={REGEXP_ONLY_DIGITS}
      inputMode="numeric"
      autoComplete="one-time-code"
      aria-label="One-time verification code"
      disabled={disabled}
      onComplete={onComplete}
      render={({ slots }) => (
        <InputOTPGroup>
          {slots.map((slot, index) => (
            <InputOTPSlot key={index} index={index} slot={slot} />
          ))}
        </InputOTPGroup>
      )}
    />
  )
}
