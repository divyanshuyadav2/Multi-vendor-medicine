import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Single place to compose class names (avoids repeated clsx + twMerge calls). */
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
