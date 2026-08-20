import * as TabsPrimitive from '@radix-ui/react-tabs'
import { cn } from '@/utils/cn'

export const Tabs = TabsPrimitive.Root

export function TabsList({ className, ...props }: TabsPrimitive.TabsListProps) {
  return (
    <TabsPrimitive.List
      className={cn(
        'scrollbar-slim inline-flex h-10 items-center gap-1 overflow-x-auto rounded-lg bg-[var(--color-surface-sunken)] p-1',
        className,
      )}
      {...props}
    />
  )
}

export function TabsTrigger({ className, ...props }: TabsPrimitive.TabsTriggerProps) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        'inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3',
        'text-[13px] font-medium text-[var(--color-text-secondary)]',
        'transition-colors duration-150 ease-out',
        'hover:text-[var(--color-text)]',
        'data-[state=active]:bg-[var(--color-surface)] data-[state=active]:text-[var(--color-text)]',
        'data-[state=active]:shadow-[var(--shadow-xs)]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
        '[&_svg]:size-3.5',
        className,
      )}
      {...props}
    />
  )
}

export function TabsContent({ className, ...props }: TabsPrimitive.TabsContentProps) {
  return (
    <TabsPrimitive.Content
      className={cn(
        'mt-5 focus-visible:outline-none data-[state=active]:animate-fade-in',
        className,
      )}
      {...props}
    />
  )
}
