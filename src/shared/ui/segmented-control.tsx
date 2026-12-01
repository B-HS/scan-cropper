import { cn } from '@shared/lib/utils'

type SegmentedControlProps<T extends string> = {
    options: readonly { value: T; label: string }[]
    value: T
    onChange: (value: T) => void
    ariaLabel: string
    disabled?: boolean
}

export const SegmentedControl = <T extends string>({ options, value, onChange, ariaLabel, disabled = false }: SegmentedControlProps<T>) => (
    <div role='group' aria-label={ariaLabel} className='inline-flex items-center gap-0.5 rounded-lg border border-border/70 bg-muted/70 p-0.5'>
        {options.map((option) => (
            <button
                key={option.value}
                type='button'
                aria-pressed={option.value === value}
                disabled={disabled}
                onClick={() => onChange(option.value)}
                className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors disabled:opacity-50',
                    option.value === value ? 'bg-card text-foreground shadow-sm ring-1 ring-border/60' : 'hover:text-foreground',
                )}>
                {option.label}
            </button>
        ))}
    </div>
)
