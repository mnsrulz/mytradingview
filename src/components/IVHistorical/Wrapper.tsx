'use client';
import { useOptionHistoricalVolatility } from "@/lib/socket";
import { Box, Checkbox, Divider, FormControl, FormControlLabel, InputLabel, MenuItem, Paper, Select, Skeleton, Stack, Tooltip, Typography, useMediaQuery, useTheme } from "@mui/material";
import { SymbolsSelector } from "./SymbolsSelector";
import { useExpirations } from "./hooks";
import { getDayOfYear } from 'date-fns';
import Alert from '@mui/material/Alert';
import { BasicChart } from "./BasicChart";
import { TVChart } from "./TVChart";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

const deltaOptions = [10,
    25,
    30,
    50,
    70,
    90];

const dteOptions = [0,
    1,
    7,
    14,
    21,
    30,
    45,
    50,
    60,
    90,
    120,
    180,
    360,
    400,
    480,
    1000];

export const Wrapper = (props: { symbols: string[], symbol: string, hideSymbolSelector?: boolean }) => {
    const { symbols, symbol, hideSymbolSelector } = props;
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const goToSymbol = (newSymbol: string) => {
        const segments = pathname.split('/');
        // /beta/AAL/options/iv -> symbol is at index 2
        // /options/iv/AAL -> symbol is at index 3
        const symbolIndex = segments[1] === 'beta' ? 2 : 3;
        segments[symbolIndex] = newSymbol;
        const newPath = segments.join('/');
        const fullPath = searchParams.toString() ? `${newPath}?${searchParams.toString()}` : newPath;
        router.push(fullPath);
    };

    return <IVComponent symbols={symbols} symbol={symbol} onSymbolChange={goToSymbol} hideSymbolSelector={hideSymbolSelector} />
}

const IVComponent = (props: { symbols: string[], symbol: string, onSymbolChange: (value: string) => void, hideSymbolSelector?: boolean }) => {
    const { symbols, symbol, onSymbolChange, hideSymbolSelector } = props;
    const [mode, setMode] = useState('delta');
    const [expiryMode, setExpiryMode] = useState<'fixed' | 'rolling'>('rolling');
    const [lookbackPeriod, setLookbackPeriod] = useState(180);
    const [dte, setDte] = useState(30);
    const { expirations, expiration, setExpiration, strike, setStrike } = useExpirations(symbol);
    const [delta, setDelta] = useState(25);
    const [otmPct, setOtmPct] = useState(25);
    const [showTVChart, setShowTVChart] = useState(false);
    const [disabledDataPoints, setDisabledDataPoints] = useState<string[]>([]);


    const availableStrikes = expirations.find(k => k.expiration == expiration)?.strikes || [];
    const { volatility, isLoading, hasError, error } = useOptionHistoricalVolatility(symbol, lookbackPeriod, delta, strike, otmPct, expiration, mode as 'delta' | 'strike' | 'atm' | 'otm', dte, expiryMode);
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

    return <>
        <Paper sx={{
            mb: 2,
            overflowX: 'auto',          // enable horizontal scroll
            WebkitOverflowScrolling: 'touch', // smooth scroll on iOS
            flexShrink: 0,
        }}>
            <Stack direction="row" gap={1} p={1} alignItems="center">
                {!hideSymbolSelector && (
                    <FormControl sx={{ minWidth: 125 }} size="small">
                        <SymbolsSelector symbols={symbols} symbol={symbol} handleSymbolChange={onSymbolChange} />
                    </FormControl>
                )}
                <FormControl sx={{ flexShrink: 0 }} size="small">
                    <Tooltip title={
                        <>
                            <div><b>FIXED</b>: View options based on fixed expiration date.</div>
                            <div><b>DTE</b>: View options based on rolling days to expiration.</div>
                        </>
                    }>
                        <InputLabel>Expiry</InputLabel>
                    </Tooltip>
                    <Select id="expiry-mode" value={expiryMode} label="Expiry" onChange={(e) => setExpiryMode(e.target.value)}>
                        <MenuItem key="fixed" value="fixed">FIXED</MenuItem>
                        <MenuItem key="rolling" value="rolling">DTE</MenuItem>
                    </Select>
                </FormControl>
                {
                    expiryMode == 'fixed' && <FormControl sx={{ flexShrink: 0 }} size="small">
                        <InputLabel>EXPIRY</InputLabel>
                        <Select id="expiry" value={expiration} label="EXPIRY" onChange={(e) => setExpiration(e.target.value as string)}>
                            {expirations.map((d) => (<MenuItem key={d.expiration} value={d.expiration}>{d.expiration}</MenuItem>))}
                        </Select>
                    </FormControl>
                }
                {
                    expiryMode == 'rolling' && <FormControl size="small" sx={{ flexShrink: 0 }}>
                        <InputLabel>DTE</InputLabel>
                        <Select id="dte" value={dte} label="DTE" onChange={(e) => setDte(e.target.value as number)}>
                            {dteOptions.map((dte) => <MenuItem key={dte} value={dte}>{dte}</MenuItem>)}
                        </Select>
                    </FormControl>
                }
                <FormControl sx={{ flexShrink: 0 }} size="small">
                    <Tooltip title={
                        <>
                            <div><b>DELTA</b>: View options based on delta value.</div>
                            <div><b>STRIKE</b>: View options based on fixed strike price.</div>
                            <div><b>ATM</b>: View options relative to the at-the-money strike.</div>
                        </>
                    }>
                        <InputLabel>MODE</InputLabel>
                    </Tooltip>
                    <Select id="mode" value={mode} label="MODE" onChange={(e) => setMode(e.target.value)}>
                        <MenuItem key="delta" value="delta">DELTA</MenuItem>
                        <MenuItem key="strike" value="strike">STRIKE</MenuItem>
                        <MenuItem key="atm" value="atm">ATM</MenuItem>
                        <MenuItem key="otm" value="otm">OTM</MenuItem>
                    </Select>
                </FormControl>
                {
                    mode == 'delta' && <FormControl size="small" sx={{ flexShrink: 0 }}>
                        <InputLabel>DELTA</InputLabel>
                        <Select id="delta" value={delta} label="DELTA" onChange={(e) => setDelta(e.target.value as number)}>
                            {deltaOptions.map((d) => (<MenuItem key={d} value={d}>{d}</MenuItem>))}
                        </Select>
                    </FormControl>

                }
                {
                    mode == 'strike' && <FormControl sx={{ minWidth: 80 }} size="small" >
                        <InputLabel>STRIKES</InputLabel>
                        <Select id="strike" value={strike} label="STRIKE" onChange={(e) => setStrike(e.target.value as number)}>
                            {availableStrikes.map((d) => (<MenuItem key={d} value={d}>{d}</MenuItem>))}
                        </Select>
                    </FormControl>
                }
                {
                    mode == 'otm' && <FormControl sx={{ minWidth: 80 }} size="small" >
                        <InputLabel>OTM%</InputLabel>
                        <Select id="otm" value={otmPct} label="OTM" onChange={(e) => setOtmPct(e.target.value as number)}>
                            {[5, 10, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100].map((d) => (<MenuItem key={d} value={d}>{d}</MenuItem>))}
                        </Select>
                    </FormControl>
                }
                <FormControl size="small" sx={{ flexShrink: 0 }}>
                    <InputLabel>PERIOD</InputLabel>
                    <Select id="lookback" value={lookbackPeriod} label="PERIOD" onChange={(e) => setLookbackPeriod(e.target.value as number)}>
                        <MenuItem key="ytd" value={getDayOfYear(new Date())}>YTD</MenuItem>
                        <MenuItem key="1M" value={30}>1M</MenuItem>
                        <MenuItem key="2M" value={60}>2M</MenuItem>
                        <MenuItem key="3M" value={90}>3M</MenuItem>
                        <MenuItem key="6M" value={180}>6M</MenuItem>
                        <MenuItem key="1Y" value={365}>365D</MenuItem>
                        <MenuItem key="ALL" value={99999}>ALL</MenuItem>
                    </Select>
                </FormControl>
                <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />
                {/* <Box sx={{ flexGrow: 1 }} /> */}
                <Stack direction="row" gap={isMobile ? 0.5 : 1}>
                    <FormControl size="small">
                        <FormControlLabel control={<Checkbox checked={showTVChart} onChange={(ev) => setShowTVChart(ev.target.checked)} />}
                            label="V2" />
                    </FormControl>
                </Stack>
            </Stack>
        </Paper>
        {
            hasError ? <Alert severity="error">{error}</Alert> : <Paper>
                {
                    isLoading ? <Skeleton variant="rectangular" height={360} /> :
                        <Box sx={{ width: '100%' }}>
                            {showTVChart ? <TVChart volatility={volatility} /> : <BasicChart volatility={volatility} disabledDataPoints={disabledDataPoints} setDisabledDataPoints={setDisabledDataPoints} />}
                            <Typography variant="caption" display="block" align="center" sx={{ mt: 1 }}>
                                Implied Volatility and option contract pricing for {symbol} {mode == 'delta' ? `${delta}Δ` : mode == 'atm' ? 'at-the-money' : `$${strike} strike`}
                                options {expiryMode == 'fixed' ? `expiring on ${expiration}` : `with rolling ${dte} DTE`}
                            </Typography>
                        </Box>
                }
            </Paper>
        }
    </>
}