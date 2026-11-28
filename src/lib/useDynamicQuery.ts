'use client';
import { useEffect, useState } from "react";
import { runDynamicQuery } from "@/lib/socket";

export type DynamicQueryRow = Record<string, any>;

/**
 * Runs a dynamic SQL query for the given symbol.
 * Pass `null` as the query to skip execution (e.g. when a detail panel is closed).
 */
export const useDynamicQuery = <T = DynamicQueryRow>(symbol: string, query: string | null) => {
    const [result, setResult] = useState<T[]>([]);
    const [done, setDone] = useState(!query);
    const [error, setError] = useState<string | undefined>(undefined);

    useEffect(() => {
        if (!query) {
            setResult([]);
            setDone(true);
            setError(undefined);
            return;
        }

        const ac = new AbortController();
        setResult([]);
        setDone(false);
        setError(undefined);

        runDynamicQuery(symbol, query, ac.signal)
            .then((res) => {
                if (ac.signal.aborted) return;
                setResult(res as T[]);
            })
            .catch((err: unknown) => {
                if (ac.signal.aborted) return;
                setError(err instanceof Error ? err.message : String(err));
            })
            .finally(() => {
                if (!ac.signal.aborted) setDone(true);
            });

        return () => ac.abort();
    }, [symbol, query]);

    return { result, done, error };
};
