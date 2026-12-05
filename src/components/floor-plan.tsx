"use client";
import { useState, useRef } from "react";
import { Form } from "@/app/forms";
import { saveLayout } from "@/app/events/premium-actions";
type Table = {
  id: string;
  label: string;
  capacity: number;
  shape: string;
  x: number;
  y: number;
};
export function FloorPlan({
  eventId,
  revision,
  tables,
}: {
  eventId: string;
  revision: number;
  tables: Table[];
}) {
  const [positions, setPositions] = useState(
    tables.map((t) => ({
      id: t.id,
      x: Math.max(0, Math.min(900, t.x)),
      y: Math.max(0, Math.min(850, t.y)),
    })),
  );
  const canvas = useRef<HTMLDivElement>(null);
  const moving = useRef<string | null>(null);
  function move(id: string, x: number, y: number) {
    setPositions((prior) =>
      prior.map((p) =>
        p.id === id
          ? {
              id,
              x: Math.round(Math.max(0, Math.min(900, x))),
              y: Math.round(Math.max(0, Math.min(850, y))),
            }
          : p,
      ),
    );
  }
  return (
    <>
      <p>
        Drag a table to position it. Keyboard: focus a table and use arrow keys.
        Save to keep changes. Individual chairs follow their table; assignments
        are managed separately below.
      </p>
      <div className="floor-plan" ref={canvas}>
        {tables.map((t) => {
          const p = positions.find((p) => p.id === t.id) ?? t;
          return (
            <button
              type="button"
              key={t.id}
              className={"floor-table " + t.shape}
              style={{
                left: p.x / 10 + "%",
                top: p.y / 10 + "%",
                touchAction: "none",
              }}
              aria-label={
                t.label +
                ", " +
                t.capacity +
                " chairs. Position " +
                p.x +
                ", " +
                p.y
              }
              onPointerDown={(e) => {
                moving.current = t.id;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (moving.current !== t.id) return;
                const box = canvas.current?.getBoundingClientRect();
                if (box)
                  move(
                    t.id,
                    ((e.clientX - box.left) / box.width) * 1000,
                    ((e.clientY - box.top) / box.height) * 1000,
                  );
              }}
              onPointerUp={(e) => {
                moving.current = null;
                e.currentTarget.releasePointerCapture(e.pointerId);
              }}
              onPointerCancel={() => {
                moving.current = null;
              }}
              onKeyDown={(e) => {
                const delta: { [key: string]: [number, number] } = {
                  ArrowLeft: [-10, 0],
                  ArrowRight: [10, 0],
                  ArrowUp: [0, -10],
                  ArrowDown: [0, 10],
                };
                if (delta[e.key]) {
                  e.preventDefault();
                  move(t.id, p.x + delta[e.key][0], p.y + delta[e.key][1]);
                }
              }}
            >
              {t.label}
              <br />
              {t.capacity} chairs
            </button>
          );
        })}
      </div>
      <Form
        action={saveLayout.bind(null, eventId, revision)}
        label="Save floor plan"
      >
        <input
          type="hidden"
          name="positions"
          value={JSON.stringify(positions)}
        />
      </Form>
    </>
  );
}
