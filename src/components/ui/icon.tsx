"use client";

import { type ComponentType, type Ref, type SVGProps } from "react";
import { HelpCircleIcon, icons, type LucideIcon, type LucideProps } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Registry for custom SVG icons. Can be extended globally or per domain.
 */
export type CustomIconComponent = ComponentType<SVGProps<SVGSVGElement>>;
const customIconRegistry: Record<string, CustomIconComponent> = {};

/**
 * Register custom SVG icons that can be referenced by name.
 */
export function registerCustomIcons(iconsMap: Record<string, CustomIconComponent>): void {
  Object.assign(customIconRegistry, iconsMap);
}

/**
 * Normalizes icon names from kebab-case, snake_case, or lowercase into Lucide PascalCase.
 * Examples: "folder-plus" -> "FolderPlus", "calendar" -> "Calendar", "building-2" -> "Building2"
 */
export function normalizeIconName(name: string): string {
  if (!name) return "";
  const cleaned = name.trim().replace(/[-_\s]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ""));
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/**
 * Resolves an icon component by name (checks custom registry first, then Lucide).
 */
export function getIconComponent(name: string): LucideIcon | CustomIconComponent | null {
  if (!name) return null;

  // 1. Check custom SVG icons registry
  if (customIconRegistry[name]) {
    return customIconRegistry[name];
  }

  // 2. Normalize and check Lucide icons
  const normalized = normalizeIconName(name);
  const LucideComponent = (icons as Record<string, LucideIcon | undefined>)[normalized];
  if (LucideComponent) {
    return LucideComponent;
  }

  return null;
}

export interface DynamicIconProps extends LucideProps {
  name: string;
  fallback?: LucideIcon | null;
  className?: string;
  ref?: Ref<SVGSVGElement>;
}

/**
 * Modern React 19 dynamic icon component that renders Lucide icons (or custom SVGs) by name string.
 * React 19 receives ref directly as a prop, eliminating legacy forwardRef wrappers.
 */
export function DynamicIcon({
  name,
  fallback = HelpCircleIcon,
  className,
  size = 18,
  ref,
  ...props
}: DynamicIconProps) {
  const Component = getIconComponent(name);

  if (!Component) {
    if (fallback) {
      const FallbackComponent = fallback;
      return (
        <FallbackComponent
          ref={ref}
          size={size}
          className={cn("text-muted-foreground", className)}
          {...props}
        />
      );
    }
    return null;
  }

  const Element = Component as ComponentType<LucideProps & { ref?: Ref<SVGSVGElement> }>;
  return <Element ref={ref} size={size} className={className} {...props} />;
}

export const Icon = DynamicIcon;
export default DynamicIcon;
