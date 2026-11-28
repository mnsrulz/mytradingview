import { Paper, Stack, Box, Typography } from '@mui/material';
import { useItemTooltip, useZAxis, ChartsTooltipContainer } from '@mui/x-charts';
import * as React from 'react';

export function OptionPremiumBubbleTooltip() {
  const item = useItemTooltip<'scatter'>();
  const percentileAxis = useZAxis('percentile');
  const samplesAxis = useZAxis('samples');
  const dteAxis = useZAxis('dte');
  
  const dataIndex = item?.identifier.dataIndex;
  if (!dataIndex) {
    return null;
  }

  const percentile = Number(percentileAxis?.data?.[dataIndex] ?? 0);
  const dte = Number(dteAxis?.data?.[dataIndex] ?? 0);
  const sample = Number(samplesAxis?.data?.[dataIndex] ?? 0);

  const premium = Number(item?.value.y ?? 0);
  const strike_dist = Number(item?.value.x ?? 0);

  const colorCode = (dteAxis.colorScale ? dteAxis.colorScale(dte) : '') || '';

  return (
    <ChartsTooltipContainer trigger="item">
      <OptionPremiumTooltipContent color={colorCode} dte={dte} premium={premium} premium_pct={percentile} strike_dist={strike_dist} samples={sample} />
    </ChartsTooltipContainer>
  );
}

export function OptionPremiumTooltipContent(props: { color: string, dte: number, strike_dist: number, premium_pct: number, premium: number, samples: number }) {
  const { dte, premium, premium_pct, samples, strike_dist, color } = props;
  return (
    <Paper
      elevation={0}
      sx={{
        p: 1.5,
        border: 'solid 1px',
        borderColor: 'divider',
      }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
        <Box
          sx={{
            width: 12,
            height: 12,
            borderRadius: '50%',
            backgroundColor: color,
          }}
        />
        <Typography sx={{ fontWeight: 'medium' }}>{dte} DTE</Typography>
      </Stack>
      <Stack spacing={0.5}>
        <TooltipMetricRow label="OTM %" value={`${strike_dist.toFixed(0)}%`} />
        <TooltipMetricRow
          label="Premium in %"
          value={`${premium.toFixed(0)}%`}
        />
        <TooltipMetricRow
          label="Premium Percentile %"
          value={`${premium_pct.toFixed(0)}%`}
        />
        <TooltipMetricRow
          label="Number of Samples"
          value={`${samples}`}
        />
      </Stack>
    </Paper>
  );
}

function TooltipMetricRow({ label, value }: { label: string; value: string }) {
  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}
    >
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography variant="caption" sx={{ fontWeight: 'medium' }}>
        {value}
      </Typography>
    </Stack>
  );
}
