import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import {OptionPremiumTooltipContent} from '../components/PremiumDistribution/Tooltip';

const meta = {
  title: 'Option Premium Bubble Tooltip Content',
  component: OptionPremiumTooltipContent,
  args: { dte: 30, premium: 100, premium_pct: 76, samples: 19, strike_dist: 10, color: '#096528'},
} satisfies Meta<typeof OptionPremiumTooltipContent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  
};