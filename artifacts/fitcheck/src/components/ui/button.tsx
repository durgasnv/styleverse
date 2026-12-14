import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';
import { cva, type VariantProps } from 'class-variance-authority';

// Controls sit on a hard ink offset and press down into it.
const pressed =
  'shadow-hard-sm transition-[translate,box-shadow] duration-(--dur-micro) ease-out hover:translate-px hover:shadow-[1px_1px_0_var(--color-ink)] active:translate-0.5 active:shadow-none motion-reduce:transition-none';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-body text-[0.9375rem] leading-none font-medium no-underline disabled:translate-0 disabled:cursor-not-allowed disabled:opacity-55 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: `bg-accent text-accent-ink ${pressed}`,
        destructive: `bg-error text-paper-3 ${pressed}`,
        outline: `border border-ink bg-paper-3 text-ink ${pressed}`,
        secondary: 'bg-ink text-paper-3 hover:bg-ink-2 active:bg-ink-3',
        ghost: 'hover:bg-paper-4 active:bg-rule-2',
        link: 'underline underline-offset-4 hover:decoration-2',
      },
      size: {
        default: 'min-h-11 px-5',
        sm: 'min-h-10 px-3.5 text-sm',
        lg: 'min-h-13 px-7',
        icon: 'size-11',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
