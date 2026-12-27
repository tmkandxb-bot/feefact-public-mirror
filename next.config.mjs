/** @type {import("next").NextConfig} */
const nextConfig = {
  // Canonical URLs on feefact.com use trailing slashes; keep build output
  // internal links consistent with canonicals (G-1226-2 QA P2-2).
  trailingSlash: true,
};

export default nextConfig;
