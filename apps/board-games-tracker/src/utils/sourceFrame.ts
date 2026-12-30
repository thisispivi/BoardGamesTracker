import { findSourceMap } from "node:module";

import type { StackFrame } from "@sentry/nextjs";

/**
 * Points a compiled server stack frame at the source line it was built from.
 *
 * Next.js source-maps the errors it prints but keeps `error.stack` compiled, so
 * reports would show minified chunks. Node reads the maps next to the chunks
 * when it runs with `--enable-source-maps`; without them the frame stays as is.
 *
 * @param frame - The frame the SDK parsed from `error.stack`.
 * @returns The frame with its source file and position, when a map is found.
 */
export function toSourceFrame(frame: StackFrame): StackFrame {
  if (!frame.filename || !frame.lineno || !frame.colno) {
    return frame;
  }
  const origin = findSourceMap(frame.filename)?.findOrigin(
    frame.lineno,
    frame.colno,
  );
  if (!origin || !("fileName" in origin)) {
    return frame;
  }
  const filename = origin.fileName.replace(/^(?:\.\.\/)+/, "");
  return {
    ...frame,
    filename,
    in_app: !filename.includes("node_modules"),
    lineno: origin.lineNumber,
    colno: origin.columnNumber,
  };
}
