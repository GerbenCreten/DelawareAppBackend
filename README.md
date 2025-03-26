# SDP II - Groep 1 Aalst - JavaScript

## Studenten

| Naam      | GitHub username                         |
| :-------- | :-------------------------------------- |
| Xander Lauwens | [xalonious](https://github.com/xalonious) |
| Hase van Berkel | [HasevanBerkel](https://github.com/HasevanBerkel)|
| Gerben Creten | [GerbenCreten](https://github.com/GerbenCreten) |

## Requirements

- [NodeJS v22 or higher](https://nodejs.org/)
- [Npm](https://www.npmjs.com/)
- [MySQL v8](https://dev.mysql.com/downloads/windows/installer/8.0.html) (no Oracle account needed, click the tiny link below the grey box)
- [MySQL Workbench](https://dev.mysql.com/downloads/workbench/) (no Oracle account needed, click the tiny link below the grey box)

## Before starting/testing this project

Create a `.env` (development) or `.env.test` (testing) file with the following template.
Complete the environment variables with your secrets, credentials, etc.

```bash
NODE_ENV=development
DATABASE_URL=mysql://<USERNAME>:<PASSWORD>@localhost:3306/<DATABASE_NAME>
AUTH_JWT_SECRET=<YOUR-JWT-SECRET>
```

## Start this project

### Development

- Install all dependencies: `npm install`
- Make sure a `.env` exists (see above)
- Run the migrations: `npm run initdb`
- Start the development server: `npm run dev`

### Production

- Install all dependencies: `npm install`
- Make sure a `.env` exists (see above) or set the environment variables in your production environment
- Run the migrations: `npx prisma migrate deploy`
- Build the project: `npm run build`
- Start the production server: `node build/src/index.ts`

## Test this project

This server will create the given database when the server is started.

- Install all dependencies: `npm install`
- Make sure `.env.test` exists (see above)
- Run the migrations: `npm run inittestdb`
- Run the tests: `npm run test`
  - This will start a new server for each test suite that runs, you won't see any output as logging is disabled to make output more clean.
  - The user suite will take 'long' (around 6s) to complete, this is normal as many cryptographic operations are being performed.
- Run the tests with coverage: `npm test:coverage`
  - This will generate a coverage report in the `__tests__/coverage` folder.
  - Open `__tests__/coverage/lcov-report/index.html` in your browser to see the coverage report.
