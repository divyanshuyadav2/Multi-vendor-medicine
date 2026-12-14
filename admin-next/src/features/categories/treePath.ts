import type { CategoryNode } from "./api";

/** The ids from the top level down to (and including) a category, or [] when it is not in the tree. */
export function pathTo(tree: CategoryNode[], id: number): number[] {
  for (const node of tree) {
    if (node.id === id) return [node.id];
    const below = pathTo(node.children, id);
    if (below.length) return [node.id, ...below];
  }
  return [];
}
