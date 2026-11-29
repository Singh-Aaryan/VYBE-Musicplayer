let token = localStorage.getItem('token');
export const getToken = () => token;
export const setToken = (t) => {
  token = t;
  t ? localStorage.setItem('token', t) : localStorage.removeItem('token');
};

async function req(path, opts = {}) {
  const r = await fetch('/api' + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: opts.body && JSON.stringify(opts.body),
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Something went wrong');
  return r.json();
}

export const api = {
  get: (p) => req(p),
  post: (p, body) => req(p, { method: 'POST', body }),
  put: (p, body) => req(p, { method: 'PUT', body }),
  del: (p) => req(p, { method: 'DELETE' }),
};
export const streamUrl = (id) => `/api/songs/${id}/stream`;
