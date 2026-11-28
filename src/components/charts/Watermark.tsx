'use client';
import { useTheme } from "@mui/material";
import { WatermarkText } from "lightweight-charts-react-components";


export const Watermark = ({ text, color }: { text: string, color: string }) => {
    const theme = useTheme();

    return (
        <WatermarkText
            lines={[
                {
                    text,
                    color: color,
                    fontSize: 32,
                    fontFamily: theme.typography.fontFamily,
                },
            ]}
            horzAlign="center"
            vertAlign="center"
        />
    );
};
