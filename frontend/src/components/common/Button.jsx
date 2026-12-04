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
    primary: "bg-[#4A342F] text-white hover:bg-[#62565F]",

    secondary: "bg-[#C4B0B4] text-[#0B0808] hover:bg-[#B5A0A6]",

    danger: "bg-[#8F3D43] text-white hover:bg-[#753238]",

    outline: "border border-[#4A342F] text-[#4A342F] hover:bg-[#F5F1F1]",

    ghost: "text-[#4A342F] hover:bg-[#F5F1F1]",
  };

  const sizes = {
    sm: "px-3 py-2 text-xs",
    md: "px-5 py-2.5 text-sm",
    lg: "px-6 py-3 text-base",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`
        inline-flex items-center justify-center gap-2
        rounded-xl font-semibold
        transition-all duration-200
        shadow-sm
        disabled:opacity-50 disabled:cursor-not-allowed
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
