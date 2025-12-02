# TypeORM Test Data → SQL INSERT Converter

A Node.js / TypeScript tool to convert TypeORM test data into SQL INSERT statements, automatically sorting tables according to foreign key dependencies.

## Features

- Supports multiple tables
- Automatically sorts tables based on foreign key relationships
- Converts nested objects and arrays to JSON
- Handles Date, boolean, null, and string values
- Generates a single SQL file (`insert_all_tables.sql`)

## Installation

1. Clone this repository:

```bash
git clone https://github.com/YourUserName/typeorm-sql-generator.git
cd typeorm-sql-generator
```

2. Install dependencies:

```bash
npm install
```

3. Update AppDataSource in src/generate-sql.ts to match your database configuration and entity paths.

Usage

```ts
import { User } from "./entity/User";
import { Post } from "./entity/Post";
import { generateInsertSQLWithFKSorting } from "./generate-sql";

generateInsertSQLWithFKSorting([User, Post]);
```

## Run the script with ts-node

```bash
ts-node src/generate-sql.ts
```

- Output: insert_all_tables.sql will be created in the project directory

## Notes

- The tool automatically converts nested objects and arrays into JSON for SQL insertion.
- Cyclic foreign key dependencies will throw an error.
- Works with MySQL and MariaDB. Can be extended for PostgreSQL or other databases.

## Tech Stack

- Node.js
- TypeScript
- TypeORM