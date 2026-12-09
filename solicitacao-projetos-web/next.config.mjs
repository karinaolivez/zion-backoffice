/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [{ source: '/tech-board', destination: '/kanban', permanent: false }];
  },
};

export default nextConfig;
