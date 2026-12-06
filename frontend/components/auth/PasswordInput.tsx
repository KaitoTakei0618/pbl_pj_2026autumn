
"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface PasswordInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: "new-password" | "current-password";
  disabled?: boolean;
  minLength?: number;
  maxLength?: number;
}

export default function PasswordInput({
  id,
  label,
  value,
  onChange,
  autoComplete = "new-password",
  disabled = false,
  minLength,
  maxLength,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="auth-field">
      <label htmlFor={id}>
        {label}
      </label>

      <div className="password-input-wrapper">
        <input
          id={id}
          className="auth-input"
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          disabled={disabled}
          minLength={minLength}
          maxLength={maxLength}
          required
        />

        <button
          type="button"
          className="password-toggle"
          onClick={() => setVisible(!visible)}
          aria-label={
            visible
              ? "パスワードを非表示にする"
              : "パスワードを表示する"
          }
          disabled={disabled}
        >
          {visible ? (
            <EyeOff size={19} strokeWidth={1.5} />
          ) : (
            <Eye size={19} strokeWidth={1.5} />
          )}
        </button>
      </div>
    </div>
  );
}
