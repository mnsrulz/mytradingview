import { Wrapper } from '@/components/PremiumDistribution';
import { SymbolPageLayout } from '../../SymbolPageLayout';

export default async function Page(props: { params: Promise<{ symbol: string }> }) {
    const params = await props.params;
    const { symbol } = params;
    return (
        <SymbolPageLayout symbol={symbol} feature="options/price-distribution" featureLabel="Pricing Distribution">
            <Wrapper symbol={symbol} />
        </SymbolPageLayout>
    );
}
