import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";

export type TeluguTextElement =
  | "span"
  | "p"
  | "div"
  | "li"
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "strong"
  | "small"
  | "option";

export type TeluguTextProps<T extends TeluguTextElement = "span"> = {
  as?: T;
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "lang" | "children">;

/**
 * Shared primitive for rendering Telugu passages with `lang="te"` (WCAG 2.2 SC 3.1.2 / H58).
 * Applies `[lang="te"]` Indic diacritic protection from `src/app/globals.css` without
 * introducing extra DOM nesting or affecting Latin-only text.
 */
export function TeluguText<T extends TeluguTextElement = "span">({
  as,
  children,
  ...rest
}: TeluguTextProps<T>) {
  const Component = (as ?? "span") as ElementType;
  return (
    <Component lang="te" {...rest}>
      {children}
    </Component>
  );
}
