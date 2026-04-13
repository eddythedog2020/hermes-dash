import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { exec } from 'child_process'
import { promisify } from 'util'
import * as fs from 'fs'
import * as path from 'path'

const execAsync = promisify(exec)

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'skills-cli-plugin',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (!req.url?.startsWith('/api/local-skills')) {
            return next();
          }

          if (req.method === 'GET' && req.url === '/api/local-skills') {
            try {
              const { stdout } = await execAsync('npx --yes skills ls --json');
              res.setHeader('Content-Type', 'application/json');
              res.end(stdout);
            } catch (e: any) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: e.message }));
            }
            return;
          }

          if (req.method === 'GET' && req.url?.startsWith('/api/local-skills/content')) {
            try {
              // Parse URL to get the 'name' parameter
              const url = new URL(req.url, `http://${req.headers.host}`);
              const skillName = url.searchParams.get('name');
              
              if (!skillName) {
                res.statusCode = 400;
                res.end(JSON.stringify({ error: 'Missing name parameter' }));
                return;
              }

              const { stdout } = await execAsync('npx --yes skills ls --json');
              const skills = JSON.parse(stdout);
              const skill = skills.find((s: any) => s.name === skillName);
              
              if (skill && skill.path) {
                const content = fs.readFileSync(path.join(skill.path, 'SKILL.md'), 'utf-8');
                res.setHeader('Content-Type', 'text/plain');
                res.end(content);
              } else {
                res.statusCode = 404;
                res.end('Skill not found');
              }
            } catch (e: any) {
              res.statusCode = 500;
              res.end(JSON.stringify({ error: e.message }));
            }
            return;
          }

          if (req.method === 'POST') {
            let body = '';
            req.on('data', chunk => { body += chunk.toString() });
            req.on('end', async () => {
              try {
                const data = JSON.parse(body);
                
                if (req.url === '/api/local-skills/install') {
                  const { source, skill } = data;
                  const cmd = `npx --yes skills add "${source}" ${skill && skill !== '*' ? `--skill "${skill}"` : '--all'} -y`;
                  const { stdout, stderr } = await execAsync(cmd);
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ success: true, stdout, stderr }));
                }
                else if (req.url === '/api/local-skills/init') {
                  const { name } = data;
                  const { stdout, stderr } = await execAsync(`npx --yes skills init "${name}"`);
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ success: true, stdout, stderr }));
                }
                else {
                  res.statusCode = 404;
                  res.end('Not found');
                }
              } catch (e: any) {
                res.statusCode = 500;
                res.end(JSON.stringify({ error: String(e) }));
              }
            });
            return;
          }
          
          next();
        });
      }
    }
  ],
  server: {
    port: 5173,
    proxy: {
      // Proxy skills.sh search queries to avoid CORS
      '/api/skills-registry': {
        target: 'https://skills.sh',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/skills-registry/, '/api')
      },
      // Proxy all other /api requests to the Hermes gateway in WSL
      '/api': {
        target: 'http://localhost:8642',
        changeOrigin: true,
        // Don't proxy our local-skills endpoints to Hermes
        bypass: (req) => {
          if (req.url?.startsWith('/api/local-skills')) {
            return req.url;
          }
        },
        configure: (proxy) => {
          // Inject the X-API-Key header on every proxied request
          proxy.on('proxyReq', (proxyReq) => {
            proxyReq.setHeader('X-API-Key', 'hermes_gw_dba3a046989783e1fdf98e736404da3e')
            proxyReq.removeHeader('origin')
            proxyReq.removeHeader('referer')
          })
        }
      }
    }
  }
})
