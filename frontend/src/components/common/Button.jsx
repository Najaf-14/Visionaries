import { Loader2 } from "lucide-react";

function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  icon: Icon,
  onClick,
  type = "button",
  className = "",
  block = false,
  title,
}) {
  const variants = {
    primary: "button-primary",
    secondary: "button-secondary",
    danger: "button-danger",
    outline: "button-outline",
    ghost: "button-ghost",
  };

  const sizes = {
    sm: "button-sm",
    md: "button-md",
    lg: "button-lg",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`
        button
        ${variants[variant] || variants.primary}
        ${sizes[size] || sizes.md}
        ${block ? "w-full" : ""}
        ${className}
      `}
      title={title}
    >
      {loading ? (
        <Loader2 size={17} className="animate-spin" />
      ) : (
        Icon && <Icon size={17} />
      )}

      {loading ? "Working…" : children}
    </button>
  );
}

export default Button;
