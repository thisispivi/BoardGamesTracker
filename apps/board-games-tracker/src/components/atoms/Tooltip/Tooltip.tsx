"use client";

import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import {
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

import { cn } from "@/utils/cn";

/** How long a finger rests on a control before its tooltip opens, in milliseconds. */
const holdDelayMs = 450;

/** How long the pointer rests on an element before its tooltip opens, in milliseconds. */
const hoverDelayMs = 600;

/** Accessible trigger and text rendered by the shared tooltip primitive. */
type TooltipProps = {
  children: React.ReactElement;
  content: React.ReactNode;
  openOnTap?: boolean;
  tone?: "card" | "plain";
};

/**
 * Reports whether a tap on an element already does something of its own.
 *
 * @param element - Element that carries the tooltip.
 * @returns Whether the element is a control.
 */
function isControl(element: Element): boolean {
  return element.matches("a, button, label");
}

/**
 * Tooltip for icon-only controls and clipped text.
 *
 * On touch screens a control keeps its tap, so its tooltip opens when it is
 * held; anything else opens on a tap.
 *
 * @param root0 - Props.
 * @param root0.children - Content rendered inside the component.
 * @param root0.content - Accessible tooltip text or element.
 * @param root0.openOnTap - Whether a tap opens the tooltip although the trigger is a control.
 * @param root0.tone - Inverted for short labels, or a card for richer content.
 * @returns The rendered tooltip.
 */
export function Tooltip({
  children,
  content,
  openOnTap = false,
  tone = "plain",
}: TooltipProps): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  const holdTimer = useRef<number | undefined>(undefined);
  const touch = useRef({ isActive: false, wasHeld: false, wasOpen: false });

  useEffect(() => () => window.clearTimeout(holdTimer.current), []);

  /**
   * Starts waiting for a held finger.
   *
   * @param event - Pointer pressed on the trigger.
   */
  function press(event: PointerEvent): void {
    window.clearTimeout(holdTimer.current);
    touch.current = {
      isActive: event.pointerType === "touch",
      wasHeld: false,
      wasOpen: isOpen,
    };
    if (!touch.current.isActive) return;
    holdTimer.current = window.setTimeout(() => {
      touch.current.wasHeld = true;
      setIsOpen(true);
    }, holdDelayMs);
  }

  /**
   * Stops waiting once the finger lifts or starts to scroll.
   */
  function release(): void {
    window.clearTimeout(holdTimer.current);
  }

  /**
   * Turns a tap or a held press into showing the tooltip.
   *
   * @param event - Click produced by the finger or the pointer.
   */
  function tap(event: MouseEvent): void {
    const { isActive, wasHeld, wasOpen } = touch.current;
    if (!isActive && !openOnTap) return;
    if (wasHeld) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (openOnTap || !isControl(event.currentTarget)) {
      event.preventDefault();
      event.stopPropagation();
      setIsOpen(isActive ? !wasOpen : true);
    }
  }

  return (
    <TooltipPrimitive.Provider
      delayDuration={hoverDelayMs}
      skipDelayDuration={150}
    >
      <TooltipPrimitive.Root onOpenChange={setIsOpen} open={isOpen}>
        <TooltipPrimitive.Trigger
          asChild
          onClickCapture={tap}
          onContextMenu={(event) => {
            if (touch.current.isActive) event.preventDefault();
          }}
          onPointerCancel={release}
          onPointerDownCapture={press}
          onPointerUp={release}
        >
          {children}
        </TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            className={cn(
              "float-content z-120",
              tone === "card"
                ? "bg-popover text-foreground shadow-float max-w-80 rounded-xl p-3.5 text-sm leading-snug"
                : "bg-foreground text-background max-w-72 rounded-md px-3 py-1.5 text-[0.8125rem] leading-snug font-semibold",
            )}
            collisionPadding={8}
            side="top"
            sideOffset={8}
          >
            {content}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
