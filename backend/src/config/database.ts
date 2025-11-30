import { PrismaClient } from '@prisma/client';
import { config } from '@/config';

// Create singleton Prisma client instance
class DatabaseService {
  private static instance: PrismaClient;

  public static getInstance(): PrismaClient {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new PrismaClient({
        datasources: {
          db: {
            url: config.databaseUrl,
          },
        },
        log: config.nodeEnv === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
      });
    }

    return DatabaseService.instance;
  }

  public static async disconnect(): Promise<void> {
    if (DatabaseService.instance) {
      await DatabaseService.instance.$disconnect();
    }
  }

  public static async connect(): Promise<void> {
    const prisma = DatabaseService.getInstance();
    try {
      await prisma.$connect();
      console.log('? Database connected successfully');
    } catch (error) {
      console.error('? Database connection failed:', error);
      throw error;
    }
  }
}

export const prisma = DatabaseService.getInstance();
export default DatabaseService;