const API_BASE = (
  import.meta.env.VITE_API_URL || ''
).replace(/\/$/, '');

let token = localStorage.getItem('token');

export const getToken = () => token;

export const setToken = (t) => {
  token = t;

  if (t) {
    localStorage.setItem('token', t);
  } else {
    localStorage.removeItem('token');
  }
};

async function req(path, opts = {}) {
  const r = await fetch(`${API_BASE}/api${path}`, {
    ...opts,

    headers: {
      'Content-Type': 'application/json',
      ...(token && {
        Authorization: `Bearer ${token}`
      }),
      ...opts.headers
    },

    body: opts.body
      ? JSON.stringify(opts.body)
      : undefined
  });

  if (!r.ok) {
    throw new Error(
      (await r.json().catch(() => ({}))).error ||
      'Something went wrong'
    );
  }

  return r.json();
}

export const api = {
  get: (p) => req(p),

  post: (p, body) =>
    req(p, {
      method: 'POST',
      body
    }),

  put: (p, body) =>
    req(p, {
      method: 'PUT',
      body
    }),

  del: (p) =>
    req(p, {
      method: 'DELETE'
    })
};

export const streamUrl = (id) =>
  `${API_BASE}/api/songs/${id}/stream`;