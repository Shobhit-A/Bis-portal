// One shared Prisma client = one connection pool for the whole app (Supabase free tier has few connections)
const { PrismaClient } = require('@prisma/client');
module.exports = new PrismaClient();
