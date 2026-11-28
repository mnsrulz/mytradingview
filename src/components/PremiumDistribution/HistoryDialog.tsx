'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
    Box,
    Button,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Grow,
    Stack,
    Tab,
    Tabs,
    Typography,
} from '@mui/material'
import SaveIcon from '@mui/icons-material/Save'
import { DialogProps } from '@toolpad/core/useDialogs'
import { useOptionHistoricalVolatility, VolatilityResponse } from '@/lib/socket'
import { useTVChartColors } from '@/lib/useTVChartColors'
import { getChartOptions } from '../charts/chartConfig'
import { Chart, LineSeries, Pane, TimeScale, TimeScaleFitContentTrigger } from 'lightweight-charts-react-components'
import { Watermark } from '../charts/Watermark'
import { useChartCrosshairTooltip, useOptionsPricingTooltip } from '../IVHistorical/useTooltip'
import { Time } from 'lightweight-charts'


export function HistoryDialog({
    payload,
    open,
    onClose,
}: DialogProps<{ symbol: string, otmPct: number, dte: number, optionType: 'C' | 'P' }, { out: string } | undefined>) {
    const { dte, otmPct, symbol, optionType } = payload

    const { volatility, error, isLoading } = useOptionHistoricalVolatility(symbol, 1000, 0, 0, otmPct, '', 'otm', dte, 'rolling')


    return (
        <Dialog open={open} maxWidth="md" fullWidth onClose={() => onClose(undefined)}>
            <DialogTitle>{symbol} - {otmPct}% OTM {optionType == 'C' ? 'CALL' : 'PUT'} {dte} DTE</DialogTitle>
            <DialogContent dividers>
                {isLoading && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                        <CircularProgress />
                    </Box>
                )}

                {error && (
                    <Typography variant="body2" color="error.main" sx={{ py: 2 }}>
                        {error}
                    </Typography>
                )}

                {!isLoading && !error && (
                    <TVChart volatility={volatility} optionType={optionType} />
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={() => onClose(undefined)}>Close</Button>
            </DialogActions>
        </Dialog>
    )
}

const useHistoricalOptionsTooltip = (
    volatility: VolatilityResponse,
) => {
    const getData = useCallback((time: Time) => {
        const ix = volatility.dt.indexOf(time as string);

        if (ix === -1) return null;

        return {
            time: time as string,
            spotPrice: volatility.close[ix],
            callPrice: volatility.cp[ix],
            putPrice: volatility.pp[ix],
            callStrike: volatility.cs[ix],
            putStrike: volatility.ps[ix],
            expiry: volatility.expiry[ix]
        };
    }, [volatility]);

    return useChartCrosshairTooltip({ getData, position: 'bottom' });
};



const TVChart = ({ volatility, optionType }: { volatility: VolatilityResponse, optionType: 'C' | 'P' }) => {
    const { mainColor, callIVColor, putIVColor, callPriceColor, iv30Color, isDarkMode, putPriceColor, stockPriceColor, watermarkColor } = useTVChartColors();
    const { onCrosshairMove, tooltip } = useHistoricalOptionsTooltip(volatility);
    const tooltipData = tooltip.data;
    const chartOptions = getChartOptions(mainColor);

    const containerProps = useMemo(() => ({
        style: {
            flexGrow: 1,
            height: 540,
            position: 'relative' as const,
        }
    }), []);

    return <Chart
        onCrosshairMove={onCrosshairMove}
        options={chartOptions}
        containerProps={containerProps}>
        {/* <LineSeries data={data} /> */}
        <Pane stretchFactor={3}>
            <LineSeries options={{
                color: stockPriceColor,
                lineWidth: 2
            }} data={volatility.dt.map((k, ix) => ({ time: k, value: volatility.close[ix] }))} />
            <Watermark color={watermarkColor} text="Stock Pricing" />
        </Pane>
        <Pane stretchFactor={2}>
            <LineSeries data={volatility.dt.map((k, ix) => ({ time: k, value: optionType == 'C' ? volatility.cp[ix] : volatility.pp[ix] }))}
                options={{
                    priceLineVisible: false,
                    color: optionType == 'C' ? callPriceColor : putPriceColor,
                    lineWidth: 2,
                    priceScaleId: "right",
                }} />
            <Watermark color={watermarkColor} text="Options Pricing" />
        </Pane>
        <Pane stretchFactor={2}>
            <LineSeries data={volatility.dt.map((k, ix) => ({ time: k, 
                        value: optionType == 'C' ? 
                                    (volatility.cp[ix]/volatility.close[ix])*100 : 
                                    (volatility.pp[ix]/volatility.ps[ix])*100 }))}
                options={{
                    priceLineVisible: false,
                    color: optionType == 'C' ? callPriceColor : putPriceColor,
                    lineWidth: 2,
                    priceScaleId: "right",
                }} />
            <Watermark color={watermarkColor} text="Options Premium Yield (%)" />
        </Pane>
        <Pane stretchFactor={2}>
            <LineSeries data={volatility.dt.map((k, ix) => ({ time: k, value: optionType == 'C' ? volatility.cv[ix] : volatility.pv[ix] }))}
                options={{
                    priceLineVisible: false,
                    color: optionType == 'C' ? callIVColor : putIVColor,
                    lineWidth: 2,
                    priceScaleId: "right",
                }} />
            <Watermark color={watermarkColor} text="IV" />
        </Pane>
        <Pane stretchFactor={2}>
            <LineSeries data={volatility.dt.map((k, ix) => ({ time: k, value: volatility.iv30[ix] }))}
                options={{
                    priceLineVisible: false,
                    color: iv30Color,
                    lineWidth: 2,
                    priceScaleId: "right",
                }} />
            <Watermark color={watermarkColor} text="IV30" />
        </Pane>
        <Grow in={tooltip.show} timeout={{ enter: 300 }}>
            <Box
                sx={{
                    position: 'absolute',
                    top: tooltip.position.y,
                    left: tooltip.position.x,
                    zIndex: 10,
                    bgcolor: isDarkMode ? 'grey.900' : 'white',
                    color: isDarkMode ? 'grey.100' : 'grey.900',
                    borderRadius: 1,
                    px: 1.5,
                    py: 1,
                    boxShadow: 2,
                    pointerEvents: 'none',
                    minWidth: 160,
                }}
            >
                <Typography variant="caption" sx={{ opacity: 0.7 }}>{tooltipData?.time} ${tooltipData?.spotPrice}</Typography>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mt: 0.5 }}>
                    <Typography variant="body2" sx={{ color: callPriceColor }}>Expiry</Typography>
                    <Typography variant="body2" fontWeight="bold">{tooltipData?.expiry}</Typography>
                </Box>
                {optionType == 'C' && <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mt: 0.5 }}>
                    <Typography variant="body2" sx={{ color: callPriceColor }}>Call</Typography>
                    <Typography variant="body2" fontWeight="bold">${tooltipData?.callPrice.toFixed(2)}</Typography>
                    <Typography variant="body2" sx={{ color: callPriceColor, opacity: 0.7 }}>${tooltipData?.callStrike.toFixed(0)}</Typography>
                </Box>
                }
                {optionType == 'P' && <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                    <Typography variant="body2" sx={{ color: putPriceColor }}>Put</Typography>
                    <Typography variant="body2" fontWeight="bold">${tooltipData?.putPrice.toFixed(2)}</Typography>
                    <Typography variant="body2" sx={{ color: putPriceColor, opacity: 0.7 }}>${tooltipData?.putStrike.toFixed(0)}</Typography>
                </Box>
                }
            </Box>
        </Grow>
        <TimeScale>
            <TimeScaleFitContentTrigger deps={[]} />
        </TimeScale>
    </Chart>
}