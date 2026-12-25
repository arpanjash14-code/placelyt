export interface PasswordEvaluation {
  hasMinimumLength: boolean
  hasUppercase: boolean
  hasLowercase: boolean
  hasNumber: boolean
  hasSpecialCharacter: boolean
  isValid: boolean
  level: 0 | 1 | 2 | 3 | 4
  label: '' | 'Weak' | 'Fair' | 'Good' | 'Strong'
  tone: '' | 'weak' | 'fair' | 'good' | 'strong'
}

export function evaluatePassword(password: string): PasswordEvaluation {
  const hasMinimumLength = password.length >= 8
  const hasUppercase = /[A-Z]/.test(password)
  const hasLowercase = /[a-z]/.test(password)
  const hasNumber = /[0-9]/.test(password)
  const hasSpecialCharacter = /[^A-Za-z0-9]/.test(password)

  const isValid =
    hasMinimumLength &&
    hasUppercase &&
    hasLowercase &&
    hasNumber &&
    hasSpecialCharacter

  if (password.length === 0) {
    return {
      hasMinimumLength,
      hasUppercase,
      hasLowercase,
      hasNumber,
      hasSpecialCharacter,
      isValid,
      level: 0,
      label: '',
      tone: '',
    }
  }

  const metCount = [
    hasMinimumLength,
    hasUppercase,
    hasLowercase,
    hasNumber,
    hasSpecialCharacter,
  ].filter(Boolean).length

  if (!hasMinimumLength || metCount <= 2) {
    return {
      hasMinimumLength,
      hasUppercase,
      hasLowercase,
      hasNumber,
      hasSpecialCharacter,
      isValid,
      level: 1,
      label: 'Weak',
      tone: 'weak',
    }
  }

  if (metCount <= 4) {
    return {
      hasMinimumLength,
      hasUppercase,
      hasLowercase,
      hasNumber,
      hasSpecialCharacter,
      isValid,
      level: 2,
      label: 'Fair',
      tone: 'fair',
    }
  }

  if (password.length < 12) {
    return {
      hasMinimumLength,
      hasUppercase,
      hasLowercase,
      hasNumber,
      hasSpecialCharacter,
      isValid,
      level: 3,
      label: 'Good',
      tone: 'good',
    }
  }

  return {
    hasMinimumLength,
    hasUppercase,
    hasLowercase,
    hasNumber,
    hasSpecialCharacter,
    isValid,
    level: 4,
    label: 'Strong',
    tone: 'strong',
  }
}

interface PasswordStrengthMeterProps {
  password: string
}

export function PasswordStrengthMeter({
  password,
}: PasswordStrengthMeterProps) {
  const evaluation = evaluatePassword(password)

  if (evaluation.level === 0) {
    return null
  }

  return (
    <div
      className="auth-strength"
      aria-live="polite"
      aria-label={`Password strength: ${evaluation.label}`}
    >
      <div className="auth-strength-header">
        <span className="auth-strength-title">Password strength</span>
        <span className="auth-strength-status">
          <span className={`auth-strength-label ${evaluation.tone}`}>
            {evaluation.label}
          </span>
          {evaluation.tone === 'good' && (
            <span className="auth-strength-hint">· 12+ chars for Strong</span>
          )}
        </span>
      </div>
      <div className="auth-strength-bars" aria-hidden="true">
        {[1, 2, 3, 4].map((segment) => (
          <span
            key={segment}
            className={`auth-strength-bar ${
              segment <= evaluation.level ? `active ${evaluation.tone}` : ''
            }`}
          />
        ))}
      </div>
    </div>
  )
}
