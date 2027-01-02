/** @type {import('next').NextConfig} */
const nextConfig = {
  // set by apps/design/tools/templates.mjs so the build can live under /tpl/<slug>
  basePath: process.env.TEMPLATE_BASE || '',
  env: { TEMPLATE_BASE: process.env.TEMPLATE_BASE || '' },
  output: 'export',
  trailingSlash: true,
  devIndicators: false,
  images: { unoptimized: true },
  experimental: {
    // Keep the type check in-process on restricted Windows hosts.
    useTypeScriptCli: false,
    cpus: 2,
    workerThreads: true,
    webpackBuildWorker: false,
  },
}

export default nextConfig
