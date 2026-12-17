import * as React from "react";
import styles from "./ui.module.css";

export type FrameTone = "surface" | "canvas" | "alt";
export type FramePadding = "none" | "sm" | "md" | "lg";

const toneClass: Record<FrameTone, string> = {
  surface: "",
  canvas: styles.frameCanvas,
  alt: styles.frameAlt,
};

const paddingClass: Record<FramePadding, string> = {
  none: styles.framePadNone,
  sm: styles.framePadSm,
  md: styles.framePadMd,
  lg: styles.framePadLg,
};

export interface FrameProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: FrameTone;
  padding?: FramePadding;
  strong?: boolean;
  selected?: boolean;
}

export function Frame({
  tone = "surface",
  padding = "md",
  strong = false,
  selected = false,
  className,
  ...props
}: FrameProps) {
  return (
    <div
      className={[
        styles.frame,
        toneClass[tone],
        paddingClass[padding],
        strong ? styles.frameStrong : "",
        selected ? styles.frameSelected : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}
