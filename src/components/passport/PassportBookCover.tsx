interface PassportBookCoverProps {
  readonly className?: string
}

export function PassportBookCover({ className }: PassportBookCoverProps) {
  return (
    <div className={`passport-object__book ${className ?? ''}`.trim()}>
      <small>NEXORA<span className="passport-object__brand-dot">.</span></small>
      <span><i /><b>NXR</b></span>
      <em>PASSPORT</em>
    </div>
  )
}
