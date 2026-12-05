"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

/** A submit button that asks first (for tools that touch every account). */
export function ConfirmSubmit({
  message,
  className,
  children,
  ...rest
}: {
  message: string;
  className?: string;
  children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type" | "onClick" | "className" | "children">) {
  return (
    <button
      type="submit"
      className={className}
      {...rest}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
