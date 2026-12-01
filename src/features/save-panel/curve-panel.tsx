'use client'

import type { FC } from 'react'
import type { CurveAdjustments, CurveChannel, CurvePoints } from '@shared/lib/color-adjustments'
import { useI18n } from '@shared/i18n/use-i18n'
import { cn } from '@shared/lib/utils'
import { CurveEditor } from './curve-editor'

type CurvePanelProps = {
    curves: CurveAdjustments
    channel: CurveChannel
    onChannelChange: (channel: CurveChannel) => void
    onChange: (channel: CurveChannel, points: CurvePoints) => void
}

const CHANNEL_OPTIONS = [
    { value: 'rgb', labelKey: 'adjust.curve.rgb', color: '#171717' },
    { value: 'red', labelKey: 'adjust.curve.red', color: '#d94848' },
    { value: 'green', labelKey: 'adjust.curve.green', color: '#3f9a5d' },
    { value: 'blue', labelKey: 'adjust.curve.blue', color: '#4b74d0' },
] as const

export const CurvePanel: FC<CurvePanelProps> = ({ curves, channel, onChannelChange, onChange }) => {
    const { t } = useI18n()
    const activeOption = CHANNEL_OPTIONS.find((option) => option.value === channel) ?? CHANNEL_OPTIONS[0]
    const channelLabel = t(activeOption.labelKey)

    return (
        <div className='space-y-2'>
            <div role='group' aria-label={t('adjust.curve.channel')} className='grid grid-cols-4 overflow-hidden rounded-[2px] border border-border'>
                {CHANNEL_OPTIONS.map((option) => (
                    <button
                        key={option.value}
                        type='button'
                        aria-pressed={channel === option.value}
                        onClick={() => onChannelChange(option.value)}
                        className={cn(
                            'flex h-7 items-center justify-center gap-1.5 border-r border-border text-[9px] font-medium tracking-[0.06em] uppercase transition-colors last:border-r-0',
                            channel === option.value ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                        )}>
                        <span className='size-1.5 rounded-full' style={{ backgroundColor: option.color }} />
                        {t(option.labelKey)}
                    </button>
                ))}
            </div>

            <CurveEditor
                points={curves[channel]}
                color={activeOption.color}
                label={`${channelLabel} ${t('adjust.curve.graph')}`}
                getPointLabel={(index) => `${channelLabel} ${t('adjust.curve.point', { index: index + 1 })}`}
                onChange={(points) => onChange(channel, points)}
            />

            <p className='text-[9px] leading-3 text-muted-foreground'>{t('adjust.curve.hint')}</p>
        </div>
    )
}
