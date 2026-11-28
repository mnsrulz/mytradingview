'use client';
import { useTheme } from "@mui/material";
import { useColorScheme } from '@mui/material/styles';
import { red, green, grey, orange, cyan } from '@mui/material/colors'

export const useTVChartColors = () => {
    const theme = useTheme();

    const { mode: colorMode } = useColorScheme();
    const isDarkMode = colorMode === 'dark';


    const colors = isDarkMode
        ? {
            // DARK MODE
            mainColor: theme.palette.grey[200],
            stockPriceColor: orange[300],

            callPriceColor: green[300],
            putPriceColor: red[300],

            straddlePriceColor: orange[300],

            callIVColor: green[300],
            putIVColor: red[300],
            iv30Color: cyan[200],    // reference line

            watermarkColor: grey[800],
        }
        : {
            // LIGHT MODE
            mainColor: theme.palette.grey[900],
            stockPriceColor: orange[800],

            callPriceColor: green[700],
            putPriceColor: red[700],

            straddlePriceColor: orange[800],

            callIVColor: green[700],
            putIVColor: red[700],

            iv30Color: cyan[600],    // reference line

            watermarkColor: grey[500],
        };

    return { ...colors, isDarkMode };
}