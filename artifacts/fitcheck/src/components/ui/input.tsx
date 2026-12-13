import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-11 w-full py-1 file:border-0 file:bg-transparent file:text-sm file:font-medium border border-ink bg-paper-3 px-3 text-base text-ink placeholder:text-ink-3 outline-2 outline-transparent -outline-offset-3 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-55',
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';

export { Input };
