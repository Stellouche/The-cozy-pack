import type {MetadataRoute} from 'next';
import {headers} from 'next/headers';
import {publicRequest, siteConfig} from '@/lib/site-config';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const {origin} = siteConfig();
  if (!origin || !publicRequest((await headers()).get('host'))) {
    return {rules: {userAgent: '*', disallow: '/'}};
  }
  // Booking pages remain crawlable so crawlers can see their noindex directive.
  return {rules: {userAgent: '*', allow: '/', disallow: '/api/'}, sitemap: origin + '/sitemap.xml'};
}
