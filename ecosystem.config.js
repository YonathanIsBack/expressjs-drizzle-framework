module.exports = {
  apps: [
    {
      name: 'expressjs-drizzle-framework',
      script: 'dist/index.js',
      error_file: './pm2/err.log',
      out_file: './pm2/out.log',
      instances: '1',
      exec_mode: 'cluster',
      autorestart: true,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'development',
      },
      env_production: {
        NODE_ENV: 'production',
      },
      watch: true,
      watch_delay: 5000,
      ignore_watch: ['node_modules', 'node_modules', 'logs', 'public', 'test', '.git', 'pm2']
    },
  ],
};
