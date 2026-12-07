import { GraphQLError, Kind, SelectionSetNode, ValidationContext, ValidationRule } from 'graphql';
import { ErrorCode } from '../domain/domain.error';

/** Regla de validación que rechaza consultas más profundas que `maxDepth` (protege la API). */
export function depthLimitRule(maxDepth: number): ValidationRule {
  return (context: ValidationContext) => {
    const measure = (
      selectionSet: SelectionSetNode | undefined,
      depth: number,
      visited: ReadonlySet<string>,
    ): number => {
      if (!selectionSet) return depth;
      let max = depth;
      for (const selection of selectionSet.selections) {
        if (selection.kind === Kind.FIELD) {
          if (selection.name.value.startsWith('__')) continue; // introspección
          max = Math.max(max, measure(selection.selectionSet, depth + 1, visited));
        } else if (selection.kind === Kind.INLINE_FRAGMENT) {
          max = Math.max(max, measure(selection.selectionSet, depth, visited));
        } else {
          const name = selection.name.value;
          if (visited.has(name)) continue;
          const fragment = context.getFragment(name);
          max = Math.max(max, measure(fragment?.selectionSet, depth, new Set([...visited, name])));
        }
      }
      return max;
    };

    return {
      OperationDefinition(node) {
        if (measure(node.selectionSet, 0, new Set()) > maxDepth) {
          context.reportError(
            new GraphQLError(`La consulta supera la profundidad máxima permitida (${maxDepth}).`, {
              nodes: [node],
              extensions: { code: ErrorCode.VALIDATION_ERROR },
            }),
          );
        }
      },
    };
  };
}
