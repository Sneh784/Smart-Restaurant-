import React from 'react'

function Button({
  children,
  className = '',
  href,
  onClick,
  type = 'button',
  variant = 'primary',
  ...props
}) {
  const classes = ['button', `button--${variant}`, className].filter(Boolean).join(' ')

  if (href) {
    return <a className={classes} href={href} onClick={onClick} {...props}>{children}</a>
  }

  return <button className={classes} type={type} onClick={onClick} {...props}>{children}</button>
}

export default Button