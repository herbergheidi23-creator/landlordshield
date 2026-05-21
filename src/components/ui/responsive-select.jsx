import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-mobile';

/**
 * Mobile-responsive Select component
 * Uses bottom sheet drawer on mobile, native Select on desktop
 */
export function ResponsiveSelect({ value, onValueChange, placeholder, children, label }) {
  const isMobile = useIsMobile();

  if (!isMobile) {
    return (
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {children}
        </SelectContent>
      </Select>
    );
  }

  const selectedChild = React.Children.toArray(children).find(
    child => child.type === SelectItem && child.props.value === value
  );

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          type="button"
          className="flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:pointer-events-none disabled:opacity-50 [&>span]:line-clamp-1"
        >
          <span>{selectedChild?.props.children || placeholder}</span>
        </button>
      </SheetTrigger>
      <SheetContent side="bottom" className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{label || placeholder}</SheetTitle>
        </SheetHeader>
        <div className="py-4 space-y-1">
          {React.Children.toArray(children).map((child) => {
            if (child.type === SelectItem) {
              return (
                <button
                  key={child.props.value}
                  onClick={() => onValueChange(child.props.value)}
                  className={`flex w-full items-center rounded-md px-3 py-3 text-sm ${
                    value === child.props.value
                      ? 'bg-primary text-primary-foreground'
                      : 'hover:bg-muted'
                  }`}
                >
                  {child.props.children}
                </button>
              );
            }
            return null;
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}