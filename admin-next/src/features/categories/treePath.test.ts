import type { CategoryNode } from "./api";
import { pathTo } from "./treePath";

const node = (id: number, children: CategoryNode[] = []): CategoryNode => ({
  id,
  parent_id: 0,
  category_name: `c${id}`,
  status: 1,
  children,
});
const tree = [node(1, [node(2, [node(3)]), node(4)]), node(5)];

describe("pathTo", () => {
  it("returns the ids from the top down", () => {
    expect(pathTo(tree, 3)).toEqual([1, 2, 3]);
    expect(pathTo(tree, 5)).toEqual([5]);
  });
  it("returns nothing for a category that is not in the tree", () => {
    expect(pathTo(tree, 99)).toEqual([]);
  });
});
