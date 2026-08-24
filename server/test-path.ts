import { buildServer } from './src/config/server';
console.log('Relative import works! server:', buildServer);

// Try alias import
import { buildServer as buildServerAlias } from '@/config/server';
console.log('Alias import works!', buildServerAlias);
