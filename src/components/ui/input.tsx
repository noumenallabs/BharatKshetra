import * as React from "react";
import styles from "./ui.module.css";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  subtle?: boolean;
}

export function Input({ subtle = false, className, ...props }: InputProps) {
  return (
    <input
      className={[styles.input, subtle ? styles.inputSubtle : "", className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  subtle?: boolean;
}

export function Select({ subtle = false, className, ...props }: SelectProps) {
  return (
    <select
      className={[styles.input, subtle ? styles.inputSubtle : "", className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  subtle?: boolean;
}

export function Textarea({
  subtle = false,
  className,
  ...props
}: TextareaProps) {
  return (
    <textarea
      className={[
        styles.input,
        styles.textarea,
        subtle ? styles.inputSubtle : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function FormField({
  label,
  htmlFor,
  hint,
  error,
  required,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={[styles.field, className].filter(Boolean).join(" ")}>
      <label htmlFor={htmlFor} className={styles.fieldLabel}>
        {label}
        {required ? <span className={styles.fieldRequired}>*</span> : null}
      </label>
      {children}
      {error ? (
        <p className={styles.fieldError} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className={styles.fieldHint}>{hint}</p>
      ) : null}
    </div>
  );
}
