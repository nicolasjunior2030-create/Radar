/** Resolve caminhos de /public respeitando o `base` do Vite; URLs absolutas passam direto. */
export const asset = (path?: string | null) => {
  if (!path) return undefined;
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) return path;
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
};
