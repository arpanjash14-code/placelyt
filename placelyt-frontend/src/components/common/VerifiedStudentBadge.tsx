import { BadgeCheck } from 'lucide-react'

interface VerifiedStudentBadgeProps {
  compact?: boolean
  className?: string
}

export function VerifiedStudentBadge({
  compact = false,
  className = '',
}: VerifiedStudentBadgeProps) {
  return (
    <span
      className={`verified-student-badge ${compact ? 'is-compact' : ''} ${className}`.trim()}
      title="Profile is 100% complete and all 5 identity & academic documents are verified"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.3rem',
        padding: compact ? '0.15rem 0.45rem' : '0.24rem 0.65rem',
        borderRadius: '999px',
        background: 'rgba(20, 184, 166, 0.16)',
        color: '#14b8a6',
        border: '1px solid rgba(20, 184, 166, 0.42)',
        fontSize: compact ? '0.72rem' : '0.78rem',
        fontWeight: 600,
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
      }}
    >
      <BadgeCheck size={compact ? 13 : 15} />
      Verified
    </span>
  )
}
