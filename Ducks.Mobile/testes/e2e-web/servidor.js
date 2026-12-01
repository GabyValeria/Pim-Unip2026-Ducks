/*
 * Servidor do teste ponta a ponta (versão web do app):
 * - entrega o app exportado (testes/e2e-web/dist) com fallback para index.html (rotas do expo-router);
 * - repassa /api/* para a Ducks.Api real (API_DESTINO). Assim o navegador fala com "localhost"
 *   e o CORS da API (que só libera o site da Vercel) não atrapalha. Nada é gravado em disco.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.ttf': 'font/ttf', '.ico': 'image/x-icon' };

function iniciarServidor({ porta, pasta, apiDestino }) {
  const servidor = http.createServer(async (req, res) => {
    try {
      if (req.url.startsWith('/api/')) {
        const corpo = await new Promise((ok) => {
          const partes = [];
          req.on('data', (p) => partes.push(p));
          req.on('end', () => ok(Buffer.concat(partes)));
        });
        const cabecalhos = { ...req.headers };
        delete cabecalhos.host;
        delete cabecalhos.origin;
        delete cabecalhos.referer;
        delete cabecalhos['content-length'];
        const r = await fetch(apiDestino + req.url, {
          method: req.method,
          headers: cabecalhos,
          body: ['GET', 'HEAD'].includes(req.method) ? undefined : corpo,
          redirect: 'manual',
        });
        const saida = {};
        r.headers.forEach((v, k) => {
          if (!['content-encoding', 'transfer-encoding', 'content-length', 'connection'].includes(k)) saida[k] = v;
        });
        res.writeHead(r.status, saida);
        res.end(Buffer.from(await r.arrayBuffer()));
        return;
      }
      const limpo = decodeURIComponent(req.url.split('?')[0]);
      let arquivo = path.join(pasta, limpo);
      if (!arquivo.startsWith(pasta) || !fs.existsSync(arquivo) || fs.statSync(arquivo).isDirectory()) arquivo = path.join(pasta, 'index.html');
      res.writeHead(200, { 'content-type': TIPOS[path.extname(arquivo)] ?? 'application/octet-stream' });
      fs.createReadStream(arquivo).pipe(res);
    } catch (e) {
      res.writeHead(502, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ message: 'Proxy do teste não alcançou a API: ' + e.message }));
    }
  });
  return new Promise((ok) => servidor.listen(porta, () => ok(servidor)));
}

module.exports = { iniciarServidor };
