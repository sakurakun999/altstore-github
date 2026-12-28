#!/usr/bin/env node

require('./lib/repository.js')
  .then(data => {
    process.stdout.write(JSON.stringify(data, null, 2) + '\n')
  })
  .catch(err => {
    console.error(err)
    process.exitCode = 1
  })
