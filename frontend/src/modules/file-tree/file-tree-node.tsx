import { MoreHorizontal } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import { DisclosureChevron, EntityIcon } from "./entity-icon";
import { useFileTreeContext } from "./file-tree-context";
import { sortNodes } from "./tree-utils";
import type { TreeNode } from "./types";
import { validateEntityName } from "./validate-name";

function InlineRenameInput({ node }: { node: TreeNode }) {
  const { t } = useTranslation("files");
  const ctx = useFileTreeContext();
  const [value, setValue] = useState(node.name);
  const error = validateEntityName(value);

  const commit = () => {
    if (!error) ctx.onCommitRename(node.id, value.trim());
  };

  return (
    <span className="flex flex-1 items-center gap-1">
      <input
        autoFocus
        aria-label={t("newNameLabel")}
        aria-invalid={error ? true : undefined}
        className="h-6 w-full rounded border border-control-edge bg-background px-1 text-field sm:text-body"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={(e) => e.target.select()}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") commit();
          if (e.key === "Escape") ctx.onCancelRename();
        }}
        onBlur={commit}
      />
      {error && (
        <span role="alert" className="whitespace-nowrap text-small text-error-text">
          {error}
        </span>
      )}
    </span>
  );
}

function NodeMenuItems({
  node,
  Item,
  Separator,
}: {
  node: TreeNode;
  Item: typeof DropdownMenuItem | typeof ContextMenuItem;
  Separator: typeof DropdownMenuSeparator | typeof ContextMenuSeparator;
}) {
  const { t } = useTranslation("files");
  const ctx = useFileTreeContext();
  const isFolder = node.type === "folder";
  return (
    <>
      {isFolder && (
        <>
          <Item onSelect={() => ctx.onMenuAction("new-doc", node)}>{t("action.newFile")}</Item>
          <Item onSelect={() => ctx.onMenuAction("new-folder", node)}>{t("action.newFolder")}</Item>
          <Item onSelect={() => ctx.onMenuAction("upload", node)}>{t("action.uploadHere")}</Item>
          <Separator />
        </>
      )}
      <Item onSelect={() => ctx.onMenuAction("rename", node)}>{t("common:action.rename")}</Item>
      {node.parentId !== ctx.rootId && (
        <Item onSelect={() => ctx.onMenuAction("move-root", node)}>{t("action.moveToRoot")}</Item>
      )}
      <Separator />
      <Item
        onSelect={() => ctx.onMenuAction("delete", node)}
        className="text-error-text focus:text-error-text"
      >
        {t("common:action.delete")}
      </Item>
    </>
  );
}

function FolderToggle({ node, expanded }: { node: TreeNode; expanded: boolean }) {
  const { t } = useTranslation("files");
  const ctx = useFileTreeContext();
  return (
    <button
      type="button"
      aria-label={expanded ? t("collapseFolder") : t("expandFolder")}
      className="flex size-4 items-center justify-center"
      onClick={(e) => {
        e.stopPropagation();
        ctx.onToggle(node.id);
      }}
    >
      <DisclosureChevron expanded={expanded} />
    </button>
  );
}

function NodeLabel({ node }: { node: TreeNode }) {
  const ctx = useFileTreeContext();
  return (
    <span
      className="flex-1 truncate"
      // Slow double-click on the label starts inline rename (spec
      // §5.3.5). Scoped to the label and stop-propagated so the
      // row-level double-click still activates (folder toggle / open).
      onDoubleClick={(e) => {
        e.stopPropagation();
        ctx.onMenuAction("rename", node);
      }}
    >
      {node.name}
    </span>
  );
}

function NodeActionsMenu({ node }: { node: TreeNode }) {
  const { t } = useTranslation("files");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("actionsFor", { name: node.name })}
          className="size-6 opacity-0 focus:opacity-100 group-hover:opacity-100"
          onClick={(e) => e.stopPropagation()}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      {/* The menu portals out but still bubbles through React: a click here must not select the row. */}
      <DropdownMenuContent
        align="end"
        onClick={(e) => e.stopPropagation()}
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <NodeMenuItems node={node} Item={DropdownMenuItem} Separator={DropdownMenuSeparator} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function NodeChildren({ node, depth }: { node: TreeNode; depth: number }) {
  return (
    <ul role="group">
      {sortNodes(node.children).map((child, i, siblings) => (
        <FileTreeNode
          key={child.id}
          node={child}
          depth={depth + 1}
          index={i}
          siblingCount={siblings.length}
        />
      ))}
    </ul>
  );
}

export function FileTreeNode({
  node,
  depth,
  index = 0,
  siblingCount = 1,
}: {
  node: TreeNode;
  depth: number;
  // Position among siblings, for `aria-posinset`/`aria-setsize` (spec §5.3.8).
  // Optional so render sites that don't (yet) thread them keep working.
  index?: number;
  siblingCount?: number;
}) {
  const ctx = useFileTreeContext();
  const isFolder = node.type === "folder";
  const expanded = ctx.expandedIds.has(node.id);
  const selected = ctx.selectedId === node.id;
  const focused = ctx.focusedId === node.id;
  const renaming = ctx.renamingId === node.id;
  const isDropTarget = ctx.dropTargetId === node.id;

  const folderDnd = isFolder
    ? {
        onDragOver: (e: React.DragEvent) => {
          e.preventDefault();
          e.stopPropagation();
          ctx.onDragEnterNode(node);
        },
        onDrop: (e: React.DragEvent) => {
          e.preventDefault();
          e.stopPropagation();
          ctx.onDropOnNode(node);
        },
      }
    : {};

  return (
    <li
      role="treeitem"
      aria-level={depth + 1}
      aria-selected={selected}
      aria-expanded={isFolder ? expanded : undefined}
      aria-posinset={index + 1}
      aria-setsize={siblingCount}
      tabIndex={focused ? 0 : -1}
      ref={(el) => ctx.registerRow(node.id, el)}
      className="outline-none"
    >
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            draggable={!renaming}
            onDragStart={(e) => {
              e.dataTransfer.setData("text/plain", node.id);
              ctx.onDragStart(node.id);
            }}
            onDragEnd={ctx.onDragEnd}
            {...folderDnd}
            onClick={() => ctx.onSelect(node)}
            onDoubleClick={() => ctx.onActivate(node)}
            style={{ paddingLeft: `${depth * 16 + 4}px` }}
            className={cn(
              "group flex h-7 items-center gap-1 border-l-2 border-transparent px-1 text-body",
              // Focus lands on the parent treeitem; outlining it would wrap the whole subtree.
              "[:focus-visible>&]:outline [:focus-visible>&]:outline-2 [:focus-visible>&]:outline-focus",
              selected && "border-foreground font-medium",
              focused && !selected && "bg-muted",
              isDropTarget && "ring-1 ring-primary",
            )}
          >
            {isFolder ? (
              <FolderToggle node={node} expanded={expanded} />
            ) : (
              <span className="size-4" aria-hidden />
            )}
            <EntityIcon type={node.type} />
            {renaming ? <InlineRenameInput node={node} /> : <NodeLabel node={node} />}
            <NodeActionsMenu node={node} />
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent onCloseAutoFocus={(e) => e.preventDefault()}>
          <NodeMenuItems node={node} Item={ContextMenuItem} Separator={ContextMenuSeparator} />
        </ContextMenuContent>
      </ContextMenu>

      {isFolder && expanded && node.children.length > 0 && <NodeChildren node={node} depth={depth} />}
    </li>
  );
}
