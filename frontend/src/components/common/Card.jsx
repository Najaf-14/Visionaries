import { motion, useReducedMotion } from "framer-motion";

function Card({ children, title, description, action, className = "", as = "section" }) {
  const reduceMotion = useReducedMotion();
  const Component = motion[as] || motion.section;

  return (
    <Component
      className={`surface-card ${className}`}
      whileHover={reduceMotion ? undefined : { y: -2 }}
      transition={{ duration: 0.2 }}
    >
      {(title || description || action) && (
        <div className="card-heading">
          <div>
            {title && (
              <h2 className="card-title">{title}</h2>
            )}

            {description && (
              <p className="card-description">{description}</p>
            )}
          </div>

          {action}
        </div>
      )}

      {children}
    </Component>
  );
}

export default Card;
