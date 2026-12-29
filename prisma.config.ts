import { definePrismaConfig } from "prisma/config";
export default definePrismaConfig({
  service: {
    install: "npm ci",
    build: "npm run build",
    start: "node app.js"
  }
});
