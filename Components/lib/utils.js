/**
 * Utility function to merge class names (cn = className)
 * This is a simplified version that handles Tailwind class merging
 */
export function cn(...inputs) {
  // Simple implementation: join class names with spaces
  // For production, you might want to use a library like clsx or tailwind-merge
  return inputs
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

