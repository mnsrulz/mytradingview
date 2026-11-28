import * as React from 'react';
import { scatterClasses, ScatterChart, ScatterMarkerProps } from '@mui/x-charts/ScatterChart';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { getColorPallete } from '@/lib/color';
import { ChartsText, useZAxis } from '@mui/x-charts';
import { useMemo, useState } from 'react';
import { Slider } from '@mui/material';
import { OptionPremiumBubbleTooltip } from './Tooltip';
import { useDialogs } from '@toolpad/core';
import { HistoryDialog } from './HistoryDialog';

export type BubbleChartDataType = {
  t: string,
  dte: number,
  code: string,
  strike_dist: number,
  strike_dist_p: number,
  premium: number,
  premium_pct: number,
  samples: number
}

const colorCodes = getColorPallete();

export default function OptionsPremiumDistributionChart(props: { data: BubbleChartDataType[], loading: boolean, symbol: string }) {
  const { loading, symbol } = props;
  const finalizedData = props.data;
  const uniqueBuckets = [...new Set(finalizedData.map(k => k.dte))].sort((a, b) => a - b);  //sorted DTE keys
  const maxOtm = Math.ceil((Math.max(...finalizedData.map(k => k.strike_dist)) / 10) * 10);

  const dialogs = useDialogs();

  const [otmRange, setOtmRange] = useState<[number, number]>([0, 100]);

  const [hiddenDtes, setHiddenDtes] = useState<Set<number>>(
    new Set()
  );

  const toggleDte = (dte: number) => {
    setHiddenDtes(current => {
      const next = new Set(current);

      if (next.has(dte)) {
        next.delete(dte);
      } else {
        next.add(dte);
      }

      return next;
    });
  };

  const filteredData = useMemo(
    () =>
      finalizedData.filter(item => {
        const otm = Math.abs(Number(item.strike_dist_p));

        return (
          otm >= otmRange[0] &&
          otm <= otmRange[1] &&
          !hiddenDtes.has(item.dte)
        );
      }),
    [finalizedData, otmRange, hiddenDtes],
  );

  const handleItemClick = async (args1:any, args2:any) => {
    const d = filteredData[args2.dataIndex]
    await dialogs.open(HistoryDialog, {
      symbol: symbol,
      otmPct: d.strike_dist,
      dte: d.dte,
      optionType: d.t as 'C' | 'P'
    })
  }


  return (
    <Stack sx={{ width: '100%', minWidth: 0 }}>
      <Box
        sx={{
          width: '100%',
          px: 2,
          py: 1.5,
          mb: 1,
          borderRadius: 2,
          bgcolor: 'action.hover',
        }}
      >
        <Stack spacing={0.5}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
          >
            <Typography variant="subtitle2" fontWeight={600}>
              OTM Range
            </Typography>

            <Typography
              variant="body2"
              fontWeight={600}
              color="primary.main"
              sx={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {otmRange[0]}% - {otmRange[1]}%
            </Typography>
          </Stack>

          <Slider
            size="small"
            value={otmRange}
            onChange={(_, value) =>
              setOtmRange(value as [number, number])
            }
            min={0}
            max={Math.max(maxOtm, 100)}
            step={1}
            disableSwap
            valueLabelDisplay="auto"
            valueLabelFormat={value => `${value}%`}
            sx={{
              py: 0.5,
              '& .MuiSlider-thumb': {
                width: 13,
                height: 13,
              },
              '& .MuiSlider-rail': {
                opacity: 0.3,
              },
            }}
          />

          <Stack direction="row" justifyContent="space-between">
            <Typography variant="caption" color="text.secondary">
              0%
            </Typography>
            <Typography variant="caption" color="text.secondary">
              100%
            </Typography>
          </Stack>
        </Stack>
      </Box>
      <ScatterChart
        height={600}
        //width={800}
        hideLegend
        loading={loading}
        dataset={filteredData}
        grid={{ horizontal: true, vertical: true }}
        slots={{ tooltip: OptionPremiumBubbleTooltip, marker: BubbleMarker }}
        sx={{
          [`& .${scatterClasses.series} .${scatterClasses.marker}`]: {
            fillOpacity: 0.6,
          },
        }}
        onItemClick={handleItemClick}
        xAxis={[
          {
            id: 'strike_dist',
            label: 'Strike distance (OTM)',
            // min: -otmRange[1],
            // max: otmRange[1],
            valueFormatter: (value: number) => `${Math.abs(value)}%`
          },
        ]}
        yAxis={[
          {
            id: 'premium',
            label: 'Premium Return in %'
          },
        ]}
        zAxis={[
          {
            id: 'percentile',
            dataKey: 'premium_pct'
          },
          {
            id: 'samples',
            dataKey: 'samples'
          },
          {
            id: 'dte',
            dataKey: 'dte',
            colorMap: {
              type: 'ordinal',
              values: uniqueBuckets,
              colors: colorCodes,
            },
          },
        ]}
        //hitAreaRadius="item"
        series={[
          {
            id: 'premium_percentiles',
            datasetKeys: {
              x: 'strike_dist_p', y: 'premium', id: 'code'
            },
            zAxisId: 'percentile',
            sizeAxisId: 'percentile',
            colorAxisId: 'dte',
            highlightScope: { highlight: 'item', fade: 'none' },
          },
        ]}
      >
        <ChartsText key='puts' x="25%" y="10%" style={{ textAnchor: 'middle' }} fill="grey" text="PUTS" opacity="0.25" />
        <ChartsText key='calls' x="75%" y="10%" style={{ textAnchor: 'middle' }} fill="grey" text="CALLS" opacity="0.25" />

      </ScatterChart>
      <Stack
        direction="row"
        spacing={2}
        useFlexGap
        sx={{ flexWrap: 'wrap', justifyContent: 'center' }}
      >
        {uniqueBuckets.map((dte, index) => {

          const color = colorCodes[index % colorCodes.length];
          const isDisabled = hiddenDtes.has(dte);

          return <Stack key={dte} direction={'column'} justifyContent={'space-evenly'}
            onClick={() => toggleDte(dte)}
            sx={{
              cursor: 'pointer',
              opacity: isDisabled ? 0.5 : 1,
              '&:hover': {
                opacity: 0.8,
              }
            }}>
            <Stack direction="row" alignItems="center" columnGap={1} >
              <Box width={16} height={4} sx={{ bgcolor: color, opacity: isDisabled ? 0.5 : 1 }}></Box>
              <Typography variant="caption" sx={{ color: isDisabled ? 'text.disabled' : 'text.primary' }}>{dte} DTE</Typography>
            </Stack>
          </Stack>
        })}
      </Stack>
      <Typography variant="caption" sx={{ textAlign: 'center' }}>
        Compares current option premium yields against historical distributions for equivalent DTE and strike-distance buckets.
      </Typography>
    </Stack>
  );
}



function BubbleMarker(props: ScatterMarkerProps) {
  const {
    x,
    y,
    color,
    isHighlighted,
    isFaded,
    dataIndex
  } = props;

  const percentileAxis = useZAxis('percentile');
  const percentile = Number(percentileAxis?.data?.[dataIndex] ?? 0);

  const minRadius = 1.5;
  const maxRadius = 8;

  const normalized = Math.max(0, Math.min(100, percentile)) / 100;

  const radius = minRadius + normalized * (maxRadius - minRadius);

  return (
    <circle
      cx={0}
      cy={0}
      r={radius * (isHighlighted ? 1.2 : 1)}
      transform={`translate(${x}, ${y})`}
      fill={color}
      fillOpacity={isFaded ? 0.1 : 0.8}
      stroke={color}
      strokeWidth={isHighlighted ? 1.5 : 0.5}
      strokeOpacity={isFaded ? 0.15 : 0.8}
    />
  );
}