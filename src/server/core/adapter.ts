import { isProductionEnvironment } from './environment';

export function adaptHandler(expressHandler: (req: any, res: any) => Promise<any> | any) {
  return async (c: any) => {
    let bodyObj: any = null;
    const method = c.req.method;
    if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
      try {
        bodyObj = await c.req.json();
      } catch (e) {
        try {
          bodyObj = await c.req.parseBody();
        } catch (e2) {}
      }
    }

    const rawHeaders = c.req.header() || {};
    const normalizedHeaders: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawHeaders)) {
      if (typeof v === 'string') {
        normalizedHeaders[k.toLowerCase()] = v;
        normalizedHeaders[k] = v;
      }
    }

    const cookieHeader = c.req.header('cookie') || '';
    const cookies: Record<string, string> = {};
    if (cookieHeader) {
      cookieHeader.split(';').forEach((part: string) => {
        const idx = part.indexOf('=');
        if (idx > 0) {
          const key = part.substring(0, idx).trim();
          const val = part.substring(idx + 1).trim();
          try {
            cookies[key] = decodeURIComponent(val);
          } catch {
            cookies[key] = val;
          }
        }
      });
    }

    const req = {
      method,
      url: c.req.url,
      query: c.req.query(),
      body: bodyObj,
      params: c.req.param(),
      headers: normalizedHeaders,
      cookies,
      header: (name: string) => c.req.header(name),
      get: (name: string) => c.req.header(name),
      user: c.get('user'),
      jwtPayload: c.get('jwtPayload'),
      tenant: c.get('tenant'),
      tenantId: c.get('tenantId') || c.get('tenant')?.id,
      env: c.env,
      requestSecrets: c.get('requestSecrets')
    };

    let resolvedResponse: any = null;
    const res = {
      _statusCode: 200,
      status(code: number) {
        this._statusCode = code;
        return this;
      },
      setHeader(name: string, value: string | string[]) {
        if (Array.isArray(value)) {
          for (const v of value) {
            c.header(name, v, { append: true });
          }
        } else if (name.toLowerCase() === 'set-cookie') {
          c.header(name, value, { append: true });
        } else {
          c.header(name, value);
        }
        return this;
      },
      header(name: string, value: string) {
        c.header(name, value);
        return this;
      },
      cookie(name: string, value: string, options: any = {}) {
        const isProd = isProductionEnvironment();
        let cookieStr = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; Path=${options.path || '/'}`;
        if (options.httpOnly !== false) cookieStr += '; HttpOnly';
        if (options.secure ?? isProd) cookieStr += '; Secure';
        if (options.sameSite) cookieStr += `; SameSite=${options.sameSite}`;
        else cookieStr += '; SameSite=Lax';
        if (options.maxAge !== undefined) cookieStr += `; Max-Age=${options.maxAge}`;
        else if (options.expires) cookieStr += `; Expires=${options.expires.toUTCString()}`;
        c.header('Set-Cookie', cookieStr, { append: true });
        return this;
      },
      clearCookie(name: string, options: any = {}) {
        return this.cookie(name, '', { ...options, maxAge: 0, expires: new Date(0) });
      },
      json(data: any) {
        resolvedResponse = c.json(data, this._statusCode);
        return resolvedResponse;
      },
      send(data: any) {
        if (typeof data === 'object') {
          resolvedResponse = c.json(data, this._statusCode);
        } else {
          resolvedResponse = c.text(data, this._statusCode);
        }
        return resolvedResponse;
      }
    };

    await expressHandler(req, res);

    if (resolvedResponse) {
      return resolvedResponse;
    }
    return c.text('', res._statusCode);
  };
}
