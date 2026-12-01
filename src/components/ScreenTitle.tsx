type ScreenTitleProps = {
  title: string
  subtitle?: string
  titleId?: string
}

export function ScreenTitle({
  title,
  subtitle,
  titleId = 'screen-title',
}: ScreenTitleProps) {
  return (
    <header className="screen-title">
      <h1 id={titleId} className="screen-title__heading">
        {title}
      </h1>
      {subtitle ? <p className="screen-title__subtitle">{subtitle}</p> : null}
    </header>
  )
}
