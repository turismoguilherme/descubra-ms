type GoalRow = Record<string, any>;
type Filter = { column: string; value: unknown };

let rows: GoalRow[] = [];
let nextId = 1;

export const resetGoalsDatabase = () => {
  rows = [];
  nextId = 1;
};

class GoalsQuery {
  private filters: Filter[] = [];
  private orders: { column: string; ascending: boolean }[] = [];
  private inserted?: GoalRow;
  private updates?: GoalRow;
  private deleted = false;

  insert(payload: GoalRow) {
    const now = new Date().toISOString();
    this.inserted = {
      id: `goal-${nextId++}`,
      created_at: now,
      updated_at: now,
      ...payload,
    };
    rows.push(this.inserted);
    return this;
  }

  select() {
    return this;
  }

  update(payload: GoalRow) {
    this.updates = payload;
    return this;
  }

  delete() {
    this.deleted = true;
    return this;
  }

  eq(column: string, value: unknown) {
    this.filters.push({ column, value });
    return this;
  }

  order(column: string, { ascending = true } = {}) {
    this.orders.push({ column, ascending });
    return this;
  }

  private matchingRows() {
    return rows.filter(row => this.filters.every(filter => row[filter.column] === filter.value));
  }

  private execute() {
    if (this.deleted) {
      const removed = new Set(this.matchingRows());
      rows = rows.filter(row => !removed.has(row));
      return [];
    }

    if (this.updates) {
      return this.matchingRows().map(row => Object.assign(row, this.updates));
    }

    if (this.inserted) return [this.inserted];

    const selected = [...this.matchingRows()];
    for (const { column, ascending } of [...this.orders].reverse()) {
      selected.sort((left, right) => {
        const result = String(left[column]).localeCompare(String(right[column]));
        return ascending ? result : -result;
      });
    }
    return selected;
  }

  async single() {
    const result = this.execute();
    return result.length ? { data: result[0], error: null } : { data: null, error: { message: 'Meta não encontrada' } };
  }

  then<T>(resolve: (value: { data: GoalRow[]; error: null }) => T, reject?: (reason: unknown) => T) {
    return Promise.resolve({ data: this.execute(), error: null }).then(resolve, reject);
  }
}

export const goalsSupabaseMock = {
  from(table: string) {
    if (table !== 'business_goals') throw new Error(`Tabela inesperada no teste: ${table}`);
    return new GoalsQuery();
  },
};
