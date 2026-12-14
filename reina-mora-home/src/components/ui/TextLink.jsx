import { Link } from 'react-router-dom'
import { cn } from '../../utils/cn'

const VARIANTS = {
  solid: 'btn btn-solid',
  outline: 'btn btn-outline',
  cream: 'btn btn-cream',
}

/**
 * Link de texto subrayado (acción principal del sistema).
 * `to` para rutas internas, `href` para enlaces externos.
 * `variant` ('solid' | 'outline' | 'cream') lo muestra con aspecto de botón.
 */
export default function TextLink({ to, href, uppercase = false, variant, className, children, ...props }) {
  const classes = VARIANTS[variant] ? cn(VARIANTS[variant], className) : cn('link', uppercase && 'label', className)

  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    )
  }

  return (
    <Link to={to} className={classes} {...props}>
      {children}
    </Link>
  )
}
