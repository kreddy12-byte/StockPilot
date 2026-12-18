import { Link } from "react-router-dom";

const variants = {
  primary: "bg-brand text-white hover:bg-brand-hover",
  secondary: "border border-slate-300 bg-white text-navy hover:bg-slate-50",
  danger: "bg-red-700 text-white hover:bg-red-800",
  dangerQuiet: "border border-red-200 bg-white text-red-800 hover:bg-red-50",
};

export function buttonClass(variant = "primary") {
  return `inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:opacity-60 ${variants[variant]}`;
}

export const textLinkClass =
  "rounded text-sm font-medium text-brand hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

export function Button({ variant = "primary", className = "", type = "button", ref, ...props }) {
  return <button ref={ref} type={type} className={`${buttonClass(variant)} ${className}`} {...props} />;
}

export default Button;

export function ButtonLink({ variant = "primary", className = "", ...props }) {
  return <Link className={`${buttonClass(variant)} ${className}`} {...props} />;
}
