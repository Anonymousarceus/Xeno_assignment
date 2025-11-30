#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

console.log('?? Starting Xeno Platform...\n');

// Function to start a process in a new window
function startProcess(name, command, args, cwd, color) {
  console.log(`${color}Starting ${name}...${'\x1b[0m'}`);
  
  const isWindows = process.platform === 'win32';
  
  if (isWindows) {
    // Windows: Start in new command window
    const child = spawn('cmd', ['/c', 'start', 'cmd', '/k', `cd /d "${cwd}" && ${command} ${args.join(' ')}`], {
      stdio: 'ignore',
      detached: true
    });
    child.unref();
  } else {
    // Unix: Start in background
    const child = spawn(command, args, {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: true
    });
    
    child.stdout.on('data', (data) => {
      console.log(`${color}[${name}]${'\x1b[0m'} ${data}`);
    });
    
    child.stderr.on('data', (data) => {
      console.error(`${color}[${name}]${'\x1b[0m'} ${data}`);
    });
    
    child.unref();
  }
}

// Start backend
startProcess(
  'Backend',
  'npm',
  ['run', 'dev'],
  path.join(__dirname, 'backend'),
  '\x1b[32m' // Green
);

// Wait a moment, then start frontend
setTimeout(() => {
  startProcess(
    'Frontend',
    'npm',
    ['run', 'dev'],
    path.join(__dirname, 'frontend'),
    '\x1b[36m' // Cyan
  );
}, 2000);

console.log('\n? Servers starting...');
console.log('\n?? Access URLs:');
console.log('   Frontend: http://localhost:3000');
console.log('   Backend:  http://localhost:8000');
console.log('   Health:   http://localhost:8000/api/v1/health\n');

console.log('?? Demo Login:');
console.log('   Email:    admin@xeno.com');
console.log('   Password: admin123\n');

// Wait a bit then try to open browser
setTimeout(() => {
  console.log('?? Opening browser...');
  const { exec } = require('child_process');
  const command = process.platform === 'win32' ? 'start' : 
                 process.platform === 'darwin' ? 'open' : 'xdg-open';
  exec(`${command} http://localhost:3000`);
}, 5000);

console.log('?? Check the new windows/terminals for server logs.');
console.log('? Press Ctrl+C in those windows to stop the servers.');