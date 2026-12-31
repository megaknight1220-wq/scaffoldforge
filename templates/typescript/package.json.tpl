{
  "name": "{{name}}",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "tsc",
    "test": "npm run build && node --test test/greet.test.js"
  },
  "devDependencies": {
    "typescript": "5.9.3"
  }
}
