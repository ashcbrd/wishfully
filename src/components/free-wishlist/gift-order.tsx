"use client";

import {
  Children,
  useEffect,
  useRef,
  useId,
  useOptimistic,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Icon } from "@/components/icons/icon";
import { useReducedMotion } from "@/components/home/motion";
import type { Result } from "@/app/forms";
import styles from "./gift-order.module.css";

type Gift = { id: string; name: string };
function SortableGift({
  gift,
  children,
  disabled,
  index,
  count,
  move,
}: {
  gift: Gift;
  children: ReactNode;
  disabled: boolean;
  index: number;
  count: number;
  move: (from: number, to: number) => void;
}) {
  const [menu, setMenu] = useState(false);
  const grip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const dismiss = (event: PointerEvent) => {
      if (!grip.current?.contains(event.target as Node)) setMenu(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [menu]);
  const reduced = useReducedMotion();
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: gift.id,
    disabled,
    transition: reduced
      ? null
      : { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  });
  return (
    <div
      ref={setNodeRef}
      className={styles.row}
      data-dragging={isDragging}
      style={{
        transform: CSS.Transform.toString(
          transform ? { ...transform, x: 0 } : null,
        ),
        transition,
      }}
    >
      <div
        ref={grip}
        className={styles.grip}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setMenu(false);
        }}
      >
        <button
          type="button"
          ref={setActivatorNodeRef}
          className={styles.handle}
          {...attributes}
          {...listeners}
          data-gift-handle={gift.id}
          aria-label={`Reorder ${gift.name}`}
          aria-expanded={menu}
          disabled={disabled}
          onClick={() => setMenu(!menu)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && menu) {
              setMenu(false);
              return;
            }
            listeners?.onKeyDown?.(event);
          }}
        >
          <Icon name="drag" />
        </button>
        {menu && !isDragging && (
          <div
            className={styles.moves}
            role="group"
            aria-label={`Move ${gift.name}`}
          >
            <button
              type="button"
              disabled={disabled || index === 0}
              onClick={() => {
                setMenu(false);
                move(index, index - 1);
              }}
            >
              Move up
            </button>
            <button
              type="button"
              disabled={disabled || index === count - 1}
              onClick={() => {
                setMenu(false);
                move(index, index + 1);
              }}
            >
              Move down
            </button>
          </div>
        )}
      </div>
      <div className={styles.content}>{children}</div>
    </div>
  );
}

export function WishlistGiftOrder({
  items,
  children,
  save,
}: {
  items: Gift[];
  children: ReactNode;
  save: (ids: string[]) => Promise<Result>;
}) {
  const id = useId();
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef<string | null>(null);
  const [order, setOrder] = useOptimistic(
    items.map((item) => item.id),
    (_: string[], next: string[]) => next,
  );
  const [pending, start] = useTransition();
  useEffect(() => {
    if (pending || !restoreFocus.current) return;
    const key = restoreFocus.current;
    restoreFocus.current = null;
    const frame = requestAnimationFrame(() =>
      root.current
        ?.querySelector<HTMLButtonElement>(`[data-gift-handle="${key}"]`)
        ?.focus({ preventScroll: true }),
    );
    return () => cancelAnimationFrame(frame);
  }, [pending]);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      scrollBehavior: reduced ? "auto" : "smooth",
    }),
  );
  const nodes = Children.toArray(children);
  const byId = new Map(
    items.map((item, index) => [item.id, { gift: item, node: nodes[index] }]),
  );
  const describe = (key: string | number) =>
    byId.get(String(key))?.gift.name ?? "Gift";
  const move = (from: number, to: number) => {
    if (pending || from === to || from < 0 || to < 0 || to >= order.length)
      return;
    const next = arrayMove(order, from, to);
    restoreFocus.current = order[from];
    start(async () => {
      setOrder(next);
      setFailed(false);
      try {
        const result = await save(next);
        setFailed(!!result.error);
        setMessage(result.error ?? result.success ?? "Gift order saved.");
      } catch {
        setFailed(true);
        setMessage(
          "The order wasn’t saved. Check your connection and try again.",
        );
      }
    });
  };
  if (!items.length) return null;
  return (
    <div ref={root} className={styles.root} aria-busy={pending} data-gift-order>
      <p className={styles.hint}>
        {items.length > 1
          ? "Drag the handle to change the order, or tap it for move options. Your public wishlist follows this order."
          : "Add another gift to arrange their order."}
      </p>
      <DndContext
        id={id}
        sensors={sensors}
        collisionDetection={closestCenter}
        accessibility={{
          screenReaderInstructions: {
            draggable:
              "Press Space or Enter to pick up a gift. Use Up and Down to move it, then Space or Enter to save. Escape cancels. You can also click the handle for move buttons.",
          },
          announcements: {
            onDragStart: ({ active }) => `${describe(active.id)} picked up.`,
            onDragOver: ({ active, over }) =>
              over
                ? `${describe(active.id)}, position ${order.indexOf(String(over.id)) + 1} of ${order.length}.`
                : undefined,
            onDragEnd: ({ active, over }) =>
              over
                ? `${describe(active.id)} dropped at position ${order.indexOf(String(over.id)) + 1}.`
                : "Order unchanged.",
            onDragCancel: () => "Reordering canceled. Order unchanged.",
          },
        }}
        onDragEnd={({ active, over }) => {
          if (over)
            move(
              order.indexOf(String(active.id)),
              order.indexOf(String(over.id)),
            );
        }}
      >
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          {order.map((key, index) => {
            const item = byId.get(key);
            return item ? (
              <SortableGift
                key={key}
                gift={item.gift}
                index={index}
                count={order.length}
                disabled={pending || items.length < 2}
                move={move}
              >
                {item.node}
              </SortableGift>
            ) : null;
          })}
        </SortableContext>
      </DndContext>
      {(pending || message) && (
        <p
          className={!pending && failed ? "wf-error" : styles.notice}
          role={!pending && failed ? "alert" : "status"}
        >
          {pending ? "Saving gift order…" : message}
        </p>
      )}
    </div>
  );
}
