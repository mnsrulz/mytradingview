'use client';
import { useEffect, useMemo, useState } from "react";
import OptionsPremiumDistributionChart, { BubbleChartDataType } from "./OptionsPremiumDistributionChart";
import { runDynamicQuery } from "@/lib/socket";


export const Wrapper = (props: { symbol: string }) => {
    const { done, result } = useDynamicQuery(props.symbol, rawSql);

    const finalizedData = useMemo(() => {
        return result.map((v, ix) => {
            return {
                t: `${v.option_type}`,
                dte: v.dte_bucket,
                code: `${ix}-${v.option_type}-${v.dte_bucket}`,
                strike_dist: v.strike_dist_bucket,
                strike_dist_p: (v.option_type == 'P' ? -1.0 : 1.0) * v.strike_dist_bucket,
                premium: Number(v.current_premium),
                premium_pct: Number(v.current_premium_percentile),
                samples: v.historical_samples
            } as BubbleChartDataType
        })
    }, [result]);

    return <OptionsPremiumDistributionChart data={finalizedData as any} loading={!done} />

}

const useDynamicQuery = (symbol: string, query: string) => {
    const [result, setResult] = useState<Record<string, any>[]>([]);
    const [done, setDone] = useState(false);
    useEffect(() => {
        setDone(false);
        const ac = new AbortController();
        runDynamicQuery(symbol, query, ac.signal).then((res) => {
            setResult(res);
        }).finally(() => {
            setDone(true);
        });
        return () => ac.abort();
    }, [symbol]);

    return { result, done };
}

const rawSql = `
WITH base AS (
    SELECT
        quote_date,
        option_type,
        FLOOR(dte / 5) * 5 AS dte_bucket,
        CEIL(strike_distance_pct / 5) * 5 AS strike_dist_bucket,
        CASE
            WHEN option_type = 'P' THEN mid_price / strike_price
            ELSE mid_price / underlying_close_price
        END * 100 AS premium_pct
    FROM calc
    WHERE dte > 30
      AND strike_distance_pct > 1 --AND 100
      AND (
          (option_type = 'P' AND strike_price <= underlying_close_price)
          OR
          (option_type = 'C' AND strike_price >= underlying_close_price)
      )
),
current AS (
    SELECT
        option_type,
        dte_bucket,
        strike_dist_bucket,
        COUNT(*) AS current_samples,
        QUANTILE_CONT(premium_pct, 0.50) AS current_premium
    FROM base
    WHERE quote_date = (SELECT MAX(quote_date) FROM base)
    GROUP BY 1, 2, 3
),
history AS (
    SELECT *
    FROM base
    WHERE quote_date < (SELECT MAX(quote_date) FROM base)
)
SELECT
    c.option_type,
    c.dte_bucket,
    c.strike_dist_bucket,
    c.current_samples,
    ROUND(c.current_premium, 2) AS current_premium,
    COUNT(h.premium_pct) AS historical_samples,
    ROUND(
        100.0 * COUNT(*) FILTER (
            WHERE h.premium_pct <= c.current_premium
        ) / NULLIF(COUNT(h.premium_pct), 0),
        2
    ) AS current_premium_percentile
FROM current c
LEFT JOIN history h
    ON h.option_type = c.option_type
    AND h.dte_bucket = c.dte_bucket
    AND h.strike_dist_bucket = c.strike_dist_bucket
GROUP BY
    c.option_type,
    c.dte_bucket,
    c.strike_dist_bucket,
    c.current_samples,
    c.current_premium
ORDER BY 1, 2, 3
`