import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { CodeScreen } from "./CodeScreen.tsx";

declare module "react" {
  interface CSSProperties { [name: `--${string}`]: string }
}

export const openCodeScreen = (box: HTMLElement, name: string, files: Record<string, string>) =>
  createRoot(box).render(<StrictMode><CodeScreen name={name} start={new Map(Object.entries(files))} /></StrictMode>);
