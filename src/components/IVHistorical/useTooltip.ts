import { useCallback, useRef, useState, useMemo, useEffect } from "react";
import type { MouseEventParams, Time } from "lightweight-charts";
import { VolatilityResponse } from "@/lib/socket";

interface TooltipPosition {
    x: number;
    y: number;
}

interface ChartTooltipState<T> {
    show: boolean;
    position: TooltipPosition;
    data: T | null;
}

interface Options<T> {
    getData: (time: Time) => T | null;
    offset?: number;
    position?: 'top' | 'bottom';
}

export function useChartCrosshairTooltip<T>({
    getData,
    offset = 14,
    position = 'bottom',
}: Options<T>) {
    const getDataRef = useRef(getData);

    useEffect(() => {
        getDataRef.current = getData;
    }, [getData]);

    const [tooltip, setTooltip] = useState<ChartTooltipState<T>>({
        show: false,
        position: { x: 0, y: 0 },
        data: null,
    });

    const lastKey = useRef<string | null>(null);

    const onCrosshairMove = useCallback(
        (param: MouseEventParams<Time>) => {
            if (
                param.time === undefined ||
                param.point === undefined ||
                param.point.x <= 0 ||
                param.point.y <= 0
            ) {
                lastKey.current = null;
                setTooltip(prev => prev.show
                    ? { ...prev, show: false, data: null }
                    : prev
                );
                return;
            }

            const key = String(param.time);

            if (lastKey.current === key) return;
            lastKey.current = key;

            const data = getDataRef.current(param.time);

            if (data === null) {
                setTooltip(prev => ({ ...prev, show: false, data: null }));
                return;
            }

            setTooltip({
                show: true,
                data,
                position: {
                    x: param.point.x + offset,
                    y: param.point.y + (position === 'top' ? -offset : offset),
                },
            });
        },
        [offset, position],
    );

    return { onCrosshairMove, tooltip };
}

type OptionsPricingTooltipData = {
    show: boolean;
    time: string;
    spotPrice: number;
    callPrice: number;
    putPrice: number;
    straddle: number;
    callStrike: number;
    putStrike: number;
    position: { x: number; y: number };
};

export const useOptionsPricingTooltip = (
    volatility: VolatilityResponse & { straddle: number[] },
) => {
    const getData = useCallback((time: Time) => {
        const ix = volatility.dt.indexOf(time as string);

        if (ix === -1) return null;

        return {
            time: time as string,
            spotPrice: volatility.close[ix],
            callPrice: volatility.cp[ix],
            putPrice: volatility.pp[ix],
            straddle: volatility.straddle[ix],
            callStrike: volatility.cs[ix],
            putStrike: volatility.ps[ix],
        };
    }, [volatility]);

    return useChartCrosshairTooltip({ getData, position: 'bottom' });
};

// export const useOptionsPricingTooltip = (
//     volatility: VolatilityResponse & { straddle: number[] },
// ) => {
//     const volRef = useRef(volatility);
//     useEffect(() => { volRef.current = volatility; }, [volatility]);

//     const emptyData = useMemo<OptionsPricingTooltipData>(() => ({
//         show: false,
//         time: "",
//         spotPrice: 0,
//         callPrice: 0,
//         putPrice: 0,
//         straddle: 0,
//         callStrike: 0,
//         putStrike: 0,
//         position: { x: 0, y: 0 },
//     }), []);
//     const [tooltipData, setTooltipData] = useState<OptionsPricingTooltipData>(emptyData);
//     const lastKey = useRef<string | null>(null);

//     const onCrosshairMove = useCallback(
//         (param: MouseEventParams<Time>) => {
//             if (
//                 param.time === undefined ||
//                 param.point === undefined ||
//                 param.point.x <= 0 ||
//                 param.point.y <= 0
//             ) {
//                 if (lastKey.current !== null) {
//                     lastKey.current = null;
//                     setTooltipData(emptyData);
//                 }
//                 return;
//             }

//             const vol = volRef.current;
//             const timeStr = param.time as string;
//             const ix = vol.dt.indexOf(timeStr);
//             if (ix === -1) {
//                 if (lastKey.current !== null) {
//                     lastKey.current = null;
//                     setTooltipData(emptyData);
//                 }
//                 return;
//             }

//             const key = `${timeStr}:${ix}`;
//             if (lastKey.current === key) return;
//             lastKey.current = key;

//             setTooltipData({
//                 show: true,
//                 time: timeStr,
//                 spotPrice: vol.close[ix],
//                 callPrice: vol.cp[ix],
//                 putPrice: vol.pp[ix],
//                 straddle: vol.straddle[ix],
//                 callStrike: vol.cs[ix],
//                 putStrike: vol.ps[ix],
//                 position: {
//                     x: param.point.x + 14,
//                     y: param.point.y + 14,
//                 },
//             });
//         },
//         [emptyData]
//     );

//     return { onCrosshairMove, tooltipData };
// };
