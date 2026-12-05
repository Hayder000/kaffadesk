import * as React from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SelectControlState {
  isOpen: boolean;
  markOutsideDismiss: () => void;
}

const SelectControlContext = React.createContext<SelectControlState>({
  isOpen: false,
  markOutsideDismiss: () => {},
});

export function Select({
  open: controlledOpen,
  onOpenChange,
  defaultOpen = false,
  ...props
}: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Root>) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const lastDismissedAtRef = React.useRef(0);
  const isOpen = controlledOpen ?? uncontrolledOpen;

  const markOutsideDismiss = React.useCallback(() => {
    lastDismissedAtRef.current = performance.now();
  }, []);

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      // Prevent touch click-through right after an outside tap (e.g. tapping the trigger) closes the select
      if (nextOpen && performance.now() - lastDismissedAtRef.current < 280) {
        return;
      }
      if (controlledOpen === undefined) {
        setUncontrolledOpen(nextOpen);
      }
      onOpenChange?.(nextOpen);
    },
    [controlledOpen, onOpenChange],
  );

  const contextValue = React.useMemo(
    () => ({ isOpen, markOutsideDismiss }),
    [isOpen, markOutsideDismiss],
  );

  return (
    <SelectControlContext.Provider value={contextValue}>
      <SelectPrimitive.Root open={isOpen} onOpenChange={handleOpenChange} {...props} />
    </SelectControlContext.Provider>
  );
}

export const SelectGroup = SelectPrimitive.Group;
export const SelectValue = SelectPrimitive.Value;

export const SelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    className={cn(
      'flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-start text-base text-[var(--text-primary)] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 md:h-9 md:text-sm',
      className,
    )}
    {...props}
  >
    <span className="truncate">{children}</span>
    <SelectPrimitive.Icon asChild>
      <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
));
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

export const SelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(
  (
    {
      className,
      children,
      position = 'popper',
      collisionPadding = { top: 16, bottom: 72, left: 12, right: 12 },
      ...props
    },
    ref,
  ) => {
    const { isOpen, markOutsideDismiss } = React.useContext(SelectControlContext);
    return (
      <SelectPrimitive.Portal>
        <>
          {isOpen ? (
            <div
              aria-hidden="true"
              onPointerDown={markOutsideDismiss}
              className="pointer-events-auto fixed inset-0 z-40 cursor-pointer"
            />
          ) : null}
          <SelectPrimitive.Content
            ref={ref}
            position={position}
            collisionPadding={collisionPadding}
            className={cn(
              'relative z-50 max-h-[min(18rem,var(--radix-select-content-available-height))] min-w-[8rem] overflow-hidden rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-md',
              position === 'popper' && 'w-[var(--radix-select-trigger-width)]',
              className,
            )}
            {...props}
          >
            <SelectPrimitive.Viewport className="max-h-[min(18rem,var(--radix-select-content-available-height))] touch-pan-y overflow-y-auto overscroll-contain p-1">
              {children}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </>
      </SelectPrimitive.Portal>
    );
  },
);
SelectContent.displayName = SelectPrimitive.Content.displayName;

export const SelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      'relative flex min-h-9 w-full cursor-pointer items-center rounded-sm py-1.5 ps-8 pe-3 text-start text-sm outline-none select-none focus:bg-[var(--bg-subtle)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className,
    )}
    {...props}
  >
    <span className="absolute start-2.5 flex h-3.5 w-3.5 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <Check className="h-4 w-4 text-[var(--accent-ink)]" aria-hidden="true" />
      </SelectPrimitive.ItemIndicator>
    </span>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
));
SelectItem.displayName = SelectPrimitive.Item.displayName;
