import { Pool } from 'pg';
import * as schema from './schema';
export declare const createDb: (connectionString: string) => {
    db: import("drizzle-orm/node-postgres").NodePgDatabase<typeof schema> & {
        $client: Pool;
    };
    pool: Pool;
};
export type DbClient = ReturnType<typeof createDb>['db'];
//# sourceMappingURL=index.d.ts.map