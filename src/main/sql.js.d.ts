declare module 'sql.js' {
  export interface Database {
    run(sql: string): void;
    exec(sql: string): QueryExecResult[];
    prepare(sql: string): Statement;
    export(): Uint8Array;
    close(): void;
    getRowsModified(): number;
  }

  export interface Statement {
    bind(values?: any[]): boolean;
    step(): boolean;
    getAsObject(): any;
    free(): boolean;
  }

  export interface QueryExecResult {
    columns: string[];
    values: any[][];
  }

  export interface SqlJsStatic {
    Database: {
      new (): Database;
      new (data: Uint8Array): Database;
    };
  }

  export interface InitSqlJsOptions {
    locateFile?: (file: string) => string;
  }

  export default function initSqlJs(config?: InitSqlJsOptions): Promise<SqlJsStatic>;
}
