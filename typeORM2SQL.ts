import "reflect-metadata";
import { DataSource, EntityTarget, EntityMetadata, RelationMetadata } from "typeorm";
import { writeFileSync } from "fs";

/**
 * DataSource 設定（自分の環境に合わせて修正）
 */
const AppDataSource = new DataSource({
  type: "mysql",
  host: "localhost",
  port: 3306,
  username: "root",
  password: "password",
  database: "testdb",
  synchronize: false,
  logging: false,
  entities: ["src/entity/*.ts"],
});

/**
 * 外部キー依存順に並べ替えた SQL を生成
 */
async function generateInsertSQLWithFKSorting(entities: EntityTarget<any>[]) {
  await AppDataSource.initialize();

  // EntityMetadata を取得
  const metadataList = entities.map((e) => AppDataSource.getRepository(e).metadata);

  // 外部キー依存関係グラフ作成
  const graph = new Map<string, Set<string>>(); // table -> depends on tables
  metadataList.forEach((meta) => {
    const deps = new Set<string>();
    meta.relations
      .filter((rel: RelationMetadata) => rel.isManyToOne || rel.isOneToOneOwner)
      .forEach((rel) => {
        deps.add(rel.inverseEntityMetadata.tableName);
      });
    graph.set(meta.tableName, deps);
  });

  // トポロジカルソート
  const sortedTables = topologicalSort(graph);

  let sqlStatements: string[] = [];

  for (const tableName of sortedTables) {
    const meta = metadataList.find((m) => m.tableName === tableName)!;
    const repository = AppDataSource.getRepository(meta.target);
    const data = await repository.find();
    if (data.length === 0) continue;

    const tableSql = data
      .map((row) => {
        const columns = Object.keys(row).map((c) => `\`${c}\``).join(", ");
        const values = Object.values(row).map((v) => formatValue(v)).join(", ");
        return `INSERT INTO \`${tableName}\` (${columns}) VALUES (${values});`;
      })
      .join("\n");

    sqlStatements.push(tableSql);
  }

  const finalSql = sqlStatements.join("\n");
  writeFileSync(`insert_all_tables.sql`, finalSql);
  console.log(`SQL file generated: insert_all_tables.sql`);

  await AppDataSource.destroy();
}

/**
 * トポロジカルソート関数
 */
function topologicalSort(graph: Map<string, Set<string>>): string[] {
  const visited = new Set<string>();
  const result: string[] = [];

  function visit(node: string, ancestors: Set<string>) {
    if (visited.has(node)) return;
    if (ancestors.has(node)) throw new Error(`Cyclic dependency detected: ${node}`);
    ancestors.add(node);
    (graph.get(node) || []).forEach((dep) => visit(dep, ancestors));
    ancestors.delete(node);
    visited.add(node);
    result.push(node);
  }

  Array.from(graph.keys()).forEach((node) => visit(node, new Set()));
  return result;
}

/**
 * 値を SQL 用に変換
 */
function formatValue(value: any): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return value.toString();
  if (typeof value === "boolean") return value ? "1" : "0";
  if (value instanceof Date) return `'${value.toISOString().slice(0, 19).replace("T", " ")}'`;
  if (typeof value === "object") return `'${JSON.stringify(value).replace(/'/g, "''")}'`;
  return `'${value.toString().replace(/'/g, "''")}'`;
}