export type Operator =
  | "is"
  | "is_not"
  | "exists"
  | "not_exists"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "in"
  | "not_in";

export interface Filter {
  id: string;
  field: string;
  operator: Operator;
  value?: string | number | boolean;
  values?: Array<string | number>;
}

export interface SortField {
  field: string;
  order: "asc" | "desc";
}

export interface QueryBuilderState {
  query?: string;
  filters: Filter[];
  sort?: SortField[];
  timeRange?: {
    field: string;
    from: string;
    to: string;
  };
  size?: number;
  from?: number;
  sourceFields?: {
    includes?: string[];
    excludes?: string[];
  };
}

/**
 * Convert query builder state to Elasticsearch DSL
 */
export function compileQueryBuilderToDSL(state: QueryBuilderState): Record<string, unknown> {
  const must: Array<Record<string, unknown>> = [];
  const must_not: Array<Record<string, unknown>> = [];
  const filter: Array<Record<string, unknown>> = [];

  // Add free-text query if provided
  if (state.query && state.query.trim()) {
    must.push({
      multi_match: {
        query: state.query,
        fields: ["*"],
      },
    });
  }

  // Process filters
  for (const f of state.filters) {
    switch (f.operator) {
      case "is":
        filter.push({
          term: { [f.field]: f.value },
        });
        break;
      case "is_not":
        must_not.push({
          term: { [f.field]: f.value },
        });
        break;
      case "exists":
        filter.push({
          exists: { field: f.field },
        });
        break;
      case "not_exists":
        must_not.push({
          exists: { field: f.field },
        });
        break;
      case "gt":
        filter.push({
          range: {
            [f.field]: { gt: f.value },
          },
        });
        break;
      case "gte":
        filter.push({
          range: {
            [f.field]: { gte: f.value },
          },
        });
        break;
      case "lt":
        filter.push({
          range: {
            [f.field]: { lt: f.value },
          },
        });
        break;
      case "lte":
        filter.push({
          range: {
            [f.field]: { lte: f.value },
          },
        });
        break;
      case "in":
        if (f.values && f.values.length > 0) {
          filter.push({
            terms: { [f.field]: f.values },
          });
        }
        break;
      case "not_in":
        if (f.values && f.values.length > 0) {
          must_not.push({
            terms: { [f.field]: f.values },
          });
        }
        break;
    }
  }

  // Add time range if provided
  if (state.timeRange) {
    filter.push({
      range: {
        [state.timeRange.field]: {
          gte: state.timeRange.from,
          lte: state.timeRange.to,
        },
      },
    });
  }

  // Build the query
  const query: Record<string, unknown> = {};

  if (must.length === 0 && must_not.length === 0 && filter.length === 0) {
    // No filters, use match_all
    query.match_all = {};
  } else {
    query.bool = {};
    if (must.length > 0) {
      query.bool.must = must;
    }
    if (must_not.length > 0) {
      query.bool.must_not = must_not;
    }
    if (filter.length > 0) {
      query.bool.filter = filter;
    }
  }

  // Build the DSL
  const dsl: Record<string, unknown> = {
    query,
  };

  // Add sort
  if (state.sort && state.sort.length > 0) {
    dsl.sort = state.sort.map((s) => ({
      [s.field]: { order: s.order },
    }));
  }

  // Add pagination
  if (state.from) {
    dsl.from = state.from;
  }
  if (state.size) {
    dsl.size = state.size;
  }

  // Add _source projection
  if (state.sourceFields) {
    dsl._source = {};
    if (state.sourceFields.includes && state.sourceFields.includes.length > 0) {
      dsl._source = state.sourceFields.includes;
    } else if (state.sourceFields.excludes && state.sourceFields.excludes.length > 0) {
      dsl._source = state.sourceFields.excludes;
    }
  }

  return dsl;
}

/**
 * Convert a value to the appropriate type for ES queries
 */
export function parseValue(value: string): string | number | boolean {
  // Try parsing as number
  if (/^-?\d+(\.\d+)?$/.test(value)) {
    return parseFloat(value);
  }

  // Try parsing as boolean
  if (value.toLowerCase() === "true") return true;
  if (value.toLowerCase() === "false") return false;

  // Return as string
  return value;
}

/**
 * Get display label for an operator
 */
export function getOperatorLabel(operator: Operator): string {
  const labels: Record<Operator, string> = {
    is: "is",
    is_not: "is not",
    exists: "exists",
    not_exists: "does not exist",
    gt: ">",
    gte: ">=",
    lt: "<",
    lte: "<=",
    in: "in",
    not_in: "not in",
  };
  return labels[operator];
}

/**
 * Get operators that require a single value
 */
export function getSingleValueOperators(): Operator[] {
  return ["is", "is_not", "gt", "gte", "lt", "lte"];
}

/**
 * Get operators that require multiple values
 */
export function getMultiValueOperators(): Operator[] {
  return ["in", "not_in"];
}

/**
 * Get operators that don't require a value
 */
export function getNoValueOperators(): Operator[] {
  return ["exists", "not_exists"];
}
