import express, { Request, Response } from 'express';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

const app = express();
const port = process.env.PORT;

app.get('/', (req: Request, res: Response) => {
  res.send('Hello World!');
});

app.get('/2', (req: Request, res: Response) => {
  res.send('Hello Worldeeee!');
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});

console.log("TypeScript is working correctly!");

// This is where your app initialization will go later
// For now, we'll just export a simple function as a test
export function sayHello(name: string): string {
  return `Hello, ${name}!`;
}

// Run the function to test
console.log(sayHello("Developer"));