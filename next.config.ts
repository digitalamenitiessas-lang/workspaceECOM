import type { NextConfig } from 'next'

const config: NextConfig = {
  serverExternalPackages: ['@electric-sql/pglite'],
  // Los adjuntos pasan por el proxy de acceso: hasta 60 MB por envío
  experimental: { proxyClientMaxBodySize: '64mb' },
}

export default config
