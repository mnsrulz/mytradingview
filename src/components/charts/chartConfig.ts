export const getChartOptions = (mainColor: string) => {
    return {
        autoSize: true,
        layout: {
            fontFamily: "Inter, Roboto, sans-serif",
            attributionLogo: false,
            background: {
                color: "transparent",
            },
            textColor: mainColor,
        },
        grid: {
            vertLines: {
                visible: false,
            },
            horzLines: {
                visible: false,
            },
        },
        crosshair: {
            vertLine: {
                style: 3,
                color: mainColor,
            },
            horzLine: {
                style: 3,
                color: mainColor,
            },
        }
    }
}