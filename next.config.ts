import createNextIntlPlugin from 'next-intl/plugin';
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: {agentUpgrade: false},
};
export default createNextIntlPlugin()(nextConfig);
