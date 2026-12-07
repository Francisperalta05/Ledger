import { buildSchema, parse, validate } from 'graphql';
import { depthLimitRule } from './depth-limit.rule';

const schema = buildSchema(`
  type Node { id: ID, child: Node }
  type Query { node: Node }
`);

const errorsFor = (query: string, maxDepth: number) =>
  validate(schema, parse(query), [depthLimitRule(maxDepth)]);

describe('depthLimitRule', () => {
  it('acepta consultas dentro del límite', () => {
    expect(errorsFor('{ node { child { id } } }', 3)).toHaveLength(0);
  });

  it('rechaza consultas más profundas con VALIDATION_ERROR, también a través de fragmentos', () => {
    const query = `
      { node { ...Deep } }
      fragment Deep on Node { child { child { child { id } } } }`;

    const [error] = errorsFor(query, 3);

    expect(error.extensions.code).toBe('VALIDATION_ERROR');
  });

  it('ignora los campos de introspección', () => {
    expect(errorsFor('{ __schema { types { fields { type { name } } } } }', 1)).toHaveLength(0);
  });
});
