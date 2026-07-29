import type { NotionPage } from '../types';

/**
 * Deep clone a page tree
 */
export function cloneTree(pages: NotionPage[]): NotionPage[] {
  return pages.map(page => ({
    ...page,
    children: cloneTree(page.children),
  }));
}

/**
 * Find a page by ID in the tree
 */
export function findPageById(pages: NotionPage[], id: string): NotionPage | null {
  for (const page of pages) {
    if (page.id === id) return page;
    const found = findPageById(page.children, id);
    if (found) return found;
  }
  return null;
}

/**
 * Find the parent of a page by the page's ID
 */
export function findParentOf(pages: NotionPage[], id: string, parent: NotionPage | null = null): NotionPage | null {
  for (const page of pages) {
    if (page.id === id) return parent;
    const found = findParentOf(page.children, id, page);
    if (found !== null) return found;
  }
  return null;
}

/**
 * Remove a page from the tree by ID and return [newTree, removedPage]
 */
export function removePage(pages: NotionPage[], id: string): [NotionPage[], NotionPage | null] {
  let removed: NotionPage | null = null;
  
  const newPages = pages.filter(page => {
    if (page.id === id) {
      removed = page;
      return false;
    }
    return true;
  });

  if (removed) {
    return [newPages, removed];
  }

  // Recursively search in children
  return [
    newPages.map(page => {
      const [newChildren, foundRemoved] = removePage(page.children, id);
      if (foundRemoved) removed = foundRemoved;
      return { ...page, children: newChildren };
    }),
    removed,
  ];
}

/**
 * Insert a page as a child of another page (at the end)
 */
export function insertAsChild(pages: NotionPage[], parentId: string, pageToInsert: NotionPage): NotionPage[] {
  return pages.map(page => {
    if (page.id === parentId) {
      const updatedPage: NotionPage = {
        ...pageToInsert,
        parentId: page.id,
        depth: page.depth + 1,
      };
      // Recursively update depths of children
      const updatedWithChildren = updateDepths(updatedPage, page.depth + 1);
      return {
        ...page,
        children: [...page.children, updatedWithChildren],
      };
    }
    return {
      ...page,
      children: insertAsChild(page.children, parentId, pageToInsert),
    };
  });
}

/**
 * Insert a page as a sibling (before or after another page)
 */
export function insertAsSibling(
  pages: NotionPage[],
  siblingId: string,
  pageToInsert: NotionPage,
  position: 'before' | 'after'
): NotionPage[] {
  const result: NotionPage[] = [];

  for (const page of pages) {
    if (page.id === siblingId) {
      // Find the parent to get correct depth
      const targetDepth = page.depth;
      const targetParentId = page.parentId;
      
      const updatedPage: NotionPage = {
        ...pageToInsert,
        parentId: targetParentId,
        depth: targetDepth,
      };
      const updatedWithChildren = updateDepths(updatedPage, targetDepth);

      if (position === 'before') {
        result.push(updatedWithChildren);
        result.push(page);
      } else {
        result.push(page);
        result.push(updatedWithChildren);
      }
    } else {
      result.push({
        ...page,
        children: insertAsSibling(page.children, siblingId, pageToInsert, position),
      });
    }
  }

  return result;
}

/**
 * Move a page to root level
 */
export function moveToRoot(pages: NotionPage[], pageId: string): NotionPage[] {
  const [treeWithoutPage, removedPage] = removePage(pages, pageId);
  
  if (!removedPage) return pages;

  const updatedPage: NotionPage = {
    ...removedPage,
    parentId: null,
    depth: 0,
  };
  const updatedWithChildren = updateDepths(updatedPage, 0);

  return [...treeWithoutPage, updatedWithChildren];
}

/**
 * Update depths recursively for a page and all its children
 */
export function updateDepths(page: NotionPage, newDepth: number): NotionPage {
  return {
    ...page,
    depth: newDepth,
    children: page.children.map(child => updateDepths(child, newDepth + 1)),
  };
}

/**
 * Move a page to a new location in the tree
 */
export function movePage(
  pages: NotionPage[],
  sourceId: string,
  targetId: string | null,
  position: 'inside' | 'before' | 'after' | 'root'
): NotionPage[] {
  // Don't allow moving a page into itself or its descendants
  const sourcePage = findPageById(pages, sourceId);
  if (!sourcePage) return pages;
  
  if (targetId && isDescendantOf(sourcePage, targetId)) {
    return pages;
  }

  // Remove the page from its current location
  const [treeWithoutSource, removed] = removePage(pages, sourceId);
  if (!removed) return pages;

  // Insert at new location
  if (position === 'root' || targetId === null) {
    const updatedPage = updateDepths({ ...removed, parentId: null }, 0);
    return [...treeWithoutSource, updatedPage];
  }

  if (position === 'inside') {
    return insertAsChild(treeWithoutSource, targetId, removed);
  }

  return insertAsSibling(treeWithoutSource, targetId, removed, position);
}

/**
 * Check if targetId is a descendant of the given page
 */
function isDescendantOf(page: NotionPage, targetId: string): boolean {
  if (page.id === targetId) return true;
  return page.children.some(child => isDescendantOf(child, targetId));
}

/**
 * Flatten the entire tree to root level
 */
export function flattenTree(pages: NotionPage[]): NotionPage[] {
  const result: NotionPage[] = [];
  
  function collect(page: NotionPage) {
    result.push({
      ...page,
      parentId: null,
      depth: 0,
      children: [],
    });
    page.children.forEach(collect);
  }
  
  pages.forEach(collect);
  return result;
}

/**
 * Auto-organize pages alphabetically at each level
 */
export function sortTreeAlphabetically(pages: NotionPage[]): NotionPage[] {
  return [...pages]
    .sort((a, b) => a.title.localeCompare(b.title))
    .map(page => ({
      ...page,
      children: sortTreeAlphabetically(page.children),
    }));
}

/**
 * Get the path (ancestor chain) for a page
 */
export function getPagePath(pages: NotionPage[], pageId: string): NotionPage[] {
  const path: NotionPage[] = [];
  
  function find(currentPages: NotionPage[], ancestors: NotionPage[]): boolean {
    for (const page of currentPages) {
      if (page.id === pageId) {
        path.push(...ancestors, page);
        return true;
      }
      if (find(page.children, [...ancestors, page])) {
        return true;
      }
    }
    return false;
  }
  
  find(pages, []);
  return path;
}

/**
 * Count all pages in the tree
 */
export function countAllPages(pages: NotionPage[]): number {
  let count = 0;
  function walk(p: NotionPage) {
    count++;
    p.children.forEach(walk);
  }
  pages.forEach(walk);
  return count;
}

/**
 * Reorder children of a specific parent
 */
export function reorderChildren(
  pages: NotionPage[],
  parentId: string | null,
  fromIndex: number,
  toIndex: number
): NotionPage[] {
  if (parentId === null) {
    // Reorder root level
    const newPages = [...pages];
    const [moved] = newPages.splice(fromIndex, 1);
    newPages.splice(toIndex, 0, moved);
    return newPages;
  }

  return pages.map(page => {
    if (page.id === parentId) {
      const newChildren = [...page.children];
      const [moved] = newChildren.splice(fromIndex, 1);
      newChildren.splice(toIndex, 0, moved);
      return { ...page, children: newChildren };
    }
    return {
      ...page,
      children: reorderChildren(page.children, parentId, fromIndex, toIndex),
    };
  });
}
