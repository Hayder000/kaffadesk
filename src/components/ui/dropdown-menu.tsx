import * as React from 'react';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import { cn } from '@/lib/utils';

interface DropdownControlApi {
  registerTrigger: (node: HTMLElement | null) => void;
  registerContent: (node: HTMLDivElement | null) => void;
  onTriggerPointerDown: (pointerType: string) => void;
  onTriggerKeyDown: () => void;
  onTriggerClick: () => void;
}

const DropdownMenuControlContext = React.createContext<DropdownControlApi | null>(null);

export function DropdownMenu({
  open: controlledOpen,
  onOpenChange,
  defaultOpen = false,
  modal = false,
  ...props
}: React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Root>) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const triggerElRef = React.useRef<HTMLElement | null>(null);
  const contentElRef = React.useRef<HTMLDivElement | null>(null);
  const lastPointerTypeRef = React.useRef('mouse');
  const suppressTouchPointerToggleRef = React.useRef(false);
  const isOpen = controlledOpen ?? uncontrolledOpen;

  const setOpen = React.useCallback(
    (nextOpen: boolean) => {
      if (controlledOpen === undefined) {
        setUncontrolledOpen(nextOpen);
      }
      onOpenChange?.(nextOpen);
    },
    [controlledOpen, onOpenChange],
  );

  const handleRootOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      // Ignore Radix's immediate pointerdown toggle on touch so scroll-swiping across a trigger never pops it open
      if (suppressTouchPointerToggleRef.current) {
        suppressTouchPointerToggleRef.current = false;
        return;
      }
      setOpen(nextOpen);
    },
    [setOpen],
  );

  const registerTrigger = React.useCallback((node: HTMLElement | null) => {
    triggerElRef.current = node;
  }, []);

  const registerContent = React.useCallback((node: HTMLDivElement | null) => {
    contentElRef.current = node;
  }, []);

  const onTriggerPointerDown = React.useCallback((pointerType: string) => {
    lastPointerTypeRef.current = pointerType;
    if (pointerType !== 'mouse') {
      suppressTouchPointerToggleRef.current = true;
    }
  }, []);

  const onTriggerKeyDown = React.useCallback(() => {
    lastPointerTypeRef.current = 'keyboard';
    suppressTouchPointerToggleRef.current = false;
  }, []);

  const onTriggerClick = React.useCallback(() => {
    if (lastPointerTypeRef.current !== 'mouse' && lastPointerTypeRef.current !== 'keyboard') {
      setOpen(!isOpen);
    }
  }, [isOpen, setOpen]);

  // When non-modal, close only on genuine outside taps (not drag-scrolls) while allowing free scrolling
  React.useEffect(() => {
    if (!isOpen || modal) return;

    let startPoint: { x: number; y: number } | null = null;

    const onPointerDown = (e: PointerEvent) => {
      startPoint = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const origin = startPoint;
      startPoint = null;
      if (!origin) return;

      const moved = Math.hypot(e.clientX - origin.x, e.clientY - origin.y);
      if (moved > 10) return;

      const target = e.target as Node | null;
      if (!target) return;
      if (contentElRef.current?.contains(target)) return;
      if (triggerElRef.current?.contains(target)) return;

      setOpen(false);
    };

    const onScroll = () => {
      const triggerEl = triggerElRef.current;
      if (!triggerEl || triggerEl.closest('header')) return;
      const rect = triggerEl.getBoundingClientRect();
      // Dismiss once the trigger itself has scrolled behind the top bar or below bottom nav
      if (rect.bottom <= 56 || rect.top >= window.innerHeight - 56) {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('pointerup', onPointerUp, true);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [isOpen, modal, setOpen]);

  const contextValue = React.useMemo<DropdownControlApi>(
    () => ({
      registerTrigger,
      registerContent,
      onTriggerPointerDown,
      onTriggerKeyDown,
      onTriggerClick,
    }),
    [registerTrigger, registerContent, onTriggerPointerDown, onTriggerKeyDown, onTriggerClick],
  );

  return (
    <DropdownMenuControlContext.Provider value={contextValue}>
      <DropdownMenuPrimitive.Root
        open={isOpen}
        onOpenChange={handleRootOpenChange}
        modal={modal}
        {...props}
      />
    </DropdownMenuControlContext.Provider>
  );
}

export const DropdownMenuTrigger = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Trigger>
>(({ onPointerDown, onClick, onKeyDown, ...props }, ref) => {
  const ctx = React.useContext(DropdownMenuControlContext);

  const composedRef = React.useCallback(
    (node: React.ElementRef<typeof DropdownMenuPrimitive.Trigger> | null) => {
      ctx?.registerTrigger(node);
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ctx, ref],
  );

  return (
    <DropdownMenuPrimitive.Trigger
      ref={composedRef}
      onPointerDown={(e) => {
        ctx?.onTriggerPointerDown(e.pointerType);
        onPointerDown?.(e);
      }}
      onKeyDown={(e) => {
        ctx?.onTriggerKeyDown();
        onKeyDown?.(e);
      }}
      onClick={(e) => {
        ctx?.onTriggerClick();
        onClick?.(e);
      }}
      {...props}
    />
  );
});
DropdownMenuTrigger.displayName = DropdownMenuPrimitive.Trigger.displayName;

export const DropdownMenuGroup = DropdownMenuPrimitive.Group;

export const DropdownMenuContent = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(
  (
    {
      className,
      sideOffset = 6,
      collisionPadding = { top: 16, bottom: 72, left: 12, right: 12 },
      onPointerDownOutside,
      onFocusOutside,
      ...props
    },
    ref,
  ) => {
    const ctx = React.useContext(DropdownMenuControlContext);

    const composedRef = React.useCallback(
      (node: React.ElementRef<typeof DropdownMenuPrimitive.Content> | null) => {
        ctx?.registerContent(node);
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ctx, ref],
    );

    return (
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          ref={composedRef}
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
          onPointerDownOutside={(e) => {
            // Keep open while dragging/scrolling outside; genuine tap outside is handled in pointerup
            e.preventDefault();
            onPointerDownOutside?.(e);
          }}
          onFocusOutside={(e) => {
            e.preventDefault();
            onFocusOutside?.(e);
          }}
          className={cn(
            'z-50 max-h-[min(22rem,var(--radix-dropdown-menu-content-available-height))] min-w-[11rem] touch-pan-y overflow-y-auto overscroll-contain rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] p-1 text-[var(--text-primary)] shadow-md',
            className,
          )}
          {...props}
        />
      </DropdownMenuPrimitive.Portal>
    );
  },
);
DropdownMenuContent.displayName = DropdownMenuPrimitive.Content.displayName;

export const DropdownMenuItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Item
    ref={ref}
    className={cn(
      'relative flex min-h-9 cursor-pointer items-center gap-2 rounded-sm px-2.5 py-1.5 text-sm transition-colors outline-none select-none focus:bg-[var(--bg-subtle)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className,
    )}
    {...props}
  />
));
DropdownMenuItem.displayName = DropdownMenuPrimitive.Item.displayName;

export const DropdownMenuCheckboxItem = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.CheckboxItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.CheckboxItem>
>(({ className, children, ...props }, ref) => (
  <DropdownMenuPrimitive.CheckboxItem
    ref={ref}
    className={cn(
      'relative flex min-h-9 cursor-pointer items-center rounded-sm py-1.5 ps-8 pe-2.5 text-sm outline-none select-none focus:bg-[var(--bg-subtle)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className,
    )}
    {...props}
  >
    <span className="absolute start-2 flex h-4 w-4 items-center justify-center rounded border border-[var(--border-strong)]">
      <DropdownMenuPrimitive.ItemIndicator>
        <span className="block h-2 w-2 rounded-[2px] bg-[var(--accent-primary)]" />
      </DropdownMenuPrimitive.ItemIndicator>
    </span>
    {children}
  </DropdownMenuPrimitive.CheckboxItem>
));
DropdownMenuCheckboxItem.displayName = DropdownMenuPrimitive.CheckboxItem.displayName;

export const DropdownMenuSeparator = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Separator
    ref={ref}
    className={cn('-mx-1 my-1 h-px bg-[var(--border-default)]', className)}
    {...props}
  />
));
DropdownMenuSeparator.displayName = DropdownMenuPrimitive.Separator.displayName;

export const DropdownMenuLabel = React.forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Label
    ref={ref}
    className={cn('px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)]', className)}
    {...props}
  />
));
DropdownMenuLabel.displayName = DropdownMenuPrimitive.Label.displayName;
